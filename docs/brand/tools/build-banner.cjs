// Builds the LinkedIn company banner (1128x191, exported at 2x) from the
// homepage hero's falling-streak background (.hero-rain in next/app/globals.css)
// and the brand typography. Re-run with:
//
//   BRAND_DEPS=<deps dir> node docs/brand/tools/build-banner.cjs
'use strict';
const fs = require('fs');
const path = require('path');
const { load } = require('./deps.cjs');
const { COLORS } = require('./mark-spec.cjs');
const { loadFont, textPath } = require('./text-outline.cjs');
const sharp = load('sharp');

const OUT = path.resolve(__dirname, '..', 'social');
fs.mkdirSync(OUT, { recursive: true });
const { ORANGE: BLUE, INK, PAPER } = COLORS;

const W = 1128, H = 191, SCALE = 2;

// .hero-rain, frame 0 of rain-fall: 12 layers, each a 300 px wide tile of
// height h whose streak head sits at y = py (mod h) and whose dot sits at
// y = pyDot + h / 2 (mod h). Columns repeat every 300 px, 25 px apart.
const LAYERS = [
  { h: 235, py: 220, pyDot: 337.5 }, { h: 252, py: 24, pyDot: 150 },
  { h: 150, py: 16, pyDot: 91 }, { h: 253, py: 224, pyDot: 350.5 },
  { h: 204, py: 19, pyDot: 121 }, { h: 134, py: 120, pyDot: 187 },
  { h: 179, py: 31, pyDot: 120.5 }, { h: 299, py: 235, pyDot: 384.5 },
  { h: 215, py: 121, pyDot: 228.5 }, { h: 281, py: 224, pyDot: 364.5 },
  { h: 158, py: 26, pyDot: 105 }, { h: 210, py: 75, pyDot: 180 },
];
const TAIL = 60;
// The site draws these at 6 % / 10 % alpha behind a busy hero; a banner is
// small and has nothing else on it, so the same pattern is drawn stronger.
const STREAK_ALPHA = 0.28, DOT_ALPHA = 0.45;

const mod = (a, n) => ((a % n) + n) % n;

function rain() {
  const out = [];
  for (let base = 0; base < W + 300; base += 300) {
    LAYERS.forEach((L, k) => {
      const x = base + k * 25 + 1.5;
      if (x > W + 4) return;
      for (let head = mod(L.py, L.h); head < H + TAIL; head += L.h) {
        out.push(`<rect x="${x - 2}" y="${head - TAIL}" width="4" height="${TAIL}" fill="url(#streak)"/>`);
      }
      for (let y = mod(L.pyDot + L.h / 2, L.h); y < H; y += L.h) {
        out.push(`<circle cx="${x}" cy="${y}" r="1.25" fill="${BLUE}" fill-opacity="${DOT_ALPHA}"/>`);
      }
    });
  }
  return out.join('\n');
}

function svg() {
  // Tagline, centred, Space Grotesk 600 / 500 like the social card.
  const f600 = loadFont(600), f500 = loadFont(500);
  const capPx = 22;
  const size600 = capPx / (f600.capHeight / f600.unitsPerEm);
  const size500 = 16 / (f500.capHeight / f500.unitsPerEm);
  const line1 = "Who doesn't follow you back?";
  const line2 = 'Find out from your Instagram export. No login.';
  const cx = W / 2;
  const b1 = 84, b2 = 118;
  const p1 = textPath(f600, size600, 0, b1, line1), p2 = textPath(f500, size500, 0, b2, line2);
  const t1 = textPath(f600, size600, cx - (p1.ink.x1 + p1.ink.x0) / 2, b1, line1);
  const t2 = textPath(f500, size500, cx - (p2.ink.x1 + p2.ink.x0) / 2, b2, line2);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * SCALE}" height="${H * SCALE}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="streak" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${BLUE}" stop-opacity="0"/>
      <stop offset="1" stop-color="${BLUE}" stop-opacity="${STREAK_ALPHA}"/>
    </linearGradient>
    <radialGradient id="calm" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0.6" stop-color="${PAPER}" stop-opacity="1"/>
      <stop offset="1" stop-color="${PAPER}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="${PAPER}"/>
${rain()}
  <ellipse cx="${cx}" cy="${H / 2 + 6}" rx="420" ry="96" fill="url(#calm)"/>
  <path fill="${INK}" d="${t1.d}"/>
  <path fill="${INK}" fill-opacity="0.62" d="${t2.d}"/>
</svg>
`;
}

async function main() {
  const s = svg();
  fs.writeFileSync(path.join(OUT, 'linkedin-banner.svg'), s);
  const file = path.join(OUT, 'linkedin-banner.png');
  await sharp(Buffer.from(s)).png().toFile(file);
  const m = await sharp(file).metadata();
  console.log(JSON.stringify({ file, size: `${m.width}x${m.height}`, ok: m.width === W * SCALE && m.height === H * SCALE }));
}

main().catch((e) => { console.error(e); process.exit(1); });
