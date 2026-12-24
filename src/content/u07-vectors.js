import { r, C, f, fp, fs, lerp, mix, rot, polar, range, R, PI, deg, clamp } from '../kit.js';
const { sin, cos, hypot, atan2, abs } = Math;

const magnitude = {
  slug: 'vector-magnitude', name: 'Magnitude of a vector',
  tex: r`|\vec v|=\sqrt{\bl x^2+\ye y^2+\te z^2}`,
  assume: r`$\vec v=\langle x,y,z\rangle$. In two dimensions, use $z=0$. Drag the picture to turn it.`,
  params: { x: [3, 0.5, 4, 0.1, 'x', 'bl'], y: [2.4, 0.5, 4, 0.1, 'y', 'ye'], z: [2.6, 0, 3.5, 0.1, 'z', 'te'] },
  live: (p) => r`|\vec v|=\sqrt{${f(p.x ** 2)}+${f(p.y ** 2)}+${f(p.z ** 2)}}=\sqrt{${f(p.x ** 2 + p.y ** 2 + p.z ** 2)}}\approx ${f(hypot(p.x, p.y, p.z), 3)}`,
  three: (p, on) => ({ theta: lerp(-0.95, -0.75, on(2)), phi: lerp(0.5, 0.36, on(2)), dist: 14, at: [1.5, 1.3, 1.5] }),
  draw(g, p) {
    const { x, y, z } = p, o = [0, 0, 0], F = [x, y, 0], V = [x, y, z], e1 = g.on(1), e2 = g.on(2), u = g.on(5);
    g.axes3(4, { neg: false }); for (let i = 0; i <= 4; i++) { g.seg([i, 0, 0], [i, 4, 0], { c: C.dk, w: 1 }); g.seg([0, i, 0], [4, i, 0], { c: C.dk, w: 1 }); }
    g.poly([o, [x, 0, 0], F], { c: C.or, fill: 0.25, w: 0, a: e1 }); g.poly([o, F, V], { c: C.pu, fill: 0.28, w: 0, a: e2 });
    for (const [a, b] of [[[0, y, 0], F], [[x, 0, z], V], [[0, y, z], V], [[0, 0, z], [x, 0, z]], [[0, 0, z], [0, y, z]], [[x, 0, 0], [x, 0, z]], [[0, y, 0], [0, y, z]]]) g.seg(a, b, { c: C.gy, w: 1.5, a: 0.5 });
    g.seg(o, [x, 0, 0], { c: C.bl, w: 6 }); g.label([x / 2, 0, 0], 'x', { c: C.bl, dy: -18 }); g.seg([x, 0, 0], F, { c: C.ye, w: 6 }); g.label([x, y / 2, 0], 'y', { c: C.ye, dy: -16, dx: 14 });
    g.seg(F, V, { c: C.te, w: 6 }); g.label([x, y, z / 2], 'z', { c: C.te, at: 'w', dx: 12 });
    g.seg(o, F, { c: C.or, w: 5, a: e1, d: e1 }); g.label([x / 2, y / 2, 0], 'd', { c: C.or, dy: 16, a: e1 });
    g.arrow(o, V, { c: C.wh, w: 6, d: g.on(0) }); g.label(V, r`\vec v`, { dy: 18 }); g.label([x / 2, y / 2, z / 2], r`|\vec v|`, { dy: 22, dx: -10, a: e2 });
    const n = hypot(x, y, z); g.arrow(o, V.map((q) => q / n), { c: C.re, w: 9, a: u, d: u }); g.label(V.map((q) => (1.05 * q) / n), r`\vec u`, { c: C.re, dx: -16, dy: 10, a: u });
  },
  steps: [
    [r`\vec v=\langle\bl x,\ye y,\te z\rangle`, r`A vector is a set of moves: $x$ one way, $y$ another, $z$ up. We want the straight-line length.`],
    [r`\or d^2=\bl x^2+\ye y^2`, r`Look at the floor first. The two horizontal moves meet at a right angle, so the Pythagorean theorem gives the diagonal $d$.`],
    [r`|\vec v|^2=\or d^2+\te z^2`, r`Now stand the second triangle up on that diagonal. The vertical move is perpendicular to everything on the floor, so there is another right angle.`],
    [r`|\vec v|^2=\bl x^2+\ye y^2+\te z^2`, r`Substitute $d^2$. There was never a need to find $d$ itself.`],
    [r`|\vec v|=\sqrt{\bl x^2+\ye y^2+\te z^2}`, r`Lengths are not negative, so take the positive root.`],
    [r`\re{\vec u}=\frac{\vec v}{|\vec v|}\quad\text{so}\quad|\re{\vec u}|=\frac{|\vec v|}{|\vec v|}=1`, r`Dividing a nonzero vector by its own length leaves only the direction. This is the unit vector.`],
  ],
  memory: { made: true, title: 'Pythagoras, once per dimension', text: r`Each new dimension adds one more square under the same root. Square everything, sum everything, one root at the end: “square, sum, root”.` },
  checks: [() => { const x = R(-4, 4), y = R(-4, 4), z = R(-4, 4); return [hypot(hypot(x, y), z), Math.sqrt(x * x + y * y + z * z)]; }],
};

