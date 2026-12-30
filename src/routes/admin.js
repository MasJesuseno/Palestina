'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const env = require('../config/env');
const { noStoreCache } = require('../middleware/security');
const { adminLoginLimiter, adminMutationLimiter } = require('../middleware/rateLimit');
const {
  signAdminToken,
  setAdminAuthCookie,
  clearAdminAuthCookie,
  verifyAdminToken,
  requireAdmin,
  ADMIN_COOKIE_NAME,
} = require('../middleware/auth');
const { ensureCsrfToken, verifyCsrfToken } = require('../middleware/csrf');
const { verifyPassword } = require('../utils/password');
const { slugify, formatDateTimeInput, formatMysqlDatetime } = require('../utils/format');
const {
  sanitizeArticleHtml,
  sanitizeImageUrl,
  detectSafeImageType,
  normalizeVideoEmbedUrl,
} = require('../utils/sanitize');
const { buildDonationUrl } = require('../utils/utm');
const { translateText } = require('../utils/translate');
const { collectSystemHealth } = require('../utils/systemHealth');

const adminRepo = require('../repositories/adminRepo');
const programRepo = require('../repositories/programRepo');
const newsRepo = require('../repositories/newsRepo');
const photoRepo = require('../repositories/photoRepo');
const videoRepo = require('../repositories/videoRepo');
const settingsRepo = require('../repositories/settingsRepo');
const faqRepo = require('../repositories/faqRepo');
const redirectRepo = require('../repositories/redirectRepo');

const router = express.Router();

router.use(noStoreCache);
router.use(ensureCsrfToken);

// ---------------------------------------------------------------------------
// Auth Routes (/admin/login, /admin/logout)
// ---------------------------------------------------------------------------
router.get('/login', (req, res) => {
  const existing = verifyAdminToken(req.cookies?.[ADMIN_COOKIE_NAME]);
  if (existing) {
    return res.redirect('/admin');
  }
  return res.render('admin/login', {
    title: 'Masuk Panel Admin',
    error: null,
  });
});

router.post('/login', adminLoginLimiter, verifyCsrfToken, async (req, res, next) => {
  try {
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');

    if (!username || !password) {
      return res.status(400).render('admin/login', {
        title: 'Masuk Panel Admin',
        error: 'Username dan kata sandi wajib diisi.',
      });
    }

    let authenticatedAdmin = null;

    // 1. Cek akun di database MySQL (admin_users)
    try {
      const dbUser = await adminRepo.findByUsername(username);
      if (dbUser && (await verifyPassword(password, dbUser.password_hash))) {
        authenticatedAdmin = dbUser;
      }
    } catch {
      // Abaikan jika tabel admin_users belum terisi; lanjutkan ke fallback env
    }

    // 2. Fallback kredensial .env (berguna saat setup awal)
    if (
      !authenticatedAdmin &&
      username === env.adminUsername &&
      password === env.adminPassword
    ) {
      authenticatedAdmin = {
        id: 1,
        username: env.adminUsername,
        full_name: 'Administrator Program Palestina',
        role: 'admin',
      };
    }

    if (!authenticatedAdmin) {
      return res.status(401).render('admin/login', {
        title: 'Masuk Panel Admin',
        error: 'Username atau kata sandi tidak sesuai.',
      });
    }

    const token = signAdminToken(authenticatedAdmin);
    setAdminAuthCookie(res, token);
    return res.redirect('/admin');
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', verifyCsrfToken, (req, res) => {
  clearAdminAuthCookie(res);
  return res.redirect('/admin/login');
});

// ---------------------------------------------------------------------------
// Semua route di bawah wajib autentikasi Admin + Rate Limit + CSRF untuk mutasi
// ---------------------------------------------------------------------------
router.use(requireAdmin);
router.use(adminMutationLimiter);

// Dashboard
router.get('/', async (req, res, next) => {
  try {
    const [programCount, newsCount, photoCount, videoCount, faqCount, latestNews] = await Promise.all([
      programRepo.countPrograms(),
      newsRepo.countNews(),
      photoRepo.countPhotos(),
      videoRepo.countVideos(),
      faqRepo.countFaqs(),
      newsRepo.getLatestNews(5),
    ]);

    res.render('admin/dashboard', {
      title: 'Dashboard Admin',
      activeMenu: 'dashboard',
      stats: { programCount, newsCount, photoCount, videoCount, faqCount },
      latestNews,
      flash: req.query.msg || null,
      flashError: req.query.err || null,
    });
  } catch (err) {
    next(err);
  }
});

// ===========================================================================
// CRUD: PROGRAMS
// ===========================================================================
router.get('/programs', async (req, res, next) => {
  try {
    const programs = await programRepo.getAllPrograms();
    res.render('admin/programs', {
      title: 'Kelola Program',
      activeMenu: 'programs',
      programs,
      flash: req.query.msg || null,
      flashError: req.query.err || null,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/programs/new', (req, res) => {
  res.render('admin/program-form', {
    title: 'Tambah Program',
    activeMenu: 'programs',
    mode: 'create',
    program: {
      title: '',
      title_en: '',
      slug: '',
      summary: '',
      summary_en: '',
      category: 'Pangan & Nutrisi',
      category_en: 'Food & Nutrition',
      donate_url: `${env.donationBaseUrl}/donasi/palestina`,
      is_featured: 1,
    },
    error: null,
  });
});

router.post('/programs', verifyCsrfToken, async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim();
    const title_en = String(req.body.title_en || '').trim() || null;
    const slug = slugify(req.body.slug || title);
    const summary = String(req.body.summary || '').trim();
    const summary_en = String(req.body.summary_en || '').trim() || null;
    const category = String(req.body.category || '').trim() || 'Kemanusiaan';
    const category_en = String(req.body.category_en || '').trim() || null;
    const donate_url = buildDonationUrl(req.body.donate_url).split('?')[0];
    const is_featured = req.body.is_featured === '1' || req.body.is_featured === 'on';

    if (!title || !slug || !summary) {
      return res.status(400).render('admin/program-form', {
        title: 'Tambah Program',
        activeMenu: 'programs',
        mode: 'create',
        program: {
          title,
          title_en,
          slug,
          summary,
          summary_en,
          category,
          category_en,
          donate_url,
          is_featured: is_featured ? 1 : 0,
        },
        error: 'Judul (ID), slug, dan ringkasan program (ID) wajib diisi.',
      });
    }

    await programRepo.createProgram({
      title,
      title_en,
      slug,
      summary,
      summary_en,
      category,
      category_en,
      donate_url,
      is_featured,
    });

    return res.redirect('/admin/programs?msg=Program+berhasil+ditambahkan');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).render('admin/program-form', {
        title: 'Tambah Program',
        activeMenu: 'programs',
        mode: 'create',
        program: req.body,
        error: 'Slug program sudah digunakan. Gunakan slug lain yang unik.',
      });
    }
    return next(err);
  }
});

