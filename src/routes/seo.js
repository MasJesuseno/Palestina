'use strict';

const express = require('express');
const env = require('../config/env');
const programRepo = require('../repositories/programRepo');
const newsRepo = require('../repositories/newsRepo');

const router = express.Router();

function xmlEscape(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toIsoDate(val) {
  const d = val ? new Date(val) : new Date();
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

// ---------------------------------------------------------------------------
// GET /robots.txt
// ---------------------------------------------------------------------------
router.get('/robots.txt', (req, res) => {
  res.type('text/plain; charset=utf-8');
  res.set('Cache-Control', 'public, max-age=3600');
  const lines = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin/',
    'Disallow: /api/',
    '',
    `Sitemap: ${env.siteUrl}/sitemap.xml`,
    '',
  ];
  res.send(lines.join('\n'));
});

// ---------------------------------------------------------------------------
// GET /sitemap.xml - Dinamis dari MySQL (Program & Berita Aktif)
// ---------------------------------------------------------------------------
router.get('/sitemap.xml', async (req, res, next) => {
  try {
    const [programs, newsList] = await Promise.all([
      programRepo.getAllPrograms(),
      newsRepo.getActiveNewsForSitemap(),
    ]);

    const nowIso = new Date().toISOString();
    const urls = [
      {
        loc: `${env.siteUrl}/`,
        lastmod: nowIso,
        changefreq: 'daily',
        priority: '1.0',
      },
      {
        loc: `${env.siteUrl}/berita`,
        lastmod: newsList[0]?.published_at ? toIsoDate(newsList[0].published_at) : nowIso,
        changefreq: 'daily',
        priority: '0.9',
      },
      {
        loc: `${env.siteUrl}/galeri`,
        lastmod: nowIso,
        changefreq: 'weekly',
        priority: '0.8',
      },
    ];

    // Tambahkan URL filter program aktif agar setiap slug program terindeks rapi
    for (const prog of programs) {
      urls.push({
        loc: `${env.siteUrl}/berita?program=${encodeURIComponent(prog.slug)}`,
        lastmod: toIsoDate(prog.updated_at),
        changefreq: 'weekly',
        priority: '0.7',
      });
    }

    // Tambahkan seluruh halaman detail berita aktif
    for (const item of newsList) {
      urls.push({
        loc: `${env.siteUrl}/berita/${encodeURIComponent(item.slug)}`,
        lastmod: toIsoDate(item.published_at),
        changefreq: 'monthly',
        priority: '0.8',
      });
    }

    const xmlEntries = urls
      .map(
        (u) =>
          `  <url>\n` +
          `    <loc>${xmlEscape(u.loc)}</loc>\n` +
          `    <lastmod>${xmlEscape(u.lastmod)}</lastmod>\n` +
          `    <changefreq>${u.changefreq}</changefreq>\n` +
          `    <priority>${u.priority}</priority>\n` +
          `  </url>`
      )
      .join('\n');

    const xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      `${xmlEntries}\n` +
      `</urlset>\n`;

    res.type('application/xml; charset=utf-8');
    res.set('Cache-Control', 'public, max-age=900');
    res.send(xml);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
