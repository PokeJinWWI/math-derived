// Unfolding a solid into its net. A net card is { shape: 'net', from, dims: { open }, root, views }.
// from: the solid as it was. open: how far it is open, 0 to 100. root: the face that stays where it is. views: how it is turned when closed and when open.
// Every face hangs on another one by an edge they share, and turns around that edge. A round side is many thin faces, so it rolls out.
import { standard } from './forms.js';
import { bodyForm, rootOf } from './slice.js';
import { basis } from './solids.js';
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => a.map((v, i) => v - b[i]), plus = (a, b) => a.map((v, i) => v + b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return a.map((v) => v / l); };
const turn = (m, v) => [0, 1, 2].map((i) => m[3 * i] * v[0] + m[3 * i + 1] * v[1] + m[3 * i + 2] * v[2]), mul = (a, b) => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j])), flip = (m) => [0, 3, 6, 1, 4, 7, 2, 5, 8].map((i) => m[i]);
const around = (n, t) => { const c = Math.cos(t), s = Math.sin(t), [x, y, z] = n, k = 1 - c; return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k]; };
/** Can this solid be laid flat? A ball can't, and neither can a part of one. */
export const unfolds = (c) => { const like = standard(c); return !!like && rootOf(like).root.shape !== 'sphere'; };

