// Flat shapes: cleaning up a sketch, naming a polygon, and the plane geometry the 3D tools need.
// A shape is a list of corners [x, y], counterclockwise, with y pointing up.
const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const cross = (a, b) => a[0] * b[1] - a[1] * b[0], dot = (a, b) => a[0] * b[0] + a[1] * b[1];
export const signed = (p) => p.reduce((s, a, i) => s + cross(a, p[(i + 1) % p.length]), 0) / 2;
export const convex = (p) => p.every((a, i) => cross(sub(p[(i + 1) % p.length], a), sub(p[(i + 2) % p.length], p[(i + 1) % p.length])) > -1e-9);
const box = (p) => { const x = p.map((q) => q[0]), y = p.map((q) => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
export const circle = (r, n = 72) => Array.from({ length: n }, (_, i) => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)]);
/** Angles at the corners, in degrees. */
export const angles = (p) => p.map((b, i) => { const a = sub(p[(i + p.length - 1) % p.length], b), c = sub(p[(i + 1) % p.length], b); const t = (Math.atan2(cross(c, a), dot(c, a)) * 180) / Math.PI; return t < 0 ? t + 360 : t; });
export const sides = (p) => p.map((a, i) => D(a, p[(i + 1) % p.length]));

const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b));
/** The usual name of a polygon. */
export function polyName(p) {
  const n = p.length, a = angles(p), s = sides(p), equal = (l) => l.every((v) => near(v, l[0])), right = (v) => near(v, 90);
  if (n === 3) return equal(s) ? 'equilateral triangle' : a.some(right) ? 'right triangle' : [0, 1, 2].some((i) => near(s[i], s[(i + 1) % 3])) ? 'isosceles triangle' : 'triangle';
  if (n === 4) {
    if (a.every(right)) return equal(s) ? 'square' : 'rectangle';
    if (equal(s)) return 'rhombus';
    const par = (i) => { const u = sub(p[(i + 1) % 4], p[i]), v = sub(p[(i + 3) % 4], p[(i + 2) % 4]); return Math.abs(cross(u, v)) < 1e-6 * Math.hypot(...u) * Math.hypot(...v); };
    return par(0) && par(1) ? 'parallelogram' : par(0) || par(1) ? 'trapezoid' : 'quadrilateral';
  }
  const name = { 5: 'pentagon', 6: 'hexagon', 7: 'heptagon', 8: 'octagon' }[n] || 'polygon';
  return equal(s) && equal(a) ? `regular ${name}` : name;
}

// ---- from a sketch
/** Keep only the points where a line really turns. */
export function thin(p, e) {
  if (p.length < 3) return p;
  const a = p[0], b = p[p.length - 1], l = D(a, b); let far = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = l < 1e-9 ? D(p[i], a) : Math.abs(cross(sub(b, a), sub(p[i], a))) / l; if (d > far) { far = d; at = i; } }
  return far > e ? [...thin(p.slice(0, at + 1), e).slice(0, -1), ...thin(p.slice(at), e)] : [a, b];
}
/**
 * strokes: lists of [x, y] with y pointing down, as drawn. Returns { pts, round, line } in the same units but with y up,
 * or null when there is no closed shape. line is a straight stroke left over: a fold line.
 * used: which strokes make the outline. gap: the widest opening between them, next to the size of the shape.
 * loop: the outline as it was drawn.
 */
