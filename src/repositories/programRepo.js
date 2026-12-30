'use strict';

const { query } = require('../config/db');

async function getAllPrograms() {
  return query(
    `SELECT id, title, title_en, slug, summary, summary_en, category, category_en,
            donate_url, is_featured, updated_at
     FROM programs
     ORDER BY is_featured DESC, updated_at DESC, id ASC`
  );
}

async function getFeaturedPrograms(limit = 4) {
  const safeLimit = Math.max(1, Math.min(20, Number.parseInt(limit, 10) || 4));
  return query(
    `SELECT id, title, title_en, slug, summary, summary_en, category, category_en,
            donate_url, is_featured, updated_at
     FROM programs
     WHERE is_featured = 1
     ORDER BY updated_at DESC, id ASC
     LIMIT ${safeLimit}`
  );
}

async function getProgramById(id) {
  const rows = await query(
    `SELECT id, title, title_en, slug, summary, summary_en, category, category_en,
            donate_url, is_featured, updated_at
     FROM programs
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function getProgramBySlug(slug) {
  const rows = await query(
    `SELECT id, title, title_en, slug, summary, summary_en, category, category_en,
            donate_url, is_featured, updated_at
     FROM programs
     WHERE slug = ?
     LIMIT 1`,
    [slug]
  );
  return rows[0] || null;
}

async function createProgram({
  title,
  title_en,
  slug,
  summary,
  summary_en,
  category,
  category_en,
  donate_url,
  is_featured,
}) {
  const result = await query(
    `INSERT INTO programs (title, title_en, slug, summary, summary_en, category, category_en, donate_url, is_featured)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      title,
      title_en || null,
      slug,
      summary,
      summary_en || null,
      category,
      category_en || null,
      donate_url,
      is_featured ? 1 : 0,
    ]
  );
  return result.insertId;
}

async function updateProgram(
  id,
  { title, title_en, slug, summary, summary_en, category, category_en, donate_url, is_featured }
) {
  await query(
    `UPDATE programs
     SET title = ?, title_en = ?, slug = ?, summary = ?, summary_en = ?,
         category = ?, category_en = ?, donate_url = ?, is_featured = ?
     WHERE id = ?`,
    [
      title,
      title_en || null,
      slug,
      summary,
      summary_en || null,
      category,
      category_en || null,
      donate_url,
      is_featured ? 1 : 0,
      id,
    ]
  );
}

async function deleteProgram(id) {
  await query('DELETE FROM programs WHERE id = ?', [id]);
}

async function countPrograms() {
  const rows = await query('SELECT COUNT(*) AS total FROM programs');
  return Number(rows[0]?.total || 0);
}

module.exports = {
  getAllPrograms,
  getFeaturedPrograms,
  getProgramById,
  getProgramBySlug,
  createProgram,
  updateProgram,
  deleteProgram,
  countPrograms,
};
