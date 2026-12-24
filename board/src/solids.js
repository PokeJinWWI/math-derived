// 3D solids as in a geometry book: no perspective, hidden edges dashed. three.js paints the glass faces;
// edges, measurements and labels are drawn on top. Without WebGL the faces are painted on a plain canvas.
import { clamp } from './theme.js';
import { MathError, parseExpr, compile, letters } from './expr.js';
import { glassLayer } from './glass.js';
import { form, axisOf, spinName, standard, foldLine, nameOf, FLATS } from './forms.js';
import { centered, sides, part, named as names, angles, convexHull } from './shape.js';
import { section, areas, faceFlat, partOf, partForm, spots, measured, measures, cornersOf, bodyForm } from './slice.js';
import { cutFlat, circleOf } from './plate.js';
import { place } from './join.js';
import { inside } from './lasso.js';
import { solutions, shown } from './solve.js';
import { huesFor, letterOf, paint } from './hues.js';
const TAU = 2 * Math.PI;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const mid = (a, b) => a.map((x, i) => (x + b[i]) / 2);
const ring = (n, r, z, turn = 0) => Array.from({ length: n }, (_, i) => [r * Math.cos((TAU * i) / n + turn), r * Math.sin((TAU * i) / n + turn), z]);

// dims: name -> [symbol, start, min, max, step]
export const SHAPES = {
  box: { name: 'Cuboid', dims: { l: ['l', 4, 0.5, 10, 0.5], w: ['w', 3, 0.5, 10, 0.5], h: ['h', 3, 0.5, 10, 0.5] } },
  cube: { name: 'Cube', dims: { s: ['s', 3, 0.5, 10, 0.5] } },
  prism: { name: 'Prism', dims: { n: ['n', 3, 3, 8, 1], s: ['s', 3, 0.5, 10, 0.5], h: ['h', 4, 0.5, 10, 0.5] } },
  pyramid: { name: 'Pyramid', dims: { n: ['n', 4, 3, 8, 1], s: ['s', 3, 0.5, 10, 0.5], h: ['h', 4, 0.5, 10, 0.5] } },
  cylinder: { name: 'Cylinder', dims: { r: ['r', 2, 0.5, 10, 0.5], h: ['h', 4, 0.5, 10, 0.5] } },
  cone: { name: 'Cone', dims: { r: ['r', 2, 0.5, 10, 0.5], h: ['h', 4, 0.5, 10, 0.5] } },
  sphere: { name: 'Sphere', dims: { r: ['r', 2, 0.5, 10, 0.5] } },
  // made from a flat shape, whose corners are kept in card.pts
  flat: { name: 'Flat shape', form: true, dims: {} },
  spin: { name: 'Spun shape', form: true, dims: { turn: ['\\text{spin}', 360, 5, 360, 5] } },
  fold: { name: 'Folded shape', form: true, dims: { angle: ['\\text{angle}', 90, 0, 180, 1], at: ['\\text{line}', 0.5, 0.05, 0.95, 0.01] } },
  pull: { name: 'Pulled shape', form: true, dims: { h: ['h', 3, 0.1, 10, 0.1] } },
  part: { name: 'Part of a solid', form: true, dims: {} }, // one side of a cut, pulled out of its solid
  joined: { name: 'Joined pieces', form: true, dims: {} },
  net: { name: 'Net', form: true, dims: { open: ['\\text{open}', 100, 0, 100, 1] } }, // a solid that is unfolded
  slice: { name: 'Sliced cone', dims: { tilt: ['\\text{tilt}', 25, 0, 90, 1], side: ['\\text{side}', 60, 30, 75, 1], d: ['\\text{distance}', 1.2, 0, 2.5, 0.1] } },
};
export const defaults = (shape) => Object.fromEntries(Object.entries(SHAPES[shape].dims).map(([k, d]) => [k, d[1]]));

// Typed names, such as cuboid(3, 4, 5). The order of the sizes is the order inside the parentheses.
export const CALLS = { cuboid: ['box', 'l', 'w', 'h'], cube: ['cube', 's'], prism: ['prism', 'n', 's', 'h'], pyramid: ['pyramid', 'n', 's', 'h'], cylinder: ['cylinder', 'r', 'h'], cone: ['cone', 'r', 'h'], sphere: ['sphere', 'r'] };
const WORD = { l: 'length', w: 'width', h: 'height', s: 'side length', n: 'number of sides', r: 'radius' };
function readFlat(text) {
  const m = /^\s*(triangle|rectangle|polygon|circle)\s*(?:\((.*?)\)?)?\s*$/i.exec(text);
  if (!m) return null;
  const name = m[1].toLowerCase(), [keys, what, make] = FLATS[name], parts = (m[2] || '').trim() ? m[2].split(',') : [], how = `${name}(${keys.join(', ')})`;
  if (parts.length !== keys.length) throw new MathError(`Type ${how}: ${what}.`);
  const v = parts.map((p) => { const e = parseExpr(p); if (letters(e).size) throw new MathError(`Use numbers for the sizes in ${how}.`); return compile(e)(0, 0); });
  if (!v.every((x) => x > 0 && x <= 1000)) throw new MathError('Each size must be greater than 0 and at most 1000.');
  const pts = make(...v);
  if (!pts) throw new MathError(name === 'triangle' ? 'No triangle has these sides. Any two sides must add up to more than the third.' : 'The number of sides must be a whole number from 3 to 8.');
  return { shape: 'flat', dims: {}, pts: name === 'circle' ? pts : centered(pts).pts, round: name === 'circle', scaled: true };
}
/** { shape, dims } for a typed solid, null when the text is something else. Throws MathError when a size is wrong. */
export function readShape(text) {
  const plain = readFlat(text);
  if (plain) return plain;
  const m = /^\s*(cuboid|box|cube|prism|pyramid|cylinder|cone|sphere)\s*(?:\((.*?)\)?)?\s*$/i.exec(text);
  if (!m) return null;
  const name = m[1].toLowerCase() === 'box' ? 'cuboid' : m[1].toLowerCase(), [shape, ...keys] = CALLS[name], how = `${name}(${keys.join(', ')})`;
  const parts = (m[2] || '').trim() ? m[2].split(',') : [];
  if (parts.length !== keys.length) throw new MathError(`Type ${how}: ${keys.map((k) => `${k} is the ${WORD[k]}`).join(', ')}.`);
  const dims = {};
  keys.forEach((k, i) => {
    const e = parseExpr(parts[i]);
    if (letters(e).size) throw new MathError(`Use numbers for the sizes, as in ${callText(shape, defaults(shape))}.`);
    const v = compile(e)(0, 0);
    if (k === 'n' ? !(Number.isInteger(v) && v >= 3 && v <= 8) : !(v > 0 && v <= 1000)) throw new MathError(k === 'n' ? 'The number of sides must be a whole number from 3 to 8.' : `The ${WORD[k]} must be greater than 0 and at most 1000.`);
    dims[k] = +v.toFixed(6);
  });
  return { shape, dims };
}
/** The typed form of a solid, or null for the sliced cone. */
export function callText(shape, dims) { const c = Object.entries(CALLS).find(([, v]) => v[0] === shape); return c ? `${c[0]}(${c[1].slice(1).map((k) => dims[k]).join(', ')})` : null; }
/** Sizes read from a sketch. Any that weren't written get the standard size and are listed in missing. */
export function fromSketch(name, sizes = {}) {
  const c = Object.hasOwn(CALLS, name) ? CALLS[name] : null;
  if (!c) return null;
  const [shape, ...keys] = c, dims = defaults(shape), missing = [];
  for (const k of keys) { const v = sizes?.[k]; if (typeof v === 'number' && (k === 'n' ? Number.isInteger(v) && v >= 3 && v <= 8 : v > 0 && v <= 1000)) dims[k] = v; else missing.push(WORD[k]); }
  return { shape, dims, missing };
}

