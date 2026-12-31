// The three walls, and the same school wall in the morning.
import { W, H, GROUND, ctx, project, glow, layer, rain, shade, plate, clamp, lerp, figure } from '../view.js';
import { Street, Wall, figures } from '../street.js';
import { layout, chalk } from '../hand.js';
import * as ui from '../ui.js';
import * as audio from '../audio.js';
import { game } from '../game.js';
import { run, save, note, settings } from '../store.js';

async function open(place, options) { const s = new Street(place, options); await s.load(); game.enter(s); s.reload = () => s.load(); return s; }
/** The windows with people talking behind them. Each one gives a word for the wall. */
function windows(scene, t, places) {
  for (const [id, x] of places) {
    scene.window(x);
    scene.spots.push({ x: x * .9, label: game.text.street.listen, async go() {
      let wait = 0; for (const [i, line] of t.windows[id].lines.entries()) { await game.wait(wait / 1000 * .62); audio.play('murmur', { level: .28, from: 2 + i * 3, last: 1.1, rate: i % 2 ? 1.18 : .88, pan: scene.pan(x * .9) }); wait = scene.say(line, x, 3.05 + (t.windows[id].lines.length > 2 ? .5 : .25) - i * .40); }
      if (!run.words.includes(id)) run.words.push(id); note('heard', id); save(); scene.heard = (scene.heard || 0) + 1; await game.wait(wait / 1000 * .5); ui.flash(game.text.quotes.join(t.windows[id].word), 'word', 2200);
    } });
  }
}
function writer(scene, t, at, keys, saveAs) {
  const spot = { x: (project(at.x, at.y, 0)[0] - 2400) / 180 + .5, reach: 1.3, keep: true, label: game.text.street.write, async go() {
    const known = keys.filter(k => !t.windows || run.words.includes(k)); if (!known.length) { ui.flash(t.need); return; }
    if (scene.blocked?.()) return; scene.locked = true;
    const id = known.length > 1 ? await ui.choose(known.map(k => ({ id: k, text: t.slogans[k] })), game.text.street.pick) : known[0];
    spot.done = true; run.walls[saveAs] = { id, text: t.slogans[id], count: 0 }; scene.locked = false; scene.begin(new Wall(t.slogans[id], at)); audio.music(.38); if (saveAs === 'fence') { await game.wait(.6); ui.flash(game.text.street.typing, 'story', 5200); }
  } };
  scene.spots.push(spot);
  return new Promise(done => { scene.onFull = async () => { run.walls[saveAs].count = scene.wall.text.length; save(); await game.wait(.35); scene.stop(); done(); }; });
}
const keep = (scene, name) => { if (run.walls[name] && scene.wall) run.walls[name].count = Math.max(1, scene.wall.count); };
function ambience(tension) { audio.loop('night', .5, 3); audio.loop('rain', .26, 3); audio.loop('room', 0, 1); audio.music(tension, 4); }
/** The low sound that is heard whenever someone watches. Nobody explains it until the end of the story. */
export const watched = why => { audio.play('watch', { level: .62 }); note('watched', why); };
const seen = (scene, by) => { run.fear++; note('seen', { by, letters: scene.wall?.count ?? 0 }); save(); };
function exitWhen(scene, ready, text) { return game.until(() => { if (scene.x < scene.exit) return false; if (!ready()) { scene.x = scene.exit - .05; if (!ui.busy() && scene.time - (scene.told || -9) > 5) { scene.told = scene.time; ui.flash(text); } return false; } return true; }); }

