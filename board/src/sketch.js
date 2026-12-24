// Which solid a sketch shows, from the lines alone. Plain geometry, no reader. Anything unclear gives null, never a guess.
import { defaults } from './solids.js';
import { fromInk, thin, convex, convexHull } from './shape.js';
import { inside } from './lasso.js';
import { clamp } from './theme.js';
const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), sub = (a, b) => [a[0] - b[0], a[1] - b[1]], cross = (a, b) => a[0] * b[1] - a[1] * b[0], dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const len = (p) => p.reduce((t, q, i) => (i ? t + D(q, p[i - 1]) : 0), 0), box = (p) => { const x = p.map((q) => q[0]), y = p.map((q) => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
const diag = (p) => { const [a, b, c, d] = box(p); return Math.hypot(c - a, d - b); };
const between = (a, b) => { const t = Math.abs(Math.atan2(cross(a, b), dot(a, b))); return Math.min(t, Math.PI - t); }; // the angle between two lines, whichever way they point
/** Points at even steps along a stroke. */
function even(p, step) {
  const out = [p[0]]; let left = step;
  for (let i = 1; i < p.length; i++) { let a = p[i - 1]; const b = p[i]; for (let l = D(a, b); l >= left; l = D(a, b)) { a = [a[0] + ((b[0] - a[0]) * left) / l, a[1] + ((b[1] - a[1]) * left) / l]; out.push(a); left = step; } left -= D(a, b); }
  if (D(out[out.length - 1], p[p.length - 1]) > step * 0.3) out.push(p[p.length - 1]); return out;
}
/** Cuts a stroke where it turns sharply. A round line has no such place. */
function pieces(p) {
  const n = p.length, k = 4, turn = p.map((q, i) => { if (i < 2 || i > n - 3) return 0; const a = sub(q, p[Math.max(0, i - k)]), b = sub(p[Math.min(n - 1, i + k)], q); return Math.abs(Math.atan2(cross(a, b), dot(a, b))); }), at = [0];
  for (let i = 2; i < n - 2; i++) if (turn[i] > 0.75 && turn.slice(Math.max(0, i - k), i + k + 1).every((t) => t <= turn[i]) && i - at[at.length - 1] > 3) at.push(i);
  at.push(n - 1); return at.slice(1).map((e, i) => p.slice(at[i], e + 1));
}
/** How far a line bends away from its chord, next to the chord's length. */
const bend = (p) => { const a = p[0], b = p[p.length - 1], l = D(a, b) || 1e-9; return Math.max(...p.map((q) => Math.abs(cross(sub(b, a), sub(q, a))))) / l / l; };
/** A blunt corner is easy to take for a curve. It has two straight legs, while both halves of a curve still bend. */
function legs(p) {
  if (p.length < 8) return [p]; const a = p[0], b = p[p.length - 1], w = bend(p); if (w < 0.06) return [p]; let at = 0, far = 0; p.forEach((q, i) => { const d = Math.abs(cross(sub(b, a), sub(q, a))); if (d > far) { far = d; at = i; } });
  const l = p.slice(0, at + 1), r = p.slice(at); if (l.length < 4 || r.length < 4) return [p]; const most = Math.max(0.02, 0.13 * w), split = (q) => (bend(q) < most ? [q] : legs(q)), L = split(l), R = split(r); return (bend(l) < most || L.length > 1) && (bend(r) < most || R.length > 1) ? [...L, ...R] : [p];
}
/** A loop with straight sides, even when it is seen at an angle. */
const sided = (p) => { const l = pieces(p).flatMap(legs), g = diag(p); return l.length >= 3 && l.length <= 9 && l.reduce((s, q) => s + bend(q) * D(q[0], q[q.length - 1]), 0) / g < 0.06 && l.every((q) => bend(q) < 0.06); };
/** An oval drawn in one go: { c, a, b, e } with half-widths a >= b and the long direction e. */
function oval(p) {
  const g = diag(p); if (D(p[0], p[p.length - 1]) > 0.3 * g || len(p) < 1.9 * g) return null;
  let A = 0, x = 0, y = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length], c = cross(a, b); A += c / 2; x += ((a[0] + b[0]) * c) / 6; y += ((a[1] + b[1]) * c) / 6; }); if (Math.abs(A) < 1e-6) return null;
  const c = [x / A, y / A]; let xx = 0, yy = 0, xy = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length], [u, v] = sub(q, c), [s, t] = sub(r, c), z = u * t - s * v; xx += ((u * u + u * s + s * s) * z) / 12; yy += ((v * v + v * t + t * t) * z) / 12; xy += ((u * t + 2 * u * v + 2 * s * t + s * v) * z) / 24; });
  xx /= A; yy /= A; xy /= A; const m = (xx + yy) / 2, d = Math.hypot((xx - yy) / 2, xy), a = 2 * Math.sqrt(m + d), b = 2 * Math.sqrt(Math.max(1e-9, m - d)), t = Math.atan2(2 * xy, xx - yy) / 2, e = [Math.cos(t), Math.sin(t)];
  const off = p.reduce((s, q) => { const u = sub(q, c); return s + (Math.hypot(dot(u, e) / a, cross(e, u) / b) - 1) ** 2; }, 0) / p.length; return Math.sqrt(off) < 0.17 && b > 0.06 * a ? { c, a, b, e } : null;
}
const half = (v) => clamp(Math.round(v * 2) / 2, 0.5, 10);
/** spots: lines on the sketch and the size each of them shows, so a number written next to one can be used. */
const solid = (shape, dims = {}, spots = []) => ({ shape, dims: { ...defaults(shape), ...dims }, spots });
const span = (l) => box(l.flat()), middle = (l) => { const [a, b, c, d] = span(l); return [(a + c) / 2, (b + d) / 2]; };
const toLine = (q, [a, b]) => { const e = sub(b, a), l = dot(e, e) || 1, t = clamp(dot(sub(q, a), e) / l, 0, 1); return D(q, [a[0] + e[0] * t, a[1] + e[1] * t]); };
/** Which size a written label is about: { key, value }, or null. at: the middle of the label. A letter without a number gives { key, tag }. */
export function sizeFor(got, { name, value }, at, size) {
  // a label past the end of a line is less likely to be about it
  const V = got.dims, best = () => { const q = got.spots.map(({ key, line: [a, b] }) => { const e = sub(b, a), t = dot(sub(at, a), e) / (dot(e, e) || 1); return { key, d: toLine(at, [a, b]) * (t < -0.02 || t > 1.02 ? 1.3 : 1) }; }).sort((p, z) => p.d - z.d)[0]; return q && q.d < 0.3 * size ? q.key : null; };
  if (!value) { const key = name && best(); return key ? { key, tag: name } : null; }
  if (name === 'd' && 'r' in V) return { key: 'r', value: value / 2 }; if (name) return name in V && name !== 'n' ? { key: name, value } : null;
  const key = best(); return key ? { key, value } : null;
}
const straightLine = (s) => s.length > 1 && diag(s) > 0.8 * len(s) && bend(s) < 0.15, ends = (s) => [s[0], s[s.length - 1]];
/** Short straight strokes in a row are one dashed line. */
function dashesIn(strokes, size) {
  const small = strokes.filter((s) => diag(s) < 0.17 * size && straightLine(s));
  return new Set(small.filter((s) => small.some((t) => { if (t === s) return false; const [a, b] = ends(s), [c, d] = ends(t), e = sub(b, a), l = D(a, b), along = (q) => dot(sub(q, a), e) / l, off = (q) => Math.abs(cross(e, sub(q, a))) / l, lo = Math.min(along(c), along(d)), hi = Math.max(along(c), along(d)); return between(e, sub(d, c)) < 0.35 && off(c) < 0.03 * size && off(d) < 0.03 * size && Math.max(lo - l, -hi) > 0 && Math.max(lo - l, -hi) < 0.14 * size; })));
}
const crossing = (a, b, c, d) => cross(sub(b, a), sub(c, a)) * cross(sub(b, a), sub(d, a)) < 0 && cross(sub(d, c), sub(a, c)) * cross(sub(d, c), sub(b, c)) < 0;
/**
 * Strokes that make one label. How far apart they may be depends on how tall the writing is, not on the drawing: a degree sign often floats well away from its number.
 * walls: the drawing. Marks on two sides of a line are never one label.
 */
