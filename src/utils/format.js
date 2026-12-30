'use strict';

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function formatDateId(dateInput) {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
}

function formatDateLocalized(dateInput, lang = 'id') {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  if (lang === 'en') {
    return `${MONTHS_EN[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  }
  return `${d.getDate()} ${MONTHS_ID[d.getMonth()]} ${d.getFullYear()}`;
}

function formatDateTimeInput(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatMysqlDatetime(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return formatMysqlDatetime(now);
  }
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function formatDuration(totalSeconds) {
  const sec = Math.max(0, Number.parseInt(totalSeconds, 10) || 0);
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 160);
}

/**
 * Mengembalikan pasangan URL WebP & fallback PNG untuk elemen <picture>.
 * Mendukung aset lokal `/images/foo.webp` -> `{ webp: '/images/foo.webp', fallback: '/images/foo.png' }`.
 */
function resolveImageVariants(imageUrl) {
  const clean = String(imageUrl || '/images/hero-palestina.webp').trim();
  if (/^\/images\/.+\.webp$/i.test(clean)) {
    return {
      webp: clean,
      fallback: clean.replace(/\.webp$/i, '.png'),
    };
  }
  if (/^\/images\/.+\.(jpe?g|png)$/i.test(clean)) {
    return {
      webp: clean.replace(/\.(jpe?g|png)$/i, '.webp'),
      fallback: clean,
    };
  }
  // URL eksternal atau SVG
  const isWebp = /\.webp(\?.*)?$/i.test(clean);
  return {
    webp: isWebp ? clean : null,
    fallback: clean,
  };
}

module.exports = {
  formatDateId,
  formatDateLocalized,
  formatDateTimeInput,
  formatMysqlDatetime,
  formatDuration,
  slugify,
  resolveImageVariants,
};
