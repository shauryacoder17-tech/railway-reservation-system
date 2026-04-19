const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// POST /api/users/register — register a new user
// Body: { username, email, age, mobile, password }
router.post('/register', async (req, res) => {
  const { username, email, age, mobile, password } = req.body;
  if (!username || !email || !age || !mobile || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const client = await pool.connect();
  try {
    // Creates DB role with the email as username and given password
    await client.query(
      `CREATE ROLE "${email}" WITH LOGIN PASSWORD '${password}' IN ROLE users`
    );
    await client.query(
      `INSERT INTO users(username, email_id, age, mobile_no) VALUES ($1, $2, $3, $4)`,
      [username, email, parseInt(age), mobile]
    );
    res.json({ message: 'User registered successfully! You can now login to book tickets.' });
  } catch (err) {
    // Cleanup role if user insert fails
    try { await client.query(`DROP ROLE IF EXISTS "${email}"`); } catch {}
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

// GET /api/users/:email/tickets — get all tickets for a user
router.get('/:email/tickets', async (req, res) => {
  const { email } = req.params;
  try {
    const result = await pool.query(
      `SELECT t.pnr, t.date, t.cost, t.booking_status, t.seat_type,
              p.name AS passenger_name, p.age AS passenger_age,
              s.seat_no,
              rs1.name AS src_station, rs2.name AS dest_station,
              tr.name AS train_name
       FROM ticket t
       JOIN passenger p ON t.pid = p.pid
       JOIN users u ON t.user_id = u.user_id
       JOIN railway_station rs1 ON t.src_station_id = rs1.station_id
       JOIN railway_station rs2 ON t.dest_station_id = rs2.station_id
       JOIN train tr ON t.train_no = tr.train_no
       LEFT JOIN seat s ON t.seat_id = s.seat_id
       WHERE u.email_id = $1
       ORDER BY t.booking_time DESC`,
      [email]
    );
    res.json({ tickets: result.rows });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/users/test-accounts — list pre-seeded test accounts
router.get('/test-accounts', async (req, res) => {
  const accounts = [
    { email: 'abc@abc.com', password: 'abc@abc.com', role: 'users' },
    { email: 'def@def.com', password: 'def@def.com', role: 'users' },
    { email: 'ghi@ghi.com', password: 'ghi@ghi.com', role: 'users' },
    { email: 'passenger',   password: 'passenger',   role: 'passenger' },
  ];
  res.json({ accounts });
});

module.exports = router;