export function fromInk(strokes) {
  const all = strokes.map((s) => s.map(([x, y]) => [x, -y])).filter((s) => s.length > 1), len = (s) => s.reduce((t, q, i) => (i ? t + D(q, s[i - 1]) : 0), 0);
  if (!all.length) return null;
  const order = [...all].sort((a, b) => len(b) - len(a)), told = (used, gap, chain) => { const [a, b, c, d] = box(chain); return { used: strokes.map((s, i) => i).filter((i) => strokes[i].length > 1).filter((_, i) => used.has(all[i])), gap: gap / Math.hypot(c - a, d - b), loop: chain }; };
  for (const first of order) {
    let chain = first, wide = 0; const used = new Set([first]);
    for (;;) {
      const [a, b, c, d] = box(chain), tol = 0.17 * Math.hypot(c - a, d - b), end = chain[chain.length - 1];
      if (len(chain) > 1.76 * Math.hypot(c - a, d - b) && D(end, chain[0]) < tol) {
        const open = D(end, chain[0]), missing = open > 0.05 * Math.hypot(c - a, d - b) && all.some((s) => !used.has(s) && [s, [...s].reverse()].some((t) => D(end, t[0]) + D(t[t.length - 1], chain[0]) < 0.7 * open)); // a short side still has to be added
        const got = !missing && clean(chain); if (got) return { ...got, line: straight(all.filter((s) => !used.has(s)), got), ...told(used, Math.max(wide, open), chain) };
      }
      let best = null, gap = Math.max(tol, 14);
      for (const s of all) if (!used.has(s)) for (const t of [s, [...s].reverse()]) { const g = D(end, t[0]); if (g < gap) { gap = g; best = [s, t]; } }
      if (!best) break;
      used.add(best[0]); wide = Math.max(wide, gap); chain = [...chain, ...best[1]];
    }
  }
  // a round shape may be left a little open
  for (const s of order) { const [a, b, c, d] = box(s), diag = Math.hypot(c - a, d - b); if (len(s) > 1.5 * diag && D(s[0], s[s.length - 1]) < 0.42 * diag) { const got = clean(s, true); if (got) return { ...got, line: straight(all.filter((q) => q !== s), got), ...told(new Set([s]), 0, s) }; } }
  return null;
}
function straight(rest, shape) {
  for (const s of rest) { const a = s[0], b = s[s.length - 1], l = D(a, b); if (l > 0.25 * Math.sqrt(Math.abs(signed(shape.pts))) && s.every((q) => Math.abs(cross(sub(b, a), sub(q, a))) / l < 0.12 * l)) return [a, b]; }
  return null;
}
/**
 * A circle or an oval, when the line keeps bending instead of turning at corners. p: the corners a polygon would have.
 * Between two corners a straight side stays on its chord, while a circle bulges out from it by about a tenth.
 */
