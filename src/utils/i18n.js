'use strict';

const SUPPORTED_LANGS = ['id', 'en'];

const DICT = {
  id: {
    skipLink: 'Langsung ke konten utama',
    navAria: 'Navigasi utama',
    navToggleAria: 'Buka menu navigasi',
    langSwitchAria: 'Pilih bahasa',
    navHome: 'Beranda',
    navProgram: 'Program',
    navNews: 'Berita',
    navGallery: 'Galeri',
    navFaq: 'FAQ',
    heroViewPrograms: 'Lihat Program Bantuan',
    heroStatsAria: 'Ringkasan pilar bantuan kemanusiaan',
    statPillarsLabel: 'Pilar Utama',
    statPillarsSuffix: 'Program Aktif',
    statDistLabel: 'Penyaluran',
    statDistValue: 'Pangan, Medis & Air',
    statChannelLabel: 'Kanal Donasi',
    statChannelValue: 'Resmi & Transparan',
    progEyebrow: 'Fokus Penyaluran',
    progHeading: 'Ringkasan Program Kemanusiaan Palestina',
    progSub:
      'Program prioritas yang dirancang bersama mitra lapangan untuk menjawab kebutuhan darurat warga sipil, anak-anak, dan keluarga pengungsi di Palestina.',
    progAllLink: 'Lihat Laporan Program',
    progDonateBtn: 'Donasi Program Ini',
    progRelatedNews: 'Berita Terkait',
    newsEyebrow: 'Laporan Lapangan',
    newsHeading: 'Berita & Kabar Penyaluran Terbaru',
    newsSub:
      'Pembaruan rutin distribusi bantuan amanah masyarakat Indonesia untuk warga Palestina.',
    newsAllLink: 'Semua Berita',
    newsReadMore: 'Baca Selengkapnya',
    newsReadFull: 'Baca Laporan Lengkap',
    newsArchiveTitle: 'Berita & Laporan Penyaluran Palestina',
    newsArchiveTitleProgPrefix: 'Berita Program',
    newsArchiveSub:
      'Dokumentasi tertulis dan laporan penyaluran amanah donatur Indonesia untuk warga Palestina melalui Dompet Dhuafa.',
    newsEmptyTitle: 'Belum Ada Berita pada Kategori Ini',
    newsEmptyText: 'Silakan pilih program lain atau kembali ke semua berita penyaluran.',
    newsEmptyBtn: 'Lihat Semua Berita',
    newsPublishedPrefix: 'Dipublikasikan',
    newsDocPrefix: 'Dokumentasi program:',
    newsRelatedProgramBadge: 'Program Terkait',
    newsSupportPrefix: 'Dukung',
    newsDonateNow: 'Donasi Sekarang',
    newsSidebarTitle: 'Salurkan Bantuan Palestina',
    newsSidebarTextPrefix: 'Amanah Anda diteruskan langsung ke program',
    newsSidebarTextSuffix: 'melalui portal resmi Dompet Dhuafa.',
    newsSidebarDonateBtn: 'Donasi via Digital Dompet Dhuafa',
    newsSidebarGalleryBtn: 'Lihat Galeri Program Ini',
    newsOtherPrograms: 'Program Palestina Lainnya',
    newsReadAlsoEyebrow: 'Baca Juga',
    newsReadAlsoHeading: 'Berita & Laporan Penyaluran Lainnya',
    newsArchiveLink: 'Arsip Berita',
    photoEyebrow: 'Dokumentasi Foto',
    photoHeading: 'Galeri Foto Aksi Kemanusiaan',
    photoSub:
      'Potret penyaluran di lapangan. Klik foto atau tombol donasi di setiap dokumentasi untuk mendukung langsung program terkait melalui portal resmi Dompet Dhuafa.',
    photoAllLink: 'Semua Galeri Foto',
    photoDonateBtn: 'Donasi untuk Program Ini',
    photoDonateAriaPrefix: 'Donasi untuk',
    videoEyebrow: 'Dokumentasi Video',
    videoHeading: 'Galeri Video Laporan Lapangan',
    videoSub:
      'Saksikan cerita langsung penyaluran amanah Anda. Video hanya dimuat saat diputar agar halaman tetap ringan dan hemat kuota.',
    videoAllLink: 'Semua Galeri Video',
    videoDonateBtn: 'Dukung Program Ini',
    videoPlayAriaPrefix: 'Putar video',
    videoDurationAriaPrefix: 'Durasi video',
    videoThumbAltPrefix: 'Thumbnail video:',
    galleryTitle: 'Galeri Dokumentasi Program Palestina',
    gallerySubPrefix:
      'Rekam jejak foto dan video penyaluran bantuan kemanusiaan. Setiap item terhubung langsung ke portal donasi resmi',
    gallerySubSuffix: 'sesuai program terkait.',
    galleryTabPhoto: 'Galeri Foto',
    galleryTabVideo: 'Galeri Video',
    galleryPhotoListHeading: 'Daftar Foto Kemanusiaan Palestina',
    galleryVideoListHeading: 'Daftar Video Dokumentasi Palestina',
    galleryEmptyPhotoTitle: 'Belum Ada Foto untuk Filter Ini',
    galleryEmptyPhotoText: 'Silakan pilih program lain atau lihat seluruh dokumentasi foto.',
    galleryEmptyPhotoBtn: 'Semua Foto',
    galleryEmptyVideoTitle: 'Belum Ada Video untuk Filter Ini',
    galleryEmptyVideoText: 'Silakan pilih program lain atau lihat seluruh dokumentasi video.',
    galleryEmptyVideoBtn: 'Semua Video',
    filterAllPrograms: 'Semua Program',
    filterNewsAria: 'Filter berita berdasarkan program',
    filterGalleryAria: 'Filter galeri berdasarkan program',
    galleryTabsAria: 'Pilih tipe galeri',
    faqEyebrow: 'Informasi Donatur',
    faqHeading: 'Pertanyaan yang Sering Diajukan (FAQ)',
    faqSub:
      'Penjelasan singkat seputar mekanisme donasi dan transparansi Program Palestina Dompet Dhuafa.',
    ctaBannerTitle: 'Siap Mengirimkan Bantuan untuk Palestina Hari Ini?',
    ctaBannerText:
      'Sekecil apa pun kontribusi Anda berarti besar bagi keberlangsungan pangan, air bersih, dan kesehatan warga Palestina.',
    ctaBannerBtn: 'Donasi via Digital Dompet Dhuafa',
    footerNavHeading: 'Navigasi',
    footerChannelsHeading: 'Kanal Resmi',
    footerDonateBtn: 'Salurkan Donasi via Digital Dompet Dhuafa',
    footerHomeLink: 'Beranda Kampanye',
    footerProgramLink: 'Ringkasan Program',
    footerNewsLink: 'Berita & Laporan Penyaluran',
    footerPhotoLink: 'Galeri Foto Lapangan',
    footerVideoLink: 'Galeri Video Dokumentasi',
    footerFaqLink: 'Pertanyaan Umum (FAQ)',
    footerOfficialPortal: 'Portal Donasi Resmi (digital.dompetdhuafa.org)',
    footerSitemap: 'Peta Situs (Sitemap XML)',
    footerAdmin: 'Panel Pengelola',
    footerNote:
      'Lembaga Amil Zakat Nasional (LAZNAS) & Lembaga Kemanusiaan terpercaya untuk saudara-saudara kita di Palestina.',
    breadcrumbHome: 'Beranda',
    breadcrumbNews: 'Berita & Laporan',
    breadcrumbNewsShort: 'Berita',
    breadcrumbGallery: 'Galeri Dokumentasi',
    paginationAria: 'Navigasi halaman',
    paginationPrev: 'Sebelumnya',
    paginationNext: 'Berikutnya',
    pageSuffix: 'Halaman',
    error404Title: 'Halaman Tidak Ditemukan',
    error404Msg:
      'Maaf, halaman yang Anda cari tidak tersedia atau telah dipindahkan. Anda dapat kembali ke beranda atau menjelajahi berita terbaru.',
    error500Title: 'Terjadi Kendala Teknis',
    error500Msg: 'Terjadi kendala teknis sementara. Silakan muat ulang beberapa saat lagi.',
    errorBackHome: 'Kembali ke Beranda',
    errorViewNews: 'Lihat Berita Palestina',
  },
  en: {
    skipLink: 'Skip to main content',
    navAria: 'Primary navigation',
    navToggleAria: 'Toggle navigation menu',
    langSwitchAria: 'Select language',
    navHome: 'Home',
    navProgram: 'Programs',
    navNews: 'News',
    navGallery: 'Gallery',
    navFaq: 'FAQ',
    heroViewPrograms: 'Explore Relief Programs',
    heroStatsAria: 'Humanitarian relief pillars summary',
    statPillarsLabel: 'Core Pillars',
    statPillarsSuffix: 'Active Programs',
    statDistLabel: 'Aid Delivery',
    statDistValue: 'Food, Medical & Water',
    statChannelLabel: 'Donation Portal',
    statChannelValue: 'Official & Transparent',
    progEyebrow: 'Priority Aid Pillars',
    progHeading: 'Palestine Humanitarian Relief Programs',
    progSub:
      'Priority emergency programs built with trusted field partners to meet urgent food, medical, water, and shelter needs across Palestine.',
    progAllLink: 'View Field Reports',
    progDonateBtn: 'Donate to This Program',
    progRelatedNews: 'Related News',
    newsEyebrow: 'Field Dispatches',
    newsHeading: 'Latest News & Distribution Reports',
    newsSub:
      'Regular updates on humanitarian aid deliveries entrusted by donors for Palestinian families.',
    newsAllLink: 'All News',
    newsReadMore: 'Read More',
    newsReadFull: 'Read Full Report',
    newsArchiveTitle: 'Palestine Relief News & Field Reports',
    newsArchiveTitleProgPrefix: 'Program News',
    newsArchiveSub:
      'Written documentation and regular distribution reports of humanitarian aid for Palestine through Dompet Dhuafa.',
    newsEmptyTitle: 'No Reports in This Category Yet',
    newsEmptyText: 'Please choose another program filter or return to all field reports.',
    newsEmptyBtn: 'View All News',
    newsPublishedPrefix: 'Published',
    newsDocPrefix: 'Program documentation:',
    newsRelatedProgramBadge: 'Related Program',
    newsSupportPrefix: 'Support',
    newsDonateNow: 'Donate Now',
    newsSidebarTitle: 'Send Humanitarian Aid to Palestine',
    newsSidebarTextPrefix: 'Your donation directly supports the',
    newsSidebarTextSuffix: 'program through Dompet Dhuafa’s official portal.',
    newsSidebarDonateBtn: 'Donate via Digital Dompet Dhuafa',
    newsSidebarGalleryBtn: 'View Program Gallery',
    newsOtherPrograms: 'Other Palestine Relief Programs',
    newsReadAlsoEyebrow: 'Read Also',
    newsReadAlsoHeading: 'More News & Field Reports',
    newsArchiveLink: 'News Archive',
    photoEyebrow: 'Photo Documentation',
    photoHeading: 'Humanitarian Relief Photo Gallery',
    photoSub:
      'Field moments from aid distributions. Click any photo or button to directly support the related program via Dompet Dhuafa’s official portal.',
    photoAllLink: 'All Photo Gallery',
    photoDonateBtn: 'Donate for This Program',
    photoDonateAriaPrefix: 'Donate for',
    videoEyebrow: 'Video Dispatches',
    videoHeading: 'Field Documentary Video Gallery',
    videoSub:
      'Watch real stories from the field. Videos load only when clicked so pages stay ultra-fast and data-friendly.',
    videoAllLink: 'All Video Gallery',
    videoDonateBtn: 'Support This Program',
    videoPlayAriaPrefix: 'Play video',
    videoDurationAriaPrefix: 'Video duration',
    videoThumbAltPrefix: 'Video thumbnail:',
    galleryTitle: 'Palestine Relief Documentation Gallery',
    gallerySubPrefix:
      'Photo and video records of humanitarian distributions. Every item links directly to the official donation portal',
    gallerySubSuffix: 'for its respective program.',
    galleryTabPhoto: 'Photo Gallery',
    galleryTabVideo: 'Video Gallery',
    galleryPhotoListHeading: 'Palestine Humanitarian Photo List',
    galleryVideoListHeading: 'Palestine Humanitarian Video List',
    galleryEmptyPhotoTitle: 'No Photos for This Filter Yet',
    galleryEmptyPhotoText: 'Please select another program or browse all photo documentation.',
    galleryEmptyPhotoBtn: 'All Photos',
    galleryEmptyVideoTitle: 'No Videos for This Filter Yet',
    galleryEmptyVideoText: 'Please select another program or browse all video documentation.',
    galleryEmptyVideoBtn: 'All Videos',
    filterAllPrograms: 'All Programs',
    filterNewsAria: 'Filter news by program',
    filterGalleryAria: 'Filter gallery by program',
    galleryTabsAria: 'Choose gallery type',
    faqEyebrow: 'Donor Information',
    faqHeading: 'Frequently Asked Questions (FAQ)',
    faqSub:
      'Quick answers regarding donation flow, aid distribution, and transparency of Dompet Dhuafa’s Palestine Relief Program.',
    ctaBannerTitle: 'Ready to Send Humanitarian Aid to Palestine Today?',
    ctaBannerText:
      'Every contribution makes a vital difference in sustaining hot meals, clean water, and emergency medical care for Palestinian families.',
    ctaBannerBtn: 'Donate via Digital Dompet Dhuafa',
    footerNavHeading: 'Navigation',
    footerChannelsHeading: 'Official Channels',
    footerDonateBtn: 'Donate via Digital Dompet Dhuafa',
    footerHomeLink: 'Campaign Home',
    footerProgramLink: 'Relief Programs',
    footerNewsLink: 'News & Field Reports',
    footerPhotoLink: 'Field Photo Gallery',
    footerVideoLink: 'Documentary Video Gallery',
    footerFaqLink: 'Frequently Asked Questions',
    footerOfficialPortal: 'Official Donation Portal (digital.dompetdhuafa.org)',
    footerSitemap: 'Sitemap XML',
    footerAdmin: 'Admin Panel',
    footerNote:
      'Trusted National Philanthropy & Humanitarian Institution serving communities in Palestine.',
    breadcrumbHome: 'Home',
    breadcrumbNews: 'News & Reports',
    breadcrumbNewsShort: 'News',
    breadcrumbGallery: 'Documentation Gallery',
    paginationAria: 'Pagination',
    paginationPrev: 'Previous',
    paginationNext: 'Next',
    pageSuffix: 'Page',
    error404Title: 'Page Not Found',
    error404Msg:
      'Sorry, the page you are looking for does not exist or has been moved. Return to the homepage or browse our latest reports.',
    error500Title: 'Temporary Technical Issue',
    error500Msg: 'A temporary server issue occurred. Please try again shortly.',
    errorBackHome: 'Back to Home',
    errorViewNews: 'Browse Palestine News',
  },
};

