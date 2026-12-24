import { r, C, f, lerp, mix, polar, R, PI, deg, clamp } from '../kit.js';
const { sin, cos, sqrt, acos, abs, hypot } = Math;
const dist = (p, q) => hypot(p[0] - q[0], p[1] - q[1]);

// A at the origin, B on the x-axis, C free
const setup = (p) => { const A = [0, 0], B = [p.c, 0], K = [p.x, p.y], a = dist(B, K), b = dist(A, K), AA = Math.atan2(p.y, p.x), BB = Math.atan2(p.y, p.c - p.x); return { A, B, K, a, b, c: p.c, AA, BB, CC: PI - AA - BB }; };
const triangle = (g, s, o = {}) => {
  g.poly([s.A, s.B, s.K], { c: C.wh, fill: 0.07, w: 0 });
  g.seg(s.B, s.K, { c: C.bl, w: 5 }); g.seg(s.A, s.K, { c: C.ye, w: 5 }); g.seg(s.A, s.B, { c: C.te, w: 5 });
  g.label(mix(s.B, s.K, 0.5), 'a', { c: C.bl, dx: 16, dy: 10 }); g.label(mix(s.A, s.K, 0.5), 'b', { c: C.ye, dx: -14, dy: 12 }); if (!o.noc) g.label(mix(s.A, s.B, 0.5), 'c', { c: C.te, dy: -18 });
  g.angle(s.A, 0, s.AA, { c: C.bl, label: 'A' }); g.angle(s.B, PI - s.BB, PI, { c: C.ye, label: 'B' }); const k = Math.atan2(-s.K[1], -s.K[0]); g.angle(s.K, k, k + s.CC, { c: C.te, label: 'C', r: g.u(26) });
};
const P0 = { x: [1.9, 0.6, 4.2, 0.05, r`C_x`, 'gy'], y: [2.7, 1.2, 3.2, 0.05, r`C_y`, 'gy'], c: [5, 3.4, 5.6, 0.1, 'c', 'te'] };

