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

function renderBilingualUrlPair({ idPath, enPath, lastmod, changefreq, priority }) {
  const idUrl = `${env.siteUrl}${idPath}`;
  const enUrl = `${env.siteUrl}${enPath}`;
  const xhtmlLinks =
    `    <xhtml:link rel="alternate" hreflang="id" href="${xmlEscape(idUrl)}"/>\n` +
    `    <xhtml:link rel="alternate" hreflang="en" href="${xmlEscape(enUrl)}"/>\n` +
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${xmlEscape(idUrl)}"/>`;

  return [idUrl, enUrl]
    .map(
      (loc) =>
        `  <url>\n` +
        `    <loc>${xmlEscape(loc)}</loc>\n` +
        `${xhtmlLinks}\n` +
        `    <lastmod>${xmlEscape(lastmod)}</lastmod>\n` +
        `    <changefreq>${changefreq}</changefreq>\n` +
        `    <priority>${priority}</priority>\n` +
        `  </url>`
    )
    .join('\n');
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
// GET /sitemap.xml - Dinamis Bilingual (ID & EN + xhtml:link hreflang)
// ---------------------------------------------------------------------------
router.get('/sitemap.xml', async (req, res, next) => {
  try {
    const [programs, newsList] = await Promise.all([
      programRepo.getAllPrograms(),
      newsRepo.getActiveNewsForSitemap(),
    ]);

    const nowIso = new Date().toISOString();
    const latestNewsDate = newsList[0]?.published_at ? toIsoDate(newsList[0].published_at) : nowIso;

    const pairs = [
      {
        idPath: '/',
        enPath: '/en',
        lastmod: nowIso,
        changefreq: 'daily',
        priority: '1.0',
      },
      {
        idPath: '/berita',
        enPath: '/en/news',
        lastmod: latestNewsDate,
        changefreq: 'daily',
        priority: '0.9',
      },
      {
        idPath: '/galeri',
        enPath: '/en/gallery',
        lastmod: nowIso,
        changefreq: 'weekly',
        priority: '0.8',
      },
    ];

    for (const prog of programs) {
      const slug = encodeURIComponent(prog.slug);
      pairs.push({
        idPath: `/berita?program=${slug}`,
        enPath: `/en/news?program=${slug}`,
        lastmod: toIsoDate(prog.updated_at),
        changefreq: 'weekly',
        priority: '0.7',
      });
    }

    for (const item of newsList) {
      const slug = encodeURIComponent(item.slug);
      pairs.push({
        idPath: `/berita/${slug}`,
        enPath: `/en/news/${slug}`,
        lastmod: toIsoDate(item.published_at),
        changefreq: 'monthly',
        priority: '0.8',
      });
    }

    const xmlEntries = pairs.map(renderBilingualUrlPair).join('\n');

    const xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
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
