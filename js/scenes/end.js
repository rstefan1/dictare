// The first and the last page.
import { layer, shade, W, H, ctx, plate, glow } from '../view.js';
import { layout, chalk } from '../hand.js';
import * as ui from '../ui.js';
import * as audio from '../audio.js';
import { game } from '../game.js';
import { run, save, fresh, note, settings } from '../store.js';
import { Room } from './home.js';

export async function cover(play) {
  const t = game.text.start, img = await layer('room_evening'), scene = new Room(img); scene.candle = [1104, 594]; scene.zoom = 1.18; const title = layout(game.text.title, { slant: 2, a: 2, r: 0, t: 2 }, 92, { x: 150, y: 430, seed: 4 }); let count = 0, part = 0;
  const paint = document.createElement('canvas'); paint.width = 1300; paint.height = 700; const g = paint.getContext('2d');
  scene.onTick = dt => { if (count >= title.length) return; part += dt * (settings.calm ? 9 : 3.6); if (part >= 1) { chalk(g, title[count++]); part = 0; } };
  scene.behind = () => { const v = ctx.createLinearGradient(0, 0, W, 0); v.addColorStop(0, 'rgba(4,4,6,.94)'); v.addColorStop(.5, 'rgba(4,4,6,.66)'); v.addColorStop(1, 'rgba(4,4,6,.12)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); ctx.drawImage(paint, 0, 0); if (count < title.length && part > 0) chalk(ctx, title[count], part); };
  game.enter(scene); audio.hush(1);
  return new Promise(done => ui.openPanel(p => {
    p.append(ui.el('h1', game.text.title, 'unseen'), ui.el('p', t.place, 'place')); const box = ui.el('div', '', 'buttons');
    const go = (label, cls, fn) => { const b = ui.el('button', label, cls); b.onclick = () => { audio.unlock(); fn(); }; box.append(b); return b; };
    const saved = run && run.scene && run.scene !== 'opening' && run.scene !== 'end';
    if (saved) go(t.resume, 'main', () => { ui.closePanel(); done(run.scene); }); go(saved ? t.again : t.begin, saved ? '' : 'main', () => { fresh(); ask(done); }); go(t.settings, '', () => game.menu()); go(game.text.credits.open, '', () => { ui.closePanel(); done('credits'); });
    go(t.language, '', async () => { await game.language(settings.lang === 'en' ? 'ro' : 'en'); done('cover'); }).lang = settings.lang === 'en' ? 'ro' : 'en';
    p.append(box);
  }, 'cover'));
}
function ask(done) {
  const q = game.text.poll; ui.openPanel(p => { p.append(ui.el('p', q.before, 'place'), ui.el('p', q.ask, 'lead')); const box = ui.el('div', '', 'buttons'); for (const [id, text] of Object.entries(q.answers)) { const b = ui.el('button', text); b.onclick = () => { run.before = id; save(); ui.closePanel(); done('opening'); }; box.append(b); } p.append(box, ui.el('p', q.private, 'small')); }, 'cover');
}
export async function end() {
  const t = game.text.end, q = game.text.poll, scene = { update() {}, draw() { ctx.fillStyle = '#08080a'; ctx.fillRect(0, 0, W, H); } }; game.enter(scene); audio.hush(3);
  return new Promise(done => ui.openPanel(p => {
    p.append(ui.el('p', q.ask, 'lead')); if (run.before) { const a = ui.el('p', '', 'answers'); a.append(ui.el('span', q.first), ' ', ui.el('b', q.answers[run.before]), ' ', ui.el('span', q.now), ' ', ui.el('b', q.answers[run.after])); p.append(a); }
    const box = ui.el('div', '', 'buttons'), again = ui.el('button', t.replay, 'main'), home = ui.el('button', t.home), more = ui.el('button', game.text.credits.open); again.onclick = () => { fresh(); done('opening'); }; home.onclick = () => done('cover'); more.onclick = () => done('credits'); box.append(again, home, more); p.append(box);
  }, 'end'));
}
/** What is invented, what is real, and whose recordings are heard. */
export async function credits() {
  const t = game.text.credits, sounds = await fetch('assets/audio/CREDITS.md').then(r => r.text()), scene = { update() {}, draw() { ctx.fillStyle = '#08080a'; ctx.fillRect(0, 0, W, H); } }; game.enter(scene); const names = new Set(); for (const m of sounds.matchAll(/\[([^\]]+)\]\((https:[^)]+)\), ([^,|<]+), (CC[^|<]+?)(?= \||<)/g)) names.add(`${game.text.quotes.join(m[1])}, ${m[3]}, ${m[4].trim()}`);
  return new Promise(done => ui.openPanel(p => { p.append(ui.el('h2', t.title), ui.el('p', t.invented), ui.el('p', t.sound)); const list = ui.el('ul', '', 'sounds'); for (const n of names) list.append(ui.el('li', n)); const back = ui.el('button', t.back, 'main'); back.onclick = () => done('cover'); p.append(list, back); }, 'end long'));
}
