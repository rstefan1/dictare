// One street at night: walking, listening, writing on the wall, hiding. The three places share this code.
import { W, H, PX, WORLD, GROUND, ctx, project, figure, Night, glow, rain, fog, shade, spotlight, clamp, lerp, layer, sheet, k } from './view.js';
import { layout, chalk, accepts, typable } from './hand.js';
import * as ui from './ui.js';
import * as audio from './audio.js';
import { run, save, note, settings } from './store.js';
import { game } from './game.js';

const sheets = {};
export async function figures(...names) {
  const count = { walk: 12, run: 10, pal: 12, man: 12, guard: 12, idle: 2, write: 4, hide: 2, manstill: 1, manaway: 1, palstill: 1 };
  await Promise.all(names.map(async n => { if (sheets[n]?.k !== k) sheets[n] = await sheet('fig_' + n, count[n]); }));
  return sheets;
}
/** Chalk on a wall. The wall is at depth y; the text starts at (x, z) metres. */
export class Wall {
  constructor(text, { x, y, z, size = 36, width = Infinity, colour }, count = 0) {
    this.text = text; this.colour = colour; [this.px, this.py] = project(x, y, z); this.size = size; this.glyphs = layout(text, run.hand, size, { x: 60, y: size * 3, width, seed: text.length + x | 0 });
    this.canvas = document.createElement('canvas'); this.s = 1; this.canvas.width = 1100; this.canvas.height = Math.ceil(size * 5 + (this.glyphs.at(-1).row) * size * 3.1);
    this.g = this.canvas.getContext('2d'); this.count = 0; this.part = 0; this.queue = 0; this.quick = count;
    for (; this.count < count; this.count++) chalk(this.g, this.glyphs[this.count], 1, this.colour);
  }
  get next() { return this.text[this.count + this.queue]; }
  get full() { return this.count >= this.text.length; }
  get asked() { return this.count + this.queue; }
  skip() { while (this.next && !typable(this.next)) this.queue++; }
  push() { this.queue++; this.skip(); }
  update(dt) {
    if (!this.queue || this.full) return;
    this.part += dt * (this.queue > 2 ? 12 : 7.5) * (this.glyphs[this.count].char === ' ' ? 9 : 1);
    if (this.part >= 1) { chalk(this.g, this.glyphs[this.count], 1, this.colour); this.count++; this.queue--; this.part = 0; }
  }
  /** Metres from the middle of the street to the letter being written. */
  hand() { const g = this.glyphs[Math.min(this.count, this.glyphs.length - 1)]; return (this.px - 60 + g.x + g.width * .5 - WORLD / 2) / PX; }
  height() { const g = this.glyphs[Math.min(this.count, this.glyphs.length - 1)]; return g.row; }
  draw(cam, alpha = 1) {
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(this.px - 60 - cam, this.py - this.size * 3); ctx.drawImage(this.canvas, 0, 0);
    if (this.part > 0 && !this.full) chalk(ctx, this.glyphs[this.count], this.part);
    ctx.restore();
  }
}
export class Street {
  constructor(place, { start = -12.4, exit = 13, far = .5, night = .76, wet = 1 } = {}) {
    this.place = place; this.x = start; this.dir = 1; this.mode = 'idle'; this.frame = 0; this.exit = exit; this.farRate = far; this.night = new Night(night); this.wet = wet; this.min = start - .4;
    this.cam = clamp((this.x + WORLD / 2 / PX) * PX - W * .38, 0, WORLD - W); this.spots = []; this.people = []; this.locked = true; this.black = 1; this.fade = 0; this.time = 0; this.tension = .3; this.shown = .0; this.wall = null; this.hideAt = null; this.hidden = 0; this.beam = null; this.lights = []; this.near = null; this.hint = 0; this.step = 0; this.after = null; this.noise = 0;
  }
  async load() { const p = this.place; [this.farImg, this.nearImg, this.frontImg] = await Promise.all([layer(p + '_far'), layer(p + '_near'), layer((p === 'morning' ? 'school' : p) + '_front')]); await figures('walk', 'run', 'idle', 'write', 'hide'); }
  sx(x, y = 0) { return project(x, y, 0)[0] - this.cam; }
  walkTo(x, speed = 1.7, mode = 'walk') { return new Promise(done => { this.target = { x, speed, mode, done }; }); }
  say(text, x, z, ms) { const [px, py] = project(x, 2.2, z); return ui.whisper(text, (px - this.cam) / W, py / H, ms); }

