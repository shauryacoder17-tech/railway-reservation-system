const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// GET /api/trains/search?src=<name>&dest=<name>&date=<YYYY-MM-DD>
router.get('/search', async (req, res) => {
  const { src, dest, date } = req.query;
  if (!src || !dest || !date) {
    return res.status(400).json({ error: 'src, dest, and date are required' });
  }
  try {
    const result = await pool.query(
      `SELECT * FROM get_trains($1, $2, $3::DATE)`,
      [src, dest, date]
    );
    res.json({ trains: result.rows });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/trains/schedule/:trainName
router.get('/schedule/:trainName', async (req, res) => {
  const { trainName } = req.params;
  try {
    const result = await pool.query(
      `SELECT * FROM get_train_schedule($1)`,
      [trainName]
    );
    res.json({ schedule: result.rows });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/trains/fare?train=<name>&src=<name>&dest=<name>
router.get('/fare', async (req, res) => {
  const { train, src, dest } = req.query;
  if (!train || !src || !dest) {
    return res.status(400).json({ error: 'train, src, and dest are required' });
  }
  try {
    const result = await pool.query(
      `SELECT get_fare($1, $2, $3) AS fare`,
      [train, src, dest]
    );
    res.json({ fare: result.rows[0].fare });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/trains/seats?train=<name>&src=<name>&dest=<name>&date=<YYYY-MM-DD>
router.get('/seats', async (req, res) => {
  const { train, src, dest, date } = req.query;
  if (!train || !src || !dest || !date) {
    return res.status(400).json({ error: 'train, src, dest, and date are required' });
  }
  try {
    const result = await pool.query(
      `SELECT num_seats_available_from_src_to_dest($1, $2, $3, $4::DATE) AS available_seats`,
      [train, src, dest, date]
    );
    res.json({ available_seats: result.rows[0].available_seats });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/trains/status?train=<name>&station=<name>
router.get('/status', async (req, res) => {
  const { train, station } = req.query;
  if (!train || !station) {
    return res.status(400).json({ error: 'train and station are required' });
  }
  try {
    const result = await pool.query(
      `SELECT get_train_status($1, $2) AS delay_time`,
      [train, station]
    );
    res.json({ delay_time: result.rows[0].delay_time });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/trains — list all trains
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`SELECT train_no, name, total_seats, week_days FROM train ORDER BY train_no`);
    res.json({ trains: result.rows });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
