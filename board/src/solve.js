// What can be worked out about a shape or solid: its notable lengths, sections, areas and volume. Exact values, or an answer in letters.
import { standard, nameOf } from './forms.js';
import { bodyForm, section, plane, rootOf, volume, measures } from './slice.js';
import { signed, polyName, sides, named } from './shape.js';
import { circleOf } from './plate.js';

// ---- exact numbers: a sum of terms, each { n, d (a fraction), rad (under a root), pi (its power), v: letters, root: a root that can't be simplified }
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; }, SAFE = Number.MAX_SAFE_INTEGER;
const cut2 = (n, d) => { const g = gcd(n, d); if (!Number.isFinite(n) || !Number.isFinite(d) || Math.abs(n) > SAFE || d > SAFE) throw new Error('too large'); return [n / g, d / g]; };
const term = (n, d = 1, more = {}) => { const [a, b] = cut2(n, d); return { n: a, d: b, rad: 1, pi: 0, v: {}, root: '', ...more }; };
const keyOf = (t) => `${t.rad}|${t.pi}|${Object.entries(t.v).sort().map((e) => e.join('')).join()}|${t.root}`;
const tidy = (l) => { const m = new Map(); for (const t of l) { const k = keyOf(t), o = m.get(k); if (o) { const [n, d] = cut2(o.n * t.d + t.n * o.d, o.d * t.d); m.set(k, { ...o, n, d }); } else m.set(k, t); } return [...m.values()].filter((t) => t.n); };
/** A number as a fraction. Sizes on the board have few decimals, so this is exact for them. */
export function num(x) { for (let d = 1; d <= 1e6; d *= 10) { const n = Math.round(x * d); if (Math.abs(n / d - x) < 1e-9 * Math.max(1, Math.abs(x))) return [term(n, d)]; } for (let d = 3; d < 400; d++) { const n = Math.round(x * d); if (Math.abs(n / d - x) < 1e-11 * Math.max(1, Math.abs(x))) return [term(n, d)]; } return null; }
export const letter = (c) => [term(1, 1, { v: { [c]: 1 } })];
export const PI = [term(1, 1, { pi: 1 })], frac = (n, d = 1) => [term(n, d)];
export const add = (...l) => tidy(l.flat());
const square = (n) => { let out = 1, in2 = n; for (let k = 2; k * k <= in2 && k < 5000; k++) while (in2 % (k * k) === 0) { in2 /= k * k; out *= k; } return [out, in2]; };
export function mul(...l) {
  return l.reduce((A, B) => tidy(A.flatMap((a) => B.map((b) => {
    if (a.root && b.root) throw new Error('two roots'); const [o, r] = square(a.rad * b.rad), v = { ...a.v }; for (const k in b.v) v[k] = (v[k] || 0) + b.v[k]; for (const k in v) if (!v[k]) delete v[k];
    const [n, d] = cut2(a.n * b.n * o, a.d * b.d); return { n, d, rad: r, pi: a.pi + b.pi, v, root: a.root || b.root };
  }))));
}
const root2 = (k) => { const [o, r] = square(k); return [term(o, 1, { rad: r })]; };
/** The square root of a value. When it can't be simplified it stays under a root. */
export function sqrt(A) {
  if (A.length === 1 && A[0].rad === 1 && !A[0].root && A[0].n > 0 && A[0].pi % 2 === 0 && Object.values(A[0].v).every((p) => p % 2 === 0)) { const t = A[0], [o, r] = square(t.n * t.d); return [{ ...term(o, t.d), rad: r, pi: t.pi / 2, v: Object.fromEntries(Object.entries(t.v).map(([k, p]) => [k, p / 2])) }]; }
  const d = A.reduce((m, t) => (m * t.d) / gcd(m, t.d), 1), [o, whole] = square(d), clear = whole === 1 && d > 1 ? mul(A, frac(d)) : A; // 1/4 comes out of the root as 1/2
  return [term(1, whole === 1 ? o : 1, { root: tex(clear) })];
}
const show = (c) => (c === 'θ' ? '\\theta' : c);
/** LaTeX. Letters are in order, numbers first. */
export function tex(A) {
  if (!A.length) return '0';
  return A.map((t, i) => {
    const up = [t.pi ? (t.pi === 1 ? '\\pi' : `\\pi^{${t.pi}}`) : '', ...Object.entries(t.v).sort(([a], [b]) => (a === 'h') - (b === 'h') || (a < b ? -1 : 1)).map(([c, p]) => (p === 1 ? show(c) : `${show(c)}^{${p}}`)), t.rad > 1 ? `\\sqrt{${t.rad}}` : '', t.root ? `\\sqrt{${t.root}}` : ''].filter(Boolean).join(' '), n = Math.abs(t.n), top = up ? `${n === 1 ? '' : n}${up}` : String(n), s = t.d === 1 ? top : `\\frac{${top}}{${t.d}}`;
    return `${t.n < 0 ? (i ? ' - ' : '-') : i ? ' + ' : ''}${s}`;
  }).join('');
}
const lettered = (A) => A.some((t) => Object.keys(t.v).length || t.root), value = (A) => A.reduce((s, t) => s + (t.n / t.d) * Math.sqrt(t.rad) * Math.PI ** t.pi, 0);
const three = (v) => v.toFixed(3), plainNumber = (A) => A.length === 1 && A[0].rad === 1 && !A[0].pi && !lettered(A);
/** A value as it is shown: exact, and rounded to three decimals when the exact form isn't an ordinary decimal. */
export function shown(q) {
  if (typeof q === 'number') { const e = guess(q); return e ? shown(e) : `\\approx ${three(q)}`; }
  if (q.about !== undefined) return !lettered(q.of) ? `\\approx ${three(q.about * value(q.of))}` : `\\approx ${three(q.about)}\\,${tex(q.of)}`; if (lettered(q)) return tex(q); const v = value(q);
  if (plainNumber(q) || !q.length) { const d = q[0]?.d || 1; if (1000 % d === 0) return String(+v.toFixed(3)); }
  return `${tex(q)} \\approx ${three(v)}`;
}
/** An exact form for a number that was measured: a fraction, or one times a root or pi. null when none fits closely. */
export function guess(v) {
  const near = (x, most) => { for (let d = 1; d <= most; d++) { const n = Math.round(x * d); if (n && Math.abs(n / d - x) < 1e-9 * Math.abs(x)) return [n, d]; } return null; }; if (Math.abs(v) < 1e-12) return [];
  try { let f = near(v, 40); if (f) return frac(...f); f = near(v / Math.PI, 40); if (f) return mul(PI, frac(...f)); f = near(v * v, 64); if (f && f[0] < 1e7) return sqrt(frac(...f)); } catch { /* no short form */ } return null;
}

