'use strict';

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../src/config/env');
const { hashPassword } = require('../src/utils/password');

const BILINGUAL_COLUMNS = [
  ['programs', 'title_en', 'VARCHAR(180) DEFAULT NULL AFTER title'],
  ['programs', 'summary_en', 'TEXT DEFAULT NULL AFTER summary'],
  ['programs', 'category_en', 'VARCHAR(80) DEFAULT NULL AFTER category'],
  ['news', 'title_en', 'VARCHAR(220) DEFAULT NULL AFTER title'],
  ['news', 'excerpt_en', 'VARCHAR(420) DEFAULT NULL AFTER excerpt'],
  ['news', 'content_en', 'MEDIUMTEXT DEFAULT NULL AFTER content'],
  ['news', 'seo_title_en', 'VARCHAR(160) DEFAULT NULL AFTER seo_title'],
  ['news', 'seo_description_en', 'VARCHAR(320) DEFAULT NULL AFTER seo_description'],
  ['media_photos', 'title_en', 'VARCHAR(200) DEFAULT NULL AFTER title'],
  ['media_photos', 'alt_text_en', 'VARCHAR(255) DEFAULT NULL AFTER alt_text'],
  ['media_photos', 'caption_en', 'VARCHAR(500) DEFAULT NULL AFTER caption'],
  ['media_videos', 'title_en', 'VARCHAR(200) DEFAULT NULL AFTER title'],
  ['faqs', 'question_en', 'VARCHAR(255) DEFAULT NULL AFTER question'],
  ['faqs', 'answer_en', 'TEXT DEFAULT NULL AFTER answer'],
];

async function ensureBilingualColumns(conn, dbName) {
  let added = 0;
  for (const [table, column, definition] of BILINGUAL_COLUMNS) {
    const [rows] = await conn.execute(
      `SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?
       LIMIT 1`,
      [dbName, table, column]
    );
    if (!rows.length) {
      await conn.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
      added++;
    }
  }
  if (added > 0) {
    console.log(`[DB Init] Menambahkan ${added} kolom bilingual (_en) pada database existing.`);
  }
}

async function run() {
  const withSeed = process.argv.includes('--seed');
  const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
  const seedPath = path.join(__dirname, '..', 'database', 'seed.sql');

  const isLocalDb = env.db.host === '127.0.0.1' || env.db.host === 'localhost';
  const conn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    allowPublicKeyRetrieval:
      process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true' || isLocalDb,
    multipleStatements: true,
    charset: 'utf8mb4',
  });

  try {
    console.log('[DB Init] Menjalankan database/schema.sql...');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await conn.query(schemaSql);

    await conn.changeUser({ database: env.db.database });
    await ensureBilingualColumns(conn, env.db.database);
    console.log('[DB Init] Skema database (ID & EN) berhasil diterapkan.');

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
        `[DB Init] Seed data bilingual (ID & EN) berhasil dimuat. Login admin: ${env.adminUsername}`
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