// ---------- the headlights ----------
function car(scene, t) {
  let state = { front: -9999, on: 0, x: -9999, stop: false, v: 0 }; const y = -3.1;
  scene.beams = () => { if (!state.on) return; const f = state.front - scene.cam, back = state.x - scene.cam; scene.night.beam([[back, 790], [f, 610], [f, 1080], [back, 900]], .95 * state.on); scene.night.hole(back, 860, 330, .8 * state.on); };
  const old = scene.over;
  scene.over = () => {
    old?.(); if (!state.on) return; const c = scene.cam, b = state.x - c, f = state.front - c;
    const g = ctx.createLinearGradient(b, 0, f, 0); g.addColorStop(0, `rgba(255,244,220,${.34 * state.on})`); g.addColorStop(1, 'rgba(255,244,220,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(b, 826); ctx.lineTo(f, 640); ctx.lineTo(f, 1010); ctx.lineTo(b, 862); ctx.fill();
    if (carImg) ctx.drawImage(carImg, b - 998, 637, 1062, 366); glow(b - 14, 842, 130, '255,248,228', .9 * state.on); glow(b - 930, 842, state.stop ? 230 : 130, '214,20,18', state.stop ? .85 : .5);
  };
  return async () => {
    carImg = carImg || await layer('car', 345); ui.flash(t.car, 'alarm', 4200); note('car'); const roar = audio.play('passing_car', { level: .95, pan: -.7, from: .6 }), rise = audio.play('riser', { level: .5 }); audio.music(.85, 1.4); scene.tension = .8;
    scene.lights.push(scene.dawnLight = { x: 40, y: 800, r: 700, a: 0, still: true });
    for (let i = 0; i < 40; i++) { scene.dawnLight.a = i / 40 * .8; await game.wait(.105); }
    state = Object.assign(state, { on: 1, x: scene.cam - 900, front: scene.cam - 60, v: 1350, reach: 1150 }); scene.dawnLight.a = 0; let judged = false, caught = false;
    while (state.x < scene.cam + W + 1300) {
      await game.wait(0); const dt = scene.dt; state.x += state.v * dt; state.reach += ((judged && !caught && !state.over ? 560 : 1150) - state.reach) * Math.min(1, dt * 7); state.front = state.x + state.reach; const me = scene.x * 180 + 2400;
      const found = () => { caught = true; audio.hush(.06); audio.loop('pulse', .9, .1, 1.35); audio.play('hit', { level: .8 }); };
      if (!judged && state.front > me) { judged = true; if (scene.mode !== 'hide') found(); }
      if (judged && !caught && !state.over) {          // it stops for the hidden one too, and waits; whoever comes out too early is seen
        state.v = Math.max(0, state.v - 2700 * dt); if (scene.mode !== 'hide') { found(); continue; } if (state.v >= 30) continue;
        state.v = 0; state.stop = true; audio.loop('car', .55, .2); audio.loop('pulse', .85, .3, 1.2); watched('car'); ui.flash(game.text.fence.hold, 'alarm', 3400); let left = 3.8; while (left > 0 && scene.mode === 'hide') { await game.wait(0); left -= scene.dt; }
        if (scene.mode !== 'hide') { found(); continue; } state.over = true; state.stop = false; audio.loop('car', 0, 2.4); continue;
      }
      if (caught && !state.over) { state.v = Math.max(0, state.v - 900 * dt); if (state.v < 30) { state.over = true; state.stop = true; state.v = 0; scene.locked = true; ui.button('hide', null); ui.typing(null); seen(scene, 'car'); audio.loop('car', .55, .2); await ui.tell(t.seen.slice(0, 1)); await game.wait(1.1); watched('car'); await game.wait(1.7); state.stop = false; audio.loop('car', 0, 2.4); await ui.tell(t.seen.slice(1)); state.v = 700; scene.locked = false; if (scene.writing && scene.wall.next) ui.typing(scene.wall.text, scene.wall.asked); audio.loop('night', .5, 2); audio.loop('rain', .26, 2); } }
      else if (state.over || !caught) state.v = Math.min(1350, state.v + 500 * dt);
    }
    state.on = 0; roar; rise; if (!caught) { audio.music(.45, 3); ui.flash(t.safe); note('hid', 'car'); } else audio.music(.6, 3); scene.tension = .4;
  };
}
let carImg = null;

export async function fence() {
  const t = game.text.fence, s = await open('fence', { start: -12.3, exit: 12.6 }); ambience(.14); s.hideAt = null; s.hideFlip = true;
  audio.ready(['passing_car', 'riser', 'hit', 'watch', 'car', 'chalk1', 'chalk2', 'chalk3', 'chalk4', 'chalk5', 'squeal', 'walk', 'murmur', 'breath']);
  windows(s, t, [['bread', -11.6], ['heat', -7.0], ['light', -4.4]]); s.lights.push({ x: 3000, y: 420, r: 900, a: .38 });
  await game.wait(1.4); await ui.say('', t.intro); s.locked = false; ui.flash(game.text.street.walk, 'story', 6500);
  const pass = car(s, t); let came = null; s.onLetter = part => { if (part > .45 && !came) { s.hideAt = 9.55; ui.button('hide', game.text.street.hide, '␣'); came = pass().then(() => { ui.button('hide', null); s.hideAt = null; }); } };
  const full = writer(s, t, { x: .15, y: 2.1, z: 1.25, size: 38 }, ['bread', 'heat', 'light'], 'fence'); let over = false; full.then(async () => { await came; over = true; ui.flash(t.done); audio.music(.25); await game.wait(4.5); ui.flash(game.text.street.leave, 'hint', 4000); });
  await exitWhen(s, () => over, game.text.street.pocket); await s.walkTo(13.6); s.leave(); await game.wait(1.3); return 'school';
}

/** An upstairs window lights up, and someone stands behind the curtain. */
function neighbour(x, y) {
  ctx.fillStyle = '#e6d3a8'; ctx.fillRect(x - 88, y - 104, 176, 208); ctx.save(); ctx.beginPath(); ctx.rect(x - 88, y - 104, 176, 208); ctx.clip(); ctx.fillStyle = 'rgba(24,20,16,.82)'; ctx.beginPath(); ctx.ellipse(x + 34, y - 18, 21, 27, 0, 0, 7); ctx.ellipse(x + 36, y + 86, 52, 86, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(60,48,32,.5)'; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 1; i < 9; i++) { ctx.moveTo(x - 88 + i * 20, y - 104); ctx.lineTo(x - 88 + i * 20, y + 104); } ctx.stroke(); ctx.strokeStyle = '#121113'; ctx.lineWidth = 11; ctx.strokeRect(x - 88, y - 104, 176, 208); ctx.beginPath(); ctx.moveTo(x, y - 104); ctx.lineTo(x, y + 104); ctx.moveTo(x - 88, y - 50); ctx.lineTo(x + 88, y - 50); ctx.stroke(); ctx.restore(); glow(x, y, 330, '255,205,130', .26);
}
export async function school() {
  const t = game.text.school, s = await open('school', { start: -12.9, exit: 12.4 }); ambience(.2); await figures('guard');
  audio.ready(['growl', 'chain', 'dog', 'gate', 'breath', 'passer', 'hit', 'watch', 'running', 'switch']); windows(s, t, [['fear', -7.0], ['lies', -3.3]]); s.lights.push({ x: 4180, y: 330, r: 420, a: .5 }, { x: 1900, y: 250, r: 800, a: .32 });
  await game.wait(1.2); await ui.say('', t.intro); s.locked = false;
  // the dog listens to steps: stand still while it growls
  let growl = 0, next = 1.1, moved = 0, barked = false;
  s.onTick = dt => {
    if (barked || s.x > -8.4 || s.locked) return;
    if (growl > 0) { growl -= dt; if (s.moving) moved += dt; if (moved > .55) { barked = true; audio.play('dog', { level: .95, pan: -.4 }); audio.play('chain', { level: .7 }); const [px, py] = project(-7, 2.2, 4.65); s.lights.push({ x: px, y: py, r: 420, a: 1 }); let on = 0; game.wait(.7).then(() => { on = 1; audio.play('switch', { level: .35 }); }); s.over = () => { if (on) neighbour(px - s.cam, py); }; seen(s, 'window'); game.wait(1).then(() => { ui.flash(t.bark); watched('window'); }); } }
    else if (s.moving && (next -= dt) < 0) { growl = 2.3; moved = 0; next = 1.25; audio.play('growl', { level: .85, pan: -.4 }); audio.play('chain', { level: .5, pan: -.4 }); ui.flash(t.dog, 'alarm', 2300); }
  };
  const full = writer(s, t, { x: 1.55, y: 2.0, z: 1.3, size: 36 }, ['fear', 'lies'], 'school');
  let guard = null, over = false; s.hideAt = null;
  s.onLetter = part => { if (part > .5 && !guard) guard = patrol(); };
  async function patrol() {
    const g = { x: 9.7, y: 1.6, sheet: 'guard', flip: true }, lamp = { x: 0, y: 800, r: 520, a: .85 }; s.hideAt = -1.95; s.hideFlip = false; ui.button('hide', game.text.street.hide, '␣'); audio.play('gate', { level: .75, pan: .6 }); ui.flash(t.guard, 'alarm', 4200); audio.music(.75, 2); s.tension = .75; await game.wait(1.5);
    s.people.push(g); s.lights.push(lamp); g.y = -.35; let caught = false, held = 0, back = false; const steps = audio.play('passer', { level: .6, pan: .5 });
    g.update = dt => { lamp.x = project(g.x - .8, g.y, 0)[0]; };
    const lit = s.over; s.over = () => { lit?.(); const [x, y] = project(g.x - (g.flip ? .42 : -.42), g.y, .72); if (!g.gone) glow(x - s.cam, y, 210, '255,214,150', .75); };
    while (true) {
      await game.wait(0); const d = g.x - s.x;
      if (!back) {
        if (g.x > .15) s.stroll(g, -1.55); else { g.frame = 3; if (!held) { audio.hush(.25); audio.loop('pulse', .8, .2, 1.2); audio.loop('night', .2, 1); audio.play('breath', { level: .5 }); ui.flash(t.still, 'alarm', 3000); } held += s.dt; if (held > 3.1 && !g.asked) { g.asked = true; s.say(t.ask, g.x + .4, 2.5, 1700); } if (held > 5.6) { back = true; } }
        if (d < 3.6 && s.mode !== 'hide') { caught = true; break; }
      } else { s.stroll(g, 1.6); if (g.x > 9.7) break; if (d < 3.4 && s.mode !== 'hide') { caught = true; break; } }
    }
    ui.button('hide', null); s.hideAt = null; (await steps)?.stop(.4);
    if (caught) {
      keep(s, 'school'); s.locked = true; seen(s, 'guard'); s.stop(); audio.hush(.05); audio.play('hit', { level: .85 }); g.flip = s.x < g.x; ui.quiet(); s.say(t.seen[0], g.x, 2.5, 1500); audio.play('running', { level: .7, last: 2.6 }); audio.loop('pulse', .9, .1, 1.5);
      s.focus = .5; s.min = -20; s.walkTo(-15, 5.2, 'run'); await game.wait(1.5); s.fade = 1; await game.wait(1.2); await ui.say('', t.seen[1]); over = 'fled'; return;
    }
    g.gone = true; lamp.a = 0; audio.play('gate', { level: .5, pan: .6, rate: .92 }); ui.flash(t.safe); note('hid', 'guard'); ambience(.4); s.tension = .4;
  }
  full.then(async () => { await guard; if (!over) { over = 'done'; ui.flash(t.done); audio.music(.3); await game.wait(4.5); ui.flash(game.text.street.leave, 'hint', 4000); } });
  await Promise.race([exitWhen(s, () => over === 'done', game.text.street.pocket), game.until(() => over === 'fled')]); if (over === 'done') await s.walkTo(13.8); s.leave(); await game.wait(1.3); return 'square';
}

export async function square() {
  const t = game.text.square, s = await open('square', { start: -13, exit: 13, night: .80 }); ambience(.3); await figures('man', 'manaway'); const view = await layer('window');
  audio.ready(['watch', 'lift', 'phone', 'hit', 'door_far', 'passer']); const [lx, ly] = project(-8.45, 1.5, 0); s.lights.push({ x: lx, y: ly - 200, r: 620, a: .95 }, { x: 1580, y: 220, r: 520, a: .6 }, { x: 3220, y: 220, r: 520, a: .6 });
  const lit = { x: project(9, 13, 6.5)[0], y: project(9, 13, 6.5)[1], r: 260, a: .7 }; s.lights.push(lit);
  const man = { x: -8.5, y: 1.0, sheet: 'manaway', here: true }; s.people.push(man); s.hideAt = [-12.7, 6.9]; s.hideFlip = false; let waited = 0, passed = false;
  await game.wait(1.4); await ui.say('', t.intro); s.locked = false; ui.button('hide', game.text.street.hide, '␣'); audio.loop('clock', .14, 2);
  s.blocked = () => { if (man.here) ui.flash(t.man); return man.here; };
  man.update = () => { if (man.walks) { s.stroll(man, 1.5); if (man.x > 15) { man.gone = true; man.walks = false; } } };
  s.onTick = dt => {
    if (!man.here) return; if (s.mode === 'hide') waited += dt;
    if (!passed && s.x > -10.3) { passed = true; run.fear++; watched('lamp'); audio.music(.6, 1); game.wait(.8).then(() => ui.flash(t.passed)); }
    if (waited > 3.2) { man.here = false; man.sheet = 'man'; man.y = .5; man.walks = true; audio.loop('clock', 0, 1); audio.play('passer', { level: .5 }); game.until(() => man.gone).then(() => { ui.flash(t.gone); ui.button('hide', null); s.hideAt = null; audio.music(.3); }); }
  };
  const text = { x: -1.8, y: 2.18, z: 1.55, size: 40 }, full = writer(s, { ...t, need: '' }, text, ['freedom', 'truth'], 'square'); const spot = s.spots.at(-1); spot.reach = 2.2;
  // half way through, the picture is suddenly seen from someone else's window
  let cut = 0, plateGlyphs = null; const draw = s.draw.bind(s);
  s.onLetter = part => { if (part > .42 && !cut) { cut = 1; note('window'); audio.hush(.08); audio.loop('room', .25, .3); audio.loop('clock', .3, .3); audio.play('watch', { level: .75 }); game.wait(1.2).then(() => ui.flash(t.window, 'story', 3000)); } };
  s.draw = () => {
    if (cut !== 1) return draw(); plate(view, 1.02 + (settings.calm ? 0 : .012 * Math.sin(s.time * .3)), .5, .5); const w = s.wall, m = WINDOW; ctx.save(); ctx.transform(...m); ctx.drawImage(w.canvas, 0, 0); if (w.part > 0 && !w.full) chalk(ctx, w.glyphs[w.count], w.part); ctx.restore(); rain(s.dt, 0, .5); shade(s.black);
  };
  await full; await game.wait(.4); audio.play('lift', { level: .9 }); ui.flash(t.call, 'alarm', 2600); await game.wait(2.4); cut = 2; s.locked = true; audio.loop('clock', 0, .4); audio.loop('room', 0, .4); ambience(.35); s.tension = .55;
  await game.wait(.4); audio.play('phone', { level: .20, last: 2.1, pan: .5, rate: .97 }); await game.wait(.7); await ui.say('', t.phone[0]); lit.a = 0; s.dead = true; audio.play('door_far', { level: .3, pan: .4 }); watched('phone'); await ui.say('', t.phone[1]);
  s.locked = false; ui.flash(t.done); const [px, py] = project(9, 13, 6.5); s.over = () => { ctx.fillStyle = 'rgba(8,8,10,.9)'; ctx.fillRect(px - 82 - 1440 - (s.cam - 1440) * s.farRate, py - 120, 164, 240); };
  await exitWhen(s, () => true, ''); await s.walkTo(14.1); s.leave(); audio.loop('night', 0, 2); audio.loop('rain', 0, 2); await game.wait(1.8); return 'dawn';
}
// the front of the plinth as the camera behind the curtain sees it (see tools/render/window_map.py)
export const WINDOW = [.6253, -.0781, .0304, .6259, 649.4, 522.7];

export async function morning() {
  const t = game.text.morning, s = await open('morning', { start: -12.6, exit: 9.6, night: .10, wet: 0 }); s.fogLevel = .75; await figures('pal', 'palstill', 'manstill', 'manaway');
  audio.loop('night', .22, 2); audio.music(.22, 3); audio.ready(['watch', 'walk', 'hit']); const w = run.walls.school; if (w) { s.old = new Wall(w.text, { x: 1.55, y: 2.0, z: 1.3, size: 36, colour: '#5f5b54' }, w.count); s.oldAlpha = .34; }
  const radu = { x: -9.8, y: .5, sheet: 'palstill' }, man = { x: 11.5, y: .7, sheet: 'manstill', flip: true }; s.people.push(man, radu); ui.cast({ radu: [radu, 0], matei: [s, 0] }, p => [s.sx(p.x, p.y), GROUND - 300]);
  for (const [x, v, sheet, scale] of [[-6.2, 1.15, 'pal', .98], [-1.5, 1.2, 'walk', 1.02], [2.6, 1.12, 'pal', 1.05], [-15.5, 1.3, 'walk', .97]]) s.people.push({ x, y: .95, sheet, scale, frame: Math.random() * 12, update(dt, p) { if (p.x > 9.9) { p.gone = true; return; } s.stroll(p, v); } });
  await game.wait(1.4); await ui.say('', t.intro); s.locked = false; let stared = 0, looked = false, told = false;
  let joined = false; radu.update = dt => { if (!joined) return; const goal = s.x - 1.05, d = goal - radu.x; if (Math.abs(d) > .08) { radu.sheet = 'pal'; s.stroll(radu, clamp(d * 3, -2.2, 2.2)); } else radu.sheet = 'palstill'; };
  await game.until(() => s.x > -8.7); s.locked = true; await ui.talk(t.radu); joined = true; s.locked = false; note('radu', 'met');
  s.onTick = dt => {
    if (s.x > 1.2 && s.x < 6) { if (!told) { told = true; ui.flash(t.wall); } if (!s.moving && !looked) { stared += dt; if (stared > 1.5) { looked = true; run.fear++; watched('gate'); audio.music(.6, .6); ui.flash(t.looked, 'alarm'); } } }
  };
  await game.until(() => s.x > 6.3); s.locked = true; if (!looked) { ui.flash(t.walked); watched('gate'); await game.wait(3.2); }
  // with enough fear, the honest answer is still thought but can no longer be spoken
  const id = await ui.choose([{ id: 'tell', text: t.choices.tell, cut: run.fear >= 4, said: true }, { id: 'ask', text: t.choices.ask, said: true }, { id: 'go', text: t.choices.go, said: true }], t.thought); note('radu', id); if (id === 'tell') { audio.music(0, .1); await game.wait(.9); } await ui.talk(t.answers[id]); if (id === 'go') await ui.say('', t.sleeve);
  s.locked = false; await game.until(() => s.x > 9.5); s.leave(); audio.loop('night', 0, 1.5); await game.wait(1.6); return 'class';
}
