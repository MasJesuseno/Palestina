-- ============================================================================
-- Seed Data Awal: Program Palestina - Dompet Dhuafa
-- Jalankan setelah database/schema.sql
-- ============================================================================

USE dd_palestina;
SET NAMES utf8mb4;

-- 1. Program Kemanusiaan Palestina
INSERT INTO programs (id, title, slug, summary, category, donate_url, is_featured)
VALUES
  (
    1,
    'Dapur Umum & Bantuan Pangan Darurat Gaza',
    'dapur-umum-pangan-gaza',
    'Menyediakan paket makanan hangat siap santap setiap hari dan bahan pangan pokok bagi keluarga penyintas di kamp pengungsian Gaza Utara, Gaza Tengah, hingga Khan Younis.',
    'Pangan & Nutrisi',
    'https://digital.dompetdhuafa.org/donasi/dapurumumpalestina',
    1
  ),
  (
    2,
    'Layanan Medis, Ambulans & Obat-obatan Darurat',
    'layanan-medis-ambulans-palestina',
    'Dukungan operasional ambulans, pasokan obat esensial, alat bedah darurat, serta tenaga medis mitra untuk rumah sakit dan klinik lapangan di Palestina.',
    'Kesehatan',
    'https://digital.dompetdhuafa.org/donasi/medispalestina',
    1
  ),
  (
    3,
    'Distribusi Air Bersih & Sanitasi Pengungsian',
    'air-bersih-sanitasi-gaza',
    'Pengadaan tangki air bersih layak minum, unit desalinasi portabel, serta paket kebersihan keluarga guna mencegah penyebaran penyakit di wilayah pengungsian padat.',
    'Air & Sanitasi',
    'https://digital.dompetdhuafa.org/donasi/airbersihpalestina',
    1
  ),
  (
    4,
    'Perlengkapan Musim Dingin, Tenda & Shelter Keluarga',
    'perlengkapan-musim-dingin-shelter',
    'Penyaluran selimut termal, jaket hangat anak dan lansia, matras tahan air, serta penguatan tenda hunian sementara menghadapi cuaca ekstrem.',
    'Shelter & Musim Dingin',
    'https://digital.dompetdhuafa.org/donasi/hangatkanpalestina',
    1
  ),
  (
    5,
    'Ruang Ramah Anak & Pemulihan Psikososial',
    'ruang-ramah-anak-psikososial',
    'Pendampingan psikososial, aktivitas belajar darurat, dan pemulihan trauma bagi anak-anak penyintas konflik bersama relawan lokal Palestina.',
    'Pendidikan & Anak',
    'https://digital.dompetdhuafa.org/donasi/anakpalestina',
    0
  )
ON DUPLICATE KEY UPDATE
  title = VALUES(title),
  summary = VALUES(summary),
  category = VALUES(category),
  donate_url = VALUES(donate_url),
  is_featured = VALUES(is_featured);

