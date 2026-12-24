// Solids made from a flat shape: spun around a line, folded along a line, or pulled straight up.
// Each builder returns faces ({ p, n, ns, group }) and edges ({ a, b, A, B }): an edge between two smooth faces only shows on the outline.
import { circle, part, fill, axes, profile, polyName, convex } from './shape.js';
import { partForm, rootOf, volume, bodyForm } from './slice.js';
import { curveName, bends } from './plate.js';
import { joinedForm } from './join.js';
import { netForm } from './net.js';
const TAU = 2 * Math.PI;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export function flat(pts) { return { faces: fill(pts).map((t) => ({ p: t.map((i) => [...pts[i], 0]), n: [0, 0, 1] })), edges: pts.map((a, i) => ({ a: [...a, 0], b: [...pts[(i + 1) % pts.length], 0] })), size: Math.max(...pts.map((q) => Math.hypot(...q))) }; }

export function pull(pts, h, round) {
  const sharp = new Set(round === 'arc' ? bends(pts) : []); // where a round edge meets a straight one
  const n = pts.length, lo = pts.map((q) => [...q, -h / 2]), hi = pts.map((q) => [...q, h / 2]), faces = [], edges = [];
  pts.forEach((q, i) => {
    const j = (i + 1) % n, d = [pts[j][0] - q[0], pts[j][1] - q[1]], l = Math.hypot(...d) || 1, out = (k) => { const a = pts[(k + n - 1) % n], b = pts[(k + 1) % n], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / m, (a[0] - b[0]) / m, 0]; };
    faces.push({ p: [lo[i], lo[j], hi[j], hi[i]], n: [d[1] / l, -d[0] / l, 0], ...(round && !(sharp.has(i) || sharp.has(j)) && { ns: [out(i), out(j), out(j), out(i)] }) });
  });
  const caps = fill(pts);
  for (const t of caps) { faces.push({ p: t.map((i) => hi[i]), n: [0, 0, 1] }); faces.push({ p: [...t].reverse().map((i) => lo[i]), n: [0, 0, -1] }); }
  pts.forEach((_, i) => { const j = (i + 1) % n; edges.push({ a: lo[i], b: lo[j] }, { a: hi[i], b: hi[j] }, { a: lo[i], b: hi[i], ...(round && !sharp.has(i) && { A: i, B: (i + n - 1) % n }) }); });
  return { faces, edges, size: Math.hypot(h / 2, ...pts.map((q) => Math.hypot(...q)).sort((a, b) => b - a).slice(0, 1)) };
}