/** Which curve the plane cuts from a double cone. tilt and side are angles from the horizontal, in degrees. */
export function sectionName({ tilt, side, d }) {
  if (d === 0) return tilt < side ? 'one point' : tilt === side ? 'one line' : 'two intersecting lines';
  return tilt === 0 ? 'circle' : tilt < side ? 'ellipse' : tilt === side ? 'parabola' : 'hyperbola';
}

export function mesh(shape, D) {
  if (SHAPES[shape].form) return { v: [], f: [] };
  const prism = (n, r, h, top = r) => { const t = n === 4 ? TAU / 8 : -TAU / 4 + (n % 2 ? TAU / 2 : TAU / (2 * n)), a = ring(n, r, -h / 2, t); if (!top) { const v = [...a, [0, 0, h / 2]]; return { v, f: [a.map((_, i) => i), ...a.map((_, i) => [i, (i + 1) % n, n])] }; } const b = ring(n, top, h / 2, t); return { v: [...a, ...b], f: [a.map((_, i) => i), a.map((_, i) => n + i), ...a.map((_, i) => [i, (i + 1) % n, n + ((i + 1) % n), n + i])] }; };
  if (shape === 'box' || shape === 'cube') { const [x, y, z] = shape === 'cube' ? [D.s / 2, D.s / 2, D.s / 2] : [D.l / 2, D.w / 2, D.h / 2]; return { v: [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]], f: [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] }; }
  const R = D.s / (2 * Math.sin(Math.PI / D.n));
  if (shape === 'prism') return prism(D.n, R, D.h);
  if (shape === 'pyramid') return prism(D.n, R, D.h, 0);
  if (shape === 'cylinder') return prism(96, D.r, D.h);
  if (shape === 'cone') return prism(96, D.r, D.h, 0);
  return { v: [], f: [] };
}
function sphereFaces(r, M = 28, N = 56) {
  const at = (i, j) => { const a = (Math.PI * i) / M, b = (TAU * j) / N; return [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)]; }, out = [];
  for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const ns = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; out.push({ ns, p: ns.map((v) => v.map((q) => q * r)), n: at(i + 0.5, j + 0.5) }); }
  return out;
}
/** Splits a polygon by the plane n·p = d into its two sides. */
export function split(poly, n, d) {
  const lo = [], hi = [], cut = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length], a = dot(n, p) - d, b = dot(n, q) - d;
    if (a <= 0) lo.push(p);
    if (a >= 0) hi.push(p);
    if (a === 0) cut.push(p);
    if (a * b < 0) { const t = a / (a - b), m = p.map((x, k) => x + (q[k] - x) * t); lo.push(m); hi.push(m); cut.push(m); }
  });
  return { lo, hi, cut };
}

