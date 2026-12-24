import { r, C, f, fs, lerp, mix, rot, polar, range, R, PI, TAU, deg, rad, clamp } from '../kit.js';
import { cone } from './cone.js';
import twoRadicals from './radicals.js';
const { sin, cos, sqrt, abs, hypot, atan2 } = Math;

const parabola = {
  slug: 'parabola', name: 'Parabola',
  tex: r`\bl x^2=4\pu p\,\ye y`,
  assume: r`Vertex at the origin, focus $(0,\pu p)$, directrix $y=-\pu p$, with $\pu p\neq0$. For a vertex at $(h,k)$, replace $x$ with $x-h$ and $y$ with $y-k$.`,
  params: { p: [1, 0.4, 2, 0.05, 'p', 'pu'], x: [2.6, -4, 4, 0.05, 'x', 'bl'] },
  live: (p) => { const y = p.x ** 2 / 4 / p.p; return r`\text{to focus }\sqrt{(${f(p.x)})^2+(${f(y - p.p)})^2}=${f(hypot(p.x, y - p.p))}\qquad\text{to directrix }${f(y + p.p)}`; },
  view: (p) => [-4.4, 4.4, -p.p - 0.5, Math.max(4.2, Math.min(9, p.x ** 2 / 4 / p.p + 0.6))],
  draw(g, p) {
    const F = [0, p.p], y = p.x ** 2 / 4 / p.p, P = [p.x, y], D = [p.x, -p.p], B = g.bounds, e = g.on(1);
    g.axes({ a: 0.7 }); g.seg([B[0], -p.p], [B[1], -p.p], { c: C.te, w: 4, dash: 12 }); g.label([B[1], -p.p], r`y=-p`, { c: C.te, at: 'e', dx: -14, dy: -16 }); g.dot(F, { c: C.or, r: 9 }); g.label(F, r`(0,p)`, { c: C.or, at: 'e', dx: -14 });
    // every point keeps the two distances equal
    g.plot((x) => x * x / 4 / p.p, lerp(p.x, B[0], g.on(1)), lerp(p.x, B[1], g.on(1)), { c: C.wh, w: 5, a: g.on(1) });
    if (g.on(4) > 0.01) for (let i = -4; i <= 4; i++) { const x = i * 0.95, q = [x, x * x / 4 / p.p]; g.seg(F, q, { c: C.or, w: 1.5, a: 0.5 * g.on(4) }); g.seg(q, [x, -p.p], { c: C.te, w: 1.5, a: 0.5 * g.on(4) }); }
    g.seg(P, F, { c: C.or, w: 5 }); g.seg(P, D, { c: C.te, w: 5 }); g.label(mix(P, F, 0.5), 'd_1', { c: C.or, dy: 16, dx: -8 * Math.sign(p.x || 1) }); g.label(mix(P, D, 0.55), 'd_2', { c: C.te, at: p.x >= 0 ? 'w' : 'e', dx: p.x >= 0 ? 10 : -10 }); if (abs(p.x) > 0.4) g.square(D, F[0] < p.x ? [0, -p.p] : [9, -p.p], P, {});
    g.label(P, '(x,y)', { dy: 22 }); g.seg([0, 0], [0, p.p], { c: C.pu, w: 6, a: e }); g.label([0, p.p / 2], 'p', { c: C.pu, dx: p.x >= 0 ? -14 : 14, a: e * (p.p > 0.55 ? 1 : 0) });
    g.handle(P, (x) => { p.x = x; }, { c: C.bl });
  },
  steps: [
    [r`\or{d_1}=\te{d_2}`, r`A parabola is every point that is equally far from one point, the focus, and one line, the directrix. We turn that sentence into an equation.`],
    [r`\or{\sqrt{\bl x^2+(\ye y-\pu p)^2}}=\te{|\ye y+\pu p|}`, r`Distance to the focus uses the distance formula. Distance to the line is vertical, from $y$ to $-p$. A distance is never negative, so we need the absolute value: $|y-(-p)|=|y+p|$.`],
    [r`\bl x^2+(\ye y-\pu p)^2=(\ye y+\pu p)^2`, r`Square both sides, using $|u|^2=u^2$. Both sides are nonnegative, so this step can be reversed and no false solutions appear.`],
    [r`\bl x^2+\ye y^2-2\pu p\ye y+\pu p^2=\ye y^2+2\pu p\ye y+\pu p^2`, r`Expand. $y^2$ and $p^2$ appear on both sides, so they cancel.`],
    [r`\bl x^2=4\pu p\,\ye y`, r`Add $2py$ to both sides. The 4 is two copies of $2p$, one from each square. Every step can be reversed, so every point on this curve satisfies the definition too.`],
  ],
  memory: { made: true, title: 'For Peace, hug the focus', text: r`$4p$: the parabola always opens toward, and hugs, its focus. The squared letter tells you the axis it does not open along: $x^2$ opens up or down, $y^2$ opens sideways. As a slice of a cone, it is the cut exactly as steep as the side.`, scene: cone(1) },
  checks: [() => { const p = R(0.3, 3), x = R(-5, 5), y = x * x / 4 / p; return [hypot(x, y - p), y + p]; }],
};

