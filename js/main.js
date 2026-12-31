import { game, start, applySettings, stats } from './game.js';
import * as ui from './ui.js';
import * as audio from './audio.js';
import { settings, run, save } from './store.js';
import { home, dawn } from './scenes/home.js';
import { fence, school, square, morning } from './scenes/night.js';
import { classroom } from './scenes/class.js';
import { cover, end } from './scenes/end.js';
import { image, release } from './view.js';

const SCENES = { cover, home, fence, school, square, dawn, morning, class: classroom, end };
const PICTURES = { home: ['room_alone', 'room_evening'], fence: ['fence_far', 'fence_near', 'fence_front', 'fig_walk', 'fig_run', 'fig_idle', 'fig_write', 'fig_hide'], school: ['school_far', 'school_near', 'school_front', 'fig_guard'], square: ['square_far', 'square_near', 'square_front', 'window', 'fig_man', 'fig_manaway'], dawn: ['room_dawn'], morning: ['morning_far', 'morning_near', 'fig_pal', 'fig_palstill'], class: ['class'] };
const ORDER = Object.keys(PICTURES);
const json = path => fetch(path).then(r => r.json());
const loading = document.querySelector('#loading');
async function play(name) {
  while (true) {
    if (run && name !== 'cover') { run.scene = name; save(); }
    const slow = setTimeout(() => { loading.hidden = false; }, 350);
    if (PICTURES[name]) await Promise.all(PICTURES[name].map(image));
    clearTimeout(slow); loading.hidden = true;
    PICTURES[ORDER[ORDER.indexOf(name) + 1]]?.forEach(p => image(p).catch(() => {}));       // the next place arrives while this one is played
    const at = ++game.token, next = await SCENES[name](); if (at !== game.token) return; name = next;
  }
}
game.menu = () => {
  if (game.paused) { closeMenu(); return; }
  const t = game.text.menu, box = document.querySelector('#menu'); game.paused = true; audio.pause(true); box.textContent = ''; box.append(ui.el('h2', game.scene && run?.scene && !document.querySelector('#panel.cover') ? t.title : t.open));
  const vol = ui.el('label', t.volume), r = document.createElement('input'); r.type = 'range'; r.min = 0; r.max = 100; r.value = settings.volume * 100; r.oninput = () => { settings.volume = r.value / 100; change(); }; vol.append(r); box.append(vol);
  for (const key of ['big', 'calm', 'contrast']) { const l = ui.el('label', t[key]), c = document.createElement('input'); c.type = 'checkbox'; c.checked = settings[key]; c.onchange = () => { settings[key] = c.checked; change(); }; l.append(c); box.append(l); }
  const row = ui.el('div', '', 'buttons'), back = ui.el('button', t.close, 'main'), out = ui.el('button', t.exit); back.onclick = closeMenu; out.onclick = () => { closeMenu(); audio.hush(.5); play('cover'); }; row.append(back, out); box.append(row); box.showModal(); back.focus();
};
const change = () => { applySettings(); save(); };
function closeMenu() { document.querySelector('#menu').close(); game.paused = false; audio.pause(false); }
document.querySelector('#menu').addEventListener('cancel', e => { e.preventDefault(); closeMenu(); });
document.querySelector('#gear').onclick = () => { audio.unlock(); game.menu(); };
if (location.hostname === 'localhost') Object.assign(window, { game, stats, play, run: () => run });      // for the tests
[game.text, game.facts] = await Promise.all([json('content/creta.json'), json('content/facts.json')]);
ui.setText(game.text); document.querySelector('#rotate').textContent = game.text.menu.rotate; loading.textContent = game.text.menu.loading; document.querySelector('#gear').setAttribute('aria-label', game.text.menu.open);
applySettings(); start();
const wanted = location.hostname === 'localhost' && new URLSearchParams(location.search).get('scene');
if (wanted) { const { fresh } = await import('./store.js'); if (!run || !new URLSearchParams(location.search).has('keep')) { const r = fresh(); r.words = ['bread', 'heat', 'light', 'fear', 'lies']; if (['dawn', 'morning', 'class', 'end'].includes(wanted)) { r.walls = { fence: { id: 'heat', text: 'Vrem căldură!', count: 13 }, school: { id: 'fear', text: 'Nu mai vrem frică!', count: 18 }, square: { id: 'freedom', text: 'Vrem libertate!', count: 15 } }; r.before = 'yes'; } } }
play(wanted || 'cover');
