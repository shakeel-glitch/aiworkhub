/**
 * Pure Node.js PNG generator for AI WorkHub Android & Google Play Store assets.
 * Uses only Node built-in `fs`, `path`, and `zlib` (zero native dependencies).
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// CRC32 table for valid PNG chunk encoding
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgbaBuffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  // Add filter byte 0 per scanline
  const stride = width * 4;
  const raw = Buffer.alloc(height * (1 + stride));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + stride)] = 0;
    rgbaBuffer.copy(raw, y * (1 + stride) + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function blendPixel(buf, idx, r, g, b, alpha) {
  if (alpha <= 0) return;
  const a = Math.min(1, Math.max(0, alpha));
  const inv = 1 - a;
  const dstA = buf[idx + 3] / 255;
  const outA = a + dstA * inv;
  if (outA <= 0) return;
  buf[idx] = Math.round((r * a + buf[idx] * dstA * inv) / outA);
  buf[idx + 1] = Math.round((g * a + buf[idx + 1] * dstA * inv) / outA);
  buf[idx + 2] = Math.round((b * a + buf[idx + 2] * dstA * inv) / outA);
  buf[idx + 3] = Math.round(outA * 255);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function roundedRectMask(px, py, cx, cy, halfW, halfH, radius) {
  const qx = Math.abs(px - cx) - (halfW - radius);
  const qy = Math.abs(py - cy) - (halfH - radius);
  const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
  return Math.max(0, Math.min(1, 0.5 - d));
}

/**
 * Draws the AI WorkHub W-monogram (matching public/favicon.svg) inside a target box.
 */
function drawWorkHubLogo(buf, width, height, boxX, boxY, boxSize, options = {}) {
  const { bgColor = [21, 27, 51], transparentBg = false, rounded = false, circleMask = false } = options;
  const scale = boxSize / 32;
  const segments = [
    [7.6, 23.4, 12.4, 9.6],
    [12.4, 9.6, 16.4, 20.0],
    [16.4, 20.0, 20.4, 9.6],
    [20.4, 9.6, 25.2, 23.4],
  ].map(([x1, y1, x2, y2]) => [
    boxX + x1 * scale,
    boxY + y1 * scale,
    boxX + x2 * scale,
    boxY + y2 * scale,
  ]);

  const strokeRadius = 1.3 * scale;
  const c1 = { x: boxX + 7.6 * scale, y: boxY + 23.4 * scale, r: 2.6 * scale };
  const c2 = { x: boxX + 25.2 * scale, y: boxY + 23.4 * scale, r: 2.2 * scale };

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;

      let shapeAlpha = 1;
      if (circleMask) {
        const d = Math.hypot(x + 0.5 - width / 2, y + 0.5 - height / 2) - width * 0.46;
        shapeAlpha = Math.max(0, Math.min(1, 0.5 - d));
      } else if (rounded) {
        shapeAlpha = roundedRectMask(x + 0.5, y + 0.5, width / 2, height / 2, width / 2, height / 2, width * 0.24);
      }

      if (!transparentBg && shapeAlpha > 0) {
        blendPixel(buf, idx, bgColor[0], bgColor[1], bgColor[2], shapeAlpha);
      }

      if (shapeAlpha <= 0 && !transparentBg) continue;

      const px = x + 0.5;
      const py = y + 0.5;

      // White W stroke
      let minD = Infinity;
      for (const [x1, y1, x2, y2] of segments) {
        const d = distToSegment(px, py, x1, y1, x2, y2);
        if (d < minD) minD = d;
      }
      const wAlpha = Math.max(0, Math.min(1, strokeRadius + 0.5 - minD));
      if (wAlpha > 0) {
        blendPixel(buf, idx, 255, 255, 255, wAlpha * (transparentBg ? 1 : shapeAlpha));
      }

      // Electric Blue Node (#2f5bff)
      const d1 = Math.hypot(px - c1.x, py - c1.y);
      const a1 = Math.max(0, Math.min(1, c1.r + 0.5 - d1));
      if (a1 > 0) {
        blendPixel(buf, idx, 47, 91, 255, a1 * (transparentBg ? 1 : shapeAlpha));
      }

      // Violet Accent Node (#8f5cf0)
      const d2 = Math.hypot(px - c2.x, py - c2.y);
      const a2 = Math.max(0, Math.min(1, c2.r + 0.5 - d2));
      if (a2 > 0) {
        blendPixel(buf, idx, 143, 92, 240, a2 * (transparentBg ? 1 : shapeAlpha));
      }
    }
  }
}

