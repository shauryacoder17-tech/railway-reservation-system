const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// GET /api/tickets/:pnr — get passenger details by PNR
router.get('/:pnr', async (req, res) => {
  const { pnr } = req.params;
  try {
    const result = await pool.query(
      `SELECT * FROM get_passenger_details($1::UUID)`,
      [pnr]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'PNR not found' });
    }
    res.json({ ticket: result.rows[0] });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/tickets/:pnr/status — get ticket booking status
router.get('/:pnr/status', async (req, res) => {
  const { pnr } = req.params;
  try {
    const result = await pool.query(
      `SELECT get_ticket_status($1::UUID) AS status`,
      [pnr]
    );
    res.json({ status: result.rows[0].status });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/tickets/book — book tickets (requires user login)
// Body: { email, names: [], ages: [], seatTypes: [], src, dest, train, date }
router.post('/book', async (req, res) => {
  const { email, names, ages, seatTypes, src, dest, train, date } = req.body;
  if (!email || !names || !ages || !seatTypes || !src || !dest || !train || !date) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  if (names.length !== ages.length || names.length !== seatTypes.length) {
    return res.status(400).json({ error: 'names, ages, and seatTypes arrays must have same length' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Switch role to the registered user (email is the role name)
    await client.query(`SET LOCAL SESSION AUTHORIZATION "${email}"`);
    await client.query(
      `CALL book_tickets($1::VARCHAR[], $2::INT[], $3::SEAT_TYPE[], $4, $5, $6, $7::DATE)`,
      [names, ages, seatTypes, src, dest, train, date]
    );
    await client.query('COMMIT');
    
    // Fetch the newly created tickets for this user
    await client.query('RESET SESSION AUTHORIZATION');
    const ticketResult = await client.query(
      `SELECT t.pnr, p.name, t.booking_status, t.date, t.seat_type
       FROM ticket t
       JOIN passenger p ON t.pid = p.pid
       JOIN users u ON t.user_id = u.user_id
       WHERE u.email_id = $1
       ORDER BY t.booking_time DESC
       LIMIT $2`,
      [email, names.length]
    );
    
    res.json({ 
      message: 'Tickets booked successfully! Seat allocation is pending.',
      tickets: ticketResult.rows 
    });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

// POST /api/tickets/cancel — cancel a booking
// Body: { email, pnr }
router.post('/cancel', async (req, res) => {
  const { email, pnr } = req.body;
  if (!email || !pnr) {
    return res.status(400).json({ error: 'email and pnr are required' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SET LOCAL SESSION AUTHORIZATION "${email}"`);
    await client.query(`CALL cancel_booking($1::UUID)`, [pnr]);
    await client.query('COMMIT');
    res.json({ message: 'Booking cancelled successfully' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

module.exports = router;
