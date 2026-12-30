'use strict';

const { query, queryWithLimit } = require('../config/db');

async function getTopPhotos(limit = 6) {
  const safeLimit = Math.max(1, Math.min(24, Number.parseInt(limit, 10) || 6));
  return queryWithLimit(
    `SELECT mp.id, mp.program_id, mp.title, mp.title_en, mp.alt_text, mp.alt_text_en,
            mp.image_url, mp.caption, mp.caption_en, mp.donate_url, mp.sort_order, mp.created_at,
            p.title AS program_title, p.title_en AS program_title_en,
            p.slug AS program_slug, p.donate_url AS program_donate_url
     FROM media_photos mp
     INNER JOIN programs p ON p.id = mp.program_id
     ORDER BY mp.sort_order ASC, mp.created_at DESC, mp.id DESC
     LIMIT ?`,
    [safeLimit]
  );
}

async function getPaginatedPhotos({ page = 1, pageSize = 9, programSlug = null } = {}) {
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeSize = Math.max(1, Math.min(30, Number.parseInt(pageSize, 10) || 9));
  const offset = (safePage - 1) * safeSize;

  const whereSql = programSlug ? 'WHERE p.slug = ?' : '';
  const params = programSlug ? [programSlug] : [];

  const countRows = await query(
    `SELECT COUNT(*) AS total
     FROM media_photos mp
     INNER JOIN programs p ON p.id = mp.program_id
     ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const items = await queryWithLimit(
    `SELECT mp.id, mp.program_id, mp.title, mp.title_en, mp.alt_text, mp.alt_text_en,
            mp.image_url, mp.caption, mp.caption_en, mp.donate_url, mp.sort_order, mp.created_at,
            p.title AS program_title, p.title_en AS program_title_en,
            p.slug AS program_slug, p.donate_url AS program_donate_url
     FROM media_photos mp
     INNER JOIN programs p ON p.id = mp.program_id
     ${whereSql}
     ORDER BY mp.sort_order ASC, mp.created_at DESC, mp.id DESC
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

async function getAllPhotosForAdmin() {
  return query(
    `SELECT mp.id, mp.program_id, mp.title, mp.title_en, mp.alt_text, mp.alt_text_en,
            mp.image_url, mp.caption, mp.caption_en, mp.donate_url, mp.sort_order, mp.created_at,
            p.title AS program_title, p.slug AS program_slug
     FROM media_photos mp
     INNER JOIN programs p ON p.id = mp.program_id
     ORDER BY mp.sort_order ASC, mp.id DESC`
  );
}

async function getPhotoById(id) {
  const rows = await query(
    `SELECT id, program_id, title, title_en, alt_text, alt_text_en, image_url,
            caption, caption_en, donate_url, sort_order, created_at
     FROM media_photos
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function createPhoto({
  program_id,
  title,
  title_en,
  alt_text,
  alt_text_en,
  image_url,
  caption,
  caption_en,
  donate_url,
  sort_order,
}) {
  const result = await query(
    `INSERT INTO media_photos (
       program_id, title, title_en, alt_text, alt_text_en, image_url,
       caption, caption_en, donate_url, sort_order
     )
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      program_id,
      title,
      title_en || null,
      alt_text,
      alt_text_en || null,
      image_url,
      caption || null,
      caption_en || null,
      donate_url,
      Number(sort_order) || 0,
    ]
  );
  return result.insertId;
}

async function updatePhoto(
  id,
  {
    program_id,
    title,
    title_en,
    alt_text,
    alt_text_en,
    image_url,
    caption,
    caption_en,
    donate_url,
    sort_order,
  }
) {
  await query(
    `UPDATE media_photos
     SET program_id = ?, title = ?, title_en = ?, alt_text = ?, alt_text_en = ?,
         image_url = ?, caption = ?, caption_en = ?, donate_url = ?, sort_order = ?
     WHERE id = ?`,
    [
      program_id,
      title,
      title_en || null,
      alt_text,
      alt_text_en || null,
      image_url,
      caption || null,
      caption_en || null,
      donate_url,
      Number(sort_order) || 0,
      id,
    ]
  );
}

async function deletePhoto(id) {
  await query('DELETE FROM media_photos WHERE id = ?', [id]);
}

async function countPhotos() {
  const rows = await query('SELECT COUNT(*) AS total FROM media_photos');
  return Number(rows[0]?.total || 0);
}

module.exports = {
  getTopPhotos,
  getPaginatedPhotos,
  getAllPhotosForAdmin,
  getPhotoById,
  createPhoto,
  updatePhoto,
  deletePhoto,
  countPhotos,
};
