// The dictation given to the whole school, and the moment when the letters on the paper meet the letters on the wall.
import { W, H, ctx, layer, shade, clamp, ease, lerp } from '../view.js';
import { Page, paperGrain } from '../page.js';
import { layout, chalk, ink } from '../hand.js';
import { Room } from './home.js';
import { watched } from './night.js';
import * as ui from '../ui.js';
import * as audio from '../audio.js';
import { game } from '../game.js';
import { run, save, note } from '../store.js';

export async function classroom() {
  const t = game.text.class, scene = new Room(await layer('class')); game.enter(scene); scene.voices({ teacher: [845, 520, -360], pupil: [130, 660] }); audio.ready(['stamp', 'watch', 'page', 'hit', 'theme_low', 'door_far', 'passer', 'nib1', 'nib2', 'nib3', 'nib4']);
  audio.music(.16, 4); audio.loop('room', .22, 3); audio.loop('clock', .22, 3); scene.zoom = 1.03; await game.wait(1.2); audio.play('door_far', { level: .4 }); await ui.tell(t.intro); await ui.talk(t.talk);
  const way = await ui.choose([{ id: 'same', text: t.choices.same }, { id: 'other', text: t.choices.other }], t.hand); note('dictation', way);
  const mine = run.hand, other = way === 'other' ? { slant: (mine.slant + 2) % 3, a: mine.a, r: mine.r, t: mine.t } : mine;
  const page = scene.page = new Page({ y: 90, h: 800, top: 190, gap: 100, tilt: .008, seed: 5 }); audio.play('page', { level: .5 }); let shadow = 0, goal = 0, slipped = false, idle = 0, warned = 0;
  scene.above = () => { // someone stands between you and the light
    shadow += (goal - shadow) * Math.min(1, scene.dt * 1.1); if (shadow < .01) return; const g = ctx.createLinearGradient(W, 0, W * (.95 - shadow * .75), H * .2); g.addColorStop(0, `rgba(4,4,6,${.9 * shadow})`); g.addColorStop(.62, `rgba(4,4,6,${.66 * shadow})`); g.addColorStop(1, 'rgba(4,4,6,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = .8 * shadow; ctx.drawImage(standing, W * (.42 + .10 * (1 - shadow)), H * .06, W * .66, H * 1.02); ctx.globalAlpha = 1;
  };
  scene.onGlyph = g => { idle = 0; if (!slipped && way === 'other' && page.now?.own && 'art'.includes(g.base) && g.index > 8) { slipped = true; audio.play('watch', { level: .4 }); ui.flash(t.slip, 'thought', 5200); } };
  scene.onTick = dt => { if (page.now?.own && goal && !ui.busy()) { idle += dt; if (idle > 7 && warned < 2) { idle = 0; warned++; ui.flash(t.write, 'alarm', 2200); audio.play('stamp', { level: .25 }); } } };
  await game.wait(.8); await page.write(t.head, other, { own: false, speed: 22 }); page.row += .35; await game.wait(.3);
  const dictate = async text => { const p = page.write(text, other); ui.typing(text, page.asked); await p; ui.typing(null); };
  const a = run.walls.fence?.id || 'bread', b = run.walls.square?.id || 'freedom'; let told = false, second = false;
  const onGlyph = scene.onGlyph; scene.onGlyph = g => { onGlyph(g); if (!told && !second && g.index > 24) { told = true; audio.music(.4, 2); ui.flash(t.echo, 'thought', 3600); } };
  await dictate(t.first[a]); await game.wait(.4); audio.loop('clock', 0, .3); const steps = audio.play('passer', { level: .55, rate: .82 }); await ui.say('', t.steps); (await steps)?.stop(.3);
  goal = 1; audio.music(.7, 1); audio.play('breath', { level: .35 }); ui.flash(t.behind, 'alarm', 3000); await game.wait(1.2); second = true; await dictate(t.second[b]); await game.wait(.6);
  run.sheet = { way }; save(); audio.play('page', { level: .5 }); scene.away = true; audio.music(.4, 2); await ui.tell(t.last); audio.play('theme_low', { level: .4 }); scene.fade = 1; audio.hush(2); await game.wait(1.7); return 'card6';
}
/** The shadow of a man in a hat. Drawn very small, so that it comes out soft when enlarged. */
const standing = (() => {
  const c = document.createElement('canvas'); c.width = 80; c.height = 70; const g = c.getContext('2d'); g.fillStyle = '#040406'; g.translate(40, 0); g.rotate(-.07);
  for (const [a, w] of [[.18, 3], [.24, 1.5], [.42, 0]]) { g.globalAlpha = a; for (const [x, y, rx, ry] of [[0, 17, 9.5, 9], [0, 19, 19, 2.6], [0, 24, 7.5, 9], [1, 62, 25, 30]]) { g.beginPath(); g.ellipse(x, y, rx + w, ry + w, 0, 0, 7); g.fill(); } }
  return c;
})();
/** The letters from the paper slide over the letters from the wall. */
export async function match(t, before) {
  before.fade = 1; audio.hush(.5); await game.wait(1.7);
  const text = ['fence', 'school', 'square'].map(n => run.walls[n]).filter(Boolean).map(w => w.text.slice(0, w.count)).join(' ').toLowerCase().replace(/[ăâ]/g, 'a').replace(/ț/g, 't'), letters = ['a', 'r', 't'].filter(c => text.includes(c)), size = 190;
  const wall = document.createElement('canvas'); wall.width = 960; wall.height = 1080; const g = wall.getContext('2d'); g.fillStyle = '#17171a'; g.fillRect(0, 0, 960, 1080); g.globalAlpha = .5; g.fillStyle = g.createPattern(paperGrain(), 'repeat'); g.fillRect(0, 0, 960, 1080);
  const paper = document.createElement('canvas'); paper.width = 960; paper.height = 1080; const q = paper.getContext('2d'); q.fillStyle = '#d6cfbd'; q.fillRect(0, 0, 960, 1080); q.fillStyle = q.createPattern(paperGrain(), 'repeat'); q.fillRect(0, 0, 960, 1080);
  const scene = { time: 0, black: 1, fade: 0, slide: 0, goal: 0, letter: null, update(dt) { this.time += dt; this.black = clamp(this.black + (this.fade - this.black) * dt * 3); this.slide += clamp(this.goal - this.slide, -dt * 3, dt / 1.5); }, any: null,
    draw() {
      ctx.drawImage(wall, 0, 0); ctx.drawImage(paper, 960, 0); const e = ease(clamp(this.slide)); if (this.letter) {
        const { on, off, red, w } = this.letter, y = 640, met = clamp((this.slide - .93) / .07); ctx.drawImage(on, 180 - w / 2 + 480 * e, y - 600); const x = 1140 - w / 2 - 480 * e; ctx.globalAlpha = 1 - met; ctx.drawImage(off, x, y - 600); ctx.globalAlpha = met; if (met) ctx.drawImage(red, x, y - 600); ctx.globalAlpha = 1;
      }
      const v = ctx.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 1150); v.addColorStop(0, 'rgba(3,3,5,0)'); v.addColorStop(1, 'rgba(3,3,5,.92)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); shade(this.black);
    } };
  game.enter(scene); audio.loop('drone', .22, 2); await game.wait(1);
  for (const c of letters) {
    const make = draw => { const cv = document.createElement('canvas'); cv.width = 1000; cv.height = 1000; const p = cv.getContext('2d'); p.translate(300, 600); const [gl] = layout(c, run.hand, size, { seed: 2 }); draw(p, gl); return [cv, gl.width]; };
    const [on, w] = make((p, gl) => chalk(p, gl)), [off] = make((p, gl) => ink(p, gl)), [red] = make((p, gl) => ink(p, gl, 1, '#b3161b'));
    Object.assign(scene, { letter: { on, off, red, w }, slide: 0, goal: 0 }); ui.flash(t.press, 'hint', 60000);
    await new Promise(done => { scene.any = e => { if (e.key && ['Tab', 'Shift', 'Escape'].includes(e.key)) return; scene.any = null; done(); }; });
    ui.clear(); scene.goal = 1; audio.play('page', { level: .35 }); await game.wait(1.45); watched('letter'); audio.play('stamp', { level: .8 }); ui.flash(`${t.match} ${game.text.quotes.join(c)}.`, 'word', 2200); await game.wait(2.1);
  }
  scene.fade = 1; await game.wait(1.2);
}
