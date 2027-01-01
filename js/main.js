import { game, start, applySettings, stats } from './game.js';
import * as ui from './ui.js';
import * as audio from './audio.js';
import { settings, run, save } from './store.js';
import { home, dawn } from './scenes/home.js';
import { fence, school, square, morning } from './scenes/night.js';
import { classroom } from './scenes/class.js';
import { cover, end, credits } from './scenes/end.js';
import { card } from './scenes/facts.js';
import { opening, dictation, yard, vote } from './scenes/first.js';
import { queue, bread, article, letter, office } from './scenes/cold.js';
import { radio, search, supper } from './scenes/flat.js';
import { empty, man, nothing } from './scenes/friend.js';
import { lift, coat, question, meeting, desk } from './scenes/taken.js';
import { file, last } from './scenes/file.js';
import { image, turn } from './view.js';

const SCENES = {
  cover, credits, opening, dictation, yard, card1: card('dictarea', 'vote'), vote, card2: card('vot', 'queue'), queue, bread, article, letter, office, card3: card('frig', 'radio'), radio, search, supper, card4: card('volum', 'empty', true),
  empty, man, nothing, card5: card('birou', 'home'), home, fence, school, square, dawn, morning, class: classroom, card6: card('creta', 'lift'), lift, coat, question, meeting, desk, card7: card('ultima', 'file'), file, last, end
};
const PICTURES = {
  opening: ['room_alone'], dictation: ['class1'], yard: ['yard'], vote: ['class1', 'class1_hands'], queue: ['coada', 'queue'], bread: ['bread_board', 'loaf'], article: ['class3'], letter: ['room_alone'], office: ['office'],
  radio: ['living_night', 'door'], search: ['living_a', 'living_b'], supper: ['living_top'], empty: ['class5', 'class5_alone'], man: ['office_man'], nothing: ['room_evening', 'door_father'],
  home: ['room_alone', 'room_evening'], fence: ['fence_far', 'fence_near', 'fence_front', 'fig_walk', 'fig_run', 'fig_idle', 'fig_write', 'fig_hide'], school: ['school_far', 'school_near', 'school_front', 'fig_guard'], square: ['square_far', 'square_near', 'square_front', 'window', 'fig_man', 'fig_manaway'], dawn: ['room_dawn'], morning: ['morning_far', 'morning_near', 'fig_pal', 'fig_palstill'], class: ['class'],
  lift: ['room_alone', 'door'], coat: ['door_open'], question: ['question'], meeting: ['meeting', 'meeting_hands'], desk: ['class7'], file: ['archive', 'photo_yard', 'photo_class', 'photo_queue', 'photo_home', 'photo_wall'], last: ['archive', 'door']
};
const ORDER = Object.keys(PICTURES), LATE = ['lift', 'coat', 'question', 'meeting', 'desk', 'card7', 'file', 'last', 'end'];
const json = path => fetch(path).then(r => r.json());
const loading = document.querySelector('#loading');
/** A scene that is played again starts with the fear and the record it had the first time. */
function begin(name) {
  const m = run.mark; if (m?.scene === name) { run.fear = m.fear; run.file.length = Math.min(run.file.length, m.file); } else run.mark = { scene: name, fear: run.fear, file: run.file.length }; run.scene = name;
}
async function play(name) {
  while (true) {
    const at = ++game.token; turn(); audio.bed(LATE.includes(name) ? .2 : name === 'opening' ? .16 : name === 'cover' || name === 'credits' ? .22 : .09);
    if (run && name !== 'cover' && name !== 'credits') { begin(name); save(); }
    const slow = setTimeout(() => { loading.hidden = false; }, 350);
    for (let ok = false; !ok && PICTURES[name];) { try { await Promise.all(PICTURES[name].map(image)); ok = true; } catch { await new Promise(done => setTimeout(done, 1500)); if (at !== game.token) break; } }       // the network may come back
    clearTimeout(slow); if (at !== game.token) return; loading.hidden = true;
    PICTURES[ORDER[ORDER.indexOf(name) + 1]]?.forEach(p => image(p).catch(() => {}));       // the next place arrives while this one is played
    const next = await SCENES[name](); if (at !== game.token) return; name = next;
  }
}
game.menu = () => {
  if (game.paused) { closeMenu(); return; }
  const t = game.text.menu, box = document.querySelector('#menu'); game.paused = true; audio.pause(true); box.textContent = ''; box.append(ui.el('h2', game.scene && run?.scene && !document.querySelector('#panel.cover') ? t.title : t.open));
  const vol = ui.el('label', t.volume), r = document.createElement('input'); r.type = 'range'; r.min = 0; r.max = 100; r.value = settings.volume * 100; r.oninput = () => { settings.volume = r.value / 100; change(); }; vol.append(r); box.append(vol);
  for (const key of ['big', 'calm', 'contrast']) { const l = ui.el('label', t[key]), c = document.createElement('input'); c.type = 'checkbox'; c.checked = settings[key]; c.onchange = () => { settings[key] = c.checked; change(); }; l.append(c); box.append(l); }
  const row = ui.el('div', '', 'buttons'), back = ui.el('button', t.close, 'main'), out = ui.el('button', t.exit); back.onclick = closeMenu; out.onclick = () => { closeMenu(); audio.hush(.5); play('cover'); }; row.append(back, out); box.append(row); box.showModal(); back.focus();
};
// a phone held upright: the picture would be too small, so everything stands still until it is turned
const upright = matchMedia('(orientation: portrait) and (max-width: 700px) and (pointer: coarse)');
function turned() { game.upright = upright.matches; document.documentElement.classList.toggle('upright', game.upright); document.querySelector('#stage').inert = game.upright; audio.pause(game.upright || game.paused || document.hidden); }
upright.addEventListener('change', turned); turned();
for (const n of ['pointerdown', 'keydown']) addEventListener(n, e => { if (game.upright) e.stopImmediatePropagation(); }, true);
const change = () => { applySettings(); save(); };
function closeMenu() { document.querySelector('#menu').close(); game.paused = false; audio.pause(game.upright); document.activeElement?.blur?.(); document.querySelector('#choices:not([hidden]) button:not(:disabled), #panel:not([hidden]) button')?.focus({ preventScroll: true }); }
document.querySelector('#menu').addEventListener('cancel', e => { e.preventDefault(); closeMenu(); });
document.querySelector('#gear').onclick = () => { audio.unlock(); game.menu(); };
if (location.hostname === 'localhost') Object.assign(window, { game, stats, play, run: () => run });      // for the tests
/** Load every text of the game in one language. What is already on the walls is translated too. */
game.language = async lang => {
  const [wallText, story, facts] = await Promise.all(['creta', 'story', 'facts'].map(n => json(`content/${lang}/${n}.json`))); game.text = { ...wallText, ...story }; game.facts = facts; settings.lang = lang;
  for (const [place, w] of Object.entries(run?.walls || {})) { const text = game.text[place].slogans[w.id], whole = w.count >= w.text.length; w.count = whole ? text.length : Math.min(w.count, text.length); w.text = text; }
  const t = game.text.menu; document.documentElement.lang = lang; document.title = game.text.title; ui.setText(game.text); document.querySelector('#rotate').textContent = t.rotate; loading.textContent = t.loading; document.querySelector('#gear').setAttribute('aria-label', t.open); save();
};
const asked = new URLSearchParams(location.search).get('lang'); await game.language(['ro', 'en'].includes(asked) ? asked : settings.lang === 'en' ? 'en' : 'ro');
applySettings(); start();
const wanted = location.hostname === 'localhost' && new URLSearchParams(location.search).get('scene');
if (wanted) { const { fresh } = await import('./store.js'); if (!run || !new URLSearchParams(location.search).has('keep')) { const r = fresh(), late = Object.keys(SCENES).indexOf(wanted); r.before = 'yes'; r.words = ['bread', 'heat', 'light', 'fear', 'lies']; if (late > 5) Object.assign(r.pick, { vote: 'edith', box: 'me', letter: 'signed', told: 'radu', sheet: 'little', blame: 'none' }); if (late > Object.keys(SCENES).indexOf('square')) r.walls = Object.fromEntries([['fence', 'heat'], ['school', 'fear'], ['square', 'freedom']].map(([k, id]) => { const text = game.text[k].slogans[id]; return [k, { id, text, count: text.length }]; })); } }
play(wanted || 'cover');
