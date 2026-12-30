'use strict';

const env = require('../config/env');
const { buildMeta } = require('../utils/seo');

function notFoundHandler(req, res) {
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
  }

  const meta = buildMeta({
    title: 'Halaman Tidak Ditemukan (404)',
    description: 'Halaman yang Anda cari tidak ditemukan di portal Program Palestina Dompet Dhuafa.',
    canonicalPath: req.path || '/',
    robots: 'noindex, follow',
  });

  return res.status(404).render('public/error', {
    statusCode: 404,
    title: 'Halaman Tidak Ditemukan',
    message:
      'Maaf, halaman yang Anda cari tidak tersedia atau telah dipindahkan. Anda dapat kembali ke beranda atau menjelajahi berita terbaru.',
    meta,
    jsonLdList: [],
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || err.status || 500;
  if (!env.isProd) {
    console.error('[App Error]', err);
  } else {
    console.error('[App Error]', err.message);
  }

  if (req.originalUrl.startsWith('/api/')) {
    return res.status(statusCode).json({
      error: statusCode >= 500 ? 'Terjadi kesalahan pada server.' : err.message,
    });
  }

  const meta = buildMeta({
    title: statusCode >= 500 ? 'Gangguan Server' : 'Permintaan Tidak Dapat Diproses',
    description: 'Terjadi kendala saat memproses permintaan Anda.',
    canonicalPath: req.path || '/',
    robots: 'noindex, nofollow',
  });

  const isDbConnError =
    err &&
    (err.code === 'ECONNREFUSED' ||
      err.code === 'ER_BAD_DB_ERROR' ||
      err.code === 'ER_ACCESS_DENIED_ERROR' ||
      err.code === 'PROTOCOL_CONNECTION_LOST');

  const userMessage = isDbConnError
    ? 'Koneksi ke database MySQL belum tersedia. Pastikan layanan MySQL aktif, konfigurasi .env sesuai, dan skema database telah diinisialisasi (npm run db:seed).'
    : statusCode >= 500
      ? 'Terjadi kendala teknis sementara. Silakan muat ulang beberapa saat lagi.'
      : err.message;

  return res.status(statusCode).render('public/error', {
    statusCode,
    title: statusCode >= 500 ? 'Terjadi Kendala Teknis' : 'Permintaan Ditolak',
    message: userMessage,
    meta,
    jsonLdList: [],
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