function groupsOf(marks, size, walls = []) {
  const tall = (b) => Math.max(b[3] - b[1], (b[2] - b[0]) * 0.6), out = marks.map((s) => ({ l: [s], b: box(s) }));
  const near = (p, q) => { const x = Math.max(p.b[0] - q.b[2], q.b[0] - p.b[2]), y = Math.max(p.b[1] - q.b[3], q.b[1] - p.b[3]), h = Math.min(Math.max(tall(p.b), tall(q.b)), 0.3 * size); if (!(x < Math.max(0.55 * h, 0.02 * size) && y < Math.max(0.16 * h, 0.012 * size))) return false; if (x < 0.12 * h) return true; const a = middle(p.l), b = middle(q.l); return !walls.some((w) => w.some((c, i) => i && crossing(a, b, w[i - 1], c))); };
  for (let again = true; again;) { again = false; for (let i = 0; i < out.length && !again; i++) for (let j = i + 1; j < out.length; j++) if (near(out[i], out[j])) { const [q] = out.splice(j, 1), p = out[i]; p.l.push(...q.l); p.b = [Math.min(p.b[0], q.b[0]), Math.min(p.b[1], q.b[1]), Math.max(p.b[2], q.b[2]), Math.max(p.b[3], q.b[3])]; again = true; break; } }
  return out.map((g) => marks.filter((s) => g.l.includes(s)));
}
/** One slanted or level tick by itself says nothing. An upright one may be a 1. */
const says = (l) => !(l.length === 1 && straightLine(l[0]) && between(sub(...ends(l[0])), [0, 1]) > 0.5);
/** Splits a sketch into the drawing and the small marks written on it. Returns { drawing, labels }, with a list of strokes for each label. most: how large a mark may be, next to the sketch. */
export function apart(strokes, most = 0.17) {
  const size = strokes.length ? diag(strokes.flat()) : 0, dash = dashesIn(strokes, size), marks = strokes.filter((s) => diag(s) < most * size && !dash.has(s)), rest = strokes.filter((s) => !marks.includes(s));
  const labels = groupsOf(marks, size, rest).filter(says), taken = new Set(labels.flat());
  return { drawing: strokes.filter((s) => !taken.has(s)), labels, size };
}
/** A small ring up at the right end of a number is a degree sign. Returns { ink, degrees }: the number without it. */
export function degreeOf(label) {
  if (label.length < 2) return { ink: label, degrees: false };
  for (const s of label) {
    const rest = label.filter((q) => q !== s), [a, b, c, d] = box(s), [x0, y0, x1, y1] = span(rest), H = y1 - y0, w = c - a, h = d - b, dot1 = Math.max(w, h) < 0.12 * H;
    if (H < 1 || h > 0.62 * H || w > 0.7 * H || (a + c) / 2 < x1 - 0.12 * H || (b + d) / 2 > y0 + 0.42 * H || d > y0 + 0.66 * H) continue;
    if (dot1 || (w > 0.35 * h && h > 0.35 * w && D(s[0], s[s.length - 1]) < 0.5 * diag(s) && len(s) > 1.7 * diag(s))) return { ink: rest, degrees: true };
  }
  return { ink: label, degrees: false };
}
/** Everything in a flat sketch: { got, drawing, labels, marks, size }, or null. got: the clean shape from fromInk. marks: angle arcs and ticks, which go away with the sketch. */
export function flatFrom(strokes) {
  const all = strokes.filter((s) => s.length > 1), order = [...all].sort((a, b) => diag(b) - diag(a)).slice(0, 14); let best = null;
  // the largest strokes come first, so a tall digit next to a side never takes the place of that side
  for (let k = 1; k <= order.length; k++) { const got = fromInk(order.slice(0, k)); if (!got) continue; const c = { got, used: got.used.map((i) => order[i]) }; if (!best || got.gap < best.got.gap - 0.02) best = c; if (got.gap < 0.06) break; }
  if (!best) return null;
  const { used } = best, P = best.got.pts.map(([x, y]) => [x, -y]), n = P.length, size = diag(P), edge = P.map((p, i) => [p, P[(i + 1) % n]]), ink = best.got.loop.map(([x, y]) => [x, -y]), off = (q) => Math.min(...ink.map((c, i) => toLine(q, [ink[(i || ink.length) - 1], c]))), within = (q) => inside(q, ink);
  const rest = strokes.filter((s) => !used.includes(s)), lines = [], marks = [], left = [];
  for (const s of rest) {
    const [a, b] = ends(s), m = s[s.length >> 1], out = (q) => !within(q) || off(q) < 0.08 * size, ring = D(a, b) < 0.3 * diag(s) && len(s) > 1.9 * diag(s), on = (q, e) => toLine(q, e) < 0.075 * size;
    if (straightLine(s) && D(a, b) > 0.35 * size && out(a) && out(b) && within(m)) lines.push(s); // a line across the shape
    else if (straightLine(s) && off(m) < 0.03 * size && diag(s) < 0.2 * size && within(a) !== within(b)) marks.push(s); // a tick on a side
    else if (!best.got.round && !ring && diag(s) < 0.45 * size && off(a) < 0.045 * size && off(b) < 0.045 * size && within(m) && P.some((c, i) => { const e = edge[i], f = edge[(i + n - 1) % n]; return (on(a, e) && on(b, f)) || (on(b, e) && on(a, f)); })) marks.push(s); // an arc or a small square that marks an angle
    else left.push(s);
  }
  const labels = groupsOf(left, size, used), word = labels.filter(says), taken = new Set(word.flat());
  const line = lines.length ? ends(lines[0]).map(([x, y]) => [x, -y]) : null;
  return { got: { pts: best.got.pts, round: best.got.round, line }, drawing: strokes.filter((s) => !taken.has(s)), labels: word, marks, size, beside: (l) => { const b = span(l); return b[3] - b[1] < 0.45 * size && l.some((s) => s.some((q) => within(q) || off(q) < 0.34 * size)); }, gap: best.got.gap, stray: labels.length - word.length };
}
/** Everything in a sketch of a solid: { got, drawing, labels, size }, or null. */
export function solidWith(strokes) {
  const size = strokes.length ? diag(strokes.flat()) : 0; if (size < 40) return null; let a = null, got = null;
  for (const most of [0.17, 0, 0.23, 0.3, 0.38]) { a = apart(strokes, most); got = solidFrom(a.drawing); if (got) break; if (!most && !strokes.some((s) => diag(s) > 0.17 * size && diag(s) < 0.38 * size)) return null; }
  if (!got) return null;
  // tall digits can still be among the lines. What the solid doesn't need, and what doesn't join two lines, is a label
  const dash = dashesIn(a.drawing, size), big = a.drawing.filter((s) => diag(s) >= 0.4 * size || dash.has(s)), small = a.drawing.filter((s) => !big.includes(s)), labels = [...a.labels]; let drawing = a.drawing;
  const onLine = (q, l) => l.some((s) => s.some((c, i) => i && toLine(q, [s[i - 1], c]) < 0.045 * size));
  for (const g of groupsOf(small, size, big).slice(0, 12)) {
    const rest = drawing.filter((s) => !g.includes(s)); if (g.some((s) => onLine(s[0], rest) && onLine(s[s.length - 1], rest)) || !says(g)) continue;
    const again = solidFrom(rest); if (again && again.shape === got.shape && again.dims.n === got.dims.n) { drawing = rest; got = again; labels.push(g); }
  }
  // a digit that reaches into the drawing's own marks belongs with them
  return { got, drawing, labels: labels.length > a.labels.length ? groupsOf(labels.flat(), size, drawing) : labels, size };
}
/** Strokes that touch, or nearly do, are one drawing. */
function islands(strokes) {
  const P = strokes.map((s) => even(s, Math.max(2, diag(s) / 30))), B = strokes.map(box), size = strokes.map(diag), own = strokes.map((_, i) => i), top = (i) => { while (own[i] !== i) i = own[i]; return i; };
  for (let i = 0; i < strokes.length; i++) for (let j = i + 1; j < strokes.length; j++) {
    if (top(i) === top(j)) continue; const m = Math.max(3, 0.05 * Math.max(size[i], size[j])), [a, b] = [B[i], B[j]]; if (a[0] > b[2] + m || b[0] > a[2] + m || a[1] > b[3] + m || b[1] > a[3] + m) continue;
    if (P[i].some((q) => P[j].some((z) => D(q, z) < m)) || strokes[i].some((q, k) => k && P[j].some((z) => toLine(z, [strokes[i][k - 1], q]) < m)) || strokes[j].some((q, k) => k && P[i].some((z) => toLine(z, [strokes[j][k - 1], q]) < m))) own[top(j)] = top(i);
  }
  const out = new Map(); strokes.forEach((s, i) => out.set(top(i), [...(out.get(top(i)) || []), s])); return [...out.values()];
}
/** Is this a whole shape or solid by itself, drawn with purpose, and not a letter? */
function standsAlone(l) {
  if (diag(l.flat()) < 14) return false; if (solidFrom(l)) return true; const long = l.filter((s) => s.length > 1), got = fromInk(long); if (!got || got.gap > 0.12) return false;
  if (got.round) return long.length <= 2 && got.used.length === long.length; if (!convex(got.pts)) return false; const P = got.pts.map(([x, y]) => [x, -y]), g = diag(P), side = P.map((q, i) => [q, P[(i + 1) % P.length]]), ink = long.filter((_, i) => got.used.includes(i)).flatMap((s) => even(s, g / 40));
  const near = ink.filter((q) => side.some((e) => toLine(q, e) < 0.06 * g)).length > 0.93 * ink.length; return near && got.used.length === long.length; // straight sides, and no line left over
}
/** Splits a sketch into the drawing that is meant and other drawings that only happen to be close by. A shape that stands alone is never a label. */
function sorted(strokes) {
  const list = islands(strokes.filter((s) => s.length)); if (list.length < 2) return { mine: strokes, others: [] }; const high = (l) => { const b = span(l); return b[3] - b[1]; }, whole = list.filter(standsAlone); if (whole.length < 2) return { mine: strokes, others: [] };
  const main = whole.reduce((a, b) => (diag(b.flat()) > diag(a.flat()) ? b : a)), H = diag(main.flat()), writing = (l) => high(l) < 0.4 * H && list.some((q) => { if (q === l || whole.includes(q) && diag(q.flat()) > 0.4 * H) return false; const a = span(l), b = span(q), h = high(l), gap = Math.max(a[0] - b[2], b[0] - a[2]), t = high(q); return gap < 0.7 * h && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.4 * Math.min(h, t) && t > 0.5 * h && t < 2 * h; }); // a 0 next to a 1 is a number
  const others = whole.filter((l) => l !== main && !writing(l)); if (!others.length) return { mine: strokes, others: [] };
  const all = !solidFrom(main) && solidWith(strokes); if (all && others.some((l) => l.every((s) => all.drawing.includes(s)))) return { mine: strokes, others: [] }; // the two ends of a cylinder belong together. A solid that is already whole takes nothing from beside it
  const out = new Set(others.flat()); return { mine: strokes.filter((s) => !out.has(s)), others };
}
/** Any sketch, without the other shapes near it. others: those shapes, each as a list of strokes. */
export function sketchOf(strokes) { const { mine, others } = sorted(strokes), q = oneSketch(mine); return q && { ...q, others, ...(!q.solid && { labels: q.labels.filter(q.beside), loose: q.labels.filter((l) => !q.beside(l)) }) }; } // writing far away, or as tall as the shape, is not about it
/** One sketch: { solid: true, ... } or a flat shape. A closed outline with nothing but labels around it is flat, and is never searched for a solid. */
function oneSketch(strokes) {
  const flat = flatFrom(strokes), plain = flat && !flat.got.line && flat.labels.every((l) => { const [a, b, c, d] = span(l); return d - b < 0.45 * flat.size && c - a < 0.75 * flat.size; }) && flat.labels.length + flat.marks.length <= 12, touched = plain && flat.labels.flat().some((s) => diag(s) > 0.17 * flat.size && !(straightLine(s) && between(sub(...ends(s)), [0, 1]) < 0.5) && flat.drawing.some((w) => [s[0], s[s.length - 1]].every((q) => w.some((c, i) => i && toLine(q, [w[i - 1], c]) < 0.045 * flat.size))));
  if (plain && !touched && !cuboid(apart(strokes).drawing)) return flat;
  const solid = solidWith(strokes); return solid ? { ...solid, solid: true } : flat;
}
/**
 * Which sides and corners of a flat shape the labels belong to. P: its corners on the board, y down. read: [{ name, value, degrees, at }].
 * Returns { side: { i: length }, angle: { i: degrees }, r, tags, used, said }. tags: letters that take the place of the automatic ones.
 */