/** Letters for every size of a solid that was never measured. from: the cards it came from. Nothing when their sizes are known. */
export function unmeasured(like, from) {
  if (!from.some((c) => Object.entries(c.tags || {}).some(([k, t]) => /^[lwhsr]$/.test(k) && !/^\d/.test(t)))) return {}; const keys = like.shape === 'part' ? Object.keys(measures(like)) : Object.keys(like.dims || {}).filter((k) => k !== 'n'); return keys.length ? { tags: Object.fromEntries(keys.map((k) => [k, k])) } : {};
}

// ---- what there is to find
const at = (n, r, z) => Array.from({ length: n }, (_, i) => { const t = n === 4 ? Math.PI / 4 : -Math.PI / 2 + (n % 2 ? Math.PI : Math.PI / n), a = t + (2 * Math.PI * i) / n; return [r * Math.cos(a), r * Math.sin(a), z]; });
/** Area of a regular shape with n sides of length s: exact for 3, 4, 6, 8 sides, otherwise a rounded number of s squared. */
function regular(n, s) { const s2 = mul(s, s); if (n === 3) return mul(s2, root2(3), frac(1, 4)); if (n === 4) return s2; if (n === 6) return mul(s2, root2(3), frac(3, 2)); if (n === 8) return add(mul(s2, frac(2)), mul(s2, root2(2), frac(2))); return { about: n / (4 * Math.tan(Math.PI / n)), of: s2 }; }
const times = (q, m) => (q.about !== undefined ? { about: q.about, of: mul(q.of, m) } : mul(q, m)), plus = (q, m, k) => (q.about === undefined ? add(q, m) : lettered(q.of) || lettered(m) ? null : value(q.of) * q.about + value(m)); // a rounded number and letters don't add up to anything neat
const inOrder = (l) => l.filter((q) => q && q.v !== null);
/** The sizes of a card as exact values. A size that was only drawn, or that has a letter written on it, stays a letter. */
function sizesOf(like, tags = {}) { return Object.fromEntries(Object.entries(like.dims).map(([k, v]) => [k, k === 'n' ? v : tags[k] && !/^\d/.test(tags[k]) ? letter(tags[k].replace('°', '')) : num(v) || v])); }

