'use strict';

const rateLimit = require('express-rate-limit');

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'Terlalu banyak permintaan ke API. Silakan coba lagi dalam beberapa menit.',
  },
});

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  handler: (req, res) => {
    res.status(429).render('admin/login', {
      title: 'Masuk Admin',
      error: 'Terlalu banyak percobaan login gagal. Coba lagi dalam 15 menit.',
      csrfToken: res.locals.csrfToken || '',
    });
  },
});

const adminMutationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: 'Terlalu banyak permintaan pada panel admin. Silakan tunggu sebentar.',
});

module.exports = {
  apiLimiter,
  adminLoginLimiter,
  adminMutationLimiter,
};
