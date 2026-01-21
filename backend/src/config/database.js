const { Pool } = require('pg');
const { dbPoolSize, dbPoolActive, dbPoolIdle, dbPoolWaiting } = require('../metrics');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'flashsale',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres123',
  max: 20, // Maximum number of connections in pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('connect', () => {
  console.log('✅ Database connection established');
});

pool.on('error', (err) => {
  console.error('❌ Unexpected database error:', err);
  process.exit(-1);
});

// Update pool metrics periodically
function updatePoolMetrics() {
  dbPoolSize.set(pool.totalCount);
  dbPoolActive.set(pool.totalCount - pool.idleCount);
  dbPoolIdle.set(pool.idleCount);
  dbPoolWaiting.set(pool.waitingCount);
}

setInterval(updatePoolMetrics, 10000); // Update every 10 seconds
setTimeout(updatePoolMetrics, 1000); // Initial update after 1s

module.exports = pool;