router.get('/programs/:id/edit', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const program = await programRepo.getProgramById(id);
    if (!program) {
      return res.redirect('/admin/programs?err=Program+tidak+ditemukan');
    }
    return res.render('admin/program-form', {
      title: 'Edit Program',
      activeMenu: 'programs',
      mode: 'edit',
      program,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/programs/:id', verifyCsrfToken, async (req, res, next) => {
  const id = Number.parseInt(req.params.id, 10);
  try {
    const title = String(req.body.title || '').trim();
    const title_en = String(req.body.title_en || '').trim() || null;
    const slug = slugify(req.body.slug || title);
    const summary = String(req.body.summary || '').trim();
    const summary_en = String(req.body.summary_en || '').trim() || null;
    const category = String(req.body.category || '').trim() || 'Kemanusiaan';
    const category_en = String(req.body.category_en || '').trim() || null;
    const donate_url = buildDonationUrl(req.body.donate_url).split('?')[0];
    const is_featured = req.body.is_featured === '1' || req.body.is_featured === 'on';

    if (!title || !slug || !summary) {
      return res.status(400).render('admin/program-form', {
        title: 'Edit Program',
        activeMenu: 'programs',
        mode: 'edit',
        program: {
          id,
          title,
          title_en,
          slug,
          summary,
          summary_en,
          category,
          category_en,
          donate_url,
          is_featured: is_featured ? 1 : 0,
        },
        error: 'Judul (ID), slug, dan ringkasan program (ID) wajib diisi.',
      });
    }

    await programRepo.updateProgram(id, {
      title,
      title_en,
      slug,
      summary,
      summary_en,
      category,
      category_en,
      donate_url,
      is_featured,
    });

    return res.redirect('/admin/programs?msg=Program+berhasil+diperbarui');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).render('admin/program-form', {
        title: 'Edit Program',
        activeMenu: 'programs',
        mode: 'edit',
        program: { ...req.body, id },
        error: 'Slug program sudah dipakai oleh program lain.',
      });
    }
    return next(err);
  }
});

router.post('/programs/:id/delete', verifyCsrfToken, async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    await programRepo.deleteProgram(id);
    return res.redirect('/admin/programs?msg=Program+berhasil+dihapus');
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.redirect(
        '/admin/programs?err=Program+tidak+dapat+dihapus+karena+masih+memiliki+berita,+foto,+atau+video+terkait'
      );
    }
    return next(err);
  }
});