/**
 * Everything worth finding on a card: [{ k, name, v, lines, ring, all }], in the order a class would ask.
 * lines: 3D segments to draw. ring: a section or face to outline. all: the whole solid is meant.
 */
export function solutions(card) {
  try {
    if (card.shape === 'flat') return flatOnes(card); const like = standard(card); if (!like) return card.shape === 'joined' ? joinedOnes(card) : [];
    const own = like.shape === 'part' || like.shape === 'pull' ? loose(like, card) : usual(like, card); return inOrder([...own, ...cutOne(card, like)]);
  } catch { return []; }
}
function usual({ shape, dims: D }, card) {
  const q = sizesOf({ dims: D }, card.tags); if (Object.entries(q).some(([k, v]) => k !== 'n' && typeof v === 'number')) return loose({ shape, dims: D }, card); const z = (D.h || 0) / 2, two = frac(2), half = frac(1, 2);
  if (shape === 'cube') {
    const s = q.s, a = D.s / 2, s2 = mul(s, s), mids = [[a, 0, -a], [a, -a, 0], [0, -a, a], [-a, 0, a], [-a, a, 0], [0, a, -a]];
    return [{ k: 'fd', name: 'Diagonal of a face', v: mul(s, root2(2)), lines: [[[-a, -a, a], [a, a, a]]] }, { k: 'sd', name: 'Diagonal of the cube', v: mul(s, root2(3)), lines: [[[-a, -a, -a], [a, a, a]]] }, { k: 'face', name: 'Area of a face', v: s2, ring: [[-a, -a, a], [a, -a, a], [a, a, a], [-a, a, a]] }, { k: 'surf', name: 'Surface area', v: mul(s2, frac(6)), all: true }, { k: 'vol', name: 'Volume', v: mul(s2, s), all: true },
      { k: 'dsec', name: 'Section through opposite edges', v: mul(s2, root2(2)), ring: [[-a, -a, -a], [a, a, -a], [a, a, a], [-a, -a, a]] }, { k: 'tri', name: 'Section through three corners', v: mul(s2, root2(3), half), ring: [[a, a, -a], [a, -a, a], [-a, a, a]] }, { k: 'hex', name: 'Section with six sides', v: mul(s2, root2(3), frac(3, 4)), ring: mids }, { k: 'in', name: 'Radius of the largest sphere inside', v: mul(s, half), lines: [[[0, 0, 0], [a, 0, 0]]] }, { k: 'out', name: 'Radius of the sphere around it', v: mul(s, root2(3), half), lines: [[[0, 0, 0], [a, a, a]]] }];
  }
  if (shape === 'box') {
    const { l, w, h } = q, [x, y] = [D.l / 2, D.w / 2], L2 = mul(l, l), W2 = mul(w, w), H2 = mul(h, h), dg = (...m) => sqrt(add(...m)), sec = (a, d) => (d.length === 1 ? mul(a, d) : null);
    return [{ k: 'db', name: 'Diagonal of the base', v: dg(L2, W2), lines: [[[-x, -y, -z], [x, y, -z]]] }, { k: 'df', name: 'Diagonal of the front', v: dg(L2, H2), lines: [[[-x, y, -z], [x, y, z]]] }, { k: 'ds', name: 'Diagonal of a side', v: dg(W2, H2), lines: [[[x, -y, -z], [x, y, z]]] }, { k: 'sd', name: 'Diagonal of the cuboid', v: dg(L2, W2, H2), lines: [[[-x, -y, -z], [x, y, z]]] }, { k: 'base', name: 'Area of the base', v: mul(l, w), ring: [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z]] },
      { k: 'surf', name: 'Surface area', v: add(mul(two, l, w), mul(two, l, h), mul(two, w, h)), all: true }, { k: 'vol', name: 'Volume', v: mul(l, w, h), all: true }, { k: 'dsec', name: 'Section through opposite edges', v: sec(h, dg(L2, W2)), ring: [[-x, -y, -z], [x, y, -z], [x, y, z], [-x, -y, z]] }, { k: 'out', name: 'Radius of the sphere around it', v: mul(dg(L2, W2, H2), half), lines: [[[0, 0, 0], [x, y, z]]] }];
  }
  if (shape === 'sphere') { const r = q.r, R = D.r, great = Array.from({ length: 72 }, (_, i) => [R * Math.cos((i * Math.PI) / 36), R * Math.sin((i * Math.PI) / 36), 0]); return [{ k: 'dia', name: 'Diameter', v: mul(two, r), lines: [[[-R, 0, 0], [R, 0, 0]]] }, { k: 'circ', name: 'Distance around the middle', v: mul(two, PI, r), ring: great, edge: true }, { k: 'sec', name: 'Section through the center', v: mul(PI, r, r), ring: great }, { k: 'surf', name: 'Surface area', v: mul(frac(4), PI, r, r), all: true }, { k: 'vol', name: 'Volume', v: mul(frac(4, 3), PI, r, r, r), all: true }]; }
  if (shape === 'cylinder' || shape === 'cone') {
    const { r, h } = q, R = D.r, foot = Array.from({ length: 72 }, (_, i) => [R * Math.cos((i * Math.PI) / 36), R * Math.sin((i * Math.PI) / 36), -z]), base = mul(PI, r, r), common = [{ k: 'dia', name: 'Diameter', v: mul(two, r), lines: [[[-R, 0, -z], [R, 0, -z]]] }, { k: 'circ', name: 'Circumference of the base', v: mul(two, PI, r), ring: foot, edge: true }, { k: 'base', name: 'Area of the base', v: base, ring: foot }];
    if (shape === 'cylinder') { const side = mul(two, PI, r, h); return [...common, { k: 'ax', name: 'Longest line inside', v: sqrt(add(mul(frac(4), r, r), mul(h, h))), lines: [[[-R, 0, -z], [R, 0, z]]] }, { k: 'side', name: 'Area of the round side', v: side, all: true }, { k: 'surf', name: 'Surface area', v: add(mul(two, base), side), all: true }, { k: 'vol', name: 'Volume', v: mul(base, h), all: true }, { k: 'sec', name: 'Section through the axis', v: mul(two, r, h), ring: [[-R, 0, -z], [R, 0, -z], [R, 0, z], [-R, 0, z]] }]; }
    const slant = sqrt(add(mul(r, r), mul(h, h))), side = mul(PI, r, slant); return [...common, { k: 'slant', name: 'Slant height', v: slant, lines: [[[0, 0, z], [R, 0, -z]]] }, { k: 'side', name: 'Area of the round side', v: side, all: true }, { k: 'surf', name: 'Surface area', v: add(base, side), all: true }, { k: 'vol', name: 'Volume', v: mul(frac(1, 3), base, h), all: true }, { k: 'sec', name: 'Section through the axis', v: mul(r, h), ring: [[-R, 0, -z], [R, 0, -z], [0, 0, z]] }];
  }
  const { n, s, h } = q, R = D.s / (2 * Math.sin(Math.PI / n)), foot = at(n, R, -z), base = regular(n, s), first = [{ k: 'per', name: 'Perimeter of the base', v: mul(frac(n), s), ring: foot, edge: true }, { k: 'base', name: 'Area of the base', v: base, ring: foot }];
  if (shape === 'prism') { const side = mul(frac(n), s, h); return [...first, { k: 'side', name: 'Area of the sides', v: side, all: true }, { k: 'surf', name: 'Surface area', v: plus(times(base, two), side), all: true }, { k: 'vol', name: 'Volume', v: times(base, h), all: true }]; }
  // a pyramid: the slant height goes to the middle of a side, the edge to a corner
  const inner2 = { 3: frac(1, 12), 4: frac(1, 4), 6: frac(3, 4) }[n], outer2 = { 3: frac(1, 3), 4: frac(1, 2), 6: frac(1) }[n], m = [0, 1, 2].map((i) => (foot[0][i] + foot[1][i]) / 2), tip = [0, 0, z], known = !lettered(s) && !lettered(h), apo = D.s / (2 * Math.tan(Math.PI / n));
  const slant = inner2 ? sqrt(add(mul(h, h), mul(s, s, inner2))) : known ? Math.hypot(D.h, apo) : null, edge = outer2 ? sqrt(add(mul(h, h), mul(s, s, outer2))) : known ? Math.hypot(D.h, R) : null, side = slant === null ? null : typeof slant === 'number' ? (n * D.s * slant) / 2 : mul(frac(n, 2), s, slant);
  return [...first, { k: 'slant', name: 'Slant height', v: slant, lines: [[tip, m]] }, { k: 'edge', name: 'Edge up to the tip', v: edge, lines: [[tip, foot[0]]] }, { k: 'side', name: 'Area of the sides', v: side, all: true }, { k: 'surf', name: 'Surface area', v: side === null ? null : typeof side === 'number' ? side + (base.about ? base.about * D.s ** 2 : value(base)) : plus(base, side), all: true }, { k: 'vol', name: 'Volume', v: times(times(base, h), frac(1, 3)), all: true }];
}
const areaOf = (p) => { let s = [0, 0, 0]; for (let i = 2; i < p.length; i++) { const a = p[i - 1].map((v, k) => v - p[0][k]), b = p[i].map((v, k) => v - p[0][k]); s = [s[0] + a[1] * b[2] - a[2] * b[1], s[1] + a[2] * b[0] - a[0] * b[2], s[2] + a[0] * b[1] - a[1] * b[0]]; } return Math.hypot(...s) / 2; };
/** The volume of a part, exactly. The board draws round solids with many small flat faces, so those need their own formulas. */
function bulk(like) {
  const { root } = rootOf(like), v = Math.abs(volume(bodyForm(like).faces)); if (!['sphere', 'cylinder', 'cone'].includes(root.shape)) return guess(v) || v; if (like.shape !== 'part') return usual(like, {}).find((q) => q.k === 'vol').v;
  const all = Math.abs(volume(bodyForm(root).faces)), k = v / all, whole = usual(root, {}).find((q) => q.k === 'vol').v; for (const d of [2, 4, 8]) if (Math.abs(k - 1 / d) < 4e-4) return mul(whole, frac(1, d));
  if (like.like.shape === 'sphere') { const q = plane(like.by), r = root.dims.r, d = like.side === '+' ? q.d : -q.d, h = r - d; return (Math.PI * h * h * (3 * r - h)) / 3; } return null;
}
/** A part of a solid, or one with a base of any shape. Only what is certain is listed. */
function loose(like, card) {
  const { root } = rootOf(like), bent = ['sphere', 'cylinder', 'cone'].includes(root.shape), { faces, edges } = bodyForm(like), out = [], given = !Object.entries(card.tags || {}).some(([k, t]) => /^[lwhsr]$/.test(k) && !/^\d/.test(t)); if (!given) return [];
  if (!bent) {
    const P = edges.flatMap((e) => [e.a, e.b]); let far = [P[0], P[0]], d = 0; for (const a of P) for (const b of P) { const l = Math.hypot(...a.map((v, i) => v - b[i])); if (l > d + 1e-9) { d = l; far = [a, b]; } } out.push({ k: 'far', name: 'Longest line inside', v: guess(d) || d, lines: [far] });
    const surf = faces.reduce((s, f) => s + areaOf(f.p), 0); out.push({ k: 'surf', name: 'Surface area', v: guess(surf) || surf, all: true });
  }
  const v = bulk(like); if (v !== null) out.push({ k: 'vol', name: 'Volume', v, all: true }); return out;
}
function joinedOnes(card) { if (card.plane) return []; const l = card.parts.map((q) => { const like = standard(q.own); return like && bulk(like); }); if (l.some((v) => v === null)) return []; const exact = l.every((v) => typeof v !== 'number'); return [{ k: 'vol', name: 'Volume', v: exact ? add(...l) : l.reduce((s, v) => s + (typeof v === 'number' ? v : value(v)), 0), all: true }]; }
/** The cut that is on the solid now. */
function cutOne(card, like) {
  const s = card.cut?.length === 3 && section(card, card.cut); if (!s) return []; const { root } = rootOf(like), D = root.dims || {}, tagged = Object.entries(card.tags || {}).filter(([k, t]) => /^[lwhsr]$/.test(k) && !/^\d/.test(t)), item = (v, extra = {}) => [{ k: 'cut', name: `Your cut: ${s.name}`, v, ring: s.ring, ...extra }];
  let v = null; if (!s.round) { const bent = ['cylinder', 'cone'].includes(root.shape); v = Math.abs(signed(s.flat)); if (bent && Math.abs(plane(card.cut).n[2]) > 1e-9) return []; }
  else if (s.name === 'circle') { const c = circleOf(s.flat), r = root.shape === 'sphere' ? Math.sqrt(D.r ** 2 - plane(card.cut).d ** 2) : c?.r; if (!r) return []; v = Math.PI * r * r; } else if (s.name === 'ellipse' && like.shape === 'cylinder') v = (Math.PI * D.r ** 2) / Math.abs(plane(card.cut).n[2]); else return [];
  if (!tagged.length) return item(guess(v) || v); if (like.shape !== 'cube' && like.shape !== 'sphere') return []; const k = like.shape === 'cube' ? 's' : 'r', c = guess(v / D[k] ** 2), L = letter(tagged[0][1]); return c ? item(mul(c, L, L)) : item({ about: v / D[k] ** 2, of: mul(L, L) });
}

