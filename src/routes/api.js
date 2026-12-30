'use strict';

const express = require('express');
const { pingDb } = require('../config/db');
const { apiLimiter } = require('../middleware/rateLimit');
const programRepo = require('../repositories/programRepo');
const newsRepo = require('../repositories/newsRepo');
const photoRepo = require('../repositories/photoRepo');
const videoRepo = require('../repositories/videoRepo');
const faqRepo = require('../repositories/faqRepo');
const {
  buildDonationUrl,
  buildPhotoDonateUrl,
  buildVideoDonateUrl,
} = require('../utils/utm');
const {
  localizeProgram,
  localizeNews,
  localizePhoto,
  localizeVideo,
  localizeFaq,
} = require('../utils/i18n');

const router = express.Router();

router.use(apiLimiter);

router.get('/health', async (req, res) => {
  try {
    await pingDb();
    res.json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      status: 'degraded',
      database: 'disconnected',
      error: err.code || 'DB_UNAVAILABLE',
      timestamp: new Date().toISOString(),
    });
  }
});

router.get('/settings', (req, res) => {
  res.json({
    lang: res.locals.lang,
    data: res.locals.settings,
  });
});

router.get('/faqs', async (req, res, next) => {
  try {
    const lang = res.locals.lang;
    const faqs = await faqRepo.getActiveFaqs();
    res.json({
      lang,
      data: faqs.map((f) => localizeFaq(f, lang)),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/programs', async (req, res, next) => {
  try {
    const lang = res.locals.lang;
    const programs = await programRepo.getAllPrograms();
    res.json({
      lang,
      data: programs.map((p) => ({
        ...localizeProgram(p, lang),
        donate_link: buildDonationUrl(p.donate_url, {
          medium: 'program',
          campaign: p.slug,
          content: String(p.id),
        }),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/news', async (req, res, next) => {
  try {
    const lang = res.locals.lang;
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(20, Math.max(1, Number.parseInt(req.query.limit, 10) || 6));
    const programSlug = typeof req.query.program === 'string' ? req.query.program.trim() : null;
    const result = await newsRepo.getPaginatedNews({ page, pageSize, programSlug });
    res.json({
      lang,
      data: result.items.map((n) => localizeNews(n, lang)),
      meta: {
        page: result.page,
        pageSize: result.pageSize,
        total: result.total,
        totalPages: result.totalPages,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/photos', async (req, res, next) => {
  try {
    const lang = res.locals.lang;
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(24, Math.max(1, Number.parseInt(req.query.limit, 10) || 9));
    const programSlug = typeof req.query.program === 'string' ? req.query.program.trim() : null;
    const result = await photoRepo.getPaginatedPhotos({ page, pageSize, programSlug });
    res.json({
      lang,
      data: result.items.map((p) => ({
        ...localizePhoto(p, lang),
        donate_link: buildPhotoDonateUrl(p),
      })),
      meta: {
        page: result.page,
        pageSize: result.pageSize,
        total: result.total,
        totalPages: result.totalPages,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/videos', async (req, res, next) => {
  try {
    const lang = res.locals.lang;
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(20, Math.max(1, Number.parseInt(req.query.limit, 10) || 6));
    const programSlug = typeof req.query.program === 'string' ? req.query.program.trim() : null;
    const result = await videoRepo.getPaginatedVideos({ page, pageSize, programSlug });
    res.json({
      lang,
      data: result.items.map((v) => ({
        ...localizeVideo(v, lang),
        donate_link: buildVideoDonateUrl(v),
      })),
      meta: {
        page: result.page,
        pageSize: result.pageSize,
        total: result.total,
        totalPages: result.totalPages,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
