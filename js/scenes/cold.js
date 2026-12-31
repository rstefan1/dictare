// January 1985: the queue, half a loaf for five, the article about a warm classroom, the letter and what came of it.
import { W, H, ctx, layer, glow, rain, clamp, ease } from '../view.js';
import { Page } from '../page.js';
import { HANDS } from '../hand.js';
import { enter, dictate, press, leave, away } from './place.js';
import { title } from './title.js';
import { watched } from './night.js';
import * as ui from '../ui.js';
import * as audio from '../audio.js';
import { game } from '../game.js';
import { run, save, note, settings } from '../store.js';

const flakes = Array.from({ length: 120 }, () => ({ x: Math.random() * W, y: Math.random() * H, z: .3 + Math.random() * .7, s: Math.random() * 6 }));
function snow(dt, time) { ctx.fillStyle = 'rgba(236,232,222,.62)'; ctx.beginPath(); const n = settings.calm ? 40 : 120; for (let i = 0; i < n; i++) { const f = flakes[i]; f.y += 95 * f.z * dt; f.x += (Math.sin(time * .7 + f.s) * 26 - 30) * dt * f.z; if (f.y > H) { f.y = -8; f.x = Math.random() * (W + 80); } if (f.x < -10) f.x += W + 20; const r = 1.2 + 2.6 * f.z; ctx.moveTo(f.x + r, f.y); ctx.arc(f.x, f.y, r, 0, 7); } ctx.fill(); }

