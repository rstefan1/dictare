// The first and the last page.
import { layer, shade, W, H, ctx, plate, glow } from '../view.js';
import { layout, chalk } from '../hand.js';
import * as ui from '../ui.js';
import * as audio from '../audio.js';
import { game } from '../game.js';
import { run, save, fresh, note, settings } from '../store.js';
import { Room } from './home.js';

export async function cover(play) {
  const t = game.text.start, img = await layer('room_evening'), scene = new Room(img); scene.candle = [1121, 505]; scene.zoom = 1.18; const title = layout(game.text.title, { slant: 2, a: 2, r: 0, t: 2 }, 92, { x: 150, y: 430, seed: 4 }); let count = 0, part = 0;
  const paint = document.createElement('canvas'); paint.width = 1300; paint.height = 700; const g = paint.getContext('2d');
  scene.onTick = dt => { if (count >= title.length) return; part += dt * (settings.calm ? 9 : 3.6); if (part >= 1) { chalk(g, title[count++]); part = 0; } };
  scene.behind = () => { const v = ctx.createLinearGradient(0, 0, W, 0); v.addColorStop(0, 'rgba(4,4,6,.94)'); v.addColorStop(.5, 'rgba(4,4,6,.66)'); v.addColorStop(1, 'rgba(4,4,6,.12)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); ctx.drawImage(paint, 0, 0); if (count < title.length && part > 0) chalk(ctx, title[count], part); };
  game.enter(scene); audio.hush(1);
  return new Promise(done => ui.openPanel(p => {
    p.append(ui.el('h1', game.text.title, 'unseen'), ui.el('p', t.place, 'place')); const box = ui.el('div', '', 'buttons');
    const go = (label, cls, fn) => { const b = ui.el('button', label, cls); b.onclick = () => { audio.unlock(); fn(); }; box.append(b); return b; };
    const saved = run && run.scene && run.scene !== 'home' && run.scene !== 'end';
    if (saved) go(t.resume, 'main', () => { ui.closePanel(); done(run.scene); }); go(saved ? t.again : t.begin, saved ? '' : 'main', () => { fresh(); ask(done); }); go(t.settings, '', () => game.menu());
    p.append(box, ui.el('p', t.note, 'small'), ui.el('p', t.sound, 'small'));
  }, 'cover'));
}
function ask(done) {
  const q = game.text.question; ui.openPanel(p => { p.append(ui.el('p', q.before, 'place'), ui.el('p', q.ask, 'lead')); const box = ui.el('div', '', 'buttons'); for (const [id, text] of Object.entries(q.answers)) { const b = ui.el('button', text); b.onclick = () => { run.before = id; save(); ui.closePanel(); done('home'); }; box.append(b); } p.append(box, ui.el('p', q.private, 'small')); }, 'cover');
}
export async function end() {
  const t = game.text.end, q = game.text.question, f = game.facts.creta, scene = { update() {}, draw() { ctx.fillStyle = '#08080a'; ctx.fillRect(0, 0, W, H); } }; game.enter(scene); audio.hush(3);
  await game.wait(.6);
  await new Promise(done => ui.openPanel(p => { p.append(ui.el('p', q.after, 'place'), ui.el('p', q.ask, 'lead')); const box = ui.el('div', '', 'buttons'); for (const [id, text] of Object.entries(q.answers)) { const b = ui.el('button', text); b.onclick = () => { run.after = id; save(); done(); }; box.append(b); } p.append(box); }, 'cover'));
  return new Promise(done => ui.openPanel(p => {
    p.append(ui.el('p', t.title, 'place')); if (run.before) { const a = ui.el('p', '', 'answers'); a.append(ui.el('span', q.first), ' ', ui.el('b', q.answers[run.before]), ' ', ui.el('span', q.now), ' ', ui.el('b', q.answers[run.after])); p.append(a); }
    p.append(ui.el('h2', t.myth), ui.el('p', f.myth, 'myth'), ui.el('h2', t.fact)); for (const x of f.facts) p.append(fact(x, t)); const small = fact(f.article, t); small.className = 'small'; p.append(small);
    const box = ui.el('div', '', 'buttons'), again = ui.el('button', t.replay, 'main'), home = ui.el('button', t.home); again.onclick = () => { fresh(); done('home'); }; home.onclick = () => done('cover'); box.append(again, home); p.append(box);
  }, 'end'));
}
function fact(x, t) { const p = ui.el('p', x.text + ' '), a = ui.el('a', `${t.source}: ${x.source}`); a.href = x.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; p.append(a); return p; }
