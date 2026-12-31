// The opening, the first dictation and the vote with paper ballots.
import { W, H, ctx, layer, glow, shade } from '../view.js';
import { Page } from '../page.js';
import { layout, chalk, ink, HANDS } from '../hand.js';
import { chooseHand } from './home.js';
import { enter, dictate, press, leave, away } from './place.js';
import { title, dark } from './title.js';
import { watched } from './night.js';
import * as ui from '../ui.js';
import * as audio from '../audio.js';
import { game } from '../game.js';
import { run, save, note } from '../store.js';

/** A hand writes at night. The lift. Silence. The door. */
export async function opening() {
  const t = game.text.opening, scene = await enter('room_alone', { candle: [1104, 594] }); audio.ready(['nib1', 'nib2', 'nib3', 'nib4', 'elevator', 'stairs', 'knock', 'hit']); audio.loop('room', .22, 2); audio.loop('candles', .14, 2); scene.goal = 1.12; await game.wait(1.8);
  scene.page = new Page({ y: 130, h: 760, top: 210, size: 34, gap: 110 }); await game.wait(1.1); const line = scene.page.write(t.note, run.hand, { own: false, speed: 5.2 }); await game.wait(1.4); const up = scene.time; audio.play('elevator', { level: .62, from: 3.4, soft: 1 }); ui.flash(t.lift, 'story', 4200); audio.music(.3, 6); await line; await game.until(() => scene.time - up > 4.55);        // the lift stops 4.6 s later
  // every sound that matters is also written: with the sound off, this must not look like a game that has stopped
  ui.flash(t.stop, 'alarm', 1900); audio.loop('room', 0, .2); audio.loop('candles', .05, .4); await game.wait(1.7); audio.play('stairs', { level: .55, last: 1.6 }); ui.flash(t.steps, 'alarm', 2200); await game.wait(2.2); audio.hush(.15); await game.wait(.9); scene.lit = .35; audio.play('knock', { level: 1 }); ui.flash(t.knock, 'alarm', 1500); await game.wait(1.5); scene.black = scene.fade = 1; await game.wait(.6); await ui.say('', t.ago); return 'dictation';
}
export async function dictation() {
  await title(1); const t = game.text.dictation, scene = await enter('class1'); scene.voices({ matei: [830, 620], radu: [1062, 620], teacher: [826, 430, -330] }); audio.ready(['nib1', 'nib2', 'nib3', 'nib4', 'page', 'key', 'watch', 'wood']);
  audio.loop('room', .12, 3); audio.loop('murmur', .10, 3); await game.wait(1.4); await ui.tell(t.intro); await chooseHand(t, scene); await away(scene);
  await ui.talk(t.nib); await press(scene, t.give); audio.play('wood', { level: .3, last: .5 }); await ui.talk(t.given);
  // the margin of the notebook: Radu asks, the player answers
  scene.page = new Page({ x: 460, y: 170, w: 1000, h: 640, top: 190, left: 120, size: 36, gap: 118 }); await game.wait(.7); const asked = scene.page.write(t.radu, HANDS.radu, { own: false, speed: 9, colour: '#2b3f6b' }); ui.flash(t.margin, 'story', 9000); await asked; await game.wait(.8);
  scene.page.row += .25; const answer = dictate(scene, t.reply, run.hand); await game.wait(.2); ui.flash(t.hint, 'story', 9000); await answer; await game.wait(.9); await away(scene);
  audio.loop('murmur', 0, .6); await ui.talk(t.quiet);
  scene.page = new Page({ y: 110, h: 780, top: 170, gap: 96 }); await game.wait(.7); await scene.page.write(t.head, run.hand, { own: false, speed: 18 });
  for (const l of t.lines.slice(0, 2)) { if (l.own) await dictate(scene, l.text, run.hand); else await scene.page.write(l.text, run.hand, { own: false, speed: 22 }); await game.wait(.4); }
  if (t.spelling) await ui.say('', t.spelling); await ui.say('Matei', t.ask); audio.loop('room', 0, .15); await game.wait(1.6); ui.flash(t.silence, 'story', 2600); await game.wait(3.1); await ui.talk(t.answer); audio.loop('room', .12, 2); await scene.page.write(t.lines[2].text, run.hand, { own: false, speed: 26 }); await game.wait(.9);
  audio.play('page', { level: .5 }); await away(scene); scene.goal = 1.10; scene.at = [.82, .5]; await ui.say('', t.collect[0]); audio.play('key', { level: .8 }); await ui.say('', t.collect[1]); watched('sheets'); await game.wait(1); await leave(scene); return 'yard';
}
export async function yard() {
  const t = game.text.yard, scene = await enter('yard'); scene.voices({ matei: [800, 620], radu: [957, 610] }); audio.ready(['watch', 'newspaper']); audio.loop('night', .16, 3); scene.goal = 1.08; scene.at = [.45, .5]; await game.wait(1.6); await ui.talk(t.talk);
  scene.at = [.70, .49]; scene.pace = .5; scene.goal = 2.1; await game.wait(1); audio.loop('night', .05, 1); audio.play('newspaper', { level: .35 }); watched('fence'); await game.wait(.9); await ui.say('', t.man); await leave(scene); return 'card1';
}

