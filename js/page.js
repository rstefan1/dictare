// A sheet of paper with ruled lines, on which the hand of the player writes.
import { ctx } from './view.js';
import { layout, ink, accepts, typable } from './hand.js';
let grain = null;
export function paperGrain() {
  if (grain) return grain; grain = document.createElement('canvas'); grain.width = grain.height = 256; const g = grain.getContext('2d'), d = g.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v > .5 ? 255 : 30; d.data[i + 3] = Math.abs(v - .5) * 34; }
  g.putImageData(d, 0, 0); return grain;
}
export class Page {
  constructor({ x = 260, y = 150, w = 1400, h = 860, tilt = -.012, size = 27, gap = 86, ruled = true, shake = 1, seed = 1, top = 150, left = 150 } = {}) {
    Object.assign(this, { x, y, w, h, tilt, size, gap, seed, top, left, shake }); this.row = 0; this.now = null; this.done = [];
    const c = this.sheet = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#d9d2c0'; g.fillRect(0, 0, w, h);
    const v = g.createRadialGradient(w * .55, h * .4, h * .2, w * .5, h * .5, w * .75); v.addColorStop(0, 'rgba(255,250,235,.28)'); v.addColorStop(1, 'rgba(60,52,40,.42)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    g.fillStyle = g.createPattern(paperGrain(), 'repeat'); g.fillRect(0, 0, w, h);
    if (ruled) { g.strokeStyle = 'rgba(70,72,80,.34)'; g.lineWidth = 1.6; for (let q = top; q < h - 30; q += gap) { g.beginPath(); g.moveTo(26, q); g.lineTo(w - 26, q + Math.sin(q) * 1.2); g.stroke(); } g.beginPath(); g.moveTo(left - 34, 20); g.lineTo(left - 34, h - 20); g.stroke(); }
    this.g = g;
  }
  /** Start a passage. The part that belongs to the player waits for the keys; the rest writes itself. */
  write(text, hand, { own = true, speed = 13, colour = '#1b1a22', handAt = null } = {}) {
    const glyphs = layout(text, hand, this.size, { x: this.left, y: this.top + this.row * this.gap, width: this.w - this.left - 70, line: this.gap / this.size, seed: this.seed + this.row * 3, shake: this.shake });
    if (handAt) glyphs.forEach((g, i) => { const h = handAt(g.base); if (h) Object.assign(g, layout(g.char, h, this.size, { x: g.x, y: g.y, seed: this.seed + i })[0], { index: g.index, row: g.row }); });
    this.row += glyphs.at(-1).row + 1; this.now = { text, glyphs, own, speed, colour, count: 0, queue: 0, part: 0 }; if (own) this.skip();
    return new Promise(done => { this.now.finish = done; });
  }
  get asked() { return this.now ? this.now.count + this.now.queue : 0; }
  get next() { return this.now && this.now.own ? this.now.text[this.asked] : undefined; }
  skip() { while (this.next && !typable(this.next)) this.now.queue++; }
  key(char) { if (!this.next) return null; if (!accepts(this.next, char)) return false; this.push(); return true; }
  push() { this.now.queue++; this.skip(); }
  update(dt) {
    const n = this.now; if (!n) return null; if (!n.own) n.queue = n.text.length - n.count; if (!n.queue) return null;
    let wrote = null; n.part += dt * (n.own ? (n.queue > 2 ? 18 : 11) : n.speed) * (n.glyphs[n.count].char === ' ' ? 4 : 1);
    while (n.part >= 1 && n.queue) { const g = n.glyphs[n.count]; ink(this.g, g, 1, n.colour); wrote = g; this.done.push(g); n.count++; n.queue--; n.part -= 1; if (!n.queue) n.part = 0; }
    if (n.count >= n.text.length) { const f = n.finish; this.now = null; f(); }
    return wrote;
  }
  /** Cross out some of the letters already on the sheet, with one stroke of the pen. */
  strike(from, to, colour = '#b3161b') {
    const rows = new Map(); for (const g of this.done.slice(from, to)) { const r = rows.get(g.y) || [g.x, g.x]; rows.set(g.y, [Math.min(r[0], g.x), Math.max(r[1], g.x + g.width)]); }
    this.g.strokeStyle = colour; this.g.lineWidth = this.size * .17; this.g.lineCap = 'round'; for (const [y, [a, b]] of rows) { this.g.beginPath(); this.g.moveTo(a - 14, y - this.size * .36); this.g.quadraticCurveTo((a + b) / 2, y - this.size * .62, b + 14, y - this.size * .52); this.g.stroke(); }
  }
  draw(dy = 0) {
    ctx.save(); ctx.translate(this.x + this.w / 2, this.y + this.h / 2 + dy); ctx.rotate(this.tilt); ctx.translate(-this.w / 2, -this.h / 2);
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(10, 14, this.w, this.h); ctx.drawImage(this.sheet, 0, 0);
    const n = this.now; if (n && n.part > 0 && n.queue && n.count < n.glyphs.length) ink(ctx, n.glyphs[n.count], Math.min(1, n.part), n.colour);
    if (n && n.own && !n.queue && n.glyphs[n.count]) { const g = n.glyphs[n.count]; ctx.fillStyle = `rgba(30,28,36,${.25 + .25 * Math.sin(performance.now() / 260)})`; ctx.fillRect(g.x, g.y + 9, Math.max(14, g.width), 3); }
    ctx.restore();
  }
}
/** A small picture of one letter, for the buttons that choose the handwriting. */
export function sample(text, hand, size = 22, w = 96, h = 84) {
  const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const g = c.getContext('2d'); g.scale(2, 2); const glyphs = layout(text, hand, size, { x: 0, y: h * .68, seed: 3 }), end = glyphs.at(-1); g.translate((w - end.x - end.width) / 2, 0); glyphs.forEach(q => ink(g, q, 1, '#e9e3d4')); return c;
}
