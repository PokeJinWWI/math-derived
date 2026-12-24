import { r, C, f, lerp, mix, rot, polar, range, R, PI, TAU, deg, clamp } from '../kit.js';
import { hexagon } from './hexagon.js';
const { sin, cos, tan } = Math;

const quotient = {
  slug: 'quotient-reciprocal', name: 'Quotient and reciprocal identities',
  tex: r`\begin{gathered}\or{\tan\theta}=\frac{\bl{\sin\theta}}{\ye{\cos\theta}}\qquad\te{\cot\theta}=\frac{\ye{\cos\theta}}{\bl{\sin\theta}}\\[4pt] \pu{\sec\theta}=\frac{1}{\ye{\cos\theta}}\qquad\re{\csc\theta}=\frac{1}{\bl{\sin\theta}}\end{gathered}`,
  assume: r`Each identity needs its denominator to be nonzero. Secant, cosecant and cotangent are defined by these ratios for every such angle. The picture shows them as lengths, for an acute angle.`,
  params: { q: [0.72, 0.35, 1.2, 0.01, r`\theta`, 'wh'] },
  live: (p) => r`\theta=${f(deg(p.q), 0)}^\circ:\ \tan\theta=${f(tan(p.q))},\ \cot\theta=${f(1 / tan(p.q))},\ \sec\theta=${f(1 / cos(p.q))},\ \csc\theta=${f(1 / sin(p.q))}`,
  view: (p, on) => mix([-1.5, 2.1, -1.2, 1.45], [-0.75, Math.max(1.9, 1 / tan(p.q) + 0.4), -0.4, Math.max(1.4, tan(p.q) + 0.25)], on(1)),
  draw(g, p) {
    const q = p.q, P = polar(1, q), o = [0, 0], t = tan(q), a1 = g.during(1, 2), a3 = g.on(3), all = g.on(4), T1 = Math.max(a1, 0);
    g.circle(o, 1, { c: C.gy, w: 2.5, d: g.on(0) }); g.axes({ step: 0.5, a: 0.5 });
    g.seg(o, [P[0], 0], { c: C.ye, w: 6 }); g.seg([P[0], 0], P, { c: C.bl, w: 6 });
    g.label([P[0] / 2, 0], r`\cos\theta`, { c: C.ye, dy: -20 }); g.label([P[0], P[1] / 2], r`\sin\theta`, { c: C.bl, at: 'e', dx: -8 });
    const big = Math.max(T1, g.on(5) * 0.9);
    if (big > 0.01) { g.poly([o, [1, 0], [1, t]], { c: C.or, fill: 0.14, w: 0, a: big }); g.seg([1, 0], [1, t], { c: C.or, w: 6, a: big, d: g.on(1) }); g.label([1, t / 2], r`\tan\theta`, { c: C.or, at: 'w', dx: 10, a: big }); g.square([1, 0], o, [1, t], { a: big }); }
    const s = Math.max(g.during(2, 2), g.on(5)); g.seg(o, [1, t], { c: C.pu, w: 5, a: s, d: s }); g.label([1, t], r`\sec\theta`, { c: C.pu, at: 'w', dx: 10, dy: 2, a: s });
    if (a3 > 0.01) { const K = [1 / t, 1]; g.poly([o, [0, 1], K], { c: C.te, fill: 0.14, w: 0, a: a3 }); g.seg([0, 1], K, { c: C.te, w: 6, d: a3, a: a3 }); g.label([K[0] * 0.5, 1], r`\cot\theta`, { c: C.te, dy: 18, a: a3 }); g.seg([0, 0], [0, 1], { c: C.wh, w: 3, a: a3 }); g.label([0, 0.5], '1', { dx: -14, a: a3 }); g.square([0, 1], o, K, { a: a3 }); g.seg(o, K, { c: C.re, w: 5, a: all, d: all }); g.label(K, r`\csc\theta`, { c: C.re, at: 'w', dx: 10, dy: 8, a: all }); }
    g.seg(o, P, { c: C.wh, w: 4 }); g.label(mix(o, P, 0.55), '1', { dx: -12, dy: 12 }); g.angle(o, 0, q, { c: C.wh, r: 0.17, label: r`\theta` });
    g.handle(P, (x, y) => { p.q = Math.atan2(y, x); }, { c: C.wh });
  },
  steps: [
    [r`P=(\ye{\cos\theta},\,\bl{\sin\theta})`, r`Begin with the unit circle triangle. Its sides are $\cos\theta$, $\sin\theta$ and 1.`],
    [r`\frac{\or{\tan\theta}}{1}=\frac{\bl{\sin\theta}}{\ye{\cos\theta}}`, r`Extend the radius to the vertical line $x=1$. The big and small triangles share the angle $\theta$ and a right angle, so they are similar. Rise over run matches.`],
    [r`\frac{\pu{\sec\theta}}{1}=\frac{1}{\ye{\cos\theta}}`, r`Same two triangles, now comparing hypotenuse to base. The long hypotenuse is the secant, a line that cuts through the circle.`],
    [r`\frac{\te{\cot\theta}}{1}=\frac{\ye{\cos\theta}}{\bl{\sin\theta}}`, r`Now extend to the horizontal line $y=1$. This triangle has height 1 and its top angle is also $\theta$ from the horizontal. Run over rise matches.`],
    [r`\frac{\re{\csc\theta}}{1}=\frac{1}{\bl{\sin\theta}}`, r`Its hypotenuse compared to its height gives the cosecant.`],
    [r`\or{\tan\theta}\cdot\te{\cot\theta}=\frac{\bl{\sin\theta}}{\ye{\cos\theta}}\cdot\frac{\ye{\cos\theta}}{\bl{\sin\theta}}=1`, r`All six functions are lengths in one picture. Multiplying the two fractions shows that tangent and cotangent are reciprocals too.`],
  ],
  memory: { title: 'The magic hexagon', text: r`Draw a hexagon with 1 in the middle. Down the left side go sin, tan, sec. Down the right side go their “co” partners: cos, cot, csc. Go clockwise and each function is the next one divided by the one after. Across the center are reciprocals. Neighbors multiply to the function between them.`, scene: hexagon(1) },
  checks: [() => { const q = R(0.1, 1.4); return [tan(q), sin(q) / cos(q)]; }, () => { const q = R(0.1, 1.4), o = Math.hypot(1, tan(q)); return [o, 1 / cos(q)]; }, () => { const q = R(0.1, 1.4), k = 1 / tan(q); return [Math.hypot(1, k), 1 / sin(q)]; },
    // the hexagon itself: clockwise quotient and neighbor product, all six corners
    ...range(6, (i) => () => { const q = R(0.2, 1.3), v = [tan(q), sin(q), cos(q), 1 / tan(q), 1 / sin(q), 1 / cos(q)]; return [v[i], v[(i + 1) % 6] / v[(i + 2) % 6]]; }), ...range(6, (i) => () => { const q = R(0.2, 1.3), v = [tan(q), sin(q), cos(q), 1 / tan(q), 1 / sin(q), 1 / cos(q)]; return [v[i], v[(i + 5) % 6] * v[(i + 1) % 6]]; })],
};

