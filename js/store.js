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
export function save() { try { localStorage.setItem(KEY, JSON.stringify({ settings, run })); } catch { /* private window: play on without saving */ } }
/** The hidden record of what the player did. It is only shown in the last chapter. */
export function note(what, detail = null) { if (!run) return; run.file.push(detail === null ? { what } : { what, detail }); save(); }
export function clear() { run = null; save(); }