const known = new Map();
/** Which faces share an edge: for each face, a list of { to, a, b }. */
function neighbors(faces, size) {
  const id = (p) => p.map((v) => Math.round(v / (2e-5 * size))).join(), E = new Map(), out = faces.map(() => []);
  faces.forEach((f, i) => f.p.forEach((a, k) => { const b = f.p[(k + 1) % f.p.length], [x, y] = [id(a), id(b)]; if (x === y) return; const key = x < y ? `${x}|${y}` : `${y}|${x}`, o = E.get(key); if (!o) E.set(key, { i, a, b }); else if (o.i !== i) { out[i].push({ to: o.i, a, b }); out[o.i].push({ to: i, a, b }); } }));
  return out;
}
/** The faces in the order they hang on each other: { i, up, a, b, angle }. pick: which waiting edge comes next. */
function tree(faces, near, root, pick) {
  const seen = new Set([root]), list = [{ i: root, up: -1 }], wait = near[root].map((e) => ({ ...e, up: root }));
  while (wait.length) { const curved = wait.findIndex((e) => faces[e.to].face === 's' && faces[e.up].face === 's'), [e] = wait.splice(curved >= 0 ? curved : pick(wait), 1); if (seen.has(e.to)) continue; seen.add(e.to); const d = unit(sub(e.b, e.a)), n = faces[e.to].n, m = faces[e.up].n; list.push({ i: e.to, up: e.up, a: e.a, d, angle: Math.atan2(dot(cross(n, m), d), dot(n, m)) }); wait.push(...near[e.to].filter((q) => !seen.has(q.to)).map((q) => ({ ...q, up: e.to }))); }
  return list;
}
/** Where every face is when the net is open by t, 0 to 1. */
function posed(faces, list, t) {
  const at = new Map(); for (const { i, up, a, d, angle } of list) { if (up < 0) { at.set(i, { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], v: [0, 0, 0] }); continue; } const P = at.get(up), R = around(d, angle * t), shift = sub(a, turn(R, a)); at.set(i, { m: mul(P.m, R), v: plus(turn(P.m, shift), P.v) }); }
  return faces.map((f, i) => { const q = at.get(i); return q && { ...f, p: f.p.map((p) => plus(turn(q.m, p), q.v)), n: turn(q.m, f.n) }; }).filter(Boolean);
}
/** Do two faces of the open net lie on top of each other? */
function overlap(F, n, size) {
  const e = unit(Math.abs(n[2]) < 0.9 ? cross([0, 0, 1], n) : cross([1, 0, 0], n)), g = cross(n, e), Q = F.map((f) => ({ s: f.face === 's', p: f.p.map((v) => [dot(v, e), dot(v, g)]) })), eps = 1e-4 * size;
  const apart = (p, q) => [p, q].some((l) => l.some((a, i) => { const b = l[(i + 1) % l.length], x = [a[1] - b[1], b[0] - a[0]], w = Math.hypot(...x); if (w < 1e-9) return false; const on = (r) => r.map((z) => (z[0] * x[0] + z[1] * x[1]) / w), A = on(p), B = on(q); return Math.max(...A) < Math.min(...B) + eps || Math.max(...B) < Math.min(...A) + eps; }));
  return Q.some((a, i) => Q.slice(i + 1).some((b) => !(a.s && b.s) && !apart(a.p, b.p)));
}
/** A net of this solid that doesn't overlap, with face `root` in the middle. */
function plan(like, root) {
  const key = JSON.stringify([like, root]), old = known.get(key); if (old) return old; const { faces, size } = bodyForm(like), near = neighbors(faces, size), start = faces[root] ? root : 0; let seed = 3, best = null; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let k = 0; k < 60; k++) { const list = tree(faces, near, start, k ? (w) => Math.floor(rnd() * w.length) : () => 0), open = posed(faces, list, 1); best ||= { faces, list }; if (!overlap(open, faces[start].n, size)) { best = { faces, list }; break; } }
  const P = posed(best.faces, best.list, 1).flatMap((f) => f.p), m = middle(P); best.size = Math.max(size, ...P.map((p) => len(sub(p, m)))); known.set(key, best); if (known.size > 20) known.delete(known.keys().next().value); return best;
}
const middle = (P) => [0, 1, 2].map((i) => { let a = Infinity, b = -Infinity; for (const p of P) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); } return (a + b) / 2; });
/** The solid, open as far as its card says, around its middle. */
export function netForm(c) {
  const like = standard(c.from), { faces, list, size } = plan(like, c.root), F = posed(faces, list, c.dims.open / 100), m = middle(F.flatMap((f) => f.p)), out = F.map((f) => ({ p: f.p.map((p) => sub(p, m)), n: f.n, face: f.face })), edges = [], seen = new Map(), id = (p) => p.map((v) => Math.round(v / (2e-5 * size))).join();
  out.forEach((f, i) => f.p.forEach((a, k) => { const b = f.p[(k + 1) % f.p.length], [x, y] = [id(a), id(b)]; if (x === y) return; const key = x < y ? `${x}|${y}` : `${y}|${x}`, o = seen.get(key); if (o) { if (f.face === 's' && out[o.i].face === 's') Object.assign(o.e, { A: o.i, B: i }); return; } const e = { a, b }; seen.set(key, { i, e }); edges.push(e); })); // inside a round side there are no lines
  return { faces: out, edges, size };
}
const view = (c) => { const { right, up, back } = basis(c); return [...right, ...up, ...back]; };
/** Between two ways of being turned. */
export function between(a, b, t) { const r = mul(b, flip(a)), c = Math.min(1, Math.max(-1, (r[0] + r[4] + r[8] - 1) / 2)), w = Math.acos(c); if (w < 1e-6) return b; let n = [r[7] - r[5], r[2] - r[6], r[3] - r[1]]; if (len(n) < 1e-6) n = [0, 1, 2].map((i) => Math.sqrt(Math.max(0, (r[4 * i] + 1) / 2))); return mul(around(unit(n), w * t), a); }
export const turnedFor = (c, open = c.dims.open) => ({ turn: between(c.views[0], c.views[1], open / 100).slice(0, 6) });
/** What a solid needs to become its net: { root, views }. The bottom stays in place, or the front of a round side. Open, it faces the eye. */
export function opening(c) {
  const like = standard(c), { faces, size } = bodyForm(like), A = view(c), up = A.slice(3, 6), back = A.slice(6), round = faces.map((f, i) => i).filter((i) => faces[i].face === 's'); let root;
  if (round.length) { const near = neighbors(faces, size), side = (i) => near[i].filter((e) => faces[e.to].face === 's').map((e) => e.to), end = round.find((i) => side(i).length === 1); if (end === undefined) root = round.reduce((a, b) => (dot(faces[b].n, back) > dot(faces[a].n, back) ? b : a)); else { const line = [end]; for (let i = end; ;) { const next = side(i).find((j) => !line.includes(j)); if (next === undefined) break; line.push(next); i = next; } root = line[line.length >> 1]; } } else root = faces.reduce((a, f, i) => (dot(f.n, up) < dot(faces[a].n, up) ? i : a), 0);
  const n = faces[root].n, eye = round.length ? n : n.map((v) => -v), e0 = turn(A, eye), x = cross(e0, [0, 0, 1]), s = len(x), T = s < 1e-9 ? (e0[2] > 0 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : around([0, 1, 0], Math.PI)) : around(unit(x), Math.atan2(s, e0[2])); let B = mul(T, A);
  const p = faces[root].p, long = p.map((a, i) => sub(p[(i + 1) % p.length], a)).reduce((a, b) => (len(b) > len(a) ? b : a)), d = turn(B, long), w = Math.atan2(d[1], d[0]), off = w - (Math.PI / 2) * Math.round(w / (Math.PI / 2)); B = mul(around([0, 0, 1], -off), B); return { root, views: [A, B] }; // its longest edge is level or upright
}
