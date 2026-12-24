// Spinning a flat shape, or the region under a curve, around an axis or another line of its graph.
// card.flat = { pts, round } is a shape on the graph, in the graph's units. card.area = { a, b, n } is a region under the curve, in n slices, or 0 for smooth.
// card.rev = { axis, at, t, look, from }: what it spins around, how far it has come, and the window to go back to.
import { bends } from '../plate.js';
import { trace, bounds } from '../graph.js';
import { signed, circle } from '../shape.js';
import { clamp } from '../theme.js';
import { ktex, snap } from '../num.js';
import { camera, glass, dot } from './space.js';

export const LOOK = [0.62, 0.36];
const smooth = (t) => t * t * (3 - 2 * t);
/** At moment t: how far the graph has tilted (0 to 1) and how far around the shape has gone, in degrees. */
export const tiltAt = (t) => smooth(clamp(t / 0.22, 0, 1));
export const turnAt = (t) => 360 * clamp((t - 0.14) / 0.86, 0, 1);
/** The line it spins around: { flat: true for y = at, false for x = at }. */
export const lineOf = (rev) => ({ flat: rev.axis === 'x' || rev.axis === 'h', at: rev.axis === 'h' || rev.axis === 'v' ? rev.at : 0 });

/** The region between the curve and the x-axis, as corners, or null when the curve has a break between a and b. soft: the joints on the curve. */
export function region(sol, { a, b }, N = 72) {
  const top = []; if (!(b > a)) return null;
  for (const k of [...sol.va, ...sol.fams.flatMap((m) => { const n = Math.ceil((a - m.start.v) / m.period.v), v = m.start.v + n * m.period.v; return [{ v }]; })]) if (k.v >= a - 1e-9 && k.v <= b + 1e-9) return null;
  for (let i = 0; i <= N; i++) { const x = a + ((b - a) * i) / N; let y = sol.f(x); if (!Number.isFinite(y)) { const hole = sol.holes.find((q) => Math.abs(q.x.v - x) < 1e-9); if (!hole) return null; y = hole.y.v; } top.push([x, y]); }
  return { top };
}
/** The curve, cut wherever it crosses the x-axis, so each piece stays on one side. */
export function pieces(top) {
  const out = [[]]; top.forEach((q, i) => { const p = top[i - 1]; if (p && p[1] * q[1] < 0) { const x = p[0] + ((q[0] - p[0]) * p[1]) / (p[1] - q[1]); out[out.length - 1].push([x, 0]); out.push([[x, 0]]); } out[out.length - 1].push(q); if (q[1] === 0 && i && i < top.length - 1 && top[i - 1][1] * top[i + 1][1] < 0) out.push([q]); });
  return out.filter((t) => t.length > 1 && t.some((q) => Math.abs(q[1]) > 1e-9));
}
/** Slices of the region: n rectangles, each as tall as the curve is at its middle. */
export const slices = (sol, { a, b }, n) => Array.from({ length: n }, (_, i) => { const w = (b - a) / n, x = a + i * w, y = sol.f(x + w / 2); return [[x, 0], [x + w, 0], [x + w, y], [x, y]]; }).filter((q) => Number.isFinite(q[2][1]) && Math.abs(q[2][1]) > 1e-9);

/**
 * Sweeps a flat outline around a line. pts are pixels; soft[j]: the joint at corner j is smooth. Returns faces, and lines with
 * near: true on the side that faces the viewer.
 */