function rounded(loop, p) {
  if (p.length < 5) return null;
  if (signed(loop) < 0) { loop = [...loop].reverse(); p = [...p].reverse(); }
  const at = p.map((q) => loop.reduce((b, z, i) => (D(z, q) < D(loop[b], q) ? i : b), 0)); let bulge = 0, total = 0;
  at.forEach((i, k) => {
    const j = at[(k + 1) % at.length], run = j > i ? loop.slice(i, j + 1) : [...loop.slice(i), ...loop.slice(0, j + 1)], l = D(loop[i], loop[j]);
    if (l < 1e-6 || run.length > loop.length * 0.6) return;
    bulge += (signed(run) / (l * l)) * 1.5 * l; total += l; // the area between the line and its chord, as a height
  });
  if (!total || bulge / total < 0.052) return null;
  // the oval with the same area, center and spread
  let A = 0, x = 0, y = 0, xx = 0, yy = 0, xy = 0;
  loop.forEach((a, i) => { const b = loop[(i + 1) % loop.length], c = cross(a, b); A += c / 2; x += ((a[0] + b[0]) * c) / 6; y += ((a[1] + b[1]) * c) / 6; xx += ((a[0] ** 2 + a[0] * b[0] + b[0] ** 2) * c) / 12; yy += ((a[1] ** 2 + a[1] * b[1] + b[1] ** 2) * c) / 12; xy += ((a[0] * b[1] + 2 * a[0] * a[1] + 2 * b[0] * b[1] + b[0] * a[1]) * c) / 24; });
  const m = [x / A, y / A], sx = xx / A - m[0] ** 2, sy = yy / A - m[1] ** 2, sxy = xy / A - m[0] * m[1], mean = (sx + sy) / 2, d = Math.hypot((sx - sy) / 2, sxy), a = 2 * Math.sqrt(mean + d), b = 2 * Math.sqrt(Math.max(1e-9, mean - d));
  let turn = Math.atan2(2 * sxy, sx - sy) / 2;
  const e = [Math.cos(turn), Math.sin(turn)], off = loop.reduce((t, q) => { const u = sub(q, m); return t + (Math.hypot(dot(u, e) / a, cross(e, u) / b) - 1) ** 2; }, 0) / loop.length;
  if (Math.sqrt(off) > 0.13 || a / b > 6) return null;
  if (a / b < 1.35) return { pts: circle(Math.sqrt(a * b)).map((q) => [q[0] + m[0], q[1] + m[1]]), round: true };
  const level = Math.round(turn / (Math.PI / 2)) * (Math.PI / 2); if (Math.abs(turn - level) < 0.2) turn = level;
  const c = Math.cos(turn), t = Math.sin(turn);
  return { pts: circle(1).map(([u, v]) => [m[0] + u * a * c - v * b * t, m[1] + u * a * t + v * b * c]), round: 'oval' };
}
function clean(loop, roundOnly = false) {
  const [x0, y0, x1, y1] = box(loop), w = x1 - x0, h = y1 - y0, diag = Math.hypot(w, h);
  if (diag < 20 || Math.min(w, h) < 0.08 * diag) return null;
  // corners: split the loop at its two farthest points, then keep the turns
  let i0 = 0, far = 0; loop.forEach((q, i) => { const d = D(q, loop[0]); if (d > far) { far = d; i0 = i; } });
  let p = [...thin(loop.slice(0, i0 + 1), 0.05 * diag).slice(0, -1), ...thin([...loop.slice(i0), loop[0]], 0.05 * diag).slice(0, -1)];
  const oval = rounded(loop, p); if (oval) return oval;
  if (roundOnly) return null;
  for (let again = true; again && p.length > 3;) {
    again = false;
    for (let i = 0; i < p.length && p.length > 3; i++) {
      const a = p[(i + p.length - 1) % p.length], b = p[i], d = p[(i + 1) % p.length], bend = Math.abs(Math.atan2(cross(sub(b, a), sub(d, b)), dot(sub(b, a), sub(d, b))));
      if (D(b, d) < 0.09 * diag) { const last = i === p.length - 1; p.splice(i, 2, [(b[0] + d[0]) / 2, (b[1] + d[1]) / 2]); if (last) p.shift(); again = true; break; } // the last corner's neighbor is the first one
      if (bend < 0.3) { p.splice(i, 1); again = true; break; }
    }
  }
  if (p.length < 3 || p.length > 8) return null;
  if (signed(p) < 0) p = p.reverse();
  return signed(p) < 0.03 * diag * diag ? null : { pts: tidy(p), round: false };
}
/** Straighten what was clearly meant: level sides, right angles, equal sides. */
export function tidy(p) {
  const n = p.length, a = angles(p), s = sides(p), mid = p.reduce((m, q) => [m[0] + q[0] / n, m[1] + q[1] / n], [0, 0]);
  // turn the whole shape so its most nearly level or upright side is exact
  let turn = 0, off = 0.14;
  p.forEach((q, i) => { const e = sub(p[(i + 1) % n], q), t = Math.atan2(e[1], e[0]), k = t - Math.round(t / (Math.PI / 2)) * (Math.PI / 2); if (Math.abs(k) < off) { off = Math.abs(k); turn = k; } });
  const spin = (q, t) => { const [x, y] = sub(q, mid), c = Math.cos(t), u = Math.sin(t); return [mid[0] + x * c - y * u, mid[1] + x * u + y * c]; };
  p = p.map((q) => spin(q, -turn));
  if (n === 4 && a.every((v) => Math.abs(v - 90) < 14)) {
    let [w, h] = [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2]; if (Math.abs(w - h) < 0.1 * Math.max(w, h)) w = h = (w + h) / 2;
    const u = sub(p[1], p[0]), l = Math.hypot(...u), e = u.map((v) => v / l), f = [-e[1], e[0]];
    const level = Math.abs(e[0]) > Math.abs(e[1]) ? [Math.sign(e[0]), 0] : [0, Math.sign(e[1])], up = off < 0.14 ? [level, [-level[1], level[0]]] : [e, f];
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [0, 1].map((k) => mid[k] + (i * w * up[0][k] + j * h * up[1][k]) / 2));
  }
  if (n === 3) {
    const i = a.findIndex((v) => Math.abs(v - 90) < 7);
    const flat = (q) => { if (off >= 0.14) return q; const [a0, b0, c0, d0] = box(q); return level(q).map(([x, y]) => [x + (a0 + c0) / 2, y + (b0 + d0) / 2]); }; // moving one corner can tilt a level side
    if (i >= 0) { const b = p[i], u = sub(p[(i + 1) % 3], b), v = sub(p[(i + 2) % 3], b), l = Math.hypot(...u), t = Math.hypot(...v); p = [...p]; p[(i + 2) % 3] = [b[0] - (u[1] / l) * t, b[1] + (u[0] / l) * t]; return flat(p); }
    if (Math.max(...s) < 1.12 * Math.min(...s)) { const base = p[0], u = sub(p[1], base), c = 0.5, k = Math.sqrt(3) / 2; return [base, p[1], [base[0] + u[0] * c - u[1] * k, base[1] + u[1] * c + u[0] * k]]; }
    const gap = (k) => Math.abs(s[k] - s[(k + 1) % 3]) / Math.max(s[k], s[(k + 1) % 3]), j = [0, 1, 2].filter((k) => gap(k) < 0.1).sort((x, y) => gap(x) - gap(y)); // equal sides meet at corner j + 1
    if (j.length) { const t = (j[0] + 1) % 3, b = p[(t + 1) % 3], c = p[(t + 2) % 3], m = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], u = sub(c, b), l = Math.hypot(...u), ht = Math.abs(cross(u, sub(p[t], b))) / l; p = [...p]; p[t] = [m[0] - (u[1] / l) * ht, m[1] + (u[0] / l) * ht]; return flat(p); }
  }
  return p;
}
/** Move a shape so its box is centered on 0, 0 and scale it. Returns { pts, move(q) } with the same change for other points. */
export function centered(pts, k = 1) { const [a, b, c, d] = box(pts), m = [(a + c) / 2, (b + d) / 2], move = (q) => [(q[0] - m[0]) * k, (q[1] - m[1]) * k]; return { pts: pts.map(move), move, span: Math.max(c - a, d - b) }; }

