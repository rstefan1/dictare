// Handwriting drawn from strokes. The shapes of "a", "r" and "t" and the slant are chosen
// by the player at the start of the game and never really change afterwards.
//
// Units: baseline 0, x-height 50, ascender 100, y grows upwards. A stroke is a list of points
// joined by a smooth curve; "/" starts a new curve from the last point (a corner) and "|" lifts the pen.

const LOWER = {
  a1: [52, '41,43 29,51 12,43 6,22 13,2 27,5 38,24 42,48/42,48 40,18 44,3 55,9'],
  a2: [50, '9,40 20,52 34,48 37,32 37,14 39,2 48,3|37,31 20,29 7,18 11,2 24,2 37,15'],
  a3: [58, '38,46 24,54 8,45 5,22 14,1 28,4 39,24 44,64/44,64 41,20 46,1 60,12'],
  b: [48, '10,98 9,50 10,8/10,14 18,2 34,2 43,20 38,42 24,48 10,34'],
  c: [42, '39,40 27,51 11,42 6,22 13,3 27,1 42,11'],
  d: [54, '40,42 28,50 12,42 6,22 13,2 27,4 39,22/43,100 41,50 40,16 44,2 55,8'],
  e: [44, '7,24 24,27 38,36 31,50 16,48 6,28 11,5 26,0 42,11'],
  f: [38, '40,90 30,100 19,88 17,50 16,0 12,-30|3,48 34,50'],
  g: [52, '40,42 28,50 12,42 6,22 13,3 27,5 39,24/42,49 41,0 36,-32 20,-40 7,-28'],
  h: [52, '10,100 9,50 8,0/9,24 20,46 34,48 39,34 39,8 45,1 54,8'],
  i: [28, '5,30 13,49/13,49 12,16 16,2 28,9'],
  j: [28, '17,49 16,0 11,-32 0,-38 -9,-28'],
  k: [48, '10,100 9,50 8,0|38,48 11,22/16,27 28,8 45,1'],
  l: [30, '6,28 20,72 20,98 11,92 9,40 11,8 18,1 30,9'],
  m: [78, '4,40 9,49 9,24 8,0/9,24 19,46 31,48 35,34 34,0/35,24 45,46 57,48 62,34 62,10 67,1 77,8'],
  n: [54, '4,40 9,49 9,24 8,0/9,24 20,46 33,48 39,34 39,10 44,1 54,8'],
  o: [48, '27,50 11,43 6,22 14,1 30,2 41,20 38,42 25,51 30,45'],
  p: [50, '5,38 11,49 10,10 8,-38/10,28 20,47 35,47 43,28 36,5 22,1 10,12'],
  q: [52, '40,42 28,50 12,42 6,22 13,3 27,5 39,24/42,49 40,0 39,-38 50,-28'],
  r1: [42, '5,38 11,49 11,24 10,0/11,24 20,44 32,50 41,44'],
  r2: [46, '3,18 12,40 16,58 20,50 34,47 34,22 36,4 48,8'],
  r3: [44, '9,50 11,30 10,0|18,37 27,49 38,50 43,43'],
  s: [42, '37,42 26,51 12,45 13,32 30,23 36,10 24,-1 7,6'],
  t1: [38, '18,86 16,40 18,8 26,1 38,9|3,55 33,57'],
  t2: [36, '18,78 17,40 17,0|1,44 36,50'],
  t3: [44, '18,90 14,40 15,6 26,0 34,16 24,40 4,52/4,52 24,53 44,62'],
  u: [54, '4,38 10,49 9,20 14,2 28,3 38,22/41,49 40,18 44,2 54,8'],
  v: [46, '5,44 11,46 20,1/20,1 32,28 38,50 47,45'],
  w: [66, '5,48 14,1/14,1 31,42/31,42 42,1/42,1 54,30 60,49'],
  x: [44, '6,48 22,24 38,1|38,49 6,1'],
  y: [50, '5,48 10,20 20,4 36,20/41,49 38,0 30,-34 14,-38 5,-28'],
  z: [44, '7,47 22,50 38,48/38,48 22,24 6,2/6,2 22,4 42,3']
};
const UPPER = {
  A: [68, '4,0 20,50 35,98/35,98 48,46 60,0|13,34 54,36'], B: [58, '11,98 10,50 9,1|10,96 36,98 44,78 30,54 12,52/30,54 52,44 46,8 24,0 9,3'],
  C: [62, '56,82 38,99 16,84 7,48 17,10 38,0 58,14'], D: [64, '11,98 10,50 9,1|10,97 38,94 57,60 48,16 26,1 9,2'],
  E: [52, '46,96 12,97/12,97 10,50 9,2/9,2 30,1 49,4|11,51 38,53'], F: [50, '48,97 12,97/12,97 10,48 9,0|11,52 38,54'],
  G: [66, '56,82 38,99 16,84 7,48 17,10 38,0 56,16 57,42/57,42 38,42'], H: [64, '11,98 10,50 9,0|54,98 53,50 52,0|10,50 53,53'],
  I: [26, '13,98 12,50 11,0'], J: [40, '30,98 29,30 20,2 4,10'], K: [58, '11,98 10,50 9,0|50,96 12,46/20,54 36,22 56,0'],
  L: [50, '12,98 10,50 9,2/9,2 28,1 48,5'], M: [80, '7,0 13,50 16,97/16,97 28,56 38,24/38,24 52,60 64,97/64,97 68,50 71,0'],
  N: [66, '10,0 11,50 12,97/12,97 32,50 54,2/54,2 55,50 56,98'], O: [68, '34,99 13,82 7,46 17,8 38,0 58,22 60,62 48,92 32,99'],
  P: [54, '11,98 10,50 9,0|10,96 36,98 48,76 38,52 11,48'], Q: [70, '34,99 13,82 7,46 17,8 38,0 58,22 60,62 48,92 32,99|40,20 66,-6'],
  R: [60, '11,98 10,50 9,0|10,96 36,98 46,78 34,54 12,51/26,53 40,22 58,0'], S: [54, '47,86 32,99 14,88 14,66 34,50 46,28 36,4 18,0 5,12'],
  T: [58, '3,95 28,98 56,97|30,97 29,50 28,0'], U: [62, '9,98 8,40 18,4 38,2 51,28 53,98/53,60 53,20 56,2'],
  V: [58, '5,98 18,46 29,1/29,1 42,52 55,98'], W: [84, '5,98 22,1/22,1 42,70/42,70 60,1/60,1 78,98'], X: [58, '6,98 52,0|52,98 5,0'], Y: [56, '6,98 28,50/50,98 28,50 20,0'], Z: [56, '8,96 50,97/50,97 28,48 6,2/6,2 28,1 52,4']
};
const MARKS = {
  0: [50, '27,96 11,80 6,46 14,10 28,0 42,18 45,54 38,86 25,97'], 1: [34, '6,72 22,96/22,96 21,50 20,0'], 2: [50, '8,78 20,96 38,90 40,70 24,34 6,2/6,2 26,3 46,1'], 3: [48, '8,88 24,98 38,84 32,60 20,52/20,52 38,46 42,20 26,0 7,8'], 4: [50, '30,97 18,60 6,32/6,32 28,33 46,34|34,56 33,28 32,-2'],
  5: [48, '42,96 14,94/14,94 11,56/11,56 28,60 42,40 38,12 20,-1 6,8'], 6: [48, '38,96 18,74 7,38 14,6 30,0 42,18 36,42 20,46 9,30'], 7: [46, '6,94 24,97 42,95/42,95 26,50 16,0'], 8: [48, '36,86 22,98 10,82 20,60 38,38 38,10 22,-1 8,14 16,42 32,62 38,82 30,94'], 9: [48, '38,66 24,50 9,64 14,90 30,97 40,80/40,80 38,40 28,0'],
  '(': [26, '20,102 8,70 8,28 20,-6'], ')': [26, '6,102 18,70 18,28 6,-6'], ';': [22, '10,36 13,38|12,5 12,-3 6,-12'], "'": [16, '9,98 7,82'], '"': [26, '8,98 7,82|18,98 17,82'], '–': [52, '5,27 46,28'], '…': [48, '8,1 11,3|22,1 25,3|36,1 39,3'],
  '.': [20, '8,1 11,3 9,4'], ',': [20, '11,5 11,-3 5,-12'], '!': [24, '13,96 12,58 11,26|10,2 12,4 10,4'], '?': [44, '7,78 20,98 38,88 34,62 20,46 19,26|18,2 20,4 18,4'],
  '-': [36, '5,26 30,27'], ':': [20, '9,8 11,10|10,36 12,38'], '“': [30, '10,84 5,98|21,84 16,98'], '’': [16, '9,98 7,82'], '„': [30, '10,6 5,-10|21,6 16,-10'], '”': [30, '6,98 11,84|17,98 22,84'], ' ': [30, '']
};
const ACCENTS = { 'ă': ['a', 'breve'], 'â': ['a', 'hat'], 'î': ['i', 'hat'], 'ș': ['s', 'comma'], 'ț': ['t', 'comma'], 'Ă': ['A', 'breve'], 'Â': ['A', 'hat'], 'Î': ['I', 'hat'], 'Ș': ['S', 'comma'], 'Ț': ['T', 'comma'] };
const RING = Array.from({ length: 15 }, (_, i) => [14 + 8 * Math.cos(i / 14 * 6.6), 72 + 8 * Math.sin(i / 14 * 6.6)]);       // Radu's small circles
const ENTRY = new Set('imnpruvxezl'), EXIT = new Set('acdehiklmnrtu');     // letters that lean on each other
export const FORMS = 3;
/** The other hands in the class. Radu puts a small circle on every i; Sorin writes only in capitals. */
export const HANDS = { radu: { slant: 0, a: 1, r: 0, t: 1, ring: true }, sorin: { slant: 1, a: 0, r: 0, t: 0, caps: true }, edith: { slant: 1, a: 1, r: 0, t: 0 }, teacher: { slant: 2, a: 0, r: 1, t: 0 }, officer: { slant: 2, a: 1, r: 0, t: 1 } };
export const SLANTS = [-0.12, 0.10, 0.34];

