// Small things that move in a drawing: a curtain, a head that turns towards the neighbour, the shadow of someone who passes behind a window, a tired bulb.
import { ctx, shade, clamp } from './view.js';
import { settings } from './store.js';

const curtain = (x0, y0, x1, y1, phase = 0) => ({ box: [x0, y0, x1, y1], bend: (v, t) => v * v * (7 * Math.sin(t * .8 + phase + v * 1.6) + 4 * Math.sin(t * 1.9 + phase * 2 + v * 3)) });
/** A head moves by a few pixels, stays so for a while and comes back. every: how often, in seconds. */
const head = (x, y, r, to, every, phase) => ({ box: [x - r * 1.7, y - r * 1.3, x + r * 1.7, y + r * 1.5], bend: (v, t) => { const p = (t + phase) % every, go = clamp(p / .5) - clamp((p - 3.2) / .8); return go <= 0 ? 0 : to * go * go * (3 - 2 * go) * Math.sin(Math.min(1, v * 1.25) * Math.PI) ** .7; } });
const CLASS_WINDOWS = [[[0, 168], [198, 206], [218, 530], [0, 570]], [[274, 225], [408, 250], [420, 490], [290, 512]]];
const passing = (every, first) => ({ panes: CLASS_WINDOWS, every, first, last: 6.5, at: p => [-90 + 560 * p, 590 - 84 * p, 1 - .32 * p] });
const room = [curtain(391, 137, 556, 604), curtain(910, 137, 1042, 520, 2)];
const DRAWINGS = {
  room_alone: { bends: room }, room_evening: { bends: room }, living_night: { bends: [curtain(250, 30, 352, 700), curtain(752, 30, 856, 480, 1.4)] },
  class1: { shadow: passing(31, 9), bends: [head(108, 640, 42, 9, 23, 15), head(1062, 632, 42, -7, 29, 8), head(1815, 630, 46, -9, 26, 3)] },
  class3: { shadow: passing(27, 6) },
  class5: { shadow: passing(24, 5), bends: [head(108, 640, 42, 11, 17, 13), head(1815, 630, 46, -11, 19, 15)] },
  class7: { shadow: passing(19, 7) },
  office: { shadow: { panes: [[[578, 146], [1022, 146], [1022, 556], [578, 556]]], every: 26, first: 7, last: 6, at: p => [420 + 760 * p, 640, 1.25] } },
  meeting: { bends: [[326, 11], [489, -10], [652, 11], [812, -11], [972, 10], [1140, -10], [1315, 11], [1681, -11]].map(([x, to], i) => head(x, 478, 26, to, 9 + i * 1.7, i * 5.3)) },
  question: { bends: [{ box: [700, 8, 1330, 590], bend: (v, t) => 9 * Math.sin(t * .55) * Math.sin(Math.min(1, v * 1.02) * Math.PI) ** .6 }], bulb: 1 },
  archive: { bulb: .6 },
};
DRAWINGS.office_man = DRAWINGS.office;

/** Rows of the picture are pushed aside at the middle and pressed at the edges, so that nothing tears. */
function bend(img, { box: [x0, y0, x1, y1], bend: by }, t) {
  const c = img.k, mid = (x0 + x1) / 2, step = 6;
  for (let y = y0; y < y1; y += step) {
    const d = by((y - y0) / (y1 - y0), t); if (Math.abs(d) < .2) continue; const h = Math.min(step, y1 - y), over = Math.min(1.5, y1 - y - h);
    ctx.drawImage(img, x0 * c, y * c, (mid - x0) * c, (h + over) * c, x0, y, mid + d - x0 + .7, h + over); ctx.drawImage(img, mid * c, y * c, (x1 - mid) * c, (h + over) * c, mid + d, y, x1 - mid - d, h + over);
  }
}
let man = null;
/** Someone in a hat and a coat, out of focus. */
function passer() {
  if (man) return man; man = document.createElement('canvas'); man.width = 260; man.height = 420; const g = man.getContext('2d'), far = 2000; g.shadowColor = 'rgba(14,14,18,.8)'; g.shadowBlur = 16; g.shadowOffsetX = far; g.fillStyle = '#000'; g.translate(-far, 0); g.beginPath();
  g.ellipse(132, 92, 34, 44, 0, 0, 7); g.moveTo(60, 74); g.ellipse(134, 70, 62, 9, .05, 0, 7); g.moveTo(98, 70); g.quadraticCurveTo(100, 26, 134, 28); g.quadraticCurveTo(168, 28, 168, 70);
  g.moveTo(112, 124); g.lineTo(154, 124); g.quadraticCurveTo(222, 150, 226, 230); g.lineTo(232, 440); g.lineTo(34, 440); g.lineTo(40, 230); g.quadraticCurveTo(46, 150, 112, 124); g.fill(); return man;
}
/** Draw what moves over a drawing that is already on the canvas. z and at: how it was enlarged. */
export function stir(img, time, z, at) {
  const d = DRAWINGS[img.name]; if (!d || settings.calm) return; const [W, H] = [1920, 1080]; ctx.save(); ctx.translate(-(W * z - W) * at[0], -(H * z - H) * at[1]); ctx.scale(z, z);
  for (const b of d.bends || []) bend(img, b, time);
  const s = d.shadow, p = s && time > s.first ? ((time - s.first) % s.every) / s.last : 2;
  if (p < 1) { ctx.save(); ctx.beginPath(); for (const pane of s.panes) { pane.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y)); ctx.closePath(); } ctx.clip(); const [x, y, size] = s.at(p), bob = 5 * Math.abs(Math.sin(p * s.last * 5)); ctx.drawImage(passer(), x - 130 * size, y - 400 * size - bob, 260 * size, 420 * size); ctx.restore(); }
  ctx.restore();
  if (d.bulb) { const q = time % 13.7, low = q < .09 || q > .3 && q < .36 || q > 7.1 && q < 7.2; if (low && time > 2) shade(.34 * d.bulb); else shade(.035 * d.bulb * (1 + Math.sin(time * 21))); }
}
