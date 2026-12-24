import { r, C, f, fp, fs, lerp, mix, polar, range, R, RI, PI, deg, clamp } from '../kit.js';
const { sin, cos, tan, abs } = Math;

const sinc = {
  slug: 'sin-x-over-x', name: 'The limit of sin x over x',
  tex: r`\lim_{\te x\to0}\frac{\bl{\sin x}}{\te x}=1`,
  assume: r`$\te x$ is in radians. We prove it for $0<x<\frac\pi2$. Negative $x$ gives the same values because the fraction is even.`,
  params: { x: [0.9, 0.05, 1.2, 0.01, 'x', 'te'] },
  live: (p) => r`\cos ${f(p.x)}=${f(cos(p.x), 3)}\;<\;\frac{\sin ${f(p.x)}}{${f(p.x)}}=${f(sin(p.x) / p.x, 3)}\;<\;1`,
  view: (p, on) => mix([-0.35, 1.75, -0.2, 1.4], [-0.35, 1.75, -0.2, 1.4], 0),
  draw(g, p) {
    const x = lerp(p.x, Math.min(p.x, 0.16), g.on(5)), o = [0, 0], P = polar(1, x), T = [1, tan(x)], A = [1, 0], e1 = g.on(1), e2 = g.on(2), e3 = g.on(3);
    g.arc(o, 1, 0, PI / 2 + 0.15, { c: C.gy, w: 2.5 }); g.seg([-0.3, 0], [1.6, 0], { c: C.gy, w: 2 });
    if (T[1] < 5) { g.poly([o, A, T], { c: C.or, fill: 0.25, w: 3, a: e3 }); g.seg(A, T, { c: C.or, w: 5, a: e3 }); g.label([1, T[1] / 2], r`\tan x`, { c: C.or, at: 'w', dx: 12, a: e3 }); }
    g.sector(o, 1, 0, x, { c: C.te, fill: 0.35, w: 3, a: e2 }); g.arc(o, 1, 0, x, { c: C.te, w: 6 }); g.poly([o, A, P], { c: C.bl, fill: 0.45, w: 3, a: e1 });
    g.seg(o, A, { w: 4 }); g.seg(o, P, { w: 4 }); g.seg([P[0], 0], P, { c: C.bl, w: 5 }); g.label([P[0], P[1] / 2], r`\sin x`, { c: C.bl, at: 'e', dx: -8, a: P[1] > 0.25 ? 1 : 0 }); g.label([0.45, 0], '1', { dy: -18 }); if (x > 0.12) g.angle(o, 0, x, { c: C.te, r: 0.16, label: 'x' }); g.label(polar(1, x * 0.6), 'x', { c: C.te, dx: 13, dy: 8, a: (1 - e3) * (x > 0.2 ? 1 : 0) });
    const z = g.on(5), Y = (v) => 0.72 + 0.5 * v; void Y;
    if (z > 0.01) [0.5, 0.1, 0.01].forEach((q, i) => g.label([-0.3, 1.27 - i * 0.13], r`x=${q}:\quad\tfrac{\sin x}{x}\approx${(sin(q) / q).toFixed(6)}`, { at: 'w', a: z }));
    g.handle(P, (u, v) => { p.x = Math.atan2(v, u); }, { c: C.te, a: 1 - z });
  },
  steps: [
    [r`\lim_{\te x\to0}\frac{\bl{\sin x}}{\te x}\quad\text{has the indeterminate form }\tfrac00`, r`Direct substitution fails: $\frac00$ is not a number, only a sign that more work is needed. So we ask what the fraction approaches. We trap it between two simple things, using three areas.`],
    [r`\bl{\text{triangle}}=\tfrac12(1)(\bl{\sin x})`, r`The blue triangle has base 1 and height $\sin x$.`],
    [r`\te{\text{sector}}=\tfrac12(1)^2\te x`, r`The slice of the circle contains that triangle, so it is bigger. Its area is $\frac12r^2\theta$. This is where radians are required.`],
    [r`\or{\text{big triangle}}=\tfrac12(1)(\or{\tan x})\quad\text{so}\quad\bl{\sin x}<\te x<\or{\tan x}`, r`The orange triangle contains the slice. Order the three areas and multiply by 2.`],
    [r`1<\frac{x}{\sin x}<\frac{1}{\cos x}\quad\text{so}\quad\cos x<\frac{\sin x}{x}<1`, r`Divide everything by $\sin x$, which is positive. Then take reciprocals, which reverses the order.`],
    [r`\lim_{x\to0}\cos x=1,\quad\text{so}\quad\lim_{x\to0}\frac{\sin x}{x}=1`, r`As $x\to0$, $\cos x$ goes to 1. The fraction is squeezed between something approaching 1 and 1 itself, so it has nowhere else to go. This is the squeeze theorem.`],
  ],
  memory: { made: true, title: 'Up close, arcs are straight', text: r`Zoom in on a tiny angle: the arc $x$ and the height $\sin x$ look the same, so their ratio is 1. Or think of a sandwich: if both slices of bread go to 1, so does the filling.` },
  checks: [() => { const x = R(1e-4, 5e-3); return [sin(x) / x, 1]; }, () => { const x = R(0.01, 1.5); return [sin(x) < x && x < tan(x) && cos(x) < sin(x) / x ? 1 : 0, 1]; }],
};