function normalizeLang(input) {
  return String(input || '').toLowerCase() === 'en' ? 'en' : 'id';
}

function getDictionary(lang) {
  return DICT[normalizeLang(lang)];
}

function getRoutesForLang(lang) {
  const l = normalizeLang(lang);
  if (l === 'en') {
    return {
      home: '/en',
      programsAnchor: '/en#program',
      faqAnchor: '/en#faq',
      news: '/en/news',
      newsDetail: (slug) => `/en/news/${encodeURIComponent(slug)}`,
      gallery: '/en/gallery',
      photoTab: 'photo',
      videoTab: 'video',
    };
  }
  return {
    home: '/',
    programsAnchor: '/#program',
    faqAnchor: '/#faq',
    news: '/berita',
    newsDetail: (slug) => `/berita/${encodeURIComponent(slug)}`,
    gallery: '/galeri',
    photoTab: 'foto',
    videoTab: 'video',
  };
}

function pickLang(row, field, lang) {
  if (!row) return '';
  if (normalizeLang(lang) === 'en') {
    const enVal = row[`${field}_en`];
    if (enVal !== undefined && enVal !== null && String(enVal).trim() !== '') {
      return enVal;
    }
  }
  return row[field] ?? '';
}

function localizeSettings(rawSettings, lang) {
  const l = normalizeLang(lang);
  if (!rawSettings) return {};
  return {
    ...rawSettings,
    site_name: pickLang(rawSettings, 'site_name', l),
    site_brand_sub: pickLang(rawSettings, 'site_brand_sub', l),
    site_tagline: pickLang(rawSettings, 'site_tagline', l),
    meta_description: pickLang(rawSettings, 'meta_description', l),
    hero_kicker: pickLang(rawSettings, 'hero_kicker', l),
    hero_lead: pickLang(rawSettings, 'hero_lead', l),
    hero_cta_text: pickLang(rawSettings, 'hero_cta_text', l),
    hero_stat1_label: pickLang(rawSettings, 'hero_stat1_label', l),
    hero_stat1_value: pickLang(rawSettings, 'hero_stat1_value', l),
    hero_stat2_label: pickLang(rawSettings, 'hero_stat2_label', l),
    hero_stat2_value: pickLang(rawSettings, 'hero_stat2_value', l),
    hero_stat3_label: pickLang(rawSettings, 'hero_stat3_label', l),
    hero_stat3_value: pickLang(rawSettings, 'hero_stat3_value', l),
    nav_cta_text: pickLang(rawSettings, 'nav_cta_text', l),
    footer_description: pickLang(rawSettings, 'footer_description', l),
    footer_copyright: pickLang(rawSettings, 'footer_copyright', l),
    footer_tagline: pickLang(rawSettings, 'footer_tagline', l),
    seo_home_title: pickLang(rawSettings, 'seo_home_title', l),
    seo_home_description: pickLang(rawSettings, 'seo_home_description', l),
    seo_news_title: pickLang(rawSettings, 'seo_news_title', l),
    seo_news_description: pickLang(rawSettings, 'seo_news_description', l),
    seo_gallery_title: pickLang(rawSettings, 'seo_gallery_title', l),
    seo_gallery_description: pickLang(rawSettings, 'seo_gallery_description', l),
  };
}

