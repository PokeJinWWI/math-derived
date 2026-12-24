// Cutting a solid with a plane through three points on it. What is cut off is a solid too, and can be cut again.
// All the solids here are convex, so a part is always one convex piece: { shape: 'part', like, by, side }, where like is what was cut.
import { faces3 } from './solids.js';
import { polyName, angles, signed } from './shape.js';
import { standard } from './forms.js';
import { curveName, bends } from './plate.js';
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a); return a.map((v) => v / l); }, TAU = 2 * Math.PI;
const box3 = (P) => [0, 1, 2].map((i) => { let a = Infinity, b = -Infinity; for (const p of P) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); } return [a, b]; });
/** The plane n . p = d through three points, or null when they are in a line. */
export function plane([a, b, c]) { const n = cross(sub(b, a), sub(c, a)), l = len(n), k = len(sub(b, a)) * len(sub(c, a)); if (!(l > 0.02 * k) || k === 0) return null; const u = n.map((v) => v / l); return { n: u, d: dot(u, a) }; }
/** Splits a face by a plane. Points closer than eps are on the plane, so no slivers are left. */
function carve(p, { n, d }, eps) {
  const D = p.map((q) => { const v = dot(n, q) - d; return Math.abs(v) < eps ? 0 : v; }), lo = [], hi = [], cut = [], low = D.some((v) => v < 0), high = D.some((v) => v > 0);
  p.forEach((q, i) => { const j = (i + 1) % p.length, r = p[j], a = D[i], b = D[j]; if (a <= 0) lo.push(q); if (a >= 0) hi.push(q); if (a === 0) cut.push(q); if (a * b < 0) { const t = a / (a - b), m = q.map((x, k) => x + (r[k] - x) * t); lo.push(m); hi.push(m); cut.push(m); } });
  return { lo: low ? lo : [], hi: high ? hi : [], cut: low || high ? cut : [], through: low && high };
}
/** How many flat faces a solid has had names for. The next one cut into it gets this number. */
const count = (like) => (like.shape === 'part' ? count(like.like) + 1 : { cylinder: 2, cone: 1, sphere: 0 }[like.shape] ?? faces3(like).length);
/** Every little face of a solid: { p, n, face }. The round side of a cylinder or cone, and a whole sphere, are one face, called 's'. */
export function surface(like) {
  if (like.shape === 'part') return partForm(like).faces;
  const F = faces3(like), curved = { cylinder: 2, cone: 1, sphere: 0 }[like.shape], ball = like.shape === 'sphere', all = F.flat(), c = [0, 1, 2].map((i) => all.reduce((s, p) => s + p[i], 0) / all.length);
  return F.map((p, i) => {
    let n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))); if (!n.every(Number.isFinite)) n = unit(cross(sub(p[2], p[1]), sub(p[p.length - 1], p[1]))); if (dot(n, sub(p[0], c)) < 0) n = n.map((v) => -v);
    return { p, n, face: curved !== undefined && i >= curved ? 's' : String(i), ...(ball && { ns: p.map(unit) }) };
  });
}
const sizeOf = (faces) => { let m = 1e-9; for (const f of faces) for (const p of f.p) m = Math.max(m, len(p)); return m; };
const axesOn = (n) => { const e = unit(Math.abs(n[2]) < 0.999999 ? cross([0, 0, 1], n) : [1, 0, 0]); return [e, cross(n, e)]; };
/** Leaves out points that repeat, and points in the middle of a side. */
export function neat(ring, size) {
  const l = ring.filter((p, i) => len(sub(p, ring[(i + ring.length - 1) % ring.length])) > 1e-6 * size);
  return l.filter((p, i) => { const a = sub(p, l[(i + l.length - 1) % l.length]), b = sub(l[(i + 1) % l.length], p); return len(cross(a, b)) > 1e-7 * len(a) * len(b); });
}
/** Where a plane meets a solid: { ring, curved }, or null when it only touches it. curved: part of the edge is round. */
function ringOf(faces, q, size) {
  const all = []; let bent = 0, lo = false, hi = false; for (const f of faces) { const c = carve(f.p, q, 1e-7 * size); if (c.lo.length) lo = true; if (c.hi.length) hi = true; if (c.cut.length > 1 && f.face === 's') bent++; all.push(...c.cut); }
  if (!lo || !hi) return null; let ring = []; for (const p of all) if (!ring.some((z) => len(sub(z, p)) < 2e-6 * size)) ring.push(p); if (ring.length < 3) return null;
  const n = q.n[2] < 0 ? q.n.map((v) => -v) : q.n, [e, f] = axesOn(n), c = [0, 1, 2].map((k) => ring.reduce((s, p) => s + p[k], 0) / ring.length), at = (p) => Math.atan2(dot(sub(p, c), f), dot(sub(p, c), e));
  ring = neat(ring.map((p) => [at(p), p]).sort((a, b) => a[0] - b[0]).map((z) => z[1]), size); return ring.length < 3 ? null : { ring, curved: bent > 5 };
}
/** The solid that a part was cut from in the first place, and how far the middle of the part is from its middle. */
export function rootOf(like) { let off = [0, 0, 0]; while (like.shape === 'part') { off = plus(off, partForm(like).middle); like = like.like; } return { root: like, off }; }
const flatArea = (p) => Math.abs(signed(p));
/**
 * { ring: the cut as 3D points, flat: the same shape laid flat, name, angles, round }, or null when the plane misses the solid.
 * round: false for straight sides, true for a circle, 'oval', or 'arc' when only some of the edge is round.
 */
