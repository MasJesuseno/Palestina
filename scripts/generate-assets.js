'use strict';

/**
 * Generator aset gambar lokal ringan (WebP VP8L lossless + PNG fallback)
 * tanpa dependensi native eksternal agar aplikasi siap jalan dan bebas CLS.
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const OUT_DIR = path.join(__dirname, '..', 'public', 'images');

// ---------------------------------------------------------------------------
// PNG Encoder (RGB 8-bit dengan zlib deflate)
// ---------------------------------------------------------------------------
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgbBuffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 3;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter None
    rgbBuffer.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// WebP Lossless (VP8L) Encoder (RFC 9649 compliant, 2-symbol per RGB channel)
// ---------------------------------------------------------------------------
class BitWriter {
  constructor(initialCapacity) {
    this.bytes = Buffer.alloc(initialCapacity);
    this.pos = 0;
    this.bitBuf = 0;
    this.bitCount = 0;
  }

  writeBits(val, numBits) {
    this.bitBuf |= (val << this.bitCount);
    this.bitCount += numBits;
    while (this.bitCount >= 8) {
      if (this.pos >= this.bytes.length) {
        const next = Buffer.alloc(this.bytes.length * 2);
        this.bytes.copy(next);
        this.bytes = next;
      }
      this.bytes[this.pos++] = this.bitBuf & 0xff;
      this.bitBuf >>>= 8;
      this.bitCount -= 8;
    }
  }

  finish() {
    if (this.bitCount > 0) {
      if (this.pos >= this.bytes.length) {
        const next = Buffer.alloc(this.bytes.length + 4);
        this.bytes.copy(next);
        this.bytes = next;
      }
      this.bytes[this.pos++] = this.bitBuf & 0xff;
      this.bitBuf = 0;
      this.bitCount = 0;
    }
    return this.bytes.subarray(0, this.pos);
  }
}

function writeSimple1Symbol(bw, sym) {
  bw.writeBits(1, 1); // simple code
  bw.writeBits(0, 1); // 1 symbol
  if (sym <= 1) {
    bw.writeBits(0, 1); // 1-bit symbol
    bw.writeBits(sym, 1);
  } else {
    bw.writeBits(1, 1); // 8-bit symbol
    bw.writeBits(sym & 0xff, 8);
  }
}

function writeSimple2Symbols(bw, sym0, sym1) {
  bw.writeBits(1, 1); // simple code
  bw.writeBits(1, 1); // 2 symbols
  bw.writeBits(1, 1); // first symbol is 8-bit
  bw.writeBits(sym0 & 0xff, 8);
  bw.writeBits(sym1 & 0xff, 8);
}

/**
 * Encode gambar ke WebP Lossless VP8L menggunakan palet 8-kombinasi RGB biner.
 * Setiap piksel memakai tepat 3 bit (gBit, rBit, bBit), menghasilkan file valid ringan.
 */