function localizeProgram(prog, lang) {
  return {
    ...prog,
    title: pickLang(prog, 'title', lang),
    summary: pickLang(prog, 'summary', lang),
    category: pickLang(prog, 'category', lang),
  };
}

function localizeNews(item, lang) {
  return {
    ...item,
    title: pickLang(item, 'title', lang),
    excerpt: pickLang(item, 'excerpt', lang),
    content: item.content !== undefined ? pickLang(item, 'content', lang) : undefined,
    seo_title: pickLang(item, 'seo_title', lang) || null,
    seo_description: pickLang(item, 'seo_description', lang) || null,
    program_title: item.program_title !== undefined ? pickLang(item, 'program_title', lang) : undefined,
    program_summary:
      item.program_summary !== undefined ? pickLang(item, 'program_summary', lang) : undefined,
    program_category:
      item.program_category !== undefined ? pickLang(item, 'program_category', lang) : undefined,
  };
}

function localizePhoto(photo, lang) {
  return {
    ...photo,
    title: pickLang(photo, 'title', lang),
    alt_text: pickLang(photo, 'alt_text', lang),
    caption: pickLang(photo, 'caption', lang),
    program_title:
      photo.program_title !== undefined ? pickLang(photo, 'program_title', lang) : undefined,
  };
}