const ellipse = {
  slug: 'ellipse', name: 'Ellipse',
  tex: r`\frac{x^2}{\bl a^2}+\frac{y^2}{\ye b^2}=1,\qquad\re c^2=\bl a^2-\ye b^2`,
  assume: r`Centered at the origin, foci $(\pm\re c,0)$, $\bl a>\ye b>0$. For a center at $(h,k)$, replace $x$ with $x-h$ and $y$ with $y-k$.`,
  params: { a: [3, 2.2, 3.6, 0.1, 'a', 'bl'], c: [2, 0, 2.1, 0.1, 'c', 're'], t: [1, 0, 6.28, 0.01, r`\text{point}`, 'wh'] },
  live: (p) => { const b = sqrt(p.a ** 2 - p.c ** 2), P = [p.a * cos(p.t), b * sin(p.t)]; return r`d_1+d_2=${f(hypot(P[0] + p.c, P[1]))}+${f(hypot(P[0] - p.c, P[1]))}=${f(2 * p.a)}\qquad b=\sqrt{${f(p.a ** 2)}-${f(p.c ** 2)}}=${f(b)}`; },
  view: [-4.2, 4.2, -3.1, 3.1],
  look: { tri: 7, end: 8, mid: 3 },
  draw(g, p) {
    const L = this.look;
    const b = sqrt(p.a ** 2 - p.c ** 2), t = lerp(p.t, PI / 2, g.during(L.tri, L.tri)), P = [p.a * cos(t), b * sin(t)], F1 = [-p.c, 0], F2 = [p.c, 0], up = P[1] >= 0 ? 1 : -1;
    g.axes({ a: 0.6 }); g.path(range(181, (i) => [p.a * cos(p.t + (TAU * i) / 180), b * sin(p.t + (TAU * i) / 180)]), { c: C.wh, w: 5, d: g.on(1) });
    const k = 1 - 0.8 * g.on(L.end), kl = 1 - g.on(L.tri); g.seg(F1, P, { c: C.or, w: 5, a: k }); g.seg(F2, P, { c: C.te, w: 5, a: k }); g.label(mix(F1, P, 0.5), 'd_1', { c: C.or, dx: -14, dy: 12 * up, a: kl }); g.label(mix(F2, P, 0.5), 'd_2', { c: C.te, dx: 14, dy: 12 * up, a: kl });
    for (const [q, s] of [[F1, '-c'], [F2, 'c']]) { g.dot(q, { c: C.re, r: 9 }); g.label(q, s, { c: C.re, dy: -20 * up }); }
    const e0 = 1 - g.on(L.tri), y = -2.85, d1 = hypot(P[0] - F1[0], P[1]); g.seg([-p.a, y], [-p.a + d1, y], { c: C.or, w: 8, a: e0 }); g.seg([-p.a + d1, y], [p.a, y], { c: C.te, w: 8, a: e0 }); g.label([0, y], r`\text{string}=2a`, { dy: 18, a: e0 * (1 - g.on(L.mid)) });
    const e = g.on(L.tri); g.poly([[0, 0], F2, [0, b]], { c: C.pu, fill: 0.25, w: 0, a: e }); g.seg([0, 0], [0, b], { c: C.ye, w: 6, a: e }); g.label([0, b / 2], 'b', { c: C.ye, dx: -12, a: e }); g.seg([0, 0], F2, { c: C.re, w: 6, a: e * (1 - g.on(L.end)) }); g.seg(F2, [0, b], { c: C.bl, w: 6, a: g.during(L.tri, L.tri) }); g.label([p.c / 2, b / 2], 'a', { c: C.bl, dx: 16, dy: 12, a: g.during(L.tri, L.tri) });
    const z = g.on(L.end); g.arrow([0, 0], [p.a, 0], { c: C.bl, w: 6, a: z }); g.label([p.a, 0], r`a`, { c: C.bl, at: 'w', dx: 12, dy: 14, a: z });
    // the break in the string sits (c/a)x from its middle
    const md = g.on(L.mid) * e0, br = (p.c / p.a) * P[0]; g.seg([0, y - 0.13], [0, y + 0.13], { c: C.wh, w: 3, a: md }); g.seg([0, y], [br, y], { c: C.pu, w: 9, a: md }); g.label([br / 2, y], r`\tfrac{c}{a}x`, { c: C.pu, dy: 22, a: md * (abs(br) > 0.25 ? 1 : 0) });
    g.handle(P, (x, w) => { p.t = (atan2(w / b, x / p.a) + TAU) % TAU; }, { c: C.wh, a: 1 - g.during(L.tri, L.tri) });
  },
  method: 'Conjugate (square once)',
  steps: [
    [r`\or{d_1}+\te{d_2}=2\bl a`, r`Tie a string to two pins and pull it tight with a pencil. The string never changes length, so the two distances always add up to the same number. Call it $2a$.`],
    [r`\or{\sqrt{A}}+\te{\sqrt{B}}=2\bl a\qquad\begin{aligned}A&=(x+\re c)^2+y^2\\B&=(x-\re c)^2+y^2\end{aligned}`, r`Write the distances from $(x,y)$ to the pins at $(\pm c,0)$. This is the two-radical template with $k=2a$, so do not square yet.`],
    [r`A-B=(x+\re c)^2-(x-\re c)^2=4\re cx`, r`Subtract what is under the roots. The $x^2$, $c^2$ and $y^2$ all cancel, and the two middle terms double up.`],
    [r`\or{\sqrt A}-\te{\sqrt B}=\frac{A-B}{\or{\sqrt A}+\te{\sqrt B}}=\frac{4\re cx}{2\bl a}=\frac{2\re c}{\bl a}x`, r`Difference of squares: $A-B$ is the sum of the roots times their difference. We know the sum is $2a$, so divide by it.`],
    [r`\or{\sqrt A}=\bl a+\frac{\re c}{\bl a}x,\qquad\te{\sqrt B}=\bl a-\frac{\re c}{\bl a}x`, r`Add the two equations and halve, then subtract and halve. The distance to a focus is linear in $x$. On the string, the pencil sits $\frac cax$ away from the middle.`],
    [r`(x+\re c)^2+y^2=\bl a^2+2\re cx+\frac{\re c^2}{\bl a^2}x^2`, r`Square the first one. This is the only squaring in the proof. The $2cx$ is on both sides, so it cancels.`],
    [r`\frac{\bl a^2-\re c^2}{\bl a^2}\,x^2+y^2=\bl a^2-\re c^2`, r`Collect the $x^2$ terms and move $c^2$ over. The quantity $a^2-c^2$ shows up twice, so it deserves a name. It is positive because $a>c$.`],
    [r`\ye b^2=\bl a^2-\re c^2\quad\text{so}\quad\frac{x^2}{\bl a^2}+\frac{y^2}{\ye b^2}=1`, r`Divide by $b^2$. At the top of the ellipse both pieces of string are equal, so each is $a$, and the right triangle shows that $b$ is the height there.`],
    [r`|x|\le\bl a\quad\text{so}\quad\or{d_1}+\te{d_2}=\Big|\bl a+\frac{\re c}{\bl a}x\Big|+\Big|\bl a-\frac{\re c}{\bl a}x\Big|=2\bl a`, r`The converse: does every point on this curve fit the definition? Reversing the algebra gives $d_1^2=\left(a+\frac cax\right)^2$, and likewise for $d_2$. Since $|x|\le a$ and $c<a$, both are positive, so the bars drop and the sum is $2a$.`],
  ],
  alt: { slug: 'ellipse-squaring', name: 'Ellipse, by squaring twice', method: 'Isolate (square twice)', assume: r`Centered at the origin, foci $(\pm\re c,0)$, $\bl a>\ye b>0$. This is the usual textbook route. It is longer, but it needs no trick.`, look: { tri: 5, end: 6, mid: 99 },
  steps: [
    [r`\or{d_1}+\te{d_2}=2\bl a`, r`Tie a string to two pins and pull it tight with a pencil. The string never changes length, so the two distances always add up to the same number. Call it $2a$.`],
    [r`\or{\sqrt{(x+\re c)^2+y^2}}=2\bl a-\te{\sqrt{(x-\re c)^2+y^2}}`, r`Write the distances from $(x,y)$ to the pins at $(\pm c,0)$, and put one root on each side so squaring goes well.`],
    [r`(x+\re c)^2+y^2=4\bl a^2-4\bl a\,\te{d_2}+(x-\re c)^2+y^2\quad\text{so}\quad\bl a\,\te{d_2}=\bl a^2-\re cx`, r`Square both sides. Most terms cancel, leaving $4cx=4a^2-4a\,d_2$. Divide by 4 and rearrange.`],
    [r`\bl a^2\big[(x-\re c)^2+y^2\big]=\bl a^4-2\bl a^2\re cx+\re c^2x^2`, r`Square again to remove the last root. The left side is $a^2d_2^2$. The $-2a^2cx$ appears on both sides and cancels.`],
    [r`(\bl a^2-\re c^2)x^2+\bl a^2y^2=\bl a^2(\bl a^2-\re c^2)`, r`Collect the $x^2$ terms. The same quantity $a^2-c^2$ shows up twice, so it deserves a name.`],
    [r`\ye b^2=\bl a^2-\re c^2`, r`At the top of the ellipse both pieces of string are equal, so each is $a$. That right triangle shows $b$ is the height there.`],
    [r`\ye b^2x^2+\bl a^2y^2=\bl a^2\ye b^2\quad\text{so}\quad\frac{x^2}{\bl a^2}+\frac{y^2}{\ye b^2}=1`, r`Divide by $a^2b^2$. Set $y=0$ to get $x=\pm a$, and $x=0$ to get $y=\pm b$: the numbers under $x$ and $y$ are the half-widths.`],
  ],
  },
  memory: { made: true, title: 'Ellipse: add outside, subtract inside', text: r`The equation has a plus, so the focus rule has a minus: $c^2=a^2-b^2$. The foci are inside the ellipse, so $c$ is smaller than $a$. Both conics start from $\sqrt A\pm\sqrt B=k$, so learn the template once. As a slice of a cone, it is the gentle cut that goes all the way across.`, scene: cone(0.5) },
  checks: [() => { const a = R(2, 5), c = R(0, 1.9), t = R(0, 6), x = a * cos(t), y = sqrt(a * a - c * c) * sin(t); return [hypot(x + c, y), a + (c * x) / a]; }, () => { const a = R(2, 5), c = R(0, 1.9), b = sqrt(a * a - c * c), t = R(0, 6), P = [a * cos(t), b * sin(t)]; return [hypot(P[0] + c, P[1]) + hypot(P[0] - c, P[1]), 2 * a]; }, () => { const a = R(2, 5), c = R(0, 1.9), b = sqrt(a * a - c * c), t = R(0, 6), P = [a * cos(t), b * sin(t)]; return [a * hypot(P[0] - c, P[1]), a * a - c * P[0]]; }],
};

