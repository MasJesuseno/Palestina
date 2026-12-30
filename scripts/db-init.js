'use strict';

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../src/config/env');
const { hashPassword } = require('../src/utils/password');

async function run() {
  const withSeed = process.argv.includes('--seed');
  const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
  const seedPath = path.join(__dirname, '..', 'database', 'seed.sql');

  const conn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
    charset: 'utf8mb4',
  });

  try {
    console.log('[DB Init] Menjalankan database/schema.sql...');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await conn.query(schemaSql);
    console.log('[DB Init] Skema database berhasil diterapkan.');

    if (withSeed) {
      console.log('[DB Init] Menjalankan database/seed.sql...');
      const seedSql = fs.readFileSync(seedPath, 'utf8');
      await conn.query(seedSql);

      // Pastikan hash password admin sesuai ADMIN_USERNAME & ADMIN_PASSWORD di .env
      const hashed = await hashPassword(env.adminPassword);
      await conn.changeUser({ database: env.db.database });
      await conn.execute(
        `INSERT INTO admin_users (username, full_name, password_hash, role)
         VALUES (?, ?, ?, 'admin')
         ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)`,
        [env.adminUsername, 'Administrator Kampanye Palestina', hashed]
      );

      console.log(
        `[DB Init] Seed data berhasil dimuat. Login admin: ${env.adminUsername} / (sesuai ADMIN_PASSWORD)`
      );
    }
  } finally {
    await conn.end();
  }
}

run().catch((err) => {
  console.error('[DB Init] Gagal:', err.message);
  process.exit(1);
});