export function section(card, cut) {
  const q = plane(cut), like = q && standard(card); if (!like) return null; const { shape, dims: D } = like, { d } = q, n = q.n[2] < 0 ? q.n.map((v) => -v) : q.n, [e, f] = axesOn(n), base = q.n.map((v) => v * d), lay = (r) => r.map((p) => [dot(sub(p, base), e), dot(sub(p, base), f)]);
  if (shape === 'sphere') { const r = Math.sqrt(Math.max(0, D.r ** 2 - d * d)); if (r < 1e-6 * D.r) return null; const ring = Array.from({ length: 96 }, (_, i) => { const a = (TAU * i) / 96; return base.map((v, k) => v + r * (Math.cos(a) * e[k] + Math.sin(a) * f[k])); }); return { ring, flat: lay(ring), name: 'circle', angles: null, round: true }; }
  const faces = surface(like), got = ringOf(faces, q, sizeOf(faces)); if (!got) return null; const { ring, curved } = got, flat = lay(ring), round = ['cylinder', 'cone'].includes(shape);
  if (!curved) return { ring, flat, name: round && ring.length === 3 && shape === 'cone' ? 'isosceles triangle' : polyName(flat), angles: ring.length <= 12 ? angles(flat) : null, round: false };
  if (round) { const name = roundName(shape, D, q, ring); return { ring, flat, name, angles: null, round: kindOf(name) }; }
  const { root, off } = rootOf(like), whole = section(root, cut.map((p) => plus(p, off))), name = whole && flatArea(flat) > 0.995 * flatArea(whole.flat) ? whole.name : curveName(flat) || (whole ? `part of ${whole.name.replace(/^part of /, '').replace(/^(?!an? )/, (/^[aeiou]/.test(whole.name) ? 'an ' : 'a '))}` : 'curved shape'); return { ring, flat, name, angles: null, round: kindOf(name) };
}
const kindOf = (name) => (name === 'circle' ? true : name === 'ellipse' ? 'oval' : 'arc');
/** Every piece of a solid's surface: { key, p, n }. The cut divides each face in two, + and -. Without a cut, each face has both keys. */
export function areas(card) {
  const like = standard(card); if (!like) return []; const q = card.cut?.length === 3 ? plane(card.cut) : null, F = surface(like), eps = 1e-7 * sizeOf(F);
  return F.flatMap(({ p, n, face, ns }) => { if (!q) return [{ key: `${face}+`, p, n, ns }, { key: `${face}-`, p, n, ns }]; const { lo, hi } = carve(p, q, eps); return [[hi, '+'], [lo, '-']].filter(([r]) => r.length > 2).map(([r, s]) => ({ key: face + s, p: r, n })); });
}
/** What a part of a solid needs to know about the solid it came from. */
export const partOf = (c) => ({ like: standard(c), by: c.cut });
/** The edges of a closed surface. An edge inside a round side has A and B, the faces next to it, and only shows on the outline. */
function edgesOf(faces, size) {
  const near = 2e-5 * size, id = (p) => p.map((v) => Math.round(v / near)).join(), E = new Map();
  faces.forEach((f, i) => f.p.forEach((a, k) => { const b = f.p[(k + 1) % f.p.length], [x, y] = [id(a), id(b)]; if (x === y) return; const key = x < y ? `${x}|${y}` : `${y}|${x}`, e = E.get(key); if (e) e.f.push(i); else E.set(key, { a, b, f: [i] }); }));
  const out = []; for (const { a, b, f: [A, B] } of E.values()) { if (B === undefined && faces[A].face === 's') continue; const same = B !== undefined && faces[A].face === faces[B].face; out.push({ a, b, ...(same && { A, B }), of: B === undefined ? [faces[A].face] : [faces[A].face, faces[B].face] }); }
  return out;
}
const made = new Map(), quick = new WeakMap();
/** The solid on one side of a cut, centered: { faces, edges, size, middle }. middle: where its center was in the solid it came from. */
export function partForm({ like, by, side }) {
  const old = quick.get(like)?.find((q) => q.by === by && q.side === side); if (old) return old.form;
  const key = JSON.stringify([like, by, side]); let form = made.get(key);
  if (!form) {
    const q = plane(by), from = surface(like), big = sizeOf(from), faces = from.flatMap(({ p, n, face, ns }) => { const c = carve(p, q, 1e-7 * big), r = side === '+' ? c.hi : c.lo; return r.length < 3 ? [] : [{ p: r, n, face, ...(ns && { ns: rootOf(like).root.shape === 'sphere' ? r.map((z) => unit(plus(z, rootOf(like).off))) : ns }) }]; }), cap = ringOf(from, q, big);
    if (cap) faces.push({ p: cap.ring, n: side === '+' ? q.n.map((v) => -v) : q.n, face: String(count(like)) });
    const B = box3(faces.flatMap((f) => f.p)), m = faces.length ? B.map(([a, b]) => (a + b) / 2) : [0, 0, 0], moved = faces.map((f) => ({ ...f, p: f.p.map((p) => sub(p, m)) })), size = Math.max(1e-6, sizeOf(moved)); form = { faces: moved, edges: edgesOf(moved, size), size, middle: m, whole: !cap }; made.set(key, form); if (made.size > 80) made.delete(made.keys().next().value);
  }
  quick.set(like, [{ by, side, form }, ...(quick.get(like) || []).slice(0, 5)]); return form;
}
const forms = new Map();
/** Any solid that can be cut, as faces and edges around its middle. */
export function bodyForm(like) {
  if (like.shape === 'part') return partForm(like); const key = JSON.stringify(like); let f = forms.get(key);
  if (!f) { const faces = surface(like), size = sizeOf(faces); f = { faces, edges: edgesOf(faces, size), size, middle: [0, 0, 0] }; forms.set(key, f); if (forms.size > 40) forms.delete(forms.keys().next().value); } return f;
}
export function volume(faces) { let v = 0; for (const { p, n } of faces) { let s = [0, 0, 0]; for (let i = 2; i < p.length; i++) s = plus(s, cross(sub(p[i - 1], p[0]), sub(p[i], p[0]))); v += (Math.abs(dot(s, n)) * dot(p[0], n)) / 6; } return v; }
/** Does a finished cut really divide the solid? */
export const divides = (like, cut) => { const q = plane(cut); if (!q) return false; const F = surface(like); return !!ringOf(F, q, sizeOf(F)); };

