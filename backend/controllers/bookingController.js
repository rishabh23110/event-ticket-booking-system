const pool = require('../config/db');

async function bookTickets(req, res) {
  const tickets = req.body.tickets;
  if (!Number.isInteger(tickets) || tickets < 1) {
    return res.status(400).json({ message: 'Ticket count must be a whole number of at least one.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const eventResult = await client.query('SELECT * FROM events WHERE id = $1 FOR UPDATE', [req.params.id]);
    if (eventResult.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Event not found.' });
    }

    const event = eventResult.rows[0];
    if (new Date(event.event_date) <= new Date()) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Tickets cannot be booked for an event that has already started.' });
    }
    if (tickets > event.available_seats) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: `Only ${event.available_seats} tickets are available.` });
    }

    const price = Number(event.ticket_price);
    const totalPrice = (price * tickets).toFixed(2);
    const bookingResult = await client.query(
      `INSERT INTO bookings (user_id, event_id, tickets, ticket_price, total_price)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, user_id, event_id, tickets, ticket_price, total_price, status, booked_at`,
      [req.user.id, event.id, tickets, price, totalPrice]
    );
    await client.query('UPDATE events SET available_seats = available_seats - $1 WHERE id = $2', [tickets, event.id]);
    await client.query('COMMIT');
    return res.status(201).json({ booking: bookingResult.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function myBookings(req, res) {
  const result = await pool.query(
    `SELECT b.id, b.user_id, b.event_id, b.tickets, b.ticket_price, b.total_price,
       b.status, b.booked_at, e.event_code, e.name AS event_name, e.venue,
       e.category, e.event_date
     FROM bookings b JOIN events e ON e.id = b.event_id
     WHERE b.user_id = $1 ORDER BY b.booked_at DESC`,
    [req.user.id]
  );
  return res.json({ bookings: result.rows });
}

async function cancelBooking(req, res) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const bookingResult = await client.query(
      'SELECT * FROM bookings WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [req.params.id, req.user.id]
    );
    if (bookingResult.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Booking not found.' });
    }

    const booking = bookingResult.rows[0];
    if (booking.status === 'cancelled') {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'This booking has already been cancelled.' });
    }

    const eventResult = await client.query('SELECT * FROM events WHERE id = $1 FOR UPDATE', [booking.event_id]);
    const event = eventResult.rows[0];
    if (new Date(event.event_date) <= new Date()) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Bookings can only be cancelled before the event starts.' });
    }

    await client.query("UPDATE bookings SET status = 'cancelled' WHERE id = $1", [booking.id]);
    await client.query(
      'UPDATE events SET available_seats = available_seats + $1 WHERE id = $2',
      [booking.tickets, booking.event_id]
    );
    await client.query('COMMIT');
    return res.json({ message: 'Booking cancelled and tickets returned.', booking: { ...booking, status: 'cancelled' } });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function allBookings(req, res) {
  const result = await pool.query(
    `SELECT b.id, b.tickets, b.total_price, b.status, b.booked_at,
       u.name AS customer_name, u.email AS customer_email,
       e.name AS event_name, e.event_code
     FROM bookings b JOIN users u ON u.id = b.user_id
     JOIN events e ON e.id = b.event_id ORDER BY b.booked_at DESC`
  );
  return res.json({ bookings: result.rows });
}

module.exports = { bookTickets, myBookings, cancelBooking, allBookings };
