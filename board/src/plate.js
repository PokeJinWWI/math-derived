// Cutting a flat shape with one straight line. A shape is { pts, round }: round is false for straight sides, true for a circle,
// 'oval' for an ellipse, and 'arc' when only some of its edge is round, such as half a circle.
import { part, signed, sides, centered } from './shape.js';
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], cross = (a, b) => a[0] * b[1] - a[1] * b[0], dot = (a, b) => a[0] * b[0] + a[1] * b[1], D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
/** Which points of an outline are real corners, not points along a curve. */
export const bends = (p) => p.flatMap((q, i) => { const a = sub(q, p[(i + p.length - 1) % p.length]), b = sub(p[(i + 1) % p.length], q); return Math.abs(Math.atan2(cross(a, b), dot(a, b))) > 0.5 ? [i] : []; });
/** The straight sides: { a, b }. */
export function edges({ pts, round }) {
  const n = pts.length; if (round === true || round === 'oval') return []; if (!round) return pts.map((a, i) => ({ a, b: pts[(i + 1) % n] }));
  const S = sides(pts), usual = [...S].sort((a, b) => a - b)[n >> 1]; return pts.flatMap((a, i) => (S[i] > 2.5 * usual ? [{ a, b: pts[(i + 1) % n] }] : []));
}
/** The circle that the round part of an outline belongs to: { c, r }, or null when it isn't part of one circle. */
export function circleOf(pts) {
  const n = pts.length, S = sides(pts), usual = [...S].sort((a, b) => a - b)[n >> 1], on = pts.filter((_, i) => S[i] <= 2.5 * usual || S[(i + n - 1) % n] <= 2.5 * usual); if (on.length < 5) return null;
  const [a, b, c] = [on[0], on[Math.floor(on.length / 3)], on[Math.floor((2 * on.length) / 3)]], u = sub(b, a), v = sub(c, a), k = 2 * cross(u, v); if (Math.abs(k) < 1e-9 * dot(u, u)) return null;
  const o = [a[0] + (v[1] * dot(u, u) - u[1] * dot(v, v)) / k, a[1] + (u[0] * dot(v, v) - v[0] * dot(u, u)) / k], r = D(o, a); return on.every((q) => Math.abs(D(q, o) - r) < 0.006 * r) ? { c: o, r } : null;
}
/** The everyday name of a shape with a round edge, or null. */
export function curveName(pts) {
  const o = circleOf(pts); if (!o) return null; const l = edges({ pts, round: 'arc' }), size = Math.abs(signed(pts)) / (Math.PI * o.r ** 2), near = (a, b) => D(a, b) < 0.01 * o.r; if (!l.length) return size > 0.98 ? 'circle' : null;
  if (l.length === 1) return near(mid(l[0].a, l[0].b), o.c) ? 'semicircle' : 'part of a circle';
  if (l.length === 2 && pts.some((q) => near(q, o.c))) return Math.abs(size - 0.25) < 0.004 ? 'quarter circle' : 'sector of a circle'; return 'part of a circle';
}
/** The middle of a shape: the center of its circle, or its balance point. */
export function heart({ pts, round }) { if (round) { const o = round === 'oval' ? null : circleOf(pts); if (o) return o.c; if (round === 'oval') return [0, 0]; } const A = signed(pts); let x = 0, y = 0; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], c = cross(a, b); x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; }); return [x / (6 * A), y / (6 * A)]; }
/**
 * A line drawn from a to b, moved onto what it nearly touches: corners, middles of sides and the center. near: how close counts.
 * lean: how far the shape is turned, so that level and upright lines catch too. Returns its two ends on the edge, or null when it misses the shape.
 */