/** Which way the fold line runs (way, in radians) and how far across the shape it sits (at, 0 to 1). */
export function foldLine(pts, way, at) { const e = [Math.cos(way), Math.sin(way)], f = [-e[1], e[0]], d = pts.map((q) => q[0] * f[0] + q[1] * f[1]), lo = Math.min(...d), k = lo + (Math.max(...d) - lo) * at; return { o: [f[0] * k, f[1] * k], e, f }; }
export function wayOf(pts, a, b) {
  let way = Math.atan2(b[1] - a[1], b[0] - a[0]); if (way <= -Math.PI / 2) way += Math.PI; if (way > Math.PI / 2) way -= Math.PI;
  if (Math.abs(way) < 0.12) way = 0; if (Math.abs(way) > Math.PI / 2 - 0.12) way = Math.PI / 2;
  const f = [-Math.sin(way), Math.cos(way)], d = pts.map((q) => q[0] * f[0] + q[1] * f[1]), lo = Math.min(...d), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  return { way, at: (m[0] * f[0] + m[1] * f[1] - lo) / (Math.max(...d) - lo) };
}
/** angle: between the two parts, in degrees. 180 is flat, 0 is closed. */
export function fold(pts, way, at, angle) {
  const { o, e, f } = foldLine(pts, way, at), { left, right, ends } = part(pts, o, e), t = Math.PI - (angle * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  const up = (q) => { const d = (q[0] - o[0]) * f[0] + (q[1] - o[1]) * f[1], u = (q[0] - o[0]) * e[0] + (q[1] - o[1]) * e[1]; return [o[0] + u * e[0] + d * c * f[0], o[1] + u * e[1] + d * c * f[1], d * s]; };
  const faces = [], edges = [], n = [-s * f[0], -s * f[1], c], size = Math.max(...pts.map((q) => Math.hypot(...q)));
  for (const [p, lift, group] of [[right, (q) => [...q, 0], 0], [left, up, 1]]) {
    if (p.length < 3) continue;
    fill(p).forEach((k) => faces.push({ p: k.map((i) => lift(p[i])), n: group ? n : [0, 0, 1], group }));
    p.forEach((q, i) => edges.push({ a: lift(q), b: lift(p[(i + 1) % p.length]) }));
  }
  const mid = ends ? mix(ends[0], ends[1], 0.5) : o, r = size * 0.3, arc = Array.from({ length: 25 }, (_, i) => { const a = Math.PI - (i / 24) * ((angle * Math.PI) / 180) - 0, w = Math.PI - a; return [mid[0] - Math.cos(w) * r * f[0], mid[1] - Math.cos(w) * r * f[1], Math.sin(w) * r]; });
  return { faces, edges, size, line: ends && ends.map((q, i) => { const d = (i ? 1 : -1) * size * 0.16; return [q[0] + e[0] * d, q[1] + e[1] * d, 0]; }), arc };
}

/** turn: how far around, in degrees. The axis becomes the z direction. */
export function spin(pts, round, axis, turn, N = 72) {
  const P = profile(round === true ? circle(Math.max(...pts.map((q) => Math.hypot(...q))), 48) : pts, axis), whole = turn >= 360, m = Math.max(3, Math.ceil((N * turn) / 360)), n = P.length;
  const zs = P.map((q) => q[1]), z0 = (Math.min(...zs) + Math.max(...zs)) / 2, R = Math.max(...P.map((q) => q[0]));
  const at = (q, i) => { const a = (((turn * i) / m) * Math.PI) / 180; return [q[0] * Math.cos(a), q[0] * Math.sin(a), q[1] - z0]; };
  const sharp = new Set(round === 'arc' ? bends(P) : []), faces = [], edges = [], id = P.map(() => []), out = (q, i, t) => { const a = (((turn * (i + t)) / m) * Math.PI) / 180; return [q[0] * Math.cos(a), q[0] * Math.sin(a), q[1]]; };
  P.forEach((q, j) => {
    const w = P[(j + 1) % n], l = Math.hypot(w[0] - q[0], w[1] - q[1]), v = [(w[1] - q[1]) / l, -(w[0] - q[0]) / l];
    if (q[0] < 1e-9 && w[0] < 1e-9) return; // lies on the axis
    const side = (k) => { const a = P[(k + n) % n], b = P[(k + 1 + n) % n], t = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return a[0] < 1e-9 && b[0] < 1e-9 ? null : [(b[1] - a[1]) / t, -(b[0] - a[0]) / t]; };
    const smooth = (z) => { if (!round || sharp.has(P.indexOf(z))) return v; const k = z === q ? side(j - 1) : side(j + 1); if (!k) return [0, Math.sign(v[1]) || 1]; const s = [v[0] + k[0], v[1] + k[1]], t = Math.hypot(...s) || 1; return [s[0] / t, s[1] / t]; };
    for (let i = 0; i < m; i++) {
      const p = [], ns = [];
      for (const [z, t] of [[q, 0], [q, 1], [w, 1], [w, 0]]) if (!(z[0] < 1e-9 && t)) { p.push(at(z, i + t)); ns.push(out(smooth(z), i, t)); }
      id[j][i] = faces.length; faces.push({ p, ns, n: out(v, i, 0.5) });
    }
  });
  P.forEach((q, j) => {
    const before = (j + n - 1) % n;
    for (let i = 0; i < m; i++) {
      if (q[0] > 1e-9) { const A = id[j][i], B = id[before][i]; edges.push({ a: at(q, i), b: at(q, i + 1), ...(round && !sharp.has(j) && A !== undefined && B !== undefined && { A, B }) }); } // a ring where the outline has a corner
      if (id[j].length && (whole || i)) edges.push({ a: at(q, i), b: at(P[(j + 1) % n], i), A: id[j][i], B: id[j][(i + m - 1) % m] });
    }
  });
  if (!whole) for (const [i, s] of [[0, -1], [m, 1]]) { // the flat shape at the start and at the end
    const a = (((turn * i) / m) * Math.PI) / 180, nn = [-Math.sin(a) * s, Math.cos(a) * s, 0];
    fill(P).forEach((t) => faces.push({ p: t.map((k) => at(P[k], i)), n: nn, group: 1 })); P.forEach((q, j) => edges.push({ a: at(q, i), b: at(P[(j + 1) % n], i) }));
  }
  const H = Math.max(...zs) - Math.min(...zs);
  return { faces, edges, size: Math.hypot(R, H / 2), axis: [[0, 0, -H / 2 - R * 0.18], [0, 0, H / 2 + R * 0.18]], R, H };
}
/** What a full turn makes, when it has an everyday name. */
export function spinName(pts, round, axis) {
  if (round && round !== 'arc') return round === true ? 'Sphere' : 'Spun ellipse';
  const P = profile(pts, axis); if (round === 'arc') return curveName(P) === 'semicircle' && P.filter((q) => q[0] < 1e-6 * Math.max(...P.map((z) => z[0]))).length === 2 ? 'Sphere' : 'Spun shape'; const on = P.filter((q) => q[0] < 1e-6 * Math.max(...P.map((z) => z[0]))).length, R = Math.max(...P.map((q) => q[0])), wide = P.filter((q) => q[0] > R * (1 - 1e-6)).length;
  if (on !== 2) return 'Spun shape';
  const level = P.some((q, i) => { const w = P[(i + 1) % P.length]; return Math.abs(q[1] - w[1]) < 1e-6 * R && (q[0] < 1e-6 * R || w[0] < 1e-6 * R); });
  if (P.length === 3) return level ? 'Cone' : 'Two cones';
  if (P.length !== 4) return 'Spun shape';
  const ends = P.filter((q, i) => Math.abs(q[1] - P[(i + 1) % 4][1]) < 1e-6 * R).length;
  return ends === 2 ? (wide === 2 ? 'Cylinder' : 'Cone with its tip cut off') : 'Spun shape';
}
export function nameOf(c) {
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  if (c.shape === 'joined') return 'Joined pieces';
  if (c.shape === 'net') { const s = c.from.pts || c.from.shape === 'part' ? nameOf(c.from) : { box: 'cuboid' }[c.from.shape] || c.from.shape; return `Net of a ${s[0].toLowerCase()}${s.slice(1)}`; }
  if (c.shape === 'part') { const { root } = rootOf(c.like), what = { box: 'cuboid', pull: 'prism' }[root.shape] || root.shape, k = Math.abs(volume(partForm(c).faces) / volume(bodyForm(root).faces)), is = (v) => Math.abs(k - v) < 0.002; return is(0.5) && what === 'sphere' ? 'Hemisphere' : `${is(0.5) ? 'Half' : is(0.25) ? 'Quarter' : is(0.125) ? 'Eighth' : 'Part'} of a ${what}`; }
  const flatName = c.round === 'arc' ? c.what || curveName(c.pts) || 'curved shape' : c.round ? (c.round === true ? 'circle' : 'ellipse') : polyName(c.pts);
  if (c.shape === 'spin') return c.dims.turn >= 360 ? spinName(c.pts, c.round, axisOf(c)) : `Spinning a ${flatName}`.replace(/a (?=[aeio])/, 'an ');
  if (c.shape === 'fold') return cap(`folded ${flatName}`);
  if (c.shape === 'pull') return c.round ? (c.round === true ? 'Cylinder' : 'Cylinder with an ellipse base') : /square$|rectangle$/.test(flatName) ? 'Cuboid' : `Prism with a ${flatName} base`.replace(/a (?=[aeio])/, 'an ');
  return cap(flatName);
}
/** The lines a shape can spin around, those that make a cone, cylinder or sphere first. */
export const spinLines = (c) => { const l = axes(c.pts, c.round), known = (x) => ['Cone', 'Cylinder', 'Sphere'].includes(spinName(c.pts, c.round, x)); return [...l.filter(known), ...l.filter((x) => !known(x))]; };
export function axisOf(c) {
  const l = spinLines(c), x = l[(c.axis || 0) % l.length] || { o: [0, 0], e: [0, 1], half: true };
  if (c.round && c.round !== 'arc') return x;
  const P = profile(c.pts, x), z = P.map((q) => q[1]), wide = P.reduce((s, q) => s + q[0] * (q[1] - (Math.max(...z) + Math.min(...z)) / 2), 0);
  return wide > 1e-9 ? { ...x, e: x.e.map((v) => -v) } : x; // stand it on its wide end
}
/** The same solid as one of the standard ones, when it is one, so it can be sliced. */
export function standard(c) {
  if (c.shape === 'part') return { shape: 'part', like: c.like, by: c.by, side: c.side };
  if (c.shape === 'joined' || c.shape === 'net') return null;
  if (!c.pts) return c.shape === 'slice' ? null : { shape: c.shape, dims: c.dims };
  const r = Math.max(...c.pts.map((q) => Math.hypot(...q)));
  if (c.shape === 'pull') return c.round === true ? { shape: 'cylinder', dims: { r, h: c.dims.h } } : !c.round && convex(c.pts) ? { shape: 'pull', dims: c.dims, pts: c.pts } : null;
  if (c.shape !== 'spin' || c.dims.turn < 360) return null;
  const x = axisOf(c), name = spinName(c.pts, c.round, x), { R, H } = spin(c.pts, c.round, x, 360, 3);
  return name === 'Sphere' ? { shape: 'sphere', dims: { r: c.round === 'arc' ? R : r } } : name === 'Cone' || name === 'Cylinder' ? { shape: name.toLowerCase(), dims: { r: R, h: H } } : null;
}
export function form(c) {
  if (c.shape === 'part') return partForm(c);
  if (c.shape === 'joined') return joinedForm(c);
  if (c.shape === 'net') return netForm(c);
  if (c.shape === 'pull') return pull(c.pts, c.dims.h, c.round);
  if (c.shape === 'fold') return fold(c.pts, c.way || 0, c.dims.at, c.dims.angle);
  if (c.shape === 'spin') return spin(c.pts, c.round, axisOf(c), c.dims.turn);
  return flat(c.pts);
}
/** Typed flat shapes: corners from sizes, or null when the sizes can't make one. */
export const FLATS = {
  triangle: [['a', 'b', 'c'], 'three side lengths', (a, b, c) => { const x = (a * a + c * c - b * b) / (2 * a), y2 = c * c - x * x; return y2 > 1e-9 * c * c ? [[0, 0], [a, 0], [x, Math.sqrt(y2)]] : null; }],
  rectangle: [['w', 'h'], 'width and height', (w, h) => [[0, 0], [w, 0], [w, h], [0, h]]],
  polygon: [['n', 's'], 'number of sides and side length', (n, s) => { if (!Number.isInteger(n) || n < 3 || n > 8) return null; const r = s / (2 * Math.sin(Math.PI / n)); return Array.from({ length: n }, (_, i) => { const a = TAU * (i / n) - Math.PI / 2 - Math.PI / n; return [r * Math.cos(a), r * Math.sin(a)]; }); }],
  circle: [['r'], 'radius', (r) => circle(r)],
};
