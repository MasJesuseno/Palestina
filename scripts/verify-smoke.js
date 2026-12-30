'use strict';

/**
 * Verifikasi otomatis:
 * 1. Unit checks: UTM builder, SEO JSON-LD, CSRF, JWT, sanitasi, aset WebP/PNG, ukuran JS gzip (< 30KB).
 * 2. SSR HTTP smoke test terhadap seluruh route publik, SEO, dan proteksi admin.
 */

const assert = require('assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const zlib = require('zlib');

const { buildDonationUrl, buildPhotoDonateUrl, buildVideoDonateUrl } = require('../src/utils/utm');
const {
  formatIsoDuration,
  safeJsonLd,
  buildOrganizationJsonLd,
  buildWebsiteJsonLd,
  buildNewsArticleJsonLd,
  buildVideoObjectJsonLd,
} = require('../src/utils/seo');
const { sanitizeArticleHtml, normalizeVideoEmbedUrl, detectSafeImageType } = require('../src/utils/sanitize');
const { sanitizeSettingsInput } = require('../src/repositories/settingsRepo');
const { generateCsrfToken, isValidSignedToken } = require('../src/middleware/csrf');
const { signAdminToken, verifyAdminToken } = require('../src/middleware/auth');

function runUnitChecks() {
  console.log('1) Memverifikasi UTM Builder...');
  const photoUrl = buildPhotoDonateUrl({
    id: 42,
    donate_url: 'https://digital.dompetdhuafa.org/donasi/dapurumumpalestina',
    program_slug: 'dapur-umum-pangan-gaza',
  });
  const parsedPhoto = new URL(photoUrl);
  assert.strictEqual(parsedPhoto.origin, 'https://digital.dompetdhuafa.org');
  assert.strictEqual(parsedPhoto.searchParams.get('utm_source'), 'microsite_palestina');
  assert.strictEqual(parsedPhoto.searchParams.get('utm_medium'), 'photo');
  assert.strictEqual(parsedPhoto.searchParams.get('utm_campaign'), 'dapur-umum-pangan-gaza');
  assert.strictEqual(parsedPhoto.searchParams.get('utm_content'), '42');

  const videoUrl = buildVideoDonateUrl({
    id: 7,
    donate_url: 'https://evil.example.com/phish', // Harus di-fallback aman ke digital.dompetdhuafa.org
    program_slug: 'medis-palestina',
  });
  const parsedVideo = new URL(videoUrl);
  assert.strictEqual(parsedVideo.origin, 'https://digital.dompetdhuafa.org');
  assert.strictEqual(parsedVideo.searchParams.get('utm_medium'), 'video');
  assert.strictEqual(parsedVideo.searchParams.get('utm_campaign'), 'medis-palestina');
  assert.strictEqual(parsedVideo.searchParams.get('utm_content'), '7');

  console.log('2) Memverifikasi SEO JSON-LD & Durasi ISO...');
  assert.strictEqual(formatIsoDuration(185), 'PT3M5S');
  assert.strictEqual(formatIsoDuration(60), 'PT1M');
  assert.ok(!safeJsonLd({ x: '</script><script>alert(1)</script>' }).includes('</script>'));
  assert.strictEqual(buildOrganizationJsonLd()['@type'], 'Organization');
  assert.strictEqual(buildWebsiteJsonLd()['@type'], 'WebSite');
  assert.strictEqual(
    buildNewsArticleJsonLd({
      title: 'Tes',
      slug: 'tes',
      excerpt: 'Ringkasan',
      cover_image: '/images/news-dapur-umum.webp',
      published_at: new Date(),
    })['@type'],
    'NewsArticle'
  );
  assert.strictEqual(
    buildVideoObjectJsonLd({
      title: 'Video Tes',
      thumbnail_url: '/images/video-dapur-umum.webp',
      video_embed_url: 'https://www.youtube-nocookie.com/embed/ScMzIvxBSi4',
      duration_sec: 120,
      created_at: new Date(),
    })['@type'],
    'VideoObject'
  );

  console.log('3) Memverifikasi Keamanan (CSRF, JWT, Sanitasi, Video Embed)...');
  const csrf = generateCsrfToken();
  assert.strictEqual(isValidSignedToken(csrf), true);
  assert.strictEqual(isValidSignedToken(`${csrf}tampered`), false);

  const jwtToken = signAdminToken({ id: 1, username: 'admin', full_name: 'Admin', role: 'admin' });
  const decoded = verifyAdminToken(jwtToken);
  assert.strictEqual(decoded.username, 'admin');

  const cleanedHtml = sanitizeArticleHtml(
    '<p style="color:red">Aman</p><figure><img src="/uploads/news/test.png" alt="Foto" onerror="alert(1)"><figcaption>Ket</figcaption></figure><script>alert(1)</script><a href="javascript:evil()">x</a>'
  );
  assert.ok(!cleanedHtml.includes('<script>'));
  assert.ok(!cleanedHtml.includes('javascript:'));
  assert.ok(!cleanedHtml.includes('onerror'));
  assert.ok(!cleanedHtml.includes('style='));
  assert.ok(cleanedHtml.includes('<figure>') && cleanedHtml.includes('loading="lazy"'));

  const samplePng = fs.readFileSync(path.join(__dirname, '..', 'public', 'images', 'og-default.png'));
  assert.strictEqual(detectSafeImageType(samplePng).ext, 'png');
  assert.strictEqual(detectSafeImageType(Buffer.from('<script>fake</script>')), null);

  assert.strictEqual(
    normalizeVideoEmbedUrl('https://youtu.be/ScMzIvxBSi4'),
    'https://www.youtube-nocookie.com/embed/ScMzIvxBSi4'
  );
  assert.strictEqual(normalizeVideoEmbedUrl('http://insecure.example.com/v'), '');

  const safeSettings = sanitizeSettingsInput({
    site_name: 'Portal Palestina',
    logo_url: 'javascript:alert(1)',
    favicon_url: 'javascript:evil()',
    primary_color: 'red;background:url(x)',
    accent_color: '#1234ab',
    show_solidarity_bar: '1',
  });
  assert.strictEqual(safeSettings.logo_url, '/images/logo-dd-palestina.svg');
  assert.strictEqual(safeSettings.favicon_url, '/favicon.svg');
  assert.strictEqual(safeSettings.primary_color, '#006B3F');
  assert.strictEqual(safeSettings.accent_color, '#1234AB');
  assert.strictEqual(safeSettings.show_solidarity_bar, '1');

  console.log('4) Memverifikasi Aset WebP/PNG & Ukuran Bundle JS (< 30KB gzip)...');
  const imagesDir = path.join(__dirname, '..', 'public', 'images');
  const webpFiles = fs.readdirSync(imagesDir).filter((f) => f.endsWith('.webp'));
  assert.ok(webpFiles.length >= 16, `Harus ada >= 16 file WebP, ditemukan ${webpFiles.length}`);
  for (const wf of webpFiles) {
    const buf = fs.readFileSync(path.join(imagesDir, wf));
    assert.strictEqual(buf.subarray(0, 4).toString('ascii'), 'RIFF', `${wf} bukan RIFF`);
    assert.strictEqual(buf.subarray(8, 12).toString('ascii'), 'WEBP', `${wf} bukan WEBP`);
    const pngPartner = path.join(imagesDir, wf.replace(/\.webp$/, '.png'));
    assert.ok(fs.existsSync(pngPartner), `Fallback PNG hilang untuk ${wf}`);
  }

  const appJsBuf = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'app.js'));
  const appJsGzip = zlib.gzipSync(appJsBuf);
  assert.ok(appJsGzip.length < 30 * 1024, `app.js gzip (${appJsGzip.length}B) melebihi 30KB!`);
  console.log(`   -> public/js/app.js: ${appJsBuf.length} bytes raw, ${appJsGzip.length} bytes gzip (< 30KB target)`);

  const cssBuf = fs.readFileSync(path.join(__dirname, '..', 'public', 'css', 'main.css'));
  const cssGzip = zlib.gzipSync(cssBuf);
  console.log(`   -> public/css/main.css: ${cssBuf.length} bytes raw, ${cssGzip.length} bytes gzip`);
}

