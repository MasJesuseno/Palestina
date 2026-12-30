'use strict';

const { pool, query } = require('../config/db');
const { sanitizeImageUrl } = require('../utils/sanitize');

const DEFAULT_SETTINGS = Object.freeze({
  // Pengaturan Umum & Tampilan Web
  site_name: 'Program Palestina',
  site_name_en: 'Palestine Relief Program',
  site_brand_sub: 'Dompet Dhuafa',
  site_brand_sub_en: 'Dompet Dhuafa',
  site_tagline: 'Bersama Indonesia, Kuatkan Harapan untuk Palestina',
  site_tagline_en: 'Together for Humanity, Strengthening Hope for Palestine',
  meta_description:
    'Salurkan donasi resmi Program Palestina Dompet Dhuafa untuk dapur umum Gaza, layanan medis & ambulans darurat, air bersih, dan selimut musim dingin. Cepat, transparan, amanah.',
  meta_description_en:
    "Support Dompet Dhuafa's official Palestine Humanitarian Relief Program for Gaza public kitchens, emergency medical care, clean water, and winter shelter. Fast, transparent, and accountable.",
  logo_url: '/images/logo-dd-palestina.svg',
  favicon_url: '/favicon.svg',
  hero_image_url: '/images/hero-palestina.webp',
  og_image_url: '/images/og-default.png',
  primary_color: '#006B3F',
  primary_dark_color: '#004E2D',
  accent_color: '#C2410C',
  show_solidarity_bar: '1',
  hero_kicker: 'Aksi Kemanusiaan Dompet Dhuafa',
  hero_kicker_en: 'Dompet Dhuafa Humanitarian Response',
  hero_lead:
    'Setiap hari, ribuan keluarga di Gaza dan Palestina bertahan di tengah keterbatasan pangan, air bersih, obat-obatan, dan tempat bernaung. Salurkan kepedulian Anda secara aman dan transparan melalui kanal donasi resmi Dompet Dhuafa.',
  hero_lead_en:
    "Every day, thousands of families in Gaza and Palestine endure severe shortages of food, clean water, medicine, and shelter. Channel your compassion safely and transparently through Dompet Dhuafa's official donation portal.",
  hero_cta_text: 'Donasi Palestina Sekarang',
  hero_cta_text_en: 'Donate for Palestine Now',
  hero_stat1_label: 'Pilar Utama',
  hero_stat1_label_en: 'Core Pillars',
  hero_stat1_value: '{count} Program Aktif',
  hero_stat1_value_en: '{count} Active Programs',
  hero_stat2_label: 'Penyaluran',
  hero_stat2_label_en: 'Aid Delivery',
  hero_stat2_value: 'Pangan, Medis & Air',
  hero_stat2_value_en: 'Food, Medical & Water',
  hero_stat3_label: 'Kanal Donasi',
  hero_stat3_label_en: 'Donation Portal',
  hero_stat3_value: 'Resmi & Transparan',
  hero_stat3_value_en: 'Official & Transparent',
  nav_cta_text: 'Donasi Sekarang',
  nav_cta_text_en: 'Donate Now',
  donation_default_path: '/donasi/palestina',
  footer_description:
    'Portal informasi dan dokumentasi kampanye kemanusiaan Program Palestina Dompet Dhuafa. Seluruh transaksi donasi diproses secara aman melalui portal resmi Dompet Dhuafa.',
  footer_description_en:
    "Official humanitarian campaign information and field documentation portal for Dompet Dhuafa's Palestine Relief Program. All donations are processed securely via Dompet Dhuafa's official portal.",
  footer_copyright: 'Dompet Dhuafa - Presented with ❤️ by the Digital Development Division',
  footer_copyright_en: 'Dompet Dhuafa - Presented with ❤️ by the Digital Development Division',
  footer_tagline: 'Transparan • Amanah • Berkelanjutan',
  footer_tagline_en: 'Transparent • Accountable • Sustainable',

  // Pengaturan SEO Global (Default Optimal untuk Program Palestina - Dompet Dhuafa)
  seo_allow_indexing: '1',
  seo_title_separator: '|',
  seo_google_verification: '',
  seo_bing_verification: '',
  seo_ga4_id: '',
  seo_gtm_id: '',
  seo_twitter_handle: '@dompetdhuafaorg',
  seo_social_instagram: 'https://www.instagram.com/dompetdhuafaorg/',
  seo_social_youtube: 'https://www.youtube.com/@DompetDhuafaTV',
  seo_social_facebook: 'https://www.facebook.com/DompetDhuafaID',
  seo_social_twitter: 'https://x.com/dompetdhuafaorg',
  seo_social_tiktok: 'https://www.tiktok.com/@dompetdhuafaorg',
  seo_org_phone: '+62-21-7416050',
  seo_org_email: 'layanan@dompetdhuafa.org',
  seo_home_title: 'Donasi Palestina & Bantuan Gaza Resmi Dompet Dhuafa',
  seo_home_title_en: 'Palestine Relief & Gaza Emergency Aid Dompet Dhuafa',
  seo_home_description:
    'Salurkan donasi Palestina resmi lewat Dompet Dhuafa untuk dapur umum Gaza, ambulans & obat darurat, air bersih, dan selimut musim dingin. Cepat & amanah.',
  seo_home_description_en:
    'Donate safely to Palestine via Dompet Dhuafa for Gaza public kitchens, emergency medical care, clean water tankers, and winter shelter. Fast & transparent.',
  seo_news_title: 'Berita & Laporan Penyaluran Bantuan Palestina Gaza',
  seo_news_title_en: 'Palestine Relief News & Gaza Aid Field Reports',
  seo_news_description:
    'Ikuti kabar terkini dan laporan penyaluran bantuan pangan, medis darurat, air bersih, dan shelter Dompet Dhuafa untuk warga Palestina secara transparan.',
  seo_news_description_en:
    'Read the latest field dispatches and transparent distribution reports of food, emergency medicine, clean water, and winter shelter for Gaza & Palestine.',
  seo_gallery_title: 'Galeri Foto & Video Bantuan Kemanusiaan Palestina',
  seo_gallery_title_en: 'Palestine Humanitarian Aid Photo & Video Gallery',
  seo_gallery_description:
    'Lihat dokumentasi foto dan video aksi kemanusiaan Dompet Dhuafa di Gaza & Palestina. Klik setiap dokumentasi untuk langsung berdonasi pada program terkait.',
  seo_gallery_description_en:
    'Explore field photos and documentary videos of Dompet Dhuafa humanitarian aid in Gaza and Palestine. Click any story to directly support the relief effort.',
  seo_robots_extra: 'Disallow: /*?err=\nDisallow: /*?msg=',
});