/** The corners of a solid: { p, faces }, where faces are the names of the faces that meet there. A point on a round edge is not a corner. */
export function cornersOf(like) {
  const { faces, edges, size } = bodyForm(like), near = 2e-5 * size, id = (p) => p.map((v) => Math.round(v / near)).join(), at = new Map(), add = (p, l) => { const k = id(p), z = at.get(k); if (z) l.forEach((f) => z.faces.add(f)); else at.set(k, { p, faces: new Set(l) }); };
  for (const e of edges) if (e.A === undefined) { add(e.a, e.of); add(e.b, e.of); }
  const { root, off } = rootOf(like), out = [...at.values()].filter((z) => z.faces.size > 2).map((z) => ({ p: z.p, faces: [...z.faces] }));
  if (root.shape === 'cone') { const tip = sub([0, 0, root.dims.h / 2], off), on = faces.filter((f) => f.p.some((p) => len(sub(p, tip)) < near)); if (on.length && !out.some((z) => len(sub(z.p, tip)) < near)) out.push({ p: tip, faces: [...new Set(on.map((f) => f.face))] }); }
  return out;
}
/** Where a point of a cut catches: corners, edges, and the center of a ball where a flat face shows it. */
export function spots(like) {
  const { faces, edges, size } = bodyForm(like), { root, off } = rootOf(like), c = off.map((v) => -v), cap = root.shape === 'sphere' && faces.some((f) => f.face !== 's' && Math.abs(dot(f.n, sub(c, f.p[0]))) < 1e-5 * size);
  return { corners: cornersOf(like).map((q) => q.p), hearts: cap ? [c] : [], lines: edges.filter((e) => e.A === undefined) };
}
/** A cut that nearly goes through the center of a ball goes exactly through it. i: the point that gives way. */
export function throughCenter(like, cut, i) {
  const { root, off } = rootOf(like), q = root.shape === 'sphere' && cut.length === 3 && plane(cut), c = off.map((v) => -v); if (!q || Math.abs(dot(q.n, c) - q.d) > 0.13 * root.dims.r || Math.abs(dot(q.n, c) - q.d) < 1e-9 * root.dims.r) return cut;
  const [a, b] = cut.filter((_, j) => j !== i), want = plane([a, b, c]); if (!want) return cut; const ring = section(like, [a, b, c])?.ring; if (!ring) return cut;
  const p = ring.reduce((m, z) => (len(sub(z, cut[i])) < len(sub(m, cut[i])) ? z : m)), out = cut.map((z, j) => (j === i ? p : z)); return plane(out) ? out : cut;
}
/** Three points of a ring that are far apart. */
export const three = (ring) => { const n = ring.length, a = ring[0], b = ring[Math.floor(n / 3)], c = ring[Math.floor((2 * n) / 3)]; return [a, b, c]; };
/** Every cut through the middle that leaves two equal halves, as three points on the solid. */
export function halves(like) {
  const { faces, size } = bodyForm(like), all = Math.abs(volume(faces)), { root, off } = rootOf(like), axis = off.map((v) => -v), ways = [[0, 0, 1], [1, 0, 0], [0, 1, 0]], caps = []; for (let q = like; q.shape === 'part'; q = q.like) caps.push(plane(q.by).n);
  for (const n of caps) ways.push(...axesOn(n[2] < 0 ? n.map((v) => -v) : n), n); if (caps.length > 1) ways.push(unit(plus(caps[0], caps[1])), unit(sub(caps[0], caps[1])));
  const out = [], seen = []; for (const n of ways) { if (!n.every(Number.isFinite)) continue; for (const o of root.shape === 'sphere' ? [axis] : [[0, 0, 0], axis]) {
    const d = dot(n, o); if (seen.some((z) => Math.abs(Math.abs(dot(z.n, n)) - 1) < 1e-6 && Math.abs(z.d * Math.sign(dot(z.n, n)) - d) < 1e-6 * size)) continue;
    const r = ringOf(faces, { n, d }, size); if (!r) continue; const cut = three(r.ring); if (!plane(cut)) continue; const half = Math.abs(volume(partForm({ like, by: cut, side: '+' }).faces)); if (Math.abs(half / all - 0.5) < 0.004) { seen.push({ n, d }); out.push(cut); } } }
  return out;
}

