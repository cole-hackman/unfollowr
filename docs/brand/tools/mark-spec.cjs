// The single parametric spec for the Unfollowr mark. build-mark.cjs and
// build-wordmark.cjs both read their geometry and colours from here.
'use strict';

const COLORS = {
  ORANGE: '#2563EB',      // brand blue (name kept so the builders stay identical to Track Toolkit's)
  ORANGE_DEEP: '#1D4ED8', // blue deep
  INK: '#111827',
  WHITE: '#FFFFFF',
  PAPER: '#FAFBFC',
  NIGHT: '#0E121A',
};

// All geometry in a 48-unit square viewBox. Bar thickness T, gap G.
const VB = 48;
const T = 10;   // 20.8 % of canvas
const G = 5;    // 10.4 % of canvas
const ROWS = [4, 4 + T + G, 4 + 2 * (T + G)]; // y of each bar: 4, 19, 34 -> bottom edge 44

// Each candidate: rows of pieces [x0, x1]. A piece 10 wide is a dot (an
// account's avatar); a longer piece is the row. `accent` marks the odd piece.
const DOT = (x) => ({ x: [x, x + T] });
const CANDIDATES = {
  // "drop": the middle account slides out of the list, the same move as
  // Track Toolkit's shifted bar, so the two marks read as siblings.
  drop: {
    name: 'drop',
    rows: [
      [DOT(4), { x: [19, 44] }],
      [DOT(4), { x: [26, 44], accent: true }],
      [DOT(4), { x: [19, 44] }],
    ],
  },
  // "minus": the middle row's bar is a lone minus, the unfollow action.
  minus: {
    name: 'minus',
    rows: [
      [DOT(4), { x: [19, 44] }],
      [{ x: [19, 36], accent: true }],
      [DOT(4), { x: [19, 44] }],
    ],
  },
  // "ghost": the middle avatar is gone, its row remains.
  ghost: {
    name: 'ghost',
    rows: [
      [DOT(4), { x: [19, 44] }],
      [{ x: [19, 44], accent: true }],
      [DOT(4), { x: [19, 44] }],
    ],
  },
  // "short": the middle account's row stops early: it does not follow back.
  short: {
    name: 'short',
    rows: [
      [DOT(4), { x: [19, 44] }],
      [DOT(4), { x: [19, 30], accent: true }],
      [DOT(4), { x: [19, 44] }],
    ],
  },
};

const CHOSEN = 'ghost';
const RUNNER_UP = 'drop';
const USE_ACCENT = false;

function pieces(spec) {
  const out = [];
  spec.rows.forEach((row, i) => row.forEach((p) => out.push({ x: p.x[0], y: ROWS[i], w: p.x[1] - p.x[0], h: T, accent: !!p.accent })));
  return out;
}

function bounds(spec) {
  const ps = pieces(spec);
  const x0 = Math.min(...ps.map((p) => p.x)), x1 = Math.max(...ps.map((p) => p.x + p.w));
  const y0 = Math.min(...ps.map((p) => p.y)), y1 = Math.max(...ps.map((p) => p.y + p.h));
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}

// The mark's rects as markup, optionally translated by (dx, dy).
function rects(spec, { fill, accentFill, dx = 0, dy = 0, indent = '  ' } = {}) {
  return pieces(spec)
    .map((p) => `${indent}<rect x="${p.x + dx}" y="${p.y + dy}" width="${p.w}" height="${p.h}" rx="${T / 2}" fill="${p.accent && accentFill ? accentFill : fill}"/>`)
    .join('\n');
}

function svg(spec, { fill, accentFill, size } = {}) {
  const dim = size ? ` width="${size}" height="${size}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VB} ${VB}"${dim} role="img" aria-label="Unfollowr">\n${rects(spec, { fill, accentFill })}\n</svg>\n`;
}

module.exports = { DOT, COLORS, VB, T, G, ROWS, CANDIDATES, CHOSEN, RUNNER_UP, USE_ACCENT, pieces, bounds, rects, svg };
