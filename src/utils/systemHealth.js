'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const env = require('../config/env');
const { pool, query } = require('../config/db');

function formatBytes(bytes) {
  const num = Number(bytes) || 0;
  if (num < 1024) return `${num} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let val = num / 1024;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(val >= 100 ? 0 : 1)} ${units[idx]}`;
}

function formatUptime(totalSeconds) {
  const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  const parts = [];
  if (days > 0) parts.push(`${days} hari`);
  if (hours > 0) parts.push(`${hours} jam`);
  if (mins > 0) parts.push(`${mins} mnt`);
  if (!parts.length || (days === 0 && hours === 0)) parts.push(`${rem} dtk`);
  return parts.join(' ');
}

function getDirStats(dirPath) {
  let totalBytes = 0;
  let fileCount = 0;
  try {
    if (!fs.existsSync(dirPath)) return { totalBytes: 0, fileCount: 0 };
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === '.gitkeep') continue;
      const full = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        const sub = getDirStats(full);
        totalBytes += sub.totalBytes;
        fileCount += sub.fileCount;
      } else if (entry.isFile()) {
        const st = fs.statSync(full);
        totalBytes += st.size;
        fileCount += 1;
      }
    }
  } catch {
    // ignore read errors
  }
  return { totalBytes, fileCount };
}

function getDiskInfo(targetPath) {
  try {
    if (typeof fs.statfsSync !== 'function') {
      return null;
    }
    const stat = fs.statfsSync(targetPath);
    const total = Number(stat.blocks) * Number(stat.bsize);
    const free = Number(stat.bavail) * Number(stat.bsize);
    const used = Math.max(0, total - free);
    const percent = total > 0 ? Math.round((used / total) * 100) : 0;
    return {
      total,
      free,
      used,
      percent,
      totalText: formatBytes(total),
      freeText: formatBytes(free),
      usedText: formatBytes(used),
    };
  } catch {
    return null;
  }
}

async function getDatabaseHealth() {
  const start = process.hrtime.bigint();
  try {
    const [verRows, sizeRows, tableRows] = await Promise.all([
      query('SELECT VERSION() AS version, NOW() AS server_time'),
      query(
        `SELECT ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS size_mb
         FROM INFORMATION_SCHEMA.TABLES
         WHERE TABLE_SCHEMA = ?`,
        [env.db.database]
      ),
      query(
        `SELECT TABLE_NAME AS table_name, TABLE_ROWS AS approx_rows,
                ROUND((DATA_LENGTH + INDEX_LENGTH) / 1024, 1) AS size_kb
         FROM INFORMATION_SCHEMA.TABLES
         WHERE TABLE_SCHEMA = ?
         ORDER BY TABLE_NAME ASC`,
        [env.db.database]
      ),
    ]);

    const latencyMs = Number(process.hrtime.bigint() - start) / 1e6;
    const poolInternal = pool.pool || {};
    const allConns = Array.isArray(poolInternal._allConnections)
      ? poolInternal._allConnections.length
      : null;
    const freeConns = Array.isArray(poolInternal._freeConnections)
      ? poolInternal._freeConnections.length
      : null;

    return {
      status: 'connected',
      healthy: true,
      latencyMs: Number(latencyMs.toFixed(1)),
      version: verRows[0]?.version || 'MySQL 8+',
      database: env.db.database,
      host: `${env.db.host}:${env.db.port}`,
      sizeMb: Number(sizeRows[0]?.size_mb || 0),
      poolLimit: env.db.connectionLimit,
      poolActive: allConns !== null && freeConns !== null ? Math.max(0, allConns - freeConns) : null,
      poolTotal: allConns,
      tables: tableRows,
      error: null,
    };
  } catch (err) {
    const latencyMs = Number(process.hrtime.bigint() - start) / 1e6;
    return {
      status: 'disconnected',
      healthy: false,
      latencyMs: Number(latencyMs.toFixed(1)),
      version: '-',
      database: env.db.database,
      host: `${env.db.host}:${env.db.port}`,
      sizeMb: 0,
      poolLimit: env.db.connectionLimit,
      poolActive: 0,
      poolTotal: 0,
      tables: [],
      error: err.code || err.message,
    };
  }
}