export function flatLabels(P, round, read, size) {
  const n = P.length, side = {}, angle = {}, tags = {}, used = [], said = [], show = (v) => (v === '\\theta' ? 'θ' : v), out = () => ({ side, angle, tags, used, said });
  if (round) { const q = round === true && read.find((z) => !z.degrees); if (!q) return out(); used.push(q); if (!q.value) { tags.r = show(q.name); said.push(tags.r); return out(); } const r = q.name === 'd' ? q.value / 2 : q.value; return { ...out(), r, said: [`r = ${r}`] }; }
  const wish = [];
  for (const q of read) P.forEach((p, i) => {
    const b = P[(i + 1) % n], m = [(p[0] + b[0]) / 2, (p[1] + b[1]) / 2], s = toLine(q.at, [p, b]) + 0.12 * D(q.at, m), c = D(q.at, p), mix = (t) => [p[0] + (b[0] - p[0]) * t, p[1] + (b[1] - p[1]) * t], inner = toLine(q.at, [mix(0.2), mix(0.8)]), up = /^[A-Z]$/.test(q.name);
    if (q.degrees || q.name === '\\theta') wish.push({ q, k: 'a', i, d: c, most: 0.42 }); else if (q.value) wish.push({ q, k: 's', i, d: s, most: 0.36 }); else wish.push({ q, k: 'c', i, d: c * (up ? 0.7 : 1.3), most: 0.3 }, { q, k: 's', i, d: inner * (up ? 1.3 : 0.7), most: 0.3 });
  });
  const done = new Set(), full = new Set();
  for (const { q, k, i, d, most } of wish.sort((a, b) => a.d - b.d)) {
    if (done.has(q) || full.has(k + i) || d > most * size) continue; done.add(q); full.add(k + i); used.push(q);
    if (k === 'a' && q.value) { angle[i] = q.value; said.push(`${q.value}°`); } else if (k === 's' && q.value) { side[i] = q.value; said.push(String(q.value)); }
    else { const t = k === 'a' ? `${show(q.name)}${q.degrees && q.name !== '\\theta' ? '°' : ''}` : k === 'c' ? q.name.toUpperCase() : q.name.toLowerCase(); tags[k + i] = t; said.push(t); }
  }
  return out();
}
/** When the numbers can't be true together, they are shown as written on the drawn shape. */
export const asWritten = ({ side, angle, tags }) => ({ ...tags, ...Object.fromEntries(Object.entries(side).map(([i, v]) => [`s${i}`, String(v)])), ...Object.fromEntries(Object.entries(angle).map(([i, v]) => [`a${i}`, `${v}°`])) });