const V2 = { ax: [2.2, -3, 3.6, 0.1, 'a_1', 'bl'], ay: [2.4, -1.6, 3, 0.1, 'a_2', 'bl'], bx: [3.4, -3, 3.8, 0.1, 'b_1', 'ye'], by: [0.6, -1.6, 3, 0.1, 'b_2', 'ye'] };
const dotp = {
  slug: 'dot-product', name: 'Dot product',
  tex: r`\bl{\vec a}\cdot\ye{\vec b}=\bl{a_1}\ye{b_1}+\bl{a_2}\ye{b_2}=|\bl{\vec a}|\,|\ye{\vec b}|\cos\te\theta`,
  assume: r`$\te\theta$ is the angle between two nonzero vectors, with $0^\circ\le\theta\le180^\circ$. The sum is the definition. The cosine form is what we prove.`,
  params: V2,
  live: (p) => { const d = p.ax * p.bx + p.ay * p.by, m = hypot(p.ax, p.ay) * hypot(p.bx, p.by); return r`${fp(p.ax)}${fp(p.bx).startsWith('(') ? '' : r`\cdot`}${fp(p.bx)}+${fp(p.ay)}${fp(p.by).startsWith('(') ? '' : r`\cdot`}${fp(p.by)}=${f(d)}${m > 1e-6 ? r`\qquad\theta=${f(deg(Math.acos(clamp(d / m, -1, 1))), 1)}^\circ` : ''}`; },
  view: [-3.2, 4.4, -1.9, 3.4],
  draw(g, p) {
    const o = [0, 0], A = [p.ax, p.ay], B = [p.bx, p.by], ta = atan2(p.ay, p.ax), tb = atan2(p.by, p.bx), e = g.on(1), z = g.on(5), la = hypot(...A), lb = hypot(...B);
    g.axes({ a: 0.7 }); g.poly([o, A, B], { c: C.te, fill: 0.1, w: 0, a: e });
    let d = ta - tb; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; if (la > 0.1 && lb > 0.1) g.angle(o, tb, tb + d, { c: C.te, label: r`\theta` });
    g.arrow(o, A, { c: C.bl, w: 6, d: g.on(0) }); g.arrow(o, B, { c: C.ye, w: 6, d: g.on(0) }); g.label(mix(o, A, 0.55), r`\vec a`, { c: C.bl, dx: -14, dy: 10 }); g.label(mix(o, B, 0.6), r`\vec b`, { c: C.ye, dy: -18 });
    g.arrow(B, A, { c: C.pu, w: 5, a: e, d: e }); g.label(mix(A, B, 0.5), r`\vec a-\vec b`, { c: C.pu, at: 'w', dx: 12, dy: 6, a: e });
    const c2 = g.during(2, 2), c3 = g.during(3, 4), K = [A[0], B[1]];
    g.seg(B, K, { c: C.or, w: 4, dash: 8, a: c2 }); g.seg(K, A, { c: C.or, w: 4, dash: 8, a: c2 }); g.label(mix(B, K, 0.5), r`a_1-b_1`, { c: C.or, dy: A[1] > B[1] ? -18 : 18, a: c2 }); g.label(mix(K, A, 0.5), r`a_2-b_2`, { c: C.or, at: A[0] > B[0] ? 'w' : 'e', dx: A[0] > B[0] ? 10 : -10, a: c2 });
    for (const [v, c, m] of [[A, C.bl, 'a'], [B, C.ye, 'b']]) { g.seg(o, [v[0], 0], { c, w: 4, dash: 8, a: c3 }); g.seg([v[0], 0], v, { c, w: 4, dash: 8, a: c3 }); g.label([v[0], v[1] / 2], m + '_2', { c, at: 'w', dx: 8, a: c3 * (abs(v[1]) > 0.5 ? 1 : 0) }); g.label([v[0] * 0.7, 0], m + '_1', { c, dy: v[1] >= 0 ? -18 : 18, a: c3 * (abs(v[0]) > 0.5 ? 1 : 0) }); }
    if (z > 0.01 && lb > 0.1) { const n = [-p.by / lb, p.bx / lb], w = d >= 0 ? 1 : -1; const Q = [n[0] * la * w, n[1] * la * w]; g.arrow(o, Q, { c: C.re, w: 4, a: z }); g.square(o, B, Q, { c: C.re, a: z }); g.label(Q, r`\text{dot}=0`, { c: C.re, dy: 16 * (Q[1] >= 0 ? 1 : -1), a: z }); }
    g.handle(A, (x, y) => { p.ax = x; p.ay = y; }, { c: C.bl }); g.handle(B, (x, y) => { p.bx = x; p.by = y; }, { c: C.ye });
  },
  steps: [
    [r`\bl{\vec a}\cdot\ye{\vec b}=\bl{a_1}\ye{b_1}+\bl{a_2}\ye{b_2}`, r`Definition: multiply matching components and add. The answer is a number, not a vector. What does that number measure?`],
    [r`|\bl{\vec a}-\ye{\vec b}|^2=|\bl{\vec a}|^2+|\ye{\vec b}|^2-2|\bl{\vec a}||\ye{\vec b}|\cos\te\theta`, r`The vectors $\vec a$, $\vec b$ and $\vec a-\vec b$ form a triangle. Write the law of cosines for it. If the vectors are parallel there is no triangle, but the equation is still true, with $\cos\theta=\pm1$.`],
    [r`|\bl{\vec a}-\ye{\vec b}|^2=(\bl{a_1}-\ye{b_1})^2+(\bl{a_2}-\ye{b_2})^2`, r`The same length, computed from components.`],
    [r`|\bl{\vec a}-\ye{\vec b}|^2=|\bl{\vec a}|^2+|\ye{\vec b}|^2-2(\bl{a_1}\ye{b_1}+\bl{a_2}\ye{b_2})`, r`Expand both squares. The terms $a_1^2+a_2^2$ make $|\vec a|^2$, and the $b$ terms make $|\vec b|^2$.`],
    [r`\bl{a_1}\ye{b_1}+\bl{a_2}\ye{b_2}=|\bl{\vec a}||\ye{\vec b}|\cos\te\theta`, r`Two expressions for one length. Cancel the matching squares, then divide by $-2$.`],
    [r`\te\theta=90^\circ\quad\text{exactly when}\quad\bl{\vec a}\cdot\ye{\vec b}=0`, r`The sign tells you the angle: positive is acute, negative is obtuse, and zero is perpendicular. The red arrow is $\vec a$ swung to be perpendicular to $\vec b$.`],
  ],
  memory: { made: true, title: 'How much do they agree?', text: r`Same direction: full agreement, the lengths multiply. Perpendicular: no agreement, zero. Opposite: negative. Cosine does the same thing: 1, then 0, then $-1$.` },
  checks: [() => { const a = R(0.5, 4), b = R(0.5, 4), s = R(0, 6), t = R(0, 6), A = polar(a, s), B = polar(b, t); return [A[0] * B[0] + A[1] * B[1], a * b * cos(s - t)]; }],
};

