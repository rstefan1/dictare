// Loops, single sounds and the three layers of music. Everything stays silent until the first press.
import { settings } from './store.js';
let ctx = null, master = null, room = null, floor = 0;
const buffers = new Map(), loops = new Map();
export function unlock() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ctx = new C(); master = ctx.createGain(); const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -10; limit.ratio.value = 6;
    master.connect(limit).connect(ctx.destination); room = master; volume();
    for (const [name, want] of loops) if (!want.node) startLoop(name, want);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
}
/** Browsers keep a page silent until the first press. */
export const open = () => ctx?.state === 'running';
export function volume() { if (master) master.gain.setTargetAtTime(settings.volume, ctx.currentTime, .05); }
export function pause(on) { if (ctx) (on ? ctx.suspend() : ctx.resume()).catch(() => {}); }
function fetchSound(name) {
  if (!buffers.has(name)) buffers.set(name, fetch(`assets/audio/${name}.mp3`).then(r => { if (!r.ok) throw new Error(name); return r.arrayBuffer(); }).catch(() => null));
  return buffers.get(name);
}
const decoded = new Map();
async function load(name) {
  if (!decoded.has(name)) decoded.set(name, fetchSound(name).then(data => data && ctx.decodeAudioData(data.slice(0))).catch(() => null));
  return decoded.get(name);
}
export const preload = names => names.forEach(fetchSound);
async function startLoop(name, want) {
  const node = { gain: ctx.createGain() }; want.node = node; node.gain.gain.value = 0; node.gain.connect(room);
  const buffer = await load(name); if (!buffer || loops.get(name) !== want) return;
  const s = ctx.createBufferSource(), seconds = Math.floor(buffer.duration - .15);
  s.buffer = buffer; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + seconds; s.playbackRate.value = want.rate; s.connect(node.gain); s.start(0, .1 + (name === 'pulse' ? 0 : Math.random() * seconds)); node.source = s;
  node.gain.gain.setTargetAtTime(want.level, ctx.currentTime, want.fade / 3);
}
const least = name => name === 'drone' ? floor : name === 'strings' ? floor * .5 : 0;
/** The quietest the music may get. The hum alone cannot be heard on small speakers, so the strings stay too. */
export function bed(level) { const before = floor; floor = level; for (const name of ['drone', 'strings']) { const now = loops.get(name)?.level || 0; if (now < least(name) || now === (name === 'drone' ? before : before * .5)) loop(name, 0, 3); } }
/** Set how loud a loop is; a loop that reaches zero is let go. */
export function loop(name, level, fade = 1.5, rate = 1) {
  level = Math.max(level, least(name));
  let want = loops.get(name);
  if (!want) { if (!level) return; want = { level, fade, rate, node: null }; loops.set(name, want); if (ctx) startLoop(name, want); return; }
  if (want.level === level && want.rate === rate) return;
  Object.assign(want, { level, fade, rate });
  const n = want.node; if (!ctx || !n) { if (!level) loops.delete(name); return; }
  n.gain.gain.setTargetAtTime(level, ctx.currentTime, Math.max(.01, fade / 3)); if (n.source) n.source.playbackRate.setTargetAtTime(rate, ctx.currentTime, .4);
  if (!level) { loops.delete(name); setTimeout(() => { try { n.source?.stop(); } catch { /* never started */ } n.gain.disconnect(); }, fade * 1000 + 400); }
}
export async function play(name, { level = 1, pan = 0, rate = 1, from = 0, last = 0 } = {}) {
  if (!ctx || ctx.state === 'suspended' && !document.hidden && !navigator.userActivation?.hasBeenActive) return null;
  const asked = ctx.currentTime, buffer = await load(name); if (!buffer || ctx.currentTime - asked > .6) return null;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffer; s.playbackRate.value = rate; g.gain.value = level;
  let out = g; if (pan && ctx.createStereoPanner) { out = ctx.createStereoPanner(); out.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(out); }
  s.connect(g); out.connect(room); s.start(0, from);
  if (last) { g.gain.setTargetAtTime(0, ctx.currentTime + last, .25); s.stop(ctx.currentTime + last + 1.4); }
  return { stop(fade = .08) { g.gain.setTargetAtTime(0, ctx.currentTime, fade / 3); try { s.stop(ctx.currentTime + fade + .1); } catch { /* over */ } } };
}
/** Decode ahead of a scene, so that a sound that matters is never late. */
export const ready = names => ctx ? Promise.all(names.map(load)) : preload(names);
/** Tension from 0 to 1: a low hum, then strings, then a heartbeat that quickens. */
export function music(tension, fade = 2.5) {
  loop('drone', tension > 0 ? .30 + .50 * tension : 0, fade);
  loop('strings', tension > .08 ? .08 + (tension - .08) * .95 : 0, fade);
  loop('pulse', tension > .40 ? .1 + (tension - .35) * 1.6 : 0, Math.min(fade, 1.2), .86 + Math.max(0, tension - .45) * .85);
}
export function hush(fade = .12) { for (const name of [...loops.keys()]) loop(name, 0, fade); }
export const pick = (name, n) => name + (1 + Math.floor(Math.random() * n));