const lawSines = {
  slug: 'law-of-sines', name: 'Law of sines',
  tex: r`\frac{\bl a}{\sin\bl A}=\frac{\ye b}{\sin\ye B}=\frac{\te c}{\sin\te C}`,
  assume: r`Any triangle. Side $a$ is across from angle $A$, and so on.`,
  params: P0,
  live: (p) => { const s = setup(p); return r`\frac{${f(s.a)}}{\sin ${f(deg(s.AA), 1)}^\circ}=${f(s.a / sin(s.AA))}\qquad\frac{${f(s.b)}}{\sin ${f(deg(s.BB), 1)}^\circ}=${f(s.b / sin(s.BB))}\qquad\frac{${f(s.c)}}{\sin ${f(deg(s.CC), 1)}^\circ}=${f(s.c / sin(s.CC))}`; },
  view: (p, on) => { const s = setup(p), e = on(5), Rr = s.c / sin(s.CC) / 2, m = [p.c / 2, sqrt(Math.max(0, Rr * Rr - p.c ** 2 / 4)) * (s.CC > PI / 2 ? -1 : 1)]; return mix([-0.7, p.c + 0.7, -0.7, Math.max(p.y, 2.4) + 0.5], [m[0] - Rr, m[0] + Rr, m[1] - Rr, m[1] + Rr], e); },
  draw(g, p) {
    const s = setup(p), F = [p.x, 0], h = g.during(1, 3), e4 = g.during(4, 4), e5 = g.on(5);
    if (e5 > 0.01) { const Rr = s.c / sin(s.CC) / 2, m = [p.c / 2, sqrt(Math.max(0, Rr * Rr - p.c ** 2 / 4)) * (s.CC > PI / 2 ? -1 : 1)], D = [2 * m[0] - s.B[0], 2 * m[1] - s.B[1]]; g.circle(m, Rr, { c: C.pu, w: 3, a: e5, d: e5 }); g.seg(s.B, D, { c: C.pu, w: 4, a: e5 }); g.seg(s.A, D, { c: C.gy, w: 2, dash: 7, a: e5 }); g.label(mix(s.B, D, 0.5), '2R', { c: C.pu, dy: 16, dx: 10, a: e5 }); g.dot(m, { c: C.pu, a: e5 }); }
    triangle(g, s);
    g.seg(s.K, F, { c: C.or, w: 4, dash: 9, a: h }); g.label(mix(F, s.K, 0.45), 'h', { c: C.or, at: 'w', dx: 9, a: h }); g.square(F, s.B, s.K, { a: h });
    if (e4 > 0.01) { const d = p.c * cos(s.AA), Q = polar(d, s.AA); g.seg(s.A, Q, { c: C.gy, w: 2, dash: 6, a: e4 }); g.seg(s.B, Q, { c: C.or, w: 4, dash: 9, a: e4 }); g.label(mix(s.B, Q, 0.55), 'k', { c: C.or, dy: -15, dx: -6, a: e4 }); g.square(Q, s.B, s.A, { a: e4 }); }
    g.handle(s.K, (x, y) => { p.x = x; p.y = y; }, { c: C.te });
  },
  steps: [
    [r`\text{sides }\bl a,\ye b,\te c\ \text{ across from angles }\bl A,\ye B,\te C`, r`Right triangle trig needs a right angle, and this triangle has none. So we make one.`],
    [r`\sin\bl A=\frac{\or h}{\ye b}\quad\text{so}\quad\or h=\ye b\sin\bl A`, r`Drop a height from $C$. In the right triangle on the left, $h$ is opposite $A$ and $b$ is the hypotenuse.`],
    [r`\sin\ye B=\frac{\or h}{\bl a}\quad\text{so}\quad\or h=\bl a\sin\ye B`, r`The same height is also a side of the right triangle on the other side. If the triangle is obtuse the height falls outside, but $\sin(180^\circ-B)=\sin B$, so nothing changes.`],
    [r`\ye b\sin\bl A=\bl a\sin\ye B\quad\text{so}\quad\frac{\bl a}{\sin\bl A}=\frac{\ye b}{\sin\ye B}`, r`Two expressions for one height, so they are equal. Divide by $\sin A\sin B$, which is not 0 in a triangle.`],
    [r`\te c\sin\bl A=\bl a\sin\te C\quad\text{so}\quad\frac{\bl a}{\sin\bl A}=\frac{\te c}{\sin\te C}`, r`Drop a height from $B$ instead. The same argument links $a$ and $c$, so all three ratios are equal.`],
    [r`\frac{\bl a}{\sin\bl A}=\frac{\ye b}{\sin\ye B}=\frac{\te c}{\sin\te C}=2R`, r`A bonus: the shared value is the diameter of the circle through all three corners. The angle at the top of the purple triangle stands on the same side $c$, so it equals $C$ or $180^\circ-C$. Either way its sine is $\frac{c}{2R}=\sin C$.`],
  ],
  memory: { made: true, title: 'Everyone sits across from their partner', text: r`Each side is divided by the sine of the angle across from it. Use it when you know a full pair, a side and its opposite angle: ASA, AAS or SSA. If you have no pair, use the law of cosines.` },
  checks: [() => { const s = setup({ x: R(0.6, 4), y: R(1, 3), c: R(4, 6) }); return [s.a / sin(s.AA), s.b / sin(s.BB)]; }, () => { const s = setup({ x: R(0.6, 4), y: R(1, 3), c: R(4, 6) }); return [s.a / sin(s.AA), (s.a * s.b * s.c) / (2 * 0.5 * s.a * s.b * sin(s.CC))]; }],
};