  // ---------- writing ----------
  begin(wall) { this.wall = wall; wall.skip(); this.writing = true; this.mode = 'write'; ui.typing(wall.text, wall.asked); }
  stop() { this.writing = false; ui.typing(null); if (this.mode === 'write') this.mode = 'idle'; }
  key(char) {
    if (!this.writing || this.mode !== 'write' || !this.wall.next) return false;
    if (accepts(this.wall.next, char)) this.letter();
    else { audio.play('squeal', { level: .22, rate: .92 + Math.random() * .16 }); this.noise++; this.onNoise?.(); }
    return true;
  }
  letter() {
    const w = this.wall; w.push(); audio.play(audio.pick('chalk', 5), { level: .55, rate: .92 + Math.random() * .16, pan: this.pan(this.x) });
    ui.typing(w.text, w.asked); this.onLetter?.(w.asked / w.text.length);
  }
  pan(x) { return clamp((this.sx(x) / W - .5) * 1.3, -1, 1); }

  update(dt) {
    this.time += dt; const input = game.input; this.black = clamp(this.black + (this.fade - this.black) * Math.min(1, dt * 2.2) + Math.sign(this.fade - this.black) * dt * .15);
    if (Math.abs(this.black - this.fade) < .02) this.black = this.fade;
    let speed = 0, run_ = false;
    if (this.back && this.target && input.hide && this.hideAt !== null && !this.locked) { this.target = null; this.back = false; }       // he changes his mind on the way to the wall
    if (this.target) {
      const d = this.target.x - this.x; speed = Math.sign(d) * this.target.speed; run_ = this.target.mode === 'run';
      if (Math.abs(d) <= this.target.speed * dt) { this.x = this.target.x; const t = this.target; this.target = null; speed = 0; t.done(); }
    } else if (!this.locked) {
      const wants = input.hide && this.hideAt !== null;
      if (wants) {
        const spot = [].concat(this.hideAt).reduce((a, b) => Math.abs(b - this.x) < Math.abs(a - this.x) ? b : a), d = spot - this.x;
        if (Math.abs(d) < .12) { this.mode = 'hide'; this.hidden += dt; } else { speed = Math.sign(d) * Math.min(4.6, Math.abs(d) / dt); run_ = Math.abs(d) > .3; this.hidden = 0; }
      } else {
        this.hidden = 0;
        if (this.writing) { if (!this.resume()) speed = 0; if (input.hold && this.mode === 'write') { this.auto = (this.auto || 0) + dt; if (this.auto > .19 && this.wall.next && this.wall.queue < 2) { this.auto = 0; this.letter(); } } }
        else speed = input.dir * 1.75;
      }
    }
    if (this.writing && this.wall && !this.target && !(input.hide && this.hideAt !== null)) { this.wall.update(dt); if (this.wall.full && !this.wall.told) { this.wall.told = true; this.onFull?.(); } }
    if (speed) {
      const nx = clamp(this.x + speed * dt, this.min, 14.2); this.dir = Math.sign(speed); this.mode = run_ ? 'run' : 'walk'; this.frame += Math.abs(speed) * dt * (run_ ? 3.9 : 7.6); this.x = nx;
      const beat = Math.floor(this.frame / (run_ ? 5 : 6)); if (beat !== this.step) { this.step = beat; this.foot(run_); }
    } else if (this.mode === 'walk' || this.mode === 'run') { this.mode = 'idle'; this.frame = 0; }
    this.moving = !!speed;
    if (this.mode === 'hide' && !input.hide && !this.target) this.mode = 'idle';
    // the camera follows a little late, as someone turning their head would
    const goal = clamp((this.x + WORLD / 2 / PX) * PX - W * (this.focus ?? (this.dir > 0 ? .42 : .58)), 0, WORLD - W), old = this.cam;
    this.cam += (goal - this.cam) * Math.min(1, dt * 2.1); this.camMove = this.cam - old;
    for (const p of this.people) p.update?.(dt, p);
    this.shown = lerp(this.shown, this.tension, Math.min(1, dt * .8));
    this.pickSpot(); this.onTick?.(dt);
  }
  foot(run_) { audio.play('walk', { level: run_ ? .42 : .22, from: [0, .62, 1.22, 1.85][Math.floor(Math.random() * 4)], last: .3, rate: .95 + Math.random() * .12, pan: this.pan(this.x) * .6 }); }
  /** Back to the wall after hiding. */
  resume() { const x = this.wall.hand() - .44; if (Math.abs(x - this.x) > .7) { this.back = true; this.walkTo(x, 4.2, 'run').then(() => { this.back = false; if (this.writing) { this.mode = 'write'; this.dir = 1; } }); return false; } this.x += (x - this.x) * .12; this.mode = 'write'; this.dir = 1; return true; }
  pickSpot() {
    if (this.locked || this.writing || ui.busy()) { if (this.near) { this.near = null; ui.button('act', null); } return; }
    const s = this.spots.find(o => !o.done && Math.abs(o.x - this.x) < (o.reach || .8)) || null;
    if (s !== this.near) { this.near = s; ui.button('act', s && s.label, 'E'); }
  }
  act() { const s = this.near; if (!s) return false; s.done = !s.keep; this.near = null; ui.button('act', null); s.go(s); return true; }
  dim() { const h = this.night; h.begin(); const [mx] = [this.sx(this.x)]; h.hole(mx, GROUND - 130, 420, this.mode === 'hide' ? .16 : .50); for (const l of this.lights) h.hole(l.x - (l.still ? 0 : this.cam), l.y, l.r, l.a * (l.flicker ? .85 + .15 * Math.sin(this.time * 9 + l.x) * Math.sin(this.time * 3.7) : 1), l.q || 1); if (this.wall) h.hole(this.wall.px + 330 - this.cam, this.wall.py - 40, 620, .30, .5); }
  window(x, on = true, r = 300) { const [px, py] = project(x, 2.2, 1.95), l = { x: px, y: py, r, a: on ? .92 : 0, flicker: true }; this.lights.push(l); return l; }

