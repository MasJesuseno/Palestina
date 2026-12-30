'use strict';

const { query, queryWithLimit } = require('../config/db');

async function getLatestNews(limit = 3) {
  const safeLimit = Math.max(1, Math.min(20, Number.parseInt(limit, 10) || 3));
  return queryWithLimit(
    `SELECT n.id, n.program_id, n.title, n.title_en, n.slug, n.excerpt, n.excerpt_en,
            n.cover_image, n.published_at, n.seo_title, n.seo_title_en,
            n.seo_description, n.seo_description_en,
            p.title AS program_title, p.title_en AS program_title_en,
            p.slug AS program_slug,
            p.category AS program_category, p.category_en AS program_category_en,
            p.donate_url AS program_donate_url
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
    `SELECT n.id, n.program_id, n.title, n.title_en, n.slug, n.excerpt, n.excerpt_en,
            n.cover_image, n.published_at, n.seo_title, n.seo_title_en,
            n.seo_description, n.seo_description_en,
            p.title AS program_title, p.title_en AS program_title_en,
            p.slug AS program_slug,
            p.category AS program_category, p.category_en AS program_category_en,
            p.donate_url AS program_donate_url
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
    `SELECT n.id, n.program_id, n.title, n.title_en, n.slug, n.excerpt, n.excerpt_en,
            n.content, n.content_en, n.cover_image, n.published_at,
            n.seo_title, n.seo_title_en, n.seo_description, n.seo_description_en,
            p.title AS program_title, p.title_en AS program_title_en,
            p.slug AS program_slug,
            p.summary AS program_summary, p.summary_en AS program_summary_en,
            p.category AS program_category, p.category_en AS program_category_en,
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
    `SELECT n.id, n.title, n.title_en, n.slug, n.excerpt, n.excerpt_en, n.cover_image, n.published_at,
            p.title AS program_title, p.title_en AS program_title_en,
            p.slug AS program_slug,
            p.category AS program_category, p.category_en AS program_category_en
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
    `SELECT n.id, n.program_id, n.title, n.title_en, n.slug, n.excerpt, n.cover_image,
            n.published_at, n.seo_title, n.seo_description,
            p.title AS program_title, p.slug AS program_slug
     FROM news n
     INNER JOIN programs p ON p.id = n.program_id
     ORDER BY n.published_at DESC, n.id DESC`
  );
}

async function getNewsById(id) {
  const rows = await query(
    `SELECT id, program_id, title, title_en, slug, excerpt, excerpt_en, content, content_en,
            cover_image, published_at, seo_title, seo_title_en, seo_description, seo_description_en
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
  title_en,
  slug,
  excerpt,
  excerpt_en,
  content,
  content_en,
  cover_image,
  published_at,
  seo_title,
  seo_title_en,
  seo_description,
  seo_description_en,
}) {
  const result = await query(
    `INSERT INTO news (
       program_id, title, title_en, slug, excerpt, excerpt_en, content, content_en,
       cover_image, published_at, seo_title, seo_title_en, seo_description, seo_description_en
     )
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      program_id,
      title,
      title_en || null,
      slug,
      excerpt,
      excerpt_en || null,
      content,
      content_en || null,
      cover_image,
      published_at,
      seo_title || null,
      seo_title_en || null,
      seo_description || null,
      seo_description_en || null,
    ]
  );
  return result.insertId;
}

async function updateNews(
  id,
  {
    program_id,
    title,
    title_en,
    slug,
    excerpt,
    excerpt_en,
    content,
    content_en,
    cover_image,
    published_at,
    seo_title,
    seo_title_en,
    seo_description,
    seo_description_en,
  }
) {
  await query(
    `UPDATE news
     SET program_id = ?, title = ?, title_en = ?, slug = ?, excerpt = ?, excerpt_en = ?,
         content = ?, content_en = ?, cover_image = ?, published_at = ?,
         seo_title = ?, seo_title_en = ?, seo_description = ?, seo_description_en = ?
     WHERE id = ?`,
    [
      program_id,
      title,
      title_en || null,
      slug,
      excerpt,
      excerpt_en || null,
      content,
      content_en || null,
      cover_image,
      published_at,
      seo_title || null,
      seo_title_en || null,
      seo_description || null,
      seo_description_en || null,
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