const cache = new Map();
function smooth(points) {
  const out = [], n = points.length;
  if (n < 3) return points;
  for (let i = 0; i < n - 1; i++) {
    const a = points[Math.max(i - 1, 0)], b = points[i], c = points[i + 1], d = points[Math.min(i + 2, n - 1)];
    for (let k = 0; k < 7; k++) {
      const t = k / 7, u = t * t, w = u * t;
      out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * w)));
    }
  }
  out.push(points[n - 1]);
  return out;
}
function parse(data) {
  if (cache.has(data)) return cache.get(data);
  const strokes = data ? data.split('|').map(s => s.split('/').flatMap(part => smooth(part.trim().split(/\s+/).map(p => p.split(',').map(Number))))) : [];
  cache.set(data, strokes);
  return strokes;
}
function accent(kind, x, top) {
  if (kind === 'breve') return smooth([[x - 12, top + 13], [x, top + 5], [x + 13, top + 14]]);
  if (kind === 'hat') return [[x - 11, top + 5], [x, top + 17], [x + 12, top + 6]];
  return smooth([[x + 1, -11], [x + 1, -18], [x - 5, -26]]);
}
export function shapeOf(char, hand) {
  if (hand.caps) char = char.toUpperCase();
  const pair = ACCENTS[char], base = pair ? pair[0] : char;
  let entry;
  if ('art'.includes(base)) entry = LOWER[base + (1 + (hand[base] || 0))];
  else entry = LOWER[base] || UPPER[base] || MARKS[base] || MARKS['.'];
  const [width, data] = entry, strokes = parse(data).map(s => s.slice());
  if (base === 'i' && !pair) strokes.push(hand.ring ? RING : [[13, 66], [15, 69]]);
  if (base === 'j') strokes.push([[18, 66], [20, 69]]);
  if (pair) strokes.push(accent(pair[1], width * (pair[1] === 'comma' ? .42 : .46), UPPER[base] ? 102 : (base === 'a' && hand.a === 2 ? 68 : 58)));
  return { width, strokes, base };
}
const wobble = (seed, n) => { const v = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };

