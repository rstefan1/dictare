// Everything that is read or pressed is HTML above the drawing, so it stays sharp and reachable by keyboard.
import { smudge, signature } from './voice.js';
const $ = s => document.querySelector(s);
const caption = $('#caption'), who = $('#who'), line = $('#line'), choices = $('#choices'), strip = $('#strip'), act = $('#act'), hide = $('#hide'), whispers = $('#whispers'), panel = $('#panel'), next = $('#next'), tail = $('#tail'), stage = $('#stage');
let T = null, waiting = null, timer = 0;
export const setText = text => { T = text; next.textContent = T.advance; };
// ---------- who speaks ----------
let places = null, spot = null, talking = null, aim = 0; const met = new Set();
/** Where the people of a scene stand, in the picture: { radu: [x, y, how far aside the words stand] }, or [] for someone who is not seen; at() tells where that is on the screen. */
export function cast(people, at) { places = people; spot = at; }
/** The point of the picture where the one who speaks stands. */
export const speaker = () => talking && places?.[talking]?.length > 1 ? places[talking].slice(0, 2) : null;
const known = name => name && places && Object.keys(T.cast).find(id => T.cast[id] === name);
function hush() { caption.hidden = tail.hidden = true; talking = null; }
/** The words stand near the speaker, Matei's always more to the right, and a line of chalk goes from the name to the one who speaks. */
function stand(still = false) {
  if (!talking) return; const W = stage.clientWidth, H = stage.clientHeight, right = (next.hidden ? W * .97 : next.offsetLeft - W * .015), mine = talking === 'matei', w = caption.offsetWidth, at = speaker() && spot(...speaker()), [x, y] = at ? at.map(v => v * W / 1920) : [W / 2, 0];
  const lean = at && places[talking][2] || 0, to = mine || lean ? right : Math.min(right, W * .74), want = x + lean * W / 1920 - w / 2, left = still ? caption.offsetLeft : Math.max(W * .03, Math.min(Math.max(W * (mine ? .3 : .03), want), to - w)); if (!still) caption.style.left = left + 'px'; aim = x + y;
  const top = caption.offsetTop, low = top + caption.offsetHeight, up = y < top, name = who.firstElementChild, mid = left + name.offsetLeft + name.offsetWidth / 2, from = up ? [mid, top + H * .004] : [mid, low + H * .01];
  tail.hidden = false; smudge(tail, [left, top, w, low - top], from, at && (up ? y < top - H * .06 : y > low + H * .06) ? [x, y] : null, H / 768);
}
addEventListener('resize', () => stand());
/** The picture moves slowly; the line moves with it. */
export function follow() { const at = speaker() && spot(...speaker()); if (!at) return; if (Math.abs((at[0] + at[1]) * stage.clientWidth / 1920 - aim) > 3) stand(true); }
function show(name, text, kind) {
  const id = kind === 'speech' && known(name); talking = id || null; tail.hidden = true; caption.style.left = ''; who.textContent = id ? '' : name || '';
  if (id) {
    kind = 'speech voice'; const own = signature(id, name, parseFloat(getComputedStyle(stage).fontSize)); if (own) who.append(own, el('span', name, 'unseen')); else who.append(el('b', name, 'typed'));
    if (id === 'matei' && !met.has(id)) who.append(el('i', `(${T.you})`)); met.add(id);
  }
  line.textContent = text; caption.className = kind; caption.hidden = false; caption.style.animation = 'none'; void caption.offsetWidth; caption.style.animation = ''; }
