// The small charcoal signs that stand beside the names, so that a voice is known before the name is read.
const COAL = '#17161a', RED = '#b3161b';
const SIGNS = {
  radu(p) { p.line([[24, 45], [13, 25], [17, 5], [31, 5], [35, 25], [24, 45]]); p.line([[24, 44], [24, 27]]); p.ring(24, 23, 3); p.line([[14, 34], [20, 31], [18, 37], [30, 33]], COAL, 2.4); },     // a broken nib
  teacher(p) { p.line([[9, 39], [36, 9]], RED, 7); p.line([[9, 39], [5, 44]], COAL, 3); p.line([[34, 7], [40, 13]], COAL, 3); p.line([[14, 45], [42, 43]], RED, 2.6); },                               // the red pen
  principal(p) { p.hatch([[17, 4], [31, 4], [31, 13], [27, 17], [27, 27], [21, 27], [21, 17], [17, 13]]); p.hatch([[8, 28], [40, 28], [40, 37], [8, 37]]); p.line([[6, 43], [42, 43]], RED, 3.4); },    // the stamp
  mother(p) { p.line([[8, 8], [40, 8], [40, 40], [8, 40], [8, 8]]); p.line([[8, 24], [24, 40]]); p.line([[13, 13], [35, 13], [35, 34]], COAL, 1.6); p.hatch([[8, 25], [23, 40], [8, 40]]); },         // a handkerchief
  grandfather(p) { p.line([[5, 16], [43, 16], [43, 41], [5, 41], [5, 16]]); p.ring(33, 28, 6); p.line([[29, 16], [40, 3]], COAL, 2); for (const y of [22, 28, 34]) p.line([[10, y], [23, y]], COAL, 2.2); }, // the radio
  man(p) { p.hatch([[12, 31], [14, 16], [18, 11], [25, 13], [31, 10], [35, 16], [36, 31]]); p.hatch([[1, 29], [10, 31], [38, 31], [47, 28], [43, 35], [30, 38], [15, 38], [5, 35]]); p.line([[13, 28], [35, 28]], '#ddd6c4', 1.6); },                                              // the hat
};
SIGNS.officer = SIGNS.man;
export function sign(id) {
  if (!SIGNS[id]) return null; const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 96; g.scale(2, 2); g.lineCap = g.lineJoin = 'round';
  let s = id.length * 97 + id.charCodeAt(0); const off = a => { s = (s * 16807) % 2147483647; return (s / 2147483647 - .5) * a; };
  const line = (points, colour = COAL, width = 3) => { g.strokeStyle = colour; for (const [a, w] of [[.85, .75], [.5, .5], [.4, .4]]) { g.globalAlpha = a; g.lineWidth = width * w; g.beginPath(); points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x + off(1.8), y + off(1.8))); g.stroke(); } g.globalAlpha = 1; };
  SIGNS[id]({ line, ring: (x, y, r) => line(Array.from({ length: 13 }, (_, i) => [x + Math.cos(i / 12 * 6.283) * r, y + Math.sin(i / 12 * 6.283) * r]), COAL, 2.4),
    hatch(points) { g.save(); g.beginPath(); points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.clip(); g.fillStyle = COAL; g.globalAlpha = .62; g.fill(); for (let i = -48; i < 48; i += 3) line([[i, 48], [i + 48, 0]], COAL, 2.4); g.restore(); line([...points, points[0]], COAL, 2.4); } });
  return c;
}