const projection = {
  slug: 'vector-projection', name: 'Vector projection',
  tex: r`\text{proj}_{\ye{\vec b}}\,\bl{\vec a}=\left(\frac{\bl{\vec a}\cdot\ye{\vec b}}{|\ye{\vec b}|^2}\right)\ye{\vec b}`,
  assume: r`$\ye{\vec b}\neq\vec0$.`,
  params: { ...V2, bx: [3.4, 0.6, 3.8, 0.1, 'b_1', 'ye'], ay: [2.6, -1.6, 3, 0.1, 'a_2', 'bl'] },
  live: (p) => { const d = p.ax * p.bx + p.ay * p.by, k = d / (p.bx ** 2 + p.by ** 2); return r`\frac{${f(d)}}{${f(p.bx ** 2 + p.by ** 2)}}\langle ${f(p.bx)},${f(p.by)}\rangle=\langle ${f(k * p.bx)},${f(k * p.by)}\rangle`; },
  view: [-2.6, 4.6, -1.9, 3.4],
  draw(g, p) {
    const o = [0, 0], A = [p.ax, p.ay], B = [p.bx, p.by], lb = hypot(...B), u = [B[0] / lb, B[1] / lb], s = A[0] * u[0] + A[1] * u[1], S = [u[0] * s, u[1] * s], tb = atan2(B[1], B[0]), ta = atan2(A[1], A[0]);
    const n = [A[0] - S[0], A[1] - S[1]];
    g.axes({ a: 0.6 }); g.seg([u[0] * -9, u[1] * -9], [u[0] * 9, u[1] * 9], { c: C.ye, w: 1.5, dash: 7, a: 0.4 });
    if (g.on(0) > 0) for (let i = 1; i < 9; i++) { const q = i / 9; g.seg(mix(o, A, q), mix(o, S, q), { c: C.gy, w: 1.5, a: 0.35, d: g.on(0) }); }
    g.seg(A, S, { c: C.pu, w: 3, dash: 8, d: g.on(0) }); if (hypot(...n) > 0.3 && abs(s) > 0.3) g.square(S, o, A, {});
    g.arrow(o, B, { c: C.ye, w: 5 }); g.arrow(o, A, { c: C.bl, w: 6 }); g.label(mix(o, A, 0.6), r`\vec a`, { c: C.bl, dx: -14, dy: 10 }); g.label(B, r`\vec b`, { c: C.ye, dx: 12, dy: -20 });
    let d = ta - tb; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; g.angle(o, tb, tb + d, { c: C.te, label: r`\theta`, a: g.on(1) });
    g.arrow(o, S, { c: C.or, w: 9, d: g.on(0) }); g.label(mix(o, S, 0.6), g.on(4) > 0.5 ? r`\text{proj}_{\vec b}\,\vec a` : g.on(1) > 0.5 ? r`|\vec a|\cos\theta` : r`\text{shadow}`, { c: C.or, dy: -22 });
    const e = g.on(3); g.arrow(o, u, { c: C.re, w: 6, a: e * (1 - g.on(4)) }); g.label(u, r`\vec u`, { c: C.re, dx: 22, dy: 20, a: e * (1 - g.on(4)) });
    const z = g.on(5); g.arrow(S, A, { c: C.pu, w: 5, a: z }); g.label(mix(S, A, 0.5), r`\vec a-\text{proj}`, { c: C.pu, at: 'w', dx: 10, a: z });
    g.handle(A, (x, y) => { p.ax = x; p.ay = y; }, { c: C.bl }); g.handle(B, (x, y) => { p.bx = x; p.by = y; }, { c: C.ye });
  },
  steps: [
    [r`\text{the shadow of }\bl{\vec a}\text{ on the line of }\ye{\vec b}`, r`Shine light straight at the line of $\vec b$. The orange shadow is the part of $\vec a$ that points along $\vec b$. We want it as a vector: a length times a direction.`],
    [r`\text{signed length}=|\bl{\vec a}|\cos\te\theta`, r`The shadow is the adjacent side of a right triangle with hypotenuse $|\vec a|$. If $\theta$ is obtuse, the length is negative and the shadow points backward.`],
    [r`|\bl{\vec a}|\cos\te\theta=\frac{|\bl{\vec a}||\ye{\vec b}|\cos\te\theta}{|\ye{\vec b}|}=\frac{\bl{\vec a}\cdot\ye{\vec b}}{|\ye{\vec b}|}`, r`Multiply and divide by $|\vec b|$ to create a dot product. Now no angle is needed.`],
    [r`\text{direction}=\re{\vec u}=\frac{\ye{\vec b}}{|\ye{\vec b}|}`, r`A unit vector gives direction without changing length.`],
    [r`\text{proj}_{\ye{\vec b}}\bl{\vec a}=\frac{\bl{\vec a}\cdot\ye{\vec b}}{|\ye{\vec b}|}\cdot\frac{\ye{\vec b}}{|\ye{\vec b}|}=\left(\frac{\bl{\vec a}\cdot\ye{\vec b}}{|\ye{\vec b}|^2}\right)\ye{\vec b}`, r`Length times direction. The two divisions by $|\vec b|$ make the square.`],
    [r`\left(\pu{\bl{\vec a}-\text{proj}_{\ye{\vec b}}\bl{\vec a}}\right)\cdot\ye{\vec b}=\bl{\vec a}\cdot\ye{\vec b}-\frac{\bl{\vec a}\cdot\ye{\vec b}}{|\ye{\vec b}|^2}|\ye{\vec b}|^2=0`, r`Check: what is left of $\vec a$ is perpendicular to $\vec b$. So $\vec a$ splits into a part along $\vec b$ and a part across it.`],
  ],
  memory: { made: true, title: 'The floor vector appears three times', text: r`You project onto the ground, $\vec b$. The ground is everywhere: in the dot product, squared on the bottom, and as the vector at the end. The vector making the shadow, $\vec a$, appears once.` },
  checks: [() => { const a = [R(-4, 4), R(-4, 4)], b = [R(1, 4), R(1, 4)], k = (a[0] * b[0] + a[1] * b[1]) / (b[0] ** 2 + b[1] ** 2); return [(a[0] - k * b[0]) * b[0] + (a[1] - k * b[1]) * b[1], 0]; }],
};

