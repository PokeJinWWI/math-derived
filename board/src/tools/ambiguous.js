// The ambiguous case (SSA). A, b and a are known. Side a hangs from the top corner C and swings across the base.
// Wherever its end lands on the base there is a triangle.
export const DIMS = { angle: ['A', 30, 10, 150, 1], b: ['b', 5, 2, 8, 0.1], a: ['a', 3.5, 0.5, 9, 0.1] };
const rad = (d) => (d * Math.PI) / 180, near = (x, y) => Math.abs(x - y) < 1e-9, one = (v) => String(+(+v).toFixed(1));
export const start = () => ({ type: 'tool', tool: 'ssa', dims: Object.fromEntries(Object.entries(DIMS).map(([k, d]) => [k, d[1]])), t: 0, w: 600, h: 400 });

/** { h, C, foot, hits }: the height, the top corner, and where side a lands on the base, from right to left. Corner A is at 0. */
export function solve({ angle, b, a }) {
  const h = b * Math.sin(rad(angle)), foot = near(angle, 90) ? 0 : b * Math.cos(rad(angle)), d = Math.sqrt(Math.max(0, a * a - h * h));
  const all = near(a, h) ? [foot] : a < h ? [] : [foot + d, foot - d];
  return { h, foot, C: [foot, h], hits: all.filter((x) => x > 1e-9) };
}
/** The answer in words, for the button. */
export function conclusion(D) {
  const { h, hits } = solve(D), { a, b, angle } = D, H = Number(h.toFixed(3)), exact = near(H, h), line = `$h = b\\sin A ${exact ? '=' : '\\approx'} ${exact ? H : h.toFixed(3)}$`;
  if (angle >= 90) return [hits.length ? `One triangle, because $a > b$. Angle $A$ is ${near(angle, 90) ? 'a right angle' : 'obtuse'}, so $a$ must be the longest side.` : `No triangle. Angle $A$ is ${near(angle, 90) ? 'a right angle' : 'obtuse'}, so $a$ must be the longest side, but $a ${near(a, b) ? '=' : '<'} b$.`];
  if (near(a, h)) return ['One triangle, because $a = h$. It has a right angle at $B$.', line];
  if (a < h) return ['No triangle, because $a < h$.', line];
  if (hits.length === 2) return ['Two triangles, because $h < a < b$.', line];
  return [`One triangle, because $a ${near(a, b) ? '=' : '>'} b$.`, line];
}
// The swing goes from pointing left (t = 0) through straight down (0.5) to pointing right (1).
export const end = ({ dims: D, t }) => { const { C } = solve(D), q = Math.PI * (1 + t); return [C[0] + D.a * Math.cos(q), C[1] + D.a * Math.sin(q)]; };
const when = (D, x) => { const { C } = solve(D); return Math.atan2(C[1], C[0] - x) / Math.PI; };
/** The moments when side a lands and makes a triangle, in order. */
export const landings = ({ dims }) => solve(dims).hits.map((x) => when(dims, x)).sort((p, q) => p - q);

/** Where things go on the card. Ordinary sizes never rescale the picture; only large ones do. */
function frame({ dims: D }, w, h) {
  const { C } = solve(D), x0 = Math.min(-1.5, C[0] - 1, C[0] - D.a - 0.5), x1 = Math.max(8.5, C[0] + D.a + 0.6), y0 = Math.min(-1.6, C[1] - D.a - 0.5), y1 = Math.max(3.6, C[1] + 0.8);
  const k = Math.min(w / (x1 - x0), h / (y1 - y0)), ox = (w - k * (x1 - x0)) / 2, oy = (h - k * (y1 - y0)) / 2;
  return { k, P: ([x, y]) => [ox + (x - x0) * k, oy + (y1 - y) * k], inv: ([x, y]) => [x0 + (x - ox) / k, y1 - (y - oy) / k] };
}
/** The end of side a on the card, to grab it by. */
export const tip = (c, w, h) => frame(c, w, h).P(end(c));
/** Follow a finger with the end of side a. It catches on the base, so a triangle is easy to stop at. */
export function swing(c, at, w, h, catches = 10) {
  const { inv, k } = frame(c, w, h), { C } = solve(c.dims), [x, y] = inv(at); let q = Math.atan2(y - C[1], x - C[0]); if (q > 0) q = x < C[0] ? -Math.PI : 0;
  const t = 1 + q / Math.PI, stop = landings(c).find((s) => Math.abs(s - t) * Math.PI * c.dims.a * k < catches);
  return { t: stop ?? Math.min(1, Math.max(0, t)) };
}

