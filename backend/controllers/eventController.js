const pool = require('../config/db');

const eventFields = `id, event_code, name, description, venue, category, event_date,
  ticket_price, total_seats, available_seats, created_at`;

function validateEvent(body = {}, isUpdate = false) {
  const errors = [];
  const requiredText = ['event_code', 'name', 'venue', 'category'];

  for (const field of requiredText) {
    if (!isUpdate || body[field] !== undefined) {
      if (typeof body[field] !== 'string' || body[field].trim() === '') {
        errors.push(`${field.replace('_', ' ')} is required.`);
      } else {
        const limits = { event_code: 40, name: 180, venue: 180, category: 80 };
        if (body[field].trim().length > limits[field]) {
          errors.push(`${field.replace('_', ' ')} must be ${limits[field]} characters or fewer.`);
        }
      }
    }
  }

  if (body.description !== undefined && typeof body.description !== 'string') {
    errors.push('Description must be text.');
  }
  if ((!isUpdate || body.event_date !== undefined) && (!body.event_date || !Number.isFinite(Date.parse(body.event_date)))) {
    errors.push('Enter a valid event date and time.');
  }
  if ((!isUpdate || body.ticket_price !== undefined) &&
      (body.ticket_price === '' || body.ticket_price === null || !Number.isFinite(Number(body.ticket_price)) || Number(body.ticket_price) < 0 || Number(body.ticket_price) > 99999999.99)) {
    errors.push('Ticket price must be zero or more.');
  }
  if ((!isUpdate || body.total_seats !== undefined) &&
      (body.total_seats === '' || body.total_seats === null || !Number.isInteger(Number(body.total_seats)) || Number(body.total_seats) < 0 || Number(body.total_seats) > 2147483647)) {
    errors.push('Total seats must be a whole number of zero or more.');
  }

  return errors;
}

async function listEvents(req, res) {
  const values = [];
  let where = '';
  if (req.query.includePast !== 'true') {
    values.push(new Date());
    where = 'WHERE event_date >= $1';
  }
  const result = await pool.query(
    `SELECT ${eventFields} FROM events ${where} ORDER BY event_date ASC`,
    values
  );
  return res.json({ events: result.rows });
}

async function searchEvents(req, res) {
  const values = [];
  const conditions = ['event_date >= NOW()'];
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';

  if (query) {
    values.push(`%${query}%`);
    const index = values.length;
    conditions.push(`(name ILIKE $${index} OR description ILIKE $${index} OR venue ILIKE $${index} OR category ILIKE $${index})`);
  }
  if (category) {
    values.push(category);
    conditions.push(`category ILIKE $${values.length}`);
  }

  const result = await pool.query(
    `SELECT ${eventFields} FROM events WHERE ${conditions.join(' AND ')} ORDER BY event_date ASC`,
    values
  );
  return res.json({ events: result.rows });
}

async function getEvent(req, res) {
  const result = await pool.query(`SELECT ${eventFields} FROM events WHERE id = $1`, [req.params.id]);
  if (result.rowCount === 0) return res.status(404).json({ message: 'Event not found.' });
  return res.json({ event: result.rows[0] });
}

async function createEvent(req, res) {
  const body = req.body || {};
  const errors = validateEvent(body);
  if (errors.length) return res.status(400).json({ message: errors[0], errors });

  const { event_code, name, description = '', venue, category, event_date, ticket_price, total_seats } = body;
  try {
    const result = await pool.query(
      `INSERT INTO events (event_code, name, description, venue, category, event_date,
        ticket_price, total_seats, available_seats)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8)
       RETURNING ${eventFields}`,
      [event_code.trim(), name.trim(), description.trim(), venue.trim(), category.trim(), event_date, Number(ticket_price), Number(total_seats)]
    );
    return res.status(201).json({ event: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ message: 'An event with this event code already exists.' });
    throw error;
  }
}

async function updateEvent(req, res) {
  const body = req.body || {};
  const errors = validateEvent(body, true);
  if (errors.length) return res.status(400).json({ message: errors[0], errors });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const current = await client.query('SELECT * FROM events WHERE id = $1 FOR UPDATE', [req.params.id]);
    if (current.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Event not found.' });
    }

    const event = current.rows[0];
    const sold = event.total_seats - event.available_seats;
    const nextTotal = body.total_seats === undefined ? event.total_seats : Number(body.total_seats);
    if (nextTotal < sold) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: `Total seats cannot be less than the ${sold} tickets already booked.` });
    }

    const values = [
      body.event_code === undefined ? event.event_code : body.event_code.trim(),
      body.name === undefined ? event.name : body.name.trim(),
      body.description === undefined ? event.description : body.description.trim(),
      body.venue === undefined ? event.venue : body.venue.trim(),
      body.category === undefined ? event.category : body.category.trim(),
      body.event_date === undefined ? event.event_date : body.event_date,
      body.ticket_price === undefined ? event.ticket_price : Number(body.ticket_price),
      nextTotal,
      nextTotal - sold,
      req.params.id,
    ];

    const result = await client.query(
      `UPDATE events SET event_code = $1, name = $2, description = $3, venue = $4,
       category = $5, event_date = $6, ticket_price = $7, total_seats = $8,
       available_seats = $9 WHERE id = $10 RETURNING ${eventFields}`,
      values
    );
    await client.query('COMMIT');
    return res.json({ event: result.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') return res.status(409).json({ message: 'An event with this event code already exists.' });
    throw error;
  } finally {
    client.release();
  }
}

async function deleteEvent(req, res) {
  const result = await pool.query('DELETE FROM events WHERE id = $1 RETURNING id', [req.params.id]);
  if (result.rowCount === 0) return res.status(404).json({ message: 'Event not found.' });
  return res.json({ message: 'Event deleted.' });
}

async function addSeats(req, res) {
  const seats = req.body.seats;
  if (!Number.isInteger(seats) || seats < 1) {
    return res.status(400).json({ message: 'Enter a whole number of at least one seat.' });
  }
  const result = await pool.query(
    `UPDATE events SET total_seats = total_seats + $1, available_seats = available_seats + $1
     WHERE id = $2 RETURNING ${eventFields}`,
    [seats, req.params.id]
  );
  if (result.rowCount === 0) return res.status(404).json({ message: 'Event not found.' });
  return res.json({ event: result.rows[0] });
}

module.exports = { listEvents, searchEvents, getEvent, createEvent, updateEvent, deleteEvent, addSeats };