const pythagorean = {
  slug: 'pythagorean-identities', name: 'Pythagorean identities',
  tex: r`\begin{gathered}\bl{\sin^2\theta}+\ye{\cos^2\theta}=1\\ \or{\tan^2\theta}+1=\pu{\sec^2\theta}\qquad1+\te{\cot^2\theta}=\re{\csc^2\theta}\end{gathered}`,
  assume: r`The first is true for every $\theta$. The second needs $\cos\theta\neq0$ and the third needs $\sin\theta\neq0$.`,
  params: { q: [0.75, 0.5, 1.05, 0.01, r`\theta`, 'wh'] },
  live: (p) => r`\bl{${f(sin(p.q) ** 2, 3)}}+\ye{${f(cos(p.q) ** 2, 3)}}=1\qquad\or{${f(tan(p.q) ** 2, 3)}}+1=\pu{${f(1 / cos(p.q) ** 2, 3)}}`,
  view: (p, on) => { const k = lerp(lerp(1, 1 / cos(p.q), on(2)), 1 / sin(p.q), on(4)), a = k * cos(p.q), b = k * sin(p.q); return [-b - 0.15, a + b + 0.15, -a - 0.1, a + b + 0.1]; },
  draw(g, p) {
    const e2 = g.on(2), e4 = g.on(4), k = lerp(lerp(1, 1 / cos(p.q), e2), 1 / sin(p.q), e4), a = k * cos(p.q), b = k * sin(p.q), o = [0, 0], A = [a, 0], P = [a, b];
    const sq = g.on(1), L = e4 > 0.5 ? [r`\cot\theta`, '1', r`\csc\theta`] : e2 > 0.5 ? ['1', r`\tan\theta`, r`\sec\theta`] : [r`\cos\theta`, r`\sin\theta`, '1'], cl = e4 > 0.5 ? [C.te, C.wh, C.re] : e2 > 0.5 ? [C.wh, C.or, C.pu] : [C.ye, C.bl, C.wh];
    const s2 = (s) => (s === '1' ? '1^2' : s.replace(r`\theta`, r`^2\theta`));
    g.poly([o, [a, 0], [a, -a], [0, -a]], { c: cl[0], a: sq, w: 2 }); g.poly([A, [a + b, 0], [a + b, b], P], { c: cl[1], a: sq, w: 2 }); g.poly([o, P, [a - b, b + a], [-b, a]], { c: cl[2], a: sq, w: 2, fill: 0.14 });
    g.label([a / 2, -a / 2], s2(L[0]), { c: cl[0], a: sq, size: 1.2 }); g.label([a + b / 2, b / 2], s2(L[1]), { c: cl[1], a: sq, size: 1.2 }); g.label([(a - b) / 2, (a + b) / 2], s2(L[2]), { c: cl[2], a: sq, size: 1.2 });
    if (sq < 0.99) g.circle(o, 1, { c: C.gy, w: 2, a: 1 - sq });
    g.seg(o, A, { c: cl[0], w: 6 }); g.seg(A, P, { c: cl[1], w: 6 }); g.seg(o, P, { c: cl[2], w: 6 }); g.square(A, o, P, {});
    g.label([a / 2, 0], L[0], { c: cl[0], dy: -18, a: 1 - sq }); g.label([a, b / 2], L[1], { c: cl[1], at: 'w', dx: 9, a: 1 - sq }); g.label(mix(o, P, 0.5), L[2], { c: cl[2], dx: -16, dy: 14, a: 1 - sq }); g.angle(o, 0, p.q, { c: C.wh, r: g.u(30), label: r`\theta` });
    if (g.on(2) < 0.01) g.handle(P, (x, y) => { p.q = Math.atan2(y, x); }, { c: C.wh });
  },
  steps: [
    [r`P=(\ye{\cos\theta},\,\bl{\sin\theta})\text{ is }1\text{ from the origin}`, r`The point is on the unit circle, so its distance from the center is 1.`],
    [r`\bl{\sin^2\theta}+\ye{\cos^2\theta}=1`, r`Apply the Pythagorean theorem to the triangle: the two small squares together have the same area as the big one. In other quadrants the sides may be negative, but squaring removes the sign.`],
    [r`\frac{\bl{\sin^2\theta}}{\ye{\cos^2\theta}}+\frac{\ye{\cos^2\theta}}{\ye{\cos^2\theta}}=\frac{1}{\ye{\cos^2\theta}}`, r`Divide every term by $\cos^2\theta$. In the picture, enlarge the triangle until its base is 1.`],
    [r`\or{\tan^2\theta}+1=\pu{\sec^2\theta}`, r`Use the quotient and reciprocal identities on each fraction. Same triangle shape, new names for the sides.`],
    [r`\frac{\bl{\sin^2\theta}}{\bl{\sin^2\theta}}+\frac{\ye{\cos^2\theta}}{\bl{\sin^2\theta}}=\frac{1}{\bl{\sin^2\theta}}`, r`Go back to the first identity and divide by $\sin^2\theta$ instead. Now the height is 1.`],
    [r`1+\te{\cot^2\theta}=\re{\csc^2\theta}`, r`Simplify again. One theorem, scaled three ways.`],
  ],
  memory: { title: 'The magic hexagon, shaded triangles', text: r`The hexagon has three triangles that point down. In each one, the two top corners squared add up to the bottom corner squared. Click around to see all three.`, scene: hexagon(4) },
  checks: [() => { const q = R(-6, 6); return [sin(q) ** 2 + cos(q) ** 2, 1]; }, () => { const q = R(-1.4, 1.4); return [tan(q) ** 2 + 1, 1 / cos(q) ** 2]; }, () => { const q = R(0.1, 3); return [1 + (cos(q) / sin(q)) ** 2, 1 / sin(q) ** 2]; }],
};

