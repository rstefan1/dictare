// The evening at home: the homework, the choice of handwriting, the talk with Mother. And the next morning.
import { W, H, ctx, layer, plate, glow, shade, clamp, lerp } from '../view.js';
import { Page, sample } from '../page.js';
import * as ui from '../ui.js';
import * as audio from '../audio.js';
import { game } from '../game.js';
import { run, save, note, settings } from '../store.js';
import { FORMS } from '../hand.js';
import { title } from './title.js';

export class Room {
  constructor(img) { this.img = img; this.time = 0; this.black = 1; this.fade = 0; this.light = 1; this.lit = 1; this.page = null; this.sheetIn = 0; this.zoom = 1.04; this.at = [.5, .55]; }
  /** Where a point of the picture is on the screen now. */
  spot(x, y) { const z = this.seen || this.zoom; return [x * z - (W * z - W) * this.at[0], y * z - (H * z - H) * this.at[1]]; }
  /** Who stands where in the picture; behind a sheet of paper nobody can be pointed at. */
  people(places) { ui.cast(places, (x, y) => this.sheetIn > .3 && this.page && !this.away ? null : this.spot(x, y)); }
  /** The light stays on the one who speaks. */
  look() {
    const at = ui.speaker(); if (at) this.eye = at; this.heed = clamp((this.heed || 0) + (at ? 1 : -1) * (this.dt || .016) * 2.4); if (!this.heed || !this.eye) return;
    const [x, y] = this.spot(...this.eye), g = ctx.createRadialGradient(x, y, 90, x, y, 760); g.addColorStop(0, 'rgba(4,4,6,0)'); g.addColorStop(1, `rgba(4,4,6,${.62 * this.heed})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); glow(x, y, 430, '232,226,212', .2 * this.heed);
  }
  key(c) {
    if (!this.page?.next) return false; const ok = this.page.key(c);
    if (ok) { this.sound(); ui.typing(this.page.now.text, this.page.asked); this.idle = 0; } else if (ok === false) audio.play('nib3', { level: .5, rate: .6 }); return ok !== null;
  }
  sound() { audio.play(audio.pick('nib', 4), { level: .9, rate: .9 + Math.random() * .2 }); }
  update(dt) {
    this.time += dt; this.black = clamp(this.black + Math.sign(this.fade - this.black) * dt * .7); if (Math.abs(this.black - this.fade) < dt) this.black = this.fade;
    this.light = lerp(this.light, this.lit, Math.min(1, dt * 5)); this.sheetIn = clamp(this.sheetIn + (this.page && !this.away ? dt : -dt) * 1.8);
    if (this.page) {
      if (game.input.hold && this.page.next) { this.auto = (this.auto || 0) + dt; if (this.auto > .14 && this.page.now.queue < 2) { this.auto = 0; this.page.push(); this.sound(); ui.typing(this.page.now.text, this.page.asked); } }
      const g = this.page.update(dt); if (g) { if (!this.page.now?.own && g.index % 3 === 0) audio.play(audio.pick('nib', 4), { level: .45 }); this.onGlyph?.(g); }
    }
    this.onTick?.(dt);
  }
  draw() {
    const z = this.zoom + (settings.calm ? 0 : .02 * Math.sin(this.time * .11)); this.seen = z; plate(this.img, z, ...this.at); this.under?.(z);
    if (this.candle) { const f = .5 + .5 * Math.sin(this.time * 11) * Math.sin(this.time * 4.3 + 1); shade((1 - this.light) * .93 + .07 * f * this.light); const [x, y] = this.candle; glow(x, y, 520, '255,190,110', (.17 + .05 * f) * this.light); }
    this.behind?.(); this.look();
    if (this.sheetIn > 0 && this.page) { const s = this.sheetIn, e = s * s * (3 - 2 * s); shade(.62 * e); this.page.draw((1 - e) * 1000); if (this.candle) glow(W * .78, H * .1, 900, '255,196,120', .10 * this.light); this.above?.(); }
    this.last?.(); shade(this.black);
  }
}
export async function chooseHand(t, scene) {
  const hand = run.hand;
  const page = scene.page = new Page({ tilt: -.006, y: 70, h: 420, top: 160, w: 1500, x: 210, size: 34 });
  const again = () => { page.g.save(); const p = new Page({ tilt: -.006, y: 70, h: 420, top: 160, w: 1500, x: 210, size: 34 }); p.write(t.sample, hand, { own: false, speed: 60 }); scene.page = p; };
  again();
  await new Promise(done => ui.openPanel(panel => {
    panel.append(ui.el('p', t.hand, 'lead')); const rows = ui.el('div', '', 'forms');
    for (const part of ['slant', 'a', 'r', 't']) {
      const group = ui.el('div', '', 'row'); group.setAttribute('role', 'radiogroup'); const name = part === 'slant' ? t.slant : `${t.letter} ${part}`; group.setAttribute('aria-label', name); group.append(ui.el('span', name));
      for (let i = 0; i < FORMS; i++) {
        const b = ui.el('button', '', 'form'); b.setAttribute('role', 'radio'); b.setAttribute('aria-label', `${name}, ${i + 1}`); b.append(sample(part === 'slant' ? 'lib' : part, { slant: 1, a: 0, r: 0, t: 0, [part]: i }, part === 'slant' ? 17 : 27)); b.setAttribute('aria-checked', hand[part] === i);
        b.onclick = () => { hand[part] = i; group.querySelectorAll('button').forEach((o, n) => o.setAttribute('aria-checked', n === i)); again(); audio.play(audio.pick('nib', 4)); save(); }; group.append(b);
      }
      rows.append(group);
    }
    const ok = ui.el('button', t.done, 'main'); ok.onclick = () => { ui.closePanel(); done(); }; panel.append(rows, ok, ui.el('p', t.warning, 'small'));
  }, 'low'));
  note('hand', { ...hand }); save();
}
export async function home() {
  await title(6); const t = game.text.home, scene = new Room(await layer('room_alone')); const both = await layer('room_evening'); let came = 0; scene.candle = [1104, 594]; game.enter(scene); scene.under = z => { if (!came) return; scene.mix = clamp((scene.mix || 0) + scene.dt * .9); ctx.globalAlpha = scene.mix; plate(both, z, .5, .55); ctx.globalAlpha = 1; };     // Mother comes home later
  audio.ready(['nib1', 'nib2', 'nib3', 'nib4', 'cloth', 'breath2']); audio.loop('room', .25, 3); audio.loop('candles', .16, 3); audio.loop('rain', .12, 4); audio.music(.04, 5);
  await game.wait(1.2); audio.play('theme', { level: .34 }); await ui.tell(t.intro);
  scene.page = new Page({ y: 110, h: 780, top: 170, gap: 96 }); await game.wait(.7); ui.flash(t.task, 'story', 4600);
  for (const l of t.lines) {
    if (l.own) { scene.writing = true; const p = scene.page.write(l.text, run.hand); ui.typing(l.text, scene.page.asked); await game.wait(.4); ui.flash(t.hint, 'story', 9000); await p; scene.writing = false; ui.typing(null); } else await scene.page.write(l.text, run.hand, { own: false, speed: 26 });
    await game.wait(.35);
  }
  scene.away = true; await game.wait(.6); scene.page = null;
  audio.play('door', { level: .35 }); await game.wait(.6); came = 1; await game.wait(1.3); scene.zoom = 1.12; await ui.talk(t.talk.slice(0, 1)); audio.music(.2); await ui.talk(t.talk.slice(1));
  const id = await ui.choose([{ id: 'why', text: t.choices.why }, { id: 'fine', text: t.choices.fine }], t.thought); note('mother', id); await ui.talk(t.answers[id]);
  scene.act = () => { scene.act = null; ui.button('act', null); blown(); }; let blown; const out = new Promise(r => { blown = r; }); ui.button('act', t.blow, 'E'); await out;
  audio.play('breath2', { level: .5, last: .5 }); await game.wait(.35); scene.lit = 0; audio.loop('candles', 0, .1); audio.loop('room', .1, 1); await game.wait(1.5);
  await ui.tell(t.after); audio.play('door', { level: .22, rate: .85 }); audio.loop('room', 0, 1); scene.fade = 1; await game.wait(1.6); return 'fence';
}
export async function dawn() {
  const t = game.text.dawn, scene = new Room(await layer('room_dawn')); game.enter(scene);
  audio.music(.12, 4); audio.loop('room', .3, 2); audio.loop('clock', .30, 2); await game.wait(1.6); await ui.say('', t.intro); scene.zoom = 1.1; await ui.talk(t.talk);
  audio.play('cloth', { level: .7 }); await game.wait(.5); audio.play('cloth', { level: .6, rate: .9 }); await ui.say('', t.act);
  const id = await ui.choose([{ id: 'tell', text: t.choices.tell }, { id: 'quiet', text: t.choices.quiet }]); if (id === 'tell') { audio.loop('clock', 0, .1); audio.play('hit', { level: .22 }); }
  note('dawn', id); await ui.talk(t.answers[id]); scene.fade = 1; audio.loop('clock', 0, 1); audio.loop('room', 0, 1); await game.wait(1.6); return 'morning';
}
