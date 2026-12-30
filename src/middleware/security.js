'use strict';

const helmet = require('helmet');
const env = require('../config/env');

function createSecurityMiddleware() {
  const directives = {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", 'https://www.googletagmanager.com'],
    styleSrc: ["'self'"],
    imgSrc: ["'self'", 'data:', 'https:'],
    fontSrc: ["'self'"],
    connectSrc: [
      "'self'",
      'https://www.google-analytics.com',
      'https://region1.google-analytics.com',
      'https://www.googletagmanager.com',
    ],
    frameSrc: [
      "'self'",
      'https://www.youtube-nocookie.com',
      'https://www.youtube.com',
      'https://player.vimeo.com',
      'https://www.googletagmanager.com',
    ],
    objectSrc: ["'none'"],
    baseUri: ["'self'"],
    formAction: ["'self'"],
    frameAncestors: ["'self'"],
  };

  if (env.cspUpgradeInsecure) {
    directives.upgradeInsecureRequests = [];
  } else {
    directives.upgradeInsecureRequests = null;
  }

  return helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives,
    },
    crossOriginEmbedderPolicy: false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  });
}

/**
 * Header cache untuk halaman publik SSR (mendukung CDN/reverse proxy ringan)
 */
function publicPageCache(req, res, next) {
  if (req.method === 'GET') {
    res.set('Cache-Control', 'public, max-age=180, stale-while-revalidate=60');
  }
  next();
}

function noStoreCache(req, res, next) {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.set('Pragma', 'no-cache');
  next();
}

module.exports = {
  createSecurityMiddleware,
  publicPageCache,
  noStoreCache,
};