/** The smallest shape without dents that holds all these points. */
export function convexHull(P) { const s = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const out = []; for (const q of l) { while (out.length > 1 && cross(sub(out[out.length - 1], out[out.length - 2]), sub(q, out[out.length - 1])) <= 0) out.pop(); out.push(q); } return out.slice(0, -1); }; return [...half(s), ...half(s.reverse())]; }

// ---- cutting and filling
/** The two parts of a shape on each side of a line through o with direction e. left is where cross(e, q - o) is positive. */
export function part(p, o, e) {
  const left = [], right = [], on = [];
  p.forEach((q, i) => {
    const r = p[(i + 1) % p.length], a = cross(e, sub(q, o)), b = cross(e, sub(r, o)), z = 1e-9;
    if (a >= -z) left.push(q); if (a <= z) right.push(q); if (Math.abs(a) <= z) on.push(q);
    if ((a > z && b < -z) || (a < -z && b > z)) { const t = a / (a - b), m = [q[0] + t * (r[0] - q[0]), q[1] + t * (r[1] - q[1])]; left.push(m); right.push(m); on.push(m); }
  });
  on.sort((a, b) => dot(e, a) - dot(e, b));
  return { left, right, ends: on.length > 1 ? [on[0], on[on.length - 1]] : null };
}
/** Triangles that fill a polygon, dents included. */
export function fill(p) {
  const id = p.map((_, i) => i), out = [], inside = (q, a, b, c) => cross(sub(b, a), sub(q, a)) > 1e-12 && cross(sub(c, b), sub(q, b)) > 1e-12 && cross(sub(a, c), sub(q, c)) > 1e-12;
  for (let guard = 0; id.length > 3 && guard < 4000; guard++) {
    const n = id.length, k = id.findIndex((_, i) => { const [a, b, c] = [id[(i + n - 1) % n], id[i], id[(i + 1) % n]]; return cross(sub(p[b], p[a]), sub(p[c], p[b])) > 1e-12 && !id.some((j) => j !== a && j !== b && j !== c && inside(p[j], p[a], p[b], p[c])); });
    if (k < 0) { const flat = id.findIndex((_, i) => Math.abs(cross(sub(p[id[i]], p[id[(i + n - 1) % n]]), sub(p[id[(i + 1) % n]], p[id[i]]))) <= 1e-12); if (flat < 0) break; id.splice(flat, 1); continue; }
    out.push([id[(k + n - 1) % n], id[k], id[(k + 1) % n]]); id.splice(k, 1);
  }
  if (id.length === 3) out.push([...id]);
  return out;
}

