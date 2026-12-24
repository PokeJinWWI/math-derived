// A point goes around the unit circle. Its height draws the sine curve beside it, and its distance to the side draws cosine.
// Both pictures use the same unit, so the arc on the circle is exactly as long as the piece of x-axis it has covered.
import { kpi, ktex, R, near, rnum } from '../num.js';
const TAU = 2 * Math.PI;
export const start = () => ({ type: 'tool', tool: 'unit', dims: {}, t: 0, w: 980, h: 330, show: { cos: false } });
export const angle = (t) => TAU * t;
const STOPS = [...new Set([...Array.from({ length: 13 }, (_, i) => i / 12), ...Array.from({ length: 9 }, (_, i) => i / 8)])];
const EXACT = [[0, '0'], [0.5, '\\frac{1}{2}'], [Math.SQRT1_2, '\\frac{\\sqrt{2}}{2}'], [Math.sqrt(3) / 2, '\\frac{\\sqrt{3}}{2}'], [1, '1']];
/** A sine or cosine in LaTeX, exact at the special angles. */
export function value(v) { const e = EXACT.find(([x]) => Math.abs(Math.abs(v) - x) < 1e-9); return e ? `= ${v < -1e-9 ? '-' : ''}${e[1]}` : `\\approx ${v.toFixed(3).replace(/^-(?=0\.000$)/, '')}`; }
/** The angle in LaTeX: a multiple of pi at the special angles. */
export function angleTex(t) { const r = near(2 * t, 24); return r && Math.abs(rnum(r) - 2 * t) < 1e-9 && STOPS.some((s) => Math.abs(s - t) < 1e-9) ? `\\theta = ${ktex(kpi(R(r.n, r.d))).t}` : `\\theta \\approx ${angle(t).toFixed(3)}`; }
export function conclusion(t) {
  const q = angle(t);
  return [`$${angleTex(t)}$. $\\sin\\theta ${value(Math.sin(q))}$ is the point's height, and $\\cos\\theta ${value(Math.cos(q))}$ is how far right it is${Math.cos(q) < -1e-9 ? ' (negative, so it is to the left)' : ''}.`, 'One trip around is $2\\pi$. After that, both curves repeat.'];
}
const frame = (w, h) => { const k = Math.min(w / 10.1, h / 3.3); return { k, o: [(w - 10.1 * k) / 2 + 1.45 * k, h / 2], g: (w - 10.1 * k) / 2 + 3.25 * k }; }; // o: middle of the circle. g: where the graph starts
export const tip = (c, w, h) => { const { k, o } = frame(w, h), q = angle(c.t); return [o[0] + k * Math.cos(q), o[1] - k * Math.sin(q)]; };
/** Follow a finger around the circle. It catches on the special angles, and doesn't jump across the start. */
export function swing(c, [x, y], w, h, catches = 10) {
  const { k, o } = frame(w, h); let t = Math.atan2(o[1] - y, x - o[0]) / TAU; if (t < 0) t += 1;
  if (c.t > 0.75 && t < 0.25) t = 1; else if (c.t < 0.25 && t > 0.75) t = 0;
  return { t: STOPS.find((s) => Math.abs(s - t) * TAU * k < catches) ?? t };
}
export function draw(g, c, T, w, h) {
  const { k, o, g: g0 } = frame(w, h), q = angle(c.t), p = tip(c, w, h), sinOn = c.show?.sin !== false, cosOn = c.show?.cos === true, S = T.blue, C = T.hole, labels = [], avoid = [], notes = c.show?.answer ? conclusion(c.t) : [], X = (x) => g0 + x * k, Y = (y) => o[1] - y * k;
  const line = (pts, col, lw, dash = [], a = 1) => { g.beginPath(); pts.forEach((z, i) => (i ? g.lineTo(...z) : g.moveTo(...z))); g.strokeStyle = col; g.lineWidth = lw; g.globalAlpha = a; g.setLineDash(dash); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }, dot = (z, col, r = 7, open) => { g.beginPath(); g.arc(...z, r, 0, 7); g.fillStyle = open ? T.bg : col; g.fill(); if (open) { g.strokeStyle = col; g.lineWidth = 3.5; g.stroke(); } };
  const arrow = (a, b) => { line([a, b], T.axis, 2.2); const t = Math.atan2(b[1] - a[1], b[0] - a[0]); g.beginPath(); g.moveTo(...b); for (const s of [2.7, -2.7]) g.lineTo(b[0] + 13 * Math.cos(t + s), b[1] + 13 * Math.sin(t + s)); g.fillStyle = T.axis; g.fill(); };
  g.clearRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
  // axes. The circle's own are named too, since its point is (cos, sin)
  arrow([o[0] - 1.3 * k, o[1]], [o[0] + 1.4 * k, o[1]]); arrow([o[0], o[1] + 1.35 * k], [o[0], o[1] - 1.45 * k]); arrow([g0, o[1]], [X(TAU) + 0.5 * k, o[1]]); arrow([g0, o[1] + 1.35 * k], [g0, o[1] - 1.45 * k]);
  labels.push({ tex: 'x', c: T.axis, at: [[o[0] + 1.4 * k, o[1] + 6, 1, 0]] }, { tex: 'y', c: T.axis, at: [[o[0] - 10, o[1] - 1.45 * k, 1, 0]] }, { tex: '\\theta', c: T.axis, at: [[X(TAU) + 0.5 * k, o[1] + 6, 1, 0]] }, { tex: 'y', c: T.axis, at: [[g0 - 10, o[1] - 1.45 * k, 1, 0]] });
  for (const y of [1, -1]) { line([[g0, Y(y)], [X(TAU), Y(y)]], T.grid, 1.4); line([[g0 - 5, Y(y)], [g0 + 5, Y(y)]], T.axis, 2); labels.push({ text: y > 0 ? '1' : '−1', small: true, c: T.axis, at: [[g0 - 9, Y(y), 1, 0.5]] }); }
  for (let i = 1; i <= 4; i++) { const x = X((i * Math.PI) / 2); line([[x, o[1] - 5], [x, o[1] + 5]], T.axis, 2); labels.push({ tex: ktex(kpi(R(i, 2))).t, small: true, c: T.axis, at: [[x, o[1] + 8, 0.5, 0], [x + 14, o[1] + 8, 0, 0]] }); }
  g.beginPath(); g.arc(...o, k, 0, 7); g.strokeStyle = T.line; g.lineWidth = 2.6; g.stroke();
  // the arc so far, and the same length along the graph's axis
  if (q > 0) { g.beginPath(); g.arc(...o, k, 0, -q, true); g.strokeStyle = T.green; g.lineWidth = 6; g.stroke(); line([[g0, o[1]], [X(q), o[1]]], T.green, 5); g.beginPath(); g.arc(...o, k * 0.24, 0, -q, true); g.lineWidth = 2.4; g.stroke(); labels.push({ tex: '\\theta', c: T.green, at: [[o[0] + k * 0.42 * Math.cos(q / 2), o[1] - k * 0.42 * Math.sin(q / 2), 0.5, 0.5]] }); }
  const foot = [p[0], o[1]], N = Math.max(2, Math.ceil(240 * c.t)), curve = (f, col) => { if (c.t > 0) line(Array.from({ length: N + 1 }, (_, i) => { const x = (q * i) / N; return [X(x), Y(f(x))]; }), col, 4); };
  line([o, p], T.line, 3);
  if (cosOn) { line([o, foot], C, 5.5); curve(Math.cos, C); line([[X(q), o[1]], [X(q), Y(Math.cos(q))]], C, 4.5); dot([X(q), Y(Math.cos(q))], C); labels.push({ tex: 'y = \\cos\\theta', c: C, at: [[X(TAU) + 6, Y(1) + 4, 0, 1], [X(TAU), Y(1) - 6, 0.5, 1]] }, { tex: '\\cos\\theta', small: true, c: C, line: [o, foot], out: [o[0], o[1] - Math.sin(q) * k] }); }
  if (sinOn) { line([foot, p], S, 5.5); curve(Math.sin, S); line([p, [X(q), p[1]]], S, 2, [7, 7], 0.75); line([[X(q), o[1]], [X(q), p[1]]], S, 4.5); dot([X(q), p[1]], S); labels.push({ tex: 'y = \\sin\\theta', c: S, at: [[X(Math.PI / 2), Y(1) - 6, 0.5, 1]] }, { tex: '\\sin\\theta', small: true, c: S, line: [foot, p], out: [o[0], o[1]] }); }
  dot(o, T.line, 4); dot(p, T.line, 10, true);
  return { labels, notes, avoid };
}