function httpRequest(port, reqPath, { method = 'GET', headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: '127.0.0.1', port, path: reqPath, method, headers },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8'),
          });
        });
      }
    );
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

function countOccurrences(str, regex) {
  return (str.match(regex) || []).length;
}

async function runHttpSmokeTests() {
  console.log('5) Menjalankan HTTP SSR Smoke Test...');
  const { pingDb, closePool } = require('../src/config/db');
  let usingMockRepos = false;

  try {
    await pingDb();
    console.log('   -> MySQL aktif: pengujian SSR langsung terhadap database MySQL.');
  } catch {
    usingMockRepos = true;
    console.log('   -> MySQL lokal belum aktif: memasang fixture in-memory untuk verifikasi rendering SSR & SEO.');
    const samplePrograms = [
      {
        id: 1,
        title: 'Dapur Umum & Bantuan Pangan Darurat Gaza',
        slug: 'dapur-umum-pangan-gaza',
        summary: 'Menyediakan makanan hangat siap santap setiap hari untuk keluarga pengungsi.',
        category: 'Pangan & Nutrisi',
        donate_url: 'https://digital.dompetdhuafa.org/donasi/dapurumumpalestina',
        is_featured: 1,
        updated_at: new Date('2026-12-28T00:00:00Z'),
      },
    ];
    const sampleNews = [
      {
        id: 1,
        program_id: 1,
        title: 'Dompet Dhuafa Salurkan 15.000 Porsi Makanan Hangat di Gaza Tengah',
        slug: 'dompet-dhuafa-salurkan-15000-porsi-makanan-hangat-gaza-tengah',
        excerpt: 'Dapur Umum Dompet Dhuafa membagikan 15.000 porsi makanan hangat bergizi.',
        content: '<p>Laporan penyaluran pangan Gaza.</p><h2>Dampak Penyaluran</h2><p>Ribuan keluarga terbantu.</p>',
        cover_image: '/images/news-dapur-umum.webp',
        published_at: new Date('2026-12-28T09:30:00Z'),
        seo_title: 'Penyaluran 15.000 Porsi Makanan Hangat Gaza',
        seo_description: 'Laporan penyaluran makanan hangat Dompet Dhuafa untuk warga Gaza.',
        program_title: samplePrograms[0].title,
        program_slug: samplePrograms[0].slug,
        program_summary: samplePrograms[0].summary,
        program_category: samplePrograms[0].category,
        program_donate_url: samplePrograms[0].donate_url,
      },
    ];
    const samplePhotos = [
      {
        id: 1,
        program_id: 1,
        title: 'Distribusi Makanan Hangat Gaza',
        alt_text: 'Relawan membagikan makanan hangat dari Dapur Umum Dompet Dhuafa',
        image_url: '/images/photo-dapur-umum.webp',
        caption: 'Distribusi makanan hangat setiap hari.',
        donate_url: samplePrograms[0].donate_url,
        sort_order: 1,
        created_at: new Date('2026-12-28T00:00:00Z'),
        program_title: samplePrograms[0].title,
        program_slug: samplePrograms[0].slug,
        program_donate_url: samplePrograms[0].donate_url,
      },
    ];
    const sampleVideos = [
      {
        id: 1,
        program_id: 1,
        title: 'Laporan Lapangan: Operasional Dapur Umum Gaza',
        thumbnail_url: '/images/video-dapur-umum.webp',
        video_embed_url: 'https://www.youtube-nocookie.com/embed/ScMzIvxBSi4',
        duration_sec: 185,
        donate_url: samplePrograms[0].donate_url,
        sort_order: 1,
        created_at: new Date('2026-12-28T00:00:00Z'),
        program_title: samplePrograms[0].title,
        program_slug: samplePrograms[0].slug,
        program_donate_url: samplePrograms[0].donate_url,
      },
    ];

    const programRepo = require('../src/repositories/programRepo');
    const newsRepo = require('../src/repositories/newsRepo');
    const photoRepo = require('../src/repositories/photoRepo');
    const videoRepo = require('../src/repositories/videoRepo');
    const faqRepo = require('../src/repositories/faqRepo');
    const sampleFaqs = [
      {
        id: 1,
        question: 'Bagaimana alur donasi Program Palestina?',
        answer: 'Klik tombol donasi untuk menuju portal resmi digital.dompetdhuafa.org.',
        sort_order: 1,
        is_active: 1,
      },
    ];

    programRepo.getAllPrograms = async () => samplePrograms;
    programRepo.countPrograms = async () => samplePrograms.length;
    newsRepo.getLatestNews = async () => sampleNews;
    newsRepo.getAllNewsForAdmin = async () => sampleNews;
    newsRepo.countNews = async () => sampleNews.length;
    newsRepo.getPaginatedNews = async () => ({
      items: sampleNews,
      total: 1,
      page: 1,
      pageSize: 6,
      totalPages: 1,
    });
    newsRepo.getNewsBySlug = async (slug) => sampleNews.find((n) => n.slug === slug) || null;
    newsRepo.getRelatedNews = async () => [];
    newsRepo.getActiveNewsForSitemap = async () => sampleNews;
    photoRepo.getTopPhotos = async () => samplePhotos;
    photoRepo.getAllPhotosForAdmin = async () => samplePhotos;
    photoRepo.countPhotos = async () => samplePhotos.length;
    photoRepo.getPaginatedPhotos = async () => ({
      items: samplePhotos,
      total: 1,
      page: 1,
      pageSize: 9,
      totalPages: 1,
    });
    videoRepo.getTopVideos = async () => sampleVideos;
    videoRepo.getAllVideosForAdmin = async () => sampleVideos;
    videoRepo.countVideos = async () => sampleVideos.length;
    videoRepo.getPaginatedVideos = async () => ({
      items: sampleVideos,
      total: 1,
      page: 1,
      pageSize: 6,
      totalPages: 1,
    });
    faqRepo.getActiveFaqs = async () => sampleFaqs;
    faqRepo.getAllFaqsForAdmin = async () => sampleFaqs;
    faqRepo.countFaqs = async () => sampleFaqs.length;
  }

  const createApp = require('../src/app');
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = server.address().port;

  try {
    // Home page (ID)
    const home = await httpRequest(port, '/');
    assert.strictEqual(home.status, 200);
    assert.ok(home.body.includes('<html lang="id">'), 'Beranda ID harus memakai lang="id"');
    assert.ok(home.body.includes('hreflang="id"') && home.body.includes('hreflang="en"') && home.body.includes('hreflang="x-default"'));
    assert.strictEqual(countOccurrences(home.body, /<h1[\s>]/gi), 1, 'Beranda harus memiliki tepat 1 <h1>');
    assert.ok(home.body.includes('<picture>'), 'Beranda harus menggunakan <picture>');
    assert.ok(home.body.includes('type="image/webp"'), 'Beranda harus menyajikan source WebP');
    assert.ok(!home.body.includes('<iframe'), 'Video facade tidak boleh merender <iframe> sebelum diklik');
    assert.ok(home.body.includes('utm_source=microsite_palestina&amp;utm_medium=photo&amp;utm_campaign=dapur-umum-pangan-gaza&amp;utm_content=1'));
    assert.ok(home.body.includes('utm_source=microsite_palestina&amp;utm_medium=video&amp;utm_campaign=dapur-umum-pangan-gaza&amp;utm_content=1'));
    assert.ok(home.body.includes('rel="noopener noreferrer"'));
    assert.ok(home.body.includes('"@type":"Organization"'));
    assert.ok(home.body.includes('"@type":"WebSite"'));
    assert.ok(home.body.includes('"@type":"VideoObject"'));
    assert.ok(home.headers['content-security-policy'], 'Helmet CSP header harus aktif');

    // Home page (EN)
    const homeEn = await httpRequest(port, '/en');
    assert.strictEqual(homeEn.status, 200);
    assert.ok(homeEn.body.includes('<html lang="en">'), 'Beranda EN harus memakai lang="en"');
    assert.ok(homeEn.body.includes('property="og:locale" content="en_US"'));
    assert.ok(homeEn.body.includes('"inLanguage":"en-US"'));
    assert.ok(homeEn.body.includes('hreflang="id"') && homeEn.body.includes('hreflang="en"'));
    assert.strictEqual(countOccurrences(homeEn.body, /<h1[\s>]/gi), 1, '/en harus memiliki tepat 1 <h1>');
    assert.ok(homeEn.body.includes('utm_source=microsite_palestina&amp;utm_medium=photo&amp;utm_campaign=dapur-umum-pangan-gaza&amp;utm_content=1'));

    // News archive (ID & EN)
    const newsList = await httpRequest(port, '/berita');
    assert.strictEqual(newsList.status, 200);
    assert.strictEqual(countOccurrences(newsList.body, /<h1[\s>]/gi), 1, '/berita harus memiliki tepat 1 <h1>');

    const newsListEn = await httpRequest(port, '/en/news');
    assert.strictEqual(newsListEn.status, 200);
    assert.ok(newsListEn.body.includes('<html lang="en">'));
    assert.strictEqual(countOccurrences(newsListEn.body, /<h1[\s>]/gi), 1, '/en/news harus memiliki tepat 1 <h1>');

    // News detail (ID & EN)
    const detail = await httpRequest(
      port,
      '/berita/dompet-dhuafa-salurkan-15000-porsi-makanan-hangat-gaza-tengah'
    );
    assert.strictEqual(detail.status, 200);
    assert.strictEqual(countOccurrences(detail.body, /<h1[\s>]/gi), 1, '/berita/:slug harus memiliki tepat 1 <h1>');
    assert.ok(detail.body.includes('"@type":"NewsArticle"'), '/berita/:slug wajib memiliki JSON-LD NewsArticle');
    assert.ok(detail.body.includes('"@type":"BreadcrumbList"'));
    assert.ok(detail.body.includes('<link rel="canonical"'));

    const detailEn = await httpRequest(
      port,
      '/en/news/dompet-dhuafa-salurkan-15000-porsi-makanan-hangat-gaza-tengah'
    );
    assert.strictEqual(detailEn.status, 200);
    assert.ok(detailEn.body.includes('<html lang="en">'));
    assert.ok(detailEn.body.includes('"@type":"NewsArticle"'));
    assert.ok(detailEn.body.includes('"inLanguage":"en-US"'));

    // Gallery (ID & EN)
    const galFoto = await httpRequest(port, '/galeri?tab=foto');
    assert.strictEqual(galFoto.status, 200);
    assert.strictEqual(countOccurrences(galFoto.body, /<h1[\s>]/gi), 1);
    const galVideo = await httpRequest(port, '/galeri?tab=video');
    assert.strictEqual(galVideo.status, 200);
    assert.ok(galVideo.body.includes('"@type":"VideoObject"'));
    assert.ok(!galVideo.body.includes('<iframe'));

    const galEn = await httpRequest(port, '/en/gallery?tab=photo');
    assert.strictEqual(galEn.status, 200);
    assert.ok(galEn.body.includes('<html lang="en">'));
    const galVideoEn = await httpRequest(port, '/en/gallery?tab=video');
    assert.strictEqual(galVideoEn.status, 200);
    assert.ok(galVideoEn.body.includes('"@type":"VideoObject"'));

    // SEO endpoints (Bilingual hreflang Sitemap)
    const robots = await httpRequest(port, '/robots.txt');
    assert.strictEqual(robots.status, 200);
    assert.ok(robots.body.includes('Disallow: /admin'));
    assert.ok(robots.body.includes('Sitemap:'));

    const sitemap = await httpRequest(port, '/sitemap.xml');
    assert.strictEqual(sitemap.status, 200);
    assert.ok(sitemap.headers['content-type'].includes('application/xml'));
    assert.ok(sitemap.body.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'));
    assert.ok(sitemap.body.includes('hreflang="en"'));
    assert.ok(sitemap.body.includes('/en/news/dompet-dhuafa-salurkan-15000-porsi-makanan-hangat-gaza-tengah'));
    assert.ok(sitemap.body.includes('dapur-umum-pangan-gaza'));

    // Admin security checks
    const adminUnauth = await httpRequest(port, '/admin');
    assert.strictEqual(adminUnauth.status, 302, '/admin tanpa login harus redirect 302');
    assert.strictEqual(adminUnauth.headers.location, '/admin/login');

    const csrfFail = await httpRequest(port, '/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'username=admin&password=wrong',
    });
    assert.strictEqual(csrfFail.status, 403, 'POST /admin/login tanpa CSRF token wajib ditolak 403');

    const loginPage = await httpRequest(port, '/admin/login');
    assert.strictEqual(loginPage.status, 200);
    assert.ok(loginPage.body.includes('name="_csrf"'));

    // Authenticated Admin Views Rendering Check
    const adminJwt = signAdminToken({ id: 1, username: 'admin', full_name: 'Admin', role: 'admin' });
    const adminHeaders = { Cookie: `dd_admin_token=${adminJwt}` };
    const adminRoutes = [
      '/admin',
      '/admin/programs',
      '/admin/programs/new',
      '/admin/news',
      '/admin/news/new',
      '/admin/photos',
      '/admin/photos/new',
      '/admin/videos',
      '/admin/videos/new',
      '/admin/faqs',
      '/admin/faqs/new',
      '/admin/settings',
      '/admin/seo',
      '/admin/seo/redirects',
      '/admin/seo/redirects/new',
      '/admin/system-health',
    ];
    for (const r of adminRoutes) {
      const resp = await httpRequest(port, r, { headers: adminHeaders });
      assert.strictEqual(resp.status, 200, `Route admin ${r} harus mengembalikan HTTP 200`);
      assert.ok(resp.body.includes('name="_csrf"'), `Route admin ${r} wajib menyertakan CSRF token`);
      assert.ok(resp.headers['cache-control'].includes('no-store'), `Route admin ${r} wajib no-store`);
    }

    // Redirect Manager check (/donasi -> 302 ke portal donasi resmi)
    if (!usingMockRepos) {
      const redir = await httpRequest(port, '/donasi');
      assert.strictEqual(redir.status, 302, 'Redirect /donasi harus mengembalikan HTTP 302');
      assert.ok(
        redir.headers.location && redir.headers.location.startsWith('https://digital.dompetdhuafa.org/'),
        'Redirect /donasi harus mengarah ke digital.dompetdhuafa.org'
      );
    }

    const adminHealthApi = await httpRequest(port, '/admin/api/system-health', { headers: adminHeaders });
    assert.strictEqual(adminHealthApi.status, 200);
    const adminHealthJson = JSON.parse(adminHealthApi.body);
    assert.ok(adminHealthJson.data && adminHealthJson.data.app && adminHealthJson.data.server && adminHealthJson.data.database);

    // Dynamic Theme CSS & Public Settings API check
    const themeCss = await httpRequest(port, '/theme.css');
    assert.strictEqual(themeCss.status, 200);
    assert.ok(themeCss.headers['content-type'].includes('text/css'));
    assert.ok(themeCss.body.includes('--dd-green:'));

    const settingsApi = await httpRequest(port, '/api/settings');
    assert.strictEqual(settingsApi.status, 200);
    const settingsJson = JSON.parse(settingsApi.body);
    assert.ok(settingsJson.data && settingsJson.data.site_name && settingsJson.data.favicon_url);

    const faqsApi = await httpRequest(port, '/api/faqs');
    assert.strictEqual(faqsApi.status, 200);
    const faqsJson = JSON.parse(faqsApi.body);
    assert.ok(Array.isArray(faqsJson.data) && faqsJson.data.length >= 1);

    // Admin Auto-Translate endpoint security check (wajib JWT + CSRF)
    const translateNoAuth = await httpRequest(port, '/admin/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Halo Palestina', source: 'id', target: 'en' }),
    });
    assert.strictEqual(translateNoAuth.status, 302, 'Translate tanpa login harus ditolak/redirect');

    const translateNoCsrf = await httpRequest(port, '/admin/api/translate', {
      method: 'POST',
      headers: { ...adminHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Halo Palestina', source: 'id', target: 'en' }),
    });
    assert.strictEqual(translateNoCsrf.status, 403, 'Translate tanpa CSRF wajib ditolak 403 JSON');
    assert.ok(JSON.parse(translateNoCsrf.body).error);

    // Admin Image Upload API security & valid upload check
    const uploadNoCsrf = await httpRequest(port, '/admin/api/upload-image', {
      method: 'POST',
      headers: { ...adminHeaders, 'Content-Type': 'image/png' },
      body: fs.readFileSync(path.join(__dirname, '..', 'public', 'images', 'og-default.png')),
    });
    assert.strictEqual(uploadNoCsrf.status, 403, 'Upload gambar tanpa CSRF wajib ditolak 403');

    const csrfTok = generateCsrfToken();
    const uploadOk = await httpRequest(port, '/admin/api/upload-image', {
      method: 'POST',
      headers: {
        Cookie: `dd_admin_token=${adminJwt}; dd_csrf_token=${csrfTok}`,
        'x-csrf-token': csrfTok,
        'Content-Type': 'image/png',
      },
      body: fs.readFileSync(path.join(__dirname, '..', 'public', 'images', 'og-default.png')),
    });
    assert.strictEqual(uploadOk.status, 201, 'Upload PNG valid dengan JWT+CSRF wajib sukses 201');
    const uploadedData = JSON.parse(uploadOk.body);
    assert.ok(uploadedData.url && uploadedData.url.startsWith('/uploads/news/'));
    // Bersihkan file uji agar direktori tetap rapi
    const uploadedDiskPath = path.join(__dirname, '..', 'public', uploadedData.url);
    if (fs.existsSync(uploadedDiskPath)) fs.unlinkSync(uploadedDiskPath);

    // Static Cache-Control check
    const staticAsset = await httpRequest(port, '/js/app.js');
    assert.strictEqual(staticAsset.status, 200);
    assert.ok(staticAsset.headers['cache-control'], 'Aset statis wajib memiliki Cache-Control');

    console.log(
      `   -> Semua HTTP SSR, SEO, UTM, Video Facade, & Admin Security checks LULUS (${usingMockRepos ? 'fixture mode' : 'live MySQL'})!`
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await closePool().catch(() => {});
  }
}

async function main() {
  runUnitChecks();
  await runHttpSmokeTests();
  console.log('\n[OK] Seluruh verifikasi Program Palestina - Dompet Dhuafa berhasil lulus.');
}

main().catch((err) => {
  console.error('\n[GAGAL]', err);
  process.exit(1);
});
