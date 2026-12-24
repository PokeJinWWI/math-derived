// Joining pieces: solids along two faces that match, flat shapes along two sides that match.
// A joined card is { shape: 'joined', plane, parts: [{ own, m, at }] }. own is the piece as it was, m turns it (three rows) and at moves it.
// Which faces or sides touch is always worked out from the pieces, so it is never saved.
import { standard, flat } from './forms.js';
import { bodyForm, neat } from './slice.js';
import { basis, eye } from './solids.js';
import { bends, edges, heart, circleOf } from './plate.js';
import { signed } from './shape.js';
const HEAD = 58; // as in doc.js, which needs this file
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => a.map((v, i) => v - b[i]), plus = (a, b) => a.map((v, i) => v + b[i]), neg = (a) => a.map((v) => -v), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return a.map((v) => v / l); };
export const SAME = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const turn = (m, v) => [0, 1, 2].map((i) => m[3 * i] * v[0] + m[3 * i + 1] * v[1] + m[3 * i + 2] * v[2]), mul = (a, b) => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j])), flip = (m) => [0, 3, 6, 1, 4, 7, 2, 5, 8].map((i) => m[i]);
const around = (n, t) => { const c = Math.cos(t), s = Math.sin(t), [x, y, z] = n, k = 1 - c; return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k]; };
const square = (n) => { const e = unit(Math.abs(n[2]) < 0.9 ? cross([0, 0, 1], n) : cross([1, 0, 0], n)); return [e, cross(n, e)]; };
/** The shortest turn that takes direction a to direction b. */
function toward(a, b) { const x = cross(a, b), s = len(x), c = dot(a, b); return s < 1e-9 ? (c > 0 ? SAME : around(square(a)[0], Math.PI)) : around(unit(x), Math.atan2(s, c)); }
const view = (c) => { const { right, up, back } = basis(c); return [...right, ...up, ...back]; };

/** What a piece keeps of its card while it is joined. */
export const KEEP = ['type', 'shape', 'dims', 'pts', 'round', 'scaled', 'axis', 'span', 'like', 'by', 'side', 'tint', 'sec', 'what', 'tags', 'show', 'cut', 'line', 'out', 'tints', 'way', 'at', 'folded'];
const own = (c) => Object.fromEntries(KEEP.filter((k) => c[k] !== undefined).map((k) => [k, c[k]]));
export const piecesOf = (c) => (c.shape === 'joined' ? c.parts : [{ own: own(c), m: SAME, at: [0, 0, 0] }]);
const isFlat = (c) => c.shape === 'flat' || (c.shape === 'joined' && !!c.plane);