const GENERAL_SETTING_KEYS = [
  'site_name',
  'site_name_en',
  'site_brand_sub',
  'site_brand_sub_en',
  'site_tagline',
  'site_tagline_en',
  'meta_description',
  'meta_description_en',
  'logo_url',
  'favicon_url',
  'hero_image_url',
  'og_image_url',
  'primary_color',
  'primary_dark_color',
  'accent_color',
  'show_solidarity_bar',
  'hero_kicker',
  'hero_kicker_en',
  'hero_lead',
  'hero_lead_en',
  'hero_cta_text',
  'hero_cta_text_en',
  'hero_stat1_label',
  'hero_stat1_label_en',
  'hero_stat1_value',
  'hero_stat1_value_en',
  'hero_stat2_label',
  'hero_stat2_label_en',
  'hero_stat2_value',
  'hero_stat2_value_en',
  'hero_stat3_label',
  'hero_stat3_label_en',
  'hero_stat3_value',
  'hero_stat3_value_en',
  'nav_cta_text',
  'nav_cta_text_en',
  'donation_default_path',
  'footer_description',
  'footer_description_en',
  'footer_copyright',
  'footer_copyright_en',
  'footer_tagline',
  'footer_tagline_en',
];

const SEO_SETTING_KEYS = [
  'seo_allow_indexing',
  'seo_title_separator',
  'seo_google_verification',
  'seo_bing_verification',
  'seo_ga4_id',
  'seo_gtm_id',
  'seo_twitter_handle',
  'seo_social_instagram',
  'seo_social_youtube',
  'seo_social_facebook',
  'seo_social_twitter',
  'seo_social_tiktok',
  'seo_org_phone',
  'seo_org_email',
  'seo_home_title',
  'seo_home_title_en',
  'seo_home_description',
  'seo_home_description_en',
  'seo_news_title',
  'seo_news_title_en',
  'seo_news_description',
  'seo_news_description_en',
  'seo_gallery_title',
  'seo_gallery_title_en',
  'seo_gallery_description',
  'seo_gallery_description_en',
  'seo_robots_extra',
];