// the raised hands, in the order in which they go up: [x, y, size of the piece]; Edith and the player come last
const HANDS_UP = [[1059, 447, 80], [1465, 448, 90], [561, 446, 90], [1773, 495, 120], [953, 456, 80], [1365, 448, 90], [658, 447, 90], [1457, 465, 100], [446, 493, 120], [1075, 465, 90], [578, 464, 100], [1581, 466, 100], [182, 548, 230], [1607, 495, 120], [457, 464, 100], [1102, 494, 110], [288, 492, 120], [1134, 551, 230]];
export async function vote() {
  await title(2); const t = game.text.vote, scene = await enter('class1'), up = await layer('class1_hands'), pick = run.pick; scene.over = up; scene.voices({ matei: [830, 620], radu: [1062, 620], principal: [1520, 450, t.from.principal] }); audio.ready(['claps', 'door', 'cloth', 'clock', 'page', 'stamp', 'chalk1', 'chalk2', 'chalk3']); audio.loop('room', .12, 3); audio.loop('murmur', .08, 3);
  await game.wait(1.3); await ui.say('', t.intro); await ui.talk(t.talk);
  pick.vote = await ui.choose([{ id: 'edith', text: `${t.edith}: ${t.why.edith}` }, { id: 'sorin', text: `${t.sorin}: ${t.why.sorin}` }], t.pick);
  const ballot = () => new Page({ x: 560, y: 300, w: 800, h: 430, ruled: false, top: 250, left: 190, size: 62, tilt: -.03, seed: 7 });
  scene.page = ballot(); await game.wait(.6); const own = dictate(scene, t[pick.vote], run.hand); ui.flash(t.write, 'story', 5000); await own; await game.wait(.7); audio.play('page', { level: .4 }); await away(scene); await ui.say('', t.box);
  // whose ballot is it? only the handwriting tells
  const cards = [['radu', t.edith, HANDS.radu], ['sorin', t.sorin, HANDS.sorin], ['me', t[pick.vote], run.hand]];
  for (const [who, name, hand] of cards) {
    scene.page = ballot(); scene.page.tilt = who === 'sorin' ? .04 : -.02; audio.play('page', { level: .35 }); await scene.page.write(name, hand, { own: false, speed: 200, colour: who === 'radu' ? '#2b3f6b' : '#1b1a22' }); await game.wait(.6); scene.page.y = 110;
    while (true) { const said = await ui.choose(Object.entries(t.names).map(([id, text]) => ({ id, text })), t.whose, 'row-low'); if (said === who) break; await ui.say('', t.wrong[who]); } await ui.say('', t.right[who]); await away(scene);
  }
  await ui.say('', t.learned);
  // the result, on the blackboard
  const board = document.createElement('canvas'); board.width = W; board.height = H; const g = board.getContext('2d'); scene.paint = () => { const [x, y] = scene.spot(0, 0); ctx.drawImage(board, x, y, W * scene.seen, H * scene.seen); };
  for (const [i, line] of [`${t.edith} 19`, `${t.sorin} 15`].entries()) for (const [n, q] of layout(line, HANDS.teacher, 20, { x: 960, y: 375 + i * 70, seed: 3 }).entries()) { chalk(g, q); if (n % 3 === 0) audio.play(audio.pick('chalk', 3), { level: .3 }); await game.wait(.09); }
  audio.play('claps', { level: .8 }).then(c => { scene.claps = c; }); await ui.say('', t.result); scene.claps?.stop(.06); audio.loop('murmur', 0, .1); audio.loop('room', 0, .1); audio.play('door', { level: .8 }); audio.music(.3, 1); await game.wait(.9); await ui.say('', t.door); await ui.talk(t.who);
  pick.box = await ui.choose([{ id: 'me', text: t.choices.me, said: true }, { id: 'silent', text: t.choices.silent }]); if (pick.box === 'silent') run.fear++; note('box', pick.box); await ui.talk(t.answers[pick.box]);
  audio.play('cloth', { level: .5 }); scene.paint = null; await ui.talk(t.order); audio.music(0, .3); audio.loop('clock', .5, .4); let gap = .55;
  for (const [x, y, w] of HANDS_UP) { audio.play('cloth', { level: .32, rate: .9 + Math.random() * .3 }); scene.show(up, x, y, w, w * 1.9); await game.wait(gap); gap = Math.max(.22, gap * .9); }
  await game.wait(1.4); audio.play('cloth', { level: .5 }); scene.show(up, 940, 494, 130, 240); ui.flash(t.edithHand); await game.wait(2.6);
  // nothing moves until the player raises a hand too
  let raised = false; const mine = press(scene, t.raise).then(() => { raised = true; }); (async () => { for (const line of t.wait) { await game.wait(4.5); if (raised) return; ui.flash(line, 'alarm', 4000); audio.loop('clock', .8, 2); } audio.music(.55, 8); })(); scene.goal = 1.09; await mine; ui.flash('', 'hint', 1);
  audio.play('cloth', { level: .9 }); scene.show(up, 896, 550, 230, 437); scene.mixTo = 1; note('hand'); await game.wait(1.3); audio.loop('clock', .3, 1); await ui.talk(t.all); audio.play('door', { level: .6 }); await ui.say('', t.taken); scene.goal = 1.16; scene.at = [.44, .62]; await ui.struck(t.struck); save(); await leave(scene); return 'card2';
}
