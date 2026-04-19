const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// GET /api/stations — list all stations
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT station_id, name, city, state FROM railway_station ORDER BY name`
    );
    res.json({ stations: result.rows });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/stations/:stationName/trains — trains at a station
router.get('/:stationName/trains', async (req, res) => {
  const { stationName } = req.params;
  try {
    const result = await pool.query(
      `SELECT * FROM get_trains_schedule_at_station($1)`,
      [stationName]
    );
    res.json({ trains: result.rows });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