const ALLOWED_KEYS = Object.keys(DEFAULT_SETTINGS);
const CACHE_TTL_MS = 30 * 1000;

let cachedSettings = null;
let cacheExpiresAt = 0;
let settingsVersion = String(Date.now());

function normalizeHexColor(value, fallback) {
  const str = String(value || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(str)) {
    return str.toUpperCase();
  }
  return fallback;
}

function darkenHexColor(hex, factor = 0.8) {
  const clean = normalizeHexColor(hex, '#C2410C').slice(1);
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return (
    '#' +
    [r, g, b]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function normalizeDonationPath(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return DEFAULT_SETTINGS.donation_default_path;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed.slice(0, 200);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname.toLowerCase() === 'digital.dompetdhuafa.org') {
      return parsed.pathname || DEFAULT_SETTINGS.donation_default_path;
    }
  } catch {
    // fallback below
  }
  return DEFAULT_SETTINGS.donation_default_path;
}

function sanitizeHttpsUrl(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString().slice(0, 300);
    }
  } catch {
    return '';
  }
  return '';
}

function sanitizeAnalyticsId(value, pattern) {
  const trimmed = String(value || '').trim().toUpperCase();
  return pattern.test(trimmed) ? trimmed : '';
}

function sanitizeTwitterHandle(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  const cleaned = trimmed.replace(/^@+/, '').replace(/[^A-Za-z0-9_]/g, '').slice(0, 30);
  return cleaned ? `@${cleaned}` : '';
}

function sanitizeRobotsExtra(value) {
  const lines = String(value || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^(?:Disallow|Allow|User-agent|Crawl-delay):/i.test(l))
    .slice(0, 30);
  return lines.join('\n');
}