const infinity = {
  slug: 'limits-at-infinity', name: 'Limits at infinity',
  tex: r`\lim_{x\to\infty}\frac{1}{x^{\pu n}}=0`,
  assume: r`$\pu n>0$.`,
  params: { e: [0.3, 0.02, 0.8, 0.01, r`\text{gap}`, 'or'], n: [1, 1, 4, 1, 'n', 'pu'] },
  live: (p) => r`\text{gap}=${f(p.e)}:\quad\text{it works for every }x>\left(\tfrac{1}{${f(p.e)}}\right)^{1/${p.n}}\approx ${f(p.e ** (-1 / p.n))}`,
  view: (p, on) => { const X = p.e ** (-1 / p.n), w = Math.max(9, X * 1.6); return [-0.06 * w, w, -0.25, 1.45]; }, stretch: true,
  draw(g, p) {
    const F = (x) => x ** -p.n, X = p.e ** (-1 / p.n), B = g.bounds, e1 = g.on(1), e3 = g.on(3), st = B[1] > 24 ? 10 : B[1] > 12 ? 5 : 1;
    g.axes({ step: st, stepY: 0.5 }); g.seg([0, 0], [B[1], 0], { c: C.pu, w: 3, dash: 10, a: g.on(4) }); g.label([B[1] * 0.72, 0], 'y=0', { c: C.pu, dy: -34, a: g.on(4) }); g.rect(0, -p.e, B[1] + 1, 2 * p.e, { c: C.or, fill: 0.16, w: 0, a: e1 }); for (const s of [1, -1]) g.seg([0, s * p.e], [B[1], s * p.e], { c: C.or, w: 2.5, dash: 9, a: e1 }); g.label([B[1], p.e], r`\text{gap}`, { c: C.or, at: 'e', dx: -18, dy: 16, a: e1 });
    g.plot(F, 0.4, B[1], { c: C.wh, w: 5, d: g.on(0), n: 500 }); g.label([1, 1], r`y=\tfrac{1}{x^n}`, { at: 'w', dx: 20, dy: 16 });
    g.plot(F, X, B[1], { c: C.te, w: 7, a: e3, n: 300 }); g.seg([X, 0], [X, p.e], { c: C.te, w: 3, dash: 6, a: g.on(2) }); g.dot([X, p.e], { c: C.te, r: 9, a: g.on(2) }); g.label([X, 0], r`x=${f(X)}`, { c: C.te, at: 'w', dy: 16, dx: 10, a: g.on(2) });
    g.handle([0, p.e], (x, y) => { p.e = y; }, { c: C.or, a: e1 });
  },
  steps: [
    [r`f(x)=\frac{1}{x^{\pu n}}`, r`The graph gets close to 0 but never reaches it. What does it mean to say the limit is 0?`],
    [r`\text{How close to 0? You choose the }\or{\text{gap}}`, r`Think of it as a challenge. You pick how close is close enough, even an extremely thin band around 0. Drag the orange point.`],
    [r`\frac{1}{x^{\pu n}}<\or{\text{gap}}\quad\text{when}\quad x^{\pu n}>\frac{1}{\or{\text{gap}}}\quad\text{when}\quad x>\left(\frac{1}{\or{\text{gap}}}\right)^{1/\pu n}`, r`I answer by solving for $x$. All quantities are positive, so taking reciprocals reverses the inequality, and taking the $n$th root keeps it.`],
    [r`x>\te{\left(\frac{1}{\or{\text{gap}}}\right)^{1/\pu n}}\quad\text{so}\quad0<f(x)<\or{\text{gap}}`, r`From that point on, the whole graph stays inside the band. Not just once, but forever.`],
    [r`\text{Every gap has an answer, so}\quad\lim_{x\to\infty}\frac{1}{x^{\pu n}}=0`, r`A thinner band only moves the starting point farther right. That is the exact meaning of the limit.`],
    [r`\frac{3x^2+5}{2x^2-x}=\frac{3+\frac{5}{x^2}}{2-\frac1x}\quad\text{so}\quad\lim_{x\to\infty}\frac{3x^2+5}{2x^2-x}=\frac{3+0}{2-0}=\frac32`, r`How it gets used: divide by the highest power in the denominator, and each leftover piece is a number over a power of $x$, which goes to 0.`],
  ],
  memory: { made: true, title: 'One pizza, endless guests', text: r`Share one pizza with more and more people and each slice goes to nothing. A fixed top over a growing bottom goes to 0. For full rational functions, use BOBO BOTN EATS DC from Unit 2.` },
  checks: [() => { const n = RI(1, 4), e = R(0.01, 0.9), X = (1 / e) ** (1 / n); return [X ** -n, e]; }, () => { const x = 1e7; return [(3 * x * x + 5) / (2 * x * x - x), 1.5]; }],
};