/** A line that waits for the reader. */
export function say(name, text, kind = name ? 'speech' : 'story') {
  clearTimeout(timer); show(name, text, kind); next.hidden = false; stand();
  return new Promise(done => { const since = performance.now(); waiting = () => { if (performance.now() - since < 260) return; waiting = null; next.hidden = true; hush(); done(); }; });
}
/** Something thought, that the hero no longer dares to say: it crosses itself out. */
export const struck = text => say('', text, 'thought struck');
export async function talk(lines) { for (const [name, text] of lines) await say(name, text); }
export async function tell(lines) { for (const text of [].concat(lines)) await say('', text); }
/** A line that leaves by itself, for moments when the hands are busy. */
export function flash(text, kind = 'story', ms = 1700 + text.length * 62) {
  if (waiting) return; clearTimeout(timer); show('', text, kind); next.hidden = true; timer = setTimeout(() => { if (!waiting) hush(); }, ms);
}
export const advance = () => { if (!waiting) return false; waiting(); return true; };
export const busy = () => !!waiting || !choices.hidden || !panel.hidden;
/** Lines at the top of the picture, when what matters is on the floor. */
export const high = on => { document.querySelector('#stage').classList.toggle('high', on); };
export function clear() { high(false); clearTimeout(timer); waiting = null; hush(); caption.hidden = choices.hidden = strip.hidden = act.hidden = hide.hidden = panel.hidden = true; next.hidden = true; whispers.textContent = ''; panel.className = ''; }
/** Options: [{ id, text, cut }]. A cut option was thought, but can no longer be said. */
export function choose(options, thought = '', kind = '') {
  clearTimeout(timer); if (thought) { show('', thought, 'thought'); next.hidden = true; } else hush();
  choices.textContent = ''; choices.className = kind; choices.hidden = false;
  return new Promise(done => {
    options.forEach((o, i) => {
      const b = document.createElement('button'); b.textContent = o.text; b.className = 'choice'; b.style.setProperty('--i', i);
      if (o.cut) { b.classList.add('cut'); b.disabled = true; } else b.onclick = () => { choices.hidden = true; hush(); done(o.id); };
      if (o.draw) { b.textContent = ''; b.append(o.draw); b.setAttribute('aria-label', o.text); }
      choices.append(b);
    });
    choices.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
  });
}
export function typing(text, count) {
  if (text === null) { strip.hidden = true; return; }
  strip.hidden = false; strip.innerHTML = '';
  const a = document.createElement('b'), n = document.createElement('u'), z = document.createElement('span'); a.textContent = text.slice(0, count); n.textContent = text.slice(count, count + 1); z.textContent = text.slice(count + 1); strip.append(a, n, z);
}
/** A short note at the top of the picture. */
export function status(text) { strip.hidden = !text; strip.textContent = text || ''; }
export function button(which, label, key) { const b = which === 'act' ? act : hide; if (!label) { b.hidden = true; return; } if (b.dataset.label !== label) { b.dataset.label = label; b.innerHTML = ''; const k = document.createElement('kbd'); k.textContent = key; b.append(k, label); } b.hidden = false; }
/** Words overheard in the street, placed where they come from. x and y are parts of the picture, 0 to 1. */
export function whisper(text, x, y, ms = 1500 + text.length * 70, name = '') {
  const p = document.createElement('p'); if (name) p.append(el('b', name)); p.append(text); p.style.left = Math.max(17, Math.min(83, x * 100)) + '%'; p.style.top = y * 100 + '%'; whispers.append(p);
  // words never cover words: a new line goes under the ones that are still there
  const box = stage.getBoundingClientRect(); for (const q of [...whispers.children].filter(q => q !== p && !q.classList.contains('gone')).map(q => q.getBoundingClientRect()).sort((a, b) => a.top - b.top)) { const r = p.getBoundingClientRect(); if (r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom) p.style.top = q.bottom - box.top + r.height + 2 + 'px'; }
  setTimeout(() => p.classList.add('gone'), ms); setTimeout(() => p.remove(), ms + 700); return ms;
}
/** The words that are still in the air fade, because the ear has turned to others. */
export const fade = () => { for (const p of whispers.children) p.classList.add('gone'); };
export const quiet = () => { whispers.textContent = ''; };
export function openPanel(build, kind = '') { panel.textContent = ''; panel.className = kind; build(panel); panel.hidden = false; panel.scrollTop = 0; panel.querySelector('button,input')?.focus({ preventScroll: true }); }
export function closePanel() { panel.hidden = true; panel.className = ''; }
export function el(tag, text, cls) { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }
export const buttons = { act, hide, next };