const lawCosines = {
  slug: 'law-of-cosines', name: 'Law of cosines',
  tex: r`\te c^2=\bl a^2+\ye b^2-2\bl a\ye b\cos\te C`,
  assume: r`Any triangle. $C$ is the angle between $\bl a$ and $\ye b$.`,
  params: { a: [3, 1.5, 4, 0.1, 'a', 'bl'], b: [4.4, 2.5, 5, 0.1, 'b', 'ye'], C: [58, 25, 140, 1, 'C^\\circ', 'te'] },
  live: (p) => { const c2 = p.a ** 2 + p.b ** 2 - 2 * p.a * p.b * cos((p.C * PI) / 180); return r`c^2=${f(p.a ** 2)}+${f(p.b ** 2)}-2(${f(p.a)})(${f(p.b)})(${f(cos((p.C * PI) / 180), 3)})=${f(c2)},\quad c=${f(sqrt(c2))}`; },
  view: (p) => [Math.min(-0.6, p.a * cos((p.C * PI) / 180) - 0.5), p.b + 0.6, -0.7, Math.max(2.6, p.a * sin((p.C * PI) / 180)) + 0.5],
  draw(g, p) {
    const q = lerp((p.C * PI) / 180, PI / 2, g.on(6)), K = [0, 0], A = [p.b, 0], B = polar(p.a, q), F = [B[0], 0], e = g.on(1) * (1 - g.on(6)), ob = B[0] < 0;
    g.poly([K, A, B], { c: C.wh, fill: 0.07, w: 0 });
    g.poly([F, A, B], { c: C.or, fill: 0.16, w: 0, a: g.during(2, 3) }); g.poly([K, F, B], { c: C.bl, fill: 0.3, w: 0, a: g.during(4, 4) });
    g.seg(K, B, { c: C.bl, w: 5 }); g.seg(K, A, { c: C.ye, w: 5 }); g.seg(A, B, { c: C.te, w: 6 });
    g.label(mix(K, B, 0.5), 'a', { c: C.bl, dx: -14, dy: 10 }); g.label(mix(A, B, 0.5), 'c', { c: C.te, dx: 12, dy: 14 }); g.label([p.b / 2, 0], 'b', { c: C.ye, dy: -18, a: 1 - e }); g.angle(K, 0, q, { c: C.te, label: 'C' });
    g.seg(F, B, { c: C.or, w: 4, dash: 9, a: e, d: e }); g.label(mix(F, B, 0.4), r`a\sin C`, { c: C.or, at: ob ? 'e' : 'w', dx: ob ? -8 : 9, a: e }); g.square(F, A, B, { a: e });
    if (ob) g.seg(F, K, { c: C.pu, w: 3, dash: 7, a: e }); else g.seg(K, F, { c: C.pu, w: 6, a: e, d: e });
    g.label([B[0] / 2, 0], r`a\cos C`, { c: C.pu, dy: -18, a: e * (abs(B[0]) > 0.75) }); g.seg(F, A, { c: C.ye, w: 6, a: e * (ob ? 0 : 1) }); g.label([(B[0] + p.b) / 2, 0], r`b-a\cos C`, { c: C.ye, dy: -18, a: e });
    g.square(K, A, B, { a: g.on(6) });
    g.handle(B, (x, y) => { p.a = hypot(x, y); p.C = deg(Math.atan2(y, x)); }, { c: C.te, a: 1 - g.on(6) });
  },
  steps: [
    [r`\te c=\;?`, r`We know two sides and the angle between them. There is no complete side-angle pair, so the law of sines cannot start.`],
    [r`\or{\text{height}}=\bl a\sin\te C,\qquad\pu{\text{foot}}=\bl a\cos\te C`, r`Drop a height onto side $b$. It splits $b$ into $a\cos C$ and the rest, $b-a\cos C$. If $C$ is obtuse, the cosine is negative and the foot is on the other side, which the formula already handles.`],
    [r`\te c^2=(\bl a\sin\te C)^2+(\ye b-\bl a\cos\te C)^2`, r`Pythagorean theorem in the shaded right triangle.`],
    [r`\te c^2=\bl a^2\sin^2\te C+\ye b^2-2\bl a\ye b\cos\te C+\bl a^2\cos^2\te C`, r`Expand the square: first squared, minus twice the product, plus last squared.`],
    [r`\te c^2=\bl a^2\left(\sin^2\te C+\cos^2\te C\right)+\ye b^2-2\bl a\ye b\cos\te C`, r`Group the two terms with $a^2$. They belong to the right triangle on the left, whose hypotenuse is $a$.`],
    [r`\te c^2=\bl a^2+\ye b^2-2\bl a\ye b\cos\te C`, r`Use $\sin^2C+\cos^2C=1$.`],
    [r`\te C=90^\circ\quad\text{so}\quad\cos\te C=0\quad\text{so}\quad\te c^2=\bl a^2+\ye b^2`, r`Open the angle to $90^\circ$ and the correction disappears. The Pythagorean theorem is a special case.`],
  ],
  memory: { made: true, title: 'Pythagoras with a correction', text: r`Write $c^2=a^2+b^2$ first. Then fix it for the angle: minus $2ab\cos C$. The letter on the left and the letter inside the cosine always match. Less than $90^\circ$ makes $c$ shorter, more makes it longer.` },
  checks: [() => { const a = R(1, 5), b = R(1, 5), c = R(0.2, 3), B = polar(a, c); return [dist([b, 0], B) ** 2, a * a + b * b - 2 * a * b * cos(c)]; }],
};