// ===========================================================================
// CRUD: NEWS
// ===========================================================================
router.get('/news', async (req, res, next) => {
  try {
    const newsList = await newsRepo.getAllNewsForAdmin();
    res.render('admin/news', {
      title: 'Kelola Berita',
      activeMenu: 'news',
      newsList,
      flash: req.query.msg || null,
      flashError: req.query.err || null,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/news/new', async (req, res, next) => {
  try {
    const programs = await programRepo.getAllPrograms();
    res.render('admin/news-form', {
      title: 'Tambah Berita',
      activeMenu: 'news',
      mode: 'create',
      programs,
      article: {
        program_id: programs[0]?.id || '',
        title: '',
        title_en: '',
        slug: '',
        excerpt: '',
        excerpt_en: '',
        content: '',
        content_en: '',
        cover_image: '/images/news-dapur-umum.webp',
        published_at_input: formatDateTimeInput(new Date()),
        seo_title: '',
        seo_title_en: '',
        seo_description: '',
        seo_description_en: '',
      },
      error: null,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/news', verifyCsrfToken, async (req, res, next) => {
  try {
    const programs = await programRepo.getAllPrograms();
    const program_id = Number.parseInt(req.body.program_id, 10);
    const title = String(req.body.title || '').trim();
    const title_en = String(req.body.title_en || '').trim() || null;
    const slug = slugify(req.body.slug || title);
    const excerpt = String(req.body.excerpt || '').trim();
    const excerpt_en = String(req.body.excerpt_en || '').trim() || null;
    const content = sanitizeArticleHtml(req.body.content);
    const content_en_raw = String(req.body.content_en || '').trim();
    const content_en = content_en_raw ? sanitizeArticleHtml(content_en_raw) : null;
    const cover_image = sanitizeImageUrl(req.body.cover_image, '/images/news-dapur-umum.webp');
    const published_at = formatMysqlDatetime(req.body.published_at);
    const seo_title = String(req.body.seo_title || '').trim() || null;
    const seo_title_en = String(req.body.seo_title_en || '').trim() || null;
    const seo_description = String(req.body.seo_description || '').trim() || null;
    const seo_description_en = String(req.body.seo_description_en || '').trim() || null;

    if (!program_id || !title || !slug || !excerpt || !content) {
      return res.status(400).render('admin/news-form', {
        title: 'Tambah Berita',
        activeMenu: 'news',
        mode: 'create',
        programs,
        article: {
          ...req.body,
          slug,
          published_at_input: req.body.published_at || formatDateTimeInput(new Date()),
        },
        error: 'Program, judul (ID), slug, ringkasan (ID), dan konten berita (ID) wajib diisi.',
      });
    }

    await newsRepo.createNews({
      program_id,
      title,
      title_en,
      slug,
      excerpt,
      excerpt_en,
      content,
      content_en,
      cover_image,
      published_at,
      seo_title,
      seo_title_en,
      seo_description,
      seo_description_en,
    });

    return res.redirect('/admin/news?msg=Berita+berhasil+ditambahkan');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      const programs = await programRepo.getAllPrograms();
      return res.status(400).render('admin/news-form', {
        title: 'Tambah Berita',
        activeMenu: 'news',
        mode: 'create',
        programs,
        article: {
          ...req.body,
          published_at_input: req.body.published_at || formatDateTimeInput(new Date()),
        },
        error: 'Slug berita sudah digunakan. Gunakan slug yang berbeda.',
      });
    }
    return next(err);
  }
});

router.get('/news/:id/edit', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const [article, programs] = await Promise.all([
      newsRepo.getNewsById(id),
      programRepo.getAllPrograms(),
    ]);
    if (!article) {
      return res.redirect('/admin/news?err=Berita+tidak+ditemukan');
    }
    return res.render('admin/news-form', {
      title: 'Edit Berita',
      activeMenu: 'news',
      mode: 'edit',
      programs,
      article: {
        ...article,
        published_at_input: formatDateTimeInput(article.published_at),
      },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/news/:id', verifyCsrfToken, async (req, res, next) => {
  const id = Number.parseInt(req.params.id, 10);
  try {
    const programs = await programRepo.getAllPrograms();
    const program_id = Number.parseInt(req.body.program_id, 10);
    const title = String(req.body.title || '').trim();
    const title_en = String(req.body.title_en || '').trim() || null;
    const slug = slugify(req.body.slug || title);
    const excerpt = String(req.body.excerpt || '').trim();
    const excerpt_en = String(req.body.excerpt_en || '').trim() || null;
    const content = sanitizeArticleHtml(req.body.content);
    const content_en_raw = String(req.body.content_en || '').trim();
    const content_en = content_en_raw ? sanitizeArticleHtml(content_en_raw) : null;
    const cover_image = sanitizeImageUrl(req.body.cover_image, '/images/news-dapur-umum.webp');
    const published_at = formatMysqlDatetime(req.body.published_at);
    const seo_title = String(req.body.seo_title || '').trim() || null;
    const seo_title_en = String(req.body.seo_title_en || '').trim() || null;
    const seo_description = String(req.body.seo_description || '').trim() || null;
    const seo_description_en = String(req.body.seo_description_en || '').trim() || null;

    if (!program_id || !title || !slug || !excerpt || !content) {
      return res.status(400).render('admin/news-form', {
        title: 'Edit Berita',
        activeMenu: 'news',
        mode: 'edit',
        programs,
        article: {
          ...req.body,
          id,
          slug,
          published_at_input: req.body.published_at || formatDateTimeInput(new Date()),
        },
        error: 'Program, judul (ID), slug, ringkasan (ID), dan konten berita (ID) wajib diisi.',
      });
    }

    await newsRepo.updateNews(id, {
      program_id,
      title,
      title_en,
      slug,
      excerpt,
      excerpt_en,
      content,
      content_en,
      cover_image,
      published_at,
      seo_title,
      seo_title_en,
      seo_description,
      seo_description_en,
    });

    return res.redirect('/admin/news?msg=Berita+berhasil+diperbarui');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      const programs = await programRepo.getAllPrograms();
      return res.status(400).render('admin/news-form', {
        title: 'Edit Berita',
        activeMenu: 'news',
        mode: 'edit',
        programs,
        article: {
          ...req.body,
          id,
          published_at_input: req.body.published_at || formatDateTimeInput(new Date()),
        },
        error: 'Slug berita sudah digunakan oleh artikel lain.',
      });
    }
    return next(err);
  }
});

router.post('/news/:id/delete', verifyCsrfToken, async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    await newsRepo.deleteNews(id);
    return res.redirect('/admin/news?msg=Berita+berhasil+dihapus');
  } catch (err) {
    return next(err);
  }
});

// ===========================================================================
// CRUD: MEDIA PHOTOS
// ===========================================================================
router.get('/photos', async (req, res, next) => {
  try {
    const photos = await photoRepo.getAllPhotosForAdmin();
    res.render('admin/photos', {
      title: 'Kelola Galeri Foto',
      activeMenu: 'photos',
      photos,
      flash: req.query.msg || null,
      flashError: req.query.err || null,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/photos/new', async (req, res, next) => {
  try {
    const programs = await programRepo.getAllPrograms();
    res.render('admin/photo-form', {
      title: 'Tambah Foto Galeri',
      activeMenu: 'photos',
      mode: 'create',
      programs,
      photo: {
        program_id: programs[0]?.id || '',
        title: '',
        title_en: '',
        alt_text: '',
        alt_text_en: '',
        image_url: '/images/photo-dapur-umum.webp',
        caption: '',
        caption_en: '',
        donate_url: `${env.donationBaseUrl}/donasi/palestina`,
        sort_order: 1,
      },
      error: null,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/photos', verifyCsrfToken, async (req, res, next) => {
  try {
    const programs = await programRepo.getAllPrograms();
    const program_id = Number.parseInt(req.body.program_id, 10);
    const title = String(req.body.title || '').trim();
    const title_en = String(req.body.title_en || '').trim() || null;
    const alt_text = String(req.body.alt_text || '').trim();
    const alt_text_en = String(req.body.alt_text_en || '').trim() || null;
    const image_url = sanitizeImageUrl(req.body.image_url, '/images/photo-dapur-umum.webp');
    const caption = String(req.body.caption || '').trim();
    const caption_en = String(req.body.caption_en || '').trim() || null;
    const donate_url = buildDonationUrl(req.body.donate_url).split('?')[0];
    const sort_order = Number.parseInt(req.body.sort_order, 10) || 0;

    if (!program_id || !title || !alt_text || !image_url) {
      return res.status(400).render('admin/photo-form', {
        title: 'Tambah Foto Galeri',
        activeMenu: 'photos',
        mode: 'create',
        programs,
        photo: req.body,
        error: 'Program, judul foto (ID), alt text (ID), dan URL gambar wajib diisi.',
      });
    }

    await photoRepo.createPhoto({
      program_id,
      title,
      title_en,
      alt_text,
      alt_text_en,
      image_url,
      caption,
      caption_en,
      donate_url,
      sort_order,
    });

    return res.redirect('/admin/photos?msg=Foto+berhasil+ditambahkan');
  } catch (err) {
    return next(err);
  }
});

router.get('/photos/:id/edit', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const [photo, programs] = await Promise.all([
      photoRepo.getPhotoById(id),
      programRepo.getAllPrograms(),
    ]);
    if (!photo) {
      return res.redirect('/admin/photos?err=Foto+tidak+ditemukan');
    }
    return res.render('admin/photo-form', {
      title: 'Edit Foto Galeri',
      activeMenu: 'photos',
      mode: 'edit',
      programs,
      photo,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/photos/:id', verifyCsrfToken, async (req, res, next) => {
  const id = Number.parseInt(req.params.id, 10);
  try {
    const programs = await programRepo.getAllPrograms();
    const program_id = Number.parseInt(req.body.program_id, 10);
    const title = String(req.body.title || '').trim();
    const title_en = String(req.body.title_en || '').trim() || null;
    const alt_text = String(req.body.alt_text || '').trim();
    const alt_text_en = String(req.body.alt_text_en || '').trim() || null;
    const image_url = sanitizeImageUrl(req.body.image_url, '/images/photo-dapur-umum.webp');
    const caption = String(req.body.caption || '').trim();
    const caption_en = String(req.body.caption_en || '').trim() || null;
    const donate_url = buildDonationUrl(req.body.donate_url).split('?')[0];
    const sort_order = Number.parseInt(req.body.sort_order, 10) || 0;

    if (!program_id || !title || !alt_text || !image_url) {
      return res.status(400).render('admin/photo-form', {
        title: 'Edit Foto Galeri',
        activeMenu: 'photos',
        mode: 'edit',
        programs,
        photo: { ...req.body, id },
        error: 'Program, judul foto (ID), alt text (ID), dan URL gambar wajib diisi.',
      });
    }

    await photoRepo.updatePhoto(id, {
      program_id,
      title,
      title_en,
      alt_text,
      alt_text_en,
      image_url,
      caption,
      caption_en,
      donate_url,
      sort_order,
    });

    return res.redirect('/admin/photos?msg=Foto+berhasil+diperbarui');
  } catch (err) {
    return next(err);
  }
});

router.post('/photos/:id/delete', verifyCsrfToken, async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    await photoRepo.deletePhoto(id);
    return res.redirect('/admin/photos?msg=Foto+berhasil+dihapus');
  } catch (err) {
    return next(err);
  }
});

// ===========================================================================
// CRUD: MEDIA VIDEOS
// ===========================================================================
router.get('/videos', async (req, res, next) => {
  try {
    const videos = await videoRepo.getAllVideosForAdmin();
    res.render('admin/videos', {
      title: 'Kelola Galeri Video',
      activeMenu: 'videos',
      videos,
      flash: req.query.msg || null,
      flashError: req.query.err || null,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/videos/new', async (req, res, next) => {
  try {
    const programs = await programRepo.getAllPrograms();
    res.render('admin/video-form', {
      title: 'Tambah Video Galeri',
      activeMenu: 'videos',
      mode: 'create',
      programs,
      video: {
        program_id: programs[0]?.id || '',
        title: '',
        title_en: '',
        thumbnail_url: '/images/video-dapur-umum.webp',
        video_embed_url: 'https://www.youtube-nocookie.com/embed/',
        duration_sec: 120,
        donate_url: `${env.donationBaseUrl}/donasi/palestina`,
        sort_order: 1,
      },
      error: null,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/videos', verifyCsrfToken, async (req, res, next) => {
  try {
    const programs = await programRepo.getAllPrograms();
    const program_id = Number.parseInt(req.body.program_id, 10);
    const title = String(req.body.title || '').trim();
    const title_en = String(req.body.title_en || '').trim() || null;
    const thumbnail_url = sanitizeImageUrl(req.body.thumbnail_url, '/images/video-dapur-umum.webp');
    const video_embed_url = normalizeVideoEmbedUrl(req.body.video_embed_url);
    const duration_sec = Math.max(0, Number.parseInt(req.body.duration_sec, 10) || 0);
    const donate_url = buildDonationUrl(req.body.donate_url).split('?')[0];
    const sort_order = Number.parseInt(req.body.sort_order, 10) || 0;

    if (!program_id || !title || !video_embed_url) {
      return res.status(400).render('admin/video-form', {
        title: 'Tambah Video Galeri',
        activeMenu: 'videos',
        mode: 'create',
        programs,
        video: req.body,
        error:
          'Program, judul video (ID), dan URL embed video YouTube/Vimeo yang valid (HTTPS) wajib diisi.',
      });
    }

    await videoRepo.createVideo({
      program_id,
      title,
      title_en,
      thumbnail_url,
      video_embed_url,
      duration_sec,
      donate_url,
      sort_order,
    });

    return res.redirect('/admin/videos?msg=Video+berhasil+ditambahkan');
  } catch (err) {
    return next(err);
  }
});

router.get('/videos/:id/edit', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const [video, programs] = await Promise.all([
      videoRepo.getVideoById(id),
      programRepo.getAllPrograms(),
    ]);
    if (!video) {
      return res.redirect('/admin/videos?err=Video+tidak+ditemukan');
    }
    return res.render('admin/video-form', {
      title: 'Edit Video Galeri',
      activeMenu: 'videos',
      mode: 'edit',
      programs,
      video,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/videos/:id', verifyCsrfToken, async (req, res, next) => {
  const id = Number.parseInt(req.params.id, 10);
  try {
    const programs = await programRepo.getAllPrograms();
    const program_id = Number.parseInt(req.body.program_id, 10);
    const title = String(req.body.title || '').trim();
    const title_en = String(req.body.title_en || '').trim() || null;
    const thumbnail_url = sanitizeImageUrl(req.body.thumbnail_url, '/images/video-dapur-umum.webp');
    const video_embed_url = normalizeVideoEmbedUrl(req.body.video_embed_url);
    const duration_sec = Math.max(0, Number.parseInt(req.body.duration_sec, 10) || 0);
    const donate_url = buildDonationUrl(req.body.donate_url).split('?')[0];
    const sort_order = Number.parseInt(req.body.sort_order, 10) || 0;

    if (!program_id || !title || !video_embed_url) {
      return res.status(400).render('admin/video-form', {
        title: 'Edit Video Galeri',
        activeMenu: 'videos',
        mode: 'edit',
        programs,
        video: { ...req.body, id },
        error: 'Program, judul video (ID), dan URL embed YouTube/Vimeo HTTPS yang valid wajib diisi.',
      });
    }

    await videoRepo.updateVideo(id, {
      program_id,
      title,
      title_en,
      thumbnail_url,
      video_embed_url,
      duration_sec,
      donate_url,
      sort_order,
    });

    return res.redirect('/admin/videos?msg=Video+berhasil+diperbarui');
  } catch (err) {
    return next(err);
  }
});

router.post('/videos/:id/delete', verifyCsrfToken, async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    await videoRepo.deleteVideo(id);
    return res.redirect('/admin/videos?msg=Video+berhasil+dihapus');
  } catch (err) {
    return next(err);
  }
});

// ===========================================================================
// PENGATURAN UMUM & TAMPILAN WEB (/admin/settings)
// ===========================================================================
router.get('/settings', async (req, res, next) => {
  try {
    const currentSettings = await settingsRepo.getSettings({ forceRefresh: true });
    res.render('admin/settings', {
      title: 'Pengaturan Umum Web',
      activeMenu: 'settings',
      formSettings: currentSettings,
      flash: req.query.msg || null,
      flashError: req.query.err || null,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/settings', verifyCsrfToken, async (req, res, next) => {
  try {
    await settingsRepo.updateSettings(req.body);
    return res.redirect('/admin/settings?msg=Pengaturan+umum+web+berhasil+disimpan');
  } catch (err) {
    return next(err);
  }
});

router.post('/settings/reset', verifyCsrfToken, async (req, res, next) => {
  try {
    await settingsRepo.resetSettings();
    return res.redirect('/admin/settings?msg=Pengaturan+web+berhasil+dikembalikan+ke+default');
  } catch (err) {
    return next(err);
  }
});

// ===========================================================================
// PENGATURAN SEO GLOBAL & REDIRECT MANAGER (/admin/seo)
// ===========================================================================
router.get('/seo', async (req, res, next) => {
  try {
    const [currentSettings, redirectCount] = await Promise.all([
      settingsRepo.getSettings({ forceRefresh: true }),
      redirectRepo.countRedirects(),
    ]);
    res.render('admin/seo-settings', {
      title: 'Pengaturan SEO',
      activeMenu: 'seo',
      seoTab: 'global',
      seoSettings: currentSettings,
      redirectCount,
      flash: req.query.msg || null,
      flashError: req.query.err || null,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/seo', verifyCsrfToken, async (req, res, next) => {
  try {
    await settingsRepo.updateSeoSettings(req.body);
    return res.redirect('/admin/seo?msg=Pengaturan+SEO+berhasil+disimpan');
  } catch (err) {
    return next(err);
  }
});

router.post('/seo/reset', verifyCsrfToken, async (req, res, next) => {
  try {
    await settingsRepo.resetSeoSettings();
    return res.redirect('/admin/seo?msg=Pengaturan+SEO+dikembalikan+ke+default');
  } catch (err) {
    return next(err);
  }
});

// Redirect Manager CRUD (/admin/seo/redirects)
router.get('/seo/redirects', async (req, res, next) => {
  try {
    const redirects = await redirectRepo.getAllRedirectsForAdmin();
    res.render('admin/seo-redirects', {
      title: 'Redirect Manager (301/302)',
      activeMenu: 'seo',
      seoTab: 'redirects',
      redirects,
      redirectCount: redirects.length,
      flash: req.query.msg || null,
      flashError: req.query.err || null,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/seo/redirects/new', async (req, res, next) => {
  try {
    const redirectCount = await redirectRepo.countRedirects();
    res.render('admin/seo-redirect-form', {
      title: 'Tambah Redirect URL',
      activeMenu: 'seo',
      seoTab: 'redirects',
      redirectCount,
      mode: 'create',
      item: {
        source_path: '',
        target_url: '',
        status_code: 301,
        is_active: 1,
        notes: '',
      },
      error: null,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/seo/redirects', verifyCsrfToken, async (req, res, next) => {
  try {
    const redirectCount = await redirectRepo.countRedirects();
    const source_path = redirectRepo.normalizeSourcePath(req.body.source_path);
    const target_url = redirectRepo.sanitizeRedirectTarget(req.body.target_url);
    const status_code = Number(req.body.status_code) === 302 ? 302 : 301;
    const is_active = req.body.is_active === '1' || req.body.is_active === 'on';
    const notes = String(req.body.notes || '').trim().slice(0, 255);

    let validationErr = null;
    if (!source_path || !target_url) {
      validationErr = 'Path sumber (contoh: /gaza) dan URL tujuan yang valid wajib diisi.';
    } else if (redirectRepo.isProtectedPrefix(source_path)) {
      validationErr = 'Path sistem (/admin, /api, /robots.txt, /sitemap.xml) tidak boleh dialihkan.';
    } else if (source_path === redirectRepo.normalizeSourcePath(target_url)) {
      validationErr = 'Path sumber dan tujuan tidak boleh sama (mencegah redirect loop).';
    }

    if (validationErr) {
      return res.status(400).render('admin/seo-redirect-form', {
        title: 'Tambah Redirect URL',
        activeMenu: 'seo',
        seoTab: 'redirects',
        redirectCount,
        mode: 'create',
        item: { source_path: req.body.source_path, target_url: req.body.target_url, status_code, is_active: is_active ? 1 : 0, notes },
        error: validationErr,
      });
    }

    await redirectRepo.createRedirect({ source_path, target_url, status_code, is_active, notes });
    return res.redirect('/admin/seo/redirects?msg=Redirect+berhasil+ditambahkan');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      const redirectCount = await redirectRepo.countRedirects();
      return res.status(400).render('admin/seo-redirect-form', {
        title: 'Tambah Redirect URL',
        activeMenu: 'seo',
        seoTab: 'redirects',
        redirectCount,
        mode: 'create',
        item: req.body,
        error: 'Path sumber tersebut sudah terdaftar. Edit redirect yang ada atau gunakan path lain.',
      });
    }
    return next(err);
  }
});

router.get('/seo/redirects/:id/edit', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const [item, redirectCount] = await Promise.all([
      redirectRepo.getRedirectById(id),
      redirectRepo.countRedirects(),
    ]);
    if (!item) {
      return res.redirect('/admin/seo/redirects?err=Redirect+tidak+ditemukan');
    }
    return res.render('admin/seo-redirect-form', {
      title: 'Edit Redirect URL',
      activeMenu: 'seo',
      seoTab: 'redirects',
      redirectCount,
      mode: 'edit',
      item,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/seo/redirects/:id', verifyCsrfToken, async (req, res, next) => {
  const id = Number.parseInt(req.params.id, 10);
  try {
    const redirectCount = await redirectRepo.countRedirects();
    const source_path = redirectRepo.normalizeSourcePath(req.body.source_path);
    const target_url = redirectRepo.sanitizeRedirectTarget(req.body.target_url);
    const status_code = Number(req.body.status_code) === 302 ? 302 : 301;
    const is_active = req.body.is_active === '1' || req.body.is_active === 'on';
    const notes = String(req.body.notes || '').trim().slice(0, 255);

    let validationErr = null;
    if (!source_path || !target_url) {
      validationErr = 'Path sumber dan URL tujuan yang valid wajib diisi.';
    } else if (redirectRepo.isProtectedPrefix(source_path)) {
      validationErr = 'Path sistem (/admin, /api, /robots.txt, /sitemap.xml) tidak boleh dialihkan.';
    } else if (source_path === redirectRepo.normalizeSourcePath(target_url)) {
      validationErr = 'Path sumber dan tujuan tidak boleh sama (mencegah redirect loop).';
    }

    if (validationErr) {
      return res.status(400).render('admin/seo-redirect-form', {
        title: 'Edit Redirect URL',
        activeMenu: 'seo',
        seoTab: 'redirects',
        redirectCount,
        mode: 'edit',
        item: { id, source_path: req.body.source_path, target_url: req.body.target_url, status_code, is_active: is_active ? 1 : 0, notes },
        error: validationErr,
      });
    }

    await redirectRepo.updateRedirect(id, { source_path, target_url, status_code, is_active, notes });
    return res.redirect('/admin/seo/redirects?msg=Redirect+berhasil+diperbarui');
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      const redirectCount = await redirectRepo.countRedirects();
      return res.status(400).render('admin/seo-redirect-form', {
        title: 'Edit Redirect URL',
        activeMenu: 'seo',
        seoTab: 'redirects',
        redirectCount,
        mode: 'edit',
        item: { ...req.body, id },
        error: 'Path sumber tersebut sudah digunakan oleh aturan redirect lain.',
      });
    }
    return next(err);
  }
});

router.post('/seo/redirects/:id/delete', verifyCsrfToken, async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    await redirectRepo.deleteRedirect(id);
    return res.redirect('/admin/seo/redirects?msg=Redirect+berhasil+dihapus');
  } catch (err) {
    return next(err);
  }
});

// ===========================================================================
// INFORMASI KESEHATAN SISTEM & SERVER (/admin/system-health)
// ===========================================================================
router.get('/system-health', async (req, res, next) => {
  try {
    const health = await collectSystemHealth();
    res.render('admin/system-health', {
      title: 'Informasi Kesehatan Sistem',
      activeMenu: 'system-health',
      health,
      flash: req.query.msg || null,
      flashError: req.query.err || null,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/api/system-health', async (req, res, next) => {
  try {
    const health = await collectSystemHealth();
    res.json({ data: health });
  } catch (err) {
    next(err);
  }
});

// ===========================================================================
// CRUD: FAQS (Pertanyaan yang Sering Diajukan)
// ===========================================================================
router.get('/faqs', async (req, res, next) => {
  try {
    const faqs = await faqRepo.getAllFaqsForAdmin();
    res.render('admin/faqs', {
      title: 'Kelola FAQ',
      activeMenu: 'faqs',
      faqs,
      flash: req.query.msg || null,
      flashError: req.query.err || null,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/faqs/new', (req, res) => {
  res.render('admin/faq-form', {
    title: 'Tambah FAQ',
    activeMenu: 'faqs',
    mode: 'create',
    faq: {
      question: '',
      question_en: '',
      answer: '',
      answer_en: '',
      sort_order: 1,
      is_active: 1,
    },
    error: null,
  });
});

router.post('/faqs', verifyCsrfToken, async (req, res, next) => {
  try {
    const question = String(req.body.question || '').trim().slice(0, 255);
    const question_en = String(req.body.question_en || '').trim().slice(0, 255) || null;
    const answer = String(req.body.answer || '').trim();
    const answer_en = String(req.body.answer_en || '').trim() || null;
    const sort_order = Number.parseInt(req.body.sort_order, 10) || 0;
    const is_active = req.body.is_active === '1' || req.body.is_active === 'on';

    if (!question || !answer) {
      return res.status(400).render('admin/faq-form', {
        title: 'Tambah FAQ',
        activeMenu: 'faqs',
        mode: 'create',
        faq: { question, question_en, answer, answer_en, sort_order, is_active: is_active ? 1 : 0 },
        error: 'Pertanyaan (ID) dan jawaban FAQ (ID) wajib diisi.',
      });
    }

    await faqRepo.createFaq({ question, question_en, answer, answer_en, sort_order, is_active });
    return res.redirect('/admin/faqs?msg=FAQ+berhasil+ditambahkan');
  } catch (err) {
    return next(err);
  }
});

router.get('/faqs/:id/edit', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const faq = await faqRepo.getFaqById(id);
    if (!faq) {
      return res.redirect('/admin/faqs?err=FAQ+tidak+ditemukan');
    }
    return res.render('admin/faq-form', {
      title: 'Edit FAQ',
      activeMenu: 'faqs',
      mode: 'edit',
      faq,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/faqs/:id', verifyCsrfToken, async (req, res, next) => {
  const id = Number.parseInt(req.params.id, 10);
  try {
    const question = String(req.body.question || '').trim().slice(0, 255);
    const question_en = String(req.body.question_en || '').trim().slice(0, 255) || null;
    const answer = String(req.body.answer || '').trim();
    const answer_en = String(req.body.answer_en || '').trim() || null;
    const sort_order = Number.parseInt(req.body.sort_order, 10) || 0;
    const is_active = req.body.is_active === '1' || req.body.is_active === 'on';

    if (!question || !answer) {
      return res.status(400).render('admin/faq-form', {
        title: 'Edit FAQ',
        activeMenu: 'faqs',
        mode: 'edit',
        faq: { id, question, question_en, answer, answer_en, sort_order, is_active: is_active ? 1 : 0 },
        error: 'Pertanyaan (ID) dan jawaban FAQ (ID) wajib diisi.',
      });
    }

    await faqRepo.updateFaq(id, { question, question_en, answer, answer_en, sort_order, is_active });
    return res.redirect('/admin/faqs?msg=FAQ+berhasil+diperbarui');
  } catch (err) {
    return next(err);
  }
});

router.post('/faqs/:id/delete', verifyCsrfToken, async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    await faqRepo.deleteFaq(id);
    return res.redirect('/admin/faqs?msg=FAQ+berhasil+dihapus');
  } catch (err) {
    return next(err);
  }
});

// ===========================================================================
// API AUTO-TRANSLATE ADMIN (POST /admin/api/translate) — Dilindungi JWT + CSRF
// ===========================================================================
router.post('/api/translate', verifyCsrfToken, async (req, res) => {
  try {
    const source = req.body.source === 'en' ? 'en' : 'id';
    const target = req.body.target === 'id' ? 'id' : 'en';
    const isHtml = Boolean(req.body.isHtml);

    // Mendukung 1 teks (`text`) atau batch (`items: [{ key, text, isHtml }]`)
    if (Array.isArray(req.body.items)) {
      const items = req.body.items.slice(0, 30);
      const translations = {};
      for (const item of items) {
        if (!item || typeof item.key !== 'string') continue;
        const textVal = String(item.text ?? '');
        if (!textVal.trim()) {
          translations[item.key] = '';
          continue;
        }
        translations[item.key] = await translateText({
          text: textVal,
          source,
          target,
          isHtml: Boolean(item.isHtml),
        });
      }
      return res.json({ source, target, translations });
    }

    const text = String(req.body.text ?? '');
    if (!text.trim()) {
      return res.status(400).json({ error: 'Teks sumber masih kosong.' });
    }

    const translated = await translateText({ text, source, target, isHtml });
    return res.json({ source, target, translated });
  } catch (err) {
    const status = err.statusCode || 502;
    return res.status(status).json({
      error:
        status === 400
          ? err.message
          : 'Layanan auto-translate sedang tidak dapat dijangkau. Pastikan server memiliki akses internet atau isi terjemahan secara manual.',
    });
  }
});

// ===========================================================================
// API UPLOAD GAMBAR ARTIKEL (POST /admin/api/upload-image) — JWT + CSRF + Magic Bytes
// ===========================================================================
const UPLOAD_NEWS_DIR = path.join(__dirname, '..', '..', 'public', 'uploads', 'news');

router.post(
  '/api/upload-image',
  verifyCsrfToken,
  express.raw({
    type: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    limit: '5mb',
  }),
  (req, res) => {
    try {
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({
          error: 'File gambar tidak ditemukan atau format tidak didukung (gunakan JPG, PNG, WebP, atau GIF maks. 5MB).',
        });
      }

      const detected = detectSafeImageType(req.body);
      if (!detected) {
        return res.status(400).json({
          error: 'Isi file bukan gambar yang valid (JPG, PNG, WebP, atau GIF).',
        });
      }

      fs.mkdirSync(UPLOAD_NEWS_DIR, { recursive: true });
      const filename = `news-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${detected.ext}`;
      fs.writeFileSync(path.join(UPLOAD_NEWS_DIR, filename), req.body);

      return res.status(201).json({
        url: `/uploads/news/${filename}`,
        mime: detected.mime,
        size: req.body.length,
      });
    } catch (err) {
      console.error('[Upload Error]', err.message);
      return res.status(500).json({ error: 'Gagal menyimpan file gambar di server.' });
    }
  }
);

module.exports = router;
