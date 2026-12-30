-- ============================================================================
-- Seed Data Awal Bilingual (Bahasa Indonesia & English)
-- Program Palestina - Dompet Dhuafa
-- Jalankan setelah database/schema.sql
-- ============================================================================

USE dd_palestina;
SET NAMES utf8mb4;

-- 1. Program Kemanusiaan Palestina (ID + EN)
INSERT INTO programs (id, title, title_en, slug, summary, summary_en, category, category_en, donate_url, is_featured)
VALUES
  (
    1,
    'Dapur Umum & Bantuan Pangan Darurat Gaza',
    'Gaza Public Kitchen & Emergency Food Aid',
    'dapur-umum-pangan-gaza',
    'Menyediakan paket makanan hangat siap santap setiap hari dan bahan pangan pokok bagi keluarga penyintas di kamp pengungsian Gaza Utara, Gaza Tengah, hingga Khan Younis.',
    'Providing daily hot ready-to-eat meals and essential food staples for displaced families across North Gaza, Central Gaza, and Khan Younis.',
    'Pangan & Nutrisi',
    'Food & Nutrition',
    'https://digital.dompetdhuafa.org/donasi/dapurumumpalestina',
    1
  ),
  (
    2,
    'Layanan Medis, Ambulans & Obat-obatan Darurat',
    'Emergency Medical Care, Ambulances & Essential Medicine',
    'layanan-medis-ambulans-palestina',
    'Dukungan operasional ambulans, pasokan obat esensial, alat bedah darurat, serta tenaga medis mitra untuk rumah sakit dan klinik lapangan di Palestina.',
    'Supporting ambulance operations, essential medicine supplies, emergency surgical kits, and partner medical teams for hospitals and field clinics in Palestine.',
    'Kesehatan',
    'Healthcare',
    'https://digital.dompetdhuafa.org/donasi/medispalestina',
    1
  ),
  (
    3,
    'Distribusi Air Bersih & Sanitasi Pengungsian',
    'Clean Water Distribution & Camp Sanitation',
    'air-bersih-sanitasi-gaza',
    'Pengadaan tangki air bersih layak minum, unit desalinasi portabel, serta paket kebersihan keluarga guna mencegah penyebaran penyakit di wilayah pengungsian padat.',
    'Delivering safe drinking water tankers, portable desalination units, and family hygiene kits to prevent disease outbreaks in densely populated displacement camps.',
    'Air & Sanitasi',
    'Water & Sanitation',
    'https://digital.dompetdhuafa.org/donasi/airbersihpalestina',
    1
  ),
  (
    4,
    'Perlengkapan Musim Dingin, Tenda & Shelter Keluarga',
    'Winter Relief, Tents & Family Emergency Shelter',
    'perlengkapan-musim-dingin-shelter',
    'Penyaluran selimut termal, jaket hangat anak dan lansia, matras tahan air, serta penguatan tenda hunian sementara menghadapi cuaca ekstrem.',
    'Distributing thermal blankets, warm winter jackets for children and the elderly, waterproof mattresses, and weatherproof tent reinforcements.',
    'Shelter & Musim Dingin',
    'Shelter & Winter Relief',
    'https://digital.dompetdhuafa.org/donasi/hangatkanpalestina',
    1
  ),
  (
    5,
    'Ruang Ramah Anak & Pemulihan Psikososial',
    'Child-Friendly Spaces & Psychosocial Recovery',
    'ruang-ramah-anak-psikososial',
    'Pendampingan psikososial, aktivitas belajar darurat, dan pemulihan trauma bagi anak-anak penyintas konflik bersama relawan lokal Palestina.',
    'Providing psychosocial support, emergency learning sessions, and trauma healing activities for Palestinian children alongside local volunteers.',
    'Pendidikan & Anak',
    'Education & Children',
    'https://digital.dompetdhuafa.org/donasi/anakpalestina',
    0
  )
ON DUPLICATE KEY UPDATE
  title = VALUES(title),
  title_en = VALUES(title_en),
  summary = VALUES(summary),
  summary_en = VALUES(summary_en),
  category = VALUES(category),
  category_en = VALUES(category_en),
  donate_url = VALUES(donate_url),
  is_featured = VALUES(is_featured);

