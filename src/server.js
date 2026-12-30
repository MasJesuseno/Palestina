'use strict';

const env = require('./config/env');
const { pingDb, closePool } = require('./config/db');
const createApp = require('./app');

async function startServer() {
  const app = createApp();

  try {
    await pingDb();
    console.log(`[DB] Terhubung ke MySQL (${env.db.host}:${env.db.port}/${env.db.database})`);
  } catch (err) {
    console.warn(
      `[DB] Peringatan: MySQL belum dapat dihubungi (${err.code || err.message}). ` +
        'Pastikan MySQL aktif dan jalankan "npm run db:seed".'
    );
  }

  const server = app.listen(env.port, () => {
    console.log(
      `[Server] ${env.siteName} berjalan di ${env.siteUrl} (PORT ${env.port}, ENV ${env.nodeEnv})`
    );
    console.log(`[Admin]  Panel Admin tersedia di ${env.siteUrl}/admin/login`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[Server] Menerima ${signal}, menutup koneksi secara bersih...`);
    server.close(async () => {
      try {
        await closePool();
      } catch {
        // ignore
      }
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
