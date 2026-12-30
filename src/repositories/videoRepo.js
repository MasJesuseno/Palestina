'use strict';

const { query, queryWithLimit } = require('../config/db');

async function getTopVideos(limit = 4) {
  const safeLimit = Math.max(1, Math.min(20, Number.parseInt(limit, 10) || 4));
  return queryWithLimit(
    `SELECT mv.id, mv.program_id, mv.title, mv.title_en, mv.thumbnail_url, mv.video_embed_url,
            mv.duration_sec, mv.donate_url, mv.sort_order, mv.created_at,
            p.title AS program_title, p.title_en AS program_title_en,
            p.slug AS program_slug, p.donate_url AS program_donate_url
     FROM media_videos mv
     INNER JOIN programs p ON p.id = mv.program_id
     ORDER BY mv.sort_order ASC, mv.created_at DESC, mv.id DESC
     LIMIT ?`,
    [safeLimit]
  );
}

async function getPaginatedVideos({ page = 1, pageSize = 6, programSlug = null } = {}) {
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeSize = Math.max(1, Math.min(24, Number.parseInt(pageSize, 10) || 6));
  const offset = (safePage - 1) * safeSize;

  const whereSql = programSlug ? 'WHERE p.slug = ?' : '';
  const params = programSlug ? [programSlug] : [];

  const countRows = await query(
    `SELECT COUNT(*) AS total
     FROM media_videos mv
     INNER JOIN programs p ON p.id = mv.program_id
     ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const items = await queryWithLimit(
    `SELECT mv.id, mv.program_id, mv.title, mv.title_en, mv.thumbnail_url, mv.video_embed_url,
            mv.duration_sec, mv.donate_url, mv.sort_order, mv.created_at,
            p.title AS program_title, p.title_en AS program_title_en,
            p.slug AS program_slug, p.donate_url AS program_donate_url
     FROM media_videos mv
     INNER JOIN programs p ON p.id = mv.program_id
     ${whereSql}
     ORDER BY mv.sort_order ASC, mv.created_at DESC, mv.id DESC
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

async function getAllVideosForAdmin() {
  return query(
    `SELECT mv.id, mv.program_id, mv.title, mv.title_en, mv.thumbnail_url, mv.video_embed_url,
            mv.duration_sec, mv.donate_url, mv.sort_order, mv.created_at,
            p.title AS program_title, p.slug AS program_slug
     FROM media_videos mv
     INNER JOIN programs p ON p.id = mv.program_id
     ORDER BY mv.sort_order ASC, mv.id DESC`
  );
}

async function getVideoById(id) {
  const rows = await query(
    `SELECT id, program_id, title, title_en, thumbnail_url, video_embed_url, duration_sec,
            donate_url, sort_order, created_at
     FROM media_videos
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function createVideo({
  program_id,
  title,
  title_en,
  thumbnail_url,
  video_embed_url,
  duration_sec,
  donate_url,
  sort_order,
}) {
  const result = await query(
    `INSERT INTO media_videos (
       program_id, title, title_en, thumbnail_url, video_embed_url,
       duration_sec, donate_url, sort_order
     )
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      program_id,
      title,
      title_en || null,
      thumbnail_url,
      video_embed_url,
      Math.max(0, Number.parseInt(duration_sec, 10) || 0),
      donate_url,
      Number(sort_order) || 0,
    ]
  );
  return result.insertId;
}

async function updateVideo(
  id,
  {
    program_id,
    title,
    title_en,
    thumbnail_url,
    video_embed_url,
    duration_sec,
    donate_url,
    sort_order,
  }
) {
  await query(
    `UPDATE media_videos
     SET program_id = ?, title = ?, title_en = ?, thumbnail_url = ?, video_embed_url = ?,
         duration_sec = ?, donate_url = ?, sort_order = ?
     WHERE id = ?`,
    [
      program_id,
      title,
      title_en || null,
      thumbnail_url,
      video_embed_url,
      Math.max(0, Number.parseInt(duration_sec, 10) || 0),
      donate_url,
      Number(sort_order) || 0,
      id,
    ]
  );
}

async function deleteVideo(id) {
  await query('DELETE FROM media_videos WHERE id = ?', [id]);
}

async function countVideos() {
  const rows = await query('SELECT COUNT(*) AS total FROM media_videos');
  return Number(rows[0]?.total || 0);
}

module.exports = {
  getTopVideos,
  getPaginatedVideos,
  getAllVideosForAdmin,
  getVideoById,
  createVideo,
  updateVideo,
  deleteVideo,
  countVideos,
};