// ---- the sizes of a part that stands on its own
const extent = (like) => box3(bodyForm(like).faces.flatMap((f) => f.p)).map(([a, b]) => b - a);
/** What can be measured on a part: { r, h } or { l, w, h } or { s, h }. */
export function measures(like) {
  const { root, off } = rootOf(like), [x, y, z] = extent(like); if (root.shape === 'sphere') return { r: root.dims.r };
  if (root.shape === 'cylinder' || root.shape === 'cone') { let r = 0; for (const f of bodyForm(like).faces) for (const p of f.p) r = Math.max(r, Math.hypot(p[0] + off[0], p[1] + off[1])); return { r, h: z }; }
  return root.shape === 'prism' || root.shape === 'pyramid' ? { s: root.dims.s, h: z } : { l: x, w: y, h: z };
}
/** Lines on the part that show its sizes: { k, v, a, b }. A size with no line of its own on the part is left out. */
export function measured(like) {
  const M = measures(like), { root, off } = rootOf(like), { faces, edges, size } = bodyForm(like), o = off.map((v) => -v), on = (p) => faces.every((f) => dot(f.n, sub(p, f.p[0])) < 1e-4 * size), rim = edges.filter((e) => e.A === undefined && e.of.includes('s')).flatMap((e) => [e.a, e.b]), out = [];
  if ('r' in M) {
    const [, , [lo, hi]] = box3(faces.flatMap((f) => f.p)), ends = root.shape === 'sphere' ? [o] : [[o[0], o[1], lo], [o[0], o[1], hi]];
    for (const c of ends) { const p = on(c) && rim.filter((q) => Math.abs(len(sub(q, c)) - M.r) < 2e-3 * M.r && (root.shape === 'sphere' || Math.abs(q[2] - c[2]) < 1e-5 * size)); if (p?.length) { out.push({ k: 'r', v: M.r, a: c, all: p }); break; } }
    if (M.h && ends.every(on)) out.push({ k: 'h', v: M.h, a: ends[0], b: ends[1] }); return out;
  }
  const { lines } = spots(like), run = new Map(); for (const e of lines) { if (e.of.length < 2) continue; const k = [...e.of].sort().join('|'); run.set(k, [...(run.get(k) || []), e.a, e.b]); }
  for (const [k, i] of [['l', 0], ['w', 1], ['h', 2]]) if (k in M) for (const l of run.values()) { const s = [...l].sort((p, q) => p[i] - q[i]), a = s[0], b = s[s.length - 1]; if (Math.abs(b[i] - a[i] - M[k]) < 1e-5 * size && len(sub(b, a)) - (b[i] - a[i]) < 1e-5 * size) out.push({ k, v: M[k], a, b }); }
  return out;
}
/** How much each direction grows when size k becomes v. */
export function growth(like, k, v) { const q = v / measures(like)[k], { shape } = rootOf(like).root; return shape === 'sphere' ? [q, q, q] : k === 'h' ? [1, 1, q] : k === 'r' || k === 's' ? [q, q, 1] : k === 'l' ? [q, 1, 1] : [1, q, 1]; }
export const stretched = (pts, q) => pts.map((p) => p.map((v, i) => v * q[i]));
export function grown(like, q) {
  if (like.shape === 'part') return { ...like, like: grown(like.like, q), by: stretched(like.by, q) }; const D = like.dims, r = (v) => +v.toPrecision(12);
  if (like.shape === 'cube' || like.shape === 'box') { const [l, w, h] = (like.shape === 'cube' ? [D.s, D.s, D.s] : [D.l, D.w, D.h]).map((v, i) => r(v * q[i])); return { shape: 'box', dims: { l, w, h } }; }
  if (like.shape === 'pull') return { ...like, dims: { h: r(D.h * q[2]) }, pts: like.pts.map(([x, y]) => [x * q[0], y * q[1]]) };
  return { shape: like.shape, dims: Object.fromEntries(Object.entries(D).map(([k, v]) => [k, k === 'n' ? v : r(v * (k === 'h' ? q[2] : q[0]))])) };
}
/** A part that is itself an ordinary solid, such as a shorter cylinder or the tip of a cone: { shape, dims }, or null. */
export function plain(like) {
  if (like.shape !== 'part') return null; const { root, off } = rootOf(like), [x, y, z] = extent(like), cuts = []; for (let q = like; q.shape === 'part'; q = q.like) cuts.push(plane(q.by).n); const r = (v) => +v.toPrecision(10);
  if (root.shape === 'box' || root.shape === 'cube') return cuts.every((n) => Math.max(...n.map(Math.abs)) > 1 - 1e-9) ? { shape: 'box', dims: { l: r(x), w: r(y), h: r(z) } } : null;
  if (!cuts.every((n) => Math.abs(n[2]) > 1 - 1e-9)) return null; const top = off[2] + z / 2 > (root.dims.h / 2) * (1 - 1e-7), k = z / root.dims.h;
  if (root.shape === 'cylinder') return { shape: 'cylinder', dims: { r: root.dims.r, h: r(z) } }; if (root.shape === 'prism') return { shape: 'prism', dims: { ...root.dims, h: r(z) } }; if (root.shape === 'pull') return null;
  return top && root.shape === 'cone' ? { shape: 'cone', dims: { r: r(root.dims.r * k), h: r(z) } } : top && root.shape === 'pyramid' ? { shape: 'pyramid', dims: { ...root.dims, s: r(root.dims.s * k), h: r(z) } } : null;
}