export function draw(g, c, T, w, h) {
  const D = c.dims, { P, k } = frame(c, w, h), { C, foot, hits } = solve(D), A = [0, 0], E = end(c), labels = [], avoid = [], notes = c.show?.answer ? conclusion(D) : [], num = c.show?.dims !== false;
  const landed = hits.filter((x) => when(D, x) <= c.t + 1e-6);
  const line = (p, q, color, lw, dash = []) => { g.beginPath(); g.moveTo(...P(p)); g.lineTo(...P(q)); g.strokeStyle = color; g.lineWidth = lw; g.setLineDash(dash); g.stroke(); g.setLineDash([]); };
  const dot = (p, color, r = 7, open = false) => { g.beginPath(); g.arc(...P(p), r, 0, 7); g.fillStyle = open ? T.bg : color; g.fill(); if (open) { g.strokeStyle = color; g.lineWidth = 3.5; g.stroke(); } };
  const [ax, ay] = P(A), [cx, cy] = P(C), colors = [T.blue, T.point];
  g.clearRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';

  // the base: a ray from A. The faint part behind A is only there to show that landing on it doesn't count.
  line([-ax / k, 0], A, T.grid, 2.5); line(A, [(w - ax - 6) / k, 0], T.line, 3);
  g.beginPath(); g.moveTo(w - 5, ay); g.lineTo(w - 18, ay - 6); g.lineTo(w - 18, ay + 6); g.fillStyle = T.line; g.fill();
  landed.forEach((x) => { g.beginPath(); [A, [x, 0], C].forEach((p, i) => (i ? g.lineTo(...P(p)) : g.moveTo(...P(p)))); g.closePath(); g.globalAlpha = 0.17; g.fillStyle = colors[hits.indexOf(x)]; g.fill(); g.globalAlpha = 1; });

  // the height, with its right angle
  line(C, [foot, 0], T.axis, 2.5, [8, 7]);
  const s = Math.min(13, (cy - ay) * -0.4), side = foot > 0.6 ? -1 : 1; if (!near(D.angle, 90)) { g.beginPath(); g.moveTo(cx + side * s, ay); g.lineTo(cx + side * s, ay - s); g.lineTo(cx, ay - s); g.strokeStyle = T.axis; g.lineWidth = 1.8; g.stroke(); }
  labels.push({ tex: 'h', c: T.axis, line: [P(C), P([foot, 0])], out: [cx + 60, cy] });

  // angle A and side b
  g.beginPath(); if (near(D.angle, 90)) { g.moveTo(ax + 24, ay); g.lineTo(ax + 24, ay - 24); g.lineTo(ax, ay - 24); } else g.arc(ax, ay, 40, -rad(D.angle), 0); g.strokeStyle = T.green; g.lineWidth = 3; g.stroke();
  const m = rad(D.angle / 2), ang = num ? `A = ${one(D.angle)}^\\circ` : 'A';
  labels.push({ tex: ang, key: 'angle', c: T.green, at: [[ax - 8, ay + 8, 1, 0], [ax + 4, ay + 8, 0, 0], [ax + 48 * Math.cos(m), ay - 48 * Math.sin(m), 0, 0.5]] });
  line(A, C, T.hole, 5); labels.push({ tex: num ? `b = ${one(D.b)}` : 'b', key: 'b', c: T.hole, line: [[ax, ay], [cx, cy]], out: [cx, ay + 60] });

  // the path of the swing so far, and side a wherever it landed
  g.beginPath(); g.arc(cx, cy, D.a * k, Math.PI, Math.PI * (1 - c.t), true); g.strokeStyle = T.blue; g.globalAlpha = 0.6; g.lineWidth = 2.2; g.setLineDash([7, 7]); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  landed.forEach((x) => { const i = hits.indexOf(x), here = Math.abs(E[0] - x) + Math.abs(E[1]) < 1e-6; line(C, [x, 0], colors[i], 4); if (!here) { dot([x, 0], colors[i]); if (num) labels.push({ tex: 'a', c: colors[i], line: [P(C), P([x, 0])], out: [cx, ay] }); } const [bx] = P([x, 0]); labels.push({ tex: landed.length > 1 ? `B_${i + 1}` : 'B', c: colors[i], at: [[bx, ay + 9, 0.5, 0], [bx + 10, ay + 9, 0, 0], [bx - 10, ay + 9, 1, 0]] }); });
  line(C, E, T.blue, 5); dot(E, T.blue, 10, true);
  labels.push({ tex: num ? `a = ${one(D.a)}` : 'a', key: 'a', c: T.blue, line: [P(C), P(E)], out: [cx, ay] });
  dot(C, T.line, 5); dot(A, T.line, 5); labels.push({ tex: 'C', c: T.line, at: [[cx, cy - 9, 0.5, 1]] });
  for (let i = 0; i <= 12; i++) { const u = i / 12; avoid.push(P([C[0] * u, C[1] * u]), P([C[0] + (E[0] - C[0]) * u, C[1] + (E[1] - C[1]) * u])); }
  return { labels, notes, avoid };
}