const hyperbola = {
  slug: 'hyperbola', name: 'Hyperbola',
  tex: r`\frac{x^2}{\bl a^2}-\frac{y^2}{\ye b^2}=1,\qquad\re c^2=\bl a^2+\ye b^2`,
  assume: r`Centered at the origin, foci $(\pm\re c,0)$, with $\re c>\bl a>0$. Its asymptotes are $y=\pm\frac{\ye b}{\bl a}x$.`,
  params: { a: [1.3, 0.6, 2, 0.1, 'a', 'bl'], b: [1.2, 0.6, 2, 0.1, 'b', 'ye'], t: [1.6, -2.6, 2.6, 0.05, 'y', 'wh'] },
  live: (p) => { const c = hypot(p.a, p.b), x = p.a * sqrt(1 + (p.t / p.b) ** 2); return r`d_1-d_2=${f(hypot(x + c, p.t))}-${f(hypot(x - c, p.t))}=${f(2 * p.a)}\qquad c=\sqrt{${f(p.a ** 2)}+${f(p.b ** 2)}}=${f(c)}`; },
  view: [-4.6, 4.6, -3.2, 3.2],
  look: { box: 7, asy: 9, mid: 4 },
  draw(g, p) {
    const S = this.look;
    const c = hypot(p.a, p.b), X = (y) => p.a * sqrt(1 + (y / p.b) ** 2), P = [X(p.t), p.t], F1 = [-c, 0], F2 = [c, 0], up = P[1] >= 0 ? 1 : -1, ys = range(121, (i) => -3.8 + (7.6 * i) / 120), asy = g.on(S.asy), box = g.on(S.box);
    g.axes({ a: 0.6 });
    if (asy > 0.01) for (const s of [1, -1]) g.seg([-6, (-6 * s * p.b) / p.a], [6, (6 * s * p.b) / p.a], { c: C.pu, w: 3, dash: 10, a: asy }); const ax = Math.min(3.5, (2.75 * p.a) / p.b), ay = (ax * p.b) / p.a; for (const s of [1, -1]) g.label([ax, s * ay], s > 0 ? r`y=\tfrac{b}{a}x` : r`y=-\tfrac{b}{a}x`, { c: C.pu, at: 'e', dx: -16, dy: 6 * s, a: asy });
    g.path(ys.map((y) => [X(y), y]), { c: C.wh, w: 5, d: g.on(1) }); g.path(ys.map((y) => [-X(y), y]), { c: C.wh, w: 5, d: g.on(1), a: 0.7 });
    if (box > 0.01) { g.path([[-p.a, -p.b], [p.a, -p.b], [p.a, p.b], [-p.a, p.b]], { c: C.gy, w: 2.5, closed: true, a: box }); g.seg([0, 0], [p.a, 0], { c: C.bl, w: 6, a: box }); g.seg([p.a, 0], [p.a, p.b], { c: C.ye, w: 6, a: box }); g.seg([0, 0], [p.a, p.b], { c: C.re, w: 5, a: box }); g.label([p.a / 2, 0], 'a', { c: C.bl, dy: -16, a: box }); g.label([p.a, p.b / 2], 'b', { c: C.ye, at: 'w', dx: 8, a: box }); g.label([p.a / 2, p.b / 2], 'c', { c: C.re, dx: -10, dy: 12, a: box }); g.arc([0, 0], c, 0, atan2(p.b, p.a), { c: C.re, w: 2, dash: 6, a: box }); }
    const k = 1 - 0.75 * box; g.seg(F1, P, { c: C.or, w: 5, a: k }); g.seg(F2, P, { c: C.te, w: 5, a: k }); g.label(mix(F1, P, 0.4), g.on(S.mid) > 0.5 ? r`a+\tfrac{c}{a}x` : 'd_1', { c: C.or, dy: 32 * up, dx: -10, a: S.mid < 99 && box > 0.5 ? 0 : k }); g.label(mix(F2, P, 0.5), 'd_2', { c: C.te, at: 'w', dx: 14, a: k * (1 - box) });
    for (const [q, s] of [[F1, '-c'], [F2, 'c']]) { g.dot(q, { c: C.re, r: 9 }); g.label(q, s, { c: C.re, dy: -22 * up, dx: 6 }); }
    const d2 = hypot(P[0] - c, P[1]), d1 = hypot(P[0] + c, P[1]), e0 = 1 - g.on(S.box), y = -2.95, L = -min(d1) / 2; g.seg([L, y], [L + d2, y], { c: C.te, w: 8, a: e0 }); g.seg([L, y + 0.22], [L + d1, y + 0.22], { c: C.or, w: 8, a: e0 }); g.seg([L + d2, y], [L + d1, y], { c: C.bl, w: 8, a: e0 }); g.label([L + (d1 + d2) / 2, y], '2a', { c: C.bl, dy: -14, a: e0 });
    g.handle(P, (x, w) => { p.t = w; }, { c: C.wh });
  },
  method: 'Conjugate (square once)',
  steps: [
    [r`|\or{d_1}-\te{d_2}|=2\bl a`, r`Same two pins as an ellipse, but now the difference of the distances stays constant.`],
    [r`\or{\sqrt{A}}-\te{\sqrt{B}}=\pm2\bl a\qquad\begin{aligned}A&=(x+\re c)^2+y^2\\B&=(x-\re c)^2+y^2\end{aligned}`, r`The two-radical template again, now with a minus and $k=\pm2a$. The plus sign is the right branch, the minus sign is the left branch. We carry both.`],
    [r`A-B=(x+\re c)^2-(x-\re c)^2=4\re cx`, r`The same subtraction as for the ellipse, with the same result.`],
    [r`\or{\sqrt A}+\te{\sqrt B}=\frac{A-B}{\or{\sqrt A}-\te{\sqrt B}}=\frac{4\re cx}{\pm2\bl a}=\pm\frac{2\re c}{\bl a}x`, r`Difference of squares: divide by the factor we know to get the other one. It is not 0, because $a>0$.`],
    [r`\or{\sqrt A}=\pm\left(\bl a+\frac{\re c}{\bl a}x\right)`, r`Add the two equations and halve. This is the same expression as for the ellipse. Only the $\pm$ is new.`],
    [r`(x+\re c)^2+y^2=\bl a^2+2\re cx+\frac{\re c^2}{\bl a^2}x^2`, r`Square once. The $\pm$ disappears, so both branches satisfy one equation. It is word for word the ellipse's equation. The curves differ only in whether $c<a$ or $c>a$.`],
    [r`\frac{\re c^2-\bl a^2}{\bl a^2}\,x^2-y^2=\re c^2-\bl a^2`, r`Collect terms. This time $c>a$, so we write $c^2-a^2$, which is positive. That is where the minus sign in front of $y^2$ comes from.`],
    [r`\ye b^2=\re c^2-\bl a^2\quad\text{so}\quad\frac{x^2}{\bl a^2}-\frac{y^2}{\ye b^2}=1`, r`Divide by $b^2$. So $c$ is the diagonal of the $a$ by $b$ box: swing it down and it lands on the focus.`],
    [r`|x|\ge\bl a\quad\text{so}\quad\Big|\,\Big|\bl a+\frac{\re c}{\bl a}x\Big|-\Big|\bl a-\frac{\re c}{\bl a}x\Big|\,\Big|=2\bl a`, r`The converse. Reversing the algebra gives $d_1=\left|a+\frac cax\right|$ and $d_2=\left|a-\frac cax\right|$. On the curve $|x|\ge a$ and $c>a$, so $\left|\frac cax\right|>a$, the two insides have opposite signs, and the distances differ by exactly $2a$.`],
    [r`\frac{\ye b}{\bl a}\Big(x-\sqrt{x^2-\bl a^2}\Big)=\frac{\ye b}{\bl a}\cdot\frac{\bl a^2}{x+\sqrt{x^2-\bl a^2}},\qquad\lim_{x\to\infty}\frac{\bl a\ye b}{x+\sqrt{x^2-\bl a^2}}=0`, r`Why $y=\pm\frac bax$ are asymptotes: solving for $y$ gives $y=\pm\frac ba\sqrt{x^2-a^2}$. Subtract the curve from the line and use the conjugate once more. The gap shrinks to 0, and by symmetry this holds in all four directions.`],
  ],
  alt: { slug: 'hyperbola-squaring', name: 'Hyperbola, by squaring twice', method: 'Isolate (square twice)', assume: r`Centered at the origin, foci $(\pm\re c,0)$, with $\re c>\bl a>0$. This is the usual textbook route. It is longer, but it needs no trick.`, look: { box: 5, asy: 6, mid: 99 },
  steps: [
    [r`|\or{d_1}-\te{d_2}|=2\bl a`, r`Same two pins as an ellipse, but now the difference of the distances stays constant.`],
    [r`\or{\sqrt{(x+\re c)^2+y^2}}=2\bl a+\te{\sqrt{(x-\re c)^2+y^2}}`, r`Work with the right branch, where $d_1$ is longer. The left branch gives the same final equation by symmetry.`],
    [r`4\re cx=4\bl a^2+4\bl a\,\te{d_2}\quad\text{so}\quad\bl a\,\te{d_2}=\re cx-\bl a^2`, r`Square both sides and cancel, just as for the ellipse. Only the signs are different.`],
    [r`\bl a^2\big[(x-\re c)^2+y^2\big]=\re c^2x^2-2\bl a^2\re cx+\bl a^4`, r`Square again. The middle terms cancel.`],
    [r`(\re c^2-\bl a^2)x^2-\bl a^2y^2=\bl a^2(\re c^2-\bl a^2)`, r`Collect terms. This time $c>a$, so the repeated quantity is $c^2-a^2$, which is positive.`],
    [r`\ye b^2=\re c^2-\bl a^2\quad\text{so}\quad\frac{x^2}{\bl a^2}-\frac{y^2}{\ye b^2}=1`, r`Name it $b^2$ and divide by $a^2b^2$. So $c$ is the diagonal of the $a$ by $b$ box: swing it down and it lands on the focus.`],
    [r`\frac{\ye b}{\bl a}\Big(x-\sqrt{x^2-\bl a^2}\Big)=\frac{\ye b}{\bl a}\cdot\frac{\bl a^2}{x+\sqrt{x^2-\bl a^2}},\qquad\lim_{x\to\infty}\frac{\bl a\ye b}{x+\sqrt{x^2-\bl a^2}}=0`, r`Why $y=\pm\frac bax$ are asymptotes: solving for $y$ gives $y=\pm\frac ba\sqrt{x^2-a^2}$. Subtract the curve from the line and use the conjugate once more. The gap shrinks to 0, and by symmetry this holds in all four directions.`],
  ],
  },
  memory: { made: true, title: 'Hyperbola: subtract outside, add inside', text: r`Opposite of the ellipse. The equation has a minus, so the focus rule has a plus: $c^2=a^2+b^2$, just like Pythagoras. The foci are beyond the vertices, so $c$ is the biggest. It is the same template as the ellipse, with a minus. As a slice, it is the steep cut that hits both halves of the cone.`, scene: cone(1.6) },
  checks: [() => { const a = R(0.6, 2), b = R(0.6, 2), c = hypot(a, b), y = R(-4, 4), s = Math.random() < 0.5 ? 1 : -1, x = s * a * sqrt(1 + (y / b) ** 2); return [hypot(x + c, y), s * (a + (c * x) / a)]; }, () => { const a = R(0.6, 2), b = R(0.6, 2), c = hypot(a, b), y = R(-4, 4), x = a * sqrt(1 + (y / b) ** 2); return [hypot(x + c, y) - hypot(x - c, y), 2 * a]; }, () => { const a = R(0.6, 2), b = R(0.6, 2), c = hypot(a, b), y = R(-4, 4), x = a * sqrt(1 + (y / b) ** 2); return [a * hypot(x - c, y), c * x - a * a]; }],
};
function min(d) { return Math.min(d, 8); }