function encodeWebpVp8l(width, height, palettePair, pixelMask) {
  const [r0, r1] = palettePair.r;
  const [g0, g1] = palettePair.g;
  const [b0, b1] = palettePair.b;

  const estBytes = Math.ceil((width * height * 3) / 8) + 64;
  const bw = new BitWriter(estBytes);

  // VP8L signature + header
  bw.writeBits(0x2f, 8);
  bw.writeBits(width - 1, 14);
  bw.writeBits(height - 1, 14);
  bw.writeBits(0, 1); // alpha_is_used = 0
  bw.writeBits(0, 3); // version = 0

  // Stream flags
  bw.writeBits(0, 1); // no transform
  bw.writeBits(0, 1); // no color cache
  bw.writeBits(0, 1); // no meta prefix codes

  // 5 prefix codes: Green, Red, Blue, Alpha, Distance
  writeSimple2Symbols(bw, g0, g1);
  writeSimple2Symbols(bw, r0, r1);
  writeSimple2Symbols(bw, b0, b1);
  writeSimple1Symbol(bw, 255); // Alpha = 255
  writeSimple1Symbol(bw, 0); // Distance unused

  // Pixel bitstream: Green bit, Red bit, Blue bit
  const total = width * height;
  for (let i = 0; i < total; i++) {
    const m = pixelMask[i]; // bit0=r, bit1=g, bit2=b
    bw.writeBits((m >> 1) & 1, 1);
    bw.writeBits(m & 1, 1);
    bw.writeBits((m >> 2) & 1, 1);
  }

  const vp8lPayload = bw.finish();
  const pad = vp8lPayload.length % 2;
  const riffSize = 4 + 8 + vp8lPayload.length + pad;

  const header = Buffer.alloc(20);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(riffSize, 4);
  header.write('WEBP', 8, 'ascii');
  header.write('VP8L', 12, 'ascii');
  header.writeUInt32LE(vp8lPayload.length, 16);

  return pad
    ? Buffer.concat([header, vp8lPayload, Buffer.from([0])])
    : Buffer.concat([header, vp8lPayload]);
}

/**
 * Buat komposisi visual geometris editorial (tema kemanusiaan & solidaritas Palestina)
 */
function renderComposition(width, height, variant) {
  const palettePair = variant.palette;
  const total = width * height;
  const pixelMask = new Uint8Array(total);
  const rgb = Buffer.alloc(total * 3);

  const cx = Math.floor(width * variant.cx);
  const cy = Math.floor(height * variant.cy);
  const radius = Math.floor(Math.min(width, height) * variant.rScale);

  for (let y = 0; y < height; y++) {
    const ny = y / height;
    for (let x = 0; x < width; x++) {
      const nx = x / width;
      const idx = y * width + x;

      // Pola arsitektural & pita solidaritas yang bersih
      let m = variant.baseMask;

      // Diagonal horizon lembut
      if (ny > 0.62 - nx * 0.14) {
        m = variant.groundMask;
      }

      // Aksen lengkung kubah / cahaya harapan
      const dx = x - cx;
      const dy = y - cy;
      const distSq = dx * dx + dy * dy;
      if (distSq < radius * radius) {
        m = variant.emblemMask;
        if (distSq < (radius * 0.66) * (radius * 0.66)) {
          m = variant.innerMask;
        }
      }

      // Pita aksen di bagian bawah
      if (ny > 0.88) {
        m = nx < 0.25 ? variant.ribbonA : variant.ribbonB;
      }

      // Garis grid tipis aksen
      if (ny > 0.1 && ny < 0.12 && nx > 0.08 && nx < 0.34) {
        m = variant.accentMask;
      }

      pixelMask[idx] = m;

      const r = (m & 1) ? palettePair.r[1] : palettePair.r[0];
      const g = ((m >> 1) & 1) ? palettePair.g[1] : palettePair.g[0];
      const b = ((m >> 2) & 1) ? palettePair.b[1] : palettePair.b[0];

      const p = idx * 3;
      rgb[p] = r;
      rgb[p + 1] = g;
      rgb[p + 2] = b;
    }
  }

  return { pixelMask, rgb };
}