// ---- faces laid flat
/** One face of a solid laid flat: { flat, name, angles, round }. The round side of a cylinder or cone is unrolled. A sphere can't be laid flat, so it gives null. */
export function faceFlat(card, face) {
  const like = standard(card); if (!like) return null; const D = like.dims;
  if (face === 's') {
    if (like.shape === 'part') return unroll(like);
    if (like.shape === 'cylinder') { const x = Math.PI * D.r, y = D.h / 2, flat = [[-x, -y], [x, -y], [x, y], [-x, y]]; return { flat, name: 'rectangle, the round side unrolled', angles: angles(flat), round: false }; }
    if (like.shape === 'cone') { const l = Math.hypot(D.r, D.h), t = (TAU * D.r) / l, N = 72; return { flat: [[0, 0], ...Array.from({ length: N + 1 }, (_, i) => { const a = -Math.PI / 2 - t / 2 + (t * i) / N; return [l * Math.cos(a), l * Math.sin(a)]; })], name: 'part of a circle, the round side unrolled', angles: null, round: 'arc' }; }
    return null;
  }
  const F = surface(like), hit = F.find((f) => f.face === face); if (!hit) return null; const p = neat(hit.p, sizeOf(F)); if (p.length < 3) return null;
  const n = hit.n, up = n[2] < -1e-9 ? n.map((v) => -v) : n, [e, f] = axesOn(up); let flat = p.map((q) => [dot(sub(q, p[0]), e), dot(sub(q, p[0]), f)]); if (signed(flat) < 0) flat = flat.reverse();
  if (p.length <= 12) return { flat, name: polyName(flat), angles: angles(flat), round: false }; const name = curveName(flat) || (bends(flat).length ? 'curved shape' : 'ellipse'); return { flat, name, angles: null, round: kindOf(name) };
}
/** The round side of a part of a cylinder or cone, rolled out. null for a ball, or when the side is in two pieces. */
function unroll(like) {
  const { root, off } = rootOf(like), D = root.dims; if (root.shape !== 'cylinder' && root.shape !== 'cone') return null; const cone = root.shape === 'cone', slant = cone ? Math.hypot(D.r, D.h) : 0, step = TAU / 96;
  const list = surface(like).filter((f) => f.face === 's').map((f) => { const p = f.p.map((q) => plus(q, off)), c = [0, 1].map((i) => p.reduce((s, q) => s + q[i], 0)); return { p, a: Math.atan2(c[1], c[0]) }; }).sort((a, b) => a.a - b.a); if (!list.length) return null;
  const gaps = list.map((f, i) => (i ? f.a - list[i - 1].a : f.a + TAU - list[list.length - 1].a)), wide = gaps.map((g, i) => [g, i]).filter(([g]) => g > 1.6 * step); if (wide.length > 1) return null; const first = wide.length ? wide[0][1] : 0, order = [...list.slice(first), ...list.slice(0, first).map((f) => ({ ...f, a: f.a + TAU }))];
  const spread = (q, a) => { const t = Math.atan2(q[1], q[0]), near = Math.hypot(q[0], q[1]) < 1e-9 * D.r ? a : t + TAU * Math.round((a - t) / TAU); if (!cone) return [near * D.r, q[2]]; const s = slant * ((D.h / 2 - q[2]) / D.h), w = (near * D.r) / slant; return [s * Math.cos(w), s * Math.sin(w)]; };
  const size = Math.max(D.r, D.h), id = (q) => q.map((v) => Math.round(v / (2e-5 * size))).join(), E = new Map(); for (const f of order) { const l = f.p.map((q) => spread(q, f.a)); l.forEach((a, i) => { const b = l[(i + 1) % l.length], [x, y] = [id(a), id(b)]; if (x === y) return; const k = x < y ? `${x}|${y}` : `${y}|${x}`; if (E.has(k)) E.set(k, null); else E.set(k, { a, b, x, y }); }); }
  const rim = [...E.values()].filter(Boolean); if (rim.length < 3) return null; const loop = [rim[0].a, rim[0].b]; let end = rim[0].y; const left = new Set(rim.slice(1)); while (end !== rim[0].x) { const e = [...left].find((z) => z.x === end || z.y === end); if (!e) return null; left.delete(e); const fwd = e.x === end; end = fwd ? e.y : e.x; loop.push(fwd ? e.b : e.a); } if (left.size) return null; loop.pop();
  let flat = neat(loop.map((q) => [...q, 0]), size).map((q) => q.slice(0, 2)); if (flat.length < 3) return null; if (signed(flat) < 0) flat = flat.reverse(); const few = flat.length <= 8;
  if (cone) { const t = Math.PI / 2 + ((order[0].a + order[order.length - 1].a) / 2) * (D.r / slant), c = Math.cos(-t), s = Math.sin(-t); flat = flat.map(([x, y]) => [x * c - y * s, x * s + y * c]); } // the tip points up
  return { flat, name: `${few ? polyName(flat) : curveName(flat) || 'curved shape'}, the round side unrolled`, angles: few ? angles(flat) : null, round: few ? false : 'arc' };
}
function roundName(shape, D, { n, d }, ring) {
  const up = Math.abs(n[2]), h = D.h / 2, ends = (z) => ring.filter((p) => Math.abs(p[2] - z) < 1e-6 * D.h).length >= 2;
  if (up > 1 - 1e-9) return 'circle';
  if (shape === 'cylinder') return up < 1e-9 ? 'rectangle' : ends(h) || ends(-h) ? 'part of an ellipse' : 'ellipse';
  if (Math.abs(n[2] * h - d) < 1e-9 * D.h) return 'isosceles triangle'; // through the tip
  const tilt = Math.acos(up), side = Math.atan2(D.h, D.r), kind = Math.abs(tilt - side) < 1e-6 ? 'a parabola' : tilt < side ? 'an ellipse' : 'a hyperbola';
  return ends(-h) || kind !== 'an ellipse' ? `part of ${kind}` : 'ellipse';
}