const M4 = (a, b, c, d) => ({ a: [a, 1, 3.5, 0.1, 'a', 'bl'], b: [b, 0, 2.6, 0.1, 'b', 'ye'], c: [c, 0, 2.6, 0.1, 'c', 'bl'], d: [d, 1.5, 3, 0.1, 'd', 'ye'] });
const mat = (p) => r`\begin{bmatrix}${f(p.a)}&${f(p.b)}\\${f(p.c)}&${f(p.d)}\end{bmatrix}`;
const determinant = {
  slug: 'determinant', name: 'Determinant of a 2 × 2 matrix',
  tex: r`\det\begin{bmatrix}\bl a&\ye b\\\bl c&\ye d\end{bmatrix}=\bl a\ye d-\ye b\bl c`,
  assume: r`The columns $\langle\bl a,\bl c\rangle$ and $\langle\ye b,\ye d\rangle$ are the sides. The picture uses nonnegative entries. If $ad<bc$ the sides are in the other order, the determinant is negative, and the area is red.`,
  params: M4(3, 1, 0.8, 2.2),
  live: (p) => r`\det ${mat(p)}=${f(p.a)}\cdot${f(p.d)}-${f(p.b)}\cdot${f(p.c)}=${f(p.a * p.d - p.b * p.c)}`,
  view: (p) => [-0.7, p.a + p.b + 0.7, -0.6, p.c + p.d + 0.5],
  draw(g, p) {
    // if ad < bc the two sides trade places: the area is bc - ad, and the determinant is its negative
    const neg = p.a * p.d < p.b * p.c, { a, b, c, d } = neg ? { a: p.b, b: p.a, c: p.d, d: p.c } : p, o = [0, 0], A = [a, c], B = [b, d], S = [a + b, c + d], ac = neg ? 'bd' : 'ac', bd = neg ? 'ac' : 'bd', bc = neg ? 'ad' : 'bc', c1 = neg ? C.te : C.or, c2 = neg ? C.or : C.te, e = g.on(1), t = g.on(2), q = g.on(3);
    const k = 1 - 0.75 * g.on(4);
    g.rect(0, 0, a + b, c + d, { c: C.gy, fill: 0.05, w: 2.5, a: e });
    g.label([(a + b) / 2, 0], 'a+b', { dy: -18, a: e * (1 - q) }); g.label([a + b, (c + d) / 2], 'c+d', { at: 'w', dx: 9, a: e });
    const tr = (P, l, x, col) => { g.poly(P, { c: col, fill: 0.3, w: 2, a: t * k }); g.label(x, l, { c: col, a: t * k, size: 0.9 }); };
    if (c > 0.05) { tr([o, [a, 0], A], c > 0.4 ? `\\tfrac12${ac}` : '', [a * 0.66, c * 0.3], c1); tr([B, [b, c + d], S], c > 0.4 ? `\\tfrac12${ac}` : '', [b + a * 0.34, d + c * 0.7], c1); }
    if (b > 0.05) { tr([o, B, [0, d]], b > 0.4 ? `\\tfrac12${bd}` : '', [b * 0.33, d * 0.7], c2); tr([A, [a + b, c], S], b > 0.4 ? `\\tfrac12${bd}` : '', [a + b * 0.67, c + d * 0.3], c2); }
    if (b > 0.05 && c > 0.05) { g.rect(a, 0, b, c, { c: C.ye, fill: 0.35, w: 2, a: q * k }); g.rect(0, d, b, c, { c: C.ye, fill: 0.35, w: 2, a: q * k }); if (b > 0.35 && c > 0.35) { g.label([a + b / 2, c / 2], bc, { c: C.ye, a: q * k }); g.label([b / 2, d + c / 2], bc, { c: C.ye, a: q * k }); } }
    g.poly([o, A, S, B], { c: neg ? C.re : C.pu, fill: 0.35, w: 4 }); g.label([(a + b) / 2, (c + d) / 2], g.on(4) > 0.5 ? r`ad-bc` : r`\text{area}=?`, { size: 1.3 });
    if (neg) g.text([(a + b) / 2, 0], 'ad is less than bc, so the determinant is negative', { c: C.re, dy: -18, size: 0.8, a: g.on(4) });
    g.arrow(o, A, { c: C.bl, w: 6 }); g.arrow(o, B, { c: C.ye, w: 6 }); g.label(A, '(a,c)', { c: C.bl, dy: -18, dx: 16, a: 1 - t }); g.label(B, '(b,d)', { c: C.ye, dy: 18, dx: -6, a: 1 - t });
    g.handle(A, (x, y) => { p.a = x; p.c = y; }, { c: C.bl }); g.handle(B, (x, y) => { p.b = x; p.d = y; }, { c: C.ye });
  },
  steps: [
    [r`\begin{bmatrix}\bl a\\\bl c\end{bmatrix},\ \begin{bmatrix}\ye b\\\ye d\end{bmatrix}`, r`Read the matrix as two column vectors. They are where the matrix sends the unit square, and they form a parallelogram. The determinant is its area.`],
    [r`\text{box}=(\bl a+\ye b)(\bl c+\ye d)=\bl{ac}+\bl a\ye d+\ye b\bl c+\ye{bd}`, r`Put it inside a rectangle. We find the area by removing everything outside the parallelogram.`],
    [r`\text{triangles}=2\cdot\tfrac12\or{ac}+2\cdot\tfrac12\te{bd}=\or{ac}+\te{bd}`, r`Two orange triangles have legs $a$ and $c$. Two green ones have legs $b$ and $d$.`],
    [r`\text{corner rectangles}=2\,\ye{bc}`, r`Two yellow rectangles are left in the corners, each $b$ by $c$. (If $ad<bc$, the sides trade places, and these are $a$ by $d$.)`],
    [r`\det=(ac+ad+bc+bd)-ac-bd-2bc=\bl a\ye d-\ye b\bl c`, r`Almost everything cancels.`],
    [r`\bl a\ye d-\ye b\bl c=0\quad\text{exactly when}\quad\text{the columns are parallel}`, r`If the area is zero, the matrix flattens the plane onto a line, and that cannot be undone. If the columns are in the opposite rotation order, the result is negative: the plane was flipped over.`],
  ],
  memory: { title: 'Down minus up', text: r`Draw an X on the matrix. Multiply down the main diagonal, then subtract the product going up the other one.`, tex: r`\begin{bmatrix}\te{\searrow}&\re{\nearrow}\\\re{\nearrow}&\te{\searrow}\end{bmatrix}\;=\;\te{ad}-\re{bc}` },
  checks: [() => { const a = R(1, 4), b = R(0, 1), c = R(0, 1), d = R(1, 4), P = [[0, 0], [a, c], [a + b, c + d], [b, d]]; let A = 0; P.forEach((q, i) => { const n = P[(i + 1) % 4]; A += q[0] * n[1] - n[0] * q[1]; }); return [A / 2, a * d - b * c]; }],
};