-- 2. Berita & Laporan Penyaluran (ID + EN)
INSERT INTO news (
  id, program_id, title, title_en, slug, excerpt, excerpt_en, content, content_en,
  cover_image, published_at, seo_title, seo_title_en, seo_description, seo_description_en
)
VALUES
  (
    1,
    1,
    'Dompet Dhuafa Salurkan 15.000 Porsi Makanan Hangat dari Dapur Umum Gaza Tengah',
    'Dompet Dhuafa Delivers 15,000 Hot Meals from Central Gaza Public Kitchen',
    'dompet-dhuafa-salurkan-15000-porsi-makanan-hangat-gaza-tengah',
    'Melalui kolaborasi relawan lokal, Dapur Umum Dompet Dhuafa kembali memasak dan membagikan 15.000 porsi makanan hangat bergizi bagi keluarga pengungsi di Deir al-Balah.',
    'In collaboration with local volunteers, Dompet Dhuafa''s Public Kitchen prepared and distributed 15,000 nutritious hot meals to displaced families in Deir al-Balah.',
    '<p><strong>GAZA TENGAH</strong> — Amanah donatur masyarakat Indonesia melalui Dompet Dhuafa terus mengalir untuk membantu memenuhi kebutuhan pangan mendesak warga Palestina. Sepanjang pekan ini, Dapur Umum mitra Dompet Dhuafa di wilayah Deir al-Balah, Gaza Tengah, berhasil memproduksi dan mendistribusikan lebih dari <strong>15.000 porsi makanan hangat siap santap</strong>.</p>
<p>Setiap paket makanan berisi nasi berbumbu, sayuran, serta sumber protein nabati yang dimasak higienis sejak dini hari. Antrean warga—mayoritas ibu dan anak-anak—mulai memadati titik distribusi sebelum tengah hari dengan tertib didampingi relawan lapangan.</p>
<h2>Tantangan Logistik dan Bahan Bakar</h2>
<p>Koordinator Respon Kemanusiaan Palestina Dompet Dhuafa menyampaikan bahwa keterbatasan bahan bakar dan fluktuasi harga bahan pangan masih menjadi tantangan utama di lapangan. Meski demikian, tim lokal terus mengupayakan pasokan bahan baku agar dapur umum tetap beroperasi setiap hari tanpa henti.</p>
<p>"Setiap porsi makanan hangat bukan sekadar pengganjal lapar, tetapi pesan kuat bahwa saudara-saudara mereka di Indonesia tidak pernah melupakan Palestina," ungkapnya.</p>
<h2>Cara Berkontribusi untuk Dapur Umum</h2>
<p>Masyarakat Indonesia dapat terus memperkuat keberlanjutan operasional dapur umum melalui portal donasi resmi Dompet Dhuafa. Seluruh penyaluran dilaporkan secara berkala melalui kanal resmi dan laporan transparansi kemanusiaan.</p>',
    '<p><strong>CENTRAL GAZA</strong> — Humanitarian contributions entrusted by donors through Dompet Dhuafa continue to meet urgent food needs across Palestine. Over the past week, Dompet Dhuafa''s partner Public Kitchen in Deir al-Balah, Central Gaza, prepared and distributed more than <strong>15,000 ready-to-eat hot meals</strong>.</p>
<p>Each meal contains spiced rice, vegetables, and plant-based protein cooked hygienically from dawn. Families—mostly mothers and children—gathered at distribution points in an orderly manner assisted by local field volunteers.</p>
<h2>Fuel and Supply Chain Challenges</h2>
<p>The Palestine Humanitarian Response Coordinator at Dompet Dhuafa noted that fuel scarcity and fluctuating ingredient prices remain major obstacles on the ground. Even so, local teams continue securing raw ingredients so the public kitchen can operate daily without interruption.</p>
<p>"Every hot meal is more than nourishment—it is a message of solidarity that people around the world stand with Palestine," the coordinator shared.</p>
<h2>How to Support the Public Kitchen</h2>
<p>Supporters can strengthen daily public kitchen operations through Dompet Dhuafa''s official donation portal. All distributions are reported transparently through regular field updates.</p>',
    '/images/news-dapur-umum.webp',
    '2026-12-28 09:30:00',
    'Dompet Dhuafa Salurkan 15.000 Porsi Makanan Hangat di Gaza Tengah',
    'Dompet Dhuafa Delivers 15,000 Hot Meals in Central Gaza',
    'Laporan penyaluran 15.000 porsi makanan hangat dari Dapur Umum Dompet Dhuafa untuk keluarga pengungsi di Gaza Tengah. Salurkan bantuan pangan Palestina sekarang.',
    'Field report on 15,000 hot meals distributed by Dompet Dhuafa Public Kitchen for displaced families in Central Gaza. Support Palestine food relief today.'
  ),
  (
    2,
    2,
    'Armada Ambulans dan Pasokan Obat Darurat Dompet Dhuafa Jangkau Klinik Lapangan',
    'Dompet Dhuafa Ambulances and Emergency Medicine Reach Field Clinics in Gaza',
    'armada-ambulans-pasokan-obat-darurat-klinik-lapangan',
    'Pasokan obat antibiotik, cairan infus, dan perlengkapan medis darurat kembali tiba untuk menopang layanan kesehatan di tiga titik klinik lapangan Gaza.',
    'Antibiotics, IV fluids, and emergency trauma supplies arrived to sustain healthcare operations across three field clinics in Gaza.',
    '<p><strong>PALESTINA</strong> — Keterbatasan fasilitas medis membuat kebutuhan obat-obatan esensial dan layanan evakuasi ambulans menjadi prioritas paling kritis. Dompet Dhuafa bersama jaringan mitra medis lokal mengirimkan paket logistik kesehatan yang mencakup obat trauma, perban steril, cairan infus, serta bahan bakar operasional ambulans.</p>
<p>Bantuan ini langsung didistribusikan ke tiga klinik lapangan yang melayani ribuan pasien setiap pekannya, termasuk ibu hamil, bayi baru lahir, serta pasien penyakit kronis yang membutuhkan perawatan berkelanjutan.</p>
<h2>Menjaga Layanan Kesehatan Tetap Berjalan</h2>
<p>Tim dokter lokal melaporkan lonjakan kasus infeksi saluran pernapasan dan dehidrasi pada anak-anak di area pengungsian. Dukungan pasokan obat-obatan rutin dari masyarakat Indonesia sangat membantu tenaga kesehatan bertahan di tengah keterbatasan alat medis.</p>
<p>Dompet Dhuafa mengajak seluruh masyarakat untuk terus mengawal program <em>Layanan Medis &amp; Ambulans Darurat</em> agar evakuasi korban dan pengobatan dasar tetap berjalan optimal.</p>',
    '<p><strong>PALESTINE</strong> — Severe shortages in medical infrastructure make essential medicines and ambulance evacuations an urgent lifeline. Working with local medical partners, Dompet Dhuafa delivered health logistics including trauma medication, sterile bandages, IV fluids, and ambulance fuel.</p>
<p>Supplies were dispatched directly to three field clinics serving thousands of patients weekly, including expectant mothers, newborns, and patients with chronic conditions requiring ongoing treatment.</p>
<h2>Keeping Essential Healthcare Alive</h2>
<p>Local physicians report rising respiratory infections and dehydration among children living in crowded shelters. Consistent medicine deliveries help frontline health workers continue care under extreme constraints.</p>
<p>Dompet Dhuafa invites donors to sustain our <em>Emergency Medical Care &amp; Ambulance</em> program so patient evacuations and primary care remain operational.</p>',
    '/images/news-medis-ambulans.webp',
    '2026-12-24 14:15:00',
    'Pasokan Obat & Ambulans Darurat Dompet Dhuafa untuk Klinik Palestina',
    'Emergency Medicine & Ambulance Aid by Dompet Dhuafa for Palestine',
    'Dompet Dhuafa menyalurkan pasokan obat darurat, alat medis, dan operasional ambulans ke tiga klinik lapangan di Palestina.',
    'Dompet Dhuafa delivers emergency medicine, medical supplies, and ambulance operational support to three field clinics in Palestine.'
  ),
  (
    3,
    3,
    'Truk Tangki Air Bersih Dompet Dhuafa Layani 2.400 Keluarga di Kamp Pengungsian',
    'Dompet Dhuafa Clean Water Tankers Serve 2,400 Displaced Families in Gaza',
    'truk-tangki-air-bersih-layani-2400-keluarga-pengungsian',
    'Sebanyak 120.000 liter air layak minum didistribusikan lewat armada truk tangki dan titik pengisian komunal untuk mengurangi krisis air bersih di Gaza.',
    'A total of 120,000 liters of safe drinking water were distributed via water tankers and communal refill stations to ease Gaza''s water crisis.',
    '<p><strong>KHAN YOUNIS</strong> — Akses terhadap air bersih layak minum masih menjadi pergulatan harian warga di kamp pengungsian. Rusaknya jaringan pipa dan terbatasnya energi listrik untuk pompa air membuat banyak keluarga kesulitan memperoleh air untuk minum dan memasak.</p>
<p>Merespons kondisi tersebut, Program Air Bersih &amp; Sanitasi Dompet Dhuafa mengerahkan armada truk tangki air setiap hari ke empat blok pengungsian padat. Dalam sepekan terakhir, lebih dari <strong>120.000 liter air bersih</strong> telah diterima oleh sekitar 2.400 keluarga.</p>
<h2>Mencegah Penyakit Berbasis Lingkungan</h2>
<p>Selain air minum, tim relawan juga menyertakan paket sanitasi keluarga berisi sabun antiseptik, wadah jeriken bersih, dan perlengkapan kebersihan anak guna menekan risiko diare serta penyakit kulit di lingkungan pengungsian.</p>',
    '<p><strong>KHAN YOUNIS</strong> — Daily access to safe drinking water remains a critical struggle for displaced families. Damaged water pipelines and limited power for pumps leave thousands without water for drinking and cooking.</p>
<p>In response, Dompet Dhuafa''s Clean Water &amp; Sanitation program dispatches daily water tankers to four densely populated camp blocks. Over the past week, more than <strong>120,000 liters of clean water</strong> reached approximately 2,400 families.</p>
<h2>Preventing Waterborne Illness</h2>
<p>Alongside drinking water, volunteers distributed family hygiene kits containing antiseptic soap, clean jerrycans, and children''s hygiene essentials to help curb waterborne and skin diseases.</p>',
    '/images/news-air-bersih.webp',
    '2026-12-20 10:00:00',
    'Distribusi 120.000 Liter Air Bersih Dompet Dhuafa di Kamp Gaza',
    '120,000 Liters of Clean Water Delivered by Dompet Dhuafa in Gaza',
    'Armada tangki air bersih Dompet Dhuafa menyalurkan 120.000 liter air layak minum bagi 2.400 keluarga pengungsi di Palestina.',
    'Dompet Dhuafa water tankers deliver 120,000 liters of clean drinking water to 2,400 displaced families in Palestine.'
  ),
  (
    4,
    4,
    'Menghadapi Musim Dingin, 1.200 Paket Selimut Termal dan Tenda Darurat Tiba di Gaza',
    'Ahead of Winter Storms, 1,200 Thermal Blankets and Shelter Kits Reach Gaza',
    'menghadapi-musim-dingin-1200-paket-selimut-termal-tenda-darurat',
    'Suhu malam yang turun drastis mendorong percepatan distribusi selimut termal, jaket anak, dan terpal pelindung hujan bagi keluarga di tenda pengungsian.',
    'Dropping nighttime temperatures prompted rapid distribution of thermal blankets, children''s winter jackets, and waterproof tarpaulins for families in tents.',
    '<p><strong>GAZA</strong> — Memasuki puncak musim dingin dengan hujan lebat dan angin kencang, ribuan keluarga yang tinggal di tenda darurat menghadapi risiko hipotermia, terutama balita dan lansia.</p>
<p>Dompet Dhuafa menyalurkan <strong>1.200 paket hangat musim dingin</strong> yang terdiri dari selimut termal tebal, matras anti-lembap, pakaian hangat anak, serta terpal penguat atap tenda. Distribusi diprioritaskan bagi keluarga yang tendanya terdampak genangan air hujan.</p>
<h2>Kolaborasi Hangatkan Palestina</h2>
<p>Penyaluran tahap berikutnya sedang dipersiapkan untuk menjangkau lebih banyak titik pengungsian di wilayah utara dan selatan. Dukungan dari donatur Indonesia menjadi tumpuan utama agar anak-anak Palestina dapat melewati malam dingin dengan lebih aman.</p>',
    '<p><strong>GAZA</strong> — As winter brings heavy rain and cold winds, thousands of families living in makeshift tents face heightened risks of hypothermia—especially toddlers and elderly residents.</p>
<p>Dompet Dhuafa distributed <strong>1,200 winter warmth packages</strong> containing heavy thermal blankets, moisture-resistant mats, children''s warm clothing, and reinforced waterproof tarpaulins, prioritizing families affected by rainwater flooding.</p>
<h2>Warmth for Palestine Collaboration</h2>
<p>The next phase of distribution is underway to reach additional shelter sites in both northern and southern Gaza, helping Palestinian children stay safe through freezing nights.</p>',
    '/images/news-musim-dingin.webp',
    '2026-12-15 16:45:00',
    '1.200 Paket Musim Dingin & Tenda Darurat Dompet Dhuafa untuk Palestina',
    '1,200 Winter Relief & Shelter Kits Delivered by Dompet Dhuafa in Gaza',
    'Dompet Dhuafa menyalurkan 1.200 paket selimut termal, pakaian hangat anak, dan terpal tenda untuk keluarga Palestina menghadapi musim dingin.',
    'Dompet Dhuafa delivers 1,200 thermal blanket packages, winter jackets, and waterproof shelter tarpaulins to families in Gaza.'
  ),
  (
    5,
    5,
    'Senyum Anak-Anak Gaza di Ruang Ramah Anak & Kelas Belajar Darurat Dompet Dhuafa',
    'Bringing Smiles Back: Child-Friendly Spaces & Emergency Learning in Gaza',
    'senyum-anak-gaza-ruang-ramah-anak-kelas-belajar-darurat',
    'Tenda belajar darurat dan sesi pendampingan psikososial membantu ratusan anak Palestina kembali bermain, menggambar, dan memulihkan semangat belajar.',
    'Emergency learning tents and psychosocial sessions help hundreds of Palestinian children play, draw, and regain hope for education.',
    '<p><strong>PALESTINA</strong> — Di tengah situasi darurat berkepanjangan, anak-anak menjadi kelompok paling rentan mengalami tekanan psikologis dan kehilangan akses pendidikan. Program Ruang Ramah Anak Dompet Dhuafa hadir menghadirkan ruang aman bagi mereka untuk kembali belajar dan bermain.</p>
<p>Lebih dari 450 anak mengikuti sesi kelas literasi dasar, terapi seni menggambar, dongeng edukatif, serta pembagian paket alat tulis dan camilan sehat yang dipandu relawan pendidik lokal.</p>
<h2>Memulihkan Harapan Generasi Masa Depan</h2>
<p>Kegiatan psikososial rutin terbukti membantu mengurangi kecemasan anak dan mengembalikan interaksi sosial yang sehat. Dukungan publik untuk program pendidikan darurat Palestina akan terus menjaga nyala harapan mereka.</p>',
    '<p><strong>PALESTINE</strong> — Amid prolonged humanitarian emergencies, children are among the most vulnerable to emotional distress and disrupted schooling. Dompet Dhuafa''s Child-Friendly Spaces provide safe environments where children can learn and play again.</p>
<p>More than 450 children joined basic literacy sessions, art therapy, storytelling, and received stationery kits and healthy snacks guided by local volunteer educators.</p>
<h2>Restoring Hope for the Next Generation</h2>
<p>Consistent psychosocial activities help ease trauma and rebuild healthy peer interaction. Public support keeps emergency education alive for Palestine''s children.</p>',
    '/images/news-ruang-anak.webp',
    '2026-12-10 11:20:00',
    'Ruang Ramah Anak & Pemulihan Psikososial Dompet Dhuafa di Gaza',
    'Child-Friendly Spaces & Psychosocial Recovery by Dompet Dhuafa in Gaza',
    'Ratusan anak Palestina mengikuti kelas belajar darurat dan sesi pemulihan psikososial di Ruang Ramah Anak Dompet Dhuafa.',
    'Hundreds of Palestinian children attend emergency learning and trauma-healing sessions at Dompet Dhuafa Child-Friendly Spaces.'
  ),
  (
    6,
    1,
    'Pengiriman Paket Sembako Keluarga Tahap Akhir Tahun untuk Penyintas Palestina',
    'Year-End Family Food Parcel Distribution for Palestinian Survivors',
    'pengiriman-paket-sembako-keluarga-tahap-akhir-tahun-palestina',
    'Sebanyak 1.500 paket sembako berisi tepung, minyak goreng, kacang-kacangan, dan susu anak disalurkan kepada keluarga prasejahtera di Palestina.',
    'A total of 1,500 family food parcels containing flour, cooking oil, legumes, and child nutrition were delivered to vulnerable households in Palestine.',
    '<p><strong>PALESTINA</strong> — Menutup akhir tahun 2026, Dompet Dhuafa kembali menuntaskan distribusi <strong>1.500 paket sembako keluarga</strong> yang dirancang mencukupi kebutuhan dapur satu keluarga selama dua hingga tiga pekan.</p>
<p>Isi paket telah disesuaikan dengan kebutuhan gizi keluarga pengungsi, meliputi tepung gandum, beras, kacang lentil, minyak nabati, kurma, serta nutrisi tambahan bagi balita. Seluruh proses pendataan penerima manfaat dilakukan secara terverifikasi bersama mitra lapangan.</p>
<p>Terima kasih kepada seluruh donatur dan mitra kebaikan yang terus mempercayakan amanah kemanusiaannya melalui Dompet Dhuafa.</p>',
    '<p><strong>PALESTINE</strong> — Closing out 2026, Dompet Dhuafa completed the distribution of <strong>1,500 family food parcels</strong> designed to cover household kitchen needs for two to three weeks.</p>
<p>Each parcel includes wheat flour, rice, lentils, vegetable oil, dates, and supplemental nutrition for toddlers. Beneficiary verification was conducted thoroughly with trusted field partners.</p>
<p>We extend heartfelt gratitude to every donor and humanitarian partner supporting Palestine through Dompet Dhuafa.</p>',
    '/images/news-sembako.webp',
    '2026-12-05 08:40:00',
    'Penyaluran 1.500 Paket Sembako Keluarga Dompet Dhuafa di Palestina',
    '1,500 Family Food Parcels Distributed by Dompet Dhuafa in Palestine',
    'Dompet Dhuafa menyalurkan 1.500 paket sembako keluarga dan nutrisi balita bagi penyintas kemanusiaan di Palestina.',
    'Dompet Dhuafa distributes 1,500 family food parcels and child nutrition packs to humanitarian survivors in Palestine.'
  )