// ---- lines to spin around
/** Every line this shape can spin around without passing through itself: { o, e }, plus a line of symmetry (half: true). */
export function axes(pts, round) {
  if (round === 'oval') { const far = pts.reduce((m, q) => (Math.hypot(...q) > Math.hypot(...m) ? q : m)), l = Math.hypot(...far), e = far.map((v) => v / l), up = (v) => (v[1] < -1e-9 || (Math.abs(v[1]) < 1e-9 && v[0] < 0) ? v.map((z) => -z) : v); return [e, [-e[1], e[0]]].map((v) => ({ o: [0, 0], e: up(v), half: true })).sort((a, b) => b.e[1] - a.e[1]); }
  if (round === true) return [{ o: [0, 0], e: [0, 1], half: true }];
  const n = pts.length, out = [], arc = round === 'arc', usual = arc ? [...sides(pts)].sort((a, b) => a - b)[n >> 1] : 0; // only the straight sides of a shape with a round edge
  pts.forEach((a, i) => { const b = pts[(i + 1) % n], l = D(a, b), e = sub(b, a).map((v) => v / l); if (l > 2.5 * usual && pts.every((q) => cross(e, sub(q, a)) > -1e-6 * l)) out.push({ o: a, e, len: l }); });
  const upright = (x) => Math.abs(x.e[1]);
  out.sort((a, b) => Math.round(upright(b) * 20) - Math.round(upright(a) * 20) || b.len - a.len);
  // lines of symmetry through a corner or the middle of a side
  const m = pts.reduce((s, q) => [s[0] + q[0] / n, s[1] + q[1] / n], [0, 0]), seen = [];
  for (const q of [...(arc ? pts.filter((_, i) => D(pts[i], pts[(i + 1) % n]) > 2.5 * usual || D(pts[i], pts[(i + n - 1) % n]) > 2.5 * usual) : pts), ...pts.flatMap((a, i) => (arc && D(a, pts[(i + 1) % n]) <= 2.5 * usual ? [] : [[(a[0] + pts[(i + 1) % n][0]) / 2, (a[1] + pts[(i + 1) % n][1]) / 2]]))]) {
    const l = D(q, m); if (l < 1e-9) continue;
    const e = sub(q, m).map((v) => v / l), flip = (z) => { const d = sub(z, m), t = 2 * dot(d, e); return [m[0] + t * e[0] - d[0], m[1] + t * e[1] - d[1]]; };
    if (seen.some((s) => Math.abs(cross(s, e)) < 1e-6) || !pts.every((z) => pts.some((y) => D(flip(z), y) < 1e-6 * (1 + l)))) continue;
    seen.push(e); out.push({ o: m, e: e[1] < 0 || (e[1] === 0 && e[0] < 0) ? e.map((v) => -v) : e, half: true });
  }
  return out;
}
/** The shape as distances from an axis: [r, z] corners, counterclockwise, with r at least 0. */
export function profile(pts, { o, e, half }) {
  const p = half ? part(pts, o, e).right : pts, q = p.map((a) => { const d = sub(a, o); return [Math.max(0, Math.abs(cross(e, d))), dot(e, d)]; }).filter((a, i, all) => D(a, all[(i + 1) % all.length]) > 1e-9);
  return signed(q) < 0 ? q.reverse() : q;
}