const seams = new WeakMap();
/** The places where a piece can be joined, in its own directions: { id, p, n, c, area, bends }. For a flat shape, its straight sides: { id, a, b, c }. */
function places(q) {
  const old = seams.get(q); if (old) return old; let out = [];
  if (q.shape === 'flat') out = edges(q).map(({ a, b }, i) => ({ id: String(i), a: [...a, 0], b: [...b, 0], c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], area: Math.hypot(a[0] - b[0], a[1] - b[1]) })); else {
    const like = standard(q); if (like) { const { faces, size } = bodyForm(like); out = faces.filter((f) => f.face !== 's').map((f) => { const [e, g] = square(f.n), p = neat(f.p, size), F = p.map((v) => [dot(v, e), dot(v, g)]), h = heart({ pts: signed(F) < 0 ? [...F].reverse() : F, round: false }), d = dot(f.n, p[0]), c = [0, 1, 2].map((i) => e[i] * h[0] + g[i] * h[1] + f.n[i] * d), o = p.length > 24 && !bends(F).length ? circleOf(F) : null; return { id: f.face, p, n: f.n, c, area: Math.abs(signed(F)), corners: bends(F).map((i) => p[i]), circle: o?.r }; }); }
  }
  seams.set(q, out); return out;
}
const put = (z, m, at) => ({ ...z, c: plus(turn(m, z.c), at), ...(z.n && { n: turn(m, z.n), p: z.p.map((v) => plus(turn(m, v), at)), corners: z.corners.map((v) => plus(turn(m, v), at)) }), ...(z.a && { a: plus(turn(m, z.a), at), b: plus(turn(m, z.b), at) }) });
/** Every place on every piece of a card. */
const all = (parts) => parts.flatMap((q, i) => places(q.own).map((z) => ({ ...put(z, q.m, q.at), i })));
const off = (p, loop) => Math.min(...loop.map((a, i) => { const b = loop[(i + 1) % loop.length], e = sub(b, a), l = dot(e, e), t = l ? Math.min(1, Math.max(0, dot(sub(p, a), e) / l)) : 0; return len(sub(p, a.map((v, k) => v + e[k] * t))); }));
const covers = (P, Q, tol) => P.every((p) => off(p, Q) < tol) && Q.every((q) => off(q, P) < tol);
/** Do two places touch exactly? */
function touch(a, b) {
  const size = Math.sqrt(a.n ? a.area : a.area ** 2), tol = 0.012 * size; if (Math.abs(a.area - b.area) > 0.02 * a.area || len(sub(a.c, b.c)) > tol) return false;
  if (!a.n) return len(sub(a.a, b.b)) < tol && len(sub(a.b, b.a)) < tol; return dot(a.n, b.n) < -0.9999 && (a.circle && b.circle ? Math.abs(a.circle - b.circle) < tol : covers(a.p, b.p, tol));
}
const known = new WeakMap();
/** The places that touch: [[piece, place, piece, place]]. */
export function mates(parts) { let l = known.get(parts); if (l) return l; l = []; const P = all(parts); P.forEach((a, i) => P.slice(i + 1).forEach((b) => { if (a.i !== b.i && touch(a, b)) l.push([a.i, a.id, b.i, b.id]); })); known.set(parts, l); return l; }

const bodies = new WeakMap();
/** A joined card as one solid. Two faces that touch are left out. */
export function joinedForm(c) {
  const old = bodies.get(c.parts); if (old) return old; const faces = [], edgesAll = [], gone = new Set(mates(c.parts).flatMap(([a, f, b, g]) => [`${a}|${f}`, `${b}|${g}`]));
  c.parts.forEach(({ own: q, m, at }, i) => {
    const F = q.shape === 'flat' ? flat(q.pts) : bodyForm(standard(q)), go = (p) => plus(turn(m, p), at), id = new Map();
    F.faces.forEach((f, k) => { if (!c.plane && gone.has(`${i}|${f.face}`)) return; id.set(k, faces.length); faces.push({ ...f, p: f.p.map(go), n: turn(m, f.n), ...(f.ns && { ns: f.ns.map((v) => turn(m, v)) }), piece: i }); });
    for (const e of F.edges) edgesAll.push({ a: go(e.a), b: go(e.b), ...(id.has(e.A) && id.has(e.B) && { A: id.get(e.A), B: id.get(e.B) }) });
  });
  const form = { faces, edges: edgesAll, size: Math.max(1e-6, ...faces.flatMap((f) => f.p).map(len)) }; bodies.set(c.parts, form); return form;
}
/** Moves all pieces so that their middle is at 0. Returns { parts, by }. */
function middle(parts) { const P = parts.flatMap(({ own: q, m, at }) => (q.shape === 'flat' ? q.pts.map((p) => [...p, 0]) : bodyForm(standard(q)).faces.flatMap((f) => f.p)).map((p) => plus(turn(m, p), at))), by = [0, 1, 2].map((i) => { let a = Infinity, b = -Infinity; for (const p of P) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); } return (a + b) / 2; }); return { parts: parts.map((q) => ({ ...q, at: sub(q.at, by) })), by }; }
/** Is a point well inside one of the pieces? Then the pieces would overlap. */
const within = (p, parts) => parts.some(({ own: q, m, at }) => { const v = turn(flip(m), sub(p, at)); if (q.shape === 'flat') return q.pts.every((a, i) => { const b = q.pts[(i + 1) % q.pts.length]; return (b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0]) > 1e-3; }); const { faces, size } = bodyForm(standard(q)); return faces.every((f) => dot(f.n, sub(v, f.p[0])) < -1e-3 * size); });