ON DUPLICATE KEY UPDATE
  program_id = VALUES(program_id),
  title = VALUES(title),
  title_en = VALUES(title_en),
  excerpt = VALUES(excerpt),
  excerpt_en = VALUES(excerpt_en),
  content = VALUES(content),
  content_en = VALUES(content_en),
  cover_image = VALUES(cover_image),
  published_at = VALUES(published_at),
  seo_title = VALUES(seo_title),
  seo_title_en = VALUES(seo_title_en),
  seo_description = VALUES(seo_description),
  seo_description_en = VALUES(seo_description_en);

-- 3. Galeri Foto (ID + EN)
INSERT INTO media_photos (id, program_id, title, title_en, alt_text, alt_text_en, image_url, caption, caption_en, donate_url, sort_order)
VALUES
  (
    1,
    1,
    'Distribusi Makanan Hangat Dapur Umum Gaza',
    'Hot Meal Distribution at Gaza Public Kitchen',
    'Relawan membagikan paket makanan hangat dari Dapur Umum Dompet Dhuafa kepada keluarga pengungsi di Gaza Tengah',
    'Volunteers serving hot meal packs from Dompet Dhuafa Public Kitchen to displaced families in Central Gaza',
    '/images/photo-dapur-umum.webp',
    'Relawan lokal menyiapkan dan membagikan ribuan porsi makanan hangat bagi keluarga di Deir al-Balah.',
    'Local volunteers cook and distribute thousands of hot meals for families in Deir al-Balah.',
    'https://digital.dompetdhuafa.org/donasi/dapurumumpalestina',
    1
  ),
  (
    2,
    2,
    'Penyerahan Logistik Obat & Alat Medis Klinik Lapangan',
    'Emergency Medicine & Medical Kit Handover at Field Clinic',
    'Tim medis memeriksa kotak pasokan obat darurat dan perlengkapan bedah bantuan donatur Indonesia untuk klinik Gaza',
    'Medical staff inspecting emergency medicine boxes and surgical kits donated for Gaza field clinics',
    '/images/photo-medis-darurat.webp',
    'Pasokan obat esensial dan perban steril tiba di klinik lapangan mitra Dompet Dhuafa.',
    'Essential medicines and sterile trauma dressings arrive at Dompet Dhuafa partner field clinics.',
    'https://digital.dompetdhuafa.org/donasi/medispalestina',
    2
  ),
  (
    3,
    3,
    'Pengisian Air Bersih Layak Minum di Kamp Pengungsian',
    'Safe Drinking Water Refill Station at Displacement Camp',
    'Warga mengisi jeriken air bersih dari truk tangki program Air Bersih Dompet Dhuafa di Khan Younis',
    'Residents filling jerrycans with safe drinking water from Dompet Dhuafa water tankers in Khan Younis',
    '/images/photo-air-bersih.webp',
    'Distribusi air bersih harian membantu ribuan keluarga memenuhi kebutuhan minum dan memasak.',
    'Daily clean water deliveries help thousands of families meet drinking and cooking needs.',
    'https://digital.dompetdhuafa.org/donasi/airbersihpalestina',
    3
  ),
  (
    4,
    4,
    'Pembagian Selimut Termal dan Jaket Musim Dingin',
    'Thermal Blanket and Winter Jacket Distribution',
    'Keluarga pengungsi menerima paket selimut termal dan pakaian hangat musim dingin dari Dompet Dhuafa',
    'Displaced families receiving thermal blankets and warm winter jackets from Dompet Dhuafa',
    '/images/photo-musim-dingin.webp',
    'Bantuan selimut termal dan matras tahan air melindungi balita dan lansia dari udara dingin malam.',
    'Thermal blankets and waterproof mats protect toddlers and seniors from freezing nights.',
    'https://digital.dompetdhuafa.org/donasi/hangatkanpalestina',
    4
  ),
  (
    5,
    5,
    'Aktivitas Belajar & Terapi Seni Ruang Ramah Anak',
    'Learning and Art Therapy at Child-Friendly Space',
    'Anak-anak Palestina mengikuti sesi menggambar dan belajar bersama relawan di Ruang Ramah Anak Dompet Dhuafa',
    'Palestinian children drawing and learning with volunteers at Dompet Dhuafa Child-Friendly Space',
    '/images/photo-ruang-anak.webp',
    'Ruang Ramah Anak menghadirkan pemulihan trauma dan semangat belajar di tengah pengungsian.',
    'Child-Friendly Spaces bring trauma recovery and joyful learning to displaced children.',
    'https://digital.dompetdhuafa.org/donasi/anakpalestina',
    5
  ),
  (
    6,
    1,
    'Paket Sembako Keluarga Siap Distribusi',
    'Family Staple Food Parcels Ready for Distribution',
    'Tumpukan paket sembako berlogo Program Palestina Dompet Dhuafa siap disalurkan ke tenda warga',
    'Stacks of Dompet Dhuafa Palestine Relief family food parcels ready for distribution to shelters',
    '/images/photo-paket-sembako.webp',
    'Setiap paket pangan keluarga disiapkan untuk membantu ketahanan gizi penyintas selama beberapa pekan.',
    'Each family food parcel supports household nutrition and resilience for several weeks.',
    'https://digital.dompetdhuafa.org/donasi/dapurumumpalestina',
    6
  )