const sumDiff = {
  slug: 'sum-difference', name: 'Sum and difference identities',
  tex: r`\begin{aligned}\sin(\bl\alpha\pm\ye\beta)&=\sin\bl\alpha\cos\ye\beta\pm\cos\bl\alpha\sin\ye\beta\\ \cos(\bl\alpha\pm\ye\beta)&=\cos\bl\alpha\cos\ye\beta\mp\sin\bl\alpha\sin\ye\beta\end{aligned}`,
  assume: r`True for all angles. The first picture uses acute angles with $\bl\alpha+\ye\beta<90^\circ$. Step 6 proves it with no restriction.`,
  params: { a: [0.6, 0.25, 0.8, 0.01, r`\alpha`, 'bl'], b: [0.5, 0.25, 0.7, 0.01, r`\beta`, 'ye'] },
  live: (p) => r`\sin(${f(deg(p.a), 0)}^\circ+${f(deg(p.b), 0)}^\circ)=${f(sin(p.a) * cos(p.b), 3)}+${f(cos(p.a) * sin(p.b), 3)}=${f(sin(p.a + p.b), 3)}`,
  view: (p, on) => { const Q = cos(p.b) * cos(p.a); return [-0.4, Math.max(Q, 0.6) + 0.42, -0.27, lerp(sin(p.a + p.b) + 0.14, 1.2, on(5) * (1 - on(6)))]; },
  draw(g, p) {
    const { a, b } = p, o = [0, 0], cb = cos(b), sb = sin(b), Q = [cb * cos(a), cb * sin(a)], P = [cos(a + b), sin(a + b)], K = [Q[0], P[1]], F = [Q[0], 0], v = g.on(3), h = g.on(4);
    // the proof for all angles gets its own picture: turning the circle by −β keeps the chord's length
    const ch = g.during(5, 5) * 2 - 1;
    if (ch > 0) {
      const al = a + 0.8, U = polar(1, al), V = polar(1, b), W = polar(1, al - b);
      g.arc(o, 1, -0.2, PI / 2 + 0.35, { c: C.gy, w: 2.5, a: ch }); g.seg([-0.3, 0], [1.2, 0], { c: C.gy, w: 2, a: ch });
      for (const [q, c, n, t, k] of [[U, C.bl, r`\alpha`, al, 0.3], [V, C.ye, r`\beta`, b, 0.22], [W, C.re, r`\alpha-\beta`, al - b, 0.14]]) { g.arrow(o, q, { c, w: 5, a: ch }); g.angle(o, 0, t, { c, r: k, a: ch }); g.label(polar(1.07, t), n, { c, at: t > 1.2 ? 's' : 'w', a: ch }); }
      g.seg(U, V, { c: C.or, w: 7, a: ch }); g.seg(W, [1, 0], { c: C.or, w: 7, a: ch }); return;
    }
    g.seg([-0.3, 0], [1.2, 0], { c: C.gy, w: 2 });
    g.poly([o, Q, P], { c: C.te, fill: 0.14, w: 0 }); g.seg(o, P, { c: C.wh, w: 5 }); g.label(mix(o, P, 0.6), '1', { dx: -14, dy: 8 });
    g.seg(o, Q, { c: C.or, w: 4 }); g.label(mix(o, Q, 0.58), r`\cos\beta`, { c: C.or, dy: 18, dx: -8 }); g.seg(Q, P, { c: C.pu, w: 4 }); g.label(mix(Q, P, 0.5), r`\sin\beta`, { c: C.pu, at: 'e', dx: -10, dy: -8 }); g.square(Q, o, P, {});
    g.angle(o, 0, a, { c: C.bl, r: 0.13, label: r`\alpha` }); g.angle(o, a, a + b, { c: C.ye, r: 0.17, label: r`\beta` });
    const l = g.on(1), u = g.on(2);
    g.poly([o, F, Q], { c: C.bl, fill: 0.12, w: 0, a: l }); g.seg(o, F, { c: C.bl, w: 5, a: l, d: l }); g.label(mix(o, F, 0.5), r`\cos\alpha\cos\beta`, { c: C.bl, dy: -20 - 24 * h, a: l }); g.seg(F, Q, { c: C.bl, w: 5, a: l, d: l }); g.label(mix(F, Q, 0.5), r`\sin\alpha\cos\beta`, { c: C.bl, at: 'w', dx: 10, a: l }); g.square(F, o, Q, { a: l });
    g.poly([Q, K, P], { c: C.ye, fill: 0.12, w: 0, a: u }); g.seg(Q, K, { c: C.ye, w: 5, a: u, d: u }); g.label(mix(Q, K, 0.5), r`\cos\alpha\sin\beta`, { c: C.ye, at: 'w', dx: 10, a: u }); g.seg(K, P, { c: C.ye, w: 5, a: u, d: u }); g.label(mix(K, P, 0.5), r`\sin\alpha\sin\beta`, { c: C.ye, dy: 18, a: u }); g.square(K, Q, P, { a: u }); g.angle(Q, PI / 2, PI / 2 + a, { c: C.bl, r: 0.11, a: u, label: r`\alpha` });
    g.seg([P[0], 0], P, { c: C.te, w: 5, a: v, d: v }); g.label([P[0], P[1] * 0.12], r`\sin(\alpha+\beta)`, { c: C.te, at: 'w', dx: 7, a: v });
    const m = g.during(6, 6), N = polar(1, a - b); g.arrow(o, N, { c: C.re, w: 5, a: m, d: m }); g.angle(o, Math.min(a - b, a), a, { c: C.re, r: 0.3, a: m }); g.label(N, r`\alpha-\beta`, { c: C.re, at: 'w', dx: 10, a: m });
    const tn = g.on(7); g.seg(o, [1, tan(a + b)], { c: C.re, w: 3, dash: 8, a: tn }); g.label(polar(0.78, a + b), r`\text{slope}=\tan(\alpha+\beta)`, { c: C.re, at: 'e', dx: -34, dy: 16, a: tn });
    g.seg([0, 0], [P[0], 0], { c: C.re, w: 7, a: h, d: h }); g.label([P[0] / 2, 0], r`\cos(\alpha+\beta)`, { c: C.re, dy: -20, a: h }); g.seg([P[0], 0], F, { c: C.ye, w: 7, a: h, dash: 9 });
  },
  steps: [
    [r`\text{hypotenuse }1,\ \text{angle }\ye\beta:\quad\text{sides }\or{\cos\beta}\text{ and }\pu{\sin\beta}`, r`Tilt a unit triangle with angle $\beta$ on top of an angle $\alpha$. The far corner is at angle $\alpha+\beta$ on the unit circle. We measure its height and horizontal position in pieces.`],
    [r`\text{lower triangle, hypotenuse }\or{\cos\beta}:\quad\bl{\cos\alpha\cos\beta},\ \bl{\sin\alpha\cos\beta}`, r`Multiply cosine and sine of $\alpha$ by the hypotenuse $\cos\beta$.`],
    [r`\text{upper triangle, hypotenuse }\pu{\sin\beta}:\quad\ye{\cos\alpha\sin\beta},\ \ye{\sin\alpha\sin\beta}`, r`The purple side is perpendicular to the orange one, so it leans away from vertical by the same $\alpha$. Its vertical part is $\cos\alpha\sin\beta$ and its horizontal part is $\sin\alpha\sin\beta$.`],
    [r`\te{\sin(\alpha+\beta)}=\bl{\sin\alpha\cos\beta}+\ye{\cos\alpha\sin\beta}`, r`The height of the corner is the two vertical pieces stacked.`],
    [r`\re{\cos(\alpha+\beta)}=\bl{\cos\alpha\cos\beta}-\ye{\sin\alpha\sin\beta}`, r`The horizontal position is the bottom length minus the top piece, which reaches back to the left. That is why cosine has a minus.`],
    [r`\begin{aligned}(\cos\alpha-\cos\beta)^2+(\sin\alpha-\sin\beta)^2&=\big(\cos(\alpha-\beta)-1\big)^2+\sin^2(\alpha-\beta)\\2-2(\cos\alpha\cos\beta+\sin\alpha\sin\beta)&=2-2\cos(\alpha-\beta)\end{aligned}`, r`The picture only covers acute angles, so here is a proof for every $\alpha$ and $\beta$. Turning the circle by $-\beta$ moves the orange chord but keeps its length. Write that length squared both ways and simplify with $\sin^2+\cos^2=1$.`],
    [r`\begin{aligned}\sin(\alpha-\beta)&=\sin\alpha\cos\beta-\cos\alpha\sin\beta\\\cos(\alpha-\beta)&=\cos\alpha\cos\beta+\sin\alpha\sin\beta\end{aligned}`, r`Subtract from 2 and divide by 2: that proves $\cos(\alpha-\beta)$ for all angles. Replace $\beta$ with $-\beta$ for $\cos(\alpha+\beta)$, because cosine is even and sine is odd. For sine, use the cofunction rule $\sin\gamma=\cos(90^\circ-\gamma)$.`],
    [r`\tan(\alpha\pm\beta)=\frac{\sin(\alpha\pm\beta)}{\cos(\alpha\pm\beta)}=\frac{\tan\alpha\pm\tan\beta}{1\mp\tan\alpha\tan\beta}`, r`Tangent is their quotient. Divide top and bottom by $\cos\alpha\cos\beta$ and every term becomes a tangent or 1. This needs all the tangents to exist.`],
  ],
  memory: { title: '“Sine, cosine, cosine, sine. Cosine, cosine, sine, sine.”', text: r`Say it with a beat. Sine mixes (sin cos, cos sin) and is friendly, so it keeps your sign. Cosine sticks with its own (cos cos, sin sin) and is contrary, so it flips your sign.`, tex: r`\begin{aligned}\sin&:\ \text{mix, same sign}\\\cos&:\ \text{match, opposite sign}\end{aligned}` },
  checks: [() => { const a = R(-6, 6), b = R(-6, 6); return [sin(a + b), sin(a) * cos(b) + cos(a) * sin(b)]; }, () => { const a = R(-6, 6), b = R(-6, 6); return [cos(a + b), cos(a) * cos(b) - sin(a) * sin(b)]; }, () => { const a = R(-0.7, 0.7), b = R(-0.7, 0.7); return [tan(a - b), (tan(a) - tan(b)) / (1 + tan(a) * tan(b))]; }],
};