export async function queue() {
  await title(3); const t = game.text.queue, scene = await enter('coada'), near = await layer('queue'); audio.ready(['walk', 'watch', 'cough3', 'murmur', 'door_far', 'page']); audio.loop('night', .35, 3); audio.loop('murmur', .16, 3); audio.music(.1, 4); scene.last = () => snow(scene.dt, scene.time); scene.at = [.48, .42];
  await game.wait(1.6); await ui.tell(t.intro); ui.flash(t.how, 'story', 5200); await game.wait(3.4);
  let ahead = 9, talk = 0, lost = 0, man = false; const tell = () => ui.status(`${t.ahead} ${ahead}`); tell();
  // his own two steps are close and clear; the shuffle of the others stays behind them, and the whispers make room
  const mine = async () => { audio.loop('murmur', man ? 0 : .04, .15); audio.loop('night', .1, .15); audio.play('walk', { level: 1.7, from: .42, last: .2 }); await game.wait(.44); audio.play('walk', { level: 1.5, from: 1.58, last: .2, rate: .94 }); await game.wait(.5); audio.loop('murmur', man ? 0 : .16, .9); audio.loop('night', man ? .12 : .35, .9); };
  while (ahead > 0) {
    const said = t.talk[talk]; if (said && !man) { talk++; ui.whisper(said, .34 + .3 * (talk % 2), .42 + .1 * (talk % 3), 2600); audio.play('murmur', { level: .25, from: talk * 3, last: 1.1, rate: talk % 2 ? 1.14 : .88 }); }
    await game.wait(1.9 + Math.random() * 1.2);
    // the row moves; the place is lost if the step comes too late
    audio.play('walk', { level: .24, last: 1.2, rate: .82 }); let done = false; const step = press(scene, t.step).then(() => { done = true; }); let left = 3.2; await game.until(() => done || (left -= scene.dt) < 0);
    if (done) { ahead--; mine(); scene.goal = near === scene.img ? Math.min(1.5, scene.goal + .09) : scene.goal + .13; scene.pace = 1.1; } else { scene.act = null; ui.button('act', null); if (lost < 3) { lost++; ui.flash(t.lost, 'alarm', 2600); audio.play('cough3', { level: .4 }); await game.wait(1.2); } else ahead--; }
    void step; tell();
    if (ahead === 5 && scene.img !== near) { scene.fade = 1; await game.wait(1.5); scene.img = near; scene.goal = scene.zoom = 1.02; scene.at = [.40, .62]; scene.fade = 0; await game.wait(1); }
    if (ahead === 3 && !man) { man = true; audio.loop('murmur', 0, .15); audio.loop('night', .12, .3); ui.quiet(); audio.music(.45, 1); watched('queue'); await game.wait(1.2); ui.flash(t.man, 'alarm', 3600); await game.wait(4.2); audio.music(.15, 3); }
  }
  ui.status(null); ui.whisper(t.seller, .62, .5, 3200); audio.play('door_far', { level: .3 }); await game.wait(3.4); await ui.say('', t.got); note('queue', { lost }); await leave(scene); return 'bread';
}
const PLATES = [[246, 306], [611, 206], [960, 177], [1309, 206], [1674, 306]], LOAF = [684, 1141], CUTS = [742, 1095], MID = 628;      // the loaf, from its end to the middle of the shop's cut
const plump = x => Math.sqrt(Math.max(.05, 1 - Math.abs((x - 998) / 314) ** 2.7));                   // how high the loaf is there
export async function bread() {
  const t = game.text.bread, scene = await enter('bread_board'), loaf = await layer('loaf'); audio.ready(['slice', 'cloth']); audio.loop('room', .2, 2); audio.loop('clock', .2, 2); scene.goal = scene.zoom = 1; const cuts = [], parts = []; let x = 935, cutting = true;
  scene.sx = v => v; scene.x = x;
  const oval = (x, s) => ctx.ellipse(x, 0, 52 * s, 118 * s, .1, 0, 7);
  /** One piece, seen a little from the right: the crust between two cuts and the crumb of the right cut. */
  const piece = (from, to, dx, dy, r, k = 1, plate = 0) => {
    const c = loaf.k, mid = (from + to) / 2, a = plump(from), b = plump(to), first = from === LOAF[0], last = to === LOAF[1]; ctx.save(); ctx.translate(mid + dx, MID + dy);
    if (plate) { ctx.save(); const s = Math.min(1, .5 + (to - from) / 180); ctx.scale(s, .82 * s); const g = ctx.createRadialGradient(14, 40, 10, 14, 40, 125); g.addColorStop(0, `rgba(6,6,8,${.75 * plate})`); g.addColorStop(1, 'rgba(6,6,8,0)'); ctx.fillStyle = g; ctx.fillRect(-140, -120, 300, 300); ctx.restore(); }
    ctx.rotate(r); ctx.scale(k, k); ctx.translate(-mid, 0); ctx.save();
    if (!first || !last) { ctx.beginPath(); if (!first) oval(from, a); if (last) ctx.rect(from, -170, 600, 340); else ctx.rect(first ? from - 40 : from, -170, to - from + (first ? 40 : 0), 340); ctx.clip(); }
    ctx.drawImage(loaf, 640 * c, (MID - 170) * c, 600 * c, 340 * c, 640, -170, 600, 340); ctx.restore();
    if (!last) { ctx.save(); ctx.beginPath(); oval(to, b); ctx.clip(); ctx.drawImage(loaf, 1084 * c, 507 * c, 115 * c, 240 * c, to - 57 * b, -120 * b, 115 * b, 240 * b); ctx.restore(); ctx.beginPath(); oval(to, b); ctx.strokeStyle = 'rgba(12,11,13,.85)'; ctx.lineWidth = 4; ctx.stroke(); }
    ctx.restore();
  };
  scene.onTick = dt => { if (cutting) scene.x = x = clamp(x + game.input.dir * 260 * dt, ...CUTS); for (const p of parts) p.t = Math.min(1, p.t + (p.go ? dt * .8 : 0)); };
  scene.paint = () => {
    if (!parts.length) { const all = [LOAF[0], ...cuts.slice().sort((a, b) => a - b), LOAF[1]]; for (let i = all.length - 2; i >= 0; i--) piece(all[i], all[i + 1], (i - cuts.length / 2) * 12, 0, 0); }
    for (const p of [...parts].reverse()) { const e = ease(p.t), cx = (p.a + p.b) / 2, [px, py] = PLATES[p.to]; const shift = p.to2 === undefined ? 0 : ease(p.u); const [qx, qy] = PLATES[p.to2 ?? p.to]; piece(p.a, p.b, p.off * (1 - e) + (px + (qx + 44 - px) * shift - cx) * e, (py + (qy + 16 - py) * shift - 628) * e, p.turn * e, 1 - .3 * e, e); if (p.to2 !== undefined) p.u = Math.min(1, p.u + scene.dt * .7); }
    if (cutting) { ctx.fillStyle = 'rgba(8,8,10,.55)'; ctx.fillRect(x + 5, 474, 9, 330); ctx.fillStyle = '#cfcabd'; ctx.beginPath(); ctx.moveTo(x - 7, 452); ctx.lineTo(x + 5, 452); ctx.lineTo(x + 5, 800); ctx.quadraticCurveTo(x - 6, 780, x - 7, 740); ctx.fill(); ctx.fillStyle = '#111013'; ctx.fillRect(x - 12, 330, 22, 128); ctx.strokeStyle = '#e8e2d3'; ctx.lineWidth = 2; ctx.strokeRect(x - 12, 330, 22, 128); }
  };
  scene.aim = () => { const d = LOAF[0] + 95 * (cuts.length + 1) - x; return !cutting || Math.abs(d) < 12 ? 0 : Math.sign(d); }; await game.wait(1.2); ui.flash(t.how, 'story', 6500); const left = () => ui.status(`${t.left} ${4 - cuts.length}`); left();
  while (cuts.length < 4) { await press(scene, t.cut); if (cuts.some(c => Math.abs(c - x) < 34)) { audio.play('cloth', { level: .3 }); continue; } cuts.push(x); audio.play('slice', { level: .8 }); left(); await game.wait(.35); }
  cutting = false; ui.status(null); ui.clear(); const all = [LOAF[0], ...cuts.sort((a, b) => a - b), LOAF[1]], wide = all.slice(1).map((b, i) => b - all[i]); note('bread', wide.map(Math.round));
  for (let i = 0; i < 5; i++) parts.push({ a: all[i], b: all[i + 1], to: i, t: 0, off: (i - 2) * 12, turn: (i - 2) * .16, go: false });
  for (const [i, p] of parts.entries()) { p.go = true; audio.play('cloth', { level: .35 }); await game.wait(.5); ui.whisper(t.names[i], PLATES[i][0] / W, PLATES[i][1] / H + .19, 12000); }
  scene.voices({ ana: [960, 300], grandfather: [1309, 330] }); await game.wait(1.4); await ui.say('', t.small); await ui.talk(t.ana); Object.assign(parts[3], { to2: 2, u: 0 }); audio.play('cloth', { level: .4 }); await game.wait(1.9); await ui.say('', t.truth); ui.quiet(); await leave(scene); return 'article';
}
const HEADS = [[835, 600], [1060, 600], [118, 610], [1785, 610], [890, 530], [1045, 540], [1525, 520], [400, 530], [250, 540], [1690, 540]];
/** Breath that can be seen: the class is as cold as the street. */
function breath(scene) {
  const old = scene.behind; scene.behind = () => { old?.(); HEADS.forEach(([x, y], i) => { const p = (scene.time * .28 + i * .37) % 1; if (p > .62) return; const q = p / .62, [sx, sy] = scene.spot(x + (i % 2 ? 26 : -26) * q, y - 62 * q); glow(sx, sy, 46 + 92 * q, '226,226,222', .55 * Math.sin(q * Math.PI)); }); };
}
export async function article() {
  const t = game.text.article, scene = await enter('class3'); scene.voices({ matei: [830, 640], teacher: [826, 440, -330] }); audio.ready(['nib1', 'nib2', 'nib3', 'nib4', 'breath', 'page', 'cough3', 'pen']); audio.loop('room', .16, 3); audio.loop('night', .14, 3); audio.music(.12, 4); breath(scene); scene.goal = 1.07; await game.wait(1.4); audio.play('cough3', { level: .3 }); await ui.tell(t.intro); await ui.talk(t.talk);
  const page = scene.page = new Page({ x: 330, y: 120, w: 1260, h: 790, top: 170, left: 160, size: 33, gap: 108, shake: 3.4, seed: 11 }); await game.wait(.8);
  for (const [i, draft] of t.drafts.entries()) {
    const from = page.done.length; await dictate(scene, draft, run.hand); await game.wait(.9); const words = draft.slice(0, -1), last = words.lastIndexOf(' ') + 1; audio.play('page', { level: .3 }); audio.play('pen', { level: .7, last: 1.4 }); audio.music(.25 + .12 * i, 1);
    page.strike(i === 1 ? from : from + last, from + words.length); await game.wait(.5); const at = page.left; if (i !== 1) page.left = at + 520; await page.write(t.red[i], HANDS.teacher, { own: false, speed: 13, colour: '#b3161b' }); page.left = at; await game.wait(.4); await ui.say('', t.after[i]);
  }
  await away(scene); scene.page = new Page({ x: 330, y: 190, w: 1260, h: 560, top: 230, left: 160, size: 34, gap: 118, shake: 2.6, seed: 5 }); await game.wait(.7); ui.flash(t.copy, 'story', 5000); await dictate(scene, t.final, run.hand); await game.wait(.6); await ui.talk(t.plea); await leave(scene); return 'letter';
}
export async function letter() {
  const t = game.text.letter, scene = await enter('room_alone', { candle: [1104, 594] }); audio.ready(['nib1', 'nib2', 'page', 'watch', 'wood']); audio.loop('room', .2, 3); audio.loop('candles', .14, 3); audio.music(.1, 3); await game.wait(1.3); await ui.tell(t.intro);
  scene.page = new Page({ y: 120, h: 800, top: 190, gap: 104 }); await game.wait(.7); await scene.page.write(t.head, run.hand, { own: false, speed: 20 }); scene.page.row += .3; await dictate(scene, t.own, run.hand); await game.wait(.5);
  run.pick.letter = await ui.choose([{ id: 'signed', text: t.choices.signed }, { id: 'blank', text: t.choices.blank }], t.ask); if (run.pick.letter === 'blank') run.fear++; note('letter', run.pick.letter); if (run.pick.letter === 'signed') { scene.page.row += .3; await dictate(scene, t.name, run.hand); }
  await game.wait(.6); audio.play('page', { level: .6 }); await away(scene); scene.lit = 0; await game.wait(.8); audio.play('wood', { level: .5 }); await ui.say('', t.sent[0]); watched('post'); await game.wait(2.2); await ui.say('', t.sent[1]); await leave(scene); return 'office';
}
export async function office() {
  const t = game.text.office, scene = await enter('office'); scene.voices({ matei: [530, 520], principal: [966, 530] }); audio.ready(['stamp', 'page', 'clock']); audio.loop('clock', .34, 2); audio.music(.3, 4); scene.goal = 1.1; scene.at = [.5, .6]; scene.pace = .08; await game.wait(1.8); await ui.say('', t.intro);
  scene.page = new Page({ x: 380, y: 150, w: 1160, h: 640, top: 160, left: 130, size: 27, gap: 92, tilt: .03 }); const p = scene.page; await p.write(game.text.letter.head, run.hand, { own: false, speed: 400 }); await p.write(game.text.letter.own, run.hand, { own: false, speed: 400 }); if (run.pick.letter === 'signed') await p.write(game.text.letter.name, run.hand, { own: false, speed: 400 });
  p.g.strokeStyle = 'rgba(50,44,36,.35)'; p.g.lineWidth = 3; for (const y of [213, 427]) { p.g.beginPath(); p.g.moveTo(0, y); p.g.lineTo(p.w, y + 3); p.g.stroke(); } audio.play('page', { level: .5 }); await game.wait(1.6);
  await ui.talk(run.pick.letter === 'signed' ? t.signed : t.blank); await away(scene); await ui.talk(t.talk); audio.play('stamp', { level: .8 }); await ui.say('', t.end); await leave(scene); return 'card3';
}
