'use strict';

const redirectRepo = require('../repositories/redirectRepo');

/**
 * Middleware Redirect Manager (301 / 302) untuk URL publik.
 * Mengabaikan /admin, /api, /robots.txt, /sitemap.xml, /theme.css agar tidak pernah mengunci panel admin.
 */
async function redirectHandler(req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return next();
  }

  try {
    const match = await redirectRepo.findActiveRedirect(req.path);
    if (!match) {
      return next();
    }

    redirectRepo.recordRedirectHit(match.id);
    return res.redirect(match.status_code, match.target_url);
  } catch {
    return next();
  }
}

module.exports = redirectHandler;