const double = {
  slug: 'double-angle', name: 'Double angle identities',
  tex: r`\begin{aligned}\sin2\theta&=2\bl{\sin\theta}\ye{\cos\theta}\\ \cos2\theta&=\ye{\cos^2\theta}-\bl{\sin^2\theta}=2\ye{\cos^2\theta}-1=1-2\bl{\sin^2\theta}\end{aligned}`,
  assume: r`True for every $\theta$. The picture uses $\theta<45^\circ$.`,
  params: { q: [0.55, 0.25, 0.77, 0.01, r`\theta`, 'te'] },
  live: (p) => r`\sin ${f(deg(2 * p.q), 0)}^\circ=2(${f(sin(p.q), 3)})(${f(cos(p.q), 3)})=${f(sin(2 * p.q), 3)}\qquad\cos ${f(deg(2 * p.q), 0)}^\circ=${f(cos(2 * p.q), 3)}`,
  view: [-0.25, 1.35, -0.2, 1.08],
  draw(g, p) {
    const q = p.q, o = [0, 0], A = [1, 0], B = polar(1, 2 * q), M = polar(cos(q), q), s = g.on(1), e = g.on(2), c = g.on(3);
    g.arc(o, 1, 0, PI / 2 + 0.1, { c: C.gy, w: 2 }); g.seg([-0.2, 0], [1.25, 0], { c: C.gy, w: 2 });
    g.poly([o, A, M], { c: C.or, fill: 0.2, w: 0, a: s }); g.poly([o, M, B], { c: C.or, fill: 0.2, w: 0, a: s });
    g.seg(o, A, { c: C.wh, w: 4 }); g.seg(o, B, { c: C.wh, w: 4 }); g.label([0.62, 0], '1', { dy: -17 }); g.label(mix(o, B, 0.62), '1', { dx: -14, dy: 8 });
    g.seg(A, B, { c: C.bl, w: 5, a: s }); g.label(mix(A, M, 0.5), r`\sin\theta`, { c: C.bl, at: 'w', dx: 10, dy: 4, a: s }); g.label(mix(M, B, 0.5), r`\sin\theta`, { c: C.bl, at: 'w', dx: 10, dy: 6, a: s });
    g.seg(o, M, { c: C.ye, w: 5, a: s, d: s }); g.label(mix(o, M, 0.72), r`\cos\theta`, { c: C.ye, dy: 17, dx: -4, a: s }); g.square(M, o, A, { a: s });
    g.angle(o, 0, q, { c: C.te, r: 0.17, label: r`\theta` }); g.angle(o, q, 2 * q, { c: C.te, r: 0.2, label: r`\theta` });
    const F = [B[0], 0]; g.seg(F, B, { c: C.pu, w: 5, a: e, d: e }); g.label(mix(F, B, 0.28), r`\sin2\theta`, { c: C.pu, at: 'w', dx: 8, a: e }); g.square(F, A, B, { a: e });
    g.seg(o, F, { c: C.re, w: 7, a: c, d: c }); g.label(mix(o, F, 0.5), r`\cos2\theta`, { c: C.re, dy: -20, a: c });
    g.handle(B, (x, y) => { p.q = Math.atan2(y, x) / 2; }, { c: C.te });
  },
  steps: [
    [r`\sin2\te\theta=\sin(\te\theta+\te\theta)`, r`Two equal angles stacked. Nothing new is needed, only the sum identity.`],
    [r`\sin(\te\theta+\te\theta)=\bl{\sin\theta}\ye{\cos\theta}+\ye{\cos\theta}\bl{\sin\theta}=2\bl{\sin\theta}\ye{\cos\theta}`, r`Put $\alpha=\beta=\theta$. In the picture, the isosceles triangle splits into two right triangles with legs $\sin\theta$ and $\cos\theta$.`],
    [r`\underbrace{\tfrac12(1)\,\pu{\sin2\theta}}_{\text{base }1}=\underbrace{2\cdot\tfrac12\bl{\sin\theta}\ye{\cos\theta}}_{\text{two halves}}`, r`A second proof: compute the area of the same triangle in two ways. With base 1 its height is $\sin2\theta$. Multiply by 2 to get the identity.`],
    [r`\re{\cos2\theta}=\cos(\te\theta+\te\theta)=\ye{\cos^2\theta}-\bl{\sin^2\theta}`, r`The cosine sum identity with equal angles. This is the horizontal position of the top corner.`],
    [r`\re{\cos2\theta}=\ye{\cos^2\theta}-(1-\ye{\cos^2\theta})=2\ye{\cos^2\theta}-1`, r`Replace $\sin^2\theta$ with $1-\cos^2\theta$ to have only cosines.`],
    [r`\re{\cos2\theta}=(1-\bl{\sin^2\theta})-\bl{\sin^2\theta}=1-2\bl{\sin^2\theta}`, r`Or replace $\cos^2\theta$ to have only sines. Choose the version that matches the rest of your problem.`],
  ],
  memory: { made: true, title: 'Sine makes up its mind, cosine has three outfits', text: r`Sine has one form: two, sine, cosine. Cosine has three: one with both, one all cosine, one all sine. In the single-function versions, cosine comes first and the 1 is subtracted, and with sine the 1 comes first.` },
  checks: [() => { const q = R(-6, 6); return [sin(2 * q), 2 * sin(q) * cos(q)]; }, () => { const q = R(-6, 6); return [cos(2 * q), 2 * cos(q) ** 2 - 1]; }, () => { const q = R(-6, 6); return [cos(2 * q), 1 - 2 * sin(q) ** 2]; }],
};