const gridUnder = (g, M, o) => { for (let i = -6; i <= 6; i++) { const T = (x, y) => [M[0] * x + M[1] * y, M[2] * x + M[3] * y]; g.seg(T(i, -6), T(i, 6), { w: i ? 1.5 : 3, ...o, a: (o.a ?? 1) * (i ? 0.55 : 1) }); g.seg(T(-6, i), T(6, i), { w: i ? 1.5 : 3, ...o, a: (o.a ?? 1) * (i ? 0.55 : 1) }); } };
const inverseMatrix = {
  slug: 'inverse-matrix', name: 'Inverse of a 2 × 2 matrix',
  tex: r`\begin{bmatrix}\bl a&\ye b\\\re c&\te d\end{bmatrix}^{-1}=\frac{1}{\bl a\te d-\ye b\re c}\begin{bmatrix}\te d&-\ye b\\-\re c&\bl a\end{bmatrix}`,
  assume: r`$\bl a\te d-\ye b\re c\neq0$.`,
  params: { a: [1.5, 1, 2, 0.1, 'a', 'bl'], b: [0.6, -0.8, 0.8, 0.1, 'b', 'ye'], c: [0.4, -0.8, 0.8, 0.1, 'c', 're'], d: [1.2, 1, 2, 0.1, 'd', 'te'] },
  live: (p) => { const D = p.a * p.d - p.b * p.c; return r`${mat(p)}^{-1}=\begin{bmatrix}${f(p.d / D)}&${f(-p.b / D)}\\${f(-p.c / D)}&${f(p.a / D)}\end{bmatrix}`; },
  view: [-4.2, 4.2, -2.9, 2.9],
  draw(g, p) {
    const { a, b, c, d } = p, D = a * d - b * c, I = [1, 0, 0, 1], A = [a, b, c, d], DI = [D, 0, 0, D];
    let M = mix(I, A, g.on(1)); M = mix(M, DI, g.on(2)); M = mix(M, I, g.on(3)); M = mix(M, A, g.on(4) * (1 - g.on(5))); 
    gridUnder(g, I, { c: C.dk }); gridUnder(g, M, { c: C.bl, a: 0.8 });
    const T = (x, y) => [M[0] * x + M[1] * y, M[2] * x + M[3] * y];
    g.poly([T(0, 0), T(1, 0), T(1, 1), T(0, 1)], { c: C.pu, fill: 0.4, w: 3 }); g.arrow([0, 0], T(1, 0), { c: C.te, w: 6 }); g.arrow([0, 0], T(0, 1), { c: C.or, w: 6 });
    const msg = g.on(5) > 0.5 ? 'solved: the arrow is back where it started' : g.on(4) > 0.5 ? 'A moved an unknown point here' : g.on(3) > 0.5 ? 'then divide by the determinant' : g.on(2) > 0.5 ? `every length is now × ${f(D)}` : g.on(1) > 0.5 ? 'after A' : 'before';
    g.text([-4.2, 2.75], msg, { at: 'w', size: 1.1 });
    const z = g.on(4), Q = T(1.5, 1); g.arrow([0, 0], Q, { c: C.wh, w: 5, a: z }); g.label(Q, g.on(5) > 0.5 ? r`\vec x` : r`\vec v=A\vec x`, { a: z, dy: 18 });
  },
  steps: [
    [r`A=\begin{bmatrix}\bl a&\ye b\\\re c&\te d\end{bmatrix}`, r`A matrix moves the plane. The inverse is the matrix that moves everything back.`],
    [r`A^{-1}A=\begin{bmatrix}1&0\\0&1\end{bmatrix}`, r`Here is the grid after $A$. We are looking for a second move that returns every line to its place.`],
    [r`\begin{bmatrix}\te d&-\ye b\\-\re c&\bl a\end{bmatrix}\begin{bmatrix}\bl a&\ye b\\\re c&\te d\end{bmatrix}=\begin{bmatrix}\bl a\te d-\ye b\re c&0\\0&\bl a\te d-\ye b\re c\end{bmatrix}`, r`Try this matrix. Multiply it out: the off-diagonal entries are $db-bd=0$ and $-ca+ac=0$. The grid is straight again, only scaled.`],
    [r`A^{-1}=\frac{1}{\bl a\te d-\ye b\re c}\begin{bmatrix}\te d&-\ye b\\-\re c&\bl a\end{bmatrix}`, r`The scale is the determinant in every direction, so divide by it. This is why the determinant cannot be 0. Multiplying in the other order also gives the identity, so this really is the inverse.`],
    [r`A\vec x=\vec v`, r`This solves systems of two equations. An unknown point $\vec x$ was moved by $A$, and we only see where it ended up.`],
    [r`\vec x=A^{-1}\vec v`, r`Apply the inverse on the left of both sides. The grid goes back, and it takes the point with it.`],
  ],
  memory: { made: true, title: 'Swap, flip, shrink', text: r`Swap the main diagonal ($a$ and $d$). Flip the signs of the other two ($b$ and $c$). Shrink by the determinant. If the determinant is 0 you cannot shrink by it, so there is no inverse.` },
  checks: [() => { const a = R(1, 3), b = R(-1, 1), c = R(-1, 1), d = R(2, 3), D = a * d - b * c; return [(d * a - b * c) / D, 1]; }, () => { const a = R(1, 3), b = R(-1, 1), c = R(-0.9, 0.9), d = R(2, 3), D = a * d - b * c, x = R(-3, 3), y = R(-3, 3), v = [a * x + b * y, c * x + d * y]; return [(d * v[0] - b * v[1]) / D + (-c * v[0] + a * v[1]) / D, x + y]; }],
};