// ---- the knife: a line drawn over a solid cuts straight in, the way it is seen
/** The directions of the cuts people usually want: level, upright, and from corner to corner. */
function usualWays(like) {
  const { root } = rootOf(like), D = root.dims || {}, out = [[0, 0, 1]], around = (n, s = 0) => { for (let i = 0; i < n; i++) { const a = s + (Math.PI * i) / n; out.push([Math.cos(a), Math.sin(a), 0]); } };
  if (root.shape === 'box' || root.shape === 'cube') { const [x, y, z] = root.shape === 'cube' ? [D.s, D.s, D.s] : [D.l, D.w, D.h]; out.push([1, 0, 0], [0, 1, 0], ...[[y, x, 0], [y, -x, 0], [z, 0, x], [z, 0, -x], [0, z, y], [0, z, -y]].map(unit)); }
  else if (root.shape === 'prism' || root.shape === 'pyramid') around(2 * D.n, D.n % 2 ? 0 : Math.PI / (2 * D.n)), around(D.n); else if (root.shape === 'pull') around(4);
  for (let q = like; q.shape === 'part'; q = q.like) { const n = plane(q.by).n; out.push(n, ...axesOn(n)); } return out;
}
/**
 * from, to: where the line starts and ends on the screen, from the middle of the solid, y up, in the solid's units. view: { right, up, back }.
 * Returns three points of the cut, or null when the line misses the solid. Common cuts win when the line runs like one of them. near: how close counts, in units.
 */
