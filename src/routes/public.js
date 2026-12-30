'use strict';

const express = require('express');
const env = require('../config/env');
const programRepo = require('../repositories/programRepo');
const newsRepo = require('../repositories/newsRepo');
const photoRepo = require('../repositories/photoRepo');
const videoRepo = require('../repositories/videoRepo');
const { publicPageCache } = require('../middleware/security');
const {
  buildDonationUrl,
  buildPhotoDonateUrl,
  buildVideoDonateUrl,
} = require('../utils/utm');
const {
  buildMeta,
  buildOrganizationJsonLd,
  buildWebsiteJsonLd,
  buildBreadcrumbJsonLd,
  buildNewsArticleJsonLd,
  buildVideoObjectJsonLd,
  buildFaqJsonLd,
} = require('../utils/seo');

const router = express.Router();

const HOME_FAQS = [
  {
    question: 'Bagaimana alur donasi Program Palestina melalui Dompet Dhuafa?',
    answer:
      'Klik tombol donasi pada program, foto, atau video yang ingin Anda dukung. Anda akan diarahkan secara aman ke portal donasi resmi digital.dompetdhuafa.org untuk memilih nominal serta metode pembayaran (transfer bank, QRIS, e-wallet, atau kartu).',
  },
  {
    question: 'Bantuan apa saja yang disalurkan untuk warga Palestina?',
    answer:
      'Bantuan difokuskan pada kebutuhan paling mendesak di lapangan, meliputi dapur umum dan makanan hangat, paket sembako keluarga, layanan medis & ambulans darurat, truk air bersih & sanitasi, perlengkapan musim dingin, serta ruang ramah anak.',
  },
  {
    question: 'Apakah penyaluran donasi Palestina dapat dipantau secara transparan?',
    answer:
      'Ya. Setiap tahap distribusi dilaporkan secara berkala melalui kanal Berita & Laporan Penyaluran di portal ini, dokumentasi foto dan video lapangan, serta laporan audit resmi Dompet Dhuafa.',
  },
  {
    question: 'Apakah donasi kemanusiaan Palestina dapat disalurkan dalam bentuk zakat atau infak?',
    answer:
      'Di portal resmi digital.dompetdhuafa.org, Anda dapat memilih akad donasi kemanusiaan (infak/sedekah) maupun zakat sesuai ketentuan syariah yang berlaku di Dompet Dhuafa.',
  },
];