-- 2. Berita & Laporan Penyaluran
INSERT INTO news (id, program_id, title, slug, excerpt, content, cover_image, published_at, seo_title, seo_description)
VALUES
  (
    1,
    1,
    'Dompet Dhuafa Salurkan 15.000 Porsi Makanan Hangat dari Dapur Umum Gaza Tengah',
    'dompet-dhuafa-salurkan-15000-porsi-makanan-hangat-gaza-tengah',
    'Melalui kolaborasi relawan lokal, Dapur Umum Dompet Dhuafa kembali memasak dan membagikan 15.000 porsi makanan hangat bergizi bagi keluarga pengungsi di Deir al-Balah.',
    '<p><strong>GAZA TENGAH</strong> — Amanah donatur masyarakat Indonesia melalui Dompet Dhuafa terus mengalir untuk membantu memenuhi kebutuhan pangan mendesak warga Palestina. Sepanjang pekan ini, Dapur Umum mitra Dompet Dhuafa di wilayah Deir al-Balah, Gaza Tengah, berhasil memproduksi dan mendistribusikan lebih dari <strong>15.000 porsi makanan hangat siap santap</strong>.</p>
<p>Setiap paket makanan berisi nasi berbumbu, sayuran, serta sumber protein nabati yang dimasak higienis sejak dini hari. Antrean warga—mayoritas ibu dan anak-anak—mulai memadati titik distribusi sebelum tengah hari dengan tertib didampingi relawan lapangan.</p>
<h2>Tantangan Logistik dan Bahan Bakar</h2>
<p>Koordinator Respon Kemanusiaan Palestina Dompet Dhuafa menyampaikan bahwa keterbatasan bahan bakar dan fluktuasi harga bahan pangan masih menjadi tantangan utama di lapangan. Meski demikian, tim lokal terus mengupayakan pasokan bahan baku agar dapur umum tetap beroperasi setiap hari tanpa henti.</p>
<p>"Setiap porsi makanan hangat bukan sekadar pengganjal lapar, tetapi pesan kuat bahwa saudara-saudara mereka di Indonesia tidak pernah melupakan Palestina," ungkapnya.</p>
<h2>Cara Berkontribusi untuk Dapur Umum</h2>
<p>Masyarakat Indonesia dapat terus memperkuat keberlanjutan operasional dapur umum melalui portal donasi resmi Dompet Dhuafa. Seluruh penyaluran dilaporkan secara berkala melalui kanal resmi dan laporan transparansi kemanusiaan.</p>',
    '/images/news-dapur-umum.webp',
    '2026-12-28 09:30:00',
    'Dompet Dhuafa Salurkan 15.000 Porsi Makanan Hangat di Gaza Tengah',
    'Laporan penyaluran 15.000 porsi makanan hangat dari Dapur Umum Dompet Dhuafa untuk keluarga pengungsi di Gaza Tengah. Salurkan bantuan pangan Palestina sekarang.'
  ),
  (
    2,
    2,
    'Armada Ambulans dan Pasokan Obat Darurat Dompet Dhuafa Jangkau Klinik Lapangan',
    'armada-ambulans-pasokan-obat-darurat-klinik-lapangan',
    'Pasokan obat antibiotik, cairan infus, dan perlengkapan medis darurat kembali tiba untuk menopang layanan kesehatan di tiga titik klinik lapangan Gaza.',
    '<p><strong>PALESTINA</strong> — Keterbatasan fasilitas medis membuat kebutuhan obat-obatan esensial dan layanan evakuasi ambulans menjadi prioritas paling kritis. Dompet Dhuafa bersama jaringan mitra medis lokal mengirimkan paket logistik kesehatan yang mencakup obat trauma, perban steril, cairan infus, serta bahan bakar operasional ambulans.</p>
<p>Bantuan ini langsung didistribusikan ke tiga klinik lapangan yang melayani ribuan pasien setiap pekannya, termasuk ibu hamil, bayi baru lahir, serta pasien penyakit kronis yang membutuhkan perawatan berkelanjutan.</p>
<h2>Menjaga Layanan Kesehatan Tetap Berjalan</h2>
<p>Tim dokter lokal melaporkan lonjakan kasus infeksi saluran pernapasan dan dehidrasi pada anak-anak di area pengungsian. Dukungan pasokan obat-obatan rutin dari masyarakat Indonesia sangat membantu tenaga kesehatan bertahan di tengah keterbatasan alat medis.</p>
<p>Dompet Dhuafa mengajak seluruh masyarakat untuk terus mengawal program <em>Layanan Medis &amp; Ambulans Darurat</em> agar evakuasi korban dan pengobatan dasar tetap berjalan optimal.</p>',
    '/images/news-medis-ambulans.webp',
    '2026-12-24 14:15:00',
    'Pasokan Obat & Ambulans Darurat Dompet Dhuafa untuk Klinik Palestina',
    'Dompet Dhuafa menyalurkan pasokan obat darurat, alat medis, dan operasional ambulans ke tiga klinik lapangan di Palestina.'
  ),
  (
    3,
    3,
    'Truk Tangki Air Bersih Dompet Dhuafa Layani 2.400 Keluarga di Kamp Pengungsian',
    'truk-tangki-air-bersih-layani-2400-keluarga-pengungsian',
    'Sebanyak 120.000 liter air layak minum didistribusikan lewat armada truk tangki dan titik pengisian komunal untuk mengurangi krisis air bersih di Gaza.',
    '<p><strong>KHAN YOUNIS</strong> — Akses terhadap air bersih layak minum masih menjadi pergulatan harian warga di kamp pengungsian. Rusaknya jaringan pipa dan terbatasnya energi listrik untuk pompa air membuat banyak keluarga kesulitan memperoleh air untuk minum dan memasak.</p>
<p>Merespons kondisi tersebut, Program Air Bersih &amp; Sanitasi Dompet Dhuafa mengerahkan armada truk tangki air setiap hari ke empat blok pengungsian padat. Dalam sepekan terakhir, lebih dari <strong>120.000 liter air bersih</strong> telah diterima oleh sekitar 2.400 keluarga.</p>
<h2>Mencegah Penyakit Berbasis Lingkungan</h2>
<p>Selain air minum, tim relawan juga menyertakan paket sanitasi keluarga berisi sabun antiseptik, wadah jeriken bersih, dan perlengkapan kebersihan anak guna menekan risiko diare serta penyakit kulit di lingkungan pengungsian.</p>',
    '/images/news-air-bersih.webp',
    '2026-12-20 10:00:00',
    'Distribusi 120.000 Liter Air Bersih Dompet Dhuafa di Kamp Gaza',
    'Armada tangki air bersih Dompet Dhuafa menyalurkan 120.000 liter air layak minum bagi 2.400 keluarga pengungsi di Palestina.'
  ),
  (
    4,
    4,
    'Menghadapi Musim Dingin, 1.200 Paket Selimut Termal dan Tenda Darurat Tiba di Gaza',
    'menghadapi-musim-dingin-1200-paket-selimut-termal-tenda-darurat',
    'Suhu malam yang turun drastis mendorong percepatan distribusi selimut termal, jaket anak, dan terpal pelindung hujan bagi keluarga di tenda pengungsian.',
    '<p><strong>GAZA</strong> — Memasuki puncak musim dingin dengan hujan lebat dan angin kencang, ribuan keluarga yang tinggal di tenda darurat menghadapi risiko hipotermia, terutama balita dan lansia.</p>
<p>Dompet Dhuafa menyalurkan <strong>1.200 paket hangat musim dingin</strong> yang terdiri dari selimut termal tebal, matras anti-lembap, pakaian hangat anak, serta terpal penguat atap tenda. Distribusi diprioritaskan bagi keluarga yang tendanya terdampak genangan air hujan.</p>
<h2>Kolaborasi Hangatkan Palestina</h2>
<p>Penyaluran tahap berikutnya sedang dipersiapkan untuk menjangkau lebih banyak titik pengungsian di wilayah utara dan selatan. Dukungan dari donatur Indonesia menjadi tumpuan utama agar anak-anak Palestina dapat melewati malam dingin dengan lebih aman.</p>',
    '/images/news-musim-dingin.webp',
    '2026-12-15 16:45:00',
    '1.200 Paket Musim Dingin & Tenda Darurat Dompet Dhuafa untuk Palestina',
    'Dompet Dhuafa menyalurkan 1.200 paket selimut termal, pakaian hangat anak, dan terpal tenda untuk keluarga Palestina menghadapi musim dingin.'
  ),
  (
    5,
    5,
    'Senyum Anak-Anak Gaza di Ruang Ramah Anak & Kelas Belajar Darurat Dompet Dhuafa',
    'senyum-anak-gaza-ruang-ramah-anak-kelas-belajar-darurat',
    'Tenda belajar darurat dan sesi pendampingan psikososial membantu ratusan anak Palestina kembali bermain, menggambar, dan memulihkan semangat belajar.',
    '<p><strong>PALESTINA</strong> — Di tengah situasi darurat berkepanjangan, anak-anak menjadi kelompok paling rentan mengalami tekanan psikologis dan kehilangan akses pendidikan. Program Ruang Ramah Anak Dompet Dhuafa hadir menghadirkan ruang aman bagi mereka untuk kembali belajar dan bermain.</p>
<p>Lebih dari 450 anak mengikuti sesi kelas literasi dasar, terapi seni menggambar, dongeng edukatif, serta pembagian paket alat tulis dan camilan sehat yang dipandu relawan pendidik lokal.</p>
<h2>Memulihkan Harapan Generasi Masa Depan</h2>
<p>Kegiatan psikososial rutin terbukti membantu mengurangi kecemasan anak dan mengembalikan interaksi sosial yang sehat. Dukungan publik untuk program pendidikan darurat Palestina akan terus menjaga nyala harapan mereka.</p>',
    '/images/news-ruang-anak.webp',
    '2026-12-10 11:20:00',
    'Ruang Ramah Anak & Pemulihan Psikososial Dompet Dhuafa di Gaza',
    'Ratusan anak Palestina mengikuti kelas belajar darurat dan sesi pemulihan psikososial di Ruang Ramah Anak Dompet Dhuafa.'
  ),
  (
    6,
    1,
    'Pengiriman Paket Sembako Keluarga Tahap Akhir Tahun untuk Penyintas Palestina',
    'pengiriman-paket-sembako-keluarga-tahap-akhir-tahun-palestina',
    'Sebanyak 1.500 paket sembako berisi tepung, minyak goreng, kacang-kacangan, dan susu anak disalurkan kepada keluarga prasejahtera di Palestina.',
    '<p><strong>PALESTINA</strong> — Menutup akhir tahun 2026, Dompet Dhuafa kembali menuntaskan distribusi <strong>1.500 paket sembako keluarga</strong> yang dirancang mencukupi kebutuhan dapur satu keluarga selama dua hingga tiga pekan.</p>
<p>Isi paket telah disesuaikan dengan kebutuhan gizi keluarga pengungsi, meliputi tepung gandum, beras, kacang lentil, minyak nabati, kurma, serta nutrisi tambahan bagi balita. Seluruh proses pendataan penerima manfaat dilakukan secara terverifikasi bersama mitra lapangan.</p>
<p>Terima kasih kepada seluruh donatur dan mitra kebaikan yang terus mempercayakan amanah kemanusiaannya melalui Dompet Dhuafa.</p>',
    '/images/news-sembako.webp',
    '2026-12-05 08:40:00',
    'Penyaluran 1.500 Paket Sembako Keluarga Dompet Dhuafa di Palestina',
    'Dompet Dhuafa menyalurkan 1.500 paket sembako keluarga dan nutrisi balita bagi penyintas kemanusiaan di Palestina.'
  )
