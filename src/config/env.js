'use strict';

const dotenv = require('dotenv');
dotenv.config();

function stripTrailingSlash(url) {
  return String(url || '').replace(/\/+$/, '');
}

const nodeEnv = process.env.NODE_ENV || 'development';
const siteUrl = stripTrailingSlash(process.env.SITE_URL || 'http://localhost:3000');
const isHttpsSite = siteUrl.startsWith('https://');

const env = {
  nodeEnv,
  isProd: nodeEnv === 'production',
  port: Number.parseInt(process.env.PORT || '3000', 10) || 3000,
  siteUrl,
  siteName: process.env.SITE_NAME || 'Program Palestina - Dompet Dhuafa',
  donationBaseUrl: stripTrailingSlash(
    process.env.DONATION_BASE_URL || 'https://digital.dompetdhuafa.org'
  ),
  trustProxy: process.env.TRUST_PROXY === 'true' || process.env.TRUST_PROXY === '1',
  cookieSecure:
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === 'true'
      : isHttpsSite,
  cspUpgradeInsecure:
    process.env.CSP_UPGRADE_INSECURE !== undefined
      ? process.env.CSP_UPGRADE_INSECURE === 'true'
      : isHttpsSite,

  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number.parseInt(process.env.DB_PORT || '3306', 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'dd_palestina',
    connectionLimit: Number.parseInt(process.env.DB_POOL_LIMIT || '10', 10) || 10,
  },

  jwtSecret:
    process.env.JWT_SECRET ||
    'dev_only_jwt_secret_ganti_segera_di_production_min_32_char',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  csrfSecret:
    process.env.CSRF_SECRET ||
    'dev_only_csrf_secret_ganti_segera_di_production_min_32_char',

  adminUsername: process.env.ADMIN_USERNAME || 'admin',
  adminPassword: process.env.ADMIN_PASSWORD || 'PalestinaPeduli2026!',
};

module.exports = env;
