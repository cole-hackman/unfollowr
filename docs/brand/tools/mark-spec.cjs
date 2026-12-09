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

// Each candidate is a list of rounded pieces {x, y, w, h}; every piece is a
// pill (rx = half its short side), so a square piece is a dot.
const P = (x, y, w, h = T, accent = false) => ({ x, y, w, h, accent });
const DOT = (x, y) => P(x, y, T, T);
const CANDIDATES = {
  // "person": an account (head and shoulders) and a minus, the unfollow.
  // Wide shoulders keep it a person and not a snowman at 16 px; the minus
  // sits at shoulder height, 8 thick so it matches the mark's weight.
  person: {
    name: 'person',
    pieces: [P(9, 7, 14, 14), P(4, 25, 24, 16), P(32, 19, 12, 8, true)],
  },
  // "lists": who you follow (left) against who follows back (right), one gone.
  lists: {
    name: 'lists',
    pieces: [P(4, 4, 18), P(4, 19, 18), P(4, 34, 18), P(26, 4, 18), P(26, 34, 18)],
  },
};

const CHOSEN = 'person';
const RUNNER_UP = 'lists';
const USE_ACCENT = false;

function pieces(spec) {
  return spec.pieces.map((p) => ({ ...p }));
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
    .map((p) => `${indent}<rect x="${p.x + dx}" y="${p.y + dy}" width="${p.w}" height="${p.h}" rx="${Math.min(p.w, p.h) / 2}" fill="${p.accent && accentFill ? accentFill : fill}"/>`)
    .join('\n');
}

function svg(spec, { fill, accentFill, size } = {}) {
  const dim = size ? ` width="${size}" height="${size}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VB} ${VB}"${dim} role="img" aria-label="Unfollowr">\n${rects(spec, { fill, accentFill })}\n</svg>\n`;
}

module.exports = { P, DOT, COLORS, VB, T, G, ROWS, CANDIDATES, CHOSEN, RUNNER_UP, USE_ACCENT, pieces, bounds, rects, svg };
