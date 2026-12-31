// How a voice looks: a name in chalk, words on a smudge of coal, and a thin line of chalk towards the one who speaks.
import { layout, chalk, HANDS } from './hand.js';
import { run, settings } from './store.js';

const CHALK = '#f3e4bd', sharp = () => Math.min(2, devicePixelRatio || 1);
function dice(seed) { let s = (seed * 7919 + 13) % 2147483647; return a => { s = (s * 16807) % 2147483647; return (s / 2147483647 - .5) * 2 * a; }; }
/** box: [x, y, w, h] of the words; from, to: the ends of the line, in CSS pixels; u: the size of the picture. */
export function smudge(canvas, box, from, to, u) {
  const [x, y, w, h] = box, pad = 70 * u, far = to ? Math.hypot(to[0] - from[0], to[1] - from[1]) : 0, part = far ? Math.min(.72, 150 * u / far) : 0, end = to && [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part];
  const x0 = Math.min(x - pad, end ? end[0] - 9 : x), y0 = Math.min(y - pad, end ? end[1] - 9 : y), x1 = Math.max(x + w + pad, end ? end[0] + 9 : 0), y1 = Math.max(y + h + pad, end ? end[1] + 9 : 0), k = sharp();
  canvas.width = Math.ceil((x1 - x0) * k); canvas.height = Math.ceil((y1 - y0) * k); Object.assign(canvas.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' });
  const g = canvas.getContext('2d'), off = dice(Math.round(w)); g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); g.lineCap = 'round';
  // the coal is rubbed in with a finger: dark behind the words, with no edge anywhere
  g.save(); g.shadowColor = `rgba(5,5,7,${settings.contrast ? 1 : .86})`; g.shadowBlur = 46 * u * k; g.shadowOffsetX = 9000; g.fillStyle = '#000'; g.fillRect(x - 9000 / k + 4 * u, y + 2 * u, w - 8 * u, h - 4 * u); if (settings.contrast) g.fillRect(x - 9000 / k, y, w, h); g.restore();
  if (!end) return;
  const fade = g.createLinearGradient(...from, ...end); fade.addColorStop(0, 'rgba(243,228,189,.85)'); fade.addColorStop(.7, 'rgba(243,228,189,.6)'); fade.addColorStop(1, 'rgba(243,228,189,0)'); g.strokeStyle = fade;
  const bend = Math.min(26 * u, far * .08) * Math.sign(to[0] - from[0] || 1), n = 26, line = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, b = Math.sin(t * Math.PI) * bend; return [from[0] + (end[0] - from[0]) * t - b * .4, from[1] + (end[1] - from[1]) * t + b * .25]; });
  for (const [a, s] of [[.8, 1.5], [.45, 2.6], [.35, 1]]) for (let i = 0; i < n; i++) { g.globalAlpha = a * (.62 + Math.abs(off(.38))); g.lineWidth = s * u; g.beginPath(); g.moveTo(line[i][0] + off(.5) * u, line[i][1] + off(.5) * u); g.lineTo(line[i + 1][0] + off(.5) * u, line[i + 1][1] + off(.5) * u); g.stroke(); }
  g.globalAlpha = 1;
}
// The men of the Securitate never show their handwriting: their names are typed.
const WRITES = { radu: HANDS.radu, sorin: HANDS.sorin, teacher: HANDS.teacher, principal: { slant: 2, a: 2, r: 2, t: 1 }, mother: { slant: 1, a: 1, r: 1, t: 2 }, father: { slant: 0, a: 0, r: 2, t: 0 }, grandfather: { slant: 2, a: 1, r: 1, t: 1 }, ana: { slant: 0, a: 0, r: 0, t: 0, ring: true }, neighbor: { slant: 1, a: 2, r: 0, t: 1 } };
/** A name in chalk, in the handwriting of its owner; null for those who have none. */
export function signature(id, text, height) {
  const hand = id === 'matei' ? run?.hand : WRITES[id]; if (!hand) return null; const size = height * .74, k = sharp(), glyphs = layout(text, hand, size, { x: size * .35, y: size * 2.3, seed: 3, shake: .7 }), end = glyphs.at(-1), w = end.x + end.width + size * .5, h = size * 3.2;
  const c = document.createElement('canvas'); c.className = 'signed'; c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); c.style.width = w + 'px'; c.style.height = h + 'px'; const g = c.getContext('2d'); g.scale(k, k); for (const q of glyphs) chalk(g, q, 1, CHALK); return c;
}