ON DUPLICATE KEY UPDATE
  program_id = VALUES(program_id),
  title = VALUES(title),
  title_en = VALUES(title_en),
  alt_text = VALUES(alt_text),
  alt_text_en = VALUES(alt_text_en),
  image_url = VALUES(image_url),
  caption = VALUES(caption),
  caption_en = VALUES(caption_en),
  donate_url = VALUES(donate_url),
  sort_order = VALUES(sort_order);

-- 4. Galeri Video (ID + EN)
INSERT INTO media_videos (id, program_id, title, title_en, thumbnail_url, video_embed_url, duration_sec, donate_url, sort_order)
VALUES
  (
    1,
    1,
    'Laporan Lapangan: Operasional Dapur Umum Dompet Dhuafa di Gaza',
    'Field Dispatch: Dompet Dhuafa Public Kitchen Operations in Gaza',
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
    'Medical Frontline: Ambulances & Essential Medicine for Palestine Clinics',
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
    'Flowing Hope: Clean Water Tankers for Displaced Families in Khan Younis',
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
    'Warmth for Palestine: Delivering Thermal Blankets & Winter Tents',
    '/images/video-musim-dingin.webp',
    'https://www.youtube-nocookie.com/embed/ysz5S6PUM-U',
    164,
    'https://digital.dompetdhuafa.org/donasi/hangatkanpalestina',
    4
  )
