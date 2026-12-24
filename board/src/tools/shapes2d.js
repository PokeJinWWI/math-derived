// Tools drawn with lengths and arrows: the angle sum formulas, the law of cosines, vectors, and a matrix moving the plane.
import { make, clamp, lerp, ease, phase, n2, eq, signed, halves, isNice } from './kit.js';
const rad = (d) => (d * Math.PI) / 180, one = (v) => String(+(+v).toFixed(1));

// ---- sin and cos of a sum, as sides of a rectangle
export const angleSum = make({
  id: 'anglesum', name: 'Angle sum', icon: 'sum', head: 0, time: 8, slide: 'steps', size: [600, 460], dims: () => ({ p: ['\\alpha^\\circ', 35, 10, 70, 1], q: ['\\beta^\\circ', 30, 10, 70, 1] }), stops: () => [0.25, 0.5, 0.75],
  fix(c, k) { const d = { ...c.dims }; if (d.p + d.q > 85) { if (k === 'p') d.q = 85 - d.p; else d.p = 85 - d.q; } for (const z of ['p', 'q']) d[z] = clamp(d[z], 10, 75); return d; }, panes: () => [{ x: [-0.22, 1.12], y: [-0.21, 1.12] }],
  paint(K, c, T) {
    const A = K.bare(0), a = rad(c.dims.p), b = rad(c.dims.q), O = [0, 0], Q = [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a)], P = [Math.cos(a + b), Math.sin(a + b)], F = [Q[0], 0], R = [Q[0], P[1]], G = [P[0], 0], s = [1, 2, 3].map((i) => phase(c.t, i, 4)), S = T.blue, C = T.hole;
    A.line([[-0.05, 0], [1.1, 0]], T.axis, 2); A.arc(O, 62, 0, a, T.green, 3); A.arc(O, 80, a, a + b, T.point, 3); A.mid('\\alpha', [0.24 * Math.cos(a / 2), 0.24 * Math.sin(a / 2)], T.green); A.mid('\\beta', [0.31 * Math.cos(a + b / 2), 0.31 * Math.sin(a + b / 2)], T.point);
    A.fill([O, Q, P], T.point, 0.13); A.line([O, P], T.line, 4.5); A.beside('1', O, P, T.line, Q); A.line([O, Q], C, 4); A.line([Q, P], S, 4); A.square(Q, a + Math.PI / 2, T.axis); A.beside('\\cos\\beta', O, Q, C, P, true); A.beside('\\sin\\beta', Q, P, S, O, true);
    if (s[0]) { A.line([Q, [Q[0], lerp(Q[1], 0, s[0])]], T.line, 4); A.square(F, Math.PI / 2, T.axis); if (s[0] > 0.9) { A.beside('\\sin\\alpha\\cos\\beta', F, Q, S, O, true); A.beside('\\cos\\alpha\\cos\\beta', O, F, C, [0.5, 1], true); } }
    if (s[1]) { A.line([Q, [Q[0], lerp(Q[1], R[1], s[1])]], T.line, 4); A.line([P, [lerp(P[0], R[0], s[1]), P[1]]], T.line, 4); A.arc(Q, 44, Math.PI / 2, Math.PI / 2 + a, T.green, 3); if (s[1] > 0.9) { A.mid('\\alpha', [Q[0] - 0.17 * Math.sin(a / 2), Q[1] + 0.17 * Math.cos(a / 2)], T.green, true); A.beside('\\cos\\alpha\\sin\\beta', Q, R, S, O, true); A.beside('\\sin\\alpha\\sin\\beta', P, R, C, O, true); } }
    if (s[2]) { A.line([P, [P[0], lerp(P[1], 0, s[2])]], T.red, 4, { dash: [9, 7] }); if (s[2] > 0.9) { A.beside('\\sin(\\alpha + \\beta)', G, P, T.red, [1, 0], true); A.line([[0, -0.0], G], T.red, 6); A.tag('\\cos(\\alpha + \\beta)', [P[0] / 2, 0], T.red, { way: -1.57, r: 34, small: true }); } }
    for (const z of [O, P, Q]) A.dot(z, T.line, 5);
  },
  say: () => ['The red height equals the whole right side: $\\sin(\\alpha + \\beta) = \\sin\\alpha\\cos\\beta + \\cos\\alpha\\sin\\beta$.', 'The red base is the bottom minus the top: $\\cos(\\alpha + \\beta) = \\cos\\alpha\\cos\\beta - \\sin\\alpha\\sin\\beta$.'],
});