ON DUPLICATE KEY UPDATE
  program_id = VALUES(program_id),
  title = VALUES(title),
  excerpt = VALUES(excerpt),
  content = VALUES(content),
  cover_image = VALUES(cover_image),
  published_at = VALUES(published_at),
  seo_title = VALUES(seo_title),
  seo_description = VALUES(seo_description);

-- 3. Galeri Foto (Setiap foto terhubung ke program & portal donasi digital.dompetdhuafa.org)
INSERT INTO media_photos (id, program_id, title, alt_text, image_url, caption, donate_url, sort_order)
VALUES
  (
    1,
    1,
    'Distribusi Makanan Hangat Dapur Umum Gaza',
    'Relawan membagikan paket makanan hangat dari Dapur Umum Dompet Dhuafa kepada keluarga pengungsi di Gaza Tengah',
    '/images/photo-dapur-umum.webp',
    'Relawan lokal menyiapkan dan membagikan ribuan porsi makanan hangat bagi keluarga di Deir al-Balah.',
    'https://digital.dompetdhuafa.org/donasi/dapurumumpalestina',
    1
  ),
  (
    2,
    2,
    'Penyerahan Logistik Obat & Alat Medis Klinik Lapangan',
    'Tim medis memeriksa kotak pasokan obat darurat dan perlengkapan bedah bantuan donatur Indonesia untuk klinik Gaza',
    '/images/photo-medis-darurat.webp',
    'Pasokan obat esensial dan perban steril tiba di klinik lapangan mitra Dompet Dhuafa.',
    'https://digital.dompetdhuafa.org/donasi/medispalestina',
    2
  ),
  (
    3,
    3,
    'Pengisian Air Bersih Layak Minum di Kamp Pengungsian',
    'Warga mengisi jeriken air bersih dari truk tangki program Air Bersih Dompet Dhuafa di Khan Younis',
    '/images/photo-air-bersih.webp',
    'Distribusi air bersih harian membantu ribuan keluarga memenuhi kebutuhan minum dan memasak.',
    'https://digital.dompetdhuafa.org/donasi/airbersihpalestina',
    3
  ),
  (
    4,
    4,
    'Pembagian Selimut Termal dan Jaket Musim Dingin',
    'Keluarga pengungsi menerima paket selimut termal dan pakaian hangat musim dingin dari Dompet Dhuafa',
    '/images/photo-musim-dingin.webp',
    'Bantuan selimut termal dan matras tahan air melindungi balita dan lansia dari udara dingin malam.',
    'https://digital.dompetdhuafa.org/donasi/hangatkanpalestina',
    4
  ),
  (
    5,
    5,
    'Aktivitas Belajar & Terapi Seni Ruang Ramah Anak',
    'Anak-anak Palestina mengikuti sesi menggambar dan belajar bersama relawan di Ruang Ramah Anak Dompet Dhuafa',
    '/images/photo-ruang-anak.webp',
    'Ruang Ramah Anak menghadirkan pemulihan trauma dan semangat belajar di tengah pengungsian.',
    'https://digital.dompetdhuafa.org/donasi/anakpalestina',
    5
  ),
  (
    6,
    1,
    'Paket Sembako Keluarga Siap Distribusi',
    'Tumpukan paket sembako berlogo Program Palestina Dompet Dhuafa siap disalurkan ke tenda warga',
    '/images/photo-paket-sembako.webp',
    'Setiap paket pangan keluarga disiapkan untuk membantu ketahanan gizi penyintas selama beberapa pekan.',
    'https://digital.dompetdhuafa.org/donasi/dapurumumpalestina',
    6
  )
