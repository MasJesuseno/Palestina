'use strict';

/**
 * Layanan Auto-Translate (ID <-> EN) untuk Panel Admin.
 * - Mempertahankan tag HTML pada konten berita (<p>, <h2>, <strong>, dll).
 * - Mempertahankan placeholder seperti {count}.
 * - Mendukung API resmi opsional via .env (Google / DeepL / LibreTranslate)
 *   dan fallback gratis bawaan (Google Translate GTX -> MyMemory) tanpa perlu API key.
 */

const MAX_TEXT_LENGTH = 25000;
const CHUNK_LIMIT = 850;
const REQUEST_TIMEOUT_MS = 10000;

function normalizePair(source, target) {
  const s = String(source || 'id').toLowerCase() === 'en' ? 'en' : 'id';
  const t = String(target || 'en').toLowerCase() === 'id' ? 'id' : 'en';
  return { source: s, target: t };
}

function splitIntoChunks(text, maxLen = CHUNK_LIMIT) {
  if (text.length <= maxLen) return [text];
  const chunks = [];
  const paragraphs = text.split(/(\n+)/);
  let current = '';

  for (const part of paragraphs) {
    if ((current + part).length <= maxLen) {
      current += part;
    } else if (part.length <= maxLen) {
      if (current) chunks.push(current);
      current = part;
    } else {
      if (current) {
        chunks.push(current);
        current = '';
      }
      // Pecah berdasarkan batas kalimat jika satu paragraf sangat panjang
      const sentences = part.split(/(?<=[.!?])\s+/);
      for (const sentence of sentences) {
        if ((current + ' ' + sentence).trim().length <= maxLen) {
          current = current ? `${current} ${sentence}` : sentence;
        } else {
          if (current) chunks.push(current);
          if (sentence.length <= maxLen) {
            current = sentence;
          } else {
            for (let i = 0; i < sentence.length; i += maxLen) {
              chunks.push(sentence.slice(i, i + maxLen));
            }
            current = '';
          }
        }
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function translateViaGoogleGtx(text, source, target) {
  const url =
    `https://translate.googleapis.com/translate_a/single?client=gtx` +
    `&sl=${encodeURIComponent(source)}&tl=${encodeURIComponent(target)}&dt=t` +
    `&q=${encodeURIComponent(text)}`;
  const res = await fetchWithTimeout(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!res.ok) {
    throw new Error(`Google GTX HTTP ${res.status}`);
  }
  const data = await res.json();
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    throw new Error('Format respons terjemahan tidak dikenali');
  }
  return data[0].map((seg) => (Array.isArray(seg) ? seg[0] || '' : '')).join('');
}

async function translateViaMyMemory(text, source, target) {
  const url =
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}` +
    `&langpair=${encodeURIComponent(`${source}|${target}`)}`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) {
    throw new Error(`MyMemory HTTP ${res.status}`);
  }
  const data = await res.json();
  const translated = data?.responseData?.translatedText;
  if (!translated || data?.responseStatus === 403 || data?.responseStatus === 429) {
    throw new Error(data?.responseDetails || 'MyMemory gagal menerjemahkan');
  }
  return translated;
}

async function translateViaLibreTranslate(text, source, target) {
  const endpoint = process.env.LIBRETRANSLATE_URL;
  if (!endpoint) throw new Error('LIBRETRANSLATE_URL belum diset');
  const body = {
    q: text,
    source,
    target,
    format: 'text',
  };
  if (process.env.TRANSLATE_API_KEY) {
    body.api_key = process.env.TRANSLATE_API_KEY;
  }
  const res = await fetchWithTimeout(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`LibreTranslate HTTP ${res.status}`);
  const data = await res.json();
  if (!data?.translatedText) throw new Error('Respons LibreTranslate kosong');
  return data.translatedText;
}

async function translatePlainChunk(chunk, source, target) {
  if (!chunk || !chunk.trim()) return chunk;

  // Lindungi placeholder seperti {count}
  const tokens = [];
  const protectedText = chunk.replace(/\{[a-zA-Z0-9_]+\}/g, (match) => {
    const idx = tokens.length;
    tokens.push(match);
    return `[[PLH_${idx}]]`;
  });

  let translated = '';
  const provider = String(process.env.TRANSLATE_PROVIDER || 'auto').toLowerCase();

  if (provider === 'libretranslate' && process.env.LIBRETRANSLATE_URL) {
    translated = await translateViaLibreTranslate(protectedText, source, target);
  } else {
    try {
      translated = await translateViaGoogleGtx(protectedText, source, target);
    } catch {
      translated = await translateViaMyMemory(protectedText, source, target);
    }
  }

  // Kembalikan placeholder persis seperti semula
  return translated.replace(/\[\[\s*PLH_(\d+)\s*\]\]/gi, (_, idxStr) => {
    const idx = Number.parseInt(idxStr, 10);
    return tokens[idx] !== undefined ? tokens[idx] : _;
  });
}

async function translatePlainText(text, source, target) {
  const chunks = splitIntoChunks(text, CHUNK_LIMIT);
  const results = [];
  for (const chunk of chunks) {
    results.push(await translatePlainChunk(chunk, source, target));
  }
  return results.join('');
}

/**
 * Terjemahkan teks HTML sambil mempertahankan struktur tag (<p>, <h2>, <strong>, dll).
 */
async function translateHtmlText(html, source, target) {
  const parts = String(html).split(/(<[^>]+>)/g);
  const out = [];

  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('<') && part.endsWith('>')) {
      out.push(part);
      continue;
    }
    if (!part.trim()) {
      out.push(part);
      continue;
    }
    const leading = part.match(/^\s*/)?.[0] || '';
    const trailing = part.match(/\s*$/)?.[0] || '';
    const core = part.trim();
    const translatedCore = await translatePlainText(core, source, target);
    out.push(`${leading}${translatedCore}${trailing}`);
  }

  return out.join('');
}

async function translateText({ text, source = 'id', target = 'en', isHtml = false }) {
  const raw = String(text ?? '');
  if (!raw.trim()) {
    return '';
  }
  if (raw.length > MAX_TEXT_LENGTH) {
    const err = new Error(`Teks terlalu panjang (maksimal ${MAX_TEXT_LENGTH} karakter).`);
    err.statusCode = 400;
    throw err;
  }

  const pair = normalizePair(source, target);
  if (pair.source === pair.target) {
    return raw;
  }

  if (isHtml) {
    return translateHtmlText(raw, pair.source, pair.target);
  }
  return translatePlainText(raw, pair.source, pair.target);
}

module.exports = {
  MAX_TEXT_LENGTH,
  splitIntoChunks,
  translateText,
};