// ---- the law of cosines, growing out of Pythagoras
const COS0 = 30, COS1 = 130, angleC = (t) => lerp(COS0, COS1, t), RIGHT = (90 - COS0) / (COS1 - COS0);
export const cosines = make({
  id: 'cosines', name: 'Law of cosines', icon: 'squares', time: 7, slide: 'open angle C', size: [600, 500], dims: () => ({ a: ['a', 3, 1, 4, 0.1], b: ['b', 4, 1, 4, 0.1] }), stops: () => [RIGHT], panes: ({ dims: { a, b } }) => { const s = a + b; return [{ x: [-1.02 * a - 0.08 * s, Math.max(b + a, 1.28 * s) + 0.05 * s], y: [-b - 0.08 * s, 1.32 * s + 0.05 * s] }]; },
  hold: ({ dims: { a }, t }) => { const q = rad(angleC(t)); return [[a * Math.cos(q), a * Math.sin(q)]]; }, drag: (c, [x, y]) => { const t = clamp(((Math.atan2(Math.max(0, y), x) * 180) / Math.PI - COS0) / (COS1 - COS0), 0, 1); return { t: Math.abs(t - RIGHT) < 0.025 ? RIGHT : t }; },
  paint(K, c, T) {
    const A = K.bare(0), { a, b } = c.dims, g = angleC(c.t), q = rad(g), O = [0, 0], X = [b, 0], Y = [a * Math.cos(q), a * Math.sin(q)], c2 = a * a + b * b - 2 * a * b * Math.cos(q), sq = (p, r, col, tex) => { const d = [r[0] - p[0], r[1] - p[1]], n = [d[1], -d[0]], z = [p, r, [r[0] + n[0], r[1] + n[1]], [p[0] + n[0], p[1] + n[1]]]; A.fill(z, col, 0.2); A.line([...z, z[0]], col, 2.4); A.mid(tex, [(z[0][0] + z[2][0]) / 2, (z[0][1] + z[2][1]) / 2], col); };
    sq(Y, O, T.blue, `a^2 = ${one(a * a)}`); sq(O, X, T.hole, `b^2 = ${one(b * b)}`); sq(X, Y, T.green, `c^2 = ${one(c2)}`); A.fill([O, X, Y], T.line, 0.08); A.line([O, Y], T.blue, 5); A.line([O, X], T.hole, 5); A.line([X, Y], T.green, 5);
    if (Math.abs(g - 90) < 0.01) A.square(O, 0, T.red, 18); else A.arc(O, 30, 0, q, T.red, 3); A.tag(`C = ${one(g)}^\\circ`, O, T.red, { way: q / 2, r: 36, small: true }); A.grip(Y, T.line); K.read(`a^2 + b^2 = ${one(a * a + b * b)}`); K.read(`c^2 = ${one(c2)}`, T.green);
  },
  say: ({ dims: { a, b }, t }) => { const g = angleC(t), k = 2 * a * b * Math.cos(rad(g)); return [Math.abs(g - 90) < 0.01 ? 'At $90^\\circ$ the two small squares fill the big one exactly. That is the Pythagorean theorem.' : `$C$ is ${g < 90 ? 'less' : 'more'} than $90^\\circ$, so $c^2$ is ${g < 90 ? 'smaller' : 'larger'} than $a^2 + b^2$, by $${one(Math.abs(k))}$.`, 'The correction is $2ab\\cos C$: $c^2 = a^2 + b^2 - 2ab\\cos C$. When $C$ is obtuse, $\\cos C$ is negative, so it adds.']; },
});

