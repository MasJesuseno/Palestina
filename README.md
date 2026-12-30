# Program Palestina - Dompet Dhuafa (Microsite Kemanusiaan)

Microsite / mini portal kampanye kemanusiaan **Program Palestina - Dompet Dhuafa** berbasis **Node.js (Express SSR + EJS)** dan **MySQL 8+ (`mysql2/promise`)** yang ringan, aman, SEO-friendly, dan terintegrasi ke portal donasi resmi `https://digital.dompetdhuafa.org` dengan pelacakan UTM otomatis.

## Arsitektur & Keunggulan Teknis

- **SSR Penuh (Express + EJS)**: HTML semantik terindeks penuh oleh mesin pencari tanpa SPA bundle berat.
- **Ultra-Ringan**: Zero framework JS di sisi klien (`public/js/app.js` < 1 KB gzip), system font stack (0 FOIT/FOUT), CSS kustom ringan (< 3 KB gzip).
- **Optimasi Media**:
  - Elemen `<picture>` dengan `<source type="image/webp">` + fallback PNG dan atribut eksplisit `width` & `height` untuk mencegah CLS (`0.00`).
  - **Video Facade Pattern**: merender thumbnail WebP + tombol play ringan; `<iframe>` (`youtube-nocookie.com`) hanya dimuat saat pengguna mengklik tombol play.
- **UTM Donasi Otomatis**:
  - Setiap item Galeri Foto & Galeri Video mengarah ke `https://digital.dompetdhuafa.org` dengan query otomatis:
    `utm_source=microsite_palestina&utm_medium=photo|video&utm_campaign=<slug_program>&utm_content=<id_media>`
    dan atribut `target="_blank" rel="noopener noreferrer"`.
- **Keamanan**:
  - Parameterized queries MySQL (`mysql2/promise` pool) untuk mencegah SQL Injection.
  - `helmet` (CSP ketat `script-src 'self'`), `compression` (gzip/brotli), `express-rate-limit` pada `/api` dan `/admin`.
  - Autentikasi Panel Admin berbasis JWT di `HttpOnly` cookie + proteksi **CSRF** (HMAC-signed double-submit token dengan `crypto.timingSafeEqual`).
- **SEO Teknis Lengkap**:
  - Dynamic `<title>`, `meta description`, `canonical`, Open Graph, dan Twitter Card per halaman.
  - Structured Data **JSON-LD**: `Organization`, `WebSite`, `FAQPage`, `VideoObject`, `BreadcrumbList`, dan `NewsArticle`.
  - Endpoint dinamis `/robots.txt` dan `/sitemap.xml` langsung dari MySQL.

## Struktur Proyek

```text
palestina/
├── .env.example
├── package.json
├── database/
│   ├── schema.sql          # Skema MySQL 8+ (programs, news, media_photos, media_videos, admin_users)
│   └── seed.sql            # Seed data realistis berbahasa Indonesia
├── public/
│   ├── css/
│   │   ├── main.css        # Stylesheet publik ringan
│   │   └── admin.css       # Stylesheet panel admin
│   ├── js/
│   │   ├── app.js          # Mobile nav + Video Facade (< 1 KB gzip)
│   │   └── admin.js        # Konfirmasi aksi admin (CSP-compliant)
│   ├── images/             # Aset WebP + PNG fallback & logo SVG
│   └── favicon.svg
├── scripts/
│   ├── db-init.js          # Menjalankan schema.sql & seed.sql + hash password admin
│   ├── generate-assets.js  # Generator aset lokal WebP + PNG
│   └── verify-smoke.js     # Smoke test otomatis (UTM, SEO, keamanan, SSR)
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/             # env.js, db.js (MySQL connection pool)
│   ├── middleware/         # auth.js, csrf.js, rateLimit.js, security.js, errorHandler.js
│   ├── repositories/       # programRepo, newsRepo, photoRepo, videoRepo, adminRepo
│   ├── routes/             # public.js, seo.js, api.js, admin.js
│   └── utils/              # utm.js, seo.js, format.js, password.js, sanitize.js
└── views/
    ├── partials/           # head, header, footer, picture, pagination, photo-card, video-card
    ├── public/             # home, news-list, news-detail, gallery, error
    └── admin/              # login, dashboard, CRUD programs/news/photos/videos
```

## Cara Menjalankan Lokal

1. **Instalasi dependensi**
   ```bash
   npm install
   ```