const half = {
  slug: 'half-angle', name: 'Half angle identities',
  tex: r`\begin{gathered}\bl{\sin\tfrac\theta2}=\pm\sqrt{\tfrac{1-\cos\theta}{2}}\qquad\ye{\cos\tfrac\theta2}=\pm\sqrt{\tfrac{1+\cos\theta}{2}}\\[2pt] \or{\tan\tfrac\theta2}=\tfrac{\sin\theta}{1+\cos\theta}\end{gathered}`,
  assume: r`The $\pm$ is one sign, not two answers. The quadrant of $\frac\theta2$ decides it. Tangent needs $\cos\theta\neq-1$.`,
  params: { q: [1.2, 0.3, 2.8, 0.01, r`\theta`, 'te'] },
  live: (p) => r`\theta=${f(deg(p.q), 0)}^\circ:\ \sin\tfrac\theta2=${f(sin(p.q / 2), 3)},\ \cos\tfrac\theta2=${f(cos(p.q / 2), 3)},\ \tan\tfrac\theta2=${f(tan(p.q / 2), 3)}`,
  view: [-1.35, 1.5, -0.42, 1.18],
  draw(g, p) {
    const q = p.q, o = [0, 0], A = [-1, 0], B = [1, 0], P = polar(1, q), F = [P[0], 0], s = g.on(2), c = g.on(3), t = g.on(4);
    g.arc(o, 1, -0.35, PI + 0.35, { c: C.gy, w: 2.5 }); g.seg(A, B, { c: C.gy, w: 3 }); g.seg(o, P, { c: C.wh, w: 4 }); g.label(mix(o, P, 0.55), '1', { dx: -12, dy: 10 }); g.angle(o, 0, q, { c: C.te, r: 0.15, label: r`\theta` });
    const e = g.on(1); g.seg(A, P, { c: C.ye, w: 4, a: e, d: e }); g.angle(A, 0, q / 2, { c: C.pu, r: 0.3, a: e, label: r`\tfrac\theta2`, gap: 20 });
    g.seg(P, B, { c: C.bl, w: 5, a: s, d: s }); g.square(P, A, B, { a: s }); g.label(mix(P, B, 0.5), r`2\sin\tfrac\theta2`, { c: C.bl, at: 'w', dx: 12, dy: 8, a: s });
    g.label(mix(A, P, 0.55), r`2\cos\tfrac\theta2`, { c: C.ye, at: 'e', dx: -8, dy: 16, a: c });
    g.seg(P, F, { c: C.wh, w: 4, dash: 8, a: s }); g.label(mix(F, P, 0.45), r`\sin\theta`, { at: 'w', dx: 8, a: s * (P[1] > 0.4) });
    g.seg(F, B, { c: C.re, w: 6, a: s * (1 - c) }); g.label(mix(F, B, 0.5), r`1-\cos\theta`, { c: C.re, dy: -20, a: s * (1 - c) }); g.seg(A, F, { c: C.or, w: 6, a: c, d: c }); g.label(mix(A, F, 0.5), r`1+\cos\theta`, { c: C.or, dy: -20, a: c });
    g.poly([A, F, P], { c: C.or, fill: 0.25, w: 0, a: t });
    g.handle(P, (x, y) => { p.q = Math.atan2(y, x); }, { c: C.te });
  },
  steps: [
    [r`\cos2u=1-2\sin^2u`, r`Start with a double angle identity that has only one function on the right.`],
    [r`\sin^2u=\frac{1-\cos2u}{2}`, r`Solve for $\sin^2u$. This is also called a power reducing identity. In the picture, an angle drawn from the far side of the circle is half the central angle (the inscribed angle theorem).`],
    [r`u=\tfrac\theta2:\quad\bl{\sin\tfrac\theta2}=\pm\sqrt{\frac{1-\cos\theta}{2}}`, r`Let $u=\frac\theta2$ and take the root. Picture check: the blue chord is $2\sin\frac\theta2$, and its square is $(1-\cos\theta)^2+\sin^2\theta=2-2\cos\theta$.`],
    [r`\cos2u=2\cos^2u-1\quad\text{so}\quad\ye{\cos\tfrac\theta2}=\pm\sqrt{\frac{1+\cos\theta}{2}}`, r`The same steps with the cosine version. The yellow chord is $2\cos\frac\theta2$, with square $(1+\cos\theta)^2+\sin^2\theta=2+2\cos\theta$.`],
    [r`\frac{\sin\theta}{1+\cos\theta}=\frac{2\sin\frac\theta2\cos\frac\theta2}{2\cos^2\frac\theta2}=\or{\tan\tfrac\theta2}`, r`Use the double angle identities on the top and the bottom. This holds for every angle with $\cos\theta\neq-1$, and no $\pm$ is needed. In the picture it is the shaded right triangle: height $\sin\theta$ over base $1+\cos\theta$.`],
    [r`\frac{\sin\theta}{1+\cos\theta}\cdot\frac{1-\cos\theta}{1-\cos\theta}=\frac{\sin\theta(1-\cos\theta)}{\sin^2\theta}=\frac{1-\cos\theta}{\sin\theta}`, r`Multiply by the conjugate to get the other common form, valid when $\sin\theta\neq0$.`],
  ],
  memory: { made: true, title: 'Sine subtracts, cosine combines', text: r`Same fraction both times: 1 and $\cos\theta$, over 2, under a root. S for sine and subtract. C, O for cosine and combine. Sense check: at $\theta=0$ sine must be 0, and $1-1=0$.` },
  checks: [() => { const q = R(0, 3.1); return [sin(q / 2), Math.sqrt((1 - cos(q)) / 2)]; }, () => { const q = R(0, 3.1); return [cos(q / 2), Math.sqrt((1 + cos(q)) / 2)]; }, () => { const q = R(-3, 3); return [tan(q / 2), sin(q) / (1 + cos(q))]; }, () => { const q = R(0.1, 3); return [Math.hypot(1 - cos(q), sin(q)), 2 * sin(q / 2)]; }],
};