function sanitizeSettingsInput(input = {}) {
  const strReq = (key, maxLen) => {
    const val = String(input[key] ?? '').trim();
    return (val || DEFAULT_SETTINGS[key]).slice(0, maxLen);
  };
  const strOpt = (key, maxLen) => String(input[key] ?? '').trim().slice(0, maxLen);

  return {
    site_name: strReq('site_name', 120),
    site_name_en: strOpt('site_name_en', 120),
    site_brand_sub: strOpt('site_brand_sub', 120),
    site_brand_sub_en: strOpt('site_brand_sub_en', 120),
    site_tagline: strReq('site_tagline', 220),
    site_tagline_en: strOpt('site_tagline_en', 220),
    meta_description: strReq('meta_description', 320),
    meta_description_en: strOpt('meta_description_en', 320),
    logo_url: sanitizeImageUrl(input.logo_url, DEFAULT_SETTINGS.logo_url),
    favicon_url: sanitizeImageUrl(input.favicon_url, DEFAULT_SETTINGS.favicon_url),
    hero_image_url: sanitizeImageUrl(input.hero_image_url, DEFAULT_SETTINGS.hero_image_url),
    og_image_url: sanitizeImageUrl(input.og_image_url, DEFAULT_SETTINGS.og_image_url),
    primary_color: normalizeHexColor(input.primary_color, DEFAULT_SETTINGS.primary_color),
    primary_dark_color: normalizeHexColor(
      input.primary_dark_color,
      DEFAULT_SETTINGS.primary_dark_color
    ),
    accent_color: normalizeHexColor(input.accent_color, DEFAULT_SETTINGS.accent_color),
    show_solidarity_bar:
      input.show_solidarity_bar === '1' ||
      input.show_solidarity_bar === 'on' ||
      input.show_solidarity_bar === true
        ? '1'
        : '0',
    hero_kicker: strReq('hero_kicker', 100),
    hero_kicker_en: strOpt('hero_kicker_en', 100),
    hero_lead: strReq('hero_lead', 500),
    hero_lead_en: strOpt('hero_lead_en', 500),
    hero_cta_text: strReq('hero_cta_text', 80),
    hero_cta_text_en: strOpt('hero_cta_text_en', 80),
    hero_stat1_label: strReq('hero_stat1_label', 60),
    hero_stat1_label_en: strOpt('hero_stat1_label_en', 60),
    hero_stat1_value: strReq('hero_stat1_value', 80),
    hero_stat1_value_en: strOpt('hero_stat1_value_en', 80),
    hero_stat2_label: strReq('hero_stat2_label', 60),
    hero_stat2_label_en: strOpt('hero_stat2_label_en', 60),
    hero_stat2_value: strReq('hero_stat2_value', 80),
    hero_stat2_value_en: strOpt('hero_stat2_value_en', 80),
    hero_stat3_label: strReq('hero_stat3_label', 60),
    hero_stat3_label_en: strOpt('hero_stat3_label_en', 60),
    hero_stat3_value: strReq('hero_stat3_value', 80),
    hero_stat3_value_en: strOpt('hero_stat3_value_en', 80),
    nav_cta_text: strReq('nav_cta_text', 60),
    nav_cta_text_en: strOpt('nav_cta_text_en', 60),
    donation_default_path: normalizeDonationPath(input.donation_default_path),
    footer_description: strReq('footer_description', 450),
    footer_description_en: strOpt('footer_description_en', 450),
    footer_copyright: strReq('footer_copyright', 220),
    footer_copyright_en: strOpt('footer_copyright_en', 220),
    footer_tagline: strOpt('footer_tagline', 140),
    footer_tagline_en: strOpt('footer_tagline_en', 140),
  };
}

function sanitizeSeoSettingsInput(input = {}) {
  const strOpt = (key, maxLen) => String(input[key] ?? '').trim().slice(0, maxLen);
  const allowedSep = ['|', '-', '—', '•'];
  const rawSep = String(input.seo_title_separator || '|').trim();

  return {
    seo_allow_indexing:
      input.seo_allow_indexing === '1' ||
      input.seo_allow_indexing === 'on' ||
      input.seo_allow_indexing === true
        ? '1'
        : '0',
    seo_title_separator: allowedSep.includes(rawSep) ? rawSep : '|',
    seo_google_verification: strOpt('seo_google_verification', 120).replace(/[^A-Za-z0-9._-]/g, ''),
    seo_bing_verification: strOpt('seo_bing_verification', 120).replace(/[^A-Za-z0-9._-]/g, ''),
    seo_ga4_id: sanitizeAnalyticsId(input.seo_ga4_id, /^G-[A-Z0-9]{6,16}$/),
    seo_gtm_id: sanitizeAnalyticsId(input.seo_gtm_id, /^GTM-[A-Z0-9]{4,14}$/),
    seo_twitter_handle: sanitizeTwitterHandle(input.seo_twitter_handle),
    seo_social_instagram: sanitizeHttpsUrl(input.seo_social_instagram),
    seo_social_youtube: sanitizeHttpsUrl(input.seo_social_youtube),
    seo_social_facebook: sanitizeHttpsUrl(input.seo_social_facebook),
    seo_social_twitter: sanitizeHttpsUrl(input.seo_social_twitter),
    seo_social_tiktok: sanitizeHttpsUrl(input.seo_social_tiktok),
    seo_org_phone: strOpt('seo_org_phone', 40),
    seo_org_email: strOpt('seo_org_email', 120),
    seo_home_title: strOpt('seo_home_title', 160),
    seo_home_title_en: strOpt('seo_home_title_en', 160),
    seo_home_description: strOpt('seo_home_description', 320),
    seo_home_description_en: strOpt('seo_home_description_en', 320),
    seo_news_title: strOpt('seo_news_title', 160),
    seo_news_title_en: strOpt('seo_news_title_en', 160),
    seo_news_description: strOpt('seo_news_description', 320),
    seo_news_description_en: strOpt('seo_news_description_en', 320),
    seo_gallery_title: strOpt('seo_gallery_title', 160),
    seo_gallery_title_en: strOpt('seo_gallery_title_en', 160),
    seo_gallery_description: strOpt('seo_gallery_description', 320),
    seo_gallery_description_en: strOpt('seo_gallery_description_en', 320),
    seo_robots_extra: sanitizeRobotsExtra(input.seo_robots_extra),
  };
}