const areaSine = {
  slug: 'triangle-area', name: 'Triangle area from two sides',
  tex: r`\text{Area}=\tfrac12\bl a\,\ye b\sin\te C`,
  assume: r`$C$ is the angle between $\bl a$ and $\ye b$.`,
  params: { a: [3, 1.5, 3.6, 0.1, 'a', 'bl'], b: [4, 2, 5, 0.1, 'b', 'ye'], C: [55, 20, 150, 1, 'C^\\circ', 'te'] },
  live: (p) => r`\tfrac12(${f(p.a)})(${f(p.b)})\sin ${f(p.C, 0)}^\circ=${f(0.5 * p.a * p.b * sin((p.C * PI) / 180))}`,
  view: (p) => { const x = p.a * cos((p.C * PI) / 180); return [Math.min(-0.5, x - 0.3), Math.max(p.b, p.b + x) + 0.5, -0.6, Math.max(2.4, p.a * sin((p.C * PI) / 180)) + 0.4]; },
  draw(g, p) {
    const q = (p.C * PI) / 180, K = [0, 0], A = [p.b, 0], B = polar(p.a, q), F = [B[0], 0], S = [A[0] + B[0], B[1]], e = g.on(1), d = g.on(3), M = mix(A, B, 0.5);
    const turn = (P) => { const t = PI * d, x = P[0] - M[0], y = P[1] - M[1]; return [M[0] + x * cos(t) - y * sin(t), M[1] + x * sin(t) + y * cos(t)]; };
    if (d > 0.01) g.poly([turn(K), turn(A), turn(B)], { c: C.pu, fill: 0.22, w: 2.5, a: clamp(d * 4) });
    g.poly([K, A, B], { c: C.te, fill: 0.25, w: 0 }); g.seg(K, B, { c: C.bl, w: 5 }); g.seg(K, A, { c: C.ye, w: 5 }); g.seg(A, B, { c: C.wh, w: 3 });
    g.label(mix(K, B, 0.5), 'a', { c: C.bl, dx: -14, dy: 10 }); g.label([p.b / 2, 0], 'b', { c: C.ye, dy: -18 }); g.angle(K, 0, q, { c: C.te, label: 'C' });
    if (B[0] < 0) g.seg(F, K, { c: C.gy, w: 2, dash: 6, a: e }); g.seg(F, B, { c: C.or, w: 4, dash: 9, a: e, d: e }); g.label(mix(F, B, 0.5), g.on(1) > 0.5 ? r`h=a\sin C` : 'h', { c: C.or, at: B[0] < 0 ? 'e' : 'w', dx: B[0] < 0 ? -8 : 9, a: e }); g.square(F, A, B, { a: e }); void S;
    g.handle(B, (x, y) => { p.a = hypot(x, y); p.C = deg(Math.atan2(y, x)); }, { c: C.bl }); g.handle(A, (x) => { p.b = x; }, { c: C.ye });
  },
  steps: [
    [r`\text{Area}=\tfrac12\cdot\text{base}\cdot\text{height}`, r`We know two sides and the angle between them, but not the height.`],
    [r`\sin\te C=\frac{\or h}{\bl a}\quad\text{so}\quad\or h=\bl a\sin\te C`, r`Use $b$ as the base and drop the height. In that right triangle, $a$ is the hypotenuse. For an obtuse $C$ the height is outside, and $\sin(180^\circ-C)=\sin C$ gives the same value.`],
    [r`\text{Area}=\tfrac12\,\ye b\,(\bl a\sin\te C)=\tfrac12\bl a\ye b\sin\te C`, r`Substitute the height.`],
    [r`\text{parallelogram}=\bl a\,\ye b\sin\te C`, r`Rotate a copy about the midpoint of the third side. Together they make a parallelogram with base $b$ and height $a\sin C$, and our triangle is half of it.`],
    [r`\sin90^\circ=1\quad\text{so}\quad\text{the largest area is }\tfrac12\bl a\ye b`, r`Drag the corner. With $a$ and $b$ fixed, the area is greatest when they are perpendicular.`],
  ],
  memory: { made: true, title: 'Half a sandwich', text: r`Two slices of bread, $a$ and $b$, with the angle as the filling between them. Cut it in half: $\frac12ab\sin C$. The angle must be the one inside the sandwich.` },
  checks: [() => { const a = R(1, 5), b = R(1, 5), c = R(0.1, 3), B = polar(a, c); return [abs(b * B[1]) / 2, 0.5 * a * b * sin(c)]; }],
};