const F = (x) => x * x / 3 + 0.6;
const diffQuot = {
  slug: 'difference-quotient', name: 'The difference quotient', kind: 'definition',
  tex: r`f'(\ye x)=\lim_{\te h\to0}\frac{f(\ye x+\te h)-f(\ye x)}{\te h}`,
  assume: r`$\te h\neq0$ in the fraction, and the limit must exist. The picture uses $f(x)=\frac13x^2+\frac35$.`,
  params: { x: [1, -2, 2.4, 0.1, 'x', 'ye'], h: [1.8, 0.05, 2.4, 0.05, 'h', 'te'] },
  live: (p) => r`\frac{f(${f(p.x + p.h)})-f(${f(p.x)})}{${f(p.h)}}=${f((F(p.x + p.h) - F(p.x)) / p.h, 3)}\qquad f'(${f(p.x)})=\tfrac23\cdot${fp(p.x)}=${f((2 * p.x) / 3, 3)}`,
  view: [-3, 5.4, -0.7, 5.6],
  draw(g, p) {
    const h = lerp(p.h, 0.03, g.on(3)), P = [p.x, F(p.x)], Q = [p.x + h, F(p.x + h)], m = (Q[1] - P[1]) / h, L = (x, k) => P[1] + k * (x - P[0]), e = g.on(1), big = h > 0.35 ? 1 : 0, z = g.on(4);
    g.axes(); g.plot(F, -4, 6, { c: C.wh, w: 5, d: g.on(0) }); 
    if (g.on(3) > 0.01) for (let i = 1; i <= 4; i++) { const k = p.h * 0.62 ** i, s = (F(p.x + k) - F(p.x)) / k; g.seg([-9, L(-9, s)], [9, L(9, s)], { c: C.or, w: 1.5, a: 0.3 * g.on(3) }); }
    g.seg([-9, L(-9, m)], [9, L(9, m)], { c: g.on(3) > 0.5 ? C.pu : C.or, w: 4, a: g.on(2) }); g.label([p.x - 1.6, L(p.x - 1.6, m)], g.on(3) > 0.5 ? r`\text{tangent}` : r`\text{secant}`, { c: g.on(3) > 0.5 ? C.pu : C.or, dy: -20, dx: 14, a: g.on(2) });
    g.seg(P, [Q[0], P[1]], { c: C.te, w: 5, a: e * big }); g.seg([Q[0], P[1]], Q, { c: C.bl, w: 5, a: e * big }); g.label([p.x + h / 2, P[1]], 'h', { c: C.te, dy: -16, a: e * big }); g.label([Q[0], (P[1] + Q[1]) / 2], r`f(x+h)-f(x)`, { c: C.bl, at: 'w', dx: 10, a: e * big });
    g.seg([p.x, 0], P, { c: C.ye, w: 2, dash: 6 }); g.label([p.x, 0], 'x', { c: C.ye, dy: -18 }); g.seg([Q[0], 0], Q, { c: C.te, w: 2, dash: 6, a: big }); g.label([Q[0], 0], 'x+h', { c: C.te, dy: -18, a: big });
    g.label([-2.8, 5.1], r`f'(x)=\tfrac23x`, { c: C.pu, at: 'w', size: 1.2, a: z });
    g.handle(Q, (x) => { p.h = x - p.x; }, { c: C.te, a: 1 - g.on(3) }); g.handle(P, (x) => { p.x = x; }, { c: C.ye });
  },
  steps: [
    [r`(\ye x,f(\ye x))`, r`How steep is a curve at a single point? Slope needs two points, and we have only one.`],
    [r`(\ye x+\te h,\,f(\ye x+\te h))`, r`So borrow a second point, a small distance $h$ away.`],
    [r`\text{slope}=\frac{f(\ye x+\te h)-f(\ye x)}{(\ye x+\te h)-\ye x}=\frac{f(\ye x+\te h)-f(\ye x)}{\te h}`, r`This is the average rate of change from Unit 1, with $a=x$ and $b=x+h$. It is the slope of the secant line.`],
    [r`f'(\ye x)=\lim_{\te h\to0}\frac{f(\ye x+\te h)-f(\ye x)}{\te h}`, r`Slide the second point toward the first. The secant lines settle on one line, the tangent. We define the slope of the curve to be that limit and call it the derivative.`],
    [r`\frac{\frac13(\ye x+\te h)^2-\frac13\ye x^2}{\te h}=\frac{\frac23\ye x\te h+\frac13\te h^2}{\te h}=\tfrac23\ye x+\tfrac13\te h\quad\text{so}\quad f'(\ye x)=\lim_{\te h\to0}\left(\tfrac23\ye x+\tfrac13\te h\right)=\tfrac23\ye x`, r`Try it with the curve in the picture. We cannot plug in $h=0$ at the start. After we simplify and cancel $h$, we can see where the value is going.`],
  ],
  memory: { made: true, title: 'Unit 1 slope with a shrinking step', text: r`You already know it: end minus start, over the step. New here is only that the step $h$ shrinks to 0. In practice: plug in, expand, cancel an $h$, then let $h$ go to 0. If no $h$ cancels, look for an algebra mistake.` },
  checks: [() => { const x = R(-3, 3), h = 1e-6; return [(F(x + h) - F(x)) / h, (2 * x) / 3]; }, () => { const x = R(-3, 3), h = R(0.1, 2); return [(F(x + h) - F(x)) / h, (2 * x) / 3 + h / 3]; }],
};