export function snapLine(shape, a, b, near, lean = 0) {
  if (D(a, b) < 1e-9) return null; const { pts, round } = shape, E = edges(shape), ends = [...(round ? (round === 'arc' ? bends(pts).map((i) => pts[i]) : []) : pts), ...E.map((e) => mid(e.a, e.b))], c = heart(shape);
  const got = part(pts, a, unit(sub(b, a))).ends, grab = (p) => { let best = null, m = near; for (const s of ends) { const d = D(p, s); if (d < m) { m = d; best = s; } } return best; }; const [p, q] = got ? (dot(sub(got[1], got[0]), sub(b, a)) > 0 ? got : [got[1], got[0]]) : [a, b]; let A = grab(p) || grab(a), B = grab(q) || grab(b); if (A && A === B) B = null;
  let o = A || B || a, e = unit(sub(b, a)); const mids = Math.abs(cross(e, sub(c, o))) < near;
  if (A && B) e = unit(sub(B, A)); else {
    const held = A || B, center = mids && !(held && D(held, c) < 1e-6 * near); if (center && held) e = unit(sub(c, held)); else { // free to turn around one point: catch on level, upright, and lines square to a side
      if (center) o = c; const now = Math.atan2(e[1], e[0]), ways = [...[0, 1, 2, 3].map((i) => (i * Math.PI) / 4 - lean), ...E.flatMap(({ a: s, b: t }) => { const w = Math.atan2(t[1] - s[1], t[0] - s[0]); return [w, w + Math.PI / 2]; })]; let best = 0.1; for (const w of ways) { const off = now - w - Math.PI * Math.round((now - w) / Math.PI); if (Math.abs(off) < best) { best = Math.abs(off); e = [Math.cos(now - off), Math.sin(now - off)]; } }
    }
  }
  const line = part(pts, o, e).ends; return line && D(...line) > 1e-6 && cutFlat(shape, line) ? line : null;
}
const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const lone = (p, size) => p.filter((q, i) => D(q, p[(i + p.length - 1) % p.length]) > 1e-7 * size);
/** The two parts of a shape: { '+': { pts, round, mid }, '-': ... }, each centered. mid: where its middle was. null when the line doesn't divide it. */
export function cutFlat({ pts, round }, line) {
  if (!line || line.length !== 2 || D(...line) < 1e-9) return null; const e = unit(sub(line[1], line[0])), size = Math.max(...pts.map((q) => Math.hypot(...q))), { left, right } = part(pts, line[0], e), all = Math.abs(signed(pts)), o = round === true ? circleOf(pts) : null, out = {};
  for (const [k, p] of [['+', left], ['-', right]]) {
    let l = lone(p, size); if (l.length < 3 || Math.abs(signed(l)) < 0.002 * all) return null;
    if (o) l = l.map((q) => { const d = sub(q, o.c), r = Math.hypot(...d); return Math.abs(cross(e, sub(q, line[0]))) < 1e-7 * size && r > 0.99 * o.r ? [o.c[0] + (d[0] * o.r) / r, o.c[1] + (d[1] * o.r) / r] : q; }); // the ends of the cut lie on the circle itself
    const c = centered(l), m = c.move([0, 0]).map((v) => -v); out[k] = { pts: c.pts, round: round && l.length > 6 ? 'arc' : false, mid: m };
  }
  return out;
}
/** Lines that leave two equal halves, for the button that cuts in half. */
export function halfLines(shape, lean = 0) {
  const c = heart(shape), { pts } = shape, all = Math.abs(signed(pts)), out = [], E = edges(shape), ways = [Math.PI / 2 - lean, -lean, Math.PI / 4 - lean, -Math.PI / 4 - lean, ...E.map(({ a, b }) => Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2), ...(shape.round ? [] : pts.map((q) => Math.atan2(q[1] - c[1], q[0] - c[0])))], seen = [];
  for (const w of ways) { if (seen.some((s) => Math.abs(Math.sin(s - w)) < 1e-6)) continue; const line = part(pts, c, [Math.cos(w), Math.sin(w)]).ends, q = line && cutFlat(shape, line); if (q && Math.abs(Math.abs(signed(q['+'].pts)) / all - 0.5) < 0.003) { seen.push(w); out.push(line); } } return out;
}