// ---- vectors
const V = (u, v) => ({ p: ['a_1', u[0], -6, 6, 0.5], q: ['a_2', u[1], -5, 5, 0.5], r: ['b_1', v[0], -6, 6, 0.5], s: ['b_2', v[1], -5, 5, 0.5] }), pull = (c, [x, y], i) => { const z = [clamp(halves(x), -6, 6), clamp(halves(y), -5, 5)]; return { dims: { ...c.dims, ...(i ? { r: z[0], s: z[1] } : { p: z[0], q: z[1] }) } }; };
const ang = ([x, y]) => `\\langle ${n2(x)}, ${n2(y)} \\rangle`, len = (v) => Math.hypot(...v), WIDE = [{ x: [-9, 9], y: [-6.5, 6.5] }];
export const addVectors = make({
  id: 'vectors', name: 'Tip to tail', icon: 'vectors', time: 4, slide: 'slide b', size: [640, 460], bare: true, dims: () => V([4, 1], [1.5, 3]), panes: () => WIDE, hold: ({ dims: d }) => [[d.p, d.q], [d.r, d.s]], drag: pull,
  paint(K, c, T) {
    const A = K.axes(0), { p, q, r, s } = c.dims, a = [p, q], b = [r, s], t = ease(c.t / 0.75), o = [p * t, q * t], e = [o[0] + r, o[1] + s], sum = [p + r, q + s], end = ease((c.t - 0.75) / 0.25); A.arrow([0, 0], a, T.blue, 5); A.arrow([0, 0], b, T.hole, 5, { a: c.t ? 0.35 : 1 }); if (c.t) A.arrow(o, e, T.hole, 5);
    if (end) A.arrow([0, 0], [sum[0] * end, sum[1] * end], T.green, 5.5); if (len(a) > 0.4) A.beside('\\vec a', [0, 0], a, T.blue, sum); if (len(b) > 0.4) A.beside('\\vec b', o, e, T.hole, [0, 0]); if (end > 0.9 && len(sum) > 0.4) A.beside('\\vec a + \\vec b', [0, 0], sum, T.green, a); A.grip(a, T.blue); A.grip(b, T.hole); K.read(`\\vec a = ${ang(a)}`, T.blue); K.read(`\\vec b = ${ang(b)}`, T.hole);
  },
  say: ({ dims: { p, q, r, s } }) => [`Walk along $\\vec a$, then along $\\vec b$. The shortcut is $\\vec a + \\vec b = ${ang([p, q])} + ${ang([r, s])} = ${ang([p + r, q + s])}$.`, `Its length is $${eq(len([p + r, q + s])).replace(/^= /, '')}$, which is never more than $|\\vec a| + |\\vec b|$.`],
});
export const dotProduct = make({
  id: 'dot', name: 'Dot product', icon: 'shadow', time: 4, slide: 'drop the shadow', size: [640, 460], bare: true, dims: () => V([3, 4], [5, 1]), panes: () => WIDE, hold: ({ dims: d }) => [[d.p, d.q], [d.r, d.s]], drag: pull,
  paint(K, c, T) {
    const A = K.axes(0), { p, q, r, s } = c.dims, a = [p, q], b = [r, s], B = r * r + s * s, k = B ? (p * r + q * s) / B : 0, f = [r * k, s * k], t = ease(c.t), z = [lerp(p, f[0], t), lerp(q, f[1], t)], w = Math.atan2(s, r), v = Math.atan2(q, p); if (B) A.line([[-20 * r, -20 * s], [20 * r, 20 * s]], T.axis, 1.8, { dash: [6, 7] });
    if (len(a) && B) { let d = v - w; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; if (d < 0) A.arc([0, 0], 30, v, v - d, T.point, 2.8); else A.arc([0, 0], 30, w, w + d, T.point, 2.8); A.tag('\\theta', [0, 0], T.point, { way: w + d / 2, r: 40 }); }
    A.arrow([0, 0], b, T.hole, 5); if (c.t) { A.line([a, z], T.axis, 2.6, { dash: [6, 6] }); if (t > 0.95 && B) { A.line([[0, 0], f], k < 0 ? T.red : T.green, 10, { a: 0.6 }); const h = Math.atan2(q - f[1], p - f[0]); if (Math.hypot(p - f[0], q - f[1]) > 0.4) A.square(f, w + (Math.sin(h - w) > 0 ? (k > 0 ? Math.PI / 2 : 0) : (k > 0 ? Math.PI : -Math.PI / 2)), T.axis); } }
    A.arrow([0, 0], a, T.blue, 5); if (len(a) > 0.4) A.beside('\\vec a', [0, 0], a, T.blue, b); if (len(b) > 0.4) A.beside('\\vec b', [0, 0], b, T.hole, a); A.grip(a, T.blue); A.grip(b, T.hole); K.read(`\\vec a = ${ang(a)}`, T.blue); K.read(`\\vec b = ${ang(b)}`, T.hole);
  },
  say({ dims: { p, q, r, s } }) { const d = p * r + q * s, B = len([r, s]); return [`$\\vec a \\cdot \\vec b = (${n2(p)})(${n2(r)}) + (${n2(q)})(${n2(s)}) = ${n2(d)}$`, !B ? '$\\vec b$ has no direction, so it can\'t catch a shadow.' : d === 0 ? 'The shadow has no length, so the dot product is 0: the vectors are perpendicular.' : `The shadow of $\\vec a$ on $\\vec b$ is $\\frac{|\\vec a \\cdot \\vec b|}{|\\vec b|} ${eq(Math.abs(d) / B)}$ long. ${d > 0 ? 'It points along $\\vec b$, so the dot product is positive.' : 'It points against $\\vec b$, so the dot product is negative.'}`]; },
});

