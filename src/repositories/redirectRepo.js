'use strict';

const { query } = require('../config/db');

const CACHE_TTL_MS = 30 * 1000;
let cachedMap = null;
let cacheExpiresAt = 0;

function normalizeSourcePath(raw) {
  let val = String(raw || '').trim();
  if (!val) return '';
  // Jika user menempelkan URL penuh, ambil pathname-nya saja
  if (/^https?:\/\//i.test(val)) {
    try {
      val = new URL(val).pathname;
    } catch {
      return '';
    }
  }
  if (!val.startsWith('/')) val = `/${val}`;
  val = val.split('?')[0].split('#')[0];
  val = val.replace(/\/{2,}/g, '/');
  if (val.length > 1 && val.endsWith('/')) {
    val = val.slice(0, -1);
  }
  return val.toLowerCase().slice(0, 255);
}

function sanitizeRedirectTarget(raw) {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (val.startsWith('/') && !val.startsWith('//')) {
    return val.slice(0, 500);
  }
  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 500);
    }
  } catch {
    return '';
  }
  return '';
}

function isProtectedPrefix(sourcePath) {
  return (
    sourcePath === '/admin' ||
    sourcePath.startsWith('/admin/') ||
    sourcePath === '/api' ||
    sourcePath.startsWith('/api/') ||
    sourcePath === '/robots.txt' ||
    sourcePath === '/sitemap.xml' ||
    sourcePath === '/theme.css'
  );
}

function invalidateRedirectCache() {
  cachedMap = null;
  cacheExpiresAt = 0;
}

async function getActiveRedirectMap() {
  const now = Date.now();
  if (cachedMap && now < cacheExpiresAt) {
    return cachedMap;
  }

  try {
    const rows = await query(
      `SELECT id, source_path, target_url, status_code
       FROM seo_redirects
       WHERE is_active = 1`
    );
    const map = new Map();
    for (const r of rows) {
      const key = normalizeSourcePath(r.source_path);
      if (key) {
        map.set(key, {
          id: r.id,
          target_url: r.target_url,
          status_code: Number(r.status_code) === 302 ? 302 : 301,
        });
      }
    }
    cachedMap = map;
    cacheExpiresAt = now + CACHE_TTL_MS;
    return map;
  } catch {
    return new Map();
  }
}

async function findActiveRedirect(reqPath) {
  const key = normalizeSourcePath(reqPath);
  if (!key || isProtectedPrefix(key)) return null;
  const map = await getActiveRedirectMap();
  return map.get(key) || null;
}

function recordRedirectHit(id) {
  query('UPDATE seo_redirects SET hit_count = hit_count + 1 WHERE id = ?', [id]).catch(() => {});
}

async function getAllRedirectsForAdmin() {
  return query(
    `SELECT id, source_path, target_url, status_code, is_active, hit_count, notes, created_at, updated_at
     FROM seo_redirects
     ORDER BY is_active DESC, id DESC`
  );
}

async function getRedirectById(id) {
  const rows = await query(
    `SELECT id, source_path, target_url, status_code, is_active, hit_count, notes
     FROM seo_redirects
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function createRedirect({ source_path, target_url, status_code, is_active, notes }) {
  const result = await query(
    `INSERT INTO seo_redirects (source_path, target_url, status_code, is_active, notes)
     VALUES (?, ?, ?, ?, ?)`,
    [
      source_path,
      target_url,
      Number(status_code) === 302 ? 302 : 301,
      is_active ? 1 : 0,
      notes || null,
    ]
  );
  invalidateRedirectCache();
  return result.insertId;
}

async function updateRedirect(id, { source_path, target_url, status_code, is_active, notes }) {
  await query(
    `UPDATE seo_redirects
     SET source_path = ?, target_url = ?, status_code = ?, is_active = ?, notes = ?
     WHERE id = ?`,
    [
      source_path,
      target_url,
      Number(status_code) === 302 ? 302 : 301,
      is_active ? 1 : 0,
      notes || null,
      id,
    ]
  );
  invalidateRedirectCache();
}

async function deleteRedirect(id) {
  await query('DELETE FROM seo_redirects WHERE id = ?', [id]);
  invalidateRedirectCache();
}

async function countRedirects() {
  const rows = await query('SELECT COUNT(*) AS total FROM seo_redirects');
  return Number(rows[0]?.total || 0);
}

module.exports = {
  normalizeSourcePath,
  sanitizeRedirectTarget,
  isProtectedPrefix,
  invalidateRedirectCache,
  findActiveRedirect,
  recordRedirectHit,
  getAllRedirectsForAdmin,
  getRedirectById,
  createRedirect,
  updateRedirect,
  deleteRedirect,
  countRedirects,
};
