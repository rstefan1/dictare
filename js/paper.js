// The scrap of paper on which a voice stands: torn from a notebook, held by a charcoal shadow, with a point that turns to the speaker.
import { paperGrain } from './page.js';
import { layout, trace, HANDS } from './hand.js';
import { run, settings } from './store.js';

const COAL = '#121114';
function dice(seed) { let s = (seed * 7919 + 13) % 2147483647; return a => { s = (s * 16807) % 2147483647; return (s / 2147483647 - .5) * 2 * a; }; }
/** The outline of the scrap. tip is where the point ends, base where it grows from the edge. */
function outline(b, tip, base, u, seed) {
  const off = dice(seed), out = [], [x, y, w, h] = b, corner = [[x + off(3) * u, y + off(3) * u], [x + w + off(4) * u, y + off(3) * u], [x + w + off(4) * u, y + h + off(4) * u], [x + off(3) * u, y + h + off(4) * u]], up = tip && tip[1] < y;
  const side = (p, q, tear, point) => {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(2, Math.round(d / (7 * u))); let drift = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n, px = p[0] + (q[0] - p[0]) * t, py = p[1] + (q[1] - p[1]) * t;
      if (point && Math.abs(px - base) < 17 * u) { if (!point.done) { point.done = true; const s = Math.sign(q[0] - p[0]), a = [base - 17 * u * s, py], c = [base + 17 * u * s, py]; for (const [from, to] of [[a, tip], [tip, c]]) for (let k = 0; k < 9; k++) { const v = k / 9, bend = Math.sin(v * Math.PI) * 4 * u * s; out.push([from[0] + (to[0] - from[0]) * v + bend + off(.8) * u, from[1] + (to[1] - from[1]) * v + off(.8) * u]); } out.push(c); } continue; }
      drift = drift * .6 + off(tear) * u; const flat = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]); out.push(flat ? [px, py + drift] : [px + drift, py]);
    }
  };
  side(corner[0], corner[1], .9, up && {}); side(corner[1], corner[2], 2.6); side(corner[2], corner[3], tip && !up ? .9 : 2.4, tip && !up && {}); side(corner[3], corner[0], .8); return out;
}
const path = (g, points, shift = 0, off = null) => { g.beginPath(); points.forEach(([x, y], i) => { const a = x + shift + (off ? off(1.1) : 0), b = y + shift + (off ? off(1.1) : 0); g[i ? 'lineTo' : 'moveTo'](a, b); }); g.closePath(); };
/** box: [x, y, w, h] in CSS pixels; rule: the height of the line under the words that were answered. */
export function scrap(canvas, box, tip, base, u, seed, rule = 0) {
  const pad = 26 * u, [x, y, w, h] = box, x0 = Math.min(x, tip ? tip[0] : x) - pad, y0 = Math.min(y, tip ? tip[1] : y) - pad, x1 = Math.max(x + w, tip ? tip[0] : 0) + pad, y1 = Math.max(y + h, tip ? tip[1] : 0) + pad, k = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.ceil((x1 - x0) * k); canvas.height = Math.ceil((y1 - y0) * k); Object.assign(canvas.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' });
  const g = canvas.getContext('2d'), off = dice(seed + 5), edge = outline(box, tip, base, u, seed); g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); g.lineCap = g.lineJoin = 'round';
  // the shadow is rubbed on with the side of the charcoal
  g.save(); path(g, edge, 8 * u); g.clip(); g.fillStyle = 'rgba(5,5,7,.72)'; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.restore();
  g.strokeStyle = 'rgba(5,5,7,.55)'; for (let i = 0; i < (w + h) / (5 * u); i++) { const t = i * 5 * u, [a, b] = t < w ? [x + t, y + h] : [x + w, y + h - (t - w)]; g.lineWidth = (1.2 + Math.abs(off(1.2))) * u; g.beginPath(); g.moveTo(a - 5 * u, b + 3 * u); g.lineTo(a + (9 + off(5)) * u, b + (13 + off(6)) * u - (t < w ? 0 : 14 * u)); g.stroke(); }
  g.save(); path(g, edge); g.clip(); g.fillStyle = settings.contrast ? '#f4f0e4' : '#cdc5b1'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  const v = g.createRadialGradient(x + w * .42, y + h * .4, h * .2, x + w * .5, y + h * .5, w * .72); v.addColorStop(0, 'rgba(255,250,234,.42)'); v.addColorStop(1, 'rgba(48,42,32,.34)'); g.fillStyle = v; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.fillStyle = g.createPattern(paperGrain(), 'repeat'); g.fillRect(x0, y0, x1 - x0, y1 - y0);
  g.strokeStyle = 'rgba(150,38,36,.34)'; g.lineWidth = 1.2 * u; g.beginPath(); g.moveTo(x + 9 * u, y - 4); g.lineTo(x + 8 * u, y + h + 4); g.stroke();                                     // the margin of the notebook
  g.strokeStyle = 'rgba(20,18,18,.13)'; for (let i = 0; i < 26; i++) { const d = i * 5.2 * u; g.lineWidth = (1 + Math.abs(off(1.4))) * u; g.beginPath(); g.moveTo(x + w - d + off(5), y + h + 4); g.lineTo(x + w + 6, y + h - d * .62 + off(5)); g.stroke(); }    // coal dust in the corner
  if (rule) { g.strokeStyle = 'rgba(24,22,24,.5)'; for (const s of [.9, .6]) { g.lineWidth = s * u; g.beginPath(); for (let i = 0; i <= 14; i++) g[i ? 'lineTo' : 'moveTo'](x + 20 * u + (w - 40 * u) * i / 14, rule + off(.8) * u); g.stroke(); } }
  g.restore();
  g.strokeStyle = COAL; for (const [a, s] of [[.85, 1.5], [.5, 1], [.35, 2.4]]) { g.globalAlpha = a; g.lineWidth = s * u; path(g, edge, 0, off); g.stroke(); } g.globalAlpha = 1;
}
// The men of the Securitate never show their handwriting: their names are typed.
const WRITES = { radu: HANDS.radu, sorin: HANDS.sorin, teacher: HANDS.teacher, principal: { slant: 2, a: 2, r: 2, t: 1 }, mother: { slant: 1, a: 1, r: 1, t: 2 }, father: { slant: 0, a: 0, r: 2, t: 0 }, grandfather: { slant: 2, a: 1, r: 1, t: 1 }, ana: { slant: 0, a: 0, r: 0, t: 0, ring: true }, neighbor: { slant: 1, a: 2, r: 0, t: 1 } };
/** A name in the handwriting of its owner; null for those who have none. */
export function signature(id, text, height) {
  const hand = id === 'matei' ? run?.hand : WRITES[id]; if (!hand) return null; const size = height * .64, k = Math.min(2, devicePixelRatio || 1), glyphs = layout(text, hand, size, { x: size * .35, y: size * 2.35, seed: 3, shake: .7 }), end = glyphs.at(-1), w = end.x + end.width + size * .5, h = size * 3.3;
  const c = document.createElement('canvas'); c.className = 'signed'; c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); c.style.width = w + 'px'; c.style.height = h + 'px'; const g = c.getContext('2d'); g.scale(k, k); g.strokeStyle = COAL; for (const q of glyphs) trace(g, q, 1, .165); return c;
}
