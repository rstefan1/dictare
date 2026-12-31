// The black page between chapters: a title that writes itself, and later the card with what people say today and what is known.
import { W, H, ctx, shade } from '../view.js';
import { layout, chalk } from '../hand.js';
import * as ui from '../ui.js';
import * as audio from '../audio.js';
import { game } from '../game.js';
import { run, settings } from '../store.js';

export const dark = () => ({ time: 0, update(dt) { this.time += dt; this.onTick?.(dt); }, draw() { ctx.fillStyle = '#08080a'; ctx.fillRect(0, 0, W, H); this.behind?.(); } });
/** Chalk that writes itself in the dark. Returns a promise for the last letter. */
export function scribble(scene, text, { size = 86, y = 560, hand = run.hand, speed = 9 } = {}) {
  const probe = layout(text, hand, size), end = probe.at(-1), glyphs = layout(text, hand, size, { x: (W - end.x - end.width) / 2, y, seed: 4 }), paint = document.createElement('canvas'); paint.width = W; paint.height = H; const g = paint.getContext('2d'); let count = 0, part = 0;
  scene.behind = () => { ctx.drawImage(paint, 0, 0); if (count < glyphs.length && part > 0) chalk(ctx, glyphs[count], part); };
  return new Promise(done => { scene.onTick = dt => { if (count >= glyphs.length) return; part += dt * (settings.calm ? 30 : speed); while (part >= 1 && count < glyphs.length) { chalk(g, glyphs[count]); if (glyphs[count].char !== ' ' && count % 2 === 0) audio.play(audio.pick('chalk', 5), { level: .22 }); count++; part -= 1; } if (count >= glyphs.length) done(); }; });
}
export async function title(n) {
  const t = game.text.chapters[n], scene = dark(); game.enter(scene); audio.music(.12, 3); await game.wait(.7); const written = scribble(scene, t.title); ui.flash(t.when, 'when', 60000); await written; await game.wait(1.7); ui.clear(); scene.onTick = null; const old = scene.behind; let out = 0; scene.behind = () => { old(); shade(out); }; scene.onTick = dt => { out = Math.min(1, out + dt * 1.6); }; await game.wait(.7);
}
export const card = (fact, next, pause) => async () => {
  const t = game.text.card, f = game.facts[fact], scene = dark(); game.enter(scene); audio.hush(2.5); await game.wait(.8); audio.play('theme_low', { level: .3 });
  return new Promise(done => ui.openPanel(p => {
    p.append(ui.el('h2', t.myth), ui.el('p', f.myth, 'myth'), ui.el('h2', t.fact)); for (const x of f.facts) p.append(ui.el('p', x, 'fact')); const box = ui.el('div', '', 'buttons'), on = ui.el('button', t.next, 'main'); on.onclick = () => { ui.closePanel(); done(next); }; box.append(on);
    if (pause) { const stop = ui.el('button', t.stop); stop.onclick = () => { run.scene = next; done('cover'); }; box.append(stop); p.append(ui.el('p', t.pause, 'small')); } p.append(box);
  }, 'card'));
};
