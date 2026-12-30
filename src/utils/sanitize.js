'use strict';

/**
 * Sanitasi ringan konten HTML artikel dari panel admin untuk mencegah XSS.
 * Menghapus tag berbahaya (<script>, <iframe>, <object>, <embed>, <style>, <form>)
 * serta atribut event handler (on*) dan skema javascript:.
 */
function sanitizeArticleHtml(html) {
  let output = String(html || '');
  output = output.replace(/<\s*(script|iframe|object|embed|style|form|input|button|textarea)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
  output = output.replace(/<\s*(script|iframe|object|embed|style|form|input|button|textarea)[^>]*\/?>/gi, '');
  output = output.replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  output = output.replace(/(href|src)\s*=\s*(['"])\s*javascript:[^'"]*\2/gi, '$1=$2#$2');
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
 * Normalisasi URL video agar aman digunakan di iframe embed facade (YouTube / Vimeo).
 */
function normalizeVideoEmbedUrl(rawUrl) {
  const value = String(rawUrl || '').trim();
  if (!value) return '';
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:') return '';
    const host = parsed.hostname.toLowerCase();

    // Konversi youtube.com/watch?v=... atau youtu.be/... ke youtube-nocookie.com/embed/...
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
  normalizeVideoEmbedUrl,
};
