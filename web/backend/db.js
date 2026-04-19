require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'railway_reservation_system',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

pool.on('connect', () => {
  console.log('✅ Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('❌ Unexpected error on idle client', err);
  process.exit(-1);
});

// Helper: query with a specific role (user)
async function queryAsRole(role, password, sql, params = []) {
  const client = await pool.connect();
  try {
    await client.query(`SET SESSION AUTHORIZATION "${role}"`);
    const result = await client.query(sql, params);
    await client.query('RESET SESSION AUTHORIZATION');
    return result;
  } finally {
    client.release();
  }
}

module.exports = { pool, queryAsRole };
