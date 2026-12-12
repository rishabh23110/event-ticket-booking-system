require('dotenv').config();

if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-for-jest';

const fs = require('fs');
const path = require('path');
const request = require('supertest');
const pool = require('../config/db');
const app = require('../app');

let adminToken;
let customerToken;
let otherCustomerToken;

async function registerAndLogin(name, email) {
  await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'password123',
  }).expect(201);

  const response = await request(app).post('/api/auth/login').send({
    email,
    password: 'password123',
  }).expect(200);

  return response.body.token;
}

async function createEvent(token, overrides = {}) {
  const response = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${token}`)
    .send({
      event_code: `EV-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      name: 'Live Music Night',
      description: 'A night of local live music.',
      venue: 'The Garden Hall',
      category: 'Music',
      event_date: new Date(Date.now() + 86400000).toISOString(),
      ticket_price: 25,
      total_seats: 20,
      ...overrides,
    })
    .expect(201);

  return response.body.event;
}

beforeAll(async () => {
  if (!process.env.TEST_DATABASE_URL) {
    throw new Error('Set TEST_DATABASE_URL to a dedicated PostgreSQL test database before running the API tests.');
  }

  const schema = fs.readFileSync(path.join(__dirname, '../database/schema.sql'), 'utf8');
  await pool.query(schema);

  const bcrypt = require('bcrypt');
  const passwordHash = await bcrypt.hash('admin-password', 10);
  await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'admin')
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'admin'`,
    ['Test Admin', 'admin@example.com', passwordHash]
  );

  const response = await request(app).post('/api/auth/login').send({
    email: 'admin@example.com',
    password: 'admin-password',
  }).expect(200);
  adminToken = response.body.token;
});

beforeEach(async () => {
  await pool.query('TRUNCATE bookings, events, users RESTART IDENTITY CASCADE');

  const bcrypt = require('bcrypt');
  const passwordHash = await bcrypt.hash('admin-password', 10);
  await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ('Test Admin', 'admin@example.com', $1, 'admin')`,
    [passwordHash]
  );

  const admin = await request(app).post('/api/auth/login').send({
    email: 'admin@example.com',
    password: 'admin-password',
  }).expect(200);
  adminToken = admin.body.token;
  customerToken = await registerAndLogin('Casey Customer', 'casey@example.com');
  otherCustomerToken = await registerAndLogin('Jordan Customer', 'jordan@example.com');
});

afterAll(async () => {
  await pool.end();
});

describe('authentication', () => {
  test('registers a customer and returns a token on login', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'casey@example.com',
      password: 'password123',
    }).expect(200);

    expect(response.body.token).toBeTruthy();
    expect(response.body.user).toMatchObject({ name: 'Casey Customer', role: 'customer' });
  });

  test('rejects duplicate email addresses', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Another Casey',
      email: 'casey@example.com',
      password: 'password123',
    }).expect(409);
  });

  test('rejects an invalid login', async () => {
    await request(app).post('/api/auth/login').send({
      email: 'casey@example.com',
      password: 'wrong-password',
    }).expect(401);
  });
});

describe('event management', () => {
  test('allows an admin to create events and denies customers', async () => {
    const event = await createEvent(adminToken);
    expect(event.name).toBe('Live Music Night');
    await request(app).post('/api/events')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ name: 'Not allowed' })
      .expect(403);
  });

  test('rejects duplicate event codes', async () => {
    await createEvent(adminToken, { event_code: 'UNIQUE-123' });
    await request(app).post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        event_code: 'UNIQUE-123', name: 'Second Event', description: 'Another event',
        venue: 'Town Hall', category: 'Talk', event_date: new Date(Date.now() + 86400000).toISOString(),
        ticket_price: 10, total_seats: 12,
      })
      .expect(409);
  });

  test('searches events by text and category', async () => {
    await createEvent(adminToken, { name: 'Jazz in the Park', category: 'Music' });
    await createEvent(adminToken, { name: 'Design Workshop', category: 'Learning' });

    const response = await request(app).get('/api/events/search?q=jazz&category=Music').expect(200);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].name).toBe('Jazz in the Park');
  });
});

describe('ticket booking and cancellation', () => {
  test('books tickets and updates available seats', async () => {
    const event = await createEvent(adminToken, { total_seats: 5 });
    const response = await request(app).post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: 2 })
      .expect(201);

    expect(response.body.booking.total_price).toBe('50.00');
    const updated = await request(app).get(`/api/events/${event.id}`).expect(200);
    expect(updated.body.event.available_seats).toBe(3);
  });

  test('rejects invalid counts, requests above capacity, and past events', async () => {
    const event = await createEvent(adminToken, { total_seats: 2 });
    await request(app).post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${customerToken}`).send({ tickets: 0 }).expect(400);
    await request(app).post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${customerToken}`).send({ tickets: 1.5 }).expect(400);
    await request(app).post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${customerToken}`).send({ tickets: 3 }).expect(409);

    const pastEvent = await createEvent(adminToken, {
      event_code: 'PAST-001', event_date: new Date(Date.now() - 3600000).toISOString(),
    });
    await request(app).post(`/api/events/${pastEvent.id}/book`)
      .set('Authorization', `Bearer ${customerToken}`).send({ tickets: 1 }).expect(400);
  });

  test('cancels only an owned upcoming booking once and restores seats', async () => {
    const event = await createEvent(adminToken, { total_seats: 5 });
    const booked = await request(app).post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${customerToken}`).send({ tickets: 2 }).expect(201);
    const bookingId = booked.body.booking.id;

    await request(app).post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${otherCustomerToken}`).expect(404);
    await request(app).post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`).expect(200);
    await request(app).post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`).expect(409);

    const updated = await request(app).get(`/api/events/${event.id}`).expect(200);
    expect(updated.body.event.available_seats).toBe(5);
  });

  test('prevents overselling when customers book concurrently', async () => {
    const event = await createEvent(adminToken, { total_seats: 3 });
    const attempts = await Promise.all([
      request(app).post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${customerToken}`).send({ tickets: 2 }),
      request(app).post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${otherCustomerToken}`).send({ tickets: 2 }),
    ]);

    expect(attempts.map((response) => response.status).sort()).toEqual([201, 409]);
    const updated = await request(app).get(`/api/events/${event.id}`).expect(200);
    expect(updated.body.event.available_seats).toBe(1);
  });
});