/** strokes: lists of [x, y] with y pointing down. Returns { shape, dims } or null. Small marks, such as labels, are left out. */
export function solidFrom(strokes) {
  const all = strokes.filter((s) => s.length > 1), size = all.length ? diag(all.flat()) : 0; if (size < 40) return null;
  const box6 = cuboid(all); if (box6) return box6; const ovals = [], arcs = [], lines = [], bits = [];
  for (const s of all) {
    const p = even(s, size / 90), o = diag(p) > 0.16 * size && p.length > 8 && D(p[0], p[p.length - 1]) < 0.3 * diag(p) && fromInk([p]), r = o && o.round && !sided(p) && oval(p); if (r) { ovals.push(r); continue; }
    if (o && !o.round) { const far = p.reduce((m, q, i) => (D(q, p[0]) > D(p[m], p[0]) ? i : m), 0), e = 0.05 * diag(p), c = [...thin(p.slice(0, far + 1), e).slice(0, -1), ...thin(p.slice(far), e)]; c.slice(1).forEach((q, i) => D(q, c[i]) > 0.05 * size && lines.push([c[i], q])); continue; }
    for (const q of pieces(p).flatMap(legs)) { const l = D(q[0], q[q.length - 1]), g = diag(q); if (g < 0.018 * size) continue; const w = q.length > 5 ? bend(q) : 0; (w > 0.085 && g > 0.16 * size ? arcs : w < 0.13 && l > 0.7 * len(q) ? (l < 0.14 * size ? bits : lines) : []).push(w > 0.085 && g > 0.16 * size ? q : [q[0], q[q.length - 1]]); }
  }
  // dashes in a row are one hidden line
  while (bits.length) {
    let run = [bits.shift()], a = run[0][0], b = run[0][1];
    for (let again = true; again;) { again = false; for (let i = 0; i < bits.length; i++) { const [p, q] = bits[i], e = sub(b, a), ok = (z) => Math.abs(cross(e, sub(z, a))) / D(a, b) < 0.03 * size, near = Math.min(D(a, p), D(a, q), D(b, p), D(b, q)) < 0.12 * size, far0 = D(a, p) + D(b, p) > D(a, q) + D(b, q) ? p : q, end = D(a, far0) > D(b, far0) ? b : a; if (ok(p) && ok(q) && near && between(e, sub(far0, end)) < 0.22) { const far = [a, b, p, q].flatMap((u, j, z) => z.slice(j + 1).map((v) => [u, v])).sort((u, v) => D(...v) - D(...u))[0]; [a, b] = far; run.push(bits.splice(i, 1)[0]); again = true; break; } } }
    if (run.length > 1 && D(a, b) > 0.12 * size) lines.push([a, b]);
  }
  return round(ovals, arcs, lines, size) || (ovals.length + arcs.length ? null : flatFaced(lines, size));
}
/**
 * A cube or cuboid, from all the ink at once, so it doesn't matter where one stroke ends and the next begins, or that lines miss each other or run too far.
 * Seen from anywhere, its outline has six corners with opposite sides alike, and one more corner inside is joined to every other one of them.
 */