const heron = {
  slug: 'herons-formula', name: 'Heron’s formula',
  tex: r`K=\sqrt{s(s-\bl a)(s-\ye b)(s-\te c)},\qquad s=\frac{\bl a+\ye b+\te c}{2}`,
  assume: r`The three sides must form a triangle, so each of $s-a$, $s-b$, $s-c$ is positive. The sliders set those three lengths.`,
  params: { u: [1.4, 0.6, 3, 0.1, 's-a', 'bl'], v: [2.4, 0.6, 3, 0.1, 's-b', 'ye'], w: [1.8, 0.6, 3, 0.1, 's-c', 'te'] },
  live: (p) => { const s = p.u + p.v + p.w; return r`a=${f(s - p.u)},\ b=${f(s - p.v)},\ c=${f(s - p.w)}:\quad K=\sqrt{${f(s)}\cdot${f(p.u)}\cdot${f(p.v)}\cdot${f(p.w)}}=${f(sqrt(s * p.u * p.v * p.w))}`; },
  view: (p, on) => { const s = p.u + p.v + p.w, c = s - p.w, h = (2 * sqrt(s * p.u * p.v * p.w)) / c; return [Math.min(-0.6, 0), lerp(Math.max(c, s) + 0.5, 2 * s + 1.6, on(3) * (1 - on(5))), -1.5, h + 0.5]; },
  draw(g, p) {
    const { u, v, w } = p, s = u + v + w, a = s - u, b = s - v, c = s - w, KK = sqrt(s * u * v * w), h = (2 * KK) / c, x = sqrt(Math.max(0, b * b - h * h)) * (a * a > b * b + c * c ? -1 : 1), A = [0, 0], B = [c, 0], P = [x, h], rr = KK / s, I = [u, rr], e = g.on(5), sm = g.on(6);
    const on = (p1, p2, d) => mix(p1, p2, d / dist(p1, p2)), T1 = [u, 0], T2 = on(B, P, v), T3 = on(A, P, u);
    g.poly([A, B, P], { c: C.wh, fill: 0.08, w: 0 });
    const ang = Math.atan2(h, x), k = Math.atan2(-h, -x), cc = acos((a * a + b * b - c * c) / (2 * a * b));
    g.seg(B, P, { c: C.bl, w: 5, a: 1 - e }); g.seg(A, P, { c: C.ye, w: 5, a: 1 - e }); g.seg(A, B, { c: C.te, w: 5, a: 1 - e }); void ang;
    g.label(mix(B, P, 0.5), 'a', { c: C.bl, dx: 16, dy: 10 }); g.label(mix(A, P, 0.5), 'b', { c: C.ye, dx: -14, dy: 12 }); g.label([c / 2, 0], 'c', { c: C.te, dy: -18, a: (1 - sm) * (1 - g.on(3) * (1 - g.on(5))) }); g.angle(P, k, k + cc, { c: C.te, label: 'C', a: 1 - e, r: g.u(26) });
    const hh = g.during(0, 2), F = [x, 0], ft = g.during(1, 2), b3 = g.during(3, 3), b4 = g.during(4, 4);
    g.seg(P, F, { c: C.or, w: 3, dash: 8, a: hh }); g.label(mix(P, F, 0.55), g.on(1) > 0.5 ? '' : r`h`, { c: C.or, at: 'w', dx: 8, a: hh });
    const bk = [P[0] + ((B[0] - P[0]) * b * cos(cc)) / a, P[1] + ((B[1] - P[1]) * b * cos(cc)) / a]; g.seg(A, bk, { c: C.or, w: 4, a: ft }); g.square(bk, A, P, { a: ft }); g.seg(P, bk, { c: C.pu, w: 7, a: ft }); g.label(mix(A, bk, 0.55), r`b\sin C`, { c: C.or, dy: -16, dx: 8, a: ft }); g.label(mix(P, bk, 0.5), r`b\cos C`, { c: C.pu, at: 'w', dx: 26, dy: 14, a: ft });
    const bars = (list, al) => list.forEach(([l, n, col], i) => { const y = -0.45 - i * 0.3; g.seg([0, y], [Math.max(0.02, l), y], { c: col, w: 8, a: al }); g.label([Math.max(0.02, l), y], n, { c: col, at: 'w', dx: 10, a: al, size: 0.9 }); });
    bars([[a + b, 'a+b', C.pu], [c, 'c', C.te], [abs(a - b), '|a-b|', C.or]], b3); bars([[a + b + c, 'a+b+c', C.wh], [a + b - c, 'a+b-c', C.te], [c + a - b, 'c+a-b', C.ye], [c - a + b, 'c-a+b', C.bl]], b4);
    if (e > 0.01) {
      g.circle(I, rr, { c: C.pu, w: 3, a: e, fill: 0.1 }); for (const T of [T1, T2, T3]) g.seg(I, T, { c: C.pu, w: 2, dash: 6, a: e });
      for (const [q1, q2, col] of [[A, T1, C.bl], [A, T3, C.bl], [B, T1, C.ye], [B, T2, C.ye], [P, T2, C.te], [P, T3, C.te]]) g.seg(q1, q2, { c: col, w: 7, a: e });
    }
    if (sm > 0.01) { const y = -0.75; let q = 0; for (const [d, col, n] of [[u, C.bl, 's-a'], [v, C.ye, 's-b'], [w, C.te, 's-c']]) { g.seg([q, y], [q + d, y], { c: col, w: 9, a: sm }); g.label([q + d / 2, y], n, { c: col, dy: 17, a: sm }); q += d; } g.seg([0, y - 0.3], [s, y - 0.3], { c: C.wh, w: 3, a: sm }); g.label([s / 2, y - 0.3], 's', { dy: -14, a: sm }); }
  },
  steps: [
    [r`K=\tfrac12\bl a\ye b\sin\te C\quad\text{so}\quad16K^2=4\bl a^2\ye b^2\sin^2\te C`, r`Start from the area formula we have. Square it to prepare for a Pythagorean identity, and multiply by 16 to avoid fractions later.`],
    [r`16K^2=4\bl a^2\ye b^2(1-\cos^2\te C)`, r`We want only sides, so the angle has to go. Cosine is easier to replace than sine.`],
    [r`\cos\te C=\frac{\bl a^2+\ye b^2-\te c^2}{2\bl a\ye b}\quad\text{so}\quad16K^2=(2\bl a\ye b)^2-(\bl a^2+\ye b^2-\te c^2)^2`, r`Solve the law of cosines for $\cos C$ and substitute. The $4a^2b^2$ cancels the denominator.`],
    [r`16K^2=\big[(\bl a+\ye b)^2-\te c^2\big]\big[\te c^2-(\bl a-\ye b)^2\big]`, r`Difference of squares: $(2ab+a^2+b^2-c^2)(2ab-a^2-b^2+c^2)$. Each bracket contains a perfect square.`],
    [r`16K^2=(\bl a+\ye b+\te c)(\bl a+\ye b-\te c)(\te c+\bl a-\ye b)(\te c-\bl a+\ye b)`, r`Both brackets are differences of squares again. Factor them.`],
    [r`2s=\bl a+\ye b+\te c\quad\text{so}\quad\bl a+\ye b-\te c=2(s-\te c),\ \text{and so on}`, r`Name half the perimeter $s$. In the picture, the inscribed circle touches each side, and the two tangents from a corner are equal. Those three lengths are exactly $s-a$, $s-b$ and $s-c$.`],
    [r`16K^2=16\,s(s-\bl a)(s-\ye b)(s-\te c)\quad\text{so}\quad K=\sqrt{s(s-\bl a)(s-\ye b)(s-\te c)}`, r`Four factors of 2 make 16, which cancels. The three colored lengths laid end to end have total length $s$.`],
  ],
  memory: { made: true, title: 'Semi, then subtract each side', text: r`$s$ is for semi, half the perimeter. Under the root goes $s$ by itself, then $s$ minus each side, one per side. Four lengths multiplied make length to the fourth, and the root brings it back to area.` },
  checks: [() => { const u = R(0.5, 3), v = R(0.5, 3), w = R(0.5, 3), s = u + v + w, a = s - u, b = s - v, c = s - w, q = acos((a * a + b * b - c * c) / (2 * a * b)); return [sqrt(s * u * v * w), 0.5 * a * b * sin(q)]; }, () => { const a = R(3, 4), b = R(3, 4), c = R(1, 5); return [(2 * a * b) ** 2 - (a * a + b * b - c * c) ** 2, (a + b + c) * (a + b - c) * (c + a - b) * (c - a + b)]; }],
};