const powerRule = {
  slug: 'power-rule', name: 'The power rule',
  tex: r`f(\bl x)=\bl x^{\pu n}\quad\text{has}\quad f'(\bl x)=\pu n\,\bl x^{\pu n-1}`,
  assume: r`We prove it for $\pu n=1,2,3,\dots$. It is true for every real power, which calculus proves later. The picture shows $n=3$.`,
  params: { x: [2, 1.2, 2.6, 0.1, 'x', 'bl'], h: [0.6, 0.05, 0.9, 0.05, 'h', 'te'], n: [3, 1, 6, 1, 'n', 'pu'] },
  live: (p) => r`\frac{(${f(p.x + p.h)})^{${p.n}}-${f(p.x)}^{${p.n}}}{${f(p.h)}}=${f(((p.x + p.h) ** p.n - p.x ** p.n) / p.h)}\qquad ${p.n}\cdot${f(p.x)}^{${p.n - 1}}=${f(p.n * p.x ** (p.n - 1))}`,
  three: (p, on) => ({ theta: 0.72, phi: 0.52, dist: 13 + 2 * on(2), at: [1.2, 1.2, 1.05] }),
  draw(g, p) {
    const x = p.x, h = lerp(p.h, 0.03, g.on(4)), e = g.on(1), gap = 0.5 * g.on(2), col = [C.bl, C.ye, C.or, C.re];
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
      const m = i + j + k; if (m && e < 0.01) continue;
      const s = [i ? h : x, j ? h : x, k ? h : x].map((q, d) => ([i, j, k][d] ? q * Math.max(e, 0.02) : q)), P = [i ? x + gap : 0, j ? x + gap : 0, k ? x + gap : 0];
      g.box(P, s, { c: col[m], a: 1 });
      const mid = P.map((q, d) => q + s[d] / 2);
      if (m === 1 && g.on(2) > 0.5) g.label(mid.map((q, d) => q + ([i, j, k][d] ? h / 2 + 0.05 : 0)), 'x^2h', { c: C.wh, a: g.on(2) }); if (m === 2 && g.during(2, 3) > 0.5) g.label(mid.map((q, d) => q + ([i, j, k][d] ? h * 0.8 + 0.1 : 0)), 'xh^2', { c: C.or, a: g.during(2, 3) }); if (m === 3 && g.during(2, 3) > 0.5) g.label(mid.map((q) => q + h * 0.8 + 0.1), 'h^3', { c: C.re, a: g.during(2, 3) });
    }
    g.label([x, x / 2, 0], 'x', { c: C.bl, dy: -20, a: 1 - g.on(1) }); g.label([x / 2, x, 0], 'x', { c: C.bl, dy: -20, a: 1 - g.on(1) }); g.label([x, x / 2, x / 2], 'x^3', { size: 1.4, a: 1 - g.on(2) * 1 - 0 * e });
    g.label([x + h, x + h, x / 2], 'x', { c: C.bl, a: e * (1 - g.on(2)), dy: 0 }); g.label([x + h, x + h, x + h / 2], 'h', { c: C.te, a: e * (1 - g.on(2)) });
  },
  steps: [
    [r`f(\bl x)=\bl x^{\pu n}`, r`Picture $x^3$ as the volume of a cube with side $x$. The derivative asks how fast the volume grows when the side grows.`],
    [r`\frac{(\bl x+\te h)^{\pu n}-\bl x^{\pu n}}{\te h}`, r`Let each side grow by $h$. The new volume on the outside, divided by $h$, is the difference quotient.`],
    [r`(\bl x+\te h)^{\pu n}=\bl x^{\pu n}+\ye{\pu n\bl x^{\pu n-1}\te h}+\or{\tbinom{\pu n}{2}\bl x^{\pu n-2}\te h^2+\cdots+\te h^{\pu n}}`, r`Expand with the binomial theorem. For the cube there are 3 flat slabs $x^2h$, 3 thin rods $xh^2$ and one tiny corner $h^3$.`],
    [r`\frac{(\bl x+\te h)^{\pu n}-\bl x^{\pu n}}{\te h}=\ye{\pu n\bl x^{\pu n-1}}+\or{\tbinom{\pu n}{2}\bl x^{\pu n-2}\te h+\cdots+\te h^{\pu n-1}}`, r`The $x^n$ cancels. Divide by $h$: the slabs lose their $h$ completely, but every other piece still has at least one.`],
    [r`\lim_{\te h\to0}\left(\or{\tbinom{\pu n}{2}\bl x^{\pu n-2}\te h+\cdots+\te h^{\pu n-1}}\right)=0`, r`As $h$ shrinks, the rods and the corner become nothing compared to the slabs.`],
    [r`f'(\bl x)=\pu n\,\bl x^{\pu n-1}`, r`Only the slabs are left. A cube grows on 3 faces, each with area $x^2$, so the rate is $3x^2$. In general there are $n$ faces, each of size $x^{n-1}$.`],
  ],
  memory: { title: 'Bring it down, knock it down', text: r`Bring the exponent down in front, then knock the exponent down by one. The reason is the faces of the cube: $n$ of them, each one dimension smaller.`, tex: r`x^{\ye5}\;\to\;\ye5\,x^{\ye5-1}=5x^4` },
  checks: [() => { const x = R(0.5, 3), n = RI(1, 6), h = 1e-6; return [((x + h) ** n - (x - h) ** n) / (2 * h), n * x ** (n - 1)]; }],
};

export default { n: 11, name: 'Introduction to limits', short: 'Limits', blurb: 'What happens as we get closer and closer, and the doorway to calculus.', formulas: [sinc, infinity, diffQuot, powerRule] };