const eccentricity = {
  slug: 'eccentricity', name: 'Eccentricity and the polar form of conics',
  tex: r`\pu r=\frac{\or ed}{1+\or e\cos\te\theta}\qquad\begin{cases}\or e<1&\text{ellipse}\\\or e=1&\text{parabola}\\\or e>1&\text{hyperbola}\end{cases}`,
  assume: r`Focus at the origin, directrix $x=d$ with $d>0$, and $\or e>0$.`,
  params: { e: [0.6, 0.2, 1.8, 0.05, 'e', 'or'], q: [2.1, -3.1, 3.1, 0.01, r`\theta`, 'te'] },
  live: (p) => { const c = 1 + p.e * cos(p.q); if (abs(c) < 0.02) return r`1+e\cos\theta=0\text{: the curve goes off to infinity in this direction}`; const l = (2 * p.e) / c; return r`r=\frac{${f(p.e)}\cdot2}{1+${f(p.e)}\cos ${f(deg(p.q), 0)}^\circ}=${f(l)}\qquad\frac{PF}{PD}=\frac{${f(abs(l))}}{${f(abs(2 - l * cos(p.q)))}}=${f(p.e)}`; },
  view: [-5, 4.4, -3.4, 3.4],
  draw(g, p) {
    const d = 2, e = p.e, Rr = (t) => (e * d) / (1 + e * cos(t)), l = clamp(Rr(p.q), -30, 30), P = polar(l, p.q), D = [d, P[1]], sh = g.on(4);
    g.axes({ a: 0.5 }); g.seg([d, -9], [d, 9], { c: C.te, w: 4, dash: 12 }); g.label([d, -3], 'x=d', { c: C.te, at: 'w', dx: 10 });
    let run = []; const flush = () => { if (run.length > 1) g.path(run, { c: C.wh, w: 5, a: g.on(1) }); run = []; };
    if (g.on(5) > 0.01) for (const [k, c] of [[0.6, C.bl], [1, C.te], [1.5, C.re]]) { let rn = []; const fl = () => { if (rn.length > 1) g.path(rn, { c, w: 2.5, a: 0.8 * g.on(5) }); rn = []; }; for (let i = 0; i <= 360; i++) { const t = -PI + (TAU * i) / 360, q = (k * d) / (1 + k * cos(t)); if (!(abs(q) < 14)) { fl(); continue; } rn.push(polar(q, t)); } fl(); }
    for (let i = 0; i <= 720; i++) { const t = -PI + (TAU * i) / 720, q = Rr(t); if (!(abs(q) < 14)) { flush(); continue; } run.push(polar(q, t)); } flush(); void sh;
    g.seg([0, 0], P, { c: C.pu, w: 5 }); g.seg(P, D, { c: C.te, w: 5 }); if (abs(P[0] - d) > 0.4) g.square(D, P, [d, P[1] - 5], {}); g.dot([0, 0], { c: C.re, r: 9 }); g.label([0, 0], 'F', { c: C.re, dx: -14, dy: -14 });
    g.label(mix([0, 0], P, 0.5), g.on(1) > 0.5 ? 'r' : 'PF', { c: C.pu, dx: -12, dy: 12 }); g.label(mix(P, D, 0.5), g.on(1) > 0.5 ? r`d-r\cos\theta` : 'PD', { c: C.te, dy: P[1] >= 0 ? 18 : -18 }); const a1 = g.on(1); if (abs(p.q) > 0.05) g.angle([0, 0], 0, p.q, { c: C.te, label: r`\theta`, a: a1 }); g.label(P, 'P', { dy: P[1] >= 0 ? 22 : -22, dx: -10 });
    g.seg([0, 0], [P[0], 0], { c: C.bl, w: 5, a: g.during(1, 2) }); g.label([P[0] / 2, 0], r`r\cos\theta`, { c: C.bl, dy: P[1] >= 0 ? -18 : 18, a: g.during(1, 2) * (abs(P[0]) > 0.5 ? 1 : 0) }); g.seg([P[0], 0], P, { c: C.gy, w: 2, dash: 6, a: g.during(1, 2) });
    g.handle(P, (x, y) => { p.q = atan2(y, x); }, { c: C.wh });
  },
  steps: [
    [r`\frac{\pu{PF}}{\te{PD}}=\or e`, r`One rule makes three curves: the distance to a point, divided by the distance to a line, stays constant. That constant is the eccentricity.`],
    [r`\pu{PF}=r,\qquad\te{PD}=d-r\cos\te\theta`, r`Put the focus at the origin so that the distance to it is simply $r$. The point is at $x=r\cos\theta$ and the line is at $x=d$. Subtract. This is for points on the same side of the directrix as the focus. When $e>1$, the other branch comes from negative values of $r$.`],
    [r`\pu r=\or e\,(d-\pu r\cos\te\theta)`, r`Substitute into the rule and multiply.`],
    [r`\pu r+\or e\pu r\cos\te\theta=\or ed\quad\text{so}\quad\pu r(1+\or e\cos\te\theta)=\or ed`, r`Bring the $r$ terms together and factor out $r$.`],
    [r`\pu r=\frac{\or ed}{1+\or e\cos\te\theta}`, r`Divide. Swap cosine for sine if the directrix is horizontal, and change the plus to a minus if the directrix is on the other side.`],
    [r`1+\or e\cos\te\theta=0\quad\text{when}\quad\cos\te\theta=-\frac1{\or e}`, r`Can the denominator be 0? If $e<1$, never, so the curve closes: ellipse. If $e=1$, only straight back at $180^\circ$: parabola. If $e>1$, in two directions, which are the asymptote directions: hyperbola.`],
  ],
  memory: { title: 'The Greek names say it', text: r`Ellipse is from “falling short”: $e$ is less than 1. Parabola is from “placing beside”: $e$ equals 1. Hyperbola is from “throwing beyond”: $e$ is more than 1. Compare an ellipsis, which leaves words out, with hyperbole, which goes too far. In the cone, $e$ is how steep the knife is compared to the side.`, scene: cone(0.8) },
  checks: [() => { const e = R(0.2, 0.95), d = R(1, 3), t = R(-3, 3), q = (e * d) / (1 + e * cos(t)); return [q / (d - q * cos(t)), e]; }],
};

