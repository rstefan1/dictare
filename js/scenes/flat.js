// March 1985: the radio turned low, the neighbour below, the three things that moved, the supper seen from the lamp.
import { W, H, ctx, layer, glow, shade, clamp } from '../view.js';
import { enter, press, leave } from './place.js';
import { title } from './title.js';
import { watched } from './night.js';
import * as ui from '../ui.js';
import * as audio from '../audio.js';
import { game } from '../game.js';
import { run, note, settings } from '../store.js';

export async function radio() {
  await title(4); const t = game.text.radio, scene = await enter('living_night'); scene.voices({ matei: [870, 580], grandfather: [585, 500], father: [t.from.father] }); audio.ready(['static', 'radio', 'passer', 'knock', 'wood', 'door_far', 'knob']); audio.loop('room', .2, 3); audio.music(.1, 4); scene.goal = 1.08; scene.at = [.40, .66];
  await game.wait(1.6); await ui.say('', t.intro); await ui.talk(t.talk); await ui.say('', t.night); audio.play('knob', { level: .8 });
  // the volume must stay between what cannot be heard and what the neighbour hears
  let vol = .12, heard = 0, near = 0, word = 0, told = 0, time = 0, over = false, steps = 0, stopped = 0; const safe = () => .50 + .10 * Math.sin(time * .37) + .05 * Math.sin(time * .83), width = .105;
  const bar = { x: 610, y: 846, w: 700 }; let show = true; scene.at = [.40, .66]; scene.goal = 1.22; scene.pace = .5;
  scene.last = () => {
    if (!show) return; const c = bar.x + bar.w * vol, a = bar.x + bar.w * (safe() + width), b = bar.x + bar.w * (safe() - width); ctx.fillStyle = 'rgba(6,6,8,.8)'; ctx.fillRect(bar.x - 130, bar.y - 52, bar.w + 260, 100);
    ctx.fillStyle = '#4b473f'; ctx.fillRect(bar.x, bar.y - 5, bar.w, 10); ctx.fillStyle = '#e6dfcf'; ctx.fillRect(b, bar.y - 9, a - b, 18); ctx.fillStyle = '#c4252a'; ctx.fillRect(a, bar.y - 5, bar.x + bar.w - a, 10); ctx.beginPath(); ctx.arc(c, bar.y, 21, 0, 7); ctx.fillStyle = '#0c0b0e'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = vol > safe() + width ? '#e0353a' : '#fff'; ctx.stroke();
    ctx.fillStyle = '#d5cfc2'; ctx.font = '30px Georgia, serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'right'; ctx.fillText(t.low, bar.x - 28, bar.y); ctx.textAlign = 'left'; ctx.fillText(t.high, bar.x + bar.w + 28, bar.y);
  };
  scene.behind = () => { const f = .5 + .5 * Math.sin(scene.time * 7) * Math.sin(scene.time * 2.3), [x, y] = scene.spot(761, 690); glow(x, y, 330, '255,186,96', (.16 + .06 * f) * (over ? 0 : .5 + vol)); };
  scene.onTick = dt => {
    if (over || ui.busy()) return; time += dt; vol = clamp(vol + game.input.dir * .34 * dt); scene.x = bar.x + bar.w * vol; const s = safe(), good = Math.abs(vol - s) < width, loud = vol > s + width;
    audio.loop('static', Math.round(vol * 26) / 100 + .02, .15); audio.loop('radio', good || loud ? Math.round(vol * 100) / 130 : 0, .15);
    if (good) { heard += dt; if (heard > 2.1 && word < t.words.length) { heard = 0; ui.whisper(t.words[word], .32 + .13 * (word % 4), .30 + .1 * (word % 3), 2600); word++; } } 
    if (loud) { if (!stopped) { stopped = 1; audio.play('watch', { level: .3 }); ui.flash(t.loud, 'alarm', 2400); } near += dt; } else { stopped = 0; near = Math.max(0, near - dt * .25); if ((steps -= dt) < 0) { steps = 5.2; audio.play('passer', { level: .16, rate: .75, last: 2.6 }); } }
    audio.music(.12 + Math.min(.6, near * .22), .8);
  };
  scene.sx = v => v; scene.aim = () => { const d = safe() - vol; return over || Math.abs(d) < .03 ? 0 : Math.sign(d); }; ui.flash(t.how, 'story', 7000);
  while (word < t.words.length && near < 4.2) { await game.until(() => word >= 2 * (told + 1) || near >= 4.2); if (told < 2 && near < 4.2) { await game.wait(1.2); show = false; await ui.talk(t.story[told]); show = true; } told++; }
  over = true; show = false; note('radio', { words: word, loud: near >= 4.2 }); audio.loop('static', 0, .05); audio.loop('radio', 0, .05); audio.music(0, .1); await game.wait(1.4); audio.play('knock', { level: 1 }); await game.wait(2); audio.loop('pulse', .5, .4); await ui.say('', t.knock);
  scene.fade = 1; await game.wait(1.5); scene.img = await layer('door'); scene.voices({ neighbor: [960, 520, t.from.neighbor], mother: [''] }); scene.at = [.5, .6]; scene.zoom = 1.02; scene.goal = 1.12; scene.pace = .1; scene.behind = null; scene.fade = 0; await game.wait(1.7); await ui.talk(t.door); await leave(scene); return 'search';
}
const SPOTS = { photo: [1060, 547], radio: [532, 735], drawer: [1128, 790], cover: [1623, 645], books: [1735, 300], window: [365, 330] }, ORDER = ['window', 'radio', 'photo', 'drawer', 'cover', 'books'], MOVED = ['photo', 'drawer', 'cover'];
export async function search() {
  const t = game.text.search, scene = await enter('living_a'), after = await layer('living_b'); scene.voices({ father: [''], radu: [t.from.school], teacher: [t.from.school] }); audio.ready(['wood', 'door', 'watch', 'cloth', 'hit', 'clock', 'key']); audio.loop('room', .22, 3); audio.loop('clock', .2, 3); await game.wait(1.4); await ui.say('', t.before[0]); await ui.say('', t.before[1]); ui.flash(t.look, 'thought', 4600); await game.wait(5);
  audio.play('door', { level: .6 }); scene.fade = 1; await game.wait(1.8); scene.img = after; audio.loop('clock', .34, 1); audio.music(.25, 6); audio.play('key', { level: .6 }); await game.wait(.9); scene.fade = 0; await game.wait(1.6); await ui.tell(t.after);
  let at = 1, checking = false; const found = new Set(), seen = new Set(); ui.flash(t.how, 'story', 6500);
  scene.paint = () => {
    for (const id of ORDER) { const [x, y] = scene.spot(...SPOTS[id]), now = id === ORDER[at] && found.size < 3, r = now ? 92 + (settings.calm ? 0 : 5 * Math.sin(scene.time * 3)) : 92; if (!now && !found.has(id)) continue; ctx.lineWidth = now ? 5 : 6; ctx.strokeStyle = found.has(id) ? '#c4252a' : 'rgba(255,250,236,.92)'; if (now) { ctx.lineWidth = 13; ctx.strokeStyle = 'rgba(6,6,8,.7)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = found.has(id) ? '#c4252a' : 'rgba(255,250,236,.92)'; } ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); }
  };
  const check = async () => {
    if (checking) return; checking = true; const id = ORDER[at]; ui.button('act', null); if (MOVED.includes(id) && !found.has(id)) { found.add(id); audio.play(id === 'drawer' ? 'wood' : 'cloth', { level: .7 }); audio.music(.25 + .15 * found.size, 1); if (found.size === 1) watched('flat'); } seen.add(id); await ui.say('', t.spots[id]); checking = false; if (found.size < 3) ui.button('act', t.check, 'E');
  };
  scene.act = () => { if (!checking && found.size < 3) { check(); return true; } return false; }; ui.button('act', t.check, 'E');
  scene.any = e => { if (checking || found.size > 2) return; if (e.key) { const d = e.code === 'ArrowLeft' ? -1 : e.code === 'ArrowRight' ? 1 : 0; if (d) at = (at + d + ORDER.length) % ORDER.length; return; } const p = game.place(e); let best = null, min = 190; ORDER.forEach((id, i) => { const [x, y] = scene.spot(...SPOTS[id]), d = Math.hypot(x - p.x, y - p.y); if (d < min) { min = d; best = i; } }); if (best !== null) { at = best; check(); } };
  await game.until(() => found.size > 2 && !checking); scene.any = scene.act = null; ui.button('act', null); await game.wait(.4); await ui.say('', t.found); audio.play('door', { level: .5 }); await ui.talk(t.father); await ui.say('', t.quieter);
  run.pick.told = await ui.choose([{ id: 'radu', text: t.choices.radu }, { id: 'teacher', text: t.choices.teacher }, { id: 'nobody', text: t.choices.nobody }], t.ask); if (run.pick.told === 'nobody') run.fear++; note('told', run.pick.told); await ui.talk(t.answers[run.pick.told]); await leave(scene); return 'supper';
}
export async function supper() {
  const t = game.text.supper, scene = await enter('living_top'); audio.ready(['watch', 'theme', 'shutter']); audio.loop('radio', .3, 1.5, 1.05); audio.loop('murmur', .1, 2); audio.play('theme', { level: .4 }); scene.at = [.62, .12]; scene.pace = .05; scene.goal = 1.35; await game.wait(1.8); await ui.say('', t.intro);
  const seats = { father: [1110, 500], mother: [690, 350] }, SAY = ['father', 'mother', 'father', 'father', 'mother']; for (const [i, [name, w]] of t.whispers.entries()) { const [x, y] = scene.spot(...seats[SAY[i]]), ms = ui.whisper(w, x / W, y / H, 2900, name); audio.play('murmur', { level: .3, from: 2 + i * 3, last: 1.4, rate: i % 2 ? 1.1 : .85 }); await game.wait(ms / 1000 * .82 + (SAY[i] === SAY[i + 1] ? 1.3 : 0)); }
  await game.wait(1); audio.loop('radio', 0, .1); audio.loop('murmur', 0, .1); await game.wait(.4); scene.last = () => { shade(Math.sin(scene.time * 31) > .93 ? .3 : 0); }; watched('lamp-corner'); await game.wait(1.2); await ui.say('', t.above); await leave(scene, 2); return 'card4';
}