const rotation = {
  slug: 'rotation-matrix', name: 'Rotation matrix',
  tex: r`R=\begin{bmatrix}\cos\te\theta&-\sin\te\theta\\\sin\te\theta&\cos\te\theta\end{bmatrix}`,
  assume: r`Rotates counterclockwise about the origin by $\te\theta$.`,
  params: { q: [0.7, -3.1, 3.1, 0.01, r`\theta`, 'te'], x: [1.6, -2, 2, 0.1, 'x', 'bl'], y: [0.8, -1.8, 1.8, 0.1, 'y', 'ye'] },
  live: (p) => r`R\begin{bmatrix}${f(p.x)}\\${f(p.y)}\end{bmatrix}=\begin{bmatrix}${f(p.x * cos(p.q) - p.y * sin(p.q))}\\${f(p.x * sin(p.q) + p.y * cos(p.q))}\end{bmatrix}`,
  view: [-3.2, 3.2, -2.1, 2.1],
  draw(g, p) {
    const q = p.q * (1 + g.on(5)), o = [0, 0], s1 = g.on(1), s2 = g.on(2), s3 = g.on(3), qi = q * s1, qj = q * s2, I = polar(1, qi), J = polar(1, PI / 2 + qj), v = [p.x, p.y], w = rot(v, q * s3);
    const k = q * s3; gridUnder(g, [cos(k), -sin(k), sin(k), cos(k)], { c: C.bl, a: 0.3 * s3 }); g.axes(); g.circle(o, 1, { c: C.gy, w: 2 });
    g.arrow(o, I, { c: C.te, w: 7 }); g.label(I, s1 > 0.5 ? r`(\cos\theta,\sin\theta)` : r`\mathbf i=(1,0)`, { c: C.te, at: 'w', dx: 12, dy: -8, a: 1 - g.on(3) }); g.arrow(o, J, { c: C.or, w: 7 }); g.label(J, s2 > 0.5 ? r`(-\sin\theta,\cos\theta)` : r`\mathbf j=(0,1)`, { c: C.or, at: 'e', dx: -12, dy: 10, a: 1 - g.on(3) });
    if (s1 > 0.01) g.angle(o, 0, qi, { c: C.te, r: 0.3, a: s1 }); if (s2 > 0.01) g.angle(o, PI / 2, PI / 2 + qj, { c: C.or, r: 0.3, a: s2 });
    if (s3 > 0.01) { const e = [I[0] * p.x, I[1] * p.x]; g.seg(o, e, { c: C.te, w: 3, dash: 7, a: s3 }); g.seg(e, w, { c: C.or, w: 3, dash: 7, a: s3 }); g.arrow(o, v, { c: C.gy, w: 4, a: 0.6 }); g.arrow(o, w, { c: C.pu, w: 6 }); g.label(w, r`R\vec v`, { c: C.pu, dy: w[1] >= 0 ? 18 : -18, a: s3 }); g.label(v, r`\vec v`, { c: C.gy, dy: v[1] >= 0 ? 18 : -18 }); }
    g.handle(v, (x, y) => { p.x = x; p.y = y; }, { c: C.wh, a: s3 });
    if (s3 < 0.5) g.handle(polar(1.5, q), (x, y) => { p.q = atan2(y, x); }, { c: C.te, a: s1 });
  },
  steps: [
    [r`\mathbf i=\begin{bmatrix}1\\0\end{bmatrix},\quad\mathbf j=\begin{bmatrix}0\\1\end{bmatrix}`, r`A matrix is decided by where it sends these two arrows: its columns are exactly those two landing spots.`],
    [r`\te{R\mathbf i=\begin{bmatrix}\cos\theta\\\sin\theta\end{bmatrix}}`, r`Turn $\mathbf i$ by $\theta$. It lands on the unit circle at angle $\theta$, and we know those coordinates.`],
    [r`\or{R\mathbf j=\begin{bmatrix}\cos(\theta+90^\circ)\\\sin(\theta+90^\circ)\end{bmatrix}=\begin{bmatrix}-\sin\theta\\\cos\theta\end{bmatrix}}`, r`$\mathbf j$ starts at $90^\circ$, so it lands at $\theta+90^\circ$. The sum identities simplify that.`],
    [r`R(\bl x\mathbf i+\ye y\mathbf j)=\bl x\,\te{\begin{bmatrix}\cos\theta\\\sin\theta\end{bmatrix}}+\ye y\,\or{\begin{bmatrix}-\sin\theta\\\cos\theta\end{bmatrix}}`, r`Rotation carries the whole grid along, so a vector built from $x$ and $y$ steps is still built from the same steps, now tilted.`],
    [r`R\vec v=\begin{bmatrix}\cos\te\theta&-\sin\te\theta\\\sin\te\theta&\cos\te\theta\end{bmatrix}\begin{bmatrix}\bl x\\\ye y\end{bmatrix}`, r`Put the two landing spots side by side as columns. That is the matrix.`],
    [r`R\cdot R=\begin{bmatrix}\cos^2\te\theta-\sin^2\te\theta&-2\sin\te\theta\cos\te\theta\\2\sin\te\theta\cos\te\theta&\cos^2\te\theta-\sin^2\te\theta\end{bmatrix}=\text{rotation by }2\te\theta`, r`Rotate twice and compare entries: the double angle identities appear on their own.`],
  ],
  memory: { made: true, title: 'Cos, sin down the left, then turn it', text: r`First column: $(\cos\theta,\sin\theta)$, the unit circle point. The second column is the same pair swapped, with the minus on top. Test with $\theta=0$: you must get the identity matrix.` },
  checks: [() => { const q = R(-3, 3), v = [R(-3, 3), R(-3, 3)], l = hypot(...v), t = atan2(v[1], v[0]); return [v[0] * cos(q) - v[1] * sin(q), l * cos(t + q)]; }, () => { const q = R(-3, 3); return [cos(q) ** 2 - sin(q) ** 2, cos(2 * q)]; }],
};

export default { n: 7, name: 'Vectors and matrices', short: 'Vectors', blurb: 'Arrows, shadows, and grids that move.', formulas: [magnitude, dotp, projection, determinant, inverseMatrix, rotation] };
