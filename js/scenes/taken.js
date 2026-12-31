// November 1985: the lift, the coat, the room with the bulb, the hands that go up, the empty desk.
import { W, H, ctx, layer, glow, shade } from '../view.js';
import { Page } from '../page.js';
import { layout, chalk } from '../hand.js';
import { enter, dictate, press, leave, away } from './place.js';
import { title } from './title.js';
import { match } from './class.js';
import { watched } from './night.js';
import * as ui from '../ui.js';
import * as audio from '../audio.js';
import { game } from '../game.js';
import { run, note, save } from '../store.js';

/** The light of the staircase comes in under the door. Whoever stands outside cuts it, and two shadows lie on the floor. */
export function feet(scene, at, dark = 0) {
  shade(dark);   const quad = (a, b, y0, c, d, y1) => { const p = [scene.spot(a, y0), scene.spot(b, y0), scene.spot(d, y1), scene.spot(c, y1)]; ctx.beginPath(); p.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y)); ctx.closePath(); }, fall = (y0, y1, colour, a) => { const g = ctx.createLinearGradient(0, scene.spot(0, y0)[1], 0, scene.spot(0, y1)[1]); g.addColorStop(0, `rgba(${colour},${a})`); g.addColorStop(.45, `rgba(${colour},${a * .42})`); g.addColorStop(1, `rgba(${colour},0)`); return g; };
  ctx.save(); ctx.fillStyle = fall(884, 1075, '232,226,212', .20); for (let i = 0; i < 4; i++) { quad(822 + i * 5, 1098 - i * 5, 884, 700 + i * 26, 1220 - i * 26, 1075); ctx.fill(); }
  if (dark) { ctx.fillStyle = '#e4ddcc'; quad(823, 1097, 869, 823, 1097, 884); ctx.fill(); }
  quad(820, 1100, 864, 690, 1230, 1080); ctx.clip();                                                           // nothing of the shadow outside the light
  for (const side of [-1, 1]) { const x = 960 + at + side * 40, far = 960 + (x - 960) * 1.9; for (let i = 0; i < 6; i++) { const w = 13 + i * 4, v = 24 + i * 13; ctx.fillStyle = fall(884, 1080, '4,4,6', .46); quad(x - w, x + w, 884, far - v, far + v, 1080); ctx.fill(); ctx.fillStyle = 'rgba(4,4,6,.42)'; quad(x - w, x + w, 864, x - w, x + w, 885); ctx.fill(); } }
  ctx.restore();
}
export async function lift() {
  await title(7); const t = game.text.lift, scene = await enter('room_alone', { candle: [1104, 594] }), door = await layer('door'); audio.ready(['elevator', 'stairs', 'knock', 'hit', 'nib1', 'nib2', 'nib3', 'nib4', 'breath', 'key']); audio.loop('room', .22, 2); audio.loop('candles', .14, 2); scene.goal = 1.12; await game.wait(1.6); ui.flash(t.intro, 'thought', 4200);
  scene.page = new Page({ y: 130, h: 760, top: 210, size: 34, gap: 110 }); await game.wait(1); await scene.page.write(t.to, run.hand, { own: false, speed: 8 }); scene.page.row = 0; scene.page.left = 352; await dictate(scene, t.own, run.hand); audio.play('elevator', { level: .75 }); audio.music(.4, 6); audio.loop('room', .06, 1);
  for (const [i, f] of t.floors.entries()) { await game.wait([.4, 1.05][i] ?? .95); ui.flash(f, 'story', 1700); await game.wait(.75); } await game.wait(.1); audio.loop('candles', 0, .3); audio.music(.75, .8); ui.flash(t.stop, 'alarm', 3000); await game.wait(1.8); audio.play('stairs', { level: .6, last: 2.4 }); await game.wait(3); audio.hush(.1); await game.wait(1.6); scene.lit = 0; await game.wait(.8); audio.play('knock', { level: 1 }); await game.wait(1.9);
  scene.black = scene.fade = 1; ui.clear(); scene.page = null; scene.img = door; scene.candle = null; scene.lit = scene.light = 1; scene.at = [.5, .75]; scene.zoom = 1.04; scene.goal = 1.3; scene.pace = .08; scene.voices({ voice: [960, 520, t.from.voice], mother: [''] }); await game.wait(.7); ui.high(true); scene.paint = () => feet(scene, 12 * Math.sin(scene.time * .5), .5); scene.fade = 0; audio.loop('pulse', .7, .5); await game.wait(1.8); await ui.talk(t.door);
  const id = await ui.choose([{ id: 'stay', text: t.choices.stay }, { id: 'open', text: t.choices.open }], t.open); note('door', id); if (id === 'stay') { audio.play('knock', { level: 1 }); await game.wait(1.8); } audio.play('key', { level: .8 }); await ui.say('', id === 'stay' ? t.stayed : t.opened); scene.black = scene.fade = 1; audio.play('door', { level: .8 }); await game.wait(.5); return 'coat';
}
export async function coat() {
  const t = game.text.coat, scene = await enter('door_open'); scene.voices({ man: [915, 380], ana: [t.from.ana] }); audio.ready(['cloth', 'watch', 'walk', 'door_far', 'stairs']); audio.loop('pulse', .35, 1); audio.loop('drone', .22, 2); scene.goal = 1.10; scene.pace = .06; scene.at = [.52, .5]; watched('door'); await game.wait(2); await ui.talk(t.men); audio.loop('pulse', 0, 2); await ui.say('', t.coat); let dim = 0; scene.behind = () => shade(dim);
  for (let i = 0; i < 5; i++) { await press(scene, t.button); audio.play('cloth', { level: .75, rate: .85 + i * .05 }); dim = .09 * (i + 1); await game.wait(.7); if (i === 1) { await ui.talk(t.ana); audio.loop('drone', .07, 1); await ui.say('', t.none); } if (i === 2) await ui.say('', t.father); if (i === 3) await ui.say('', t.last); }
  audio.play('stairs', { level: .5 }); await ui.say('', t.go); await leave(scene, 2.2); return 'question';
}
export async function question() {
  const t = game.text.question, scene = await enter('question'); audio.ready(['bulb', 'page', 'stamp', 'clock', 'hit', 'nib1', 'nib2', 'nib3', 'nib4', 'phone']); audio.loop('clock', .34, 2); audio.loop('bulb', .22, 2); audio.loop('drone', .22, 3); scene.goal = 1.06; scene.pace = .06; let hour = 1.2, target = 1.2;
  // the clock on the wall goes on, and jumps when the hand stops writing
  const clock = () => { const [x, y] = scene.spot(478, 213), r = 57 * scene.seen; if (scene.sheetIn > .3) { ctx.fillStyle = '#c9c2b2'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = '#08080a'; ctx.stroke(); } ctx.strokeStyle = '#0b0b0e'; ctx.lineCap = 'round'; for (const [turn, len, w] of [[hour / 12, .52, 8], [hour % 1, .80, 5]]) { ctx.lineWidth = w; const a = turn * Math.PI * 2 - Math.PI / 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * len, y + Math.sin(a) * r * len); ctx.stroke(); } };
  const tick = dt => { target += dt / 240; hour += (target - hour) * Math.min(1, dt * 3); }; scene.last = clock; scene.onTick = tick; await game.wait(1.8); await ui.tell(t.intro);
  // everything he ever wrote is already on the table
  const wall = run.walls.square || { text: t.wall }, texts = [game.text.dictation.lines[1].text, game.text.vote[run.pick.vote] || 'Edith', game.text.letter.own, run.pick.sheet === 'little' ? game.text.man.little : run.pick.sheet === 'refuse' ? game.text.man.refuse : 'Matei', wall.text], sheets = [], places = [[110, 210, -.08], [760, 130, .05], [1130, 330, -.06], [250, 560, .05], [860, 610, -.03]];
  const small = i => { const [x, y, tilt] = places[i], p = new Page({ x, y, w: 700, h: i === 1 ? 300 : 380, top: i === 1 ? 180 : 120, left: 70, gap: 74, size: i === 1 ? 42 : 23, ruled: i !== 1, tilt, seed: i + 3 }); if (i === 4) { p.g.fillStyle = '#1d1d20'; p.g.fillRect(16, 16, 668, 348); layout(texts[4], run.hand, 34, { x: 60, y: 200, width: 600, seed: 4 }).forEach(q => chalk(p.g, q)); } else { p.write(texts[i], run.hand, { own: false }); p.now.finish = () => {}; while (p.now) p.update(1); } return p; };
  scene.behind = () => { if (sheets.length) shade(.42); for (const s of sheets) { s.y = Math.max(0, (s.y || 0) - scene.dt * 2.6); s.p.draw(s.y * s.y * 900); } };
  await press(scene, t.file); for (let i = 0; i < 5; i++) { sheets.push({ p: small(i), y: 1 }); audio.play('page', { level: .5 }); await game.wait(.35); audio.play('stamp', { level: .35 }); ui.flash(t.sheets[i], 'story', 2600); await game.wait(1.9); }
  await game.wait(.6); await match(t, scene); sheets.length = 0; scene.zoom = 1.06; scene.goal = 1.12; scene.fade = 0; game.enter(scene); scene.voices({ matei: [945, 640], officer: [1041, 190, 400, t.from.officer] }); audio.loop('clock', .34, 1); audio.loop('drone', .19, 1); await game.wait(1.5); await ui.talk(t.law); audio.play('page', { level: .5 }); await ui.say('', t.article, 'word'); await ui.talk(t.dictate);
  // the last dictation
  const page = scene.page = new Page({ x: 300, y: 300, w: 1320, h: 720, top: 150, left: 120, size: 28, gap: 92, seed: 13, tilt: -.006 }); let idle = 0, jumps = 0; const written = `${wall.text}`; scene.onGlyph = g => { if (page.now?.own) idle = 0; };
  scene.onTick = dt => { tick(dt); if (!page.now?.own || ui.busy()) return; idle += dt; if (idle > 7) { idle = 0; target += 1; jumps++; audio.play('stamp', { level: .5 }); audio.loop('clock', .04, .3); audio.loop('drone', .04, .3); game.wait(.5).then(() => { audio.loop('clock', .5, .3); audio.loop('drone', .28, 1); }); scene.black = .8; ui.flash(jumps % 2 ? t.jump : t.again, 'alarm', 2600); } };
  await game.wait(.8); await dictate(scene, t.first, run.hand); target += .4; await dictate(scene, t.second, run.hand); await dictate(scene, written, run.hand); target += .5; await game.wait(.4); audio.loop('clock', .55, 1); audio.music(.6, 2); audio.loop('drone', .28, 1); await dictate(scene, t.third, run.hand); await game.wait(.7);
  const end = page.done.at(-1), after = Math.round(end.x + end.width + 24);
  // the music sinks slowly; the clock and the bulb are still there
  const calm = () => { audio.music(0, 5); audio.loop('clock', .4, 3); };
  const who = run.pick.blame = await ui.choose(['grandfather', 'radu', 'none'].map(id => ({ id, text: t.choices[id] })), t.ask, 'row-low'); note('blame', who);
  if (who !== 'none') { page.row -= 1; page.left = after; await dictate(scene, t.blame[who], run.hand); calm(); await game.wait(1.4); await ui.talk(t.named); } else { calm(); target += 1; await game.wait(2.4); await ui.talk(t.none); page.g.strokeStyle = '#1b1a22'; page.g.lineWidth = 3; page.g.beginPath(); page.g.moveTo(after, end.y + 4); page.g.lineTo(after + 400, end.y); page.g.stroke(); audio.play('nib2', { level: .7 }); await game.wait(1); }
  audio.play('stamp', { level: 1 }); await away(scene); target += 2; await ui.say('', t.after); save(); await leave(scene, 2); return 'meeting';
}
export async function meeting() {
  const t = game.text.meeting, scene = await enter('meeting'), up = await layer('meeting_hands'); scene.over = up; scene.voices({ teacher: [970, 480], principal: [1320, 480], sorin: [1230, 640] }); audio.ready(['cloth', 'clock', 'murmur', 'cough3', 'door']); audio.loop('murmur', .12, 2); scene.goal = 1.06; scene.pace = .06; scene.at = [.48, .5]; await game.wait(1.8); await ui.tell(t.intro); audio.loop('murmur', 0, .2); audio.loop('clock', .4, 1); audio.play('cough3', { level: .3 }); await ui.talk(t.talk); audio.music(.42, 1.5);
  const arm = (x, w) => { const h = 200 + (w - 48) * 3.1; scene.show(up, x, 400 + h * .36, w * 1.75, h); };
  let gap = .8; for (const [i, [x, w]] of HANDS_UP.entries()) { if (i % 6 === 5) audio.music(.42 + i * .016, 1); audio.play('cloth', { level: .34, rate: .85 + Math.random() * .3 }); arm(x, w); await game.wait(gap); gap = Math.max(.16, gap * .9); }
  // now the player is the one who waits
  await game.wait(1.6); scene.at = [RADU[0] / W, RADU[1] / H + .06]; scene.goal = 1.7; scene.pace = .16; audio.loop('clock', .7, 2); ui.flash(t.radu, 'story', 3600); await game.wait(5); for (const line of t.wait) { ui.flash(line, 'alarm', 3400); await game.wait(4.2); } audio.loop('clock', 0, .1); audio.loop('pulse', .9, .3, 1.25); await game.wait(1.8); audio.play('cloth', { level: .8 }); arm(RADU[0], RADU[2]); audio.play('hit', { level: .8 }); audio.music(.35, 3); await game.wait(1.6); await ui.say('', t.last); scene.goal = 1.04; scene.pace = .5; await ui.talk(t.all); audio.play('door', { level: .5 }); await ui.tell(t.tie); await leave(scene); return 'desk';
}
// hands of the hall, as tools/render/places.py draws them: [x, width]
const RADU = [1143, 526, 90], HANDS_UP = [[715, 66], [1349, 57], [1005, 49], [894, 56], [488, 81], [456, 66], [623, 48], [1813, 70], [1529, 69], [456, 55], [1807, 50], [243, 55], [1485, 85], [1252, 68], [813, 48], [1602, 50], [174, 80], [811, 83], [1119, 57], [254, 47], [34, 54], [1836, 86], [1583, 58], [1822, 58], [980, 67]];
export async function desk() {
  const t = game.text.desk, scene = await enter('class7'); audio.ready(['theme', 'clock']); audio.loop('room', .16, 3); scene.goal = 1.22; scene.at = [.47, .72]; scene.pace = .07; await game.wait(1.6); await ui.say('', t.intro); audio.play('theme', { level: .4 }); await game.wait(2.4); await ui.tell(t.end); await leave(scene, 2); return 'card7';
}
