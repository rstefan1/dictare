// Today: the reading room, the file, the note with the small circles. Then the last minute.
import { H, ctx, image, shade } from '../view.js';
import { Page } from '../page.js';
import { layout, ink, HANDS } from '../hand.js';
import { Wall } from '../street.js';
import { enter, press, leave } from './place.js';
import { title, dark, scribble } from './title.js';
import { feet } from './taken.js';
import { WINDOW } from './night.js';
import * as ui from '../ui.js';
import * as audio from '../audio.js';
import { game } from '../game.js';
import { run, save, note } from '../store.js';

/** A line of handwriting, as a picture for the page. */
function script(text, hand, { size = 27, colour = '#1b1a22', width = 900, seed = 5 } = {}) {
  const glyphs = layout(text, hand, size, { x: 18, y: size * 2.6, width: width - 40, line: 3.2, seed }), c = document.createElement('canvas'); c.width = width; c.height = Math.ceil(size * (2.6 + 1.2 + glyphs.at(-1).row * 3.2)); const g = c.getContext('2d'); glyphs.forEach(q => ink(g, q, 1, colour)); c.className = 'script'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', text); return c;
}
/** A photograph taken from far away. */
async function photo(name, wall) {
  const img = await image('photo_' + name), c = document.createElement('canvas'); c.width = 960; c.height = 540; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 960, 540); if (wall) { g.scale(.5, .5); g.transform(...WINDOW); g.globalAlpha = .8; g.drawImage(new Wall(wall.text, { x: -1.8, y: 2.18, z: 1.55, size: 40 }, wall.count || wall.text.length).canvas, 0, 0); } c.className = 'photo'; c.setAttribute('aria-hidden', 'true'); return c;
}
export async function file() {
  await title(8); const t = game.text.file, p = t.pages, pick = run.pick, scene = await enter('archive'); audio.ready(['page', 'watch', 'shutter', 'cloth', 'stamp', 'theme_low']); audio.loop('room', .16, 3); scene.goal = 1.14; scene.at = [.47, .6]; scene.pace = .07; await game.wait(1.8); await ui.tell(t.intro);
  pick.guess = await ui.choose(Object.entries(t.guess).map(([id, text]) => ({ id, text })), t.ask); note('guess', pick.guess); audio.play('cloth', { level: .5 }); await press(scene, t.open); audio.music(.08, 4);
  const ownSheet = pick.sheet === 'little' ? game.text.man.little : pick.sheet === 'refuse' ? game.text.man.refuse : 'Matei', wall = run.walls.square || { text: game.text.question.wall }, letter = pick.letter || 'blank', sheet = pick.sheet || 'little', blame = pick.blame || 'none', told = pick.told || 'nobody';
  const pages = [
    { ...p.cover, cover: true }, { ...p.dictation, script: [game.text.dictation.lines[1].text, run.hand] }, { ...p.yard, photo: 'yard' },
    { ...p.vote, photo: 'class', lines: [...p.vote.lines, p.vote[pick.box || 'silent'], p.vote.hand] }, { ...p.queue, photo: 'queue' },
    { ...p.letter, script: [game.text.letter.own, run.hand], lines: [...p.letter.lines, p.letter[letter], p.letter.article] }, { ...p.home, photo: 'home' }, p.edith, { ...p.office, script: [ownSheet, run.hand, 32], lines: [p.office[sheet]] },
    { ...p.walls, photo: 'wall', wall }, { ...p.confession, script: [`${game.text.question.third} ${blame === 'none' ? '' : game.text.question.blame[blame]}`.trim(), run.hand], lines: [...p.confession.lines, p.confession[blame]] },
    { ...p.note, script: [t.note, HANDS.radu], blue: true, margin: true, beside: sheet === 'sign' ? game.text.man.printed : null }, { ...p.circle, lines: [p.circle[told], p.circle.all] }, { ...p.last, end: true }
  ];
  scene.behind = () => shade(.55);
  for (const [i, q] of pages.entries()) {
    const shot = q.photo ? await photo(q.photo, q.wall) : null; audio.play('page', { level: .5 }); if (shot) { game.wait(.35).then(() => audio.play('shutter', { level: .5, last: .9 })); audio.play('watch', { level: .62 }); }
    await new Promise(done => ui.openPanel(box => {
      const leaf = ui.el('article', '', 'leaf' + (q.cover ? ' covered' : '')); leaf.append(ui.el('span', t.copy, 'copy'), ui.el('span', `${t.page} ${i + 1}`, 'number'), ui.el('h3', q.title)); if (shot) leaf.append(shot); if (q.script) leaf.append(script(q.script[0], q.script[1], { size: q.script[2], colour: q.blue ? '#2b3f6b' : '#1b1a22' }));
      if (q.margin) { const m = script(p.note.margin, HANDS.officer, { size: 24, colour: '#b3161b', width: 420 }); m.classList.add('margin'); leaf.append(m); } if (q.beside) leaf.append(ui.el('p', q.beside, 'typed'), script('Matei', run.hand, { size: 30, width: 420 })); for (const l of q.lines || []) leaf.append(ui.el('p', l)); if (q.end) leaf.classList.add('final');
      const on = ui.el('button', q.end ? game.text.advance : t.turn, 'main'); on.onclick = done; box.append(leaf, on);
    }, 'dossier'));
    if (q.margin) { ui.closePanel(); audio.music(0, 1); scene.behind = null; const again = scene.page = new Page({ x: 330, y: 150, w: 1260, h: 560, top: 210, left: 130, size: 34, gap: 118, ruled: false, tilt: .012, seed: 5 }); scene.sheetIn = 1; again.write(t.note, HANDS.radu, { own: false, speed: 9999, colour: '#2b3f6b' }); await game.wait(.5); await ui.say('', t.rings); await ui.say('', `${t.guessed} ${t.guess[pick.guess]}.`); audio.play('theme_low', { level: .5 }); await ui.tell(t.wrote); scene.page = null; scene.sheetIn = 0; scene.behind = () => shade(.55); audio.music(.08, 3); }
  }
  ui.closePanel(); await leave(scene); return 'last';
}
export async function last() {
  const t = game.text.last, scene = await enter('archive'); audio.ready(['stamp', 'elevator', 'stairs', 'page', 'nib1', 'nib2']); scene.zoom = scene.goal = 1.14; scene.at = [.47, .6]; audio.loop('room', .14, 3); await game.wait(1.2);
  // a free sheet: what is written here is kept nowhere
  const fresh = () => new Page({ x: 300, y: 40, w: 1320, h: 590, top: 130, left: 120, size: 31, gap: 96, seed: 21 }); scene.page = fresh(); await game.wait(.8); let text = '';
  await new Promise(done => ui.openPanel(p => {
    const area = document.createElement('textarea'), small = ui.el('p', t.small, 'small'), on = ui.el('button', t.done, 'main'), label = ui.el('label', t.ask, 'lead'); area.id = 'free'; label.htmlFor = 'free'; area.maxLength = 140; area.rows = 2; area.autocomplete = 'off'; area.spellcheck = false;
    area.oninput = () => { text = area.value.replace(/\s+/g, ' '); const q = fresh(); if (text.trim()) { layout(text, run.hand, q.size, { x: q.left, y: q.top, width: q.w - q.left - 70, line: q.gap / q.size, seed: 21 }).filter(g => g.row < 6).forEach(g => ink(q.g, g)); audio.play(audio.pick('nib', 4), { level: .6 }); } scene.page = q; };
    on.onclick = () => { area.blur(); ui.closePanel(); done(); }; p.append(label, area, small, on);
  }, 'write')); await game.wait(1.6); audio.hush(.1); audio.play('stamp', { level: 1 });
  const g = scene.page.g; g.save(); g.translate(660, 400); g.rotate(-.10); g.strokeStyle = g.fillStyle = 'rgba(179,22,27,.86)'; g.lineWidth = 9; g.strokeRect(-560, -78, 1120, 156); g.font = 'bold 43px "Courier New", "Liberation Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; const words = t.stamp.split(' '), half = Math.ceil(words.length / 2); g.fillText(words.slice(0, half).join(' '), 0, -30); g.fillText(words.slice(half).join(' '), 0, 32); g.restore(); await game.wait(1.2); await ui.say('', t.stamp); scene.away = true; text = ''; await game.wait(.8); scene.page = null;
  const f = async build => new Promise(done => ui.openPanel(p => build(p, done), 'end'));
  await f((p, done) => { p.append(ui.el('h2', t.real)); for (const x of t.people) p.append(ui.el('p', x)); const on = ui.el('button', t.next, 'main'); on.onclick = done; p.append(on); });
  const q = game.text.poll; scene.black = scene.fade = 1; await f((p, done) => { p.className = 'cover'; p.append(ui.el('p', q.after, 'place'), ui.el('p', q.ask, 'lead')); const box = ui.el('div', '', 'buttons'); for (const [id, label] of Object.entries(q.answers)) { const on = ui.el('button', label); on.onclick = () => { run.after = id; save(); done(); }; box.append(on); } p.append(box); }); ui.closePanel(); await game.wait(1);
  // the line of light under the door; someone comes, and stands there
  const door = await enter('door'); audio.loop('drone', .28, 2); door.at = [.5, .8]; door.zoom = 1.1; door.goal = 1.36; door.pace = .06; let at = 420; door.paint = () => { ctx.save(); const [x0] = door.spot(824, 0), [x1] = door.spot(1096, 0); ctx.beginPath(); ctx.rect(x0, 0, x1 - x0, H); ctx.clip(); feet(door, at); ctx.restore(); }; await game.wait(1.2); ui.flash(t.silence, 'story', 4200); await game.wait(3); audio.play('stairs', { level: .4, last: 2.2 }); door.onTick = dt => { at = Math.max(0, at - 150 * dt); }; await game.until(() => at === 0); audio.hush(.2); await game.wait(2.6); const end = dark(); game.enter(end); await game.wait(.6); await scribble(end, game.text.title, { size: 120, y: 600, speed: 5 }); await game.wait(2.6); return 'end';
}