  draw() {
    const cam = this.cam, mid = (WORLD - W) / 2, blit = (img, x) => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(img, -Math.round(x * img.k), 0); ctx.restore(); };
    blit(this.farImg, mid + (cam - mid) * this.farRate); fog(cam * .7 + this.time * (settings.calm ? 5 : 16), this.fogLevel ?? .5);
    this.behind?.(); blit(this.nearImg, cam); this.paint?.();
    if (this.old) this.old.draw(cam, this.oldAlpha ?? 1);
    if (this.wall) this.wall.draw(cam);
    const crowd = this.people.filter(p => !p.gone); for (const p of crowd) if (p.y > 0) this.person(p);
    this.self(); for (const p of crowd) if (p.y <= 0) this.person(p);
    this.dim(); this.beams?.(); this.night.draw();
    if (this.wall) this.wall.draw(cam, .5); if (this.old && !this.oldAlpha) this.old.draw(cam, .3);
    for (const l of this.lights) if (l.flicker && l.a) glow(l.x - cam, l.y, l.r * .7, '255,196,120', .13 * l.a);
    this.over?.(); fog(cam * 1.25 - this.time * (settings.calm ? 6 : 22) + 900, (this.fogLevel ?? .5) * .5);
    blit(this.frontImg, mid + (cam - mid) * 1.35); if (this.wet) rain(this.dt || .016, this.camMove, this.wet);
    // fear closes the edges of the picture
    const v = this.shown * .75 + (this.mode === 'hide' ? .25 : 0) + (settings.calm ? 0 : .05 * this.shown * Math.sin(this.time * 7.2)); if (v > .02) { const g = ctx.createRadialGradient(W / 2, H * .55, H * .42, W / 2, H * .55, H * 1.12); g.addColorStop(0, 'rgba(3,3,5,0)'); g.addColorStop(1, `rgba(3,3,5,${clamp(v)})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    const at = ui.speaker(); if (at) this.eye = at; this.heed = clamp((this.heed || 0) + (at ? 1 : -1) * (this.dt || .016) * 2.4); if (this.heed && this.eye) spotlight(this.sx(this.eye[0].x, this.eye[0].y), GROUND - 300, this.heed); ui.follow();
    this.last?.(); shade(this.black);
  }
  self() {
    const x = this.sx(this.x), flip = this.dir < 0, breathe = Math.floor(this.time * .7) % 2;
    if (this.mode === 'walk') figure(sheets.walk, this.frame, x, GROUND, { flip }); else if (this.mode === 'run') figure(sheets.run, this.frame, x, GROUND, { flip });
    else if (this.mode === 'write') figure(sheets.write, this.wall.queue ? this.time * 9 : 0, x, GROUND); else if (this.mode === 'hide') figure(sheets.hide, breathe, x, GROUND + 4, { flip: this.hideFlip });
    else figure(sheets.idle, breathe, x, GROUND, { flip });
  }
  person(p) { const [x, foot] = project(p.x, p.y, 0), s = 20 / (20 + p.y); figure(sheets[p.sheet], p.frame || 0, x - this.cam, foot, { flip: p.flip, scale: s * (p.scale || 1), alpha: p.alpha ?? 1 }); }
  stroll(p, speed) { p.x += speed * this.dt; p.flip = speed < 0; p.frame = (p.frame || 0) + Math.abs(speed) * this.dt * 6.6; }
  leave() { this.locked = true; this.fade = 1; save(); }
}
