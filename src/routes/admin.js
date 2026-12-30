'use strict';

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
  normalizeVideoEmbedUrl,
} = require('../utils/sanitize');
const { buildDonationUrl } = require('../utils/utm');

const adminRepo = require('../repositories/adminRepo');
const programRepo = require('../repositories/programRepo');
const newsRepo = require('../repositories/newsRepo');
const photoRepo = require('../repositories/photoRepo');
const videoRepo = require('../repositories/videoRepo');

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
    const [programCount, newsCount, photoCount, videoCount, latestNews] = await Promise.all([
      programRepo.countPrograms(),
      newsRepo.countNews(),
      photoRepo.countPhotos(),
      videoRepo.countVideos(),
      newsRepo.getLatestNews(5),
    ]);

    res.render('admin/dashboard', {
      title: 'Dashboard Admin',
      activeMenu: 'dashboard',
      stats: { programCount, newsCount, photoCount, videoCount },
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
      slug: '',
      summary: '',
      category: 'Pangan & Nutrisi',
      donate_url: `${env.donationBaseUrl}/donasi/palestina`,
      is_featured: 1,
    },
    error: null,
  });
});

router.post('/programs', verifyCsrfToken, async (req, res, next) => {
  try {
    const title = String(req.body.title || '').trim();
    const slug = slugify(req.body.slug || title);
    const summary = String(req.body.summary || '').trim();
    const category = String(req.body.category || '').trim() || 'Kemanusiaan';
    const donate_url = buildDonationUrl(req.body.donate_url).split('?')[0];
    const is_featured = req.body.is_featured === '1' || req.body.is_featured === 'on';

    if (!title || !slug || !summary) {
      return res.status(400).render('admin/program-form', {
        title: 'Tambah Program',
        activeMenu: 'programs',
        mode: 'create',
        program: { title, slug, summary, category, donate_url, is_featured: is_featured ? 1 : 0 },
        error: 'Judul, slug, dan ringkasan program wajib diisi.',
      });
    }

    await programRepo.createProgram({
      title,
      slug,
      summary,
      category,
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
    const slug = slugify(req.body.slug || title);
    const summary = String(req.body.summary || '').trim();
    const category = String(req.body.category || '').trim() || 'Kemanusiaan';
    const donate_url = buildDonationUrl(req.body.donate_url).split('?')[0];
    const is_featured = req.body.is_featured === '1' || req.body.is_featured === 'on';

    if (!title || !slug || !summary) {
      return res.status(400).render('admin/program-form', {
        title: 'Edit Program',
        activeMenu: 'programs',
        mode: 'edit',
        program: { id, title, slug, summary, category, donate_url, is_featured: is_featured ? 1 : 0 },
        error: 'Judul, slug, dan ringkasan program wajib diisi.',
      });
    }

    await programRepo.updateProgram(id, {
      title,
      slug,
      summary,
      category,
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
        slug: '',
        excerpt: '',
        content: '<p></p>',
        cover_image: '/images/news-dapur-umum.webp',
        published_at_input: formatDateTimeInput(new Date()),
        seo_title: '',
        seo_description: '',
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
    const slug = slugify(req.body.slug || title);
    const excerpt = String(req.body.excerpt || '').trim();
    const content = sanitizeArticleHtml(req.body.content);
    const cover_image = sanitizeImageUrl(req.body.cover_image, '/images/news-dapur-umum.webp');
    const published_at = formatMysqlDatetime(req.body.published_at);
    const seo_title = String(req.body.seo_title || '').trim() || null;
    const seo_description = String(req.body.seo_description || '').trim() || null;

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
        error: 'Program, judul, slug, ringkasan (excerpt), dan konten berita wajib diisi.',
      });
    }

    await newsRepo.createNews({
      program_id,
      title,
      slug,
      excerpt,
      content,
      cover_image,
      published_at,
      seo_title,
      seo_description,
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
    const slug = slugify(req.body.slug || title);
    const excerpt = String(req.body.excerpt || '').trim();
    const content = sanitizeArticleHtml(req.body.content);
    const cover_image = sanitizeImageUrl(req.body.cover_image, '/images/news-dapur-umum.webp');
    const published_at = formatMysqlDatetime(req.body.published_at);
    const seo_title = String(req.body.seo_title || '').trim() || null;
    const seo_description = String(req.body.seo_description || '').trim() || null;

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
        error: 'Program, judul, slug, ringkasan, dan konten berita wajib diisi.',
      });
    }

    await newsRepo.updateNews(id, {
      program_id,
      title,
      slug,
      excerpt,
      content,
      cover_image,
      published_at,
      seo_title,
      seo_description,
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
        alt_text: '',
        image_url: '/images/photo-dapur-umum.webp',
        caption: '',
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
    const alt_text = String(req.body.alt_text || '').trim();
    const image_url = sanitizeImageUrl(req.body.image_url, '/images/photo-dapur-umum.webp');
    const caption = String(req.body.caption || '').trim();
    const donate_url = buildDonationUrl(req.body.donate_url).split('?')[0];
    const sort_order = Number.parseInt(req.body.sort_order, 10) || 0;

    if (!program_id || !title || !alt_text || !image_url) {
      return res.status(400).render('admin/photo-form', {
        title: 'Tambah Foto Galeri',
        activeMenu: 'photos',
        mode: 'create',
        programs,
        photo: req.body,
        error: 'Program, judul foto, alt text deskriptif, dan URL gambar wajib diisi.',
      });
    }

    await photoRepo.createPhoto({
      program_id,
      title,
      alt_text,
      image_url,
      caption,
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
    const alt_text = String(req.body.alt_text || '').trim();
    const image_url = sanitizeImageUrl(req.body.image_url, '/images/photo-dapur-umum.webp');
    const caption = String(req.body.caption || '').trim();
    const donate_url = buildDonationUrl(req.body.donate_url).split('?')[0];
    const sort_order = Number.parseInt(req.body.sort_order, 10) || 0;

    if (!program_id || !title || !alt_text || !image_url) {
      return res.status(400).render('admin/photo-form', {
        title: 'Edit Foto Galeri',
        activeMenu: 'photos',
        mode: 'edit',
        programs,
        photo: { ...req.body, id },
        error: 'Program, judul foto, alt text, dan URL gambar wajib diisi.',
      });
    }

    await photoRepo.updatePhoto(id, {
      program_id,
      title,
      alt_text,
      image_url,
      caption,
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
          'Program, judul video, dan URL embed video YouTube/Vimeo yang valid (HTTPS) wajib diisi.',
      });
    }

    await videoRepo.createVideo({
      program_id,
      title,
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
        error: 'Program, judul video, dan URL embed YouTube/Vimeo HTTPS yang valid wajib diisi.',
      });
    }

    await videoRepo.updateVideo(id, {
      program_id,
      title,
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

module.exports = router;