2. **Konfigurasi environment**
   ```bash
   cp .env.example .env
   ```
   Sesuaikan kredensial MySQL (`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`), `SITE_URL`, `JWT_SECRET`, dan `CSRF_SECRET`.
3. **Inisialisasi database & seed data MySQL 8+**
   ```bash
   npm run db:seed
   ```
   *(Atau impor manual `database/schema.sql` diikuti `database/seed.sql` via MySQL CLI).*
4. **Jalankan server pengembangan**
   ```bash
   npm run dev
   ```
   - Halaman Publik: `http://localhost:3000`
   - Arsip Berita: `http://localhost:3000/berita`
   - Galeri Foto & Video: `http://localhost:3000/galeri`
   - Panel Admin: `http://localhost:3000/admin/login` (default: `admin` / `PalestinaPeduli2026!`)
   - Sitemap & Robots: `http://localhost:3000/sitemap.xml`, `http://localhost:3000/robots.txt`

5. **Verifikasi smoke test**
   ```bash
   npm run test:smoke
   ```

## Panduan Singkat Deploy Produksi

1. **Environment Produksi**:
   - Set `NODE_ENV=production`, `TRUST_PROXY=true` (jika di belakang Nginx/Cloudflare), `SITE_URL=https://palestina.dompetdhuafa.org`, dan ganti `JWT_SECRET`, `CSRF_SECRET`, serta `ADMIN_PASSWORD` dengan nilai acak kuat.
2. **Process Manager (PM2 / systemd)**:
   ```bash
   npm ci --omit=dev
   pm2 start src/server.js --name dd-palestina -i max
   pm2 save
   ```
3. **Reverse Proxy Nginx + HTTPS (TLS 1.3 + HTTP/2 + Brotli)**:
   - Arahkan proxy ke `http://127.0.0.1:3000`, teruskan `X-Forwarded-For` & `X-Forwarded-Proto`.
   - Aktifkan SSL Let's Encrypt / Cloudflare SSL Full (Strict), HTTP/2, dan Brotli/Gzip.
   - Cache aset `/images/`, `/css/`, `/js/` di edge/CDN dengan header `Cache-Control` yang sudah dikirim Express.
4. **Database MySQL 8+**:
   - Gunakan user DB khusus dengan hak akses terbatas (`SELECT, INSERT, UPDATE, DELETE` pada database `dd_palestina` saja).
   - Jadwalkan backup harian (`mysqldump --single-transaction dd_palestina`).

## Checklist Verifikasi Lighthouse

### Performance (Target >= 95)
- [ ] **LCP < 2.5s**: Gambar hero menggunakan `<picture>` WebP, `loading="eager"`, dan `fetchpriority="high"`.
- [ ] **CLS = 0**: Seluruh `<img>` memiliki atribut eksplisit `width` & `height` serta `aspect-ratio` di CSS.
- [ ] **Total JS < 30KB gzip**: Cek di DevTools Network bahwa `app.js` < 1 KB gzip dan 0 iframe YouTube dimuat sebelum klik.
- [ ] **Kompresi & Cache**: Response HTML/CSS/JS memiliki `Content-Encoding: gzip/br` dan aset statis memiliki `Cache-Control`.

### SEO (Target 100)
- [ ] Setiap halaman memiliki tepat **satu `<h1>`**, `<title>` unik, `<meta name="description">`, dan `<link rel="canonical">` absolut.
- [ ] Validasi JSON-LD di [Google Rich Results Test](https://search.google.com/test/rich-results): `Organization`, `WebSite`, `VideoObject`, `FAQPage` di `/` dan `NewsArticle` + `BreadcrumbList` di `/berita/:slug`.
- [ ] Cek `/robots.txt` (`Disallow: /admin`, mencantumkan `Sitemap:`) dan `/sitemap.xml` (mengembalikan status `200` + slug program & berita aktif).
- [ ] Cek seluruh link donasi Galeri Foto & Video memiliki `utm_source=microsite_palestina`, `utm_medium=photo|video`, `utm_campaign`, `utm_content`, dan `rel="noopener noreferrer"`.

### Accessibility (Target >= 95)
- [ ] Kontras warna teks & tombol memenuhi WCAG AA/AAA (`#006B3F` & `#C2410C` terhadap putih).
- [ ] Skip-to-content link berfungsi via keyboard (`Tab`), fokus terlihat jelas (`:focus-visible`).
- [ ] Seluruh gambar memiliki `alt` deskriptif dan tombol video facade memiliki `aria-label` yang jelas.