function localizeVideo(video, lang) {
  return {
    ...video,
    title: pickLang(video, 'title', lang),
    program_title:
      video.program_title !== undefined ? pickLang(video, 'program_title', lang) : undefined,
  };
}

function localizeFaq(faq, lang) {
  return {
    ...faq,
    question: pickLang(faq, 'question', lang),
    answer: pickLang(faq, 'answer', lang),
  };
}

function buildSwitchPaths(pageType, opts = {}) {
  const { slug, program, page, tab } = opts;
  const buildQuery = (params) => {
    const entries = Object.entries(params).filter(
      ([, v]) => v !== undefined && v !== null && String(v) !== ''
    );
    if (!entries.length) return '';
    return (
      '?' +
      entries.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`).join('&')
    );
  };

  if (pageType === 'home') {
    return { id: '/', en: '/en' };
  }
  if (pageType === 'news-list') {
    const q = buildQuery({ program, page: page > 1 ? page : '' });
    return { id: `/berita${q}`, en: `/en/news${q}` };
  }
  if (pageType === 'news-detail') {
    const safeSlug = encodeURIComponent(slug || '');
    return { id: `/berita/${safeSlug}`, en: `/en/news/${safeSlug}` };
  }
  if (pageType === 'gallery') {
    const isVideo = tab === 'video';
    const qId = buildQuery({
      tab: isVideo ? 'video' : 'foto',
      program,
      page: page > 1 ? page : '',
    });
    const qEn = buildQuery({
      tab: isVideo ? 'video' : 'photo',
      program,
      page: page > 1 ? page : '',
    });
    return { id: `/galeri${qId}`, en: `/en/gallery${qEn}` };
  }
  return { id: '/', en: '/en' };
}

module.exports = {
  SUPPORTED_LANGS,
  normalizeLang,
  getDictionary,
  getRoutesForLang,
  pickLang,
  localizeSettings,
  localizeProgram,
  localizeNews,
  localizePhoto,
  localizeVideo,
  localizeFaq,
  buildSwitchPaths,
};