const ambiguous = {
  slug: 'ambiguous-case', name: 'The ambiguous case (SSA)',
  tex: r`\or h=\ye b\sin A:\quad\begin{cases}\bl a<\or h&\text{no triangle}\\ \bl a=\or h&\text{one, right angle}\\ \or h<\bl a<\ye b&\text{two triangles}\\ \bl a\ge\ye b&\text{one triangle}\end{cases}`,
  assume: r`$A$ is acute, and we know $A$, $\ye b$ and $\bl a$. If $A$ is $90^\circ$ or more, there is one triangle when $a>b$ and none otherwise.`,
  params: { a: [2.7, 1, 5, 0.05, 'a', 'bl'], b: [4, 3, 4.5, 0.1, 'b', 'ye'], A: [35, 25, 55, 1, 'A^\\circ', 'te'] },
  live: (p) => { const h = p.b * sin((p.A * PI) / 180), n = p.a < h - 0.025 ? 0 : p.a < h + 0.025 ? 1 : p.a < p.b ? 2 : 1; return r`h=${f(p.b)}\sin ${p.A}^\circ=${f(h)},\quad a=${f(p.a)}\quad\text{so}\quad\text{${['no triangle', 'one triangle', 'two triangles'][n]}}`; },
  view: (p) => [-0.5, 8.3, -0.9, 4.2],
  draw(g, p) {
    const q = (p.A * PI) / 180, h = p.b * sin(q), K = polar(p.b, q), F = [K[0], 0];
    const shown = [[2, h * 0.7], [3, h], [4, (h + p.b) / 2], [5, p.b * 1.18], [6, p.a]].reduce((v, [k, t]) => lerp(v, t, g.on(k)), p.a), a = shown, d = a * a - h * h;
    g.arrow([0, 0], [8.2, 0], { c: C.gy, w: 2 }); g.seg([0, 0], K, { c: C.ye, w: 5 }); g.label(mix([0, 0], K, 0.5), 'b', { c: C.ye, dx: -10, dy: 15 }); g.angle([0, 0], 0, q, { c: C.te, label: 'A', r: g.u(44) });
    const e = g.on(1); g.seg(F, K, { c: C.or, w: 3.5, dash: 8, a: e, d: e }); g.label(mix(F, K, 0.42), 'h', { c: C.or, dx: -12, a: e * (1 - g.during(3, 3)) }); g.square(F, [9, 0], K, { a: e });
    g.arc(K, a, -PI * 0.98, -0.02, { c: C.bl, w: 2, dash: 8, a: 0.6 });
    let hits = [];
    if (d >= -1e-6) { const w = sqrt(Math.max(0, d)); hits = w < 0.02 ? [F[0]] : [F[0] + w, F[0] - w].filter((x) => x > 0.02); }
    if (!hits.length) { g.seg(K, [K[0], K[1] - a], { c: C.bl, w: 5 }); g.label([K[0], K[1] - a / 2], 'a', { c: C.bl, at: 'w', dx: 10 }); g.text([K[0], K[1] - a], 'too short to reach', { c: C.re, at: 'w', dx: 14 }); }
    hits.forEach((x, i) => { g.poly([[0, 0], [x, 0], K], { c: i ? C.pu : C.bl, fill: 0.14, w: 0 }); g.seg(K, [x, 0], { c: i ? C.pu : C.bl, w: 5 }); g.label(mix(K, [x, 0], 0.55), 'a', { c: i ? C.pu : C.bl, at: x > F[0] ? 'w' : 'e', dx: x > F[0] ? 10 : -10 }); g.dot([x, 0], { c: i ? C.pu : C.bl, r: 8 }); g.label([x, 0], hits.length > 1 ? `B_${i + 1}` : 'B', { c: i ? C.pu : C.bl, dy: -20 }); });
    g.text([8.2, 3.9], ['no triangle', 'one triangle', 'two triangles'][hits.length], { at: 'e', size: 1.25, c: [C.re, C.te, C.or][hits.length] });
  },
  steps: [
    [r`\text{given }A,\ \ye b,\ \bl a`, r`Draw angle $A$ and side $b$. Side $a$ hangs from the top corner like a gate, and its other end must land on the bottom ray. Where can it land?`],
    [r`\or h=\ye b\sin A`, r`The shortest path from the corner to the ray is straight down. In the right triangle, that is $b\sin A$.`],
    [r`\bl a<\or h\quad\text{so}\quad\sin B=\frac{\ye b\sin A}{\bl a}>1`, r`Shorter than the shortest path: it cannot reach. The algebra agrees, because no sine is greater than 1.`],
    [r`\bl a=\or h\quad\text{so}\quad\sin B=1,\ B=90^\circ`, r`Exactly long enough: it touches at one point and makes a right angle.`],
    [r`\or h<\bl a<\ye b\quad\text{so}\quad\text{two landing points}`, r`Long enough to reach on both sides of the height. Both triangles have the given $A$, $b$ and $a$.`],
    [r`\bl a\ge\ye b\quad\text{so}\quad\text{one landing point}`, r`Now the inner swing lands on or behind the vertex $A$, so it does not make a triangle with angle $A$. Only the outer one counts.`],
    [r`B_1=\sin^{-1}\!\left(\frac{\ye b\sin A}{\bl a}\right),\qquad B_2=180^\circ-B_1`, r`To solve, use the law of sines for $B_1$, then test $B_2$. Keep $B_2$ only if $A+B_2<180^\circ$. Here $\sin^{-1}$ means the inverse function, not $\frac{1}{\sin}$. Move the slider for $a$ through all four cases.`],
  ],
  memory: { made: true, title: 'The swinging gate', text: r`Side $a$ is a gate hanging from the top corner. Too short, it swings free. Just right, it brushes the ground once. Longer, it hits the ground in front and behind. Longer than the post $b$, the back hit is past the corner and does not count.` },
  checks: [() => { const b = R(3, 5), A = R(0.4, 1), h = b * sin(A), a = R(h * 1.02, b), w = sqrt(a * a - h * h), x = b * cos(A) - w; return [dist([x, 0], polar(b, A)), a]; }, () => { const b = R(3, 5), A = R(0.4, 1), h = b * sin(A), a = R(h * 1.02, b), B1 = Math.asin((b * sin(A)) / a); return [a / sin(A), b / sin(PI - B1)]; }],
};

export default { n: 6, name: 'Triangles', blurb: 'Solving any triangle, with or without a right angle.', formulas: [lawSines, lawCosines, areaSine, heron, ambiguous] };
