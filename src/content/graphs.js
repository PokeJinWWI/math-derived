// Colors on every graph: white is the main curve. Teal is the point for the current value, and red means the value is
// negative. Blue and yellow are two curves being compared (always sine blue, cosine yellow). Gray dashed is an asymptote.
// A point that marks a slider keeps that slider's color.
//
// The linked graph under a model. It shares the model's sliders and steps, so both move together.
// Each entry: tex (the curve, in the same colors as the proof), note (how the graph and the model connect),
// when(step) (leave out steps whose own picture is already a graph), and plot(p, on), which returns
//   x, y: [axis name, low, high]    ticks: named marks on the x-axis
//   curves: [function, color, options]    points: [x, y, color, label, slider to drag]
//   segs: [from, to, color]    lines: dashed lines, ['x' or 'y', value, label, color]    holes: [x, y, color]
import { r, C, clamp, lerp, range, PI, TAU, rad } from '../kit.js';
const { sin, cos, tan, sqrt, log10, log, abs, max, min, hypot } = Math;

const over = (n, d) => { let a = n, b = d; for (let k = 6; k > 1; k--) while (a % k === 0 && b % k === 0) { a /= k; b /= k; } const t = a === 1 ? r`\pi` : `${a}\\pi`; return b === 1 ? t : `\\frac{${t}}{${b}}`; };
/** Marks at multiples of pi/d, from pi/d up to n pi/d. */
const pis = (n, d) => range(n, (i) => [((i + 1) * PI) / d, over(i + 1, d)]);
const degrees = [30, 60, 90, 120, 150, 180].map((v) => [v, `${v}^\\circ`]);
const inside = (f, a, b) => (x) => (x > a && x < b ? f(x) : NaN);
const guide = { w: 2.5, dash: 7, a: 0.7 };