const ASSETS = [
  // Hero & OG
  {
    name: 'hero-palestina',
    width: 1200,
    height: 750,
    palette: { r: [10, 224], g: [58, 178], b: [38, 128] },
    baseMask: 0,
    groundMask: 2,
    emblemMask: 7,
    innerMask: 2,
    accentMask: 3,
    ribbonA: 1,
    ribbonB: 7,
    cx: 0.72,
    cy: 0.44,
    rScale: 0.27,
  },
  {
    name: 'og-default',
    width: 1200,
    height: 630,
    palette: { r: [8, 228], g: [64, 186], b: [42, 136] },
    baseMask: 0,
    groundMask: 2,
    emblemMask: 7,
    innerMask: 0,
    accentMask: 3,
    ribbonA: 1,
    ribbonB: 7,
    cx: 0.74,
    cy: 0.46,
    rScale: 0.28,
  },
  // News Covers
  {
    name: 'news-dapur-umum',
    width: 800,
    height: 500,
    palette: { r: [18, 232], g: [78, 162], b: [46, 98] },
    baseMask: 0,
    groundMask: 2,
    emblemMask: 3,
    innerMask: 7,
    accentMask: 3,
    ribbonA: 1,
    ribbonB: 2,
    cx: 0.68,
    cy: 0.42,
    rScale: 0.26,
  },
  {
    name: 'news-medis-ambulans',
    width: 800,
    height: 500,
    palette: { r: [15, 220], g: [52, 185], b: [68, 210] },
    baseMask: 0,
    groundMask: 4,
    emblemMask: 7,
    innerMask: 1,
    accentMask: 7,
    ribbonA: 1,
    ribbonB: 6,
    cx: 0.7,
    cy: 0.45,
    rScale: 0.25,
  },
  {
    name: 'news-air-bersih',
    width: 800,
    height: 500,
    palette: { r: [12, 190], g: [74, 205], b: [108, 238] },
    baseMask: 0,
    groundMask: 6,
    emblemMask: 7,
    innerMask: 4,
    accentMask: 6,
    ribbonA: 2,
    ribbonB: 7,
    cx: 0.66,
    cy: 0.43,
    rScale: 0.26,
  },
  {
    name: 'news-musim-dingin',
    width: 800,
    height: 500,
    palette: { r: [22, 214], g: [48, 188], b: [76, 226] },
    baseMask: 0,
    groundMask: 4,
    emblemMask: 7,
    innerMask: 6,
    accentMask: 3,
    ribbonA: 1,
    ribbonB: 7,
    cx: 0.72,
    cy: 0.42,
    rScale: 0.24,
  },
  {
    name: 'news-ruang-anak',
    width: 800,
    height: 500,
    palette: { r: [16, 236], g: [92, 196], b: [62, 118] },
    baseMask: 0,
    groundMask: 2,
    emblemMask: 3,
    innerMask: 7,
    accentMask: 7,
    ribbonA: 3,
    ribbonB: 2,
    cx: 0.65,
    cy: 0.44,
    rScale: 0.26,
  },
  {
    name: 'news-sembako',
    width: 800,
    height: 500,
    palette: { r: [18, 218], g: [84, 174], b: [50, 110] },
    baseMask: 0,
    groundMask: 2,
    emblemMask: 7,
    innerMask: 3,
    accentMask: 3,
    ribbonA: 2,
    ribbonB: 7,
    cx: 0.7,
    cy: 0.46,
    rScale: 0.25,
  },
  // Gallery Photos
  {
    name: 'photo-dapur-umum',
    width: 800,
    height: 500,
    palette: { r: [20, 226], g: [74, 160], b: [42, 92] },
    baseMask: 0,
    groundMask: 2,
    emblemMask: 3,
    innerMask: 7,
    accentMask: 7,
    ribbonA: 1,
    ribbonB: 2,
    cx: 0.34,
    cy: 0.46,
    rScale: 0.25,
  },
  {
    name: 'photo-medis-darurat',
    width: 800,
    height: 500,
    palette: { r: [14, 224], g: [58, 190], b: [64, 206] },
    baseMask: 0,
    groundMask: 6,
    emblemMask: 7,
    innerMask: 1,
    accentMask: 7,
    ribbonA: 1,
    ribbonB: 6,
    cx: 0.36,
    cy: 0.44,
    rScale: 0.24,
  },
  {
    name: 'photo-air-bersih',
    width: 800,
    height: 500,
    palette: { r: [10, 186], g: [78, 208], b: [118, 240] },
    baseMask: 0,
    groundMask: 6,
    emblemMask: 7,
    innerMask: 4,
    accentMask: 7,
    ribbonA: 4,
    ribbonB: 6,
    cx: 0.38,
    cy: 0.45,
    rScale: 0.25,
  },
  {
    name: 'photo-musim-dingin',
    width: 800,
    height: 500,
    palette: { r: [24, 212], g: [46, 186], b: [80, 224] },
    baseMask: 0,
    groundMask: 4,
    emblemMask: 7,
    innerMask: 3,
    accentMask: 7,
    ribbonA: 1,
    ribbonB: 4,
    cx: 0.34,
    cy: 0.42,
    rScale: 0.24,
  },
  {
    name: 'photo-ruang-anak',
    width: 800,
    height: 500,
    palette: { r: [14, 238], g: [94, 198], b: [58, 120] },
    baseMask: 0,
    groundMask: 2,
    emblemMask: 3,
    innerMask: 7,
    accentMask: 3,
    ribbonA: 2,
    ribbonB: 3,
    cx: 0.35,
    cy: 0.45,
    rScale: 0.25,
  },
  {
    name: 'photo-paket-sembako',
    width: 800,
    height: 500,
    palette: { r: [16, 222], g: [82, 178], b: [48, 114] },
    baseMask: 0,
    groundMask: 2,
    emblemMask: 7,
    innerMask: 2,
    accentMask: 3,
    ribbonA: 1,
    ribbonB: 7,
    cx: 0.36,
    cy: 0.46,
    rScale: 0.25,
  },
  // Video Thumbnails (16:9)
  {
    name: 'video-dapur-umum',
    width: 800,
    height: 450,
    palette: { r: [12, 224], g: [62, 158], b: [36, 94] },
    baseMask: 0,
    groundMask: 2,
    emblemMask: 3,
    innerMask: 0,
    accentMask: 7,
    ribbonA: 1,
    ribbonB: 2,
    cx: 0.5,
    cy: 0.48,
    rScale: 0.24,
  },
  {
    name: 'video-medis-ambulans',
    width: 800,
    height: 450,
    palette: { r: [14, 218], g: [48, 182], b: [62, 204] },
    baseMask: 0,
    groundMask: 4,
    emblemMask: 6,
    innerMask: 0,
    accentMask: 7,
    ribbonA: 1,
    ribbonB: 6,
    cx: 0.5,
    cy: 0.48,
    rScale: 0.24,
  },
  {
    name: 'video-air-bersih',
    width: 800,
    height: 450,
    palette: { r: [10, 182], g: [68, 202], b: [106, 236] },
    baseMask: 0,
    groundMask: 4,
    emblemMask: 6,
    innerMask: 0,
    accentMask: 7,
    ribbonA: 4,
    ribbonB: 6,
    cx: 0.5,
    cy: 0.48,
    rScale: 0.24,
  },
  {
    name: 'video-musim-dingin',
    width: 800,
    height: 450,
    palette: { r: [18, 210], g: [44, 184], b: [74, 222] },
    baseMask: 0,
    groundMask: 4,
    emblemMask: 7,
    innerMask: 0,
    accentMask: 3,
    ribbonA: 1,
    ribbonB: 4,
    cx: 0.5,
    cy: 0.48,
    rScale: 0.24,
  },
];

function generateAll() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  let count = 0;

  for (const item of ASSETS) {
    const { pixelMask, rgb } = renderComposition(item.width, item.height, item);
    const pngBuf = encodePng(item.width, item.height, rgb);
    const webpBuf = encodeWebpVp8l(item.width, item.height, item.palette, pixelMask);

    fs.writeFileSync(path.join(OUT_DIR, `${item.name}.png`), pngBuf);
    fs.writeFileSync(path.join(OUT_DIR, `${item.name}.webp`), webpBuf);
    count++;
  }

  console.log(`[Assets] Berhasil membuat ${count} pasangan aset WebP + PNG di public/images/`);
}

generateAll();
