// The loop, the clock, the hands of the player. A scene is an object with update(dt), draw() and optional key(char), act().
import * as view from './view.js';
import * as ui from './ui.js';
import * as audio from './audio.js';
import { settings } from './store.js';
export const game = { scene: null, text: null, facts: null, input: { dir: 0, hide: false, hold: false }, paused: false, upright: false, rate: 1, timers: [], token: 0 };
/** A pause measured by the clock of the game: it stands still while the menu is open, and dies with its scene. */
game.wait = seconds => new Promise(done => game.timers.push({ left: seconds, done }));
game.until = test => new Promise(done => game.timers.push({ test, done }));
game.enter = scene => { game.timers.length = 0; ui.clear(); ui.cast(null); game.scene = scene; game.input.dir = 0; game.input.hide = game.input.hold = false; keys.clear(); held = null; };
const keys = new Set(); let held = null, finger = null, thumb = null, tap = 0;
const LEFT = ['ArrowLeft'], RIGHT = ['ArrowRight'];
function steer() {
  const w = game.scene?.writing, l = LEFT.some(c => keys.has(c)) || !w && keys.has('KeyA'), r = RIGHT.some(c => keys.has(c)) || !w && keys.has('KeyD');
  game.input.dir = l === r ? 0 : l ? -1 : 1;
  if (held && !l && !r) { const s = game.scene, x = held.x, me = s?.sx ? s.sx(s.x) : view.W / 2; game.input.dir = Math.abs(x - me) < 45 ? 0 : Math.sign(x - me); }
  game.input.hold = !!held;
}
addEventListener('keydown', e => {
  if (!game.paused) audio.unlock();
  if (e.key === 'Escape') { game.menu?.(); e.preventDefault(); return; }
  if (e.target instanceof HTMLTextAreaElement) return;
  if (game.paused || e.ctrlKey || e.metaKey || e.altKey && e.key.length > 1) return;
  const onButton = e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement || e.target instanceof HTMLAnchorElement;
  if (e.repeat && onButton && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return; }       // a key held too long is not an answer
  if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '].includes(e.key) && !onButton) e.preventDefault();
  if (!e.repeat && !onButton && (e.key === 'Enter' || e.key === ' ' || e.code === 'KeyE') && ui.advance()) { e.preventDefault(); keys.add('used:' + e.code); return; }
  keys.add(e.code);
  // the space between two words, typed out of habit, does not send anyone into hiding; a held one does
  if ((e.key === ' ' || e.key === 'ArrowDown') && !onButton) { const w = game.scene?.writing && game.scene.wall; if (e.key === ' ' && !e.repeat && w && w.text[w.asked - 1] === ' ' && !game.input.hide) tap = setTimeout(() => { game.input.hide = true; }, 170); else game.input.hide = true; }
  if (!e.repeat && !ui.busy()) {
    if (e.key.length === 1 && e.key !== ' ' && game.scene?.key?.(e.key)) { e.preventDefault(); return; }
    if (!onButton && (e.code === 'KeyE' || e.key === 'Enter')) { if (game.scene?.act?.()) e.preventDefault(); }
  }
  game.scene?.any?.(e);
});
addEventListener('keyup', e => { keys.delete(e.code); keys.delete('used:' + e.code); if (e.key === ' ' || e.key === 'ArrowDown') { clearTimeout(tap); game.input.hide = false; } });
addEventListener('blur', () => { keys.clear(); clearTimeout(tap); held = null; game.input.hide = false; });
const place = game.place = e => { const r = view.canvas.getBoundingClientRect(); return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * view.W, y: (e.clientY - r.top) / r.height * view.H }; };
// also outside the picture: on a phone the thumbs rest on the dark bars beside it
addEventListener('pointerdown', e => {
  if (!game.paused) audio.unlock(); if (game.paused || e.target.closest?.('button,a,input,#panel,dialog,textarea')) return;
  if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
  if (ui.advance()) return; if (ui.busy()) return; held = place(e); finger = e.pointerId; game.scene?.any?.(e);
});
addEventListener('pointermove', e => { if (held && e.pointerId === finger) held = place(e); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === finger) held = null; if (e.pointerId === thumb) game.input.hide = false; });
addEventListener('contextmenu', e => e.preventDefault());
ui.buttons.next.onclick = () => ui.advance();
ui.buttons.act.onclick = () => { game.scene?.act?.(); ui.buttons.act.blur(); };
ui.buttons.hide.addEventListener('pointerdown', e => { game.input.hide = true; thumb = e.pointerId; e.preventDefault(); });
document.addEventListener('visibilitychange', () => { audio.pause(document.hidden || game.paused || game.upright); last = 0; });

/** One slice of time. The tests run several per frame. */
function step(s, dt) {
  steer();
  for (const t of [...game.timers]) { if (t.test ? t.test() : (t.left -= dt) <= 0) { const i = game.timers.indexOf(t); if (i >= 0) { game.timers.splice(i, 1); t.done(); } } if (game.scene !== s) return false; }
  s.update?.(dt); return game.scene === s;
}

let last = 0, slow = 0, frames = 0;
export const stats = { frames: [], quality: 1 };
function tick(now) {
  requestAnimationFrame(tick);
  const raw = last ? (now - last) / 1000 : .016; last = now; const s = game.scene; if (!s || game.paused || game.upright || document.hidden) return;
  const dt = Math.min(.05, raw); s.dt = dt;
  for (let i = 0; i < game.rate; i++) if (!step(s, dt)) return;
  const c = view.ctx; c.setTransform(view.k, 0, 0, view.k, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; s.draw?.();
  frames++; if (stats.frames.push(raw * 1000) > 600) stats.frames.shift();
  slow = raw > .042 && raw < .4 ? slow + 1 : Math.max(0, slow - .5);
  if (slow > 70 && frames > 120) { slow = 0; if (view.slower()) { stats.quality = .75; s.reload?.(); } }
}
export function start() { view.resize(); requestAnimationFrame(tick); }
export function applySettings() { const c = document.documentElement.classList; c.toggle('big', settings.big); c.toggle('calm', settings.calm); c.toggle('contrast', settings.contrast); audio.volume(); }