export function cuboid(strokes) {
  const size = strokes.length ? diag(strokes.flat()) : 0; if (size < 40) return null; const ink = strokes.filter((s) => s.length > 1).flatMap((s) => even(s, size / 60)); if (ink.length < 40 || ink.length > 1500) return null;
  const H = convexHull(ink), area = (i) => Math.abs(cross(sub(H[i], H[(i + H.length - 1) % H.length]), sub(H[(i + 1) % H.length], H[i]))); while (H.length > 6) { let k = 0; for (let i = 1; i < H.length; i++) if (area(i) < area(k)) k = i; H.splice(k, 1); } if (H.length < 6) return null;
  const side = (i) => sub(H[(i + 1) % 6], H[i % 6]), L = [0, 1, 2, 3, 4, 5].map((i) => Math.hypot(...side(i))); if (Math.min(...L) < 0.12 * size) return null;
  if ([0, 1, 2, 3, 4, 5].some((i) => between(side(i), side(i + 1)) < 0.25)) return null; // not a real corner
  for (const i of [0, 1, 2]) if (between(side(i), side(i + 3)) > 0.48 || Math.min(L[i], L[i + 3]) < 0.48 * Math.max(L[i], L[i + 3])) return null;
  const off = (q) => ink.reduce((m, z) => Math.min(m, D(z, q)), Infinity), along = (a, b) => Array.from({ length: 9 }, (_, i) => off([a[0] + ((b[0] - a[0]) * (i + 0.5)) / 9, a[1] + ((b[1] - a[1]) * (i + 0.5)) / 9])), tol = 0.055 * size, drawn = (d) => d.filter((v) => v < tol).length >= 7;
  if (![0, 1, 2, 3, 4, 5].every((i) => drawn(along(H[i], H[(i + 1) % 6])))) return null; let best = null;
  const inner = (k) => { // the corner inside, joined to corners k, k + 2 and k + 4
    const to = [k, k + 2, k + 4].map((i) => H[i % 6]), m = [0, 1].map((c) => [k + 1, k + 3, k + 5].reduce((t, i) => t + (H[(i + 5) % 6][c] + H[(i + 1) % 6][c] - H[i % 6][c]) / 3, 0)); let got = { q: m, cost: Infinity }; // the fourth corner of each face
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const q = [m[0] + 0.035 * size * i, m[1] + 0.035 * size * j], d = to.map((t) => along(q, t)), cost = d.flat().reduce((t, v) => t + v, 0) / 27 + 0.003 * size * Math.hypot(i, j); if (cost < got.cost) got = { q, cost, to, full: d.every(drawn) }; } return got;
  };
  const both = [inner(0), inner(1)].sort((a, b) => a.cost - b.cost); for (const c of both) if (c.full && c.to.every((t) => D(t, c.q) > 0.12 * size)) { best = c; break; } if (!best) return null;
  const back = both.find((c) => c !== best); if (back.full && D(back.q, best.q) < 0.2 * size) return null; // six lines from the middle: that may be a pyramid from above
  const lines = [...H.map((q, i) => [q, H[(i + 1) % 6]]), ...best.to.map((t) => [best.q, t])], hidden = back.to.map((t) => [back.q, t]); // hidden edges may be drawn too
  if (ink.filter((q) => [...lines, ...hidden].some((l) => toLine(q, l) < 1.25 * tol)).length < 0.9 * ink.length || ink.filter((q) => lines.some((l) => toLine(q, l) < 1.25 * tol)).length < 0.62 * ink.length) return null;
  const V = [...H, best.q], dirs = [0, 1, 2].map((i) => { const l = lines.filter(([a, b]) => between(sub(b, a), side(i)) <= Math.min(...[0, 1, 2].map((j) => between(sub(b, a), side(j)))) + 1e-9); return { l, v: side(i), mean: Math.max(0, ...l.map((e) => D(...e))) }; }); if (V.length !== 7 || dirs.some((d) => !d.l.length)) return null;
  const alike = [[0, 1], [0, 2], [1, 2]].some(([i, j]) => Math.abs(dirs[i].mean - dirs[j].mean) < 0.25 * Math.max(dirs[i].mean, dirs[j].mean) && between(dirs[i].v, dirs[j].v) > 1.35), even3 = Math.max(...dirs.map((d) => d.mean)) < 1.18 * Math.min(...dirs.map((d) => d.mean));
  if (alike || even3) return solid('cube', {}, lines.map((line) => ({ key: 's', line }))); const up = (d) => between(d.v, [0, 1]), [tall, a, b] = [...dirs].sort((p, q) => up(p) - up(q)); return solid('box', {}, [[tall, 'h'], [b, 'l'], [a, 'w']].flatMap(([d, key]) => d.l.map((line) => ({ key, line }))));
}
function round(ovals, arcs, lines, size) {
  if (!ovals.length && !arcs.length) return null;
  const big = [...ovals].sort((a, b) => b.a * b.b - a.a * a.b)[0], sides = lines.filter((l) => D(...l) > 0.22 * size);
  if (big && big.a / big.b < 1.35 && big.a > 0.33 * size && sides.length < 2) { // a ball: something curved runs across it
    const across = (w, m) => w > 0.62 * big.a && w < 1.2 * big.a && D(m, big.c) < 0.75 * big.a, o = ovals.some((q) => q !== big && q.a / q.b > 1.5 && across(q.a, q.c)), c = arcs.some((q) => across(D(q[0], q[q.length - 1]) / 2, [(q[0][0] + q[q.length - 1][0]) / 2, (q[0][1] + q[q.length - 1][1]) / 2]));
    return o || c ? solid('sphere', {}, [{ key: 'r', line: [[big.c[0] - big.a, big.c[1]], [big.c[0] + big.a, big.c[1]]] }]) : null;
  }
  // round ends: ovals, and arcs for the part of an end that shows. Each has two outer points where the sides start
  const ends = [...ovals.filter((o) => o.a > 0.1 * size).map((o) => ({ p: [-1, 1].map((s) => [o.c[0] + s * o.a * o.e[0], o.c[1] + s * o.a * o.e[1]]), whole: true })), ...arcs.map((q) => ({ p: [q[0], q[q.length - 1]] }))].map((o) => ({ ...o, w: D(...o.p), m: [(o.p[0][0] + o.p[1][0]) / 2, (o.p[0][1] + o.p[1][1]) / 2] }));
  const tol = 0.13 * size, joins = (end, [u, v]) => (D(end.p[0], u) < tol && D(end.p[1], v) < tol) || (D(end.p[0], v) < tol && D(end.p[1], u) < tol);
  for (let i = 0; i < sides.length; i++) for (let j = i + 1; j < sides.length; j++) for (const [a, b] of [sides[i], [...sides[i]].reverse()]) for (const [c, d] of [sides[j], [...sides[j]].reverse()]) {
    const foot = ends.find((o) => joins(o, [b, d])); if (!foot) continue;
    const r = foot.w / 2, tip = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], tall = D(tip, foot.m); if (tall < 0.3 * foot.w) continue;
    if (D(a, c) < Math.min(tol, 0.35 * foot.w) && between(sub(b, a), sub(d, c)) > 0.2) return solid('cone', { h: half((2 * tall) / r) }, [{ key: 'h', line: [tip, foot.m] }, { key: 'r', line: foot.p }]);
    const lid = ends.find((o) => o !== foot && joins(o, [a, c])); if (lid && (lid.whole || foot.whole) && between(sub(b, a), sub(d, c)) < 0.3 && Math.max(lid.w, foot.w) < 1.4 * Math.min(lid.w, foot.w)) return solid('cylinder', { h: half((2 * tall) / r) }, [{ key: 'h', line: [tip, foot.m] }, { key: 'h', line: [a, b] }, { key: 'h', line: [c, d] }, { key: 'r', line: foot.p }, { key: 'r', line: lid.p }]);
  }
  return null;
}
function flatFaced(lines, size) { for (const near of [0.055, 0.08, 0.11, 0.14]) { const r = named(lines, near * size, size); if (r) return r; } return null; }
/** Corners are where line ends meet. Then the way they are joined says which solid it is. */
function named(lines, near, size) {
  const spots = []; // corners: { m, n }
  const at = (q) => { let best = -1, d = near; spots.forEach((s, i) => { const l = D(s.m, q); if (l < d) { d = l; best = i; } }); if (best < 0) { spots.push({ m: [...q], n: 1 }); return spots.length - 1; } const s = spots[best]; s.m = s.m.map((v, k) => (v * s.n + q[k]) / (s.n + 1)); s.n++; return best; };
  const seen = new Set(), edges = []; for (const [a, b] of [...lines].sort((p, q) => D(...q) - D(...p))) { const i = at(a), j = at(b), k = [Math.min(i, j), Math.max(i, j)].join(); if (i !== j && !seen.has(k)) { seen.add(k); edges.push([i, j]); } }
  for (let i = 0; i < edges.length; i++) if (edges[i].some((v) => edges.filter((e) => e.includes(v)).length === 1)) { edges.splice(i, 1); i = -1; } // a line that leads nowhere, often half of a hidden edge
  const used = [...new Set(edges.flat())]; edges.forEach((e, i) => { edges[i] = e.map((v) => used.indexOf(v)); });
  const V = used.map((i) => spots[i].m), deg = V.map((_, i) => edges.filter((e) => e.includes(i)).length), N = V.length, E = edges.length;
  if (N < 4 || E < 5 || deg.some((d) => d < 2)) return null;
  /** Around a face: how many corners, when these edges make one closed loop or one open path. */
  const ring = (ids, list) => { const d = ids.map((i) => list.filter((e) => e.includes(i)).length), done = new Set([ids[0]]); for (const i of done) for (const e of list) if (e.includes(i)) done.add(e[0] === i ? e[1] : e[0]); if (done.size !== ids.length || d.some((x) => x > 2 || x < 1)) return null; const open = d.filter((x) => x === 1).length; return open === 0 ? 'closed' : open === 2 ? 'open' : null; };
  // a pyramid: one corner is joined to all the others
  const tips = V.map((_, i) => i).filter((i) => deg[i] === N - 1).sort((a, b) => V[a][1] - V[b][1]);
  for (const t of tips) {
    const base = V.map((_, i) => i).filter((i) => i !== t), kind = ring(base, edges.filter((e) => !e.includes(t))), n = base.length + (kind === 'open' ? 1 : 0); if (!kind || base.length < 3 || n > 8) continue;
    if (kind === 'open') { // the back corner is hidden. A flat four-sided shape with a line across it looks alike, so its opposite sides must not be parallel
      const list = edges.filter((e) => !e.includes(t)), order = [base.find((i) => list.filter((e) => e.includes(i)).length === 1)]; while (order.length < base.length) { const l = order[order.length - 1]; order.push(list.find((e) => e.includes(l) && !order.includes(e[0] === l ? e[1] : e[0])).find((i) => i !== l)); }
      const [p, q] = [V[order[0]], V[order[order.length - 1]]]; if (base.length === 3) { const m = V[order[1]], o = V[t]; if (between(sub(p, o), sub(q, m)) < 0.2 && between(sub(q, o), sub(p, m)) < 0.2) continue; if (Math.abs(cross(sub(q, p), sub(m, p))) / D(p, q) < 0.05 * size) continue; }
    }
    if (V[t][1] > Math.min(...base.map((i) => V[i][1])) + 0.1 * size) continue; // the tip is at the top
    const foot = [0, 1].map((k) => base.reduce((m, i) => m + V[i][k], 0) / base.length); return solid('pyramid', { n }, [{ key: 'h', line: [V[t], foot] }, ...edges.filter((e) => !e.includes(t)).map((e) => ({ key: 's', line: e.map((i) => V[i]) }))]);
  }
  // a prism: sliding one end along its long edges lands on the other end
  const dir = edges.map(([i, j]) => sub(V[j], V[i])), found = [];
  for (let k = 0; k < E; k++) {
    const l = Math.hypot(...dir[k]), rails = edges.map((e, i) => i).filter((i) => between(dir[i], dir[k]) < 0.24 && Math.abs(Math.hypot(...dir[i]) - l) < 0.3 * Math.max(l, Math.hypot(...dir[i]))); if (rails.length < 2) continue;
    const ends = rails.flatMap((i) => edges[i]); if (new Set(ends).size !== ends.length) continue; // two long edges never share a corner
    const mean = rails.reduce((m, i) => { const s = dot(dir[i], dir[k]) < 0 ? -1 : 1; return [m[0] + (s * dir[i][0]) / rails.length, m[1] + (s * dir[i][1]) / rails.length]; }, [0, 0]), to = V.map((_, i) => i);
    for (const i of rails) { const [a, b] = edges[i], lo = Math.min(to[a], to[b]); to[a] = to[b] = lo; }
    // a corner whose long edge is hidden still has its partner across
    for (let i = 0; i < N; i++) if (!ends.includes(i)) for (let j = 0; j < N; j++) if (i !== j && !ends.includes(j) && [1, -1].some((s) => D([V[i][0] + s * mean[0], V[i][1] + s * mean[1]], V[j]) < near * 1.8)) { to[i] = to[j] = Math.min(to[i], to[j]); }
    const ids = [...new Set(to)], caps = [...new Set(edges.filter((_, i) => !rails.includes(i)).map(([a, b]) => [Math.min(to[a], to[b]), Math.max(to[a], to[b])].join()))].map((s) => s.split(',').map(Number)); if (caps.some(([a, b]) => a === b) || ids.length < 3 || ids.length > 8) continue;
    if (ring(ids, caps) !== 'closed' || caps.length !== ids.length) continue; const alone = ids.filter((i) => to.filter((x) => x === i).length === 1).length; if (alone > 1) continue;
    if (rails.length < 3) { // the usual quick drawing of a triangular prism. A house shape has the same lines, but a true rectangle in it
      const [[a, b], [c]] = rails.map((i) => edges[i]), across = edges.find((e, i) => !rails.includes(i) && (e.includes(a) || e.includes(b)) && e.some((v) => v !== a && v !== b && ends.includes(v))); if (ids.length !== 3 || !across || c === undefined) continue; const t = between(sub(V[across[0]], V[across[1]]), mean), level = Math.min(between(mean, [1, 0]), between(mean, [0, 1])); if (t > 1.5 || (t > 1.3 && level < 0.15)) continue;
    }
    found.push({ n: ids.length, k, alone, rails });
  }
  if (!found.length || E < 6) return null;
  const { n, rails } = found.sort((a, b) => a.alone - b.alone)[0], ends2 = (i) => edges[i].map((v) => V[v]);
  if (n !== 4) return solid('prism', { n }, edges.map((_, i) => ({ key: rails.includes(i) ? 'h' : 's', line: ends2(i) })));
  if (N < 7 || E < 9) return null;
  // a front face that is a square means a cube
  const dirs = []; dir.forEach((v) => { const g = dirs.find((q) => between(q[0], v) < 0.24); if (g) g.push(v); else dirs.push([v]); }); const mean = dirs.map((g) => g.reduce((s, v) => s + Math.hypot(...v), 0) / g.length), square = dirs.length === 3 && [[0, 1], [0, 2], [1, 2]].some(([i, j]) => Math.abs(mean[i] - mean[j]) < 0.18 * Math.max(mean[i], mean[j]) && between(dirs[i][0], dirs[j][0]) > 1.4);
  const iso = dirs.length === 3 && Math.max(...mean) < 1.15 * Math.min(...mean);
  if (square || iso) return solid('cube', {}, edges.map((_, i) => ({ key: 's', line: ends2(i) })));
  const up = (v) => between(v, [0, 1]), tall = [...dirs].sort((a, b) => up(a[0]) - up(b[0]))[0], long = dirs.filter((g) => g !== tall).sort((a, b) => up(b[0]) - up(a[0]))[0]; // upright edges are the height, level ones the length, the rest the width
  return solid('box', {}, edges.map((_, i) => ({ key: tall.includes(dir[i]) ? 'h' : long?.includes(dir[i]) ? 'l' : 'w', line: ends2(i) })));
}

