'use strict';

const express = require('express');
const { pingDb } = require('../config/db');
const { apiLimiter } = require('../middleware/rateLimit');
const programRepo = require('../repositories/programRepo');
const newsRepo = require('../repositories/newsRepo');
const photoRepo = require('../repositories/photoRepo');
const videoRepo = require('../repositories/videoRepo');
const {
  buildDonationUrl,
  buildPhotoDonateUrl,
  buildVideoDonateUrl,
} = require('../utils/utm');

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

router.get('/programs', async (req, res, next) => {
  try {
    const programs = await programRepo.getAllPrograms();
    res.json({
      data: programs.map((p) => ({
        ...p,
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
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(20, Math.max(1, Number.parseInt(req.query.limit, 10) || 6));
    const programSlug = typeof req.query.program === 'string' ? req.query.program.trim() : null;
    const result = await newsRepo.getPaginatedNews({ page, pageSize, programSlug });
    res.json({
      data: result.items,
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
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(24, Math.max(1, Number.parseInt(req.query.limit, 10) || 9));
    const programSlug = typeof req.query.program === 'string' ? req.query.program.trim() : null;
    const result = await photoRepo.getPaginatedPhotos({ page, pageSize, programSlug });
    res.json({
      data: result.items.map((p) => ({
        ...p,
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
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(20, Math.max(1, Number.parseInt(req.query.limit, 10) || 6));
    const programSlug = typeof req.query.program === 'string' ? req.query.program.trim() : null;
    const result = await videoRepo.getPaginatedVideos({ page, pageSize, programSlug });
    res.json({
      data: result.items.map((v) => ({
        ...v,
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