export function sweep(pts, soft, { flat, at }, turn, back, N = 72) {
  if (signed(pts) < 0) { pts = [...pts].reverse(); soft = [...soft].reverse(); }
  const n = pts.length, m = Math.max(1, Math.ceil((N * turn) / 360)), whole = turn >= 360, faces = [], lines = [], front = [];
  const split = (q) => (flat ? [q[1] - at, q[0]] : [q[0] - at, q[1]]), join = (d, s, c, z, o = at) => (flat ? [s, o + d * c, d * z] : [o + d * c, s, -d * z]); // d: distance from the line, s: along it
  const ang = Array.from({ length: m + 1 }, (_, i) => { const t = (((turn * i) / m) * Math.PI) / 180; return [Math.cos(t), Math.sin(t)]; }), put = (q, i) => join(...split(q), ...ang[i]);
  const out = pts.map((q, j) => { const r = pts[(j + 1) % n], l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [(r[1] - q[1]) / l, (q[0] - r[0]) / l]; });
  const nor = (v, c, z) => { const [d, s] = flat ? [v[1], v[0]] : v; return join(d, s, c, z, 0); };
  const at2 = (j) => { const a = out[(j + n - 1) % n], b = out[j], v = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l]; };
  const live = pts.map((q, j) => { const r = pts[(j + 1) % n]; return Math.abs(split(q)[0]) > 1e-6 || Math.abs(split(r)[0]) > 1e-6; });
  pts.forEach((q, j) => {
    front[j] = []; if (!live[j]) return;
    const r = pts[(j + 1) % n], v0 = soft[j] ? at2(j) : out[j], v1 = soft[(j + 1) % n] ? at2((j + 1) % n) : out[j];
    for (let i = 0; i < m; i++) { const t = ((turn * (i + 0.5)) / m) * (Math.PI / 180), nn = nor(out[j], Math.cos(t), Math.sin(t)); front[j][i] = dot(nn, back) > 0; faces.push({ p: [put(q, i), put(q, i + 1), put(r, i + 1), put(r, i)], ns: [nor(v0, ...ang[i]), nor(v0, ...ang[i + 1]), nor(v1, ...ang[i + 1]), nor(v1, ...ang[i])], n: nn, front: front[j][i] }); }
  });
  const add = (a, b, near) => { const l = lines[lines.length - 1], z = l?.pts[l.pts.length - 1]; if (l && l.near === near && Math.abs(z[0] - a[0]) + Math.abs(z[1] - a[1]) + Math.abs(z[2] - a[2]) < 1e-6) l.pts.push(b); else lines.push({ pts: [a, b], near }); };
  pts.forEach((q, j) => { // rings
    if (Math.abs(split(q)[0]) < 1e-6) return; const p = (j + n - 1) % n;
    for (let i = 0; i < m; i++) { const A = front[j][i], B = front[p][i]; if (!soft[j] || (A !== undefined && B !== undefined && A !== B)) add(put(q, i), put(q, i + 1), !!(A || B)); }
  });
  for (let i = whole ? 0 : 1; i < m; i++) for (let j = 0; j < n; j++) if (live[j]) { const A = front[j][i], B = front[j][(i + m - 1) % m]; if (A !== B) add(put(pts[j], i), put(pts[(j + 1) % n], i), true); } // the outline
  return { faces, lines, end: pts.map((q) => put(q, m)) };
}

/** The sizes a graph needs so that the whole solid fits: [x0, x1, y0, y1]. */
export function reachOf(pts, { flat, at }) {
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), r = Math.max(...(flat ? ys : xs).map((v) => Math.abs(v - at)));
  return flat ? [Math.min(0, ...xs), Math.max(0, ...xs), Math.min(0, at - r), Math.max(0, at + r)] : [Math.min(0, at - r), Math.max(0, at + r), Math.min(0, ...ys), Math.max(0, ...ys)];
}
/** Everything that spins on this card, in the graph's units: [{ pts, soft }]. */
export function outlines(card, sol, n = card.area?.n || 0) {
  if (card.area && sol) { if (n) return slices(sol, card.area, n).map((pts) => ({ pts, soft: [] })); const r = region(sol, card.area); return r ? pieces(r.top).map((t) => ({ pts: [[t[0][0], 0], ...t, [t[t.length - 1][0], 0]], soft: [false, ...t.map((_, i) => i > 0 && i < t.length - 1), false] })) : []; }
  return card.flat ? [{ pts: card.flat.pts, soft: ((hard) => card.flat.pts.map((_, i) => !!card.flat.round && !hard.includes(i)))(card.flat.round === 'arc' ? bends(card.flat.pts) : []) }] : [];
}
const step = (unit, least) => { for (let e = 1e-6; e < 1e12; e *= 10) for (const m of [1, 2, 5]) if (m * e * unit >= least) return m * e; return 1; };

