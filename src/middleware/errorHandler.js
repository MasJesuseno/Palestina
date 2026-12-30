'use strict';

const env = require('../config/env');
const { buildMeta } = require('../utils/seo');
const { getDictionary } = require('../utils/i18n');

function notFoundHandler(req, res) {
  const lang = res.locals.lang || 'id';
  const t = res.locals.t || getDictionary(lang);

  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({
      error: lang === 'en' ? 'Endpoint not found.' : 'Endpoint tidak ditemukan.',
    });
  }

  const meta = buildMeta({
    title: `${t.error404Title} (404)`,
    description: t.error404Msg,
    canonicalPath: req.path || '/',
    lang,
    robots: 'noindex, follow',
    settings: res.locals.settings || null,
  });

  return res.status(404).render('public/error', {
    statusCode: 404,
    title: t.error404Title,
    message: t.error404Msg,
    meta,
    jsonLdList: [],
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const lang = res.locals.lang || 'id';
  const t = res.locals.t || getDictionary(lang);
  const statusCode = err.statusCode || err.status || 500;

  if (!env.isProd) {
    console.error('[App Error]', err);
  } else {
    console.error('[App Error]', err.message);
  }

  if (req.originalUrl.startsWith('/api/')) {
    return res.status(statusCode).json({
      error: statusCode >= 500 ? t.error500Msg : err.message,
    });
  }

  const meta = buildMeta({
    title: statusCode >= 500 ? t.error500Title : 'Error',
    description: t.error500Msg,
    canonicalPath: req.path || '/',
    lang,
    robots: 'noindex, nofollow',
    settings: res.locals.settings || null,
  });

  const isDbConnError =
    err &&
    (err.code === 'ECONNREFUSED' ||
      err.code === 'ER_BAD_DB_ERROR' ||
      err.code === 'ER_ACCESS_DENIED_ERROR' ||
      err.code === 'PROTOCOL_CONNECTION_LOST');

  const userMessage = isDbConnError
    ? lang === 'en'
      ? 'MySQL database connection is unavailable. Ensure MySQL is running and initialized (npm run db:seed).'
      : 'Koneksi ke database MySQL belum tersedia. Pastikan layanan MySQL aktif, konfigurasi .env sesuai, dan skema database telah diinisialisasi (npm run db:seed).'
    : statusCode >= 500
      ? t.error500Msg
      : err.message;

  return res.status(statusCode).render('public/error', {
    statusCode,
    title: statusCode >= 500 ? t.error500Title : 'Request Rejected',
    message: userMessage,
    meta,
    jsonLdList: [],
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
