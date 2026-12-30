'use strict';

const path = require('path');
const express = require('express');
const compression = require('compression');
const cookieParser = require('cookie-parser');

const env = require('./config/env');
const { createSecurityMiddleware } = require('./middleware/security');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { safeJsonLd } = require('./utils/seo');
const { formatDateId, formatDuration, resolveImageVariants } = require('./utils/format');
const { buildDonationUrl } = require('./utils/utm');

const publicRoutes = require('./routes/public');
const seoRoutes = require('./routes/seo');
const apiRoutes = require('./routes/api');
const adminRoutes = require('./routes/admin');

function createApp() {
  const app = express();

  app.disable('x-powered-by');
  if (env.trustProxy) {
    app.set('trust proxy', 1);
  }

  // View Engine: EJS (Server-Side Rendering penuh untuk SEO)
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, '..', 'views'));

  // Keamanan HTTP Header (Helmet + CSP ketat) & Kompresi Gzip/Brotli
  app.use(createSecurityMiddleware());
  app.use(compression({ threshold: 1024 }));

  // Body & Cookie Parsers
  app.use(express.urlencoded({ extended: false, limit: '256kb' }));
  app.use(express.json({ limit: '128kb' }));
  app.use(cookieParser());

  // Static Assets dengan Cache-Control terukur
  const publicDir = path.join(__dirname, '..', 'public');
  app.use(
    express.static(publicDir, {
      etag: true,
      lastModified: true,
      maxAge: env.isProd ? '30d' : '1h',
      setHeaders: (res, filePath) => {
        if (/\.(webp|jpe?g|png|svg|ico|woff2)$/i.test(filePath)) {
          res.setHeader(
            'Cache-Control',
            env.isProd ? 'public, max-age=31536000, immutable' : 'public, max-age=3600'
          );
        } else if (/\.(css|js)$/i.test(filePath)) {
          res.setHeader(
            'Cache-Control',
            env.isProd ? 'public, max-age=604800, stale-while-revalidate=86400' : 'public, max-age=300'
          );
        }
      },
    })
  );

  // Global Template Helpers
  app.use((req, res, next) => {
    res.locals.siteName = env.siteName;
    res.locals.siteUrl = env.siteUrl;
    res.locals.donationBaseUrl = env.donationBaseUrl;
    res.locals.currentYear = new Date().getFullYear();
    res.locals.safeJsonLd = safeJsonLd;
    res.locals.formatDateId = formatDateId;
    res.locals.formatDuration = formatDuration;
    res.locals.resolveImageVariants = resolveImageVariants;
    res.locals.footerDonateUrl = buildDonationUrl(`${env.donationBaseUrl}/donasi/palestina`, {
      medium: 'footer',
      campaign: 'program-palestina',
      content: 'footer_cta',
    });
    res.locals.navDonateUrl = buildDonationUrl(`${env.donationBaseUrl}/donasi/palestina`, {
      medium: 'navbar',
      campaign: 'program-palestina',
      content: 'header_cta',
    });
    next();
  });

  // Routes
  app.use('/', seoRoutes);
  app.use('/', publicRoutes);
  app.use('/api', apiRoutes);
  app.use('/admin', adminRoutes);

  // 404 & Error Handlers
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
