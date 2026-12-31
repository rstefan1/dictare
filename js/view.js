// The picture: a 1920 x 1080 space drawn on a smaller canvas, layers that move apart, darkness with holes of light.
import { settings } from './store.js';
export const W = 1920, H = 1080, PX = 180, WORLD = 4800, GROUND = 882;      // 180 px per metre; the pavement is at y = 882
export const canvas = document.querySelector('#game'), ctx = canvas.getContext('2d', { alpha: false });
export let k = 2 / 3;
const TAU = Math.PI * 2;
export function resize() {
  const low = quality < 1, w = low ? 960 : 1280;
  if (canvas.width !== w) { canvas.width = w; canvas.height = w * 9 / 16; }
  k = w / W;
}
let quality = 1;
/** On a slow computer the picture gets smaller instead of the game getting slower. */
export function slower() { if (quality < 1) return false; quality = .75; const old = k; resize(); return old !== k; }
const files = new Map();
export function image(name) {
  if (!files.has(name)) files.set(name, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { files.delete(name); no(new Error('Missing picture: ' + name)); }; i.src = `assets/img/${name}.webp`; }));
  return files.get(name);
}
let age = 0;
/** A new scene begins: whatever an abandoned one is still waiting for never comes. */
export const turn = () => { age++; };
/** A copy already at the size of the canvas: drawing it costs almost nothing. */
export async function layer(name, height = H) {
  const mine = age, img = await image(name); try { await img.decode(); } catch { /* old browser: drawn when ready */ }
  if (mine !== age) return new Promise(() => {});
  const s = height / img.naturalHeight, c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s * k); c.height = Math.round(height * k);
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); c.k = k; c.name = name; return c;
}
export function release(...names) { names.forEach(n => files.delete(n)); }
export async function sheet(name, frames) { const c = await layer(name, 440); c.frames = frames; c.cell = c.width / frames; return c; }

/** Where a point of the 3D scene falls in the picture. The cameras of tools/render/street.py use the same numbers. */
export function project(x, y, z) { const d = 20 / (20 + y); return [WORLD / 2 + x * d * PX, H - (3 + (z - 3) * d + 1.1) * PX]; }
export function figure(sheet, frame, x, foot, { flip = false, scale = 1, alpha = 1 } = {}) {
  const f = ((Math.floor(frame) % sheet.frames) + sheet.frames) % sheet.frames, w = 400 * scale * .9, h = 440 * scale * .9;      // the figures were drawn at 200 px per metre
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, foot); if (flip) ctx.scale(-1, 1);
  ctx.drawImage(sheet, Math.round(f * sheet.cell), 0, Math.floor(sheet.cell), sheet.height, -w / 2, -h * FOOT, w, h); ctx.restore();
}
const FOOT = .976;      // where the feet stand inside a cell

// ---------- darkness ----------
const dark = document.createElement('canvas'), dk = dark.getContext('2d'); dark.width = 320; dark.height = 180;
export class Night {
  constructor(depth = .84) { this.depth = depth; this.holes = []; this.shapes = []; }
  begin() { this.holes.length = this.shapes.length = 0; }
  hole(x, y, r, a = 1, squash = 1) { this.holes.push([x, y, r, a, squash]); }
  beam(points, a = 1) { this.shapes.push([points, a]); }
  draw() {
    const s = 320 / W, depth = settings.contrast ? this.depth * .62 : this.depth;
    dk.setTransform(1, 0, 0, 1, 0, 0); dk.globalCompositeOperation = 'source-over'; dk.globalAlpha = 1; dk.clearRect(0, 0, 320, 180); dk.fillStyle = `rgba(5,5,7,${depth})`; dk.fillRect(0, 0, 320, 180); dk.globalCompositeOperation = 'destination-out';
    for (const [points, a] of this.shapes) {
      for (let i = 0; i < 3; i++) { dk.globalAlpha = a * .5; const grow = i * 9; dk.fillStyle = '#000'; dk.beginPath(); points.forEach(([x, y], n) => dk[n ? 'lineTo' : 'moveTo'](x * s, y * s + (n === 1 || n === 0 ? -grow : grow) * .5)); dk.fill(); }
    }
    for (const [x, y, r, a, q] of this.holes) {
      if (x + r < 0 || x - r > W) continue;
      dk.setTransform(1, 0, 0, q, x * s, y * s); dk.globalAlpha = a; const g = dk.createRadialGradient(0, 0, 0, 0, 0, r * s); g.addColorStop(0, '#000'); g.addColorStop(.45, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,0)'); dk.fillStyle = g; dk.beginPath(); dk.arc(0, 0, r * s, 0, TAU); dk.fill();
    }
    ctx.imageSmoothingEnabled = true; ctx.drawImage(dark, 0, 0, W, H);
  }
}
export function glow(x, y, r, colour, a = 1) {
  if (x + r < 0 || x - r > W || a <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${colour},${a})`); g.addColorStop(.4, `rgba(${colour},${a * .3})`); g.addColorStop(1, `rgba(${colour},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
/** Darkness everywhere except around the one who speaks. */
export function spotlight(x, y, a) {
  if (a <= 0) return; const g = ctx.createRadialGradient(x, y, 90, x, y, 760); g.addColorStop(0, 'rgba(4,4,6,0)'); g.addColorStop(1, `rgba(4,4,6,${.62 * a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); glow(x, y, 430, '232,226,212', .2 * a);
}
// ---------- weather ----------
const drops = Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: Math.random() * H, z: .4 + Math.random() * .6 }));
export function rain(dt, move = 0, amount = 1) {
  const n = Math.round((settings.calm ? 28 : 90) * amount); ctx.strokeStyle = 'rgba(226,222,210,.20)'; ctx.lineWidth = 1.7; ctx.beginPath();
  for (let i = 0; i < n; i++) { const d = drops[i]; d.y += 1500 * d.z * dt; d.x -= 210 * d.z * dt + move * d.z; if (d.y > H) { d.y = -40; d.x = Math.random() * (W + 200); } if (d.x < -40) d.x += W + 60; if (d.x > W + 60) d.x -= W + 80; ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 6 * d.z, d.y + 46 * d.z); }
  ctx.stroke();
}
let mist = null;
export function fog(shift, a = .16) {
  if (!mist) {
    mist = document.createElement('canvas'); mist.width = 512; mist.height = 128; const g = mist.getContext('2d');
    for (let i = 0; i < 60; i++) { const x = Math.random() * 512, r = 22 + Math.random() * 38, y = r + 2 + Math.random() * (124 - 2 * r); for (const o of [-512, 0, 512]) { const q = g.createRadialGradient(x + o, y, 0, x + o, y, r); q.addColorStop(0, 'rgba(205,203,196,.13)'); q.addColorStop(1, 'rgba(205,203,196,0)'); g.fillStyle = q; g.fillRect(x + o - r, y - r, r * 2, r * 2); } }
  }
  const w = 2600, x = -(((shift % w) + w) % w); ctx.globalAlpha = a; ctx.drawImage(mist, x, 500, w, 560); if (x + w < W) ctx.drawImage(mist, x + w, 500, w, 560); ctx.globalAlpha = 1;
}
export function shade(a, colour = '5,5,7') { if (a > 0) { ctx.fillStyle = `rgba(${colour},${Math.min(1, a)})`; ctx.fillRect(0, 0, W, H); } }
/** Fill the frame with a picture, slightly enlarged around a point. */
export function plate(img, zoom = 1, cx = .5, cy = .5) { const w = W * zoom, h = H * zoom; ctx.drawImage(img, -(w - W) * cx, -(h - H) * cy, w, h); }
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t);
