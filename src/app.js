'use strict';

const path = require('path');
const express = require('express');
const compression = require('compression');
const cookieParser = require('cookie-parser');

const env = require('./config/env');
const { createSecurityMiddleware } = require('./middleware/security');
const redirectHandler = require('./middleware/redirectHandler');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { safeJsonLd } = require('./utils/seo');
const {
  formatDateId,
  formatDateLocalized,
  formatDuration,
  resolveImageVariants,
} = require('./utils/format');
const { buildDonationUrl } = require('./utils/utm');
const {
  getDictionary,
  getRoutesForLang,
  localizeSettings,
} = require('./utils/i18n');
const settingsRepo = require('./repositories/settingsRepo');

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

  // Global Template Helpers, Bahasa (ID / EN) & Dynamic Site Settings
  app.use(async (req, res, next) => {
    try {
      const isEnPath = req.path === '/en' || req.path.startsWith('/en/');
      const isApiEn = req.path.startsWith('/api/') && String(req.query.lang || '').toLowerCase() === 'en';
      const lang = isEnPath || isApiEn ? 'en' : 'id';

      const rawSettings = await settingsRepo.getSettings();
      const settings = localizeSettings(rawSettings, lang);
      const defaultDonateTarget = `${env.donationBaseUrl}${rawSettings.donation_default_path}`;

      res.locals.lang = lang;
      res.locals.t = getDictionary(lang);
      res.locals.routes = getRoutesForLang(lang);
      res.locals.switchPaths = { id: '/', en: '/en' };
      res.locals.rawSettings = rawSettings;
      res.locals.settings = settings;
      res.locals.settingsVersion = settingsRepo.getSettingsVersion();
      res.locals.siteName = settingsRepo.getFullSiteName(settings);
      res.locals.siteUrl = env.siteUrl;
      res.locals.donationBaseUrl = env.donationBaseUrl;
      res.locals.currentYear = new Date().getFullYear();
      res.locals.safeJsonLd = safeJsonLd;
      res.locals.formatDateId = formatDateId;
      res.locals.formatDate = (dateInput) => formatDateLocalized(dateInput, lang);
      res.locals.formatDuration = formatDuration;
      res.locals.resolveImageVariants = resolveImageVariants;
      res.locals.footerDonateUrl = buildDonationUrl(defaultDonateTarget, {
        medium: 'footer',
        campaign: 'program-palestina',
        content: 'footer_cta',
      });
      res.locals.navDonateUrl = buildDonationUrl(defaultDonateTarget, {
        medium: 'navbar',
        campaign: 'program-palestina',
        content: 'header_cta',
      });

      // Header X-Robots-Tag otomatis jika indexing dimatikan (contoh: server staging)
      if (rawSettings.seo_allow_indexing === '0' && !req.path.startsWith('/admin')) {
        res.set('X-Robots-Tag', 'noindex, nofollow');
      }
      next();
    } catch (err) {
      next(err);
    }
  });

  // Dynamic CSP-compliant Theme CSS (/theme.css)
  app.get('/theme.css', (req, res) => {
    const s = res.locals.rawSettings || settingsRepo.DEFAULT_SETTINGS;
    const primary = settingsRepo.normalizeHexColor(s.primary_color, '#006B3F');
    const primaryDark = settingsRepo.normalizeHexColor(s.primary_dark_color, '#004E2D');
    const accent = settingsRepo.normalizeHexColor(s.accent_color, '#C2410C');
    const accentHover = settingsRepo.darkenHexColor(accent, 0.8);

    res.type('text/css; charset=utf-8');
    res.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=60');
    res.send(
      `:root{--dd-green:${primary};--dd-green-dark:${primaryDark};--dd-accent:${accent};--dd-accent-hover:${accentHover};}\n`
    );
  });

  // Redirect Manager (301/302) sebelum route publik
  app.use(redirectHandler);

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
