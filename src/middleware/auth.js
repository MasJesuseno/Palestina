'use strict';

const jwt = require('jsonwebtoken');
const env = require('../config/env');

const ADMIN_COOKIE_NAME = 'dd_admin_token';

function signAdminToken(admin) {
  return jwt.sign(
    {
      sub: String(admin.id),
      username: admin.username,
      fullName: admin.full_name || admin.username,
      role: admin.role || 'admin',
    },
    env.jwtSecret,
    {
      algorithm: 'HS256',
      expiresIn: env.jwtExpiresIn,
    }
  );
}

function setAdminAuthCookie(res, token) {
  res.cookie(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.cookieSecure,
    path: '/',
    maxAge: 8 * 60 * 60 * 1000,
  });
}

function clearAdminAuthCookie(res) {
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.cookieSecure,
    path: '/',
  });
}

function verifyAdminToken(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
}

function requireAdmin(req, res, next) {
  const token = req.cookies?.[ADMIN_COOKIE_NAME];
  const payload = verifyAdminToken(token);
  if (!payload) {
    clearAdminAuthCookie(res);
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(401).json({ error: 'Autentikasi diperlukan.' });
    }
    return res.redirect('/admin/login');
  }
  req.admin = payload;
  res.locals.admin = payload;
  return next();
}

module.exports = {
  ADMIN_COOKIE_NAME,
  signAdminToken,
  setAdminAuthCookie,
  clearAdminAuthCookie,
  verifyAdminToken,
  requireAdmin,
};