// ---- changing a shape by its sizes
export const isRegular = (p) => /^(regular|square|equilateral)/.test(polyName(p));
export const isPara = (p) => { const s = sides(p); return p.length === 4 && near(s[0], s[2]) && near(s[1], s[3]); };
/** A parallelogram with the same sides and another angle at its first corner, in degrees. */
export function lean(p, deg) { const s = sides(p), u = sub(p[1], p[0]).map((v) => v / s[0]), t = (deg * Math.PI) / 180, c = Math.cos(t), d = Math.sin(t), v = [(u[0] * c - u[1] * d) * s[3], (u[0] * d + u[1] * c) * s[3]]; return centered([p[0], p[1], [p[1][0] + v[0], p[1][1] + v[1]], [p[0][0] + v[0], p[0][1] + v[1]]]).pts; }
/** A triangle with these three sides, side i from corner i. null when they can't meet. */
function threeSides(p, [a, b, c]) { if (!(a + b > c * 1.0001 && b + c > a * 1.0001 && a + c > b * 1.0001)) return null; const l = D(p[0], p[1]), u = sub(p[1], p[0]).map((v) => v / l), x = (a * a + c * c - b * b) / (2 * a), y = Math.sqrt(Math.max(0, c * c - x * x)); return centered([[0, 0], [u[0] * a, u[1] * a], [u[0] * x - u[1] * y, u[1] * x + u[0] * y]]).pts; }
/** The drawn shape with the sizes written on it. side: { i: length }, angle: { i: degrees }. What isn't written keeps its drawn proportions. null when the numbers can't fit together. */
export function withSizes(p, side = {}, angle = {}) {
  const S = sides(p), n = p.length, ks = Object.keys(side).map(Number), as = Object.keys(angle).map(Number), rad = (d) => (d * Math.PI) / 180;
  if (!ks.length && !as.length) return p; const scale = ks.length ? ks.reduce((s, i) => s + side[i] / S[i], 0) / ks.length : 1, len = S.map((v, i) => side[i] ?? v * scale);
  if (n === 3) {
    if (as.some((i) => !(angle[i] > 0 && angle[i] < 180))) return null;
    if (as.length > 1) { const A = [0, 1, 2].map((i) => angle[i]), miss = A.findIndex((v) => v === undefined); if (miss >= 0) A[miss] = 180 - A.reduce((s, v) => s + (v || 0), 0); if (A.some((v) => !(v > 0)) || Math.abs(A[0] + A[1] + A[2] - 180) > 0.6) return null; const r = [0, 1, 2].map((i) => Math.sin(rad(A[(i + 2) % 3]))), k = ks.length ? side[ks[0]] / r[ks[0]] : (S[0] + S[1] + S[2]) / (r[0] + r[1] + r[2]); if (ks.some((i) => Math.abs(r[i] * k - side[i]) > 0.06 * side[i])) return null; return threeSides(p, r.map((v) => v * k)); }
    if (as.length && ks.length < 3) {
      const i = as[0], t = rad(angle[i]), u = i, v = (i + 2) % 3, o = (i + 1) % 3, has = (k) => side[k] !== undefined; let U = len[u], W = len[v];
      if (has(o) && has(u) !== has(v)) { const known = has(u) ? U : W, d = side[o] ** 2 - (known * Math.sin(t)) ** 2; if (d < 0) return null; const r = [1, -1].map((s) => known * Math.cos(t) + s * Math.sqrt(d)).filter((x) => x > 1e-6), drawn = has(u) ? W : U; if (!r.length) return null; const x = r.sort((a, b) => Math.abs(a - drawn) - Math.abs(b - drawn))[0]; if (has(u)) W = x; else U = x; }
      const L = []; L[u] = U; L[v] = W; L[o] = Math.sqrt(U * U + W * W - 2 * U * W * Math.cos(t)); if (has(o) && !has(u) && !has(v)) { const k = side[o] / L[o]; return threeSides(p, L.map((x) => x * k)); } return threeSides(p, L);
    }
    if (ks.length === 2) { const o = [0, 1, 2].find((i) => side[i] === undefined), c = rad(angles(p)[(o + 2) % 3]), [a, b] = ks.map((i) => side[i]); len[o] = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(c)); }
    return threeSides(p, len);
  }
  if (isPara(p)) { let q = p; const both = [0, 1].map((j) => { const l = ks.filter((i) => i % 2 === j).map((i) => side[i]); return l.length ? l : null; }); if (both.some((l) => l && Math.max(...l) - Math.min(...l) > 0.01) || as.some((i) => as.some((j) => Math.abs((i % 2 ? 180 - angle[i] : angle[i]) - (j % 2 ? 180 - angle[j] : angle[j])) > 0.6))) return bent(centered(p.map((z) => z.map((v) => v * scale))).pts, side, angle); q = centered(p.map((z) => z.map((v) => v * scale))).pts; both.forEach((l, j) => { if (l) q = setSide(q, j, l[0]); }); if (as.length) { const a = as[0] % 2 ? 180 - angle[as[0]] : angle[as[0]]; if (!(a > 5 && a < 175)) return null; q = lean(q, a); } return q; }
  if (as.length || ks.some((i) => Math.abs(S[i] * scale - side[i]) > 1e-3 * side[i])) return bent(centered(p.map((z) => z.map((v) => v * scale))).pts, side, angle);
  return centered(p.map((z) => z.map((v) => v * scale))).pts;
}
/** Any other polygon: moves the corners as little as possible until the written sides and angles are true. Right angles stay right when they can. null when that never happens. */
function bent(p, side, angle) {
  const n = p.length, A0 = angles(p), size = Math.max(...sides(p)), square = A0.flatMap((v, i) => (angle[i] === undefined && Math.abs(v - 90) < 3 ? [i] : []));
  if (Object.values(angle).some((v) => !(v > 0 && v < 180))) return null;
  for (const keep of square.length ? [square, []] : [[]]) {
    let x = p.flat(); const off = (z) => { const q = Array.from({ length: n }, (_, i) => [z[2 * i], z[2 * i + 1]]), S = sides(q), A = angles(q); return [...Object.keys(side).map((i) => (S[i] - side[i]) / size), ...Object.keys(angle).map((i) => ((A[i] - angle[i]) * Math.PI) / 180), ...keep.map((i) => ((A[i] - 90) * Math.PI) / 180)]; };
    for (let step = 0; step < 80; step++) {
      const r = off(x), m = r.length; if (!r.every(Number.isFinite)) break;
      if (Math.max(...r.map(Math.abs)) < 1e-9) break;
      const h = 1e-6 * size, J = x.map((_, k) => { const y = [...x]; y[k] += h; return off(y).map((v, i) => (v - r[i]) / h); }), M = r.map((v, i) => [...r.map((_, j) => J.reduce((t, c) => t + c[i] * c[j], 0) + (i === j ? 1e-10 : 0)), v]); // the smallest move that fixes every size at once
      for (let i = 0; i < m; i++) { let b = i; for (let j = i + 1; j < m; j++) if (Math.abs(M[j][i]) > Math.abs(M[b][i])) b = j; [M[i], M[b]] = [M[b], M[i]]; for (let j = 0; j < m; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let k = i; k <= m; k++) M[j][k] -= f * M[i][k]; } }
      const w = M.map((l, i) => l[m] / l[i]), d = J.map((c) => c.reduce((t, v, i) => t + v * w[i], 0)), most = Math.max(...d.map(Math.abs)), k = Math.min(1, (0.25 * size) / (most || 1)); x = x.map((v, i) => v - k * d[i]);
    }
    const q = Array.from({ length: n }, (_, i) => [x[2 * i], x[2 * i + 1]]), good = x.every(Number.isFinite) && Math.max(...off(x).map(Math.abs)) < 1e-4 && signed(q) > 0.02 * size * size && !q.some((a, i) => q.some((c, j) => { if (Math.abs(i - j) < 2 || Math.abs(i - j) === n - 1) return false; const b = q[(i + 1) % n], e = q[(j + 1) % n]; return cross(sub(b, a), sub(c, a)) * cross(sub(b, a), sub(e, a)) < 0 && cross(sub(e, c), sub(a, c)) * cross(sub(e, c), sub(b, c)) < 0; }));
    if (good) return centered(q).pts;
  }
  return null;
}
/** Turns a shape a little, so that its most nearly level or upright side is exact. */
export function level(p) { let turn = 0, off = 0.14; p.forEach((q, i) => { const e = sub(p[(i + 1) % p.length], q), t = Math.atan2(e[1], e[0]), k = t - Math.round(t / (Math.PI / 2)) * (Math.PI / 2); if (Math.abs(k) < off) { off = Math.abs(k); turn = -k; } }); const c = Math.cos(turn), s = Math.sin(turn); return centered(p.map(([x, y]) => [x * c - y * s, x * s + y * c])).pts; }
/** Turns p so that the side of the drawing that was most nearly level, or else upright, points the way it did there. */
export function likeDrawn(p, was) { const way = (q, i) => { const e = sub(q[(i + 1) % q.length], q[i]); return Math.atan2(e[1], e[0]); }, off = (t, half) => Math.abs(t - Math.round(t / half) * half), i = was.reduce((b, _, k) => (off(way(was, k), Math.PI) + 0.1 < off(way(was, b), Math.PI) ? k : b), 0), t = way(was, i) - way(p, i), c = Math.cos(t), s = Math.sin(t); return centered(p.map(([x, y]) => [x * c - y * s, x * s + y * c])).pts; }
/** An oval's half-widths, the longer one first at the start: [along e, across it], and e. */
export function radii(p, e = null) { if (!e) { const f = p.reduce((m, q) => (Math.hypot(...q) > Math.hypot(...m) ? q : m)), l = Math.hypot(...f); e = f.map((v) => v / l); } return { e, r: [Math.max(...p.map((q) => Math.abs(dot(q, e)))), Math.max(...p.map((q) => Math.abs(cross(e, q))))] }; }
export function setRadius(p, e, i, v) { const { r } = radii(p, e), k = [1, 1]; k[i] = v / r[i]; return p.map((q) => { const a = dot(q, e) * k[0], b = cross(e, q) * k[1]; return [a * e[0] - b * e[1], a * e[1] + b * e[0]]; }); }

