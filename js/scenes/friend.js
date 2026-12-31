// September 1985: the empty desk, the sheet about Radu, and the word that is left at home.
import { layer } from '../view.js';
import { Page } from '../page.js';
import { enter, dictate, leave, away } from './place.js';
import { title } from './title.js';
import { watched } from './night.js';
import * as ui from '../ui.js';
import * as audio from '../audio.js';
import { game } from '../game.js';
import { run, note, save } from '../store.js';

export async function empty() {
  await title(5); const t = game.text.empty, scene = await enter('class5', { over: 'class5_alone' }); scene.voices({ matei: [830, 640], radu: [1062, 640], teacher: [1150, 440, 330], pupil: [250, 560] }); audio.ready(['door', 'door_far', 'walk', 'clock', 'pen']); audio.loop('room', .16, 3); audio.loop('clock', .16, 3); audio.music(.18, 4); scene.goal = 1.2; scene.at = [.49, .55]; scene.pace = .12; await game.wait(1.7); await ui.tell(t.intro); await ui.talk(t.roll); await ui.say('', t.skip);
  // every question crosses itself out; one word is left
  await ui.choose([...t.ask.map((text, i) => ({ id: i, text, cut: true })), { id: 'here', text: t.here, said: true }]); note('edith', 'silent'); audio.loop('clock', .3, 1); await game.wait(.5);
  audio.play('door_far', { level: .5 }); await ui.say('', t.called[0]); scene.mixTo = 1; audio.play('walk', { level: .3, last: 1.6 }); await game.wait(2); await ui.say('', t.called[1]); audio.play('door', { level: .5 }); scene.mixTo = 0; await game.wait(1.6); await ui.say('', t.back); await ui.talk(t.talk); audio.play('door_far', { level: .5 }); audio.music(.4, 1); await ui.talk(t.mine); await leave(scene); return 'man';
}
export async function man() {
  const t = game.text.man, scene = await enter('office_man'); scene.voices({ matei: [530, 520], principal: [962, 540], man: [1510, 300] }); audio.ready(['watch', 'page', 'nib1', 'nib2', 'nib3', 'nib4', 'stamp', 'clock', 'hit']); audio.loop('clock', .36, 2); audio.loop('drone', .22, 3); scene.goal = 1.14; scene.at = [.55, .55]; scene.pace = .06; await game.wait(1.2); watched('office'); await game.wait(1.4); await ui.talk(t.talk);
  scene.page = new Page({ x: 330, y: 130, w: 1260, h: 660, top: 200, left: 150, gap: 116, size: 32, seed: 9 }); audio.play('page', { level: .6 }); const g = scene.page.g; g.save(); g.font = '34px "Courier New", "Liberation Mono", monospace'; g.fillStyle = '#26242a'; g.fillText(t.printed, 118, 120, 1090); g.restore(); await game.wait(1); await ui.say('', t.ready);
  const id = run.pick.sheet = await ui.choose(['sign', 'little', 'refuse'].map(k => ({ id: k, text: t.choices[k] }))); if (id === 'sign') run.fear++; note('sheet', id); const p = scene.page;
  if (id === 'little') await dictate(scene, t.little, run.hand); if (id === 'refuse') { await ui.talk(t.answers.refuse); await dictate(scene, t.refuse, run.hand); } p.row = Math.max(p.row, 2); p.left = 760; await dictate(scene, t.name, run.hand); audio.play('stamp', { level: .5 }); await game.wait(.9); if (id !== 'refuse') await ui.talk(t.answers[id]);
  audio.play('page', { level: .6 }); await away(scene); await ui.say('', t.took); await ui.talk(t.home); save(); await leave(scene); return 'nothing';
}
export async function nothing() {
  const t = game.text.nothing, scene = await enter('room_evening', { candle: [1104, 594] }); scene.voices({ matei: [962, 620], mother: [1489, 440] }); audio.ready(['door', 'clock', 'cloth', 'watch']); audio.loop('room', .2, 3); audio.loop('candles', .14, 3); await game.wait(1.5); await ui.talk(t.ask); await ui.choose([...t.cut.map((text, i) => ({ id: i, text, cut: true })), { id: 'no', text: t.say }]); await ui.say('Matei', t.say);
  scene.fade = 1; await game.wait(1.6); scene.img = await layer('door_father'); scene.candle = null; audio.loop('candles', 0, .5); audio.play('door', { level: .4 }); audio.loop('clock', .3, 1); scene.zoom = 1.02; scene.goal = 1.13; scene.at = [.62, .6]; scene.pace = .1; scene.fade = 0; await game.wait(1.8); await ui.tell(t.father); audio.play('cloth', { level: .5 }); await ui.say('', t.chalk); await leave(scene); return 'card5';
}