ON DUPLICATE KEY UPDATE
  program_id = VALUES(program_id),
  title = VALUES(title),
  title_en = VALUES(title_en),
  thumbnail_url = VALUES(thumbnail_url),
  video_embed_url = VALUES(video_embed_url),
  duration_sec = VALUES(duration_sec),
  donate_url = VALUES(donate_url),
  sort_order = VALUES(sort_order);

-- 5. Akun Admin Default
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

-- 6. Pengaturan Umum & Tampilan Web Default (ID + EN)
INSERT INTO site_settings (setting_key, setting_value)
VALUES
  ('site_name', 'Program Palestina'),
  ('site_name_en', 'Palestine Relief Program'),
  ('site_brand_sub', 'Dompet Dhuafa'),
  ('site_brand_sub_en', 'Dompet Dhuafa'),
  ('site_tagline', 'Bersama Indonesia, Kuatkan Harapan untuk Palestina'),
  ('site_tagline_en', 'Together for Humanity, Strengthening Hope for Palestine'),
  ('meta_description', 'Salurkan donasi resmi Program Palestina Dompet Dhuafa untuk dapur umum Gaza, layanan medis & ambulans darurat, air bersih, dan selimut musim dingin. Cepat, transparan, amanah.'),
  ('meta_description_en', 'Support Dompet Dhuafa''s official Palestine Humanitarian Relief Program for Gaza public kitchens, emergency medical care, clean water, and winter shelter. Fast, transparent, and accountable.'),
  ('logo_url', '/images/logo-dd-palestina.svg'),
  ('favicon_url', '/favicon.svg'),
  ('hero_image_url', '/images/hero-palestina.webp'),
  ('og_image_url', '/images/og-default.png'),
  ('primary_color', '#006B3F'),
  ('primary_dark_color', '#004E2D'),
  ('accent_color', '#C2410C'),
  ('show_solidarity_bar', '1'),
  ('hero_kicker', 'Aksi Kemanusiaan Dompet Dhuafa'),
  ('hero_kicker_en', 'Dompet Dhuafa Humanitarian Response'),
  ('hero_lead', 'Setiap hari, ribuan keluarga di Gaza dan Palestina bertahan di tengah keterbatasan pangan, air bersih, obat-obatan, dan tempat bernaung. Salurkan kepedulian Anda secara aman dan transparan melalui kanal donasi resmi Dompet Dhuafa.'),
  ('hero_lead_en', 'Every day, thousands of families in Gaza and Palestine endure severe shortages of food, clean water, medicine, and shelter. Channel your compassion safely and transparently through Dompet Dhuafa''s official donation portal.'),
  ('hero_cta_text', 'Donasi Palestina Sekarang'),
  ('hero_cta_text_en', 'Donate for Palestine Now'),
  ('hero_stat1_label', 'Pilar Utama'),
  ('hero_stat1_label_en', 'Core Pillars'),
  ('hero_stat1_value', '{count} Program Aktif'),
  ('hero_stat1_value_en', '{count} Active Programs'),
  ('hero_stat2_label', 'Penyaluran'),
  ('hero_stat2_label_en', 'Aid Delivery'),
  ('hero_stat2_value', 'Pangan, Medis & Air'),
  ('hero_stat2_value_en', 'Food, Medical & Water'),
  ('hero_stat3_label', 'Kanal Donasi'),
  ('hero_stat3_label_en', 'Donation Portal'),
  ('hero_stat3_value', 'Resmi & Transparan'),
  ('hero_stat3_value_en', 'Official & Transparent'),
  ('nav_cta_text', 'Donasi Sekarang'),
  ('nav_cta_text_en', 'Donate Now'),
  ('donation_default_path', '/donasi/palestina'),
  ('footer_description', 'Portal informasi dan dokumentasi kampanye kemanusiaan Program Palestina Dompet Dhuafa. Seluruh transaksi donasi diproses secara aman melalui portal resmi Dompet Dhuafa.'),
  ('footer_description_en', 'Official humanitarian campaign information and field documentation portal for Dompet Dhuafa''s Palestine Relief Program. All donations are processed securely via Dompet Dhuafa''s official portal.'),
  ('footer_copyright', 'Dompet Dhuafa - Presented with ❤️ by the Digital Development Division'),
  ('footer_copyright_en', 'Dompet Dhuafa - Presented with ❤️ by the Digital Development Division'),
  ('footer_tagline', 'Transparan • Amanah • Berkelanjutan'),
  ('footer_tagline_en', 'Transparent • Accountable • Sustainable'),
  ('seo_allow_indexing', '1'),
  ('seo_title_separator', '|'),
  ('seo_google_verification', ''),
  ('seo_bing_verification', ''),
  ('seo_ga4_id', ''),
  ('seo_gtm_id', ''),
  ('seo_twitter_handle', '@dompetdhuafaorg'),
  ('seo_social_instagram', 'https://www.instagram.com/dompetdhuafaorg/'),
  ('seo_social_youtube', 'https://www.youtube.com/@DompetDhuafaTV'),
  ('seo_social_facebook', 'https://www.facebook.com/DompetDhuafaID'),
  ('seo_social_twitter', 'https://x.com/dompetdhuafaorg'),
  ('seo_social_tiktok', 'https://www.tiktok.com/@dompetdhuafaorg'),
  ('seo_org_phone', '+62-21-7416050'),
  ('seo_org_email', 'layanan@dompetdhuafa.org'),
  ('seo_home_title', 'Donasi Palestina & Bantuan Gaza Resmi Dompet Dhuafa'),
  ('seo_home_title_en', 'Palestine Relief & Gaza Emergency Aid Dompet Dhuafa'),
  ('seo_home_description', 'Salurkan donasi Palestina resmi lewat Dompet Dhuafa untuk dapur umum Gaza, ambulans & obat darurat, air bersih, dan selimut musim dingin. Cepat & amanah.'),
  ('seo_home_description_en', 'Donate safely to Palestine via Dompet Dhuafa for Gaza public kitchens, emergency medical care, clean water tankers, and winter shelter. Fast & transparent.'),
  ('seo_news_title', 'Berita & Laporan Penyaluran Bantuan Palestina Gaza'),
  ('seo_news_title_en', 'Palestine Relief News & Gaza Aid Field Reports'),
  ('seo_news_description', 'Ikuti kabar terkini dan laporan penyaluran bantuan pangan, medis darurat, air bersih, dan shelter Dompet Dhuafa untuk warga Palestina secara transparan.'),
  ('seo_news_description_en', 'Read the latest field dispatches and transparent distribution reports of food, emergency medicine, clean water, and winter shelter for Gaza & Palestine.'),
  ('seo_gallery_title', 'Galeri Foto & Video Bantuan Kemanusiaan Palestina'),
  ('seo_gallery_title_en', 'Palestine Humanitarian Aid Photo & Video Gallery'),
  ('seo_gallery_description', 'Lihat dokumentasi foto dan video aksi kemanusiaan Dompet Dhuafa di Gaza & Palestina. Klik setiap dokumentasi untuk langsung berdonasi pada program terkait.'),
  ('seo_gallery_description_en', 'Explore field photos and documentary videos of Dompet Dhuafa humanitarian aid in Gaza and Palestine. Click any story to directly support the relief effort.'),
  ('seo_robots_extra', 'Disallow: /*?err=\nDisallow: /*?msg=')