function createIcon(size, mode) {
  const buf = Buffer.alloc(size * size * 4, 0);
  if (mode === 'foreground') {
    const logoSize = size * 0.55;
    const offset = (size - logoSize) / 2;
    drawWorkHubLogo(buf, size, size, offset, offset, logoSize, { transparentBg: true });
  } else if (mode === 'round') {
    drawWorkHubLogo(buf, size, size, 0, 0, size, { circleMask: true });
  } else if (mode === 'square') {
    drawWorkHubLogo(buf, size, size, 0, 0, size, { rounded: false });
  } else {
    drawWorkHubLogo(buf, size, size, 0, 0, size, { rounded: true });
  }
  return encodePNG(size, size, buf);
}

function createSplash(width, height) {
  const buf = Buffer.alloc(width * height * 4, 0);
  // Subtle gradient #151b33 -> #0f1428 background
  for (let y = 0; y < height; y++) {
    const t = y / Math.max(1, height - 1);
    const r = Math.round(21 * (1 - t) + 14 * t);
    const g = Math.round(27 * (1 - t) + 19 * t);
    const b = Math.round(51 * (1 - t) + 39 * t);
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = 255;
    }
  }
  const logoSize = Math.round(Math.min(width, height) * 0.28);
  const bx = (width - logoSize) / 2;
  const by = (height - logoSize) / 2;
  drawWorkHubLogo(buf, width, height, bx, by, logoSize, { transparentBg: true });
  return encodePNG(width, height, buf);
}

const resDir = path.join(process.cwd(), 'android', 'app', 'src', 'main', 'res');

// 1. Launcher Icons across all densities
const iconDensities = [
  { folder: 'mipmap-mdpi', launcher: 48, fg: 108 },
  { folder: 'mipmap-hdpi', launcher: 72, fg: 162 },
  { folder: 'mipmap-xhdpi', launcher: 96, fg: 216 },
  { folder: 'mipmap-xxhdpi', launcher: 144, fg: 324 },
  { folder: 'mipmap-xxxhdpi', launcher: 192, fg: 432 },
];

for (const d of iconDensities) {
  const dir = path.join(resDir, d.folder);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'ic_launcher.png'), createIcon(d.launcher, 'legacy'));
  fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), createIcon(d.launcher, 'round'));
  fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), createIcon(d.fg, 'foreground'));
  console.log(`Generated ${d.folder} icons (${d.launcher}px / fg ${d.fg}px)`);
}

// 2. Splash Screens across all orientations & densities
const splashConfigs = [
  { folder: 'drawable', w: 480, h: 320 },
  { folder: 'drawable-port-mdpi', w: 320, h: 480 },
  { folder: 'drawable-port-hdpi', w: 480, h: 800 },
  { folder: 'drawable-port-xhdpi', w: 720, h: 1280 },
  { folder: 'drawable-port-xxhdpi', w: 960, h: 1600 },
  { folder: 'drawable-port-xxxhdpi', w: 1280, h: 1920 },
  { folder: 'drawable-land-mdpi', w: 480, h: 320 },
  { folder: 'drawable-land-hdpi', w: 800, h: 480 },
  { folder: 'drawable-land-xhdpi', w: 1280, h: 720 },
  { folder: 'drawable-land-xxhdpi', w: 1600, h: 960 },
  { folder: 'drawable-land-xxxhdpi', w: 1920, h: 1280 },
];

for (const s of splashConfigs) {
  const dir = path.join(resDir, s.folder);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'splash.png'), createSplash(s.w, s.h));
  console.log(`Generated ${s.folder}/splash.png (${s.w}x${s.h})`);
}

// 3. Google Play Store Listing Assets (512x512 square icon + 1024x500 feature graphic)
const storeDir = path.join(process.cwd(), 'android', 'play-store-assets');
fs.mkdirSync(storeDir, { recursive: true });
fs.writeFileSync(path.join(storeDir, 'playstore-icon-512x512.png'), createIcon(512, 'square'));
fs.writeFileSync(path.join(storeDir, 'playstore-feature-1024x500.png'), createSplash(1024, 500));
console.log('Generated Google Play Store 512x512 icon & 1024x500 feature graphic in android/play-store-assets/');