/**
 * What the last strokes show when the pen rests: a sketch from sketchOf with from, the first stroke that belongs to it, or null.
 * It must never take writing for a shape, so the drawing has to be large, closed and by itself. least: the smallest size on the board. sure: the shape pen is in use, so everything is meant as a shape.
 */
export function pausedSketch(strokes, least, sure = false) {
  const B = strokes.map(box), last = strokes.length;
  for (let i = Math.max(0, last - 30); i < last; i++) {
    const part = strokes.slice(i), b = box(part.flat()), size = Math.hypot(b[2] - b[0], b[3] - b[1]); if (size < least) return null;
    const next = B.slice(0, i).some((q) => { const x = Math.max(q[0] - b[2], b[0] - q[2]), y = Math.max(q[1] - b[3], b[1] - q[3]); return Math.max(x, y) < 0.05 * size || (!sure && y < 0 && x < 0.6 * size && q[3] - q[1] > 0.25 * size); }); if (next) continue; // something that was drawn just before touches it, or is on the same line of writing
    let q = sketchOf(part); const other = q?.others.find((l) => l.includes(part[part.length - 1])); if (other) q = sketchOf(other); if (!q) continue; const [x0, y0, x1, y1] = box(q.drawing.flat()), W = x1 - x0, H = y1 - y0, whole = Math.hypot(W, H); if (whole < least) continue;
    if (q.labels.length > 8 || [...q.labels, ...(q.loose || [])].some((l) => { const [, c, , d] = span(l); return d - c > (sure ? 0.6 : 0.4) * whole; })) continue;
    if (!q.solid) {
      const { pts, round } = q.got; if (q.gap > (sure ? 0.17 : 0.1) || (!sure && (q.stray || q.loose?.length || Math.min(W, H) < 0.2 * whole))) continue;
      if (!sure && round === 'oval' && W < 1.15 * H && whole < 2 * least) continue; // a tall oval is more likely a 0
      if (!sure && !round && !convex(pts)) continue;
    }
    const first = strokes.indexOf(strokes.find((z) => q.drawing.includes(z))), late = new Set(strokes.slice(first)); // labels come after the drawing. What came before it is other writing
    return { ...q, labels: q.labels.filter((l) => l.every((z) => late.has(z))), from: first };
  }
  return null;
}