ON DUPLICATE KEY UPDATE
  program_id = VALUES(program_id),
  title = VALUES(title),
  alt_text = VALUES(alt_text),
  image_url = VALUES(image_url),
  caption = VALUES(caption),
  donate_url = VALUES(donate_url),
  sort_order = VALUES(sort_order);

-- 4. Galeri Video (Menggunakan Facade Pattern + Link Donasi UTM Otomatis)
INSERT INTO media_videos (id, program_id, title, thumbnail_url, video_embed_url, duration_sec, donate_url, sort_order)
VALUES
  (
    1,
    1,
    'Laporan Lapangan: Operasional Dapur Umum Dompet Dhuafa di Gaza',
    '/images/video-dapur-umum.webp',
    'https://www.youtube-nocookie.com/embed/ScMzIvxBSi4',
    185,
    'https://digital.dompetdhuafa.org/donasi/dapurumumpalestina',
    1
  ),
  (
    2,
    2,
    'Garda Kesehatan: Ambulans & Pasokan Obat untuk Klinik Darurat Palestina',
    '/images/video-medis-ambulans.webp',
    'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ',
    210,
    'https://digital.dompetdhuafa.org/donasi/medispalestina',
    2
  ),
  (
    3,
    3,
    'Mengalirkan Harapan: Truk Air Bersih untuk Pengungsi Khan Younis',
    '/images/video-air-bersih.webp',
    'https://www.youtube-nocookie.com/embed/YE7VzlLtp-4',
    142,
    'https://digital.dompetdhuafa.org/donasi/airbersihpalestina',
    3
  ),
  (
    4,
    4,
    'Hangatkan Palestina: Penyaluran Selimut Termal & Tenda Musim Dingin',
    '/images/video-musim-dingin.webp',
    'https://www.youtube-nocookie.com/embed/ysz5S6PUM-U',
    164,
    'https://digital.dompetdhuafa.org/donasi/hangatkanpalestina',
    4
  )
ON DUPLICATE KEY UPDATE
  program_id = VALUES(program_id),
  title = VALUES(title),
  thumbnail_url = VALUES(thumbnail_url),
  video_embed_url = VALUES(video_embed_url),
  duration_sec = VALUES(duration_sec),
  donate_url = VALUES(donate_url),
  sort_order = VALUES(sort_order);

-- 5. Akun Admin Default (username: admin, password default sesuai .env.example: PalestinaPeduli2026!)
-- Hash bcrypt valid untuk 'PalestinaPeduli2026!' (dapat juga diperbarui melalui scripts/db-init.js)
INSERT INTO admin_users (id, username, full_name, password_hash, role)
VALUES
  (
    1,
    'admin',
    'Administrator Kampanye Palestina',
    '$2a$10$HUNSUT6CyLGHXm5Y3PBw7uMt7ev9aw3A8V/vxbe/DaxxnD2SzSvMu',
    'admin'
  )
ON DUPLICATE KEY UPDATE
  full_name = VALUES(full_name),
  role = VALUES(role);