const graphs = {
  'quadratic-formula': {
    when: (i) => i >= 1 && i <= 6,
    tex: r`y=ax^2+bx+c`, note: r`The side $x$ of the square is the positive root: where the curve crosses the x-axis.`,
    plot(p) {
      const m = -p.b / 2 / p.a, d = sqrt(p.b ** 2 - 4 * p.a * p.c) / 2 / p.a, F = (x) => p.a * x * x + p.b * x + p.c, low = F(m);
      return { x: ['x', m - 1.5 * d, m + 1.5 * d], y: ['y', low * 1.15, -low * 0.7], curves: [[F, C.wh]], points: [[m + d, 0, C.te, 'x']], segs: [[[0, 0], [m + d, 0], C.bl]] };
    },
  },
  vieta: {
    when: (i) => i >= 2,
    tex: r`y=ax^2+bx+c`, note: r`The middle of the roots is $-\frac{b}{2a}$. When $a=1$, the product $rs$ is the y-intercept.`,
    plot(p) {
      const m = (p.r + p.s) / 2, F = (x) => p.a * (x - p.r) * (x - p.s), top = max(F(0) * 1.2, 2.5);
      return { x: ['x', min(-0.8, p.s - 0.5), 5.6], y: ['y', min(F(m) * 1.25, -0.2 * top), top], curves: [[F, C.wh]], lines: [['x', m, r`-\tfrac{b}{2a}`, C.pu]], points: [[p.r, 0, C.bl, 'r', 'r'], [p.s, 0, C.ye, 's', 's'], [0, F(0), C.or, abs(p.a - 1) < 1e-9 ? 'rs' : 'c']] };
    },
  },
  'vieta-areas': {
    when: (i) => i <= 5,
    names: { x: '(x-r)(x-s)', r: 'r', s: 's' }, // parts for click-to-highlight, by slider
    tex: r`y=(x-\bl r)(x-\ye s)`, note: r`The height of the point is the area. Both are 0 at a root. Between the roots both are negative (red).`,
    plot(p) {
      const x = p.x, F = (t) => (t - p.r) * (t - p.s), top = F(6) * 1.12;
      return { x: ['x', -0.4, 6.6], y: ['y', -0.2 * top, top], curves: [[F, C.wh]], drop: true, points: [[p.r, 0, C.bl, 'r', 'r'], [p.s, 0, C.ye, 's', 's'], [x, F(x), C.te, '', 'x']] };
    },
  },
  'compound-interest': {
    tex: r`A=\bl P\left(1+\frac{\ye r}{\te n}\right)^{\te n\pu t}`, note: r`Each bar is one point here. Multiplying by the same number each time makes the curve get steeper.`,
    plot(p) {
      const F = (t) => p.P * (1 + p.r / p.n) ** (p.n * t);
      return { x: ['t', 0, p.t + 0.5], y: ['A', 0, F(p.t) * 1.2], curves: [[F, C.wh, guide]], points: [...range(p.n * p.t, (k) => [k / p.n, F(k / p.n), C.bl]), [p.t, F(p.t), C.te, 'A']] };
    },
  },
  'log-product-rule': {
    tex: r`y=\log x`, note: r`Multiply the inputs and the heights add: the green height is the blue height plus the yellow height.`,
    plot(p) { const Q = p.M * p.N; return { x: ['x', 0, Q * 1.15], y: ['y', -0.4, log10(Q) * 1.25], curves: [[inside(log10, 0, 1e9), C.wh]], points: [[p.M, log10(p.M), C.bl, 'M', 'M'], [p.N, log10(p.N), C.ye, 'N', 'N'], [Q, log10(Q), C.te, 'MN']], drop: true }; },
  },
  'log-quotient-rule': {
    tex: r`y=\log x`, note: r`Divide the inputs and the heights subtract: the green height is the blue height minus the yellow height.`,
    plot(p) { const Q = p.M / p.N; return { x: ['x', 0, p.M * 1.15], y: ['y', -0.4, log10(p.M) * 1.25], curves: [[inside(log10, 0, 1e9), C.wh]], points: [[p.M, log10(p.M), C.bl, 'M', 'M'], [p.N, log10(p.N), C.ye, 'N', 'N'], [Q, log10(Q), C.te, r`\tfrac MN`]], drop: true }; },
  },
  'log-power-rule': {
    tex: r`y=\log x`, note: r`Raise the input to the power $p$ and the height is multiplied by $p$.`,
    plot(p) { const Q = p.M ** p.p; return { x: ['x', 0, max(Q, p.M) * 1.15], y: ['y', -0.35, log10(max(Q, p.M)) * 1.3], curves: [[inside(log10, 0, 1e9), C.wh]], points: [[p.M, log10(p.M), C.bl, 'M', 'M'], [Q, log10(Q), C.te, 'M^p']], drop: true }; },
  },
  'change-of-base': {
    tex: r`\ye{y=\log_b x}\qquad\bl{y=\ln x}`, note: r`The two curves have the same shape. At every $x$, the yellow height is the blue height divided by $\ln b$.`,
    plot(p) { const L = (x) => log(x) / log(p.b), top = max(L(p.x), log(p.x)); return { x: ['x', 0, p.x * 1.2], y: ['y', -0.25 * top, top * 1.2], curves: [[inside(L, 0, 1e9), C.ye], [inside(log, 0, 1e9), C.bl]], points: [[p.x, L(p.x), C.ye, '', 'x'], [p.x, log(p.x), C.bl, '', 'x']], drop: true }; },
  },
  'arc-length': {
    tex: r`\ye s=\bl r\,\te\theta`, note: r`Arc length grows at a steady rate, so the graph is a line. Its slope is the radius $r$.`,
    plot(p) { const F = (q) => p.r * q; return { x: [r`\theta`, 0, 6.9], y: ['s', 0, F(TAU) * 1.12], ticks: pis(4, 2), curves: [[inside(F, -1, TAU + 0.01), C.wh]], points: [[p.q, F(p.q), C.te, 's', 'q']], drop: true }; },
  },
  'sector-area': {
    tex: r`A=\tfrac12\bl r^2\te\theta`, note: r`Twice the angle gives twice the area, so the graph is a line. Its slope is $\frac12r^2$.`,
    plot(p) { const F = (q) => 0.5 * p.r ** 2 * q; return { x: [r`\theta`, 0, 3.5], y: ['A', 0, F(PI) * 1.15], ticks: pis(4, 4), curves: [[F, C.wh]], points: [[p.q, F(p.q), C.te, 'A', 'q']], drop: true }; },
  },
  'unit-circle': {
    when: (i) => i >= 3,
    tex: r`\bl{y=\sin\theta}\qquad\ye{y=\cos\theta}`, note: r`Go around the circle and the two coordinates draw two waves. They have the same shape, a quarter turn apart.`,
    plot: (p) => ({ x: [r`\theta`, 0, 6.8], y: ['y', -1.35, 1.35], ticks: pis(4, 2), curves: [[sin, C.bl], [cos, C.ye]], points: [[p.q, sin(p.q), C.bl, '', 'q'], [p.q, cos(p.q), C.ye, '', 'q']], drop: true }),
  },
  'special-angles': {
    tex: r`\bl{y=\sin\theta}\qquad\ye{y=\cos\theta}`, note: r`The five angles are five points on each curve. The curves are mirror images and cross at $45^\circ$.`,
    plot(p) { const A = [0, 30, 45, 60, 90], S = (q) => sin(rad(q)), K = (q) => cos(rad(q)); return { x: [r`\theta`, 0, 99], y: ['y', 0, 1.2], ticks: A.slice(1).map((v) => [v, `${v}^\\circ`]), curves: [[S, C.bl], [K, C.ye]], points: [...A.flatMap((v) => [[v, S(v), C.gy], [v, K(v), C.gy]]), [A[p.k], S(A[p.k]), C.bl, ''], [A[p.k], K(A[p.k]), C.ye, '']] }; },
  },
  'quotient-reciprocal': {
    tex: r`\or{y=\tan\theta}\quad\te{y=\cot\theta}\quad\pu{y=\sec\theta}\quad\re{y=\csc\theta}`, note: r`Tangent and cotangent are mirror images across $\frac{\pi}{4}$. So are secant and cosecant.`,
    plot: (p) => ({ x: [r`\theta`, 0, 1.85], y: ['y', 0, 4], ticks: [[PI / 4, over(1, 4)]], lines: [['x', PI / 2, r`\theta=\tfrac\pi2`, C.gy]],
      curves: [[tan, C.or], [(q) => 1 / tan(q), C.te], [(q) => 1 / cos(q), C.pu], [(q) => 1 / sin(q), C.re]].map(([f, c]) => [inside(f, 0, PI / 2), c]),
      points: [[p.q, tan(p.q), C.or, '', 'q'], [p.q, 1 / tan(p.q), C.te, '', 'q'], [p.q, 1 / cos(p.q), C.pu, '', 'q'], [p.q, 1 / sin(p.q), C.re, '', 'q']] }),
  },
  'pythagorean-identities': {
    tex: r`\bl{y=\sin^2\theta}\qquad\ye{y=\cos^2\theta}\qquad y=1`, note: r`When one curve goes up, the other goes down by the same amount. The two heights always add to 1.`,
    plot: (p) => ({ x: [r`\theta`, 0, 3.5], y: ['y', 0, 1.3], ticks: pis(4, 4), curves: [[(q) => sin(q) ** 2, C.bl], [(q) => cos(q) ** 2, C.ye], [() => 1, C.wh, { w: 2.5 }]], points: [[p.q, sin(p.q) ** 2, C.bl, '', 'q'], [p.q, cos(p.q) ** 2, C.ye, '', 'q']], drop: true }),
  },
  'sum-difference': {
    tex: r`y=\sin x`, note: r`The height at $\alpha+\beta$ is not the blue height plus the yellow height. The formula gives the correct mix.`,
    plot: (p) => ({ x: ['x', 0, 1.85], y: ['y', 0, 1.3], ticks: pis(3, 6), curves: [[sin, C.wh]], points: [[p.a, sin(p.a), C.bl, r`\alpha`, 'a'], [p.b, sin(p.b), C.ye, r`\beta`, 'b'], [p.a + p.b, sin(p.a + p.b), C.te, r`\alpha+\beta`]], drop: true }),
  },
  'double-angle': {
    tex: r`\bl{y=\sin\theta}\qquad\ye{y=\cos\theta}\qquad\pu{y=\sin2\theta}`, note: r`At any $\theta$, the purple height is 2 times the blue height times the yellow height.`,
    plot: (p) => ({ x: [r`\theta`, 0, 1.75], y: ['y', 0, 1.25], ticks: pis(3, 6), curves: [[sin, C.bl], [cos, C.ye], [(q) => sin(2 * q), C.pu]], points: [[p.q, sin(p.q), C.bl, '', 'q'], [p.q, cos(p.q), C.ye, '', 'q'], [p.q, sin(2 * p.q), C.pu, '', 'q']], drop: true }),
  },
  'half-angle': {
    tex: r`\bl{y=\sin\tfrac\theta2}\qquad\ye{y=\cos\tfrac\theta2}`, note: r`Halving the angle stretches each wave to twice its width. The two curves cross at $\frac{\pi}{2}$, where $\frac\theta2$ is $\frac{\pi}{4}$.`,
    plot: (p) => ({ x: [r`\theta`, 0, 3.5], y: ['y', 0, 1.25], ticks: pis(4, 4), curves: [[(q) => sin(q / 2), C.bl], [(q) => cos(q / 2), C.ye]], points: [[p.q, sin(p.q / 2), C.bl, '', 'q'], [p.q, cos(p.q / 2), C.ye, '', 'q']], drop: true }),
  },
  'sum-to-product': {
    tex: r`y=\sin x`, note: r`The green point is the middle of the segment, so its height is half of $\sin A+\sin B$. It is the purple height times $\cos\frac{A-B}{2}$.`,
    plot(p) { const m = (p.A + p.B) / 2, h = (sin(p.A) + sin(p.B)) / 2; return { x: ['x', 0, 1.85], y: ['y', 0, 1.25], ticks: pis(3, 6), curves: [[sin, C.wh]], segs: [[[p.A, sin(p.A)], [p.B, sin(p.B)], C.te], [[m, 0], [m, sin(m)], C.pu]], points: [[p.A, sin(p.A), C.bl, 'A', 'A'], [p.B, sin(p.B), C.ye, 'B', 'B'], [m, sin(m), C.pu, ''], [m, h, C.te, '']] }; },
  },
  'law-of-cosines': {
    tex: r`\te c=\sqrt{\bl a^2+\ye b^2-2\bl a\ye b\cos\te C}`, note: r`Open the angle and the third side grows. At $90^\circ$ (orange) this is the Pythagorean theorem.`,
    plot(p, on) { const F = (q) => sqrt(max(0, p.a ** 2 + p.b ** 2 - 2 * p.a * p.b * cos(rad(q)))), q = lerp(p.C, 90, on(6)); return { x: ['C', 0, 196], y: ['c', 0, (p.a + p.b) * 1.15], ticks: degrees, curves: [[inside(F, -1, 180.01), C.wh]], points: [[90, F(90), C.or, ''], [q, F(q), C.te, 'c', 'C']], drop: true }; },
  },
  'triangle-area': {
    tex: r`\text{Area}=\tfrac12\bl a\ye b\sin\te C`, note: r`The area is largest at $90^\circ$. Two angles that add to $180^\circ$ give the same area.`,
    plot(p) { const F = (q) => 0.5 * p.a * p.b * sin(rad(q)); return { x: ['C', 0, 196], y: [r`\text{Area}`, 0, F(90) * 1.25], ticks: degrees, curves: [[inside(F, -1, 180.01), C.wh]], points: [[180 - p.C, F(p.C), C.gy, ''], [p.C, F(p.C), C.te, '', 'C']], segs: [[[p.C, F(p.C)], [180 - p.C, F(p.C)], C.gy]], drop: true }; },
  },
  'ambiguous-case': {
    tex: r`y=\or c^2-(2\ye b\cos\te A)\,\or c+\ye b^2-\bl a^2`, note: r`This is the law of cosines with everything moved to one side. Each crossing with $c>0$ is a third side that works, so the crossings count the triangles.`,
    plot(p, on) {
      const h = p.b * sin(rad(p.A)), a = [[2, h * 0.7], [3, h], [4, (h + p.b) / 2], [5, p.b * 1.18], [6, p.a]].reduce((v, [k, t]) => lerp(v, t, on(k)), p.a), m = p.b * cos(rad(p.A)), F = (c) => c * c - 2 * m * c + p.b ** 2 - a * a, D = a * a - h * h, d = sqrt(max(0, D));
      const roots = D < -0.02 ? [] : d < 0.15 ? [m] : [m - d, m + d]; // a = h: the curve just touches the axis
      return { x: ['c', -1.5, 9.4], y: ['y', min(-3, -D * 1.2), max(8, p.b ** 2 * 0.6)], curves: [[F, C.wh]], points: roots.filter((c) => c > 0.02).map((c) => [c, 0, C.or, '']) };
    },
  },
  'dot-product': {
    tex: r`y=|\bl{\vec a}|\,|\ye{\vec b}|\cos\te\theta`, note: r`Keep the lengths and turn one vector. The dot product is positive before $90^\circ$, 0 at $90^\circ$, and negative after.`,
    plot(p) { const m = hypot(p.ax, p.ay) * hypot(p.bx, p.by), k = max(m, 0.5), q = m > 1e-9 ? (Math.acos(clamp((p.ax * p.bx + p.ay * p.by) / m, -1, 1)) * 180) / PI : 90, F = (t) => m * cos(rad(t)); return { x: [r`\theta`, 0, 196], y: ['y', -1.25 * k, 1.25 * k], ticks: degrees, curves: [[inside(F, -1, 180.01), C.wh]], points: [[q, F(q), C.te, '']], drop: true }; },
  },
  'vector-projection': {
    tex: r`y=|\bl{\vec a}-t\,\ye{\vec b}|`, note: r`$t$ says how many copies of $\vec b$ to walk along the line, and $y$ is the distance left to the tip of $\vec a$. The lowest point is the projection.`,
    plot(p) { const bb = p.bx ** 2 + p.by ** 2, k = (p.ax * p.bx + p.ay * p.by) / bb, F = (t) => hypot(p.ax - t * p.bx, p.ay - t * p.by), w = max(1.5, abs(k) * 1.3); return { x: ['t', min(k - w, -0.3), max(k + w, 0.3)], y: ['y', 0, F(k + w) * 1.1], curves: [[F, C.wh]], points: [[k, F(k), C.te, '']], drop: true }; },
  },
  'polar-conversion': {
    tex: r`\bl{x=r\cos\theta}\qquad\ye{y=r\sin\theta}`, note: r`Turn $\theta$ and the two coordinates move as two waves. The height of each wave is $r$.`,
    plot: (p) => ({ x: [r`\theta`, 0, 6.8], y: [r`\text{value}`, -p.r * 1.3, p.r * 1.3], ticks: pis(4, 2), curves: [[(q) => p.r * cos(q), C.bl], [(q) => p.r * sin(q), C.ye]], points: [[p.q, p.r * cos(p.q), C.bl, '', 'q'], [p.q, p.r * sin(p.q), C.ye, '', 'q']], drop: true }),
  },
  'polar-roses': {
    tex: r`\pu r=\bl a\cos(\ye n\te\theta)`, note: r`The wave wraps around a point to make the rose. Each arch, above or below the axis, draws one petal. When $n$ is odd, every petal gets drawn twice.`,
    plot(p) { const F = (q) => p.a * cos(p.n * q); return { x: [r`\theta`, 0, 6.8], y: ['r', -p.a * 1.3, p.a * 1.3], ticks: pis(4, 2), curves: [[(q) => (F(q) >= 0 && q <= TAU ? F(q) : NaN), C.wh, { n: 1400 }], [(q) => (F(q) <= 0 && q <= TAU ? F(q) : NaN), C.re, { n: 1400 }]], points: [[p.q, F(p.q), C.te, 'r', 'q']], drop: true }; },
  },
  'parametric-ellipse': {
    tex: r`\bl{x=a\cos t}\qquad\ye{y=b\sin t}`, note: r`Two waves, one for each direction. Together they trace the ellipse.`,
    plot(p, on) { const a = lerp(1, p.a, on(1)), b = lerp(1, p.b, on(1)), k = max(a, b); return { x: ['t', 0, 6.8], y: [r`\text{value}`, -k * 1.3, k * 1.3], ticks: pis(4, 2), curves: [[(t) => a * cos(t), C.bl], [(t) => b * sin(t), C.ye]], points: [[p.t, a * cos(p.t), C.bl, '', 't'], [p.t, b * sin(p.t), C.ye, '', 't']], drop: true }; },
  },
  'projectile-motion': {
    tex: r`y=\ye h+(\bl{v_0}\sin\te\theta)\,t-\tfrac12\re gt^2`, note: r`The heights are the same as in the picture, but across is time instead of distance. The horizontal speed never changes, so the path has the same shape as this graph.`,
    plot(p) { const s = p.v * sin(rad(p.q)), F = (t) => p.h + s * t - 4.9 * t * t, end = (s + sqrt(s * s + 19.6 * p.h)) / 9.8, t = min(p.t, end); return { x: ['t', 0, end * 1.15], y: ['y', 0, F(s / 9.8) * 1.2], curves: [[inside(F, -1, end), C.wh]], points: [[t, F(t), C.te, '', 't']], drop: true }; },
  },
  'arithmetic-term': {
    tex: r`a_n=\bl{a_1}+(\pu n-1)\ye d`, note: r`Adding the same amount each time puts the points on a line. Its slope is $d$.`,
    plot(p) { const F = (k) => p.a + (k - 1) * p.d; return { x: ['n', 0, p.n + 1], y: ['a_n', 0, F(p.n) * 1.25], curves: [[inside(F, 0.99, 99), C.wh, guide]], points: [...range(p.n - 1, (i) => [i + 1, F(i + 1), C.bl]), [p.n, F(p.n), C.te, 'a_n']] }; },
  },
  'arithmetic-sum': {
    tex: r`S_n=\frac{\pu n}{2}\left(\bl{a_1}+\te{a_n}\right)`, note: r`The terms are on a line, but their sums are on a parabola (when $d\neq0$), because the formula has $n$ times $n$ in it.`,
    plot(p) { const F = (k) => (k * (2 * p.a + (k - 1) * p.d)) / 2; return { x: ['n', 0, p.n + 1], y: ['S_n', 0, F(p.n) * 1.25], curves: [[F, C.wh, guide]], points: [...range(p.n - 1, (i) => [i + 1, F(i + 1), C.bl]), [p.n, F(p.n), C.te, 'S_n']] }; },
  },
  'geometric-sum': {
    tex: r`S_n=\bl a\,\frac{1-\ye r^{\pu n}}{1-\ye r}`, note: r`Each point adds one more term. If $r<1$ the steps shrink and the points level off. If $r>1$ they keep climbing faster.`,
    plot(p) { const F = (k) => (abs(p.r - 1) < 1e-9 ? k * p.a : (p.a * (1 - p.r ** k)) / (1 - p.r)); return { x: ['n', 0, p.n + 1], y: ['S_n', 0, F(p.n) * 1.25], curves: [[F, C.wh, guide]], points: [...range(p.n - 1, (i) => [i + 1, F(i + 1), C.bl]), [p.n, F(p.n), C.te, 'S_n']] }; },
  },
  'infinite-geometric': {
    tex: r`S_n=\bl a+\bl a\ye r+\cdots+\bl a\ye r^{n-1}`, note: r`Each point is the sum of the first $n$ terms. The points get as close as you like to the dashed line.`,
    plot(p) { const L = p.a / (1 - p.r), S = (n) => L * (1 - p.r ** n), top = max(L, p.a) * 1.3; return { x: ['n', 0, 13], y: ['S_n', 0, top], curves: [], lines: [['y', L, r`y=\tfrac{a}{1-r}`, C.te]], points: range(12, (i) => [i + 1, S(i + 1), C.bl]) }; },
  },
  'sum-of-squares': {
    tex: r`S_n=\frac{\pu n(\pu n+1)(2\pu n+1)}{6}`, note: r`Adding squares gives points on a cubic curve, because the formula multiplies three lengths.`,
    plot(p) { const F = (k) => (k * (k + 1) * (2 * k + 1)) / 6; return { x: ['n', 0, p.n + 1], y: ['S_n', 0, F(p.n) * 1.3], curves: [[F, C.wh, guide]], points: [...range(p.n - 1, (i) => [i + 1, F(i + 1), C.bl]), [p.n, F(p.n), C.te, 'S_n']] }; },
  },
  'binomial-theorem': {
    tex: r`\bl{y=x^n}\qquad\ye{y=(x+b)^n}`, note: r`At $x=a$, the gap between the curves is every term of the expansion after $a^n$.`,
    plot(p) { const F = (x) => x ** p.n, S = (x) => (x + p.b) ** p.n; return { x: ['x', 0, p.a * 1.35], y: ['y', 0, S(p.a) * 1.2], curves: [[F, C.bl], [S, C.ye]], segs: [[[p.a, F(p.a)], [p.a, S(p.a)], C.te]], points: [[p.a, F(p.a), C.bl, 'a^n', 'a'], [p.a, S(p.a), C.ye, '(a+b)^n', 'a']] }; },
  },
  'sin-x-over-x': {
    tex: r`\bl{y=\frac{\sin x}{x}}\qquad\ye{y=\cos x}\qquad y=1`, note: r`Blue is trapped between yellow and white. At 0 those two meet at 1, so blue has nowhere else to go. Blue has a hole at $x=0$.`,
    plot(p, on) { const x = lerp(p.x, min(p.x, 0.16), on(5)), F = (t) => (abs(t) < 1e-9 ? NaN : sin(t) / t); return { x: ['x', -1.6, 1.75], y: ['y', 0, 1.35], curves: [[() => 1, C.wh, { w: 2.5 }], [cos, C.ye], [F, C.bl]], holes: [[0, 1, C.bl]], points: [[x, F(x), C.bl, '', 'x']], drop: true }; },
  },
  'power-rule': {
    tex: r`y=x^n\qquad\te{\text{secant line}}`, note: r`The slope of the green line is the difference quotient. As $h$ shrinks, the line settles onto the curve, and its slope becomes $nx^{n-1}$.`,
    plot(p, on) { const h = lerp(p.h, 0.03, on(4)), F = (x) => x ** p.n, m = (F(p.x + h) - F(p.x)) / h, w = p.x + p.h + 0.4; return { x: ['x', 0, w], y: ['y', -0.12 * F(w), F(w) * 1.05], curves: [[(x) => F(p.x) + m * (x - p.x), C.te, { w: 3 }], [F, C.wh]], points: [[p.x + h, F(p.x + h), C.te, ''], [p.x, F(p.x), C.bl, '', 'x']] }; },
  },
};