ON DUPLICATE KEY UPDATE
  setting_value = setting_value;

-- 7. Pertanyaan yang Sering Diajukan (FAQ ID + EN)
INSERT INTO faqs (id, question, question_en, answer, answer_en, sort_order, is_active)
VALUES
  (
    1,
    'Bagaimana alur donasi Program Palestina melalui Dompet Dhuafa?',
    'How does donating to the Palestine Relief Program via Dompet Dhuafa work?',
    'Klik tombol donasi pada program, foto, atau video yang ingin Anda dukung. Anda akan diarahkan secara aman ke portal donasi resmi digital.dompetdhuafa.org untuk memilih nominal serta metode pembayaran (transfer bank, QRIS, e-wallet, atau kartu).',
    'Click the donate button on any program, photo, or video you wish to support. You will be securely redirected to our official portal at digital.dompetdhuafa.org to choose your amount and preferred payment method.',
    1,
    1
  ),
  (
    2,
    'Bantuan apa saja yang disalurkan untuk warga Palestina?',
    'What types of humanitarian aid are delivered to Palestinian families?',
    'Bantuan difokuskan pada kebutuhan paling mendesak di lapangan, meliputi dapur umum dan makanan hangat, paket sembako keluarga, layanan medis & ambulans darurat, truk air bersih & sanitasi, perlengkapan musim dingin, serta ruang ramah anak.',
    'Aid focuses on the most urgent field priorities: daily public kitchens and hot meals, family food parcels, emergency medical care & ambulances, clean water tankers & sanitation, winter shelter kits, and child-friendly spaces.',
    2,
    1
  ),
  (
    3,
    'Apakah penyaluran donasi Palestina dapat dipantau secara transparan?',
    'Can donors track aid distribution transparently?',
    'Ya. Setiap tahap distribusi dilaporkan secara berkala melalui kanal Berita & Laporan Penyaluran di portal ini, dokumentasi foto dan video lapangan, serta laporan audit resmi Dompet Dhuafa.',
    'Yes. Every stage of distribution is published regularly in our News & Field Reports section, photo and video galleries, as well as Dompet Dhuafa''s official annual audit reports.',
    3,
    1
  ),
  (
    4,
    'Apakah donasi kemanusiaan Palestina dapat disalurkan dalam bentuk zakat atau infak?',
    'Can contributions be channeled as Zakat or general humanitarian charity (Infaq/Sadaqah)?',
    'Di portal resmi digital.dompetdhuafa.org, Anda dapat memilih akad donasi kemanusiaan (infak/sedekah) maupun zakat sesuai ketentuan syariah yang berlaku di Dompet Dhuafa.',
    'On our official portal digital.dompetdhuafa.org, you may select humanitarian charity (Infaq/Sadaqah) or Zakat in accordance with Dompet Dhuafa''s sharia governance.',
    4,
    1
  )
ON DUPLICATE KEY UPDATE
  question_en = COALESCE(NULLIF(question_en, ''), VALUES(question_en)),
  answer_en = COALESCE(NULLIF(answer_en, ''), VALUES(answer_en));

-- 8. Contoh Redirect / Shortlink Kampanye
INSERT INTO seo_redirects (id, source_path, target_url, status_code, is_active, notes)
VALUES
  (
    1,
    '/donasi',
    'https://digital.dompetdhuafa.org/donasi/palestina?utm_source=microsite_palestina&utm_medium=shortlink&utm_campaign=program-palestina',
    302,
    1,
    'Shortlink kampanye cepat ke portal donasi resmi Dompet Dhuafa'
  )
ON DUPLICATE KEY UPDATE
  id = id;
