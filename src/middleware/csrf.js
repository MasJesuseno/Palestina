'use strict';

const crypto = require('crypto');
const env = require('../config/env');

const CSRF_COOKIE_NAME = 'dd_csrf_token';

function signNonce(nonce) {
  return crypto
    .createHmac('sha256', env.csrfSecret)
    .update(nonce)
    .digest('hex');
}

function generateCsrfToken() {
  const nonce = crypto.randomBytes(24).toString('hex');
  return `${nonce}.${signNonce(nonce)}`;
}

function isValidSignedToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [nonce, sig] = parts;
  if (!nonce || !sig) return false;
  const expected = signNonce(nonce);
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

/**
 * Middleware: pastikan cookie CSRF tersedia dan isi res.locals.csrfToken.
 */
function ensureCsrfToken(req, res, next) {
  let token = req.cookies?.[CSRF_COOKIE_NAME];
  if (!isValidSignedToken(token)) {
    token = generateCsrfToken();
    res.cookie(CSRF_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.cookieSecure,
      path: '/',
      maxAge: 12 * 60 * 60 * 1000,
    });
  }
  res.locals.csrfToken = token;
  next();
}

/**
 * Middleware: verifikasi CSRF token pada request mutasi (POST/PUT/PATCH/DELETE).
 */
function verifyCsrfToken(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const submittedToken =
    (req.body && typeof req.body._csrf === 'string' && req.body._csrf) ||
    req.get('x-csrf-token') ||
    '';

  if (!isValidSignedToken(cookieToken) || !isValidSignedToken(submittedToken)) {
    if (req.originalUrl.startsWith('/admin/api/') || req.originalUrl.startsWith('/api/')) {
      return res.status(403).json({
        error: 'Token keamanan (CSRF) tidak valid atau kedaluwarsa. Muat ulang halaman.',
      });
    }
    return res.status(403).render('public/error', {
      statusCode: 403,
      title: 'Token Keamanan Tidak Valid',
      message:
        'Permintaan tidak dapat diproses karena token keamanan (CSRF) tidak valid atau kedaluwarsa. Silakan muat ulang halaman dan coba lagi.',
    });
  }

  const a = Buffer.from(cookieToken, 'utf8');
  const b = Buffer.from(submittedToken, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    if (req.originalUrl.startsWith('/admin/api/') || req.originalUrl.startsWith('/api/')) {
      return res.status(403).json({ error: 'Validasi CSRF gagal. Muat ulang halaman.' });
    }
    return res.status(403).render('public/error', {
      statusCode: 403,
      title: 'Token Keamanan Tidak Cocok',
      message:
        'Validasi CSRF gagal. Silakan kembali ke halaman sebelumnya, muat ulang formulir, lalu kirim ulang.',
    });
  }

  return next();
}

module.exports = {
  CSRF_COOKIE_NAME,
  generateCsrfToken,
  isValidSignedToken,
  ensureCsrfToken,
  verifyCsrfToken,
};