// ---- flat shapes
function flatOnes(c) {
  const P = c.pts, own = c.tags || {}, to3 = (q) => [...q, 0], ring = P.map(to3); if (c.round && c.round !== true) return [];
  if (c.round) { const R = Math.max(...P.map((q) => Math.hypot(...q))), r = own.r && !/^\d/.test(own.r) ? letter(own.r) : c.scaled ? num(R) || guess(R) : letter('r'); if (!r) return []; return [{ k: 'dia', name: 'Diameter', v: mul(frac(2), r), lines: [[[-R, 0, 0], [R, 0, 0]]] }, { k: 'circ', name: 'Circumference', v: mul(frac(2), PI, r), ring, edge: true }, { k: 'area', name: 'Area', v: mul(PI, r, r), ring }]; }
  const L = sides(P), n = P.length, names = named(P, own).sides, area = Math.abs(signed(P)), alike = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(a, b), what = polyName(P), diag = n > 3 && n < 9 ? P.flatMap((a, i) => P.slice(i + 2).flatMap((b, j) => (i === 0 && i + 2 + j === n - 1 ? [] : [[a, b]]))) : [];
  const right = (i) => { const a = P[(i + n - 1) % n], b = P[i], d = P[(i + 1) % n]; return Math.abs((a[0] - b[0]) * (d[0] - b[0]) + (a[1] - b[1]) * (d[1] - b[1])) < 1e-6 * L[i] * L[(i + n - 1) % n]; }, square4 = n === 4 && [0, 1, 2].every(right), corner = n === 3 ? [0, 1, 2].find(right) : undefined, same = L.every((v) => alike(v, L[0]));
  const hidden = !c.scaled || Object.entries(own).some(([k, t]) => k[0] === 's' && !/^\d/.test(t)), size = (i) => { const t = own[`s${i}`]; if (t && /^\d/.test(t)) return num(+t); if (!hidden) return num(L[i]) || guess(L[i]) || L[i]; if (t) return letter(t); return letter(L.flatMap((v, j) => (j === i || (alike(v, L[i]) && (same || (square4 && (j - i) % 2 === 0))) ? [(names[j] || 'a')[0]] : [])).sort()[0]); }, q = L.map((_, i) => size(i)), exact = q.every((v) => typeof v !== 'number');
  const out = [{ k: 'per', name: 'Perimeter', v: exact ? add(...q) : L.reduce((s, v) => s + v, 0), ring, edge: true }];
  if (square4) { out.push({ k: 'area', name: 'Area', v: exact ? mul(q[0], q[1]) : area, ring }, { k: 'diag', name: 'Diagonal', v: exact ? sqrt(add(mul(q[0], q[0]), mul(q[1], q[1]))) : Math.hypot(L[0], L[1]), lines: [[to3(P[0]), to3(P[2])]] }); return out; }
  if (corner !== undefined) { const i = corner, j = (i + 2) % 3; if (exact) out.push({ k: 'area', name: 'Area', v: mul(frac(1, 2), q[i], q[j]), ring }); else out.push({ k: 'area', name: 'Area', v: area, ring }); if (!hidden) { const far = (i + 1) % 3, a = P[far], b = P[(far + 1) % 3], e = [(b[0] - a[0]) / L[far], (b[1] - a[1]) / L[far]], t = (P[i][0] - a[0]) * e[0] + (P[i][1] - a[1]) * e[1], h = (2 * area) / L[far]; out.push({ k: 'alt', name: 'Height onto the longest side', v: guess(h) || h, lines: [[to3(P[i]), [a[0] + t * e[0], a[1] + t * e[1], 0]]] }); } return out; }
  if (same && what.startsWith('regular') || (n === 3 && same)) { const a = exact ? regular(n, q[0]) : area; out.push({ k: 'area', name: 'Area', v: a, ring }); if (n === 3 && exact) out.push({ k: 'alt', name: 'Height', v: mul(q[0], root2(3), frac(1, 2)), lines: [[to3(P[2]), [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2, 0]]] }); return out; }
  if (!hidden) { out.push({ k: 'area', name: 'Area', v: guess(area) || area, ring }); if (n === 3) [0, 1, 2].forEach((i) => { const a = P[i], b = P[(i + 1) % 3], o = P[(i + 2) % 3], e = [(b[0] - a[0]) / L[i], (b[1] - a[1]) / L[i]], t = (o[0] - a[0]) * e[0] + (o[1] - a[1]) * e[1], h = (2 * area) / L[i]; out.push({ k: `h${i}`, name: `Height onto side ${names[i] || i + 1}`, v: guess(h) || h, lines: [[to3(o), [a[0] + t * e[0], a[1] + t * e[1], 0]]] }); }); diag.slice(0, 5).forEach(([a, b], i) => { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); out.push({ k: `d${i}`, name: `Diagonal ${i + 1}`, v: guess(d) || d, lines: [[to3(a), to3(b)]] }); }); }
  return out;
}