/** The faces of a solid that has only flat faces (or close to it), each one convex. */
export function faces3(like) {
  const { shape, dims, pts } = like;
  if (shape === 'sphere') return sphereFaces(dims.r).map((f) => f.p);
  if (shape === 'part') return partForm(like).faces.map((f) => f.p);
  if (shape !== 'pull') { const M = mesh(shape, dims); return M.f.map((f) => f.map((i) => M.v[i])); }
  const z = dims.h / 2, n = pts.length;
  return [pts.map((q) => [...q, z]), pts.map((q) => [...q, -z]), ...pts.map((q, i) => { const p = pts[(i + 1) % n]; return [[...q, -z], [...p, -z], [...p, z], [...q, z]]; })];
}
/** 3D axes for a solid: where 0 is, in the solid's own directions, and how far each axis runs. A box has a corner at 0, a round solid stands on its middle. */
export function frame3(card) {
  if (card.shape === 'flat' || card.shape === 'fold' || card.shape === 'net' || card.plane) return null;
  const D = card.dims, F = SHAPES[card.shape].form ? form(card) : null, V = card.shape === 'slice' ? [[-3, -3, -2.6], [3, 3, 2.6]] : card.shape === 'sphere' ? [[-D.r, -D.r, -D.r], [D.r, D.r, D.r]] : F ? F.faces.flatMap((f) => f.p) : mesh(card.shape, D).v;
  const lo = [0, 1, 2].map((i) => Math.min(...V.map((p) => p[i]))), hi = [0, 1, 2].map((i) => Math.max(...V.map((p) => p[i]))), corner = card.shape === 'box' || card.shape === 'cube' || (card.shape === 'pull' && card.pts.some((q) => Math.hypot(q[0] - lo[0], q[1] - lo[1]) < 1e-6));
  const o = card.shape === 'sphere' || card.shape === 'slice' ? [0, 0, 0] : corner ? lo : [0, 0, lo[2]], big = Math.max(...hi.map((v, i) => v - lo[i]));
  return { o, V, ends: o.map((v, i) => [Math.min(lo[i] - v - 0.12 * big, -0.2 * big), hi[i] - v + 0.28 * big]) };
}
/** The way a model is turned: which of its own directions point right, up and toward the eye. */
export function basis(card) {
  if (card.turn) { const right = card.turn.slice(0, 3), up = card.turn.slice(3); return { right, up, back: cross(right, up) }; }
  const [th, ph] = card.rot, back = [Math.cos(ph) * Math.cos(th), Math.cos(ph) * Math.sin(th), Math.sin(ph)], right = [-Math.sin(th), Math.cos(th), 0]; return { back, right, up: cross(back, right) };
}
/** Turn the model by an angle around one of its own directions. */
export function turned(card, axis, angle) {
  const { right, up } = basis(card), c = Math.cos(-angle), t = Math.sin(-angle), n = unit(axis), spin = (v) => { const x = cross(n, v), d = dot(n, v) * (1 - c); return v.map((q, i) => q * c + x[i] * t + n[i] * d); };
  const u = unit(spin(right)), w = spin(up), k = dot(u, w); return { turn: [...u, ...unit(w.map((v, i) => v - k * u[i]))] };
}
/** Where the eye is, and how the solid lands on the card. */
export function eye(card, w, h) {
  const { back, right, up } = basis(card), D = card.dims, F = SHAPES[card.shape].form ? form(card) : null;
  const slice = card.shape === 'slice', size = slice ? 3.6 : F ? card.big || F.size : card.shape === 'sphere' ? D.r : Math.max(...mesh(card.shape, D).v.map((p) => Math.hypot(...p)));
  const A = card.show?.axes ? frame3(card) : null, span3 = A ? Math.max(...A.ends.flatMap(([a, b], i) => [a, b].map((t) => Math.hypot(...A.o.map((v, j) => v + (i === j ? t : 0)))))) * 0.9 : 0;
  const S0 = Math.max(span3, slice ? 3.1 : F ? Math.max(size, card.span || 0) * 1.05 : Math.max(size, card.span || 2.5)), half = w, k = (Math.min(half, h) / 2 / (S0 * 1.22)) * (card.zoom || 1);
  return { back, right, up, k, half, F, size, P: (p) => [half / 2 + k * dot(p, right), h / 2 - k * dot(p, up)] };
}
/** Tells whether a corner, or an edge with these two ends, is on a face that is turned to the eye. */
function inSight(like, back) { const { faces, size } = bodyForm(like), front = faces.filter((f) => dot(f.n, back) > 1e-6), on = (f, p) => f.p.some((q) => Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) + Math.abs(q[2] - p[2]) < 1e-4 * size); return (...p) => front.some((f) => p.every((q) => on(f, q))); }
/** The point of a solid under a finger: a corner in front, a point on an edge in front, or a point on the front. */
export function pickPoint(card, [x, y], w, h, reach = 20) {
  const like = standard(card); if (!like) return null;
  const { P, back, right, up, k, half } = eye(card, w, h), F = faces3(like), D = like.dims;
  const near = (p) => { const [a, b] = P(p); return Math.hypot(a - x, b - y); };
  let best = null, cost = reach;
  const take = (p, bonus = 0) => { const d = near(p) - bonus - 0.01 * dot(p, back); if (near(p) < reach && d < cost) { cost = d; best = p; } }, { corners, hearts, lines } = spots(like), see = inSight(like, back); // only what is in front catches a tap, never a dashed edge or a corner behind the solid
  for (const p of [...corners, ...hearts]) if (see(p)) take(p, 9);
  if (best) return best;
  const edge = (a, b) => { const [p, q] = [P(a), P(b)], l = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2, t = l ? clamp(((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / l, 0, 1) : 0; take(a.map((v, i) => v + (b[i] - v) * t)); };
  for (const e of lines) if (see(e.a, e.b)) edge(e.a, e.b);
  if (best) return best;
  const a = (x - half / 2) / k, b = (h / 2 - y) / k, from = right.map((v, i) => v * a + up[i] * b);
  if (like.shape === 'sphere') { const s = D.r ** 2 - a * a - b * b; return s >= 0 ? from.map((v, i) => v + back[i] * Math.sqrt(s)) : null; }
  let top = -Infinity;
  for (const f of F) { const n = unit(cross(sub(f[1], f[0]), sub(f[2], f[0]))), s = dot(n, back); if (Math.abs(s) < 1e-6) continue; const t = dot(n, sub(f[0], from)) / s, p = from.map((v, i) => v + back[i] * t); if (t > top && f.every((q, i) => dot(cross(sub(f[(i + 1) % f.length], q), sub(p, q)), n) >= -1e-9)) { top = t; best = p; } }
  return best;
}
export const one = (v) => String(+(+v).toFixed(1)); // numbers on shapes: at most one decimal
const texOf = (s) => s.replace('θ', '\\theta').replace('°', '^\\circ'); // something written on a sketch
const degrees = (v) => `${one(v)}^\\circ`;
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Angles written just inside each corner, with a small arc. pts are on the card. */
const cornerMarks = (g, labels, pts, deg, c, tags = {}) => pts.forEach((p, i) => {
  const own = tags[`a${i}`]; if (!own && pts.some((_, j) => /^\d/.test(tags[`a${j}`] || ''))) return; // written angles that can't be true together are shown alone
  const a = pts[(i + 1) % pts.length], b = pts[(i + pts.length - 1) % pts.length], t1 = Math.atan2(a[1] - p[1], a[0] - p[0]), t2 = Math.atan2(b[1] - p[1], b[0] - p[0]), u = Math.cos(t1) + Math.cos(t2), v = Math.sin(t1) + Math.sin(t2), l = Math.hypot(u, v) || 1, bent = deg[i] > 180 ? -1 : 1, s = [(u / l) * bent, (v / l) * bent], R = 15;
  if (Math.abs(deg[i] - 90) < 1e-6 && !own) { const x = [Math.cos(t1) * 11, Math.sin(t1) * 11], y = [Math.cos(t2) * 11, Math.sin(t2) * 11]; g.beginPath(); g.moveTo(p[0] + x[0], p[1] + x[1]); g.lineTo(p[0] + x[0] + y[0], p[1] + x[1] + y[1]); g.lineTo(p[0] + y[0], p[1] + y[1]); } else { g.beginPath(); g.arc(p[0], p[1], R, t1, t2, true); }
  g.strokeStyle = c; g.lineWidth = 1.8; g.stroke();
  const far = R + 7 + 8 / Math.max(0.3, Math.sin((Math.min(deg[i], 360 - deg[i]) * Math.PI) / 360)); labels.push({ tex: own ? texOf(own) : degrees(deg[i]), c, tiny: true, at: [far, far + 12, -20].map((d) => [p[0] + s[0] * d, p[1] + s[1] * d, 0.5, 0.5]) });
});
/**
 * What a flat piece shows, worked out from what it came from: { pts, round, what }, or null when there is nothing to show.
 * sec: the cut of a solid. face: one face of a solid. side: one part of a flat shape that was cut by a line.
 */
export function derive(c, from) {
  if (c.side !== undefined) { const q = from?.shape === 'flat' && cutFlat(from, from.line)?.[c.side]; return q ? { pts: q.pts, round: q.round } : null; }
  const cut = !from ? null : c.face !== undefined ? faceFlat(from, c.face) : from.cut?.length === 3 ? section(from, from.cut) : null; return cut && { pts: centered(cut.flat).pts, round: cut.round, what: cut.name };
}
/** The card for a cut or a face that is pulled out of a solid, at the size it has there. k: pixels for one unit. */
export function cutCard(from, k, face) { const c = { type: 'solid', shape: 'flat', of: from.id, ...(face !== undefined ? { face } : { sec: true }) }, q = derive(c, from); if (!q) return null; const { x: _, y: __, ...p } = place({ ...c, ...q, scaled: true, show: { corners: false, sides: false, deg: true } }, [0, 0], k); return p; }
/** The card for one side of a flat shape that was cut by a line. */
export function halfCard(from, k, side) { const c = { type: 'solid', shape: 'flat', of: from.id, side }, q = derive(c, from); if (!q) return null; const { x: _, y: __, ...p } = place({ ...c, ...q, scaled: !!from.scaled, show: from.scaled ? {} : { corners: false, sides: false } }, [0, 0], k, from.turn ? [...from.turn, 0, 0, 1] : null); return p; }
/** The same for the part of a solid on one side of its cut. */
export function partCard(from, k, side) { const p = { type: 'solid', shape: 'part', of: from.id, side, ...partOf(from), dims: {}, rot: from.rot, ...(from.turn && { turn: from.turn }), zoom: 1 }, w = Math.round(2 * 1.22 * 1.05 * partForm(p).size * k); return { ...p, w, h: w }; }
/** What is under a finger: { cut, face, side }. cut: the cut itself is there. face and side: the surface in front. */
export function areaAt(card, [x, y], w, h) {
  const { P, back } = eye(card, w, h), holds = (p) => inside([x, y], p.map(P)); if (card.shape === 'flat') { const q = cutFlat(card, card.line), l = q && ['+', '-'].find((k) => holds(q[k].pts.map((p) => [p[0] + q[k].mid[0], p[1] + q[k].mid[1], 0]))); return { cut: false, side: l || undefined }; }
  const cut = card.cut?.length === 3 ? section(card, card.cut) : null, key = areas(card).find((f) => dot(f.n, back) > 1e-6 && holds(f.p))?.key;
  return { cut: !!cut && holds(cut.ring), face: key?.slice(0, -1), side: key?.slice(-1) };
}
/** The corner of a solid under a finger, as its place in cornersOf, or -1. Only corners in front count. */
export function cornerNear(card, [x, y], w, h, reach) { const like = standard(card); if (!like) return -1; const { P, back, size } = eye(card, w, h), see = inSight(like, back); let best = -1, near = reach; cornersOf(like).forEach((c, i) => { if (!see(c.p)) return; const [a, b] = P(c.p), d = Math.hypot(a - x, b - y); if (d < reach && d - (2 * dot(c.p, back)) / size < near) { near = d - (2 * dot(c.p, back)) / size; best = i; } }); return best; }
/** Where on its solid a piece came from, in the solid's card. */
export function anchor(from, piece) {
  const { P, back } = eye(from, from.w, from.h), mean = (l) => [0, 1, 2].map((i) => l.reduce((t, q) => t + q[i], 0) / l.length);
  if (piece.shape === 'part') return P(partForm(piece).middle);
  if (piece.side !== undefined) { const q = cutFlat(from, from.line)?.[piece.side]; return q ? P([...q.mid, 0]) : null; }
  if (piece.face === undefined) { const c = from.cut?.length === 3 && section(from, from.cut); return c ? P(mean(c.ring)) : null; }
  const all = areas(from).filter((f) => f.key.slice(0, -1) === piece.face), front = all.filter((f) => dot(f.n, back) > 0), l = (piece.face === 's' && front.length ? front : all).flatMap((f) => f.p); return l.length ? P(mean(l)) : null;
}

/** The outline of a piece as it looks on its card, from the shape itself and not its card's box. */
export function outline(piece) { const { P, F } = eye(piece, piece.w, piece.h); if (piece.shape === 'flat') return piece.pts.map((q) => P([...q, 0])); return convexHull((F ? F.faces.flatMap((f) => f.p) : faces3(standard(piece) || { shape: 'sphere', dims: { r: 1 } }).flat()).map(P)); }
/** An arrow from a solid to a piece of it, on the board: { a, b }, where b is just outside the piece. null when they overlap. */
export function link(from, piece, head = 58) {
  const m = anchor(from, piece), o = m && outline(piece); if (!o || o.length < 3) return null; const a = [from.x + m[0], from.y + head + m[1]], F = o.map((q) => [piece.x + q[0], piece.y + head + q[1]]);
  if (inside(a, F)) return null; const c = [0, 1].map((i) => (Math.min(...F.map((q) => q[i])) + Math.max(...F.map((q) => q[i]))) / 2), d = [c[0] - a[0], c[1] - a[1]], l = Math.hypot(...d); let t = Infinity;
  F.forEach((p, i) => { const q = F[(i + 1) % F.length], e = [q[0] - p[0], q[1] - p[1]], k = d[0] * e[1] - d[1] * e[0]; if (Math.abs(k) < 1e-9) return; const u = ((p[0] - a[0]) * e[1] - (p[1] - a[1]) * e[0]) / k, v = ((p[0] - a[0]) * d[1] - (p[1] - a[1]) * d[0]) / k; if (u > 0 && v >= 0 && v <= 1) t = Math.min(t, u); });
  if (!Number.isFinite(t)) t = 1; const s = t * l - 5; return s < 14 ? null : { a, b: [a[0] + (d[0] / l) * s, a[1] + (d[1] / l) * s] };
}

const measuresOf = (c) => measures(standard(c));
let pad = null;
/** What was revealed in the Solve list, drawn on the shape: lines with their length, and sections as a colored outline. */
function drawSolved(g, card, T, w, h, o) {
  const { P } = eye(card, w, h), list = solutions(card).filter((q) => card.solved.includes(q.k)), path = (pts, close) => { g.beginPath(); pts.forEach((p, i) => { const [x, y] = P(p); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); if (close) g.closePath(); };
  const hues = huesFor(card, T, card.shape === 'flat' && !card.round ? names(card.pts, card.tags).sides : []); o.notes.push(...list.map((q) => `${q.name}: $${paint(shown(q.v), hues)}$`));
  g.save(); g.lineCap = g.lineJoin = 'round'; list.forEach((q, i) => {
    const c = T.fills[i % T.fills.length], tex = shown(q.v).split(' \\approx')[0]; g.strokeStyle = g.fillStyle = c;
    if (q.ring) { path(q.ring, true); if (!q.edge) { g.globalAlpha = 0.28; g.fill(); g.globalAlpha = 1; } g.lineWidth = 3.5; g.stroke(); }
    for (const l of q.lines || []) { path(l); g.lineWidth = 3.5; g.stroke(); for (const p of l) { const [x, y] = P(p); g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); } o.labels.push({ tex, c, line: l.map(P), out: P([0, 0, 0]) }); }
  }); g.restore(); return o;
}
export function drawSolid(g, card, T, w, h, px = 1) { const o = drawModel(g, card, T, w, h, px); return card.solved?.length ? drawSolved(g, card, T, w, h, o) : o; }
function drawModel(g, card, T, w, h, px) {
  const D = card.dims, notes = [], labels = [], cam = eye(card, w, h), { back, right, up, k, half, P } = cam, th = Math.atan2(back[1], back[0]);
  const slice = card.shape === 'slice', M = mesh(card.shape, D), H = 2.6;
  const light = unit([0.45, -0.35, 0.8]);
  const line = (pts, c, lw, dash = []) => { g.beginPath(); pts.forEach((p, i) => { const [x, y] = P(p); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.strokeStyle = c; g.lineWidth = lw; g.lineCap = g.lineJoin = 'round'; g.setLineDash(dash); g.stroke(); g.setLineDash([]); };
  g.clearRect(0, 0, w, h); // see-through, so the board shows behind it

  // 3D axes: all of them first, seen through the glass, then the parts in front of the solid once more on top
  const A3 = card.show?.axes ? frame3(card) : null, along3 = (i, t) => A3.o.map((v, j) => v + (i === j ? t : 0));
  const axes3 = (top) => {
    if (!A3) return;
    const shell = !top || card.shape === 'slice' ? [] : (cam.F ? cam.F.faces.map((f) => f.p) : card.shape === 'sphere' ? [] : M.f.map((f) => f.map((j) => M.v[j]))).map((p) => { const n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))), s = dot(n, back), q = p.map((v) => [dot(v, right), dot(v, up)]); return { p, n, s, q }; }).filter((f) => Math.abs(f.s) > 1e-6);
    const covered = (m) => { if (card.shape === 'slice') return true; const x = dot(m, right), y = dot(m, up); if (card.shape === 'sphere') { const s = D.r ** 2 - x * x - y * y; return s > 0 && dot(m, back) < Math.sqrt(s) - 1e-6; } return shell.some(({ p, n, s, q }) => { if (dot(n, sub(p[0], m)) / s < 1e-3 * cam.size) return false; let sign = 0; return q.every((a, j) => { const b = q[(j + 1) % q.length], c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (Math.abs(c) < 1e-12) return true; if (!sign) sign = Math.sign(c); return Math.sign(c) === sign; }); }); };
    A3.ends.forEach(([a, b], i) => {
      const N = 36, at = (j) => along3(i, a + ((b - a) * j) / N); let run = [];
      if (!top) line([at(0), at(N)], T.axis, 2.2); else { for (let j = 0; j < N; j++) { if (covered(along3(i, a + ((b - a) * (j + 0.5)) / N))) { if (run.length) line(run, T.axis, 2.2); run = []; } else run.push(...(run.length ? [at(j + 1)] : [at(j), at(j + 1)])); } if (run.length) line(run, T.axis, 2.2); }
      if (!top) return; const [p, q] = [P(along3(i, a)), P(along3(i, b))], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 12) return; const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
      g.beginPath(); g.moveTo(...q); g.lineTo(q[0] - 13 * u[0] - 5.5 * u[1], q[1] - 13 * u[1] + 5.5 * u[0]); g.lineTo(q[0] - 13 * u[0] + 5.5 * u[1], q[1] - 13 * u[1] - 5.5 * u[0]); g.fillStyle = T.axis; g.fill(); labels.push({ tex: 'xyz'[i], c: T.axis, at: [[q[0] + 13 * u[0], q[1] + 13 * u[1], 0.5, 0.5], [q[0] - 15 * u[1], q[1] + 15 * u[0], 0.5, 0.5]] });
      const per = l / (b - a); let s = 1; for (const z of [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500]) { s = z; if (z * per >= 26) break; }
      for (let n = Math.ceil(a / s); n * s < b - 0.05 * (b - a); n++) if (n > 0 || (n && -a > b / 2)) { const [x, y] = P(along3(i, n * s)); g.beginPath(); g.moveTo(x - 4.5 * u[1], y + 4.5 * u[0]); g.lineTo(x + 4.5 * u[1], y - 4.5 * u[0]); g.strokeStyle = T.axis; g.lineWidth = 1.8; g.stroke(); labels.push({ text: String(+(n * s).toFixed(1)).replace('-', '−'), tiny: true, drop: true, c: T.axis, at: [[x - 14 * u[1], y + 14 * u[0], 0.5, 0.5], [x + 14 * u[1], y - 14 * u[0], 0.5, 0.5]] }); }
    });
    if (!top || !card.show?.coords) return;
    const seen = new Set(), spots = card.shape === 'sphere' || card.shape === 'slice' ? [[0, 0, 0]] : card.shape === 'cone' ? [[0, 0, D.h / 2]] : card.shape === 'cylinder' ? [[0, 0, D.h / 2]] : cam.F ? (card.shape === 'spin' ? [[0, 0, cam.F.H / 2]] : card.round ? [[0, 0, D.h / 2]] : card.pts.flatMap((q) => [[...q, D.h / 2], [...q, -D.h / 2]])) : M.v;
    for (const p of spots) { const n = p.map((v, i) => String(+(v - A3.o[i]).toFixed(1) + 0).replace('-', '−')), key = n.join(); if (seen.has(key)) continue; seen.add(key); const [x, y] = P(p); g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fillStyle = T.fold; g.fill(); const u = Math.sign(x - half / 2) || 1, v = Math.sign(y - h / 2) || 1; labels.push({ tex: `(${n.join(',\\, ').replace(/−/g, '-')})`, c: T.fold, small: true, at: [[x + 9 * u, y + 8 * v, u > 0 ? 0 : 1, v > 0 ? 0 : 1], [x + 9 * u, y - 8 * v, u > 0 ? 0 : 1, v > 0 ? 1 : 0], [x - 9 * u, y + 8 * v, u > 0 ? 1 : 0, v > 0 ? 0 : 1]] }); }
  };

  // A group of faces is painted solid on a spare canvas, then laid down see-through, so no seams show.
  const layer = (faces, rgb, alpha) => {
    if (!faces.length) return;
    const W0 = Math.ceil(w * px), H0 = Math.ceil(h * px), glass = glassLayer(faces, { rgb, alpha, back, right, up, light, k, w, h, W: W0, H: H0 });
    if (glass) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(glass, 0, 0, W0, H0, ((half - w) / 2) * px, 0, W0, H0); g.restore(); return; }
    pad ||= document.createElement('canvas');
    const W = Math.ceil(w * px), Hh = Math.ceil(h * px);
    if (pad.width !== W || pad.height !== Hh) { pad.width = W; pad.height = Hh; }
    const q = pad.getContext('2d');
    q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, W, Hh); q.setTransform(px, 0, 0, px, 0, 0); q.lineJoin = 'round'; q.lineWidth = 1;
    for (const { p, n } of faces) {
      if (p.length < 3) continue;
      const lit = 0.62 + 0.38 * Math.abs(dot(n, light)), c = `rgb(${rgb.map((v) => Math.round(v * lit)).join()})`;
      q.beginPath(); p.forEach((s, i) => { const [x, y] = P(s); if (i) q.lineTo(x, y); else q.moveTo(x, y); }); q.closePath(); q.fillStyle = q.strokeStyle = c; q.fill(); q.stroke();
    }
    g.save(); g.globalAlpha = alpha; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(pad, 0, 0); g.restore();
  };
  const c0 = P([0, 0, 0]);
  const tag = (p, tex, away = c0, c = T.line) => { const [x, y] = P(p), a = Math.atan2(y - away[1], x - away[0]); labels.push({ tex, c, at: [0, 0.6, -0.6, 1.2, -1.2, Math.PI].map((t) => { const u = Math.cos(a + t), s = Math.sin(a + t); return [x + 11 * u, y + 11 * s, 0.5 - 0.5 * u, 0.5 - 0.5 * s]; }) }); };
  /** A measurement that runs along the line it belongs to. key: which slider it opens. */
  const along = (p, q, tex, key, c = T.section, out = c0) => labels.push({ tex, c, key, line: [P(p), P(q)], out });
  const hues = T.vars ? huesFor(card, T, card.shape === 'flat' && !card.round && !card.scaled ? names(card.pts, card.tags).sides : []) : {}, hue = (k, d = T.section) => hues[letterOf(card, k)] || d;
  const val = (name, v) => card.tags?.[name] ? texOf(card.tags[name]) : `${name} = ${String(+(+v).toFixed(6))}`;
  const named = card.show?.dims !== false;

  // a cut through three points, shown inside the solid. The same shape laid flat is a card of its own
  const cut = card.cut?.length === 3 ? section(card, card.cut) : null;
  const painted = card.out?.length ? areas(card) : [];
  /** The parts and faces that were filled, so they can be dragged out. Each goes down as one path, so no seams show. A filled face keeps its own color. */
  const fillAreas = (front) => { for (const m of painted.length ? card.out : []) {
    const part = m.length === 1, list = painted.filter((f) => (part ? f.key.endsWith(m) && !card.out.includes(`f${f.key.slice(0, -1)}`) : f.key.slice(0, -1) === m.slice(1)) && dot(f.n, back) > 0 === front); if (!list.length) continue;
    g.beginPath(); for (const { p, n } of list) { const q = p.map(P), turn = dot(cross(sub(p[1], p[0]), sub(p[2], p[0])), n) < 0; (turn ? q.reverse() : q).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); } g.globalAlpha = part ? 0.42 : front ? 0.5 : 0.3; g.fillStyle = T.fills[(card.tints?.[m] ?? (part ? 1 : 0)) % T.fills.length]; g.fill('nonzero'); g.globalAlpha = 1;
  } };
  const cutFill = () => { fillAreas(false); if (cut) { layer([{ p: cut.ring, n: [0, 0, 1] }], T.plane, 0.75); line([...cut.ring, cut.ring[0]], T.section, 3.5); } };
  const cutTop = () => {
    fillAreas(true);
    if (cut) { g.globalAlpha = 0.55; line([...cut.ring, cut.ring[0]], T.section, 3.5); g.globalAlpha = 1; }
    if (card.dots) { const see = inSight(standard(card), back); cornersOf(standard(card)).forEach((c, i) => { if (!see(c.p)) return; const [x, y] = P(c.p), lit = card.dots.includes(i); g.beginPath(); g.arc(x, y, lit ? 8 : 5.5, 0, 7); g.fillStyle = lit ? T.section : T.bg; g.fill(); g.lineWidth = 2.5; g.strokeStyle = T.section; g.stroke(); }); }
    if (card.live) for (const p of card.cut || []) { const [x, y] = P(p); g.beginPath(); g.arc(x, y, 7, 0, 7); g.fillStyle = T.bg; g.fill(); g.lineWidth = 3.5; g.strokeStyle = T.section; g.stroke(); }
    if (card.cut?.length !== 3) return;
    if (!cut) { notes.push('This plane only touches the solid. Move one of the points.'); return; }
    if (card.show?.name) notes.push(`Cross-section: ${cut.name}`);
  };

  axes3(false);
  if (cam.F) {
    const colorOf = (c) => (c.sec ? T.plane : c.tint !== undefined || (c.shape === 'part' && c.of !== undefined) ? rgbOf(T.fills[(c.tint ?? 1) % T.fills.length]) : T.solid), F = cam.F, glass = card.shape === 'part' || card.shape === 'flat' ? colorOf(card) : T.solid, folded = card.shape === 'fold' || card.shape === 'flat', tint = rgbOf(T.fold), group = (n) => F.faces.filter((f) => (f.group || 0) === n);
    if (folded) {
      const deep = (l) => l.reduce((s, f) => s + dot(f.p[0], back) + dot(f.p[1], back) + dot(f.p[2], back), 0) / (l.length || 1), l = [[group(0), glass], [group(1), tint]].sort((a, b) => deep(a[0]) - deep(b[0]));
      l.forEach(([f, c]) => layer(f, c, 0.6));
    } else if (card.shape === 'joined') { const hues = card.parts.map((q) => colorOf(q.own)); for (const front of card.plane ? [true] : [false, true]) for (const h of new Set(hues.map(String))) layer(F.faces.filter((f) => String(hues[f.piece]) === h && dot(f.n, back) >= 0 === front), h.split(',').map(Number), card.plane ? 0.6 : front ? 0.42 : 0.4); }
    else { layer(F.faces.filter((f) => !f.group && dot(f.n, back) < 0), glass, 0.4); cutFill(); if (F.axis) line(F.axis, T.section, 2.5, [9, 7]); layer(group(1), tint, 0.6); layer(F.faces.filter((f) => !f.group && dot(f.n, back) >= 0), glass, 0.42); }
    // edges: a piece is dashed when some face is in front of it
    const flatF = F.faces.map((f) => { const p = f.p.map((q) => [dot(q, right), dot(q, up)]), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), s = dot(f.n, back); return { p, s, f, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; }).filter((q) => Math.abs(q.s) > 1e-4);
    const covered = (m) => { const x = dot(m, right), y = dot(m, up); return flatF.some(({ p, s, f, box }) => { if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) return false; if (dot(f.n, sub(f.p[0], m)) / s < 0.012 * cam.size) return false; let sign = 0; return p.every((q, i) => { const e = p[(i + 1) % p.length], c = (e[0] - q[0]) * (y - q[1]) - (e[1] - q[1]) * (x - q[0]); if (Math.abs(c) < 1e-12) return true; if (!sign) sign = Math.sign(c); return Math.sign(c) === sign; }); }); };
    const runs = []; const same = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-9;
    for (const { a, b, A, B } of F.edges) {
      if (A !== undefined && B !== undefined && dot(F.faces[A].n, back) >= 0 === dot(F.faces[B].n, back) >= 0) continue;
      const [p, q] = [P(a), P(b)], n = clamp(Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 12), 1, 40);
      for (let i = 0; i < n; i++) { const at = (t) => a.map((v, j) => v + (b[j] - v) * t), u = at(i / n), v = at((i + 1) / n), dim = covered(at((i + 0.5) / n)), l = runs[runs.length - 1], old = l && l.dim === dim && same(l.pts[l.pts.length - 1], u) ? l : runs.find((z) => z.dim === dim && same(z.pts[z.pts.length - 1], u)); if (old) old.pts.push(v); else runs.push({ dim, pts: [u, v] }); }
    }
    runs.filter((q) => q.dim).forEach((q) => line(q.pts, T.line, 1.8, [8, 7])); runs.filter((q) => !q.dim).forEach((q) => line(q.pts, T.line, 2.8));
    const show = card.scaled && named;
    if (card.shape === 'flat') {
      const two = card.line?.length === 2 ? cutFlat(card, card.line) : null;
      if (two) { for (const m of card.out || []) { const q = two[m]; if (!q) continue; g.beginPath(); q.pts.forEach((p, i) => { const [x, y] = P([p[0] + q.mid[0], p[1] + q.mid[1], 0]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.globalAlpha = 0.55; g.fillStyle = T.fills[(card.tints?.[m] ?? 1) % T.fills.length]; g.fill(); g.globalAlpha = 1; } }
      if (card.line?.length === 2) { line(card.line.map((q) => [...q, 0]), T.section, 3.5); if (card.live) for (const p of card.line) { const [x, y] = P([...p, 0]); g.beginPath(); g.arc(x, y, 7, 0, 7); g.fillStyle = T.bg; g.fill(); g.lineWidth = 3.5; g.strokeStyle = T.section; g.stroke(); } }
      if (card.show?.name) notes.push(`${card.face !== undefined ? 'Face' : card.sec ? 'Cross-section' : 'Shape'}: ${card.of !== undefined && card.what ? card.what : nameOf(card).toLowerCase()}`);
      const arc = card.round === 'arc' && card.scaled && card.show?.sides !== false ? circleOf(card.pts) : null, tip = arc && card.pts.find((q, i) => Math.hypot(q[0] - card.pts[(i + 1) % card.pts.length][0], q[1] - card.pts[(i + 1) % card.pts.length][1]) > 0.3 * arc.r && Math.abs(Math.hypot(q[0] - arc.c[0], q[1] - arc.c[1]) - arc.r) < 0.01 * arc.r);
      if (tip && card.pts.some((q, i) => { const a = [q[0] - arc.c[0], q[1] - arc.c[1]], z = card.pts[(i + 1) % card.pts.length], b = [z[0] - arc.c[0], z[1] - arc.c[1]]; return Math.abs(a[0] * b[1] - a[1] * b[0]) < 0.01 * arc.r ** 2 && a[0] * b[0] + a[1] * b[1] < 0.01 * arc.r ** 2; })) { line([[...arc.c, 0], [...tip, 0]], T.section, 2.5); along([...arc.c, 0], [...tip, 0], `r = ${one(arc.r)}`, 'side:0', T.section, P([...card.pts.reduce((t, q) => [t[0] + q[0] / card.pts.length, t[1] + q[1] / card.pts.length], [0, 0]), 0])); }
      if (card.way !== undefined && !card.folded) { const l = foldLine(card.pts, card.way, card.at ?? 0.5), e = part(card.pts, l.o, l.e).ends; if (e) line(e.map((q, i) => [q[0] + l.e[0] * (i ? 1 : -1) * cam.size * 0.16, q[1] + l.e[1] * (i ? 1 : -1) * cam.size * 0.16, 0]), T.section, 2.5, [9, 7]); }
      const R = Math.hypot(...card.pts[0]), on3 = (q) => [...q, 0], see = (n) => card.show?.[n] !== false;
      if (card.round === true) { if (see('sides')) { line([[0, 0, 0], [R, 0, 0]], hue('r'), 2.5); along([0, 0, 0], [R, 0, 0], card.tags?.r ? texOf(card.tags.r) : card.scaled ? `r = ${one(R)}` : 'r', 'side:0', hue('r'), [c0[0] + 1, c0[1] + 60]); } } else if (!card.round) {
        const n = card.pts.length, L = names(card.pts, card.tags), S = sides(card.pts), m = P([...card.pts.reduce((t, q) => [t[0] + q[0] / n, t[1] + q[1] / n], [0, 0]), 0]);
        if (card.show?.deg) cornerMarks(g, labels, card.pts.map((q) => P(on3(q))), angles(card.pts), T.section, card.tags);
        if (see('sides')) S.forEach((v, i) => along(on3(card.pts[i]), on3(card.pts[(i + 1) % n]), card.tags?.[`s${i}`] ? texOf(card.tags[`s${i}`]) : card.scaled ? one(v) : L.sides[i], `side:${i}`, hues[(card.tags?.[`s${i}`] || (card.scaled ? '' : L.sides[i]) || '')[0]] || T.line, m));
        if (see('corners')) card.pts.forEach((q, i) => { const [x, y] = P(on3(q)), a = P(on3(card.pts[(i + 1) % n])), b = P(on3(card.pts[(i + n - 1) % n])), u = unit([a[0] - x, a[1] - y, 0]), v = unit([b[0] - x, b[1] - y, 0]), s = unit([-(u[0] + v[0]), -(u[1] + v[1]), 0]); g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fillStyle = T.line; g.fill(); labels.push({ tex: L.corners[i], c: T.line, at: [[x + s[0] * 16, y + s[1] * 16, 0.5, 0.5]] }); });
      }
    }
    if (card.shape === 'fold') { if (F.line) line(F.line, T.section, 2.5, [9, 7]); if (D.angle > 0 && D.angle < 180) line(F.arc, T.section, 3); tag(F.arc[12], degrees(D.angle), P(mid(F.arc[0], F.arc[24]).map((v, i) => 2 * v - F.arc[12][i])), T.section); }
    if (card.shape === 'pull' && show) { const q = card.pts.reduce((m, p) => (P([...p, 0])[0] < P([...m, 0])[0] ? p : m)); along([...q, -D.h / 2], [...q, D.h / 2], `h = ${one(D.h)}`, 'h', hue('h')); if (card.round === true) { line([[0, 0, D.h / 2], [cam.size ? Math.hypot(...card.pts[0]) : 0, 0, D.h / 2]], T.section, 3); along([0, 0, D.h / 2], [Math.hypot(...card.pts[0]), 0, D.h / 2], `r = ${one(Math.hypot(...card.pts[0]))}`, null); } }
    if (card.shape === 'spin' && show && D.turn >= 360) {
      const nm = spinName(card.pts, card.round, axisOf(card)), z = F.H / 2;
      if (nm === 'Cone' || nm === 'Cylinder' || nm === 'Sphere') { const e = [F.R * Math.cos(th + 1.15), F.R * Math.sin(th + 1.15), nm === 'Sphere' ? 0 : -z], o = [0, 0, e[2]]; line([o, e], T.section, 3); along(o, e, `r = ${one(F.R)}`, null); if (nm !== 'Sphere') along([0, 0, -z], [0, 0, z], `h = ${one(F.H)}`, null, T.section, [c0[0] + 60, c0[1]]); }
    }
    if (card.shape === 'part' && card.of === undefined && named) for (const z of Object.values(measured(standard(card)).reduce((o, q) => { const at = (e) => (e.b ? dot(mid(e.a, e.b), back) - 0.6 * dot(mid(e.a, e.b), up) - (e.k === 'h' ? 0.8 * dot(mid(e.a, e.b), right) : 0) : 0); if (!o[q.k] || at(q) > at(o[q.k])) o[q.k] = q; return o; }, {}))) { const b = z.b || z.all.reduce((m, q) => (dot(q, back) + 0.4 * dot(q, right) > dot(m, back) + 0.4 * dot(m, right) ? q : m)); if (z.k === 'r' || z.b === undefined || 'r' in measuresOf(card)) line([z.a, b], hue(z.k), 3); along(z.a, b, card.tags?.[z.k] ? texOf(card.tags[z.k]) : `${z.k} = ${one(z.v)}`, z.k, hue(z.k)); }
    cutTop();
    axes3(true); return { labels, notes, avoid: [] };
  }

  if (slice) {
    const t = (D.tilt * Math.PI) / 180, s = (D.side * Math.PI) / 180, R = H / Math.tan(s), n = [Math.sin(t), 0, Math.cos(t)], N = 144;
    const Rm = Math.min(R, 3.1), Hm = Rm * Math.tan(s); // keep a wide cone inside the picture
    const parts = { up: { lo: [], hi: [] }, down: { lo: [], hi: [] } }, cuts = [];
    for (const [key, z] of [['up', 1], ['down', -1]]) {
      const rim = ring(N, Rm, z * Hm);
      rim.forEach((p, i) => {
        const a = (TAU * (i + 0.5)) / N, nn = [Math.sin(s) * Math.cos(a), Math.sin(s) * Math.sin(a), -z * Math.cos(s)], c = split([[0, 0, 0], p, rim[(i + 1) % N]], n, D.d);
        if (c.lo.length > 2) parts[key].lo.push({ p: c.lo, n: nn }); if (c.hi.length > 2) parts[key].hi.push({ p: c.hi, n: nn });
        if (c.cut.length === 2) cuts.push(c.cut);
      });
    }
    // the plane, trimmed to the picture
    const o = n.map((x) => x * D.d), e = [Math.cos(t), 0, -Math.sin(t)], L = 9, W = Rm * 1.12;
    let sheet = [[-L, -W], [L, -W], [L, W], [-L, W]].map(([a, b]) => o.map((x, i) => x + a * e[i] + (i === 1 ? b : 0)));
    for (const [m, lim] of [[[0, 0, 1], Hm * 1.08], [[0, 0, -1], Hm * 1.08], [[1, 0, 0], Rm * 1.2], [[-1, 0, 0], Rm * 1.2]]) sheet = split(sheet, m, lim).lo;
    const near = dot(n, back) >= 0 ? 'hi' : 'lo', far = near === 'hi' ? 'lo' : 'hi', order = back[2] >= 0 ? ['down', 'up'] : ['up', 'down'];
    const side = (which) => order.forEach((key) => { const f = parts[key][which]; layer(f.filter((q) => dot(q.n, back) < 0), T.solid, 0.45); layer(f.filter((q) => dot(q.n, back) >= 0), T.solid, 0.5); });
    side(far);
    if (sheet.length > 2) { layer([{ p: sheet, n }], T.plane, 0.5); line([...sheet, sheet[0]], T.line, 1.6); }
    side(near);
    for (const z of [1, -1]) {
      const rim = ring(N, Rm, z * Hm); line([...rim, rim[0]], T.line, 2);
      const f = rim.map((_, i) => { const a = (TAU * (i + 0.5)) / N; return dot([Math.sin(s) * Math.cos(a), Math.sin(s) * Math.sin(a), -z * Math.cos(s)], back) >= 0; });
      rim.forEach((p, i) => { if (f[i] !== f[(i + N - 1) % N]) line([[0, 0, 0], p], T.line, 2); });
    }
    g.lineCap = 'round'; cuts.forEach((c) => line(c, T.section, 5));
    if (D.d === 0 && D.tilt < D.side) { const [x, y] = P([0, 0, 0]); g.beginPath(); g.arc(x, y, 7, 0, 7); g.fillStyle = T.section; g.fill(); }
    if (D.d === 0 && D.tilt === D.side) { const q = [Rm, 0, -Hm]; line([q, q.map((x) => -x)], T.section, 5); }
    if (D.d > 0 && !cuts.length) notes.push('The cut is beyond the part of the cone that is drawn. Make the distance smaller.');
    if (card.show?.name) {
      const why = D.tilt === 0 ? 'The plane is horizontal.' : `The plane tilts $${D.tilt}^\\circ$ and the cone's side rises $${D.side}^\\circ$, so the plane is ${D.tilt < D.side ? 'less steep than' : D.tilt === D.side ? 'parallel to' : 'steeper than'} the side.`;
      const nm = sectionName(D); notes.push(card.quiet ? `Cross-section: ${nm}` : `Cross-section: ${nm}. ${why}${D.d === 0 ? ' The plane passes through the tip.' : ''}`);
      if (!card.quiet && nm !== 'circle' && D.d) notes.push('The double cone continues forever. Only part of it is drawn.');
    }
    axes3(true); return { labels, notes, avoid: [] };
  }

  if (card.shape === 'sphere') {
    const r = D.r * k, [x, y] = c0, [lx, ly] = [dot(light, right), -dot(light, up)], G = g.createRadialGradient(x + lx * r * 0.6, y + ly * r * 0.6, r * 0.05, x, y, r * 1.15), col = (m) => `rgba(${T.solid.map((v) => Math.round(clamp(v * m, 0, 255))).join()},0.62)`;
    G.addColorStop(0, col(1.35)); G.addColorStop(1, col(0.75));
    const ball = sphereFaces(D.r), glassy = !!glassLayer([], {});
    if (cut) layer(ball.filter((f) => dot(f.n, back) < 0), T.solid, 0.4); cutFill();
    if (glassy) layer(ball.filter((f) => dot(f.n, back) >= -0.12), T.solid, cut ? 0.4 : 0.6);
    g.beginPath(); g.arc(x, y, r, 0, TAU); if (!glassy && !cut) { g.fillStyle = G; g.fill(); } g.strokeStyle = T.line; g.lineWidth = 2.8; g.stroke();
    // equator: the near half solid, the far half dashed
    const half = (a) => Array.from({ length: 61 }, (_, i) => { const u = th + a + (Math.PI * i) / 60; return [D.r * Math.cos(u), D.r * Math.sin(u), 0]; });
    line(half(-Math.PI / 2), T.line, 2.2); line(half(Math.PI / 2), T.line, 2, [8, 7]);
    const e = [D.r * Math.cos(th + 1.1), D.r * Math.sin(th + 1.1), 0]; line([[0, 0, 0], e], hue('r'), 3.5);
    g.beginPath(); g.arc(x, y, 5, 0, 7); g.fillStyle = hue('r'); g.fill();
    if (named) along([0, 0, 0], e, val('r', D.r), 'r', hue('r'), [c0[0], c0[1] + 60]);
    cutTop();
    axes3(true); return { labels, notes, avoid: [] };
  }

  const c = M.v.reduce((a, p) => a.map((x, i) => x + p[i] / M.v.length), [0, 0, 0]);
  const F = M.f.map((ids) => { const p = ids.map((i) => M.v[i]); let n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))); if (dot(n, sub(p[0], c)) < 0) n = n.map((x) => -x); return { ids, p, n, front: dot(n, back) > 1e-9 }; });
  layer(F.filter((f) => !f.front), T.solid, 0.4); 
  const E = new Map();
  F.forEach((f) => f.ids.forEach((a, i) => { const b = f.ids[(i + 1) % f.ids.length], key = a < b ? `${a},${b}` : `${b},${a}`; E.set(key, [...(E.get(key) || []), f]); }));
  const seen = [], hid = [];
  E.forEach(([p, q], key) => { const ids = key.split(',').map(Number), crease = !q || dot(p.n, q.n) < 0.96, vis = p.front || q?.front; if (crease || p.front !== q.front) (vis ? seen : hid).push(ids); });
  // join little edges into one path, so dashes run evenly around a circle
  const chains = (list) => { const out = []; for (const [a, b] of list) { const e = out.find((c2) => c2[c2.length - 1] === a || c2[c2.length - 1] === b || c2[0] === a || c2[0] === b); if (!e || M.v.length < 40) { out.push([a, b]); continue; } if (e[e.length - 1] === a) e.push(b); else if (e[e.length - 1] === b) e.push(a); else if (e[0] === a) e.unshift(b); else e.unshift(a); } return out; };
  chains(hid).forEach((i) => line(i.map((j) => M.v[j]), T.line, 2, [8, 7]));
  const axis = card.shape !== 'box' && card.shape !== 'cube', hh = D.h / 2;
  if (axis && named) { line([[0, 0, -hh], [0, 0, hh]], hue('h'), 3, [9, 7]); const [x, y] = P([0, 0, -hh]); g.beginPath(); g.arc(x, y, 4, 0, 7); g.fillStyle = hue('h'); g.fill(); }
  const round = 'r' in D, rimZ = card.shape === 'cylinder' && back[2] > 0 ? hh : -hh, rimP = [D.r * Math.cos(th + 1.15), D.r * Math.sin(th + 1.15), rimZ];
  if (round && named) line([[0, 0, rimZ], rimP], hue('r'), 3.5);
  cutFill();
  layer(F.filter((f) => f.front), T.solid, 0.42);
  chains(seen).forEach((i) => line(i.map((j) => M.v[j]), T.line, 2.8));
  if (named) {
    if (axis) along([0, 0, -hh], [0, 0, hh], val('h', D.h), 'h', hue('h'), [c0[0] + 60, c0[1]]);
    if (round) along([0, 0, rimZ], rimP, val('r', D.r), 'r', hue('r'), [c0[0], c0[1] + (rimZ > 0 ? 200 : -200)]);
    if (card.shape === 'box') {
      const [x, y, z] = [D.l / 2, D.w / 2, D.h / 2], sx = back[0] >= 0 ? 1 : -1, sy = back[1] >= 0 ? 1 : -1, b = back[2] >= 0 ? -1 : 1;
      along([-x, sy * y, b * z], [x, sy * y, b * z], val('l', D.l), 'l', hue('l')); along([sx * x, -y, b * z], [sx * x, y, b * z], val('w', D.w), 'w', hue('w'));
      const ends = [[x, y], [x, -y], [-x, y], [-x, -y]].sort((p, q) => P([...p, 0])[0] - P([...q, 0])[0]); along([...ends[0], -z], [...ends[0], z], val('h', D.h), 'h', hue('h'));
    } else if (card.shape === 'cube') {
      const q = D.s / 2; { const y = (back[1] >= 0 ? 1 : -1) * q, z = (back[2] >= 0 ? -1 : 1) * q; along([-q, y, z], [q, y, z], val('s', D.s), 's', hue('s')); }
    } else if ('s' in D) {
      const edges = Array.from({ length: D.n }, (_, i) => [M.v[i], M.v[(i + 1) % D.n]]), front = (e) => dot(mid(...e), [back[0], back[1], 0]), e = edges.reduce((a, b) => (front(b) > front(a) ? b : a));
      along(...e, val('s', D.s), 's', hue('s')); if (!card.quiet) notes.push(`The base has ${D.n} equal sides and equal angles.`);
    }
  }
  cutTop();
  axes3(true); return { labels, notes, avoid: [] };
}