const parametric = {
  slug: 'parametric-ellipse', name: 'Parametric circle and ellipse',
  tex: r`x=\bl a\cos\te t,\quad y=\ye b\sin\te t\quad\text{is}\quad\frac{x^2}{\bl a^2}+\frac{y^2}{\ye b^2}=1`,
  assume: r`$0\le\te t<2\pi$, with $\bl a,\ye b>0$. If $a=b$ it is a circle. In the picture, height is time. Drag to turn it.`,
  params: { a: [2.6, 1, 3, 0.1, 'a', 'bl'], b: [1.6, 1, 3, 0.1, 'b', 'ye'], t: [4.2, 0, 6.28, 0.01, 't', 'te'] },
  live: (p) => r`t=${f(p.t)}:\quad(${f(p.a * cos(p.t))},\ ${f(p.b * sin(p.t))})\qquad(${f(cos(p.t))})^2+(${f(sin(p.t))})^2=1`,
  three: (p, on) => { const e = on(2) * (1 - on(5)); return { theta: lerp(-0.85, -PI / 2, e), phi: lerp(0.42, 1.54, e), dist: 13.5, at: [0, 0, lerp(1.4, 0, e)] }; },
  draw(g, p) {
    const s = g.on(1), a = lerp(1, p.a, s), b = lerp(1, p.b, s), h = 0.5, Q = (t, z = h * t) => [a * cos(t), b * sin(t), z], top = 1 - g.on(2) * (1 - g.on(5));
    for (let i = -3; i <= 3; i++) { g.seg([i, -3, 0], [i, 3, 0], { c: C.dk, w: 1 }); g.seg([-3, i, 0], [3, i, 0], { c: C.dk, w: 1 }); } g.arrow([-3.4, 0, 0], [3.4, 0, 0], { c: C.gy, w: 2, head: 9 }); g.arrow([0, -3.2, 0], [0, 3.2, 0], { c: C.gy, w: 2, head: 9 }); g.label([3.6, 0, 0], 'x', { c: C.gy }); g.label([0, 3.4, 0], 'y', { c: C.gy });
    g.arrow([0, 0, 0], [0, 0, 3.7], { c: C.te, w: 2, head: 9, a: top }); g.label([0, 0, 3.9], 't', { c: C.te, a: top });
    g.path(range(121, (i) => Q((TAU * i) / 120, 0)), { c: C.wh, w: 4, a: Math.max(0.35, g.on(2)) }); g.path(range(61, (i) => [cos((TAU * i) / 60), sin((TAU * i) / 60), 0]), { c: C.gy, w: 2, dash: 7, a: s });
    g.path(range(161, (i) => Q((TAU * i) / 160)), { c: C.or, w: 5, a: 0.12 + 0.88 * top, d: g.on(0) });
    const P = Q(p.t), F = Q(p.t, 0); g.seg(P, F, { c: C.te, w: 2, dash: 6, a: top }); g.dot(P, { c: C.te, r: 9, a: top }); g.dot(F, { c: C.wh, r: 7 }); g.label(F, '(x,y)', { dy: -20 });
    g.seg([0, 0, 0], [F[0], 0, 0], { c: C.bl, w: 6 }); g.seg([F[0], 0, 0], F, { c: C.ye, w: 6 }); g.label([F[0] / 2, 0, 0], s > 0.5 ? r`a\cos t` : r`\cos t`, { c: C.bl, dy: F[1] > 0 ? -18 : 18, a: abs(F[0]) > 0.4 ? 1 : 0 }); g.label([F[0], F[1] / 2, 0], s > 0.5 ? r`b\sin t` : r`\sin t`, { c: C.ye, at: F[0] > 0 ? 'w' : 'e', dx: F[0] > 0 ? 10 : -10, a: abs(F[1]) > 0.4 ? 1 : 0 });
  },
  steps: [
    [r`x=\cos\te t,\quad y=\sin\te t`, r`Parametric means that position depends on time. A point on the unit circle at time $t$ traces a spring if we use height to show the time.`],
    [r`x=\bl a\cos\te t,\quad y=\ye b\sin\te t`, r`Stretch the picture by $a$ sideways and by $b$ the other way. The circle on the floor becomes wider or taller.`],
    [r`\frac{x}{\bl a}=\cos\te t,\qquad\frac{y}{\ye b}=\sin\te t`, r`Look straight down and time disappears. Algebra does the same: to eliminate $t$, first isolate the cosine and sine.`],
    [r`\left(\frac{x}{\bl a}\right)^2+\left(\frac{y}{\ye b}\right)^2=\cos^2\te t+\sin^2\te t`, r`Square and add, because we know a rule about that sum.`],
    [r`\frac{x^2}{\bl a^2}+\frac{y^2}{\ye b^2}=1`, r`The Pythagorean identity removes $t$. Conversely, if this equation holds then $\left(\frac xa,\frac yb\right)$ is on the unit circle, so some $t$ produces it. The two descriptions give exactly the same curve.`],
    [r`x=h+\bl a\cos\te t,\quad y=k+\ye b\sin\te t`, r`The parametric form knows more: where the point starts, how fast it moves and which direction it goes. For a center at $(h,k)$, add $h$ to $x$ and $k$ to $y$.`],
  ],
  memory: { made: true, title: 'Square and add to make t vanish', text: r`Isolate the cosine, isolate the sine, square and add: the parameter is gone. $a$ travels with $x$ and cosine, $b$ travels with $y$ and sine, in alphabetical order.` },
  checks: [() => { const a = R(1, 4), b = R(1, 4), t = R(0, 6); return [(a * cos(t)) ** 2 / a / a + (b * sin(t)) ** 2 / b / b, 1]; }],
};