/** The tilted graph with the solid on it. The flat graph (tilt 0) is drawn by graph.js. */
export function drawRev(g, card, sols, sol, T, w, h, px = 1) {
  const n = card.area?.n || 0;
  const v = card.view, R = card.rev, k = tiltAt(R.t), turn = turnAt(R.t), cam = camera(R.look.map((q) => q * k), w, h), { P, back } = cam, X = (x) => (x - v.cx) * v.sx, Y = (y) => (y - v.cy) * v.sy, labels = [], notes = [], avoid = [];
  const L = lineOf(R), pxLine = { flat: L.flat, at: L.flat ? Y(L.at) : X(L.at) }, [x0, x1, y0, y1] = bounds(v, w, h), ox = clamp(X(0), -w / 2, w / 2), oy = clamp(Y(0), -h / 2, h / 2);
  const path = (pts, c, lw, dash = [], a = 1) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...P(p)) : g.moveTo(...P(p)))); g.strokeStyle = c; g.lineWidth = lw; g.globalAlpha = a; g.setLineDash(dash); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; };
  g.fillStyle = T.bg; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
  const arrow = (a, b, name) => {
    path([a, b], T.axis, 2.2); const [p, q] = [P(a), P(b)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 24) return; const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    g.beginPath(); g.moveTo(...q); g.lineTo(q[0] - 14 * u[0] - 6 * u[1], q[1] - 14 * u[1] + 6 * u[0]); g.lineTo(q[0] - 14 * u[0] + 6 * u[1], q[1] - 14 * u[1] - 6 * u[0]); g.fillStyle = T.axis; g.fill();
    labels.push({ tex: name, c: T.axis, at: [[q[0] - 14 * u[1], q[1] + 14 * u[0], 0.5, 0.5], [q[0] + 14 * u[1], q[1] - 14 * u[0], 0.5, 0.5]] });
  };
  const deep = Math.min(w, h) * 0.46 * k;
  if (deep > 20) arrow([ox, oy, -deep], [ox, oy, deep], 'z'); arrow([-w / 2 + 6, oy, 0], [w / 2 - 6, oy, 0], 'x'); arrow([ox, -h / 2 + 6, 0], [ox, h / 2 - 6, 0], 'y');
  // the number scale, only as close together as the tilt leaves room for
  const o = P([0, 0, 0]), ux = P([100, 0, 0]).map((q, i) => (q - o[i]) / 100), uy = P([0, 100, 0]).map((q, i) => (q - o[i]) / 100), num = (q, s) => q.toFixed(Math.max(0, -Math.floor(Math.log10(s) + 1e-9))).replace('-', '−');
  for (const [lo, hi, unit, U, V, put] of [[x0, x1, v.sx, ux, uy, (q) => [X(q), oy, 0]], [y0, y1, v.sy, uy, ux, (q) => [ox, Y(q), 0]]]) {
    const s = step(unit * Math.hypot(...U), 46); for (let i = Math.ceil(lo / s); i * s <= hi; i++) { if (!i) continue; const p = put(i * s), [a, b] = P(p); if (Math.abs(p[0]) > w * 0.46 || Math.abs(p[1]) > h * 0.46) continue; if (a < 20 || b < 20 || a > w - 20 || b > h - 20) continue; g.beginPath(); g.moveTo(a - 5 * V[0], b - 5 * V[1]); g.lineTo(a + 5 * V[0], b + 5 * V[1]); g.strokeStyle = T.axis; g.lineWidth = 2; g.stroke(); labels.push({ text: num(i * s, s), small: true, c: T.axis, drop: true, at: V === uy ? [[a, b + 8, 0.5, 0]] : [[a - 9, b, 1, 0.5]] }); }
  }
  const parts = outlines(card, sol, n).map((q) => ({ soft: q.soft, pts: q.pts.map(([x, y]) => [X(x), Y(y)]) })), made = turn > 0.5 ? parts.map((q) => sweep(q.pts, q.soft, pxLine, turn, back, n ? 48 : 72)) : [], fold = [1, 3, 5].map((i) => parseInt(T.fold.slice(i, i + 2), 16));
  if (card.area && sol && !parts.length) notes.push('The curve has a break between these two $x$-values. Move one of them.');
  const flatFill = (pts, c, a) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...P(p)) : g.moveTo(...P(p)))); g.closePath(); g.globalAlpha = a; g.fillStyle = c; g.fill(); g.globalAlpha = 1; };
  const all = made.flatMap((q) => q.faces); glass(g, all.filter((f) => !f.front), cam, T.solid, 0.4, w, h, px);
  for (const q of made) for (const l of q.lines) if (!l.near) path(l.pts, T.line, n > 16 ? 0.7 : 1.5, [], 0.35);
  parts.forEach((q) => { const p = q.pts.map((z) => [...z, 0]); flatFill(p, `rgb(${fold.join()})`, 0.42); path([...p, p[0]], T.fold, n > 16 ? 0.8 : 2); });
  sols.forEach((s, i) => { if (s.kind === 'fn') trace(s.f, x0, x1, [...s.va, ...s.holes.map((q) => q.x)].map((q) => q.v), (x) => X(x), (y) => h / 2 - Y(y), w, h).forEach((r) => { const p = r.map(([x, y]) => [x, h / 2 - y, 0]).filter((q) => Math.abs(q[1]) < h * 0.75); if (p.length > 1) path(p, sols.length > 1 ? T.curves[i % T.curves.length] : T.curve, 3.5); }); });
  // the line it spins around
  const far = L.flat ? w * 0.47 : h * 0.47, ends = [-far, far].map((q) => (L.flat ? [q, pxLine.at, 0] : [pxLine.at, q, 0])); path(ends, T.section, 3, [10, 8]);
  if (R.axis === 'v' || R.axis === 'h') { const [a, b] = P(ends[1]), t = ktex(snap(L.at)); labels.push({ tex: `${L.flat ? 'y' : 'x'} ${t.ap ? '\\approx' : '='} ${t.t}`, c: T.section, at: [[a - 4, b + 14, 1, 0], [a + 8, b + 8, 0, 0], [a - 8, b + 16, 1, 0]] }); }
  glass(g, all.filter((f) => f.front), cam, T.solid, 0.42, w, h, px);
  for (const q of made) { for (const l of q.lines) if (l.near) path(l.pts, T.line, n > 16 ? 0.9 : 2.2); if (turn < 360) { flatFill(q.end, `rgb(${fold.join()})`, 0.5); path([...q.end, q.end[0]], T.line, n > 16 ? 0.7 : 2.4); } }
  return { labels, notes, avoid };
}

