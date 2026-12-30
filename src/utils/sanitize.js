'use strict';

/**
 * Sanitasi konten HTML artikel dari Rich Text Editor Panel Admin untuk mencegah XSS
 * dan menjaga kepatuhan CSP ketat (menghapus tag berbahaya, event handler, javascript:/data: URL,
 * serta atribut style inline dari hasil copy-paste).
 */
function sanitizeArticleHtml(html) {
  let output = String(html || '');

  // Hapus blok tag berbahaya beserta isinya
  output = output.replace(
    /<\s*(script|iframe|object|embed|style|form|input|button|textarea|svg|math|meta|link|base)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
    ''
  );
  // Hapus self-closing / unclosed tag berbahaya
  output = output.replace(
    /<\s*(script|iframe|object|embed|style|form|input|button|textarea|svg|math|meta|link|base)[^>]*\/?>/gi,
    ''
  );

  // Hapus event handler on* (onclick, onerror, onload, dll.)
  output = output.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  // Hapus inline style agar konsisten dengan tipografi web & patuh CSP style-src 'self'
  output = output.replace(/\s+style\s*=\s*(?:"[^"]*"|'[^']*')/gi, '');

  // Blokir skema javascript: dan data: pada href/src
  output = output.replace(
    /(href|src)\s*=\s*(['"])\s*(?:javascript|vbscript|data):[^'"]*\2/gi,
    '$1=$2#$2'
  );

  // Pastikan setiap <img> dalam artikel memiliki loading="lazy" dan decoding="async"
  output = output.replace(/<img\b([^>]*)>/gi, (match, attrs) => {
    let cleaned = attrs;
    if (!/\bloading\s*=/i.test(cleaned)) {
      cleaned += ' loading="lazy"';
    }
    if (!/\bdecoding\s*=/i.test(cleaned)) {
      cleaned += ' decoding="async"';
    }
    return `<img${cleaned}>`;
  });

  return output.trim();
}

function sanitizeImageUrl(url, fallback = '/images/hero-palestina.webp') {
  const value = String(url || '').trim();
  if (!value) return fallback;
  if (value.startsWith('/') && !value.startsWith('//')) {
    return value;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

/**
 * Validasi magic bytes file gambar untuk upload aman (JPEG, PNG, WebP, GIF).
 */
function detectSafeImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  // GIF: GIF87a / GIF89a
  const gifSig = buffer.subarray(0, 6).toString('ascii');
  if (gifSig === 'GIF87a' || gifSig === 'GIF89a') {
    return { ext: 'gif', mime: 'image/gif' };
  }
  return null;
}

/**
 * Normalisasi URL video agar aman digunakan di iframe embed facade (YouTube / Vimeo).
 */
function normalizeVideoEmbedUrl(rawUrl) {
  const value = String(rawUrl || '').trim();
  if (!value) return '';
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:') return '';
    const host = parsed.hostname.toLowerCase();

    if (host === 'www.youtube.com' || host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname.startsWith('/embed/')) {
        const id = parsed.pathname.split('/embed/')[1]?.split('/')[0];
        return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : '';
      }
      const v = parsed.searchParams.get('v');
      if (v) {
        return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}`;
      }
    }
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : '';
    }
    if (host === 'www.youtube-nocookie.com' && parsed.pathname.startsWith('/embed/')) {
      return parsed.origin + parsed.pathname;
    }
    if (host === 'player.vimeo.com' && parsed.pathname.startsWith('/video/')) {
      return parsed.origin + parsed.pathname;
    }
    return '';
  } catch {
    return '';
  }
}

module.exports = {
  sanitizeArticleHtml,
  sanitizeImageUrl,
  detectSafeImageType,
  normalizeVideoEmbedUrl,
};
