// Progress and settings stay in this browser. The game works without them too.
const KEY = 'dictare.v2';
let memory = {};
try { memory = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { memory = {}; }
export const settings = Object.assign({ volume: .8, big: false, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, contrast: false, lang: 'ro' }, memory.settings);
export let run = memory.run || null;
export function fresh() {
  run = { scene: 'opening', pick: {}, hand: { slant: 1, a: 0, r: 0, t: 0 }, words: [], walls: {}, fear: 0, before: null, after: null, file: [] };
  save(); return run;
}
/** The scenes with which the chapters begin. */
export const CHAPTERS = ['opening', 'vote', 'queue', 'radio', 'empty', 'home', 'lift', 'file'];
/** Go to a chapter (0 to 7). What was not played before it gets the plainest answers; slogans is the text of the three walls. */
export function skipTo(n, slogans) {
  if (!run) fresh(); const plain = [{}, { vote: 'edith', box: 'me' }, { letter: 'signed' }, { told: 'radu' }, { sheet: 'little' }, {}, { blame: 'none' }];
  run.pick = { ...Object.assign({}, ...plain.slice(0, n)), ...run.pick }; run.scene = CHAPTERS[n]; run.mark = null;
  if (n > 5) for (const [place, id] of [['fence', 'bread'], ['school', 'fear'], ['square', 'freedom']]) if (!run.walls[place]?.count) run.walls[place] = { id, text: slogans[place][id], count: slogans[place][id].length };
  save();
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify({ settings, run })); } catch { /* private window: play on without saving */ } }
/** The hidden record of what the player did. It is only shown in the last chapter. */
export function note(what, detail = null) { if (!run) return; run.file.push(detail === null ? { what } : { what, detail }); save(); }
export function clear() { run = null; save(); }