/** Place a text; size is the x-height in pixels. Returns glyphs with strokes in pixels. */
export function layout(text, hand, size, { x = 0, y = 0, width = Infinity, line = 3.1, seed = 1, spacing = 4, shake = 1 } = {}) {
  const k = size / 50, slant = typeof hand.slant === 'number' && hand.slant % 1 === 0 ? SLANTS[hand.slant] : hand.slant, glyphs = [];
  let cx = 0, row = 0, last = null;
  const words = text.split(/(\s)/);
  let index = 0;
  for (const word of words) {
    const wide = [...word].reduce((s, c) => s + (shapeOf(c, hand).width + spacing) * k, 0);
    if (word !== ' ' && cx + wide > width && cx > 0) { cx = 0; row++; last = null; }
    for (const char of word) {
      const shape = shapeOf(char, hand), n = seed * 97 + index, s = k * (1 + .045 * shake * wobble(n, 1)), dy = 2.4 * k * shake * wobble(n, 2), turn = .03 * shake * wobble(n, 3);
      const strokes = shape.strokes.map(st => st.map(([px, py]) => [x + cx + (px + py * (slant + turn)) * s, y + row * size * line + dy - py * s]));
      if (last && ENTRY.has(shape.base) && EXIT.has(last.base) && strokes[0]) {
        const a = last.strokes[0][last.strokes[0].length - 1], b = strokes[0][0];
        if (b[0] > a[0] - 2 * k && b[0] - a[0] < 22 * k) strokes[0] = smooth([a, [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + k], b]).concat(strokes[0]);
      }
      const glyph = { char, base: shape.base, index, strokes, x: x + cx, y: y + row * size * line, width: shape.width * k, size, row };
      glyphs.push(glyph);
      last = char === ' ' ? null : glyph; cx += (shape.width + spacing) * k; index++;
    }
  }
  return glyphs;
}
/** Draw one glyph, or only the first part of it while it is being written. */
export function trace(ctx, glyph, part = 1, weight = .1) {
  const total = glyph.strokes.reduce((s, st) => s + st.length, 0); let left = Math.ceil(total * part);
  ctx.lineCap = ctx.lineJoin = 'round';
  let tip = null;
  for (const st of glyph.strokes) {
    const n = Math.min(left, st.length); left -= n;
    if (!n) break;
    if (n < 3) { ctx.lineWidth = glyph.size * weight * 1.15; ctx.beginPath(); ctx.moveTo(...st[0]); ctx.lineTo(...st[Math.min(1, n - 1)]); ctx.stroke(); tip = st[n - 1]; continue; }
    for (let i = 1; i < n; i += 2) {
      const a = st[i - 1], b = st[i], c = st[Math.min(i + 1, n - 1)], down = (c[1] - a[1]) / (Math.hypot(c[0] - a[0], c[1] - a[1]) + .001);
      ctx.lineWidth = glyph.size * weight * (.86 + .26 * down); ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.stroke();
    }
    tip = st[n - 1];
  }
  return tip;
}
let grit = null;
function chalkGrit() {
  if (grit) return grit;
  grit = document.createElement('canvas'); grit.width = grit.height = 128;
  const g = grit.getContext('2d'), d = g.createImageData(128, 128); let s = 7;
  for (let i = 0; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s / 2147483647; d.data[i + 3] = v > .74 ? 235 : v > .55 ? 70 : 0; }
  g.putImageData(d, 0, 0);
  return grit;
}
const scrap = typeof document === 'undefined' ? null : document.createElement('canvas');
/** Chalk on a rough wall: a dusty stroke with holes where the plaster is deep. */
export function chalk(ctx, glyph, part = 1, colour = '#f3efe4') {
  const pad = glyph.size * 1.1, w = Math.ceil(glyph.width + pad * 2 + glyph.size), h = Math.ceil(glyph.size * 5), ox = Math.floor(glyph.x - pad), oy = Math.floor(glyph.y - glyph.size * 3);
  if (scrap.width < w || scrap.height < h) { scrap.width = Math.max(scrap.width, w); scrap.height = Math.max(scrap.height, h); }
  const g = scrap.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, scrap.width, scrap.height); g.translate(-ox, -oy); g.strokeStyle = colour;
  g.globalAlpha = .35; trace(g, glyph, part, .27); g.globalAlpha = 1; const tip = trace(g, glyph, part, .185);
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = g.createPattern(chalkGrit(), 'repeat'); g.fillRect(ox, oy, w, h);
  ctx.drawImage(scrap, 0, 0, w, h, ox, oy, w, h);
  return tip;
}
export function ink(ctx, glyph, part = 1, colour = '#1c1b22') { ctx.strokeStyle = colour; return trace(ctx, glyph, part, .1); }

const FOLD = { 'ă': 'a', 'â': 'ai', 'î': 'ia', 'ș': 's', 'ț': 't' };
/** Romanian marks are added by the game: "a" is accepted for "ă", and both "i" and "a" for "î". */
export function accepts(expected, typed) {
  const e = expected.toLowerCase(), k = typed.toLowerCase().replace('ş', 'ș').replace('ţ', 'ț');
  return k === e || (FOLD[e] || '').includes(k) && k !== '';
}
export const typable = char => /[a-zăâîșț]/i.test(char);