function getFullSiteName(settings) {
  const s = settings || DEFAULT_SETTINGS;
  return s.site_brand_sub ? `${s.site_name} - ${s.site_brand_sub}` : s.site_name;
}

function invalidateSettingsCache() {
  cachedSettings = null;
  cacheExpiresAt = 0;
  settingsVersion = String(Date.now());
}

function getSettingsVersion() {
  return settingsVersion;
}

async function getSettings({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && cachedSettings && now < cacheExpiresAt) {
    return cachedSettings;
  }

  try {
    const rows = await query('SELECT setting_key, setting_value FROM site_settings');
    const merged = { ...DEFAULT_SETTINGS };
    for (const row of rows) {
      if (Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS, row.setting_key)) {
        merged[row.setting_key] = row.setting_value;
      }
    }
    cachedSettings = merged;
    cacheExpiresAt = now + CACHE_TTL_MS;
    return merged;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

async function persistSettingEntries(entries) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const [key, value] of Object.entries(entries)) {
      await conn.execute(
        `INSERT INTO site_settings (setting_key, setting_value)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
        [key, String(value ?? '')]
      );
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
  invalidateSettingsCache();
}

async function updateSettings(rawInput) {
  const sanitized = sanitizeSettingsInput(rawInput);
  await persistSettingEntries(sanitized);
  return getSettings({ forceRefresh: true });
}

async function updateSeoSettings(rawInput) {
  const sanitized = sanitizeSeoSettingsInput(rawInput);
  await persistSettingEntries(sanitized);
  return getSettings({ forceRefresh: true });
}

async function resetSettings() {
  const generalDefaults = {};
  for (const key of GENERAL_SETTING_KEYS) {
    generalDefaults[key] = DEFAULT_SETTINGS[key];
  }
  await persistSettingEntries(generalDefaults);
  return getSettings({ forceRefresh: true });
}

async function resetSeoSettings() {
  const seoDefaults = {};
  for (const key of SEO_SETTING_KEYS) {
    seoDefaults[key] = DEFAULT_SETTINGS[key];
  }
  await persistSettingEntries(seoDefaults);
  return getSettings({ forceRefresh: true });
}

module.exports = {
  DEFAULT_SETTINGS,
  ALLOWED_KEYS,
  GENERAL_SETTING_KEYS,
  SEO_SETTING_KEYS,
  normalizeHexColor,
  darkenHexColor,
  sanitizeSettingsInput,
  sanitizeSeoSettingsInput,
  getFullSiteName,
  getSettings,
  getSettingsVersion,
  invalidateSettingsCache,
  updateSettings,
  updateSeoSettings,
  resetSettings,
  resetSeoSettings,
};