// ---- names and lengths of the sides
const LETTERS = 'ABCDEFGH';
/** Corner letters from the top, going around like the usual picture of triangle ABC. In a triangle, side a is across from corner A. */
export function letters(p) {
  const n = p.length, top = p.reduce((b, q, i) => (q[1] > p[b][1] + 1e-6 || (Math.abs(q[1] - p[b][1]) <= 1e-6 && q[0] < p[b][0]) ? i : b), 0), corners = p.map((_, i) => LETTERS[(i - top + n) % n]);
  return { corners, sides: p.map((_, i) => (n === 3 ? corners[(i + 2) % 3] : corners[i]).toLowerCase()) };
}
/** The names a shape shows: the letters written on it, and automatic ones that don't repeat them everywhere else. tags: { c0: 'P', s1: 'x' }. */
export function named(p, tags = {}) {
  const auto = letters(p), n = p.length, mine = new Set(p.flatMap((_, i) => (tags[`c${i}`] ? [tags[`c${i}`]] : []))), free = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter((l) => !mine.has(l));
  if (mine.size) { const at = [...auto.corners.keys()].sort((i, j) => auto.corners[i].localeCompare(auto.corners[j])); for (const i of at) auto.corners[i] = tags[`c${i}`] || free.shift(); auto.sides = p.map((_, i) => (n === 3 ? auto.corners[(i + 2) % 3] : auto.corners[i]).toLowerCase()); }
  const own = new Set(p.flatMap((_, i) => (tags[`s${i}`] ? [tags[`s${i}`]] : []))), rest = [...'abcdefghijklmnopqrstuvwxyz'].filter((l) => !own.has(l) && !auto.sides.includes(l));
  return { corners: auto.corners, sides: auto.sides.map((l, i) => tags[`s${i}`] || (own.has(l) ? rest.shift() : l)) };
}
/** The lengths side i can have while the others stay as they are. */
export function sideRange(p, i) { if (p.length !== 3) return [0.1, 1000]; const s = sides(p), [b, c] = [s[(i + 1) % 3], s[(i + 2) % 3]]; return [Math.max(0.1, +(Math.abs(b - c) + 0.05).toFixed(2)), +(b + c - 0.05).toFixed(2)]; }
/** Change one side. A triangle keeps its other two sides, a rectangle or parallelogram its other pair, and anything else is scaled. */
export function setSide(p, i, v) {
  const s = sides(p), n = p.length, para = n === 4 && near(s[0], s[2]) && near(s[1], s[3]); let q;
  if (n === 3) {
    const [lo, hi] = sideRange(p, i), a = Math.min(hi, Math.max(lo, v)), b = s[(i + 1) % 3], c = s[(i + 2) % 3], u = sub(p[(i + 1) % 3], p[i]).map((z) => z / s[i]), x = (a * a + c * c - b * b) / (2 * a), y = Math.sqrt(Math.max(0, c * c - x * x));
    q = []; q[i] = [0, 0]; q[(i + 1) % 3] = [u[0] * a, u[1] * a]; q[(i + 2) % 3] = [u[0] * x - u[1] * y, u[1] * x + u[0] * y];
  } else if (para) {
    const e = p.map((a, k) => sub(p[(k + 1) % 4], a)).map((z, k) => (k % 2 === i % 2 ? z.map((w) => (w * v) / s[i]) : z)); q = [[0, 0]]; for (let k = 0; k < 3; k++) q.push([q[k][0] + e[k][0], q[k][1] + e[k][1]]);
  } else q = p.map((a) => a.map((z) => (z * v) / s[i]));
  return centered(q).pts;
}
