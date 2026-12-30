'use strict';

const mysql = require('mysql2/promise');
const env = require('./env');

const isLocalDb = env.db.host === '127.0.0.1' || env.db.host === 'localhost';

const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  allowPublicKeyRetrieval:
    process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true' || isLocalDb,
  waitForConnections: true,
  connectionLimit: env.db.connectionLimit,
  maxIdle: env.db.connectionLimit,
  idleTimeout: 60000,
  queueLimit: 0,
  charset: 'utf8mb4',
  timezone: '+07:00',
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
});

/**
 * Jalankan prepared statement parameterized query (aman dari SQL Injection).
 * @param {string} sql
 * @param {Array<unknown>} [params]
 */
async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

/**
 * Jalankan parameterized query via pool.query (kompatibel penuh dengan LIMIT ? OFFSET ? pada semua versi MySQL 8.x).
 * @param {string} sql
 * @param {Array<unknown>} [params]
 */
async function queryWithLimit(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

async function pingDb() {
  const conn = await pool.getConnection();
  try {
    await conn.ping();
    return true;
  } finally {
    conn.release();
  }
}

async function closePool() {
  await pool.end();
}

module.exports = {
  pool,
  query,
  queryWithLimit,
  pingDb,
  closePool,
};