/** A card for something with this shape: its middle at a board point, k pixels for one unit, turned like m (three rows of a view). */
export function place(q, mid, k, m = null) {
  const wide = q.shape === 'flat' ? Math.max(...q.pts.map((p) => Math.hypot(...p))) : q.shape === 'joined' ? joinedForm(q).size : bodyForm(standard(q)).size, form = ['flat', 'joined', 'part', 'pull', 'spin'].includes(q.shape), w = Math.max(60, Math.round(2 * 1.22 * (form ? wide * 1.05 : Math.max(wide, 2.5)) * k * 100) / 100);
  const { span: _, ...rest } = q; return { ...rest, type: 'solid', dims: q.dims || {}, show: q.show || {}, zoom: 1, rot: isFlat(q) ? [-Math.PI / 2, Math.PI / 2] : q.rot || [0.95, 0.36], ...(m && { turn: m.slice(0, 6) }), w, h: w, x: mid[0] - w / 2, y: mid[1] - w / 2 - HEAD };
}
const center = (c) => [c.x + c.w / 2, c.y + HEAD + c.h / 2];
/**
 * Where two cards would snap together: { card, spots }, or null. a stays where it is and b comes to it. reach: how near the two places have to be, in board units.
 * spots: the two places on the board, for a sign. Only cards of the same kind can match, and only places of the same shape and size.
 */
