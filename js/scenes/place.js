// A room of the longer story: a picture, a second picture that can fade in over it, and small parts of a third (the raised hands).
import { W, H, ctx, layer, plate, clamp } from '../view.js';
import { Room } from './home.js';
import * as ui from '../ui.js';
import * as audio from '../audio.js';
import { game } from '../game.js';
import { settings } from '../store.js';

export class Place extends Room {
  constructor(img) { super(img); this.zoom = this.goal = 1.02; this.pace = .25; this.over = null; this.mix = this.mixTo = 0; this.speed = .8; this.tiles = []; }
  update(dt) { super.update(dt); const d = this.goal - this.zoom; if (d) this.zoom = Math.abs(d) < .0005 ? this.goal : this.zoom + d * Math.min(1, dt * (settings.calm ? 9 : this.pace)); if (this.over) this.mix = clamp(this.mix + Math.sign(this.mixTo - this.mix) * dt * this.speed); for (const t of this.tiles) t.a = Math.min(1, t.a + dt * 4); }
  /** Where a point of the picture is on the screen now. */
  spot(x, y) { const z = this.seen || this.zoom; return [x * z - (W * z - W) * this.at[0], y * z - (H * z - H) * this.at[1]]; }
  under(z) { this.seen = z; if (this.over && this.mix > 0) { ctx.globalAlpha = this.mix; plate(this.over, z, ...this.at); ctx.globalAlpha = 1; } for (const t of this.tiles) { const [x, y] = this.spot(t.x, t.y); ctx.globalAlpha = t.a; ctx.drawImage(t.c, x, y, t.w * z, t.h * z); } ctx.globalAlpha = 1; this.paint?.(z); }
  /** Let a piece of another drawing of the same room appear: one raised hand. */
  show(img, x, y, w = 130, h = 247) {
    const c = document.createElement('canvas'), k = img.k; c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const g = c.getContext('2d'), X = x - w / 2, Y = y - h * .36; g.drawImage(img, -X * k, -Y * k);
    g.globalCompositeOperation = 'destination-in'; for (const [ex, ey] of [[c.width, 0], [0, c.height]]) { const m = g.createLinearGradient(0, 0, ex, ey); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.14, '#000'); m.addColorStop(.86, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, c.width, c.height); } this.tiles.push({ c, x: X, y: Y, w, h, a: 0 });
  }
}
export async function enter(name, { over = null, candle = null } = {}) { const s = new Place(await layer(name)); if (over) s.over = await layer(over); if (candle) s.candle = candle; game.enter(s); return s; }
/** The player writes this line, key by key. */
export async function dictate(scene, text, hand, options) { const p = scene.page.write(text, hand, options); scene.writing = true; ui.typing(text, scene.page.asked); await p; scene.writing = false; ui.typing(null); }
/** One button, one deed. */
export const press = (scene, label) => new Promise(done => { ui.button('act', label, 'E'); scene.act = () => { scene.act = null; ui.button('act', null); done(); return true; }; });
export async function leave(scene, seconds = 1.6) { scene.fade = 1; audio.hush(seconds); await game.wait(seconds + .1); }
export const away = async scene => { scene.away = true; await game.wait(.7); scene.page = null; scene.away = false; };
