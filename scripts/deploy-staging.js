'use strict';

/**
 * Reusable Staging Deploy Script
 * Membaca konfigurasi dari .deploy.staging.env (gitignored), lalu melakukan:
 * git pull -> npm ci --omit=dev -> db-init (idempotent) -> pm2 reload -> health check.
 *
 * Penggunaan:
 *   npm run deploy:staging
 *   npm run deploy:staging -- --seed   (opsional: jalankan seed juga)
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const dotenv = require('dotenv');

const CONFIG_PATH = path.join(__dirname, '..', '.deploy.staging.env');
if (!fs.existsSync(CONFIG_PATH)) {
  console.error(
    '[Deploy] File .deploy.staging.env tidak ditemukan. Salin .deploy.staging.example ke .deploy.staging.env terlebih dahulu.'
  );
  process.exit(1);
}

const cfg = dotenv.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
const host = cfg.STAGING_HOST;
const port = cfg.STAGING_PORT || '22';
const user = cfg.STAGING_USER || 'root';
const pass = cfg.STAGING_PASS || '';
const hostkey = cfg.STAGING_HOSTKEY || '';
const appDir = cfg.STAGING_APP_DIR || '/var/www/palestina';
const pm2Name = cfg.STAGING_PM2_NAME || 'dd-palestina-staging';
const branch = cfg.STAGING_BRANCH || 'main';
const stagingUrl = cfg.STAGING_URL || `http://${host}`;
const withSeed = process.argv.includes('--seed');

if (!host || !user) {
  console.error('[Deploy] STAGING_HOST dan STAGING_USER wajib diisi di .deploy.staging.env.');
  process.exit(1);
}

const dbCmd = withSeed ? 'node scripts/db-init.js --seed' : 'node scripts/db-init.js';
const remoteScript = [
  'set -e',
  `cd ${appDir}`,
  'echo "[Staging] Pulling latest code..."',
  `git fetch origin ${branch}`,
  `git reset --hard origin/${branch}`,
  'echo "[Staging] Installing production dependencies..."',
  'npm ci --omit=dev',
  'echo "[Staging] Applying database schema..."',
  dbCmd,
  'echo "[Staging] Reloading PM2 process..."',
  `pm2 reload ${pm2Name} --update-env || pm2 start src/server.js --name ${pm2Name}`,
  'pm2 save',
  'sleep 2',
  'echo "[Staging] Health check..."',
  'curl -fsS http://127.0.0.1:3000/api/health',
  'echo ""',
  'echo "[Staging] Deploy selesai!"',
].join(' && ');

const args = ['-batch', '-ssh', '-P', port];
if (hostkey) args.push('-hostkey', hostkey);
if (pass) args.push('-pw', pass);
args.push(`${user}@${host}`, remoteScript);

console.log(`[Deploy] Menghubungkan ke staging ${user}@${host} (${appDir})...`);
const result = spawnSync('plink.exe', args, { stdio: 'inherit' });

if (result.error) {
  console.error('[Deploy] Gagal menjalankan plink.exe:', result.error.message);
  process.exit(1);
}

if (result.status !== 0) {
  process.exit(result.status || 1);
}

console.log(`[Deploy] Staging aktif di ${stagingUrl}`);