export function match(a, b, reach) {
  if (isFlat(a) !== isFlat(b) || [a, b].some((c) => c.mini || (!isFlat(c) && c.shape !== 'joined' && !standard(c)))) return null; const plane = isFlat(a); if (plane && [a, b].some((c) => Math.abs(basis(c).back[2]) < 0.999)) return null;
  const A = eye(a, a.w, a.h), B = eye(b, b.w, b.h), Va = view(a), R0 = mul(flip(Va), view(b)), units = [a, b].every((c) => piecesOf(c).every((q) => q.own.shape !== 'flat' || q.own.scaled)), z = units ? 1 : B.k / A.k, PA = (p) => { const [x, y] = A.P(p); return [a.x + x, a.y + HEAD + y]; }, PB = (p) => { const [x, y] = B.P(p); return [b.x + x, b.y + HEAD + y]; };
  const pa = piecesOf(a), pb = piecesOf(b), taken = (parts) => new Set(mates(parts).flatMap(([i, f, j, g]) => [`${i}|${f}`, `${j}|${g}`])), Ta = taken(pa), Tb = taken(pb), list = [];
  for (const f of all(pa)) { if (Ta.has(`${f.i}|${f.id}`)) continue; const at = PA(f.c); for (const g of all(pb)) {
    if (Tb.has(`${g.i}|${g.id}`) || Math.abs(f.area - g.area * (plane ? z : z * z)) > 0.02 * f.area) continue; const to = PB(g.c), d = Math.hypot(at[0] - to[0], at[1] - to[1]); if (d > reach * 1.6) continue;
    const facing = plane ? dot(unit(sub(f.b, f.a)), turn(R0, unit(sub(g.b, g.a)))) : dot(f.n, turn(R0, g.n)), cost = d + reach * 0.4 * (1 + facing); if (cost < reach * 1.6 && d < reach + reach * 0.6 * Math.max(0, -facing)) list.push({ f, g, cost, spots: [at, to] });
  } }
  list.sort((p, q) => p.cost - q.cost);
  for (const { f, g, spots } of list.slice(0, 12)) {
    let m = null; if (plane) m = mul(toward2(turn(R0, sub(g.b, g.a)), sub(f.a, f.b)), R0); else {
      const n = neg(f.n), R1 = mul(toward(turn(R0, g.n), n), R0), P = g.p.map((p) => turn(R1, sub(p, g.c))), Q = f.p.map((p) => sub(p, f.c)), tol = 0.012 * Math.sqrt(f.area);
      if (f.circle && g.circle) { if (Math.abs(f.circle - g.circle) < tol) m = R1; } else if (f.corners.length && f.corners.length === g.corners.length) {
        const [e, h] = square(n), way = (v) => Math.atan2(dot(v, h), dot(v, e)), w0 = way(turn(R1, sub(g.corners[0], g.c))); const turns = f.corners.map((c) => { const t = way(sub(c, f.c)) - w0; return t - 2 * Math.PI * Math.round(t / (2 * Math.PI)); }).sort((s, t) => Math.abs(s) - Math.abs(t));
        for (const t of turns) { const T = around(n, t); if (covers(P.map((p) => turn(T, p)), Q, tol)) { m = mul(T, R1); break; } }
      }
    }
    if (!m) continue; const grow = (q) => (z === 1 ? q : { ...q, own: { ...q.own, pts: q.own.pts.map((p) => p.map((v) => v * z)), scaled: false, ...(q.own.line && { line: q.own.line.map((p) => p.map((v) => v * z)) }) }, at: q.at.map((v) => v * z) }), at = sub(f.c, turn(m, g.c.map((v) => v * z)));
    const moved = pb.map(grow).map((q) => ({ own: q.own, m: mul(m, q.m), at: plus(turn(m, q.at), at) })); if (moved.some((q) => within(q.at, pa)) || pa.some((q) => within(q.at, moved)) || pa.length + moved.length > 12) continue;
    const { parts, by } = middle([...pa, ...moved]), card = { shape: 'joined', ...(plane && { plane: true }), parts }; return { card: place(card, PA(by), A.k, Va), spots };
  }
  return null;
}
/** The same for directions in a plane, so a flat shape is never turned over. */
const toward2 = (a, b) => around([0, 0, 1], Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]));
/** The piece of a joined card under a point of it, or -1. The front one wins. */
export function pieceAt(c, [x, y], inside) { const { P, back } = eye(c, c.w, c.h), F = joinedForm(c).faces; let best = -1, top = -Infinity; for (const f of F) { if (!c.plane && dot(f.n, back) < 1e-6) continue; if (!inside([x, y], f.p.map(P))) continue; const d = f.p.reduce((s, p) => s + dot(p, back), 0) / f.p.length; if (d > top) { top = d; best = f.piece; } } return best; }
/** Takes piece i off a joined card. Returns the cards that are left, with the piece itself first. Pieces that no longer touch each other come apart too. */
export function takeOff(c, i) {
  const { k, P } = eye(c, c.w, c.h), V = view(c), M = mates(c.parts), group = c.parts.map((_, j) => j); for (let again = true; again;) { again = false; for (const [a, , b] of M) if (a !== i && b !== i && group[a] !== group[b]) { const [lo, hi] = [group[a], group[b]].sort((p, q) => p - q); group.forEach((g, j) => { if (g === hi) group[j] = lo; }); again = true; } }
  const sets = [[i], ...[...new Set(group.filter((_, j) => j !== i))].map((g) => group.flatMap((h, j) => (h === g && j !== i ? [j] : [])))];
  return sets.map((l) => { const at = (p) => { const [x, y] = P(p); return [c.x + x, c.y + HEAD + y]; }; if (l.length === 1) { const q = c.parts[l[0]]; return place(q.own, at(q.at), k, mul(V, q.m)); } const { parts, by } = middle(l.map((j) => c.parts[j])); return place({ shape: 'joined', ...(c.plane && { plane: true }), parts }, at(by), k, V); });
}
export { center };