const G0 = 9.8;
const projectile = {
  slug: 'projectile-motion', name: 'Projectile motion',
  tex: r`x=(\bl{v_0}\cos\te\theta)\,t,\qquad y=\ye h+(\bl{v_0}\sin\te\theta)\,t-\tfrac12\re gt^2`,
  assume: r`No air resistance, level ground, and constant gravity $\re g=9.8\ \text{m/s}^2$.`,
  params: { v: [15, 8, 18, 0.5, 'v_0', 'bl'], q: [50, 15, 80, 1, r`\theta^\circ`, 'te'], h: [2, 0, 6, 0.5, 'h', 'ye'], t: [0.6, 0, 2.6, 0.02, 't', 'wh'] },
  live: (p) => { const c = p.v * cos(rad(p.q)), s = p.v * sin(rad(p.q)), T = (s + sqrt(s * s + 2 * G0 * p.h)) / G0, t = Math.min(p.t, T); return r`x=${f(c * t)}\text{ m},\quad y=${f(p.h + s * t - 4.9 * t * t)}\text{ m}\qquad\text{lands at }t=${f(T)}\text{ s},\ x=${f(c * T)}\text{ m}`; },
  view(p) { const c = p.v * cos(rad(p.q)), s = p.v * sin(rad(p.q)), T = (s + sqrt(s * s + 2 * G0 * p.h)) / G0; return [-3, Math.max(10, c * T) + 1.5, -1.6, Math.max(p.h + (s * s) / 2 / G0 + 2.5, p.h + s * Math.min(p.t, T) * 0.75 + 1)]; },
  draw(g, p) {
    const c = p.v * cos(rad(p.q)), s = p.v * sin(rad(p.q)), T = (s + sqrt(s * s + 2 * G0 * p.h)) / G0, t = Math.min(p.t, T), Y = (q) => p.h + s * q - 4.9 * q * q, O = [0, p.h], P = [c * t, Y(t)], S = [c * t, p.h + s * t], k = 0.32, V = [k * c, p.h + k * s];
    g.seg([-9, 0], [99, 0], { c: C.gy, w: 3 }); g.rect(-1.2, 0, 1.2, p.h, { c: C.ye, fill: 0.2, w: 2 }); g.label([-1.2, p.h / 2], 'h', { c: C.ye, at: 'e', dx: -8, a: p.h > 0.8 ? 1 : 0 });
    const e4 = g.on(4), e2 = g.on(2), e5 = g.on(5);
    g.path(range(121, (i) => [c * T * i / 120, Y((T * i) / 120)]), { c: C.wh, w: 4, a: Math.max(0.25, e4), dash: e4 < 0.5 ? 6 : 0 });
    g.seg(O, [c * T * 1.2, p.h + s * T * 1.2], { c: C.bl, w: 2, dash: 9, a: Math.max(g.on(3), e5) * 0.7 });
    const a0 = 1 - g.on(3); g.arrow(O, V, { c: C.bl, w: 6, a: a0 }); g.label(V, 'v_0', { c: C.bl, dy: 16, a: a0 }); g.angle(O, 0, rad(p.q), { c: C.te, label: r`\theta`, a: a0, r: g.u(40), gap: 14 });
    const a1 = g.on(1) * a0; g.arrow(O, [V[0], p.h], { c: C.pu, w: 5, a: a1 }); g.arrow([V[0], p.h], V, { c: C.or, w: 5, a: a1 }); g.label([V[0], p.h], r`v_0\cos\theta`, { c: C.pu, at: 'w', dx: 6, dy: -16, a: a1 }); g.label([V[0], (p.h + V[1]) / 2], r`v_0\sin\theta`, { c: C.or, at: 'w', dx: 10, a: a1 });
    // moving shadow and velocity
    g.seg([0, 0], [P[0], 0], { c: C.pu, w: 7, a: e2 }); g.label([P[0] / 2, 0], r`x`, { c: C.pu, dy: -18, a: e2 });
    const a3 = g.during(3, 4); const vy = s - G0 * t; g.arrow(P, [P[0] + k * c * 0.7, P[1]], { c: C.pu, w: 4, a: a3 }); if (abs(vy) > 0.6) g.arrow(P, [P[0], P[1] + k * vy * 0.7], { c: C.or, w: 4, a: a3 }); g.label([P[0], P[1] + k * vy * 0.7], r`v_y`, { c: C.or, dy: vy > 0 ? 14 : -14, a: a3 });
    g.seg(S, P, { c: C.re, w: 5, a: e5 }); g.label(mix(S, P, 0.5), r`\tfrac12gt^2`, { c: C.re, at: 'w', dx: 10, a: e5 * (S[1] - P[1] > 0.8 ? 1 : 0) }); g.dot(S, { c: C.bl, r: 6, a: e5 });
    g.seg([P[0], 0], P, { c: C.gy, w: 1.5, dash: 6 }); g.dot(P, { c: C.wh, r: 10 });
  },
  steps: [
    [r`\text{launch: speed }\bl{v_0},\ \text{angle }\te\theta,\ \text{height }\ye h`, r`Gravity pulls only downward. So the sideways motion and the up-and-down motion can be studied separately.`],
    [r`\pu{v_x}=\bl{v_0}\cos\te\theta,\qquad\or{v_y}=\bl{v_0}\sin\te\theta`, r`Split the launch velocity into its horizontal and vertical parts, a right triangle again.`],
    [r`\pu x=(\bl{v_0}\cos\te\theta)\,t`, r`Nothing pushes sideways, so that speed never changes. Distance is speed times time.`],
    [r`\or{v_y}(t)=\bl{v_0}\sin\te\theta-\re gt`, r`Gravity takes away $g$ meters per second of upward speed every second. Move the time slider and watch the orange arrow shrink, vanish at the top, and turn over.`],
    [r`y-\ye h=\underbrace{\frac{\bl{v_0}\sin\te\theta+(\bl{v_0}\sin\te\theta-\re gt)}{2}}_{\text{average velocity}}\cdot t`, r`The vertical velocity changes at a steady rate, so its average is halfway between the first and last values. Height gained is average velocity times time.`],
    [r`y=\ye h+(\bl{v_0}\sin\te\theta)\,t-\tfrac12\re gt^2`, r`Simplify. The blue line is where the ball would be without gravity. It is always exactly $\frac12gt^2$ below that line.`],
  ],
  memory: { made: true, title: 'Start, shoot, sink', text: r`Read the height equation left to right. Start: $h$. Shoot: $v_0\sin\theta$ times $t$. Sink: $\frac12gt^2$. Sideways there is only “shoot”. Cosine goes across, sine goes up to the sky.` },
  checks: [() => { const v = R(5, 20), q = R(0.2, 1.4), h = R(0, 5), t = R(0, 2), n = 20000; let y = h, w = v * sin(q); const dt = t / n; for (let i = 0; i < n; i++) { y += (w - G0 * dt * 0.5) * dt; w -= G0 * dt; } return [y, h + v * sin(q) * t - 0.5 * G0 * t * t]; }],
};

export default { n: 9, name: 'Conics and parametric equations', short: 'Conics', blurb: 'Slices of a cone, rules about distance, and curves that know the time.', formulas: [twoRadicals, parabola, ellipse, hyperbola, eccentricity, parametric, projectile] };