const sumProduct = {
  slug: 'sum-to-product', name: 'Sum to product identities',
  tex: r`\begin{aligned}\sin\bl A+\sin\ye B&=2\sin\tfrac{\bl A+\ye B}{2}\cos\tfrac{\bl A-\ye B}{2}\\ \cos\bl A+\cos\ye B&=2\cos\tfrac{\bl A+\ye B}{2}\cos\tfrac{\bl A-\ye B}{2}\end{aligned}`,
  assume: r`True for all angles.`,
  params: { A: [1.25, 0.2, 1.5, 0.01, 'A', 'bl'], B: [0.4, 0.1, 1.4, 0.01, 'B', 'ye'] },
  live: (p) => r`\bl{${f(sin(p.A), 3)}}+\ye{${f(sin(p.B), 3)}}=${f(sin(p.A) + sin(p.B), 3)}\qquad2(${f(sin((p.A + p.B) / 2), 3)})(${f(cos((p.A - p.B) / 2), 3)})=${f(2 * sin((p.A + p.B) / 2) * cos((p.A - p.B) / 2), 3)}`,
  view: [-0.75, 2.5, -0.25, 1.95],
  draw(g, p) {
    const o = [0, 0], A = polar(1, p.A), B = polar(1, p.B), S = [A[0] + B[0], A[1] + B[1]], u = (p.A + p.B) / 2, v = (p.A - p.B) / 2, M = [S[0] / 2, S[1] / 2], e1 = g.on(1), e2 = g.on(2), e3 = g.on(3), e4 = g.on(4), e5 = g.on(5);
    g.arc(o, 1, 0, PI / 2, { c: C.gy, w: 2 }); g.seg([-0.3, 0], [2.3, 0], { c: C.gy, w: 2 }); g.seg([0, 0], [0, 1.9], { c: C.gy, w: 2 });
    g.poly([o, B, S, A], { c: C.te, fill: 0.12, w: 0, a: e1 }); g.seg(A, S, { c: C.ye, w: 3, dash: 8, a: e1 }); g.seg(B, S, { c: C.bl, w: 3, dash: 8, a: e1 });
    g.seg(o, S, { c: C.te, w: 5, a: e1, d: e1 }); g.seg(A, B, { c: C.pu, w: 3, a: e2, d: e2 }); g.square(M, o, A, { a: e2 });
    g.arrow(o, A, { c: C.bl, w: 5 }); g.arrow(o, B, { c: C.ye, w: 5 }); g.label(A, 'A', { c: C.bl, dy: 16, dx: -6 }); g.label(B, 'B', { c: C.ye, dy: -14, dx: 12 });
    const big = Math.abs(v) > 0.12 ? 1 : 0; g.angle(o, 0, u, { c: C.or, r: 0.2, a: e1, label: r`\tfrac{A+B}2`, gap: 26, size: 0.85 }); if (big) g.angle(o, Math.min(u, p.A), Math.max(u, p.A), { c: C.pu, r: 0.42, a: e2, label: r`\tfrac{A-B}2`, gap: 24, size: 0.85 });
    g.label(mix(o, S, 0.8), r`2\cos\tfrac{A-B}2`, { c: C.te, dy: 24, dx: -30, a: e3 });
    // heights add
    const x = -0.18; g.seg([x, 0], [x, B[1]], { c: C.ye, w: 7, a: e4, d: e4 }); g.seg([x, B[1]], [x, S[1]], { c: C.bl, w: 7, a: e4, d: e4 }); g.label([x, B[1] / 2], r`\sin B`, { c: C.ye, at: 'e', dx: -8, a: e4 }); g.label([x, (B[1] + S[1]) / 2], r`\sin A`, { c: C.bl, at: 'e', dx: -8, a: e4 }); g.seg([x, S[1]], S, { c: C.gy, w: 2, dash: 6, a: e4 }); g.seg([S[0], 0], S, { c: C.gy, w: 2, dash: 6, a: e4 });
    const y = -0.12; g.seg([0, y], [B[0], y], { c: C.ye, w: 7, a: e5, d: e5 }); g.seg([B[0], y], [S[0], y], { c: C.bl, w: 7, a: e5, d: e5 }); g.label([B[0] / 2, y], r`\cos B`, { c: C.ye, dy: -16, a: e5 }); g.label([(B[0] + S[0]) / 2, y], r`\cos A`, { c: C.bl, dy: -16, a: e5 });
    g.handle(A, (q, w) => { p.A = Math.atan2(w, q); }, { c: C.bl }); g.handle(B, (q, w) => { p.B = Math.atan2(w, q); }, { c: C.ye });
  },
  steps: [
    [r`\bl A,\ \ye B\quad\text{as unit arrows}`, r`The heights of the two arrows are $\sin A$ and $\sin B$. We want the total height as a product.`],
    [r`u=\frac{\bl A+\ye B}{2},\qquad v=\frac{\bl A-\ye B}{2}`, r`Place the arrows tip to tail. They make a rhombus, and its diagonal points at the average angle $u$. Each arrow is $v$ away from it.`],
    [r`\bl A=u+v,\qquad\ye B=u-v`, r`Check: adding gives $2u=A+B$ and subtracting gives $2v=A-B$. The diagonals of a rhombus are perpendicular.`],
    [r`\begin{aligned}\sin(u+v)&=\sin u\cos v+\cos u\sin v\\\sin(u-v)&=\sin u\cos v-\cos u\sin v\end{aligned}`, r`Expand both with the sum and difference identities. In the picture, each half of the long diagonal is $\cos v$, so its full length is $2\cos v$.`],
    [r`\sin\bl A+\sin\ye B=2\sin u\cos v=2\sin\tfrac{\bl A+\ye B}{2}\cos\tfrac{\bl A-\ye B}{2}`, r`Add. The second terms cancel. The picture agrees: a length of $2\cos v$ at angle $u$ has height $2\cos v\sin u$.`],
    [r`\cos\bl A+\cos\ye B=2\cos u\cos v=2\cos\tfrac{\bl A+\ye B}{2}\cos\tfrac{\bl A-\ye B}{2}`, r`The horizontal part of the same diagonal gives the cosine version. Subtracting the expansions instead of adding gives the two difference identities.`],
  ],
  memory: { made: true, title: 'SS, SC, CS, CC, and one minus', text: r`Two of the same always make “2, half the sum, half the difference”. Sine sums are mixed pairs, cosine sums are matched pairs. Only the cosine difference gets a minus.`, tex: r`\begin{aligned}\sin+\sin&=2\,\text{SC}&\cos+\cos&=2\,\text{CC}\\\sin-\sin&=2\,\text{CS}&\cos-\cos&=-2\,\text{SS}\end{aligned}` },
  checks: [() => { const a = R(-6, 6), b = R(-6, 6); return [sin(a) + sin(b), 2 * sin((a + b) / 2) * cos((a - b) / 2)]; }, () => { const a = R(-6, 6), b = R(-6, 6); return [cos(a) + cos(b), 2 * cos((a + b) / 2) * cos((a - b) / 2)]; }, () => { const a = R(-6, 6), b = R(-6, 6); return [sin(a) - sin(b), 2 * cos((a + b) / 2) * sin((a - b) / 2)]; }, () => { const a = R(-6, 6), b = R(-6, 6); return [cos(a) - cos(b), -2 * sin((a + b) / 2) * sin((a - b) / 2)]; }],
};

export default { n: 5, name: 'Trigonometric identities', short: 'Trig identities', blurb: 'One circle, one theorem, and everything that follows.', formulas: [quotient, pythagorean, sumDiff, double, half, sumProduct] };
