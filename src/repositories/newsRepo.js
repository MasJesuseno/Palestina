'use strict';

const { query, queryWithLimit } = require('../config/db');

async function getLatestNews(limit = 3) {
  const safeLimit = Math.max(1, Math.min(20, Number.parseInt(limit, 10) || 3));
  return queryWithLimit(
    `SELECT n.id, n.program_id, n.title, n.slug, n.excerpt, n.cover_image,
            n.published_at, n.seo_title, n.seo_description,
            p.title AS program_title, p.slug AS program_slug,
            p.category AS program_category, p.donate_url AS program_donate_url
     FROM news n
     INNER JOIN programs p ON p.id = n.program_id
     WHERE n.published_at <= NOW()
     ORDER BY n.published_at DESC, n.id DESC
     LIMIT ?`,
    [safeLimit]
  );
}

async function getPaginatedNews({ page = 1, pageSize = 6, programSlug = null } = {}) {
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeSize = Math.max(1, Math.min(30, Number.parseInt(pageSize, 10) || 6));
  const offset = (safePage - 1) * safeSize;

  const whereClauses = ['n.published_at <= NOW()'];
  const params = [];

  if (programSlug) {
    whereClauses.push('p.slug = ?');
    params.push(programSlug);
  }

  const whereSql = whereClauses.join(' AND ');

  const countRows = await query(
    `SELECT COUNT(*) AS total
     FROM news n
     INNER JOIN programs p ON p.id = n.program_id
     WHERE ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const items = await queryWithLimit(
    `SELECT n.id, n.program_id, n.title, n.slug, n.excerpt, n.cover_image,
            n.published_at, n.seo_title, n.seo_description,
            p.title AS program_title, p.slug AS program_slug,
            p.category AS program_category, p.donate_url AS program_donate_url
     FROM news n
     INNER JOIN programs p ON p.id = n.program_id
     WHERE ${whereSql}
     ORDER BY n.published_at DESC, n.id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeSize, offset]
  );

  return {
    items,
    total,
    page: safePage,
    pageSize: safeSize,
    totalPages: Math.max(1, Math.ceil(total / safeSize)),
  };
}

async function getNewsBySlug(slug) {
  const rows = await query(
    `SELECT n.id, n.program_id, n.title, n.slug, n.excerpt, n.content, n.cover_image,
            n.published_at, n.seo_title, n.seo_description,
            p.title AS program_title, p.slug AS program_slug,
            p.summary AS program_summary, p.category AS program_category,
            p.donate_url AS program_donate_url
     FROM news n
     INNER JOIN programs p ON p.id = n.program_id
     WHERE n.slug = ?
     LIMIT 1`,
    [slug]
  );
  return rows[0] || null;
}

async function getRelatedNews(excludeId, programId, limit = 3) {
  const safeLimit = Math.max(1, Math.min(10, Number.parseInt(limit, 10) || 3));
  return queryWithLimit(
    `SELECT n.id, n.title, n.slug, n.excerpt, n.cover_image, n.published_at,
            p.title AS program_title, p.slug AS program_slug, p.category AS program_category
     FROM news n
     INNER JOIN programs p ON p.id = n.program_id
     WHERE n.id <> ? AND n.published_at <= NOW()
     ORDER BY (n.program_id = ?) DESC, n.published_at DESC
     LIMIT ?`,
    [excludeId, programId, safeLimit]
  );
}

async function getAllNewsForAdmin() {
  return query(
    `SELECT n.id, n.program_id, n.title, n.slug, n.excerpt, n.cover_image,
            n.published_at, n.seo_title, n.seo_description,
            p.title AS program_title, p.slug AS program_slug
     FROM news n
     INNER JOIN programs p ON p.id = n.program_id
     ORDER BY n.published_at DESC, n.id DESC`
  );
}

async function getNewsById(id) {
  const rows = await query(
    `SELECT id, program_id, title, slug, excerpt, content, cover_image,
            published_at, seo_title, seo_description
     FROM news
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function getActiveNewsForSitemap() {
  return query(
    `SELECT slug, published_at
     FROM news
     WHERE published_at <= NOW()
     ORDER BY published_at DESC`
  );
}

async function createNews({
  program_id,
  title,
  slug,
  excerpt,
  content,
  cover_image,
  published_at,
  seo_title,
  seo_description,
}) {
  const result = await query(
    `INSERT INTO news (program_id, title, slug, excerpt, content, cover_image, published_at, seo_title, seo_description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      program_id,
      title,
      slug,
      excerpt,
      content,
      cover_image,
      published_at,
      seo_title || null,
      seo_description || null,
    ]
  );
  return result.insertId;
}

async function updateNews(
  id,
  {
    program_id,
    title,
    slug,
    excerpt,
    content,
    cover_image,
    published_at,
    seo_title,
    seo_description,
  }
) {
  await query(
    `UPDATE news
     SET program_id = ?, title = ?, slug = ?, excerpt = ?, content = ?, cover_image = ?,
         published_at = ?, seo_title = ?, seo_description = ?
     WHERE id = ?`,
    [
      program_id,
      title,
      slug,
      excerpt,
      content,
      cover_image,
      published_at,
      seo_title || null,
      seo_description || null,
      id,
    ]
  );
}

async function deleteNews(id) {
  await query('DELETE FROM news WHERE id = ?', [id]);
}

async function countNews() {
  const rows = await query('SELECT COUNT(*) AS total FROM news');
  return Number(rows[0]?.total || 0);
}

module.exports = {
  getLatestNews,
  getPaginatedNews,
  getNewsBySlug,
  getRelatedNews,
  getAllNewsForAdmin,
  getNewsById,
  getActiveNewsForSitemap,
  createNews,
  updateNews,
  deleteNews,
  countNews,
};