// ---------------------------------------------------------------------------
// GET / - Landing Page Program Palestina
// ---------------------------------------------------------------------------
router.get('/', publicPageCache, async (req, res, next) => {
  try {
    const [programs, latestNews, photos, videos] = await Promise.all([
      programRepo.getAllPrograms(),
      newsRepo.getLatestNews(3),
      photoRepo.getTopPhotos(6),
      videoRepo.getTopVideos(4),
    ]);

    const featuredPrograms = programs.filter((p) => p.is_featured).slice(0, 4);
    const displayPrograms = (featuredPrograms.length ? featuredPrograms : programs.slice(0, 4)).map(
      (p) => ({
        ...p,
        donateLink: buildDonationUrl(p.donate_url, {
          medium: 'program',
          campaign: p.slug,
          content: String(p.id),
        }),
      })
    );

    const enrichedPhotos = photos.map((photo) => ({
      ...photo,
      donateLink: buildPhotoDonateUrl(photo),
    }));

    const enrichedVideos = videos.map((video) => ({
      ...video,
      donateLink: buildVideoDonateUrl(video),
    }));

    const heroDonateUrl = buildDonationUrl(`${env.donationBaseUrl}/donasi/palestina`, {
      medium: 'hero',
      campaign: 'program-palestina',
      content: 'hero_primary',
    });

    const meta = buildMeta({
      title: 'Bantu Warga Gaza & Palestina Sekarang',
      description:
        'Salurkan donasi resmi Program Palestina Dompet Dhuafa untuk dapur umum Gaza, layanan medis & ambulans darurat, air bersih, dan selimut musim dingin. Cepat, transparan, amanah.',
      canonicalPath: '/',
      ogType: 'website',
      ogImage: '/images/og-default.png',
    });

    const jsonLdList = [
      buildOrganizationJsonLd(),
      buildWebsiteJsonLd(),
      buildFaqJsonLd(HOME_FAQS),
      ...enrichedVideos.map((v) => buildVideoObjectJsonLd(v)),
    ];

    res.render('public/home', {
      meta,
      jsonLdList,
      activeNav: 'home',
      heroDonateUrl,
      programs: displayPrograms,
      allPrograms: programs,
      latestNews,
      photos: enrichedPhotos,
      videos: enrichedVideos,
      faqs: HOME_FAQS,
    });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// GET /berita - Arsip Berita & Laporan Penyaluran dengan Pagination Ringan
// ---------------------------------------------------------------------------
router.get('/berita', publicPageCache, async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const programSlug = typeof req.query.program === 'string' ? req.query.program.trim() : '';

    const [programs, newsPage] = await Promise.all([
      programRepo.getAllPrograms(),
      newsRepo.getPaginatedNews({
        page,
        pageSize: 6,
        programSlug: programSlug || null,
      }),
    ]);

    const activeProgram = programSlug
      ? programs.find((p) => p.slug === programSlug) || null
      : null;

    const queryParts = [];
    if (activeProgram) queryParts.push(`program=${encodeURIComponent(activeProgram.slug)}`);
    if (newsPage.page > 1) queryParts.push(`page=${newsPage.page}`);
    const canonicalPath = `/berita${queryParts.length ? `?${queryParts.join('&')}` : ''}`;

    const pageTitle = activeProgram
      ? `Berita & Laporan: ${activeProgram.title}${newsPage.page > 1 ? ` - Halaman ${newsPage.page}` : ''}`
      : `Berita & Laporan Penyaluran Palestina${newsPage.page > 1 ? ` - Halaman ${newsPage.page}` : ''}`;

    const meta = buildMeta({
      title: pageTitle,
      description: activeProgram
        ? `Kabar terkini dan laporan distribusi program ${activeProgram.title} oleh Dompet Dhuafa untuk masyarakat Palestina.`
        : 'Ikuti berita terbaru dan laporan penyaluran bantuan kemanusiaan Program Palestina Dompet Dhuafa di Gaza dan sekitarnya.',
      canonicalPath,
      ogType: 'website',
    });

    const breadcrumbs = [
      { name: 'Beranda', url: '/' },
      { name: 'Berita & Laporan', url: '/berita' },
    ];
    if (activeProgram) {
      breadcrumbs.push({
        name: activeProgram.title,
        url: `/berita?program=${encodeURIComponent(activeProgram.slug)}`,
      });
    }

    res.render('public/news-list', {
      meta,
      jsonLdList: [buildOrganizationJsonLd(), buildBreadcrumbJsonLd(breadcrumbs)],
      activeNav: 'berita',
      programs,
      activeProgram,
      newsItems: newsPage.items,
      pagination: {
        page: newsPage.page,
        totalPages: newsPage.totalPages,
        total: newsPage.total,
        basePath: '/berita',
        extraQuery: activeProgram ? `program=${encodeURIComponent(activeProgram.slug)}` : '',
      },
      breadcrumbs,
    });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// GET /berita/:slug - Halaman Detail Berita Lengkap + NewsArticle JSON-LD
// ---------------------------------------------------------------------------
router.get('/berita/:slug', publicPageCache, async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').trim();
    const article = await newsRepo.getNewsBySlug(slug);

    if (!article) {
      return next();
    }

    const [relatedNews, allPrograms] = await Promise.all([
      newsRepo.getRelatedNews(article.id, article.program_id, 3),
      programRepo.getAllPrograms(),
    ]);

    const programDonateUrl = buildDonationUrl(article.program_donate_url, {
      medium: 'news',
      campaign: article.program_slug,
      content: String(article.id),
    });

    const meta = buildMeta({
      title: article.seo_title || article.title,
      description: article.seo_description || article.excerpt,
      canonicalPath: `/berita/${article.slug}`,
      ogType: 'article',
      ogImage: article.cover_image,
      publishedTime: article.published_at ? new Date(article.published_at).toISOString() : null,
      modifiedTime: article.published_at ? new Date(article.published_at).toISOString() : null,
    });

    const breadcrumbs = [
      { name: 'Beranda', url: '/' },
      { name: 'Berita', url: '/berita' },
      { name: article.title, url: `/berita/${article.slug}` },
    ];

    const jsonLdList = [
      buildOrganizationJsonLd(),
      buildBreadcrumbJsonLd(breadcrumbs),
      buildNewsArticleJsonLd(article),
    ];

    res.render('public/news-detail', {
      meta,
      jsonLdList,
      activeNav: 'berita',
      article,
      programDonateUrl,
      relatedNews,
      allPrograms,
      breadcrumbs,
    });
  } catch (err) {
    next(err);
  }
});

// ---------------------------------------------------------------------------
// GET /galeri - Arsip Galeri Foto & Video dengan Pagination Ringan
// ---------------------------------------------------------------------------
router.get('/galeri', publicPageCache, async (req, res, next) => {
  try {
    const tab = req.query.tab === 'video' ? 'video' : 'foto';
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const programSlug = typeof req.query.program === 'string' ? req.query.program.trim() : '';

    const [programs, photoResult, videoResult] = await Promise.all([
      programRepo.getAllPrograms(),
      photoRepo.getPaginatedPhotos({
        page: tab === 'foto' ? page : 1,
        pageSize: 9,
        programSlug: programSlug || null,
      }),
      videoRepo.getPaginatedVideos({
        page: tab === 'video' ? page : 1,
        pageSize: 6,
        programSlug: programSlug || null,
      }),
    ]);

    const activeProgram = programSlug
      ? programs.find((p) => p.slug === programSlug) || null
      : null;

    const photos = photoResult.items.map((photo) => ({
      ...photo,
      donateLink: buildPhotoDonateUrl(photo),
    }));

    const videos = videoResult.items.map((video) => ({
      ...video,
      donateLink: buildVideoDonateUrl(video),
    }));

    const activeResult = tab === 'video' ? videoResult : photoResult;
    const queryParts = [`tab=${tab}`];
    if (activeProgram) queryParts.push(`program=${encodeURIComponent(activeProgram.slug)}`);
    if (activeResult.page > 1) queryParts.push(`page=${activeResult.page}`);
    const canonicalPath = `/galeri?${queryParts.join('&')}`;

    const pageTitle =
      tab === 'video'
        ? `Galeri Video Kemanusiaan Palestina${activeProgram ? ` - ${activeProgram.title}` : ''}`
        : `Galeri Foto Kemanusiaan Palestina${activeProgram ? ` - ${activeProgram.title}` : ''}`;

    const meta = buildMeta({
      title: pageTitle,
      description:
        'Dokumentasi foto dan video penyaluran bantuan kemanusiaan Program Palestina Dompet Dhuafa. Klik untuk mendukung langsung program terkait di digital.dompetdhuafa.org.',
      canonicalPath,
      ogType: 'website',
    });

    const breadcrumbs = [
      { name: 'Beranda', url: '/' },
      { name: 'Galeri Dokumentasi', url: '/galeri' },
    ];

    const jsonLdList = [
      buildOrganizationJsonLd(),
      buildBreadcrumbJsonLd(breadcrumbs),
      ...(tab === 'video' ? videos.map((v) => buildVideoObjectJsonLd(v)) : []),
    ];

    const extraParts = [`tab=${tab}`];
    if (activeProgram) {
      extraParts.push(`program=${encodeURIComponent(activeProgram.slug)}`);
    }

    res.render('public/gallery', {
      meta,
      jsonLdList,
      activeNav: 'galeri',
      tab,
      programs,
      activeProgram,
      photos,
      videos,
      photoTotal: photoResult.total,
      videoTotal: videoResult.total,
      pagination: {
        page: activeResult.page,
        totalPages: activeResult.totalPages,
        total: activeResult.total,
        basePath: '/galeri',
        extraQuery: extraParts.join('&'),
      },
      breadcrumbs,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
