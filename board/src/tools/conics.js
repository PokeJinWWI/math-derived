// Building conics from their distances. A moving point keeps one rule about its distances, and the curve it leaves behind
// is an ellipse (the two distances add up to 2a), a hyperbola (they differ by 2a) or a parabola (they are equal).
import { drawGraph } from '../graph.js';
export const KINDS = { ellipse: { name: 'Ellipse', icon: 'ellipse', dims: { a: 5, c: 4 } }, parabola: { name: 'Parabola', icon: 'parabola', dims: { p: 1 } }, hyperbola: { name: 'Hyperbola', icon: 'hyperbola', dims: { a: 2, c: 3 } } };
export const start = (kind = 'ellipse') => ({ type: 'tool', tool: 'conic', kind, dims: { ...KINDS[kind].dims }, t: 0, w: 620, h: 500 });
const range = (kind, k) => (k === 'p' ? ['p', 1, 0.5, 2.5, 0.1] : kind === 'ellipse' ? (k === 'a' ? ['a', 5, 1, 5, 0.1] : ['c', 4, 0, 4.8, 0.1]) : k === 'a' ? ['a', 2, 0.5, 5, 0.1] : ['c', 3, 0.7, 6, 0.1]);
export const dims = (c) => Object.fromEntries(Object.keys(KINDS[c.kind].dims).map((k) => [k, range(c.kind, k)]));
/** Keep the foci inside an ellipse and outside a hyperbola, by moving the other slider along. k: the one being changed. */
export function fix(c, k) { const d = { ...c.dims }, s = c.kind === 'ellipse' ? 1 : -1, r = (v) => +v.toFixed(2); if (c.kind === 'parabola' || (d.a - d.c) * s >= 0.2 - 1e-9) return d; if (k === 'a') d.c = r(d.a - 0.2 * s); else d.a = r(d.c + 0.2 * s); return d; }
const tall = ({ a, c }) => Math.min(4.6, Math.sqrt((c * c - a * a) * ((7.2 / a) ** 2 - 1))), VIEW = { ellipse: { cx: 0, cy: 0 }, hyperbola: { cx: 0, cy: 0 }, parabola: { cx: 0, cy: 3 } };
const wide = ({ p }) => Math.min(7, Math.sqrt(4 * p * 7.6));
/** The moving point at moment t. A hyperbola draws its right branch in the first half and its left branch in the second. */
export function point({ kind, dims: d, t }) {
  if (kind === 'ellipse') { const q = 2 * Math.PI * t; return [d.a * Math.cos(q), Math.sqrt(d.a ** 2 - d.c ** 2) * Math.sin(q)]; }
  if (kind === 'parabola') { const x = wide(d) * (2 * t - 1); return [x, (x * x) / (4 * d.p)]; }
  const right = t <= 0.5, u = right ? 4 * t - 1 : 4 * t - 3, y = -u * tall(d) * (right ? 1 : -1); return [(right ? 1 : -1) * d.a * Math.sqrt(1 + (y * y) / (d.c ** 2 - d.a ** 2)), y];
}
/** The two distances: to each focus, or to the focus and the directrix. */
export function distances(c) { const [x, y] = point(c), { c: f, p } = c.dims; return c.kind === 'parabola' ? [Math.hypot(x, y - p), y + p] : [Math.hypot(x + f, y), Math.hypot(x - f, y)]; }
const num = (v) => String(+(+v).toFixed(2)), over = (v, sq) => (num(sq) === '1' ? v : `\\frac{${v}}{${num(sq)}}`);
export function conclusion({ kind, dims: d }) {
  if (kind === 'parabola') return ['An equal distance to the focus and to the directrix makes a parabola.', `$x^2 = 4py$, so $x^2 = ${num(4 * d.p) === '1' ? '' : num(4 * d.p)}y$.`];
  const a2 = d.a ** 2, b2 = Math.abs(a2 - d.c ** 2);
  if (kind === 'ellipse') return [d.c === 0 ? `Both foci are at the center, so every distance is $a = ${num(d.a)}$. This ellipse is a circle.` : `The two distances always add up to $2a = ${num(2 * d.a)}$, so this is an ellipse.`, `$b^2 = a^2 - c^2 = ${num(b2)}$, so $${over('x^2', a2)} + ${over('y^2', b2)} = 1$.`];
  return [`The two distances always differ by $2a = ${num(2 * d.a)}$, so this is a hyperbola.`, `$b^2 = c^2 - a^2 = ${num(b2)}$, so $${over('x^2', a2)} - ${over('y^2', b2)} = 1$.`];
}
const BAR = 74, viewOf = (c, w, h) => { const s = Math.min(w / 15.7, (h - BAR) / 10.8); return { ...VIEW[c.kind], sx: s, sy: s }; };
const place = (c, w, h) => { const v = viewOf(c, w, h); return { v, P: ([x, y]) => [w / 2 + (x - v.cx) * v.sx, (h - BAR) / 2 - (y - v.cy) * v.sy], inv: ([x, y]) => [v.cx + (x - w / 2) / v.sx, v.cy + ((h - BAR) / 2 - y) / v.sy] }; };
export const tip = (c, w, h) => place(c, w, h).P(point(c));
export function swing(c, at, w, h) {
  const d = c.dims, [x, y] = place(c, w, h).inv(at), one = (t) => Math.min(1, Math.max(0, t));
  if (c.kind === 'ellipse') { const b = Math.sqrt(d.a ** 2 - d.c ** 2); let t = Math.atan2(y / b, x / d.a) / (2 * Math.PI); if (t < 0) t += 1; if (c.t > 0.75 && t < 0.25) t = 1; else if (c.t < 0.25 && t > 0.75) t = 0; return { t }; }
  if (c.kind === 'parabola') return { t: one((x / wide(d) + 1) / 2) };
  const u = Math.min(1, Math.max(-1, y / tall(d))); return { t: x >= 0 ? (1 - u) / 4 : Math.max(0.5 + 1e-6, (u + 3) / 4) };
}
export function draw(g, c, T, w, h, px = 1) {
  const { v, P } = place(c, w, h), d = c.dims, d1 = T.blue, d2 = T.hole, H = h - BAR; g.clearRect(0, 0, w, h);
  g.save(); const o = drawGraph(g, { view: v, show: {}, px }, [], T, w, H); g.restore();
  const labels = o.labels, line = (pts, col, lw, dash = [], a = 1) => { g.beginPath(); pts.forEach((z, i) => (i ? g.lineTo(...z) : g.moveTo(...z))); g.strokeStyle = col; g.lineWidth = lw; g.globalAlpha = a; g.setLineDash(dash); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }, dot = (z, col, r = 7, open) => { g.beginPath(); g.arc(...z, r, 0, 7); g.fillStyle = open ? T.bg : col; g.fill(); if (open) { g.strokeStyle = col; g.lineWidth = 3.5; g.stroke(); } };
  g.lineCap = g.lineJoin = 'round'; const M = point(c), m = P(M), avoid = [m], one = (x) => (+x.toFixed(1)).toString();
  // the trail so far
  const from = c.kind === 'hyperbola' && c.t > 0.5 ? [[0, 0.5], [0.5 + 1e-9, c.t]] : [[0, c.t]];
  for (const [a, b] of from) { const n = Math.max(2, Math.ceil(180 * (b - a))); line(Array.from({ length: n + 1 }, (_, i) => P(point({ ...c, t: a + ((b - a) * i) / n }))), T.line, 4); }
  const [r1, r2] = distances(c), foci = c.kind === 'parabola' ? [[0, d.p]] : [[-d.c, 0], [d.c, 0]], end2 = c.kind === 'parabola' ? [M[0], -d.p] : foci[1];
  if (c.kind === 'parabola') { const y = P([0, -d.p])[1]; line([[0, y], [w, y]], T.asym, 3, [12, 8]); labels.unshift({ tex: `y = ${num(-d.p)}`, c: T.asym, at: [[w - 12, y + 6, 1, 0], [12, y + 6, 0, 0]] }); const f = P(end2); line([[f[0] - 9, f[1]], [f[0] - 9, f[1] - 9], [f[0], f[1] - 9]], T.axis, 1.6); }
  line([P(foci[0]), m], d1, 4.5); line([m, P(end2)], d2, 4.5);
  labels.unshift({ tex: 'd_1', c: d1, line: [P(foci[0]), m], out: P([0, v.cy]) }, { tex: 'd_2', c: d2, line: [m, P(end2)], out: P([0, v.cy]) });
  foci.forEach((f, i) => { const z = P(f); dot(z, T.point); avoid.push(z); if (!(i && d.c === 0)) labels.unshift({ tex: foci.length > 1 && d.c ? `F_${i + 1}` : 'F', c: T.point, at: [...(c.kind === 'parabola' ? [[z[0] + 12, z[1] - 10, 0, 1], [z[0] - 12, z[1] - 10, 1, 1]] : []), [z[0], z[1] + 26, 0.5, 0], [z[0], z[1] - 12, 0.5, 1], [z[0] + 12, z[1] - 10, 0, 1]] }); });
  dot(m, T.line, 10, true);
  // the two distances laid out as bars, so the rule can be seen
  const k = Math.min(v.sx, (w - 150) / (c.kind === 'ellipse' ? 2 * d.a : Math.max(r1, r2, 1))), x0 = 40, y1 = h - 48, bar = (x, y, len, col) => { g.beginPath(); g.rect(x, y - 7, Math.max(0, len), 14); g.fillStyle = col; g.fill(); }, tag = (tex, x, y, col, ax = 0) => labels.push({ tex, c: col, small: true, at: [[x, y, ax, 0.5]] });
  if (c.kind === 'ellipse') { const n1 = one(r1), n2 = one(2 * d.a - +n1); bar(x0, y1 + 14, r1 * k, d1); bar(x0 + r1 * k, y1 + 14, r2 * k, d2); tag(`d_1 + d_2 = ${n1} + ${n2}`, x0, y1 - 8, T.line); }
  else { const n1 = one(r1), n2 = c.kind === 'parabola' ? n1 : one(+n1 + (r2 > r1 ? 2 : -2) * d.a); bar(x0, y1, r1 * k, d1); bar(x0, y1 + 24, r2 * k, d2); tag(`d_1 = ${n1}`, x0 + r1 * k + 8, y1, d1); tag(`d_2 = ${n2}`, x0 + r2 * k + 8, y1 + 24, d2); if (c.kind === 'hyperbola') { const s = Math.min(r1, r2) * k + x0; line([[s, y1 - 12], [s, y1 + 36]], T.axis, 1.6, [4, 4]); } }
  return { labels, notes: c.show?.answer ? conclusion(c) : [], avoid: [...o.avoid, ...avoid] };
}
