'use strict';

const { query } = require('../config/db');

async function findByUsername(username) {
  const rows = await query(
    `SELECT id, username, full_name, password_hash, role
     FROM admin_users
     WHERE username = ?
     LIMIT 1`,
    [username]
  );
  return rows[0] || null;
}

async function upsertAdmin({ username, fullName, passwordHash, role = 'admin' }) {
  await query(
    `INSERT INTO admin_users (username, full_name, password_hash, role)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       full_name = VALUES(full_name),
       password_hash = VALUES(password_hash),
       role = VALUES(role)`,
    [username, fullName, passwordHash, role]
  );
}

module.exports = {
  findByUsername,
  upsertAdmin,
};