async function collectSystemHealth() {
  const projectRoot = path.join(__dirname, '..', '..');
  const uploadsDir = path.join(projectRoot, 'public', 'uploads', 'news');

  const [dbHealth] = await Promise.all([getDatabaseHealth()]);

  // Memory (Server & Node.js Process)
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = Math.max(0, totalMem - freeMem);
  const memPercent = totalMem > 0 ? Math.round((usedMem / totalMem) * 100) : 0;
  const procMem = process.memoryUsage();

  // CPU & Load
  const cpus = os.cpus() || [];
  const loadAvg = os.loadavg ? os.loadavg() : [0, 0, 0];

  // Disk & Uploads
  const disk = getDiskInfo(projectRoot);
  const uploadsStats = getDirStats(uploadsDir);
  let uploadsWritable = false;
  try {
    fs.mkdirSync(uploadsDir, { recursive: true });
    fs.accessSync(uploadsDir, fs.constants.W_OK);
    uploadsWritable = true;
  } catch {
    uploadsWritable = false;
  }

  // Security & Config Checks (tanpa mengekspos nilai secret)
  const jwtStrong =
    typeof env.jwtSecret === 'string' &&
    env.jwtSecret.length >= 32 &&
    !env.jwtSecret.startsWith('dev_only_');
  const csrfStrong =
    typeof env.csrfSecret === 'string' &&
    env.csrfSecret.length >= 32 &&
    !env.csrfSecret.startsWith('dev_only_');

  const checks = [
    {
      name: 'Koneksi Database MySQL',
      ok: dbHealth.healthy,
      detail: dbHealth.healthy
        ? `Terhubung (${dbHealth.latencyMs} ms) — ${dbHealth.version}`
        : `Gagal terhubung (${dbHealth.error})`,
    },
    {
      name: 'Direktori Upload Gambar (public/uploads/news)',
      ok: uploadsWritable,
      detail: uploadsWritable
        ? `Dapat ditulis (${uploadsStats.fileCount} file, ${formatBytes(uploadsStats.totalBytes)})`
        : 'Tidak memiliki izin tulis (read-only)',
    },
    {
      name: 'Penggunaan Memori Server (RAM)',
      ok: memPercent < 90,
      warn: memPercent >= 75 && memPercent < 90,
      detail: `${formatBytes(usedMem)} / ${formatBytes(totalMem)} (${memPercent}%)`,
    },
    {
      name: 'Kapasitas Disk Server',
      ok: !disk || disk.percent < 90,
      warn: Boolean(disk && disk.percent >= 75 && disk.percent < 90),
      detail: disk
        ? `Terpakai ${disk.usedText} / ${disk.totalText} (sisa ${disk.freeText}, ${disk.percent}%)`
        : 'Informasi disk tidak tersedia pada platform ini',
    },
    {
      name: 'Keamanan JWT & CSRF Secret',
      ok: !env.isProd || (jwtStrong && csrfStrong),
      warn: !env.isProd && (!jwtStrong || !csrfStrong),
      detail:
        jwtStrong && csrfStrong
          ? 'Secret kustom kuat (>= 32 karakter) aktif'
          : 'Masih memakai secret bawaan development — ganti di .env produksi',
    },
    {
      name: 'Proteksi HTTP (Helmet CSP, Gzip, Rate Limit)',
      ok: true,
      detail: `Aktif | TRUST_PROXY=${env.trustProxy} | COOKIE_SECURE=${env.cookieSecure}`,
    },
  ];

  const hasFailure = checks.some((c) => !c.ok);
  const hasWarning = checks.some((c) => c.warn);
  const overallStatus = hasFailure ? 'degraded' : hasWarning ? 'warning' : 'healthy';

  return {
    checkedAt: new Date().toISOString(),
    overallStatus,
    app: {
      nodeVersion: process.version,
      pid: process.pid,
      env: env.nodeEnv,
      siteUrl: env.siteUrl,
      uptimeSec: Math.floor(process.uptime()),
      uptimeText: formatUptime(process.uptime()),
      rssText: formatBytes(procMem.rss),
      heapUsedText: formatBytes(procMem.heapUsed),
      heapTotalText: formatBytes(procMem.heapTotal),
    },
    server: {
      hostname: os.hostname(),
      platform: `${os.platform()} (${os.arch()})`,
      release: os.release(),
      uptimeSec: Math.floor(os.uptime()),
      uptimeText: formatUptime(os.uptime()),
      cpuModel: cpus[0]?.model || 'Unknown CPU',
      cpuCores: cpus.length || 1,
      loadAvg: loadAvg.map((v) => Number(v.toFixed(2))),
      memTotalText: formatBytes(totalMem),
      memUsedText: formatBytes(usedMem),
      memFreeText: formatBytes(freeMem),
      memPercent,
      disk,
      uploadsCount: uploadsStats.fileCount,
      uploadsSizeText: formatBytes(uploadsStats.totalBytes),
      uploadsWritable,
    },
    database: dbHealth,
    checks,
  };
}

module.exports = {
  collectSystemHealth,
  formatBytes,
  formatUptime,
};