// ---- putting a shape on a graph
/** Moves corners so that they sit on the grid: to an axis when one is close, otherwise to whole steps. round: only the center snaps. */
export function snapTo(pts, unit, round, near = 0.45) {
  const by = (i) => {
    const l = round ? [pts.reduce((s, q) => s + q[i], 0) / pts.length] : pts.map((q) => q[i]); let best = null;
    for (const v of round ? [Math.min(...pts.map((q) => q[i])), Math.max(...pts.map((q) => q[i])), l[0]] : l) if (Math.abs(v) < near * unit && (!best || Math.abs(v) < Math.abs(best.d))) best = { d: -v };
    if (best) return best.d;
    return l.map((v) => Math.round(v / unit) * unit - v).reduce((p, q) => (Math.abs(q) < Math.abs(p) - 1e-9 ? q : p));
  };
  const dx = by(0), dy = by(1); return pts.map((q) => [q[0] + dx, q[1] + dy].map((v) => +v.toFixed(9) + 0));
}
/** A sketch has no sizes of its own, so its corners go to the nearest grid points. When that would spoil it, it keeps its size. */
export function toGrid(pts, unit, round) {
  if (round === true) { const n = pts.length, c = [0, 1].map((i) => pts.reduce((s, q) => s + q[i], 0) / n), r = Math.max(unit, Math.round(Math.hypot(pts[0][0] - c[0], pts[0][1] - c[1]) / unit) * unit); return snapTo(circle(r, n).map((q) => [q[0] + c[0], q[1] + c[1]]), unit, true); }
  if (round) return snapTo(pts, unit, true);
  const q = pts.map((z) => z.map((v) => Math.round(v / unit) * unit + 0)); return new Set(q.map(String)).size === q.length && signed(q) > 0.6 * signed(pts) && signed(q) < 1.6 * signed(pts) ? q : snapTo(pts, unit, false);
}
/** A stretch of the x-axis to start with: one where the curve has no break and isn't flat on the axis. */
export function firstArea(sol) { for (const [a, b] of [[0, 4], [1, 4], [0, 2], [0, 1], [-1, 1], [2, 5], [5, 8], [-4, -1], [-3, 0], [10, 14]]) { const r = region(sol, { a, b }); if (r && r.top.some((q) => Math.abs(q[1]) > 0.05)) return { a, b, n: 0 }; } return null; }
export const curveOf = (sols) => sols.find((q) => q.kind === 'fn' && !q.zero) || null;
/** A window that holds the whole solid, tilted. */
export function holdSolid(card, sols, w, h) { const pts = outlines(card, curveOf(sols), 0).flatMap((q) => q.pts); if (!pts.length) return null; const [x0, x1, y0, y1] = reachOf(pts, lineOf(card.rev)), m = 1.4; return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, sx: w / ((x1 - x0) * m || 1), sy: h / ((y1 - y0) * m || 1) }; }