// ---- a matrix moving the plane
export const matrix = make({
  id: 'matrix', name: 'A matrix moves the grid', icon: 'grid', time: 4, slide: 'apply', size: [640, 460], head: 58, dims: () => ({ a: ['a', 2, -3, 3, 0.5], b: ['b', 1, -3, 3, 0.5], c: ['c', 0.5, -3, 3, 0.5], d: ['d', 1.5, -3, 3, 0.5] }), panes: () => [{ x: [-6, 6], y: [-4.4, 4.4] }],
  hold: ({ dims: d, t }) => { const s = ease(t); return t < 0.98 ? [] : [[lerp(1, d.a, s), d.c * s], [d.b * s, lerp(1, d.d, s)]]; }, drag: (c, [x, y], i) => { const z = [clamp(halves(x), -3, 3), clamp(halves(y), -3, 3)]; return { dims: { ...c.dims, ...(i ? { b: z[0], d: z[1] } : { a: z[0], c: z[1] }) } }; },
  paint(K, k, T) {
    const A = K.axes(0), { a, b, c, d } = k.dims, s = ease(k.t), M = [lerp(1, a, s), b * s, c * s, lerp(1, d, s)], at = ([x, y]) => [M[0] * x + M[1] * y, M[2] * x + M[3] * y], det = M[0] * M[3] - M[1] * M[2], col = det < 0 ? T.red : T.green; for (let i = -12; i <= 12; i++) { A.line([at([i, -14]), at([i, 14])], T.blue, i ? 1.4 : 2.6, { a: i ? 0.4 : 0.8 }); A.line([at([-14, i]), at([14, i])], T.blue, i ? 1.4 : 2.6, { a: i ? 0.4 : 0.8 }); }
    const Q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(at); A.fill(Q, col, 0.35); A.line([...Q, Q[0]], col, 2.4); A.arrow([0, 0], Q[1], T.point, 5); A.arrow([0, 0], Q[3], T.hole, 5); if (k.t >= 0.98) { A.grip(Q[1], T.point); A.grip(Q[3], T.hole); A.tag(`(${n2(a)}, ${n2(c)})`, Q[1], T.point, { way: Math.atan2(Q[1][1], Q[1][0]), r: 16, small: true }); A.tag(`(${n2(b)}, ${n2(d)})`, Q[3], T.hole, { way: Math.atan2(Q[3][1], Q[3][0]), r: 16, small: true }); }
    K.read(`\\begin{bmatrix} ${n2(a)} & ${n2(b)} \\\\ ${n2(c)} & ${n2(d)} \\end{bmatrix}`);
  },
  say({ dims: { a, b, c, d } }) { const D = a * d - b * c; return [`The columns are where $(1, 0)$ and $(0, 1)$ land. The square of area 1 becomes a parallelogram.`, `$\\det = ad - bc = (${n2(a)})(${n2(d)}) - (${n2(b)})(${n2(c)}) = ${n2(D)}$, so its area is ${n2(Math.abs(D))}.${D < 0 ? ' Negative means the plane was flipped over.' : D === 0 ? ' Everything is squashed onto a line or a point, so there is no way back: this matrix has no inverse.' : ''}`]; },
});
