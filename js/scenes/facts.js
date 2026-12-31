// The black page after a chapter: what people say today is written in chalk and struck out, then the facts fall on it one by one.
import { W, H, ctx, layer, plate, shade } from '../view.js';
import { layout, chalk } from '../hand.js';
import * as ui from '../ui.js';
import * as audio from '../audio.js';
import { game } from '../game.js';
import { run, save, settings } from '../store.js';

/** How each fact is shown: a picture far behind it, or marks that can be counted, one for each pupil or sheet. */
const STAGING = {
  dictarea: { image: 'class1', facts: [{}, { red: true }] },
  vot: { image: 'class1_hands', facts: [{}, { marks: 369 }] },
  frig: { image: 'queue', facts: [{ dim: .2 }, { dim: 0 }, { image: 'class3', dim: .4 }] },
  volum: { image: 'living_top', facts: [{}, { image: 'room_alone' }] },
  birou: { image: 'office_man', facts: [{ marks: 6121 }, { one: true, red: true }] },
  creta: { image: 'class', facts: [{ image: 'window' }, { marks: 47000 }, { image: 'office_man' }, { image: 'class' }] },
  ultima: { image: 'class7', facts: [{ marks: 338 }] },
  children: { image: 'archive', facts: [{ image: 'window' }, { image: 'class3' }, { image: 'living_night' }] }
};
class Stage {
  constructor() { this.time = this.seen = this.jolt = 0; this.img = null; this.dim = this.dimTo = .62; this.marks = null; this.faint = 1; this.faintTo = 1; this.ink = 1; this.inkTo = 1; }
  async picture(name) { this.img = name ? await layer(name) : null; this.seen = 0; }
  hit(level = .8) { this.jolt = 1; audio.play('hit', { level }); audio.play('stamp', { level: level * .8 }); }
  /** Room for n marks on the whole page. Small numbers are chalk lines, the largest one is a dust of points. */
  spread(n) {
    const cell = Math.sqrt(W * H * .94 / n), cols = Math.floor(W / cell), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.lineCap = 'round'; g.lineWidth = Math.max(2.4, cell * .19); this.marks = { c, g, n, cell, cols, rows: Math.ceil(n / cols), done: 0 }; this.faint = this.faintTo = 1;
  }
  mark(i, colour = 'rgba(236,229,213,.95)', grow = 1) {
    const { g, cell, cols, rows } = this.marks, r = q => { const v = Math.sin(i * 12.9898 + q * 78.233) * 43758.5453; return v - Math.floor(v) - .5; }, x = (i % cols + .5) * W / cols + r(1) * cell * .22, y = (Math.floor(i / cols) + .5) * H / rows + r(2) * cell * .16, h = cell * .33 * grow;
    if (cell < 10) { g.fillStyle = colour; g.fillRect(x - 1.5, y - 1.5, 3, 3.4); return [x, y]; } g.strokeStyle = colour; g.beginPath(); g.moveTo(x + r(3) * cell * .18, y - h); g.lineTo(x + r(4) * cell * .18, y + h); g.stroke(); return [x, y];
  }
  count(to) { const m = this.marks; while (m.done < to) this.mark(m.done++); }
  update(dt) {
    this.time += dt; this.seen = Math.min(1, this.seen + dt * .7); this.jolt = Math.max(0, this.jolt - dt * 3.2); const near = (a, b, v) => a + Math.max(-v * dt, Math.min(v * dt, b - a));
    this.dim = near(this.dim, this.dimTo, .5); this.faint = near(this.faint, this.faintTo, .8); this.ink = near(this.ink, this.inkTo, 1.4); this.onTick?.(dt);
  }
  draw() {
    ctx.fillStyle = '#08080a'; ctx.fillRect(0, 0, W, H); ctx.save(); const j = settings.calm ? 0 : this.jolt * this.jolt * 20; ctx.translate(Math.sin(this.time * 91) * j, Math.cos(this.time * 77) * j);
    if (this.img) { ctx.globalAlpha = this.dim * this.seen; plate(this.img, 1.06 + (settings.calm ? 0 : Math.min(.12, this.time * .006)), .6, .5); ctx.globalAlpha = 1; }
    if (this.marks) { ctx.globalAlpha = this.faint; ctx.drawImage(this.marks.c, 0, 0); ctx.globalAlpha = 1; }
    const v = ctx.createLinearGradient(0, 0, W, 0); const m = this.marks ? .5 : 1; v.addColorStop(0, `rgba(5,5,7,${.78 * m})`); v.addColorStop(.6, `rgba(5,5,7,${.52 * m})`); v.addColorStop(1, 'rgba(5,5,7,0)'); ctx.fillStyle = v; ctx.fillRect(-30, -30, W + 60, H + 60);
    if (this.behind) { ctx.globalAlpha = this.ink; this.behind(); ctx.globalAlpha = 1; } this.above?.(); ctx.restore(); if (this.jolt > .75 && !settings.calm) shade((this.jolt - .75) * .5, '196,37,42');
  }
}
const HAND = { slant: 1, a: 0, r: 0, t: 0 };
/** What people say today, in chalk, across the whole wall. Then a red line goes through it. */
async function saying(stage, text) {
  const size = settings.big ? 66 : 60, glyphs = layout(text, HAND, size, { x: 150, y: 430, width: 1560, line: 3.3, seed: 6 }), paint = document.createElement('canvas'); paint.width = W; paint.height = H; const g = paint.getContext('2d'), rows = []; let count = 0, part = 0, cut = 0;
  for (const q of glyphs) { const r = rows[q.row] ||= { a: q.x, y: q.y }; r.b = q.x + q.width; }
  stage.behind = () => {
    ctx.drawImage(paint, 0, 0); if (count < glyphs.length && part > 0) chalk(ctx, glyphs[count], part); if (!cut) return;
    ctx.lineCap = 'round'; ctx.strokeStyle = '#c4252a'; rows.forEach((r, i) => { const u = Math.max(0, Math.min(1, cut * rows.length - i)); if (!u) return; for (const [w, o] of [[15, 0], [7, 11]]) { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(r.a - 34, r.y - size * .42 + o); ctx.quadraticCurveTo((r.a + r.b) / 2, r.y - size * .85 + o, r.a - 34 + (r.b - r.a + 68) * u, r.y - size * .5 + o * .6); ctx.stroke(); } });
  };
  await new Promise(done => { stage.onTick = dt => { part += dt * (settings.calm ? 60 : 21); while (part >= 1 && count < glyphs.length) { chalk(g, glyphs[count]); if (glyphs[count].char !== ' ' && count % 3 === 0) audio.play(audio.pick('chalk', 5), { level: .3 }); count++; part -= 1; } if (count >= glyphs.length) done(); }; });
  stage.onTick = null; await game.wait(1.7); audio.play('chalk5', { level: .55, rate: .5 }); stage.jolt = .8; audio.play('hit', { level: .85 }); await new Promise(done => { stage.onTick = dt => { cut = Math.min(1, cut + dt * (settings.calm ? 9 : 2.6)); if (cut === 1) done(); }; });
  stage.onTick = null; await game.wait(1.5); stage.inkTo = 0; await game.wait(.75); stage.behind = null; stage.ink = stage.inkTo = 1;
}
/** The number as it grows, with the same separators as the final one. */
function grown(text, part) {
  const whole = text.match(/\d[\d.,]*\d|\d/)?.[0]; if (!whole) return text; const digits = whole.replace(/\D/g, ''); let s = String(Math.floor(Number(digits) * part)); const marks = []; [...whole].reverse().reduce((n, c) => /\d/.test(c) ? n + 1 : (marks.push([n, c]), n), 0);
  for (const [n, c] of marks.reverse()) if (s.length > n) s = s.slice(0, s.length - n) + c + s.slice(s.length - n); return text.replace(whole, s);
}
async function beat(stage, fact, how, label, ends) {
  if (how.image !== undefined) await stage.picture(how.image); if (how.marks) { stage.img = null; stage.spread(how.marks); } stage.dimTo = how.dim ?? .62; if (how.one) stage.faintTo = .3; else if (!how.marks) stage.marks = null;
  const big = ui.el('p', '', 'number' + (fact.big.length > 7 ? ' words' : '') + (how.red ? ' red' : '')), unit = ui.el('p', fact.unit, 'unit'), text = ui.el('p', '', 'fact' + (fact.big ? '' : ' alone')), box = ui.el('div', '', 'buttons'), parts = fact.text.replace(/([.”]) (?=[A-ZĂÂÎȘȚ])/g, '$1\n').split('\n').map(s => ui.el('span', s)); let over;
  const pressed = new Promise(done => { over = done; }); parts.forEach((p, i) => { if (i) text.append(' '); text.append(p); }); for (const [name, value, main] of ends) { const b = ui.el('button', name, main ? 'main' : ''); b.onclick = () => over(value); box.append(b); } box.style.visibility = 'hidden';
  ui.openPanel(p => { p.append(ui.el('h2', label)); if (fact.big) p.append(big); if (fact.unit) p.append(unit); p.append(text, box); }, 'beat'); unit.style.visibility = 'hidden';
  if (how.marks) {
    const last = settings.calm ? .6 : 2.6 + Math.log10(how.marks) * .55; let t = 0, tick = 0; big.textContent = grown(fact.big, 0); unit.style.visibility = ''; audio.play('riser', { level: .38, rate: 5.4 / last }); audio.loop('pulse', .8, .4, 1.5);
    await new Promise(done => { stage.onTick = dt => { t = Math.min(1, t + dt / last); const u = t ** 2.4; stage.count(Math.floor(how.marks * u)); big.textContent = t < 1 ? grown(fact.big, u) : fact.big; if ((tick -= dt) < 0) { tick = .16 - .1 * t; audio.play(audio.pick('chalk', 5), { level: .10 + .08 * t, rate: .95 }); } if (t === 1) done(); }; }); stage.onTick = null; stage.count(how.marks); stage.faintTo = .7;
  } else if (fact.big) { await game.wait(.55); big.textContent = fact.big; unit.style.visibility = ''; }
  if (fact.big) { big.classList.add('slam'); stage.hit(how.marks ? 1 : .75); audio.loop('pulse', .35, 1.5, 1.05); await game.wait(.75); }
  if (how.one) { const m = stage.marks; if (m) { const c = m.cols * Math.floor(m.rows * .5) + Math.floor(m.cols * .88), [x, y] = stage.mark(c, 'rgba(0,0,0,0)'); stage.above = () => { const a = .75 + .25 * Math.sin(stage.time * 5); ctx.strokeStyle = `rgba(214,40,45,${a})`; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 2, y - 34); ctx.lineTo(x - 2, y + 34); ctx.stroke(); }; } }
  for (const p of parts) { p.classList.add('told'); await game.wait(settings.calm ? .2 : .55 + p.textContent.length * .017); }
  box.style.visibility = ''; box.firstChild.focus({ preventScroll: true }); const answer = await pressed; audio.play('page', { level: .3 }); return answer;
}
/** Every fact alone on the page. The music climbs with them. */
async function tell(stage, name, list, label, ends) {
  let answer; for (const [i, fact] of list.entries()) { audio.music(.34 + .28 * (i + 1) / list.length, 2.5); answer = await beat(stage, fact, STAGING[name].facts[i] || {}, label, i === list.length - 1 ? ends : [[ends[0][0], true, true]]); }
  ui.closePanel(); return answer;
}
export const card = (name, next, pause) => async () => {
  const t = game.text.card, f = game.facts[name], stage = new Stage(); game.enter(stage); audio.ready(['hit', 'stamp', 'chalk5', 'riser', 'theme_low', 'page']); audio.music(.28, 2); await stage.picture(STAGING[name].image);
  ui.openPanel(p => p.append(ui.el('h2', t.myth), ui.el('p', f.myth, 'unseen')), 'beat today'); await game.wait(.7); await saying(stage, f.myth);
  const answer = await tell(stage, name, f.facts, t.fact, [[t.next, true, true], ...(pause ? [[t.stop, false]] : [])]); audio.play('theme_low', { level: .4 }); if (!answer) { run.scene = next; save(); return 'cover'; } return next;
};
/** The real children, at the end. */
export async function children(t) { const stage = new Stage(); game.enter(stage); audio.ready(['hit', 'stamp']); await stage.picture(STAGING.children.image); await tell(stage, 'children', t.people, t.real, [[t.next, true, true]]); return stage; }