const width = (s) => s.replace(/\\(t?frac|text|sqrt)/g, '').replace(/\\[a-z]+/gi, 'x').replace(/[{}^_\s]/g, '').length * 9 + 8;
/** Turn an entry into a scene that a Stage can draw. */
export const graphScene = (G, F) => ({
  stretch: true, pad: [50, 34, 30, 28], params: F.params, limit: F.limit,
  view(p, on) { const q = G.plot(p, on); return [q.x[1], q.x[2], q.y[1], q.y[2]]; },
  draw(g, p) {
    const q = G.plot(p, (k) => g.on(k));
    for (const P of q.points) if (P[2] === C.te && P[1] < -1e-9) P[2] = C.re; // a negative value is red
    const k = clamp(g.h / 220, 1, 1.7), [, bx1] = g.bounds, boxes = [];
    // the smallest round step that leaves room for its number
    const step = (px, least) => { for (let e = 0.01; e < 1e7; e *= 10) for (const m of [1, 2, 5]) if (m * e * px >= least) return m * e; return 1; };
    g.axes({ x: q.x[0], y: '', step: max(step(g.sx, 44), q.x[0] === 'n' ? 1 : 0), // n counts terms, so it has whole numbers only
       stepY: step(g.sy, 34), xTicks: q.ticks, a: 0.9 });
    g.label([0, g.bounds[3]], q.y[0], { c: C.gy, at: 'w', dx: 11, dy: -14, size: 0.9 });
    for (const [axis, v, name, c] of q.lines || []) {
      if (axis === 'x') { g.seg([v, g.bounds[2]], [v, g.bounds[3]], { c, w: 2.5, dash: 8 }); g.label([v, g.bounds[3]], name, { c, at: 'w', dx: 8, dy: -20 * k, size: 0.9 }); }
      else { g.seg([0, v], [bx1, v], { c, w: 2.5, dash: 8 }); g.label([bx1, v], name, { c, at: 'e', dx: -12, dy: 18 * k, size: 0.9 }); }
    }
    for (const [f, c, o] of q.curves) g.plot(f, q.x[1], q.x[2], { c, w: 4, ...o });
    if (q.drop) for (const [x, y, c, , drag] of q.points) if (c !== C.gy) (G.names?.[drag] ? (fn) => g.as(G.names[drag], fn) : (fn) => fn())(() => g.seg([x, y], [x, 0], c === C.te || c === C.re ? { c, w: 3 } : { c, w: 2, dash: 5, a: 0.6 }));
    for (const [a, b, c] of q.segs || []) g.seg(a, b, { c, w: 3.5 });
    for (const [x, y, c] of q.holes || []) { g.dot([x, y], { c, r: 7 }); g.dot([x, y], { c: C.bg, r: 4 }); }
    const named = (drag, fn) => (G.names?.[drag] ? g.as(G.names[drag], fn) : fn());
    for (const [x, y, c, name, drag] of q.points) named(drag, () => {
      if (drag && F.params[drag]) g.handle([x, y], (v) => { p[drag] = v; }, { c });
      else g.dot([x, y], { c, r: name === undefined ? 4.5 : 7 });
      boxes.push([g.px([x, y])[0], g.px([x, y])[1], 9, 9]);
    });
    // put each name on the side of its point where it covers the least
    for (const [x, y, c, name] of q.points) {
      if (!name) continue;
      const P = g.px([x, y]), w = (width(name) / 2) * min(k, 1.4), h = 11 * min(k, 1.4);
      const cost = ([X, Y]) => {
        let s = X - w < 4 || X + w > g.w - 4 || Y - h < 4 || Y + h > g.h - 4 ? 60 : 0;
        for (const b of boxes) if (abs(b[0] - X) < b[2] + w && abs(b[1] - Y) < b[3] + h) s += 25;
        for (const [f] of q.curves) for (let i = -2; i <= 2; i++) { const t = g.unpx(X + (i * w) / 2, 0)[0], v = f(t); if (Number.isFinite(v) && abs(g.px([t, v])[1] - Y) < h + 3) s += 4; }
        if (abs(g.px([0, 0])[1] - Y) < h) s += 6;
        if (abs(g.px([0, 0])[1] - 14 - Y) < h + 6) s += 3;
        if (abs(g.px([0, 0])[0] - X) < w) s += 6;
        return s;
      };
      const spots = [[1, -1], [-1, 1], [1, 1], [-1, -1], [0, 1.4], [0, -1.4]].map(([i, j]) => [P[0] + i * (w + 8), P[1] + j * (h + 8)]);
      const S = spots.reduce((a, b) => (cost(b) < cost(a) ? b : a));
      boxes.push([S[0], S[1], w, h]);
      g.label([x, y], name, { c, dx: S[0] - P[0], dy: S[1] - P[1] });
    }
  },
});
export default graphs;