export function knife(like, from, to, { right, up, back }, near) {
  const { faces, size } = bodyForm(like), way = [to[0] - from[0], to[1] - from[1]], l = Math.hypot(...way); if (l < 0.05 * size) return null; const e = way.map((v) => v / l), f = [-e[1], e[0]], reach = f[0] * from[0] + f[1] * from[1];
  const flat3 = (p) => [dot(p, right), dot(p, up)], { root, off } = rootOf(like), heart = off.map((v) => -v), ball = root.shape === 'sphere', P = faces.flatMap((q) => q.p), turn3 = ['cylinder', 'cone'].includes(root.shape);
  { const d = P.map((p) => dot2(flat3(p), f) - reach); if (Math.max(...d) < 1e-6 * size || Math.min(...d) > -1e-6 * size) return null; }
  const spot = spots(like), marks = [[0, 0, 0], heart, ...spot.corners, ...(turn3 || ball ? [] : spot.lines.map(({ a, b }) => a.map((v, i) => (v + b[i]) / 2)))], cutAt = (n, d) => { const r = ringOf(faces, { n, d }, size); return r && three(r.ring); };
  let ways = ball && like.shape === 'sphere' ? [[0, 0, 1]] : usualWays(like); if (turn3) { const side = unit([right[0], right[1], 0]); ways = [[0, 0, 1], ...(side.every(Number.isFinite) ? [side] : [])]; }
  let best = null, least = Infinity; ways.forEach((n, i) => {
    const s = [dot(n, right), dot(n, up)], seen = Math.hypot(...s); if (seen < 0.42) return; const tilt = Math.asin(Math.min(1, Math.abs(cross2(f, [s[0] / seen, s[1] / seen])))); if (tilt > 0.16) return; // the line has to run the way this cut looks
    const sign = s[0] * f[0] + s[1] * f[1] < 0 ? -1 : 1, m = n.map((v) => v * sign), mid = dot2(flat3([0, 0, 0]), f), d = ((reach - mid) / (s[0] * f[0] * sign + s[1] * f[1] * sign)), tidy = i < 3 ? 0 : 0.05, cost = tilt + tidy + 0.12 * Math.acos(Math.min(1, seen)); if (cost < least) { least = cost; best = { n: m, d, seen }; }
  });
  if (best) { let { n, d } = best, m = (1.25 * near) / best.seen; const go = [...marks].map((p) => dot(p, n)).filter((v) => cutAt(n, v)); for (const [i, v] of go.entries()) if (Math.abs(v - best.d) < (i ? m : 1.4 * m)) { m = Math.abs(v - best.d) / (i ? 1 : 1.4); d = v; } const c = cutAt(n, d); if (c) return c; }
  // no common cut: straight in along the view. It still catches on corners, middles of edges and the center
  const seen = (p) => dot2(flat3(p), f) - reach, on = marks.filter((p) => Math.abs(seen(p)) < near).sort((p, q) => Math.abs(seen(p)) - Math.abs(seen(q))); let n = right.map((v, i) => v * f[0] + up[i] * f[1]), d = reach;
  const a = on[0], b = a && on.find((p) => Math.hypot(flat3(p)[0] - flat3(a)[0], flat3(p)[1] - flat3(a)[1]) > 0.4 * size); if (b) { const g = unit(cross(sub(b, a), back)); n = g; d = dot(g, a); } else if (a) d = dot(n, a);
  return cutAt(n, d) || cutAt(right.map((v, i) => v * f[0] + up[i] * f[1]), reach);
}
const dot2 = (a, b) => a[0] * b[0] + a[1] * b[1], cross2 = (a, b) => a[0] * b[1] - a[1] * b[0];
/** A common cut by name: 'half', 'level', 'upright', 'front' or 'diagonal'. at: how far along it is, 0 to 1. Three points, or null. */
export function cutLike(like, how, at = 0.5) {
  if (how === 'half') return halves(like)[0] || null; const { faces, size } = bodyForm(like), diagonal = usualWays(like).find((v) => Math.abs(v[2]) < 1e-9 && Math.abs(v[0] * v[1]) > 1e-6), n = { level: [0, 0, 1], upright: [1, 0, 0], front: [0, 1, 0], diagonal: diagonal || unit([1, 1, 0]) }[how]; if (!n) return null;
  const d = faces.flatMap((f) => f.p).map((p) => dot(p, n)), lo = Math.min(...d), r = ringOf(faces, { n, d: lo + (Math.max(...d) - lo) * at }, size); return r && three(r.ring);
}
