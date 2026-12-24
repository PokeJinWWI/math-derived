import { r, C, f, fp, fs, lerp, clamp, smooth, mix, range, R, RI } from '../kit.js';

const quadratic = {
  slug: 'quadratic-formula',
  name: 'The quadratic formula',
  tex: r`x=\frac{-\ye{b}\pm\sqrt{\ye{b}^2-4\bl{a}\re{c}}}{2\bl{a}}`,
  assume: r`$\bl{a}\neq 0$. The area picture uses $b>0$ and $c<0$ so every length is positive. The algebra works for every $b$ and $c$.`,
  params: { a: [1, 1, 3, 0.5, 'a', 'bl'], b: [2, 1, 8, 0.5, 'b', 'ye'], c: [-15, -24, -2, 1, 'c', 're'] },
  live: (p) => { const D = p.b * p.b - 4 * p.a * p.c, s = Math.sqrt(D); return r`x=\frac{-${fp(p.b)}\pm\sqrt{${f(D)}}}{${f(2 * p.a)}}\approx ${f((-p.b + s) / 2 / p.a)}\ \text{or}\ ${f((-p.b - s) / 2 / p.a)}`; },
  view(p, on) {
    const B = p.b / p.a, D = Math.sqrt(p.b ** 2 - 4 * p.a * p.c) / 2 / p.a, x = -B / 2 + D, S = x + B;
    const graph = [-B / 2 - D * 1.7, -B / 2 + D * 1.7, -1.35, 0.8].map((v, i) => (i > 1 ? v * D * 1.25 : v));
    const sq = [-S * 0.28, S * 1.12, -S * 0.2, S * 1.05];
    return mix(graph, sq, on(1) * (1 - on(7)));
  },
  draw(g, p) {
    const B = p.b / p.a, cc = p.c / p.a, D = Math.sqrt(p.b ** 2 - 4 * p.a * p.c) / 2 / p.a, x = -B / 2 + D, h = B / 2;
    const area = g.during(1, 6), graph = 1 - g.on(1) + g.on(7);
    // the parabola: before we know the roots, and after
    if (graph > 0.01) {
      const k = 1.25 / D, F = (t) => k * (t * t + B * t + cc);
      g.axes({ a: graph, step: 1, mulY: p.a / k });
      g.plot(F, -B / 2 - D * 2, -B / 2 + D * 2, { c: C.wh, w: 5, a: graph, d: g.on(7) > 0 ? 1 : g.on(0) });
      const e = g.on(7);
      g.label([-B / 2 - D * 1.35, F(-B / 2 - D * 1.35)], r`y=ax^2+bx+c`, { c: C.wh, a: graph, at: 'w', dx: 18 });
      for (const s of [-1, 1]) { const q = [-B / 2 + s * D, 0]; g.dot(q, { c: C.te, r: 8, a: graph * g.on(0) }); g.label(q, e > 0.5 ? r`${f(q[0])}` : '?', { c: C.te, dy: 22, dx: s * 20, a: graph }); }
      g.seg([-h, F(-h)], [-h, D * 0.5], { c: C.ye, w: 2.5, dash: 8, a: e });
      g.label([-h, D * 0.5], r`-\tfrac{b}{2a}`, { c: C.ye, dy: 24, a: e });
      const z = g.on(8);
      for (const s of [-1, 1]) { g.arrow([-h, D * 0.25], [-h + s * D, D * 0.25], { c: C.te, d: z, a: z }); g.label([-h + (s * D) / 2, D * 0.25], r`${s < 0 ? '-' : '+'}\tfrac{\sqrt{b^2-4ac}}{2a}`, { c: C.te, dy: 24, a: z, size: 0.85 }); }
    }
    if (area < 0.01) return;
    // x² plus a b/a-wide strip, split in half, second half swung underneath to make an L
    const split = g.on(3), move = g.on(3), fill = g.on(4), one = g.on(5);
    g.as('x2', () => g.rect(0, h, x, x, { c: C.bl, a: area }));
    g.label([x / 2, h + x / 2], 'x^2', { c: C.bl, a: area * (1 - one), size: 1.3 });
    g.as('strip', () => g.rect(x, h, h, x, { c: C.ye, a: area }));
    // the travelling half: a rigid move from the right side to the bottom
    const from = [x + h * 1.5, h + x / 2], to = [x / 2, h / 2], ctr = [lerp(from[0], to[0], move) + Math.sin(Math.PI * move) * h * 0.4, lerp(from[1], to[1], move) - Math.sin(Math.PI * move) * h * 0.4];
    const th = (-Math.PI / 2) * move, co = Math.cos(th), si = Math.sin(th);
    g.as('strip,half', () => g.poly([[-h / 2, -x / 2], [h / 2, -x / 2], [h / 2, x / 2], [-h / 2, x / 2]].map(([u, v]) => [ctr[0] + u * co - v * si, ctr[1] + u * si + v * co]), { c: C.ye, a: area }));
    g.label([x + h, h + x / 2], r`\tfrac{b}{a}\,x`, { c: C.ye, a: area * (1 - split), size: 1.2 });
    g.label([x + h / 2, h + x / 2], r`\tfrac{b}{2a}x`, { c: C.ye, a: area * split * (1 - one) });
    g.label(to, r`\tfrac{b}{2a}x`, { c: C.ye, a: area * split * (1 - one) });
    // side lengths
    g.label([x / 2, h + x], 'x', { c: C.bl, dy: 18, a: area });
    g.label([0, h + x / 2], 'x', { c: C.bl, dx: -16, a: area });
    g.label([x + h, h + x], r`\tfrac{b}{a}`, { c: C.ye, dy: 22, a: area * (1 - split) });
    g.label([x + h / 2, h + x], r`\tfrac{b}{2a}`, { c: C.ye, dy: 24, a: area * split });
    g.label([0, h / 2], r`\tfrac{b}{2a}`, { c: C.ye, dx: -22, a: area * split });
    // missing corner
    const need = split * (1 - fill);
    g.as('corner', () => g.path([[x, 0], [x + h, 0], [x + h, h], [x, h]], { c: C.te, w: 2.5, dash: 7, a: area * need, closed: true }));
    g.label([x + h / 2, h / 2], '?', { c: C.te, a: area * need, size: 1.3 });
    const k = lerp(1.7, 1, fill);
    g.as('corner', () => g.rect(x + h / 2 - (h * k) / 2, h / 2 - (h * k) / 2, h * k, h * k, { c: C.te, fill: 0.4, a: area * fill }));
    g.label([x + h / 2, h / 2], r`\left(\tfrac{b}{2a}\right)^2`, { c: C.te, a: area * fill * (1 - one), size: 0.9 });
    // one big square
    g.rect(0, 0, x + h, x + h, { c: C.wh, fill: 0.08, w: 5, a: area * one });
    g.label([(x + h) / 2, (x + h) / 2], r`\left(x+\tfrac{b}{2a}\right)^2`, { a: area * one, size: 1.4 });
    g.label([(x + h) / 2, 0], g.on(6) > 0.5 ? r`x+\tfrac{b}{2a}=\sqrt{\tfrac{b^2-4ac}{4a^2}}` : r`x+\tfrac{b}{2a}`, { a: area * one, dy: -26 });
    g.text([(x + h) / 2, 0], `area so far = ${f(-cc + h * h * fill)}`, { a: area * (1 - one), c: C.gy, dy: -26, size: 0.9 });
  },
  steps: [
    [r`\bl{a}x^2+\ye{b}x+\re{c}=0`, 'We want the two places where the parabola crosses the x-axis. The unknown appears twice, in $x^2$ and in $x$, so we cannot just undo operations yet.'],
    [r`x^2+\frac{\ye{b}}{\bl{a}}x+\frac{\re{c}}{\bl{a}}=0`, r`Divide every term by $\bl{a}$. This is allowed because $\bl{a}\neq0$. Now $x^2$ is an [[actual square|x2]], with side $x$.`],
    [r`x^2+\frac{\ye{b}}{\bl{a}}x=-\frac{\re{c}}{\bl{a}}`, r`Subtract $\frac{c}{a}$ from both sides. The left side is an area: a [[square|x2]] plus a [[strip|strip]] that is $\frac{b}{a}$ wide.`],
    [r`x^2+\frac{\ye{b}}{2\bl{a}}x+\frac{\ye{b}}{2\bl{a}}x=-\frac{\re{c}}{\bl{a}}`, 'Cut the [[strip|strip]] in half and move [[one half|half]] underneath. Same area, but now it is almost a square. One [[corner|corner]] is missing.'],
    [r`x^2+\frac{\ye{b}}{\bl{a}}x+\te{\left(\frac{b}{2a}\right)^2}=\te{\left(\frac{b}{2a}\right)^2}-\frac{\re{c}}{\bl{a}}`, r`Fill the [[corner|corner,te]]. It measures $\frac{b}{2a}$ by $\frac{b}{2a}$. Add it to both sides to keep the equation balanced.`],
    [r`\left(x+\frac{\ye{b}}{2\bl{a}}\right)^2=\frac{\ye{b}^2}{4\bl{a}^2}-\frac{\re{c}}{\bl{a}}=\frac{\ye{b}^2-4\bl{a}\re{c}}{4\bl{a}^2}`, r`The square is complete, so $x$ now appears only once. On the right, use the common denominator $4a^2$, writing $\frac{c}{a}=\frac{4ac}{4a^2}$.`],
    [r`x+\frac{\ye{b}}{2\bl{a}}=\pm\sqrt{\frac{\ye{b}^2-4\bl{a}\re{c}}{4\bl{a}^2}}`, 'Take the square root of both sides. Two numbers have the same square, one positive and one negative, so we need $\\pm$. The picture shows the positive one, the side of the big square.'],
    [r`x=-\frac{\ye{b}}{2\bl{a}}\pm\frac{\sqrt{\ye{b}^2-4\bl{a}\re{c}}}{2\bl{a}}`, r`Subtract $\frac{b}{2a}$. Also $\sqrt{4a^2}=2|a|$, and the $\pm$ already covers both signs, so we may write $2a$. Back on the graph, $-\frac{b}{2a}$ is the axis of symmetry.`],
    [r`x=\frac{-\ye{b}\pm\sqrt{\ye{b}^2-4\bl{a}\re{c}}}{2\bl{a}}`, r`Combine over $2a$. The roots sit the same distance left and right of the axis. If $b^2-4ac<0$ that distance is not real, so the graph never meets the x-axis.`],
  ],
  memory: {
    title: '“Pop Goes the Weasel”',
    text: 'Sing it to the tune: “x equals negative b, plus or minus the square root, of b squared minus four a c, all over two a.” The word “all” matters: the 2a goes under everything.',
  },
  checks: [() => { const a = R(0.5, 3), b = R(-8, 8), c = R(-20, -1), x = (-b + Math.sqrt(b * b - 4 * a * c)) / 2 / a; return [a * x * x + b * x + c, 0]; },
    () => { const a = R(0.5, 3), b = R(-8, 8), c = R(-20, 20), x = R(-5, 5); return [x * x + (b / a) * x + c / a, (x + b / 2 / a) ** 2 - (b * b - 4 * a * c) / (4 * a * a)]; }],
};

const vertex = {
  slug: 'vertex-form', name: 'Vertex form',
  tex: r`\bl{a}x^2+\ye{b}x+\re{c}=\bl{a}(x-\te{h})^2+\pu{k},\quad \te{h}=-\frac{\ye{b}}{2\bl{a}},\ \pu{k}=\re{c}-\frac{\ye{b}^2}{4\bl{a}}`,
  assume: r`$\bl{a}\neq0$.`,
  params: { a: [1, 0.5, 2, 0.25, 'a', 'bl'], b: [-4, -6, 6, 0.5, 'b', 'ye'], c: [5, -2, 6, 0.5, 'c', 're'] },
  live: (p) => r`${f(p.a)}x^2${fs(p.b)}x${fs(p.c)}=${f(p.a)}\left(x${fs(p.b / 2 / p.a)}\right)^2${fs(p.c - p.b ** 2 / 4 / p.a)}`,
  view(p) { const h = -p.b / 2 / p.a, k = p.c - p.b ** 2 / 4 / p.a, s = Math.max(3.2, Math.abs(h) * 1.6); const lo = Math.min(-0.6, k - 0.8), hi = Math.max(p.c + 1.6, lo + s * 1.4); return [h - s, h + s, lo, hi]; },
  stretch: true,
  draw(g, p) {
    const h = -p.b / 2 / p.a, k = p.c - p.b ** 2 / 4 / p.a, F = (x) => p.a * x * x + p.b * x + p.c, B = g.bounds;
    g.axes();
    const e = g.on(5), sl = smoothTwo(e);
    if (e > 0.01) { g.plot((x) => p.a * x * x, -12, 12, { c: C.gy, w: 3, dash: 9, a: e }); g.plot((x) => p.a * (x - h * sl[0]) ** 2 + k * sl[1], -14, 14, { c: C.or, w: 4, a: e * (1 - 0.6 * (e > 0.99)) }); g.arrow([0, 0], [h, 0], { c: C.te, a: e, d: sl[0] }); g.arrow([h, 0], [h, k], { c: C.pu, a: e, d: sl[1] }); }
    g.plot(F, -14, 14, { c: C.wh, w: 5, d: g.on(0) });
    const L = [0, p.c], Q = [-p.b / p.a, p.c];
    g.seg([B[0], p.c], [B[1], p.c], { c: C.re, w: 2, dash: 7, a: g.on(1) }); g.dot(L, { c: C.re, r: 8, a: g.on(0) }); g.label(L, 'c', { c: C.re, dx: 14, dy: 16 });
    g.dot(Q, { c: C.re, r: 8, a: g.on(1) }); g.label(Q, r`x=-\tfrac ba`, { c: C.re, dy: 26, dx: Q[0] > 0 ? 46 : -46, a: g.on(1) });
    g.seg([h, p.c], [h, k], { c: C.ye, w: 3, dash: 8, d: g.on(3), a: g.on(2) }); g.dot([h, p.c], { c: C.ye, a: g.on(2) }); g.label([h, p.c], r`x=-\tfrac{b}{2a}`, { c: C.ye, dy: 26, a: g.on(2) });
    g.label([h, (p.c + k) / 2], r`\tfrac{b^2}{4a}`, { c: C.ye, at: 'w', dx: 10, a: g.on(3) * (1 - g.on(4)) });
    g.dot([h, k], { c: C.pu, r: 10, a: g.on(3) }); g.label([h, k], r`(h,k)=(${f(h)},${f(k)})`, { c: C.pu, at: 'w', dx: 18, dy: -14, a: g.on(4) });
  },
  steps: [
    [r`y=\bl{a}x^2+\ye{b}x+\re{c}`, r`In this form we can see the y-intercept, $c$, but not the lowest or highest point. We want a form that shows it.`],
    [r`y=\bl{a}\left(x^2+\frac{\ye{b}}{\bl{a}}x\right)+\re{c}`, r`Factor $a$ out of the first two terms. The parenthesis is 0 at $x=0$ and at $x=-\frac ba$, so the graph has height $c$ at both.`],
    [r`y=\bl{a}\left(x^2+\frac{\ye{b}}{\bl{a}}x+\te{\frac{b^2}{4a^2}}-\te{\frac{b^2}{4a^2}}\right)+\re{c}`, r`Complete the square: half of $\frac ba$ is $\frac{b}{2a}$. Add and subtract its square, which adds zero. On the graph, $-\frac{b}{2a}$ is halfway between the two matching points.`],
    [r`y=\bl{a}\left(x+\frac{\ye{b}}{2\bl{a}}\right)^2-\frac{\ye{b}^2}{4\bl{a}}+\re{c}`, r`The first three terms are a perfect square. The leftover $-\frac{b^2}{4a^2}$ leaves the parenthesis, so it is multiplied by $a$.`],
    [r`\te{h}=-\frac{\ye{b}}{2\bl{a}},\qquad\pu{k}=\re{c}-\frac{\ye{b}^2}{4\bl{a}}`, 'Name the two numbers.'],
    [r`y=\bl{a}(x-\te{h})^2+\pu{k}`, r`A square is never negative, and it is 0 only at $x=h$. So with $a>0$ the lowest value is $k$, at $x=h$. With $a<0$ it is the highest. The graph is $y=ax^2$ moved by $(h,k)$.`],
  ],
  memory: { made: true, title: '“Halve it, flip it, plug it in”', text: r`Take $\frac ba$, halve it, flip the sign: that is $h$. Plug $h$ back into the function: that is $k$. You never need to memorize the formula for $k$, because $k=f(h)$.` },
  checks: [() => { const a = R(0.5, 3), b = R(-6, 6), c = R(-6, 6), x = R(-4, 4); return [a * x * x + b * x + c, a * (x + b / 2 / a) ** 2 + c - (b * b) / 4 / a]; }],
};
function smoothTwo(e) { return [Math.min(1, e * 2), Math.max(0, e * 2 - 1)]; }

// Vieta: an x by x square. Each strip to subtract is a flat sheet above it, so the number of sheets over a spot is the number of times it is subtracted.
// Nothing has thickness: this is an area proof, and the gaps are only there so that both sheets can be seen.
const VH = 0.7, VTOP = [-1.2, 10.3, -1.6, 7.6]; // gap between sheets, the flat view that the overhead camera matches
const tint = (a, b, s) => '#' + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), s)).toString(16).padStart(2, '0')).join('');
const part = (e, a, b) => smooth((e - a) / (b - a));
// The side of the square: the x slider, except in step 2, where x slides down past the larger root and comes back.
const vietaX = (p, on) => { const o = on(2); return lerp(p.x, (p.r + p.s) / 2, smooth(5.2 * o * (1 - o))); };
// The main proof: add and multiply the two answers from the quadratic formula. m is the middle, d the distance to each root.
const vietaFormula = {
  method: 'With the quadratic formula',
  assume: r`$\bl{r}$ and $\ye{s}$ are the roots of $ax^2+bx+c$, with $a\neq0$. They may be equal, or complex. In the pictures $r$ is the larger root and is positive. Make $s$ negative to see a length that points the other way and a negative area (red). The algebra works for any roots.`,
  params: { r: [4, 2.5, 4.5, 0.1, 'r', 'bl'], s: [1.6, -1.5, 2.5, 0.1, 's', 'ye'], a: [1, 0.5, 1.5, 0.5, 'a'] },
  live: (p) => r`a=${f(p.a)},\ b=${f(-p.a * (p.r + p.s))},\ c=${f(p.a * p.r * p.s)}\quad\text{so}\quad-\frac ba=${f(p.r + p.s)},\ \frac ca=${f(p.r * p.s)}`,
  view(p, on) {
    const m = (p.r + p.s) / 2, d = (p.r - p.s) / 2;
    return mix(mix([Math.min(-0.8, p.s - 0.6), 5.6, Math.min(-1.6, -p.a * d * d - 0.5), 3.2], [Math.min(-1.2, p.s - 1.1), 5.2, -0.6, 3.4], on(2)), [Math.min(0, p.s) - 0.9, m + d + 0.5, Math.min(0, p.s) - 0.7, m + (p.s < 0 ? 0.9 : 0.6)], part(on(3), 0, 0.4));
  },
  draw(g, p) {
    const far = clamp(g.h / 330, 1, 1.9), { r: q, s, a: k } = p, m = (q + s) / 2, d = (q - s) / 2, some = part(d * g.sx, 16 * far, 26 * far), gap = d > 0.04 ? 1 : 0; // some: is there room to label d?
    const e2 = g.on(2), e3 = g.on(3), G = 1 - part(e2, 0, 0.4), B = part(e2, 0.3, 0.6) * (1 - part(e3, 0, 0.35)), A = part(e3, 0.25, 0.55), mid = r`-\tfrac{b}{2a}`, zero = Math.min(0, s), tone = s < 0 ? C.re : C.or;
    if (G > 0.01) {
      const split = g.on(1), apart = Math.max(0, 11 * far - d * g.sx);
      g.axes({ a: G }); g.plot((x) => k * (x - q) * (x - s), -2, 8, { c: C.wh, w: 5, a: G });
      g.seg([m, g.bounds[2]], [m, 2.4], { c: C.pu, w: 3, dash: 8, a: G * split }); g.label([m, 2.4], mid, { c: C.pu, dy: 18 * far, a: G * split });
      g.arrow([m, 1.1], [q, 1.1], { c: C.te, d: split, a: G * split }); g.arrow([m, 1.1], [s, 1.1], { c: C.te, d: split, a: G * split });
      g.label([m + d / 2, 1.1], '+d', { c: C.te, dy: 15 * far, a: G * split * some }); g.label([m - d / 2, 1.1], '-d', { c: C.te, dy: 15 * far, a: G * split * some });
      g.label([q, 0], 'r', { c: C.bl, dx: apart, dy: -24 * far, a: G }); g.label([s, 0], 's', { c: C.ye, dx: -apart, dy: -24 * far, a: G });
      g.handle([q, 0], (x) => { p.r = x; }, { c: C.bl, a: G }); g.handle([s, 0], (x) => { p.s = x; }, { c: C.ye, a: G });
    }
    if (B > 0.01) {
      // r is d longer than the middle and s is d shorter: the extra piece of r fills the gap in s
      const go = part(e2, 0.5, 1), H = 0.8, hi = 1.9, lo = 0.5;
      g.rect(0, hi, m, H, { c: C.bl, a: B }); g.rect(0, lo, s, H, { c: C.ye, a: B });
      g.path([[s, lo], [m, lo], [m, lo + H], [s, lo + H]], { c: C.te, w: 2, dash: 7, a: B * (1 - go) * gap, closed: true });
      g.as('d', () => g.rect(lerp(m, s, go), lerp(hi, lo, go), d, H, { c: C.te, fill: 0.5, a: B }));
      g.label([lerp(m, s, go) + d / 2, lerp(hi, lo, go) + H / 2], 'd', { c: C.te, a: B * some });
      const turn = Math.abs(1 - 2 * go);
      g.label([0, hi + H / 2], go > 0.5 ? r`r-\te d` : 'r', { c: C.bl, at: 'e', dx: -8 * far, a: B * turn }); g.label([zero, lo + H / 2], go > 0.5 ? r`s+\te d` : 's', { c: C.ye, at: 'e', dx: -8 * far, a: B * turn });
      g.seg([m, 0.1], [m, 3], { c: C.pu, w: 3, dash: 8, a: B }); g.label([m, 0.1], mid, { c: C.pu, dy: -16 * far, a: B });
      g.label([m / 2, hi + H / 2], mid, { a: B * go });
    }
    if (A > 0.01) {
      // r by s is (m + d) by (m - d). Turning the d-wide end piece makes an m by m square with a d by d corner missing.
      const go = part(e3, 0.5, 1), last = g.on(4), th = (Math.PI / 2) * go, co = Math.cos(th), si = Math.sin(th), bulge = Math.sin(Math.PI * go) * d * 0.5;
      const at = [lerp(m + d / 2, s / 2, go) + bulge, lerp(s / 2, m - d / 2, go) + bulge];
      const cut = part(go, 0, 0.12), join = part(go, 0.88, 1), apart = cut * (1 - join);
      g.as('rs', () => {
      if (go >= 1) g.poly(d > 1e-6 ? [[0, 0], [m, 0], [m, s], [s, s], [s, m], [0, m]] : [[0, 0], [m, 0], [m, m], [0, m]], { c: tone, a: A });
      else if (go <= 0) g.rect(0, 0, q, s, { c: tone, a: A });
      else {
        g.rect(0, 0, m, s, { c: tone, a: A, w: 0 }); g.path([[0, 0], [m, 0], [m, s], [0, s]], { c: tone, w: 2.5, a: A * apart, closed: true });
        g.path([[0, 0], [q, 0], [q, s], [0, s]], { c: tone, w: 2.5, a: A * (1 - cut), closed: true });
        g.path([[0, 0], [m, 0], [m, s], [s, s], [s, m], [0, m]], { c: tone, w: 2.5, a: A * join, closed: true });
      }
      if (go > 0 && go < 1 && d > 1e-6) for (const o of [{ w: 0, a: A }, { fill: 0, a: A * apart }]) g.poly([[-d / 2, -s / 2], [d / 2, -s / 2], [d / 2, s / 2], [-d / 2, s / 2]].map(([u, w]) => [at[0] + u * co - w * si, at[1] + u * si + w * co]), { c: tone, ...o });
      });
      g.as('d2', () => g.path([[s, s], [m, s], [m, m], [s, m]], { c: C.te, w: 3, dash: 7, a: A * go * gap, closed: true })); g.label([m - d / 2, s < 0 ? s : m - d / 2], 'd^2', { c: C.te, dy: s < 0 ? -18 * far : 0, a: A * go * part(d * g.sx, 26 * far, 36 * far) });
      g.label([m / 2, s / 2], last > 0.5 ? r`rs=\tfrac ca` : 'rs', { c: tone, size: clamp((Math.abs(s) * g.sy) / (30 * far), 0.6, 1.2), a: A * part(Math.abs(s), 0.15, 0.35) * Math.abs(1 - 2 * last) });
      g.label([(m + d) / 2, zero], 'r', { c: C.bl, dy: -16 * far, a: A * (1 - part(go, 0, 0.4)) }); g.label([0, s / 2], 's', { c: C.ye, dx: -14 * far, a: A * (1 - part(go, 0, 0.4)) });
      g.label([m / 2, s < 0 ? m : 0], mid, { c: C.pu, dy: (s < 0 ? 20 : -18) * far, a: A * part(go, 0.6, 1) }); g.label([s < 0 ? m : 0, m / 2], mid, { c: C.pu, at: s < 0 ? 'w' : 'e', dx: (s < 0 ? 8 : -8) * far, a: A * part(go, 0.6, 1) });
    }
  },
  steps: [
    [r`\bl r=\frac{-b+\sqrt{b^2-4ac}}{2a}\qquad\ye s=\frac{-b-\sqrt{b^2-4ac}}{2a}`, r`The quadratic formula already gives both roots. One uses the plus and the other uses the minus. So we can just add them, then multiply them.`],
    [r`\bl r=-\frac{b}{2a}+\te d\qquad\ye s=-\frac{b}{2a}-\te d\qquad\te{d=\frac{\sqrt{b^2-4ac}}{2a}}`, r`Split each fraction into two parts, and call the square root part $d$. Both roots start at the middle, $-\frac{b}{2a}$. One is $d$ to the right and the other is $d$ to the left.`],
    [r`\bl r+\ye s=-\frac{b}{2a}+\te d-\frac{b}{2a}-\te d=-\frac{2b}{2a}=-\frac ba`, r`Add them. The $+d$ and $-d$ cancel. In the picture, $r$ is longer than the middle by $d$, and $s$ is shorter by $d$. Move the [[extra piece|d]] over, and both bars have length $-\frac{b}{2a}$.`],
    [r`\bl r\,\ye s=\left(-\frac{b}{2a}+\te d\right)\left(-\frac{b}{2a}-\te d\right)=\left(-\frac{b}{2a}\right)^2-\te{d^2}`, r`Multiply them. The middle terms cancel, so this is a difference of squares. In the picture, cut the end off the $r$ by $s$ rectangle and turn it. No area is lost, so the [[whole orange shape|rs]] is still $rs$. It is a square with side $-\frac{b}{2a}$, with a $d$ by $d$ [[corner missing|d2]]. If $s$ is negative, $d^2$ is the bigger square, and the difference is red.`],
    [r`\or{rs}=\frac{b^2}{4a^2}-\te{\frac{b^2-4ac}{4a^2}}=\frac{4ac}{4a^2}=\frac ca`, r`Square both parts. Squaring $d$ removes the square root. The minus sign applies to all of $b^2-4ac$, so $b^2$ cancels and $-4ac$ becomes $+4ac$. Then cancel $4a$.`],
  ],
  checks: [() => { const a = R(0.5, 3), b = R(-8, 8), c = R(-20, 0), d = Math.sqrt(b * b - 4 * a * c) / 2 / a, m = -b / 2 / a; return [(m + d) + (m - d), -b / a]; },
    () => { const a = R(0.5, 3), b = R(-8, 8), c = R(-20, 0), d = Math.sqrt(b * b - 4 * a * c) / 2 / a, m = -b / 2 / a; return [(m + d) * (m - d), c / a]; }],
};
// The second proof, with areas.
const vietaAreas = {
  slug: 'vieta-areas', name: 'Sum and product of roots, with areas',
  assume: r`$\bl{r}$ and $\ye{s}$ are the roots of $ax^2+bx+c$, with $a\neq0$. They may be equal, or complex. The area picture needs lengths, so it uses positive $r$ and $s$. If $x$ is smaller than a root, that side is negative and points the other way, and a negative area is red. The algebra works for any roots. Everything in the picture is a flat area. The gaps between the sheets are only there so you can see them all. Drag the picture to turn it.`,
  params: { x: [6, 0, 6, 0.1, 'x'], r: [1.5, 0.5, 3, 0.1, 'r', 'bl'], s: [2.5, 0.5, 3, 0.1, 's', 'ye'] },
  method: 'With areas',
  live: (p) => r`x^2${fs(-p.r - p.s)}x${fs(p.r * p.s)}=0\quad\text{so}\quad\text{sum}=${f(p.r + p.s)},\ \text{product}=${f(p.r * p.s)}`,
  // 3D until the camera is straight overhead (halfway into step 6), then flat for the graph
  three: (p, on) => {
    if (on(6) >= 0.5) return null;
    const X = vietaX(p, on), left = Math.min(0, X - p.r), top = Math.max(X, p.s), size = Math.max(X - left, top), k = part(on(6), 0, 0.5), up = on(3) * (1 - on(4)), [x0, x1, y0, y1] = VTOP;
    return { theta: lerp(-0.86, -Math.PI / 2, k), phi: lerp(0.82, 1.55, k), dist: lerp(17 * (0.46 + 0.09 * size) + 1.5 * up + (0.5 + 0.7 * Math.max(p.r, p.s)) * on(5), (y1 - y0) * 1.12 / (2 * Math.tan(Math.PI * 16 / 180)), k), at: [lerp((X + left) / 2 + (0.3 + 0.3 * p.r) * on(5), (x0 + x1) / 2, k), lerp(top / 2 - 0.5 * on(5), (y0 + y1) / 2, k), lerp(0.9 * up - 0.6 - 0.4 * on(2), 0, k)], turn: 1 - k };
  },
  view: (p, on) => mix(VTOP, [-1.4, 5.2, -2.8, Math.max(6.8, p.r * p.s + 0.8)], part(on(6), 0.5, 1)),
  draw(g, p) {
    const far = clamp(g.h / 330, 1, 1.9); // projector text is larger, so it needs more room
    const X = vietaX(p, (k) => g.on(k)), { r: q, s } = p, e = g.on(6), A = 1 - part(e, 0.5, 0.82), G = part(e, 0.58, 1);
    if (A > 0.01) {
      const flat = Math.max(0.03, 1 - part(e, 0, 0.5)) * clamp(X / 4, 0.35, 1), // smaller sheets sit closer together
         T = part(e, 0, 0.3), mark = g.on(1), lift = g.on(3), land = g.on(4), back = g.on(5);
      const sheet = (x, y, z, w, d, c) => {
        const pts = [[x, y], [x + w, y], [x + w, y + d], [x, y + d]], raise = g.three ? 0.006 : 0;
        g.poly(pts.map((v) => [...v, z * flat]), { c, fill: 1, w: 0, a: A });
        g.path(pts.map((v) => [...v, z * flat + raise]), { c: C.bg, w: 1.6, a: A, closed: true });
      };
      const stone = '#59616C', area = (X - q) * (X - s), low = X < q || X < s, tone = area < 0 ? C.re : C.te; // low: x is below a root, so a side is negative
      // the square: the part that stays, and the L-shaped part to subtract
      if (low) {
        // a negative side points the other way, so the rectangle lands outside the square
        g.as(mark > 0.5 ? 'gray area' : 'x2', () => sheet(0, 0, 0, X, X, stone));
        if (mark > 0.01) g.as('(x-r)(x-s)', () => sheet(0, s, 0.02, X - q, X - s, tint(stone, tone, mark)));
      } else if (mark < 1) {
        g.as('x2', () => sheet(0, 0, 0, X, X, stone));
        g.poly([[0, s, 0.01], [X - q, s, 0.01], [X - q, X, 0.01], [0, X, 0.01]], { c: tint(stone, C.te, mark), fill: 1, w: 0 });
        for (const cut of [[[X, s, 0.02], [0, s, 0.02]], [[X - q, 0, 0.02], [X - q, X, 0.02]]]) g.path(cut, { c: C.bg, w: 2, d: mark });
      } else {
        g.as('(x-r)(x-s)', () => sheet(0, s, 0, X - q, X - s, C.te));
        g.as('gray area', () => { sheet(X - q, s, 0, q, X - s, stone); sheet(0, 0, 0, X - q, s, stone); sheet(X - q, 0, 0, q, s, stone); });
      }
      // the strips rise as whole strips, then settle: two sheets over the corner, one sheet elsewhere
      const zb = lerp(1.5 * lift, VH, part(land, 0, 0.6)), zy = 3 * lift, zc = lerp(zy, 2 * VH, part(land, 0.15, 1)), zr = lerp(zy, VH, part(land, 0.15, 1));
      const out = part(back, 0.3, 1), hop = 1.3 * Math.sin(Math.PI * part(back, 0, 1)), tile = [X - q + (q + 0.7) * out, 0, lerp(2 * VH, 0, out) + hop];
      // Each strip is always two pieces: a corner piece that is exactly r by s, and the rest, (x-s)r or (x-r)s.
      // If x is below a root, the rest is negative: it lies over the corner piece in red and takes away from it.
      const restB = X - s, restY = X - q, zt = lerp(zc, tile[2], back), zn = lerp(zc, VH, back) + 0.06;
      if (lift > 0.01) {
        g.as('rs,rx', () => sheet(X - q, 0, zb, q, s, C.bl));
        g.as('rx,(x-s)r', () => sheet(X - q, s, restB < 0 ? zb + 0.03 : zb, q, restB, restB < 0 ? C.re : C.bl));
        g.as(back > 0.5 ? 'rs' : 'rs,sx', () => sheet(tile[0], tile[1], zt, q, s, tint(C.ye, C.or, Math.max(land, back))));
        g.as('sx,(x-r)s', () => sheet(0, 0, restY < 0 ? zn : zr, restY, s, restY < 0 ? C.re : C.ye));
      }
      const gone = 1 - part(mark, 0, 0.45), here = part(mark, 0.55, 1); // old labels leave before new ones arrive
      const L = (pt, t, o) => g.label([pt[0], pt[1], (pt[2] || 0) * flat], t, { ...o, dx: (o.dx || 0) * far, dy: (o.dy || 0) * far, a: (o.a ?? 1) * A * (1 - T) });
      const fits = (len, least) => part(len, least * 0.9, least * 1.1); // no label on a piece that has shrunk away
      const wide = g.px([X - q, X, 0])[0] - g.px([0, s, 0])[0], thin = 1 - part(Math.min(q, s), 0.5, 1.4); // a label fits its piece, or sits above a small one
      L([X / 2, X / 2, 0], 'x^2', { size: 1.3, a: gone });
      L([X / 2, 0, 0], 'x', { dx: -14, dy: -14, a: gone }); L([X, X / 2, 0], 'x', { dx: 14, dy: -14, a: gone });
      L([(X - q) / 2, (X + s) / 2, 0], '(x-r)(x-s)', { size: clamp(wide / 145, 0.55, lerp(0.85, 1.05, part(X - Math.max(q, s), 3, 4))), a: (here * (1 - part(lift, 0, 0.4)) + part(land, 0.6, 1)) * fits(Math.min(Math.abs(X - q), Math.abs(X - s)), 1.7) });
      L([(X - q) / 2, 0, 0], 'x-r', { c: C.te, dx: -16, dy: -16, a: low ? 0 : here * fits(X - q, 0.6) }); L([X - q / 2, 0, 0], 'r', { c: C.bl, dx: -10, dy: -16, a: here });
      L([X, (X + s) / 2, 0], 'x-s', { c: C.te, dx: 20, dy: -14, a: low ? 0 : here * fits(X - s, 0.6) }); L([X, s / 2, 0], 's', { c: C.ye, dx: 12, dy: -14, a: here * (1 - part(back, 0, 0.4)) });
      L([X - q / 2, lerp(s, X, 0.6), zb], 'rx', { size: 1.1, a: part(lift, 0.4, 1) * fits(restB, 1.2) }); L([(X - q) / 2, s / 2, zr], 'sx', { size: 1.1, a: part(lift, 0.4, 1) * fits(restY, 1.2) });
      L([X - q / 2, Math.max((X + s) / 2, s * 0.85), zb], '(x-s)r', { size: 0.85, a: part(back, 0.6, 1) * fits(-restB, 0.7) * fits(q, 0.9) }); L([(X - q) / 2, s * 0.22, zn], '(x-r)s', { size: 0.85, a: part(lift, 0.4, 1) * fits(-restY, 0.5) * fits(s, 0.9) });
      L([restY < 0 && back < 0.5 ? X / 2 : tile[0] + q / 2, restY < 0 && back < 0.5 ? s * 0.8 : s / 2, zt], back > 0.5 ? '+rs' : 'rs', { dy: 20 * thin, size: 1.1, a: part(land, 0.5, 1) });
      g.text([X, 0, 0], `${area < 0 ? 'red' : 'green'} area = ${f(area)}`, { c: tone, dy: -36 * far, size: 0.95, a: part(g.on(2), 0, 0.25) * (1 - part(lift, 0, 0.3)) });
      const count = (t, dx, a) => g.text([X, 0, 0], t, { c: C.or, at: 'e', dx: dx * far, dy: -34 * far, size: 0.95, a: a * A * (1 - T) });
      count('corner: two layers', 55, part(land, 0.6, 1) * (1 - part(back, 0, 0.4))); count('corner: one layer', 4, part(back, 0.6, 1));
    }
    if (G > 0.01) {
      const F = (x) => (x - q) * (x - s), m = (q + s) / 2, side = q <= s ? -1 : 1, apart = Math.max(0, 11 * far - Math.abs(q - s) * g.sx / 2);
      g.axes({ a: G }); g.plot(F, -3, 8, { c: C.wh, w: 5, a: G });
      g.as('axis', () => g.seg([m, -2.7], [m, 5], { c: C.te, w: 3, dash: 8, a: G })); g.label([m, -2.2], r`\tfrac{r+s}{2}=-\tfrac{b}{2a}`, { c: C.te, at: 'w', dx: 12, a: G });
      g.as('rs', () => g.dot([0, q * s], { c: C.or, r: 9, a: g.on(7) })); g.label([0, q * s], r`rs=\tfrac ca`, { c: C.or, at: 'e', dx: -36 * far, dy: Math.max(0, 16 * far - q * s * g.sy), a: g.on(7) });
      g.label([q, 0], 'r', { c: C.bl, dx: side * apart, dy: -24 * far, a: G }); g.label([s, 0], 's', { c: C.ye, dx: -side * apart, dy: -24 * far, a: G });
      // the height of the graph at x is the green area
      const y = F(X), seen = G * part(g.bounds[3] - y, 0, 0.5), tone = y < 0 ? C.re : C.te;
      g.seg([X, 0], [X, y], { c: tone, w: 3, a: seen }); g.dot([X, y], { c: tone, r: 7, a: seen });
      g.text([g.bounds[0], -2.2], `${y < 0 ? 'red' : 'green'} area = ${f(y)}`, { c: tone, at: 'w', dx: 8, size: 0.85, a: seen });
      g.handle([q, 0], (x) => { p.r = x; }, { c: C.bl, a: G }); g.handle([s, 0], (x) => { p.s = x; }, { c: C.ye, a: G });
    }
  },
  steps: [
    [r`ax^2+bx+c=a(x-\bl{r})(x-\ye{s})`, r`If $r$ and $s$ are the roots, both sides are quadratics with the same roots and the same leading coefficient, so they are equal. The picture starts with a [[flat square|x2]]. Each side is $x$, so its area is $x^2$.`],
    [r`x^2+\frac bax+\frac ca=\te{(x-r)(x-s)}`, r`Divide by $a$. Mark off $r$ on one side of the square and $s$ on the other. The [[green rectangle|(x-r)(x-s)]] measures $x-r$ by $x-s$, so its area is $(x-r)(x-s)$, the expression after the equals sign. The [[gray part|gray area]] gets subtracted. (The quadratic formula picture adds strips. Here each side is $x$ minus a root, so strips are cut off.)`],
    [r`\te{(x-r)(x-s)}=0\quad\text{when}\quad x=\bl r\ \text{or}\ x=\ye s`, r`Where are the roots in this picture? Make $x$ smaller with the slider. At the larger root, one side of the [[green rectangle|(x-r)(x-s)]] is 0, so its area is 0. That is what a root is. Between the roots, one side is negative, so the area is negative (red). Below both roots, two negative sides give a positive area again.`],
    [r`\bl{\text{blue strip}=rx}\qquad\ye{\text{yellow strip}=sx}`, r`[[Two flat strips|rx,sx]] cover the [[gray part|gray area]]. They have area but no thickness, and they float only so you can see both. Each one runs the full length $x$ of the square. One is $r$ wide and the other is $s$ wide. Look at the [[front corner|rs]]: [[both strips|rx,sx]] reach it. If $x$ is below a root, the rest of that strip is negative (red).`],
    [r`\bl{rx}+\ye{sx}=\text{gray area}+\or{rs}`, r`Lower the [[strips|rx,sx]] over the [[gray part|gray area]]. Each layer over a spot means that spot is subtracted once. Most of the gray is under one layer. The $r$ by $s$ [[corner|rs]] is under [[both strips|rx,sx]], so it has two layers and is subtracted twice.`],
    [r`\te{(x-r)(x-s)}=x^2-\bl{rx}-\ye{sx}+\or{rs}`, r`Twice is once too many, so give back [[one corner layer|rs]]. That is the $+rs$. Now every [[gray spot|gray area]] is under exactly one layer, and the [[green rectangle|(x-r)(x-s)]] was never covered.`],
    [r`\frac bax=-\bl{rx}-\ye{sx}=-(\bl{r}+\ye{s})x\quad\text{so}\quad\bl{r}+\ye{s}=-\frac ba`, r`Two polynomials that agree for every $x$ have equal coefficients. Match the $x$ terms of the last line and of $x^2+\frac bax+\frac ca$. On the graph, the average of the roots is the [[axis of symmetry|axis]]. Move $x$: the height of the point is the area. It is 0 at each root and negative (red) between them.`],
    [r`\or{rs}=\frac ca`, r`Match the constant terms. The [[corner that was given back|rs]] is the product of the roots. When $a=1$, it is the y-intercept. Drag the roots to see both facts at once.`],
  ],
  checks: [() => { const a = R(0.5, 3), q = R(-4, 4), s = R(-4, 4), x = R(-4, 4), b = -a * (q + s), c = a * q * s; return [a * x * x + b * x + c, a * (x - q) * (x - s)]; },
    // rx + sx counts the gray area once and the corner a second time
    () => { const x = R(3, 9), q = R(0.5, 3), s = R(0.5, 3); return [q * x + s * x, x * x - (x - q) * (x - s) + q * s]; }],
};

const vieta = {
  slug: 'vieta', name: 'Sum and product of roots (Vieta)',
  tex: r`\bl{r}+\ye{s}=-\frac{b}{a}\qquad\bl{r}\,\ye{s}=\frac{c}{a}`,
  memory: { made: true, title: 'Sum flips, product keeps', text: r`Read the coefficients in order: $b$ then $c$, sum then product, both over $a$. The sum flips the sign. The product keeps it.` },
  ...vietaFormula, alt: vietaAreas,
};

const P3 = (x) => x ** 3 - 2 * x * x - 5 * x + 6;
const remainder = {
  slug: 'remainder-factor-theorem', name: 'Remainder and factor theorems',
  tex: r`P(x)=(x-\ye{c})\,Q(x)+\re{P(c)}`,
  assume: r`$P$ is a polynomial. The picture uses $P(x)=x^3-2x^2-5x+6$.`,
  params: { c: [2, -2.6, 3.8, 0.1, 'c', 'ye'] },
  live: (p) => { const b = p.c - 2, d = p.c * b - 5; return r`P(x)=(x${fs(-p.c)})(x^2${fs(b)}x${fs(d)})${fs(P3(p.c))}`; },
  view: [-3.2, 4.3, -12, 14], stretch: true,
  draw(g, p) {
    const c = p.c, R0 = P3(c), b = c - 2, d = c * b - 5, Q = (x) => x * x + b * x + d;
    g.axes({ stepY: 4 }); g.plot(P3, -4, 5, { c: C.wh, w: 5, d: g.on(0) }); g.label([-2.45, P3(-2.45)], 'P', { dx: -16 });
    const q = g.during(1, 2); g.plot(Q, -4, 5, { c: C.pu, w: 3, a: 0.8 * q }); g.label([-1.9, Q(-1.9)], 'Q', { c: C.pu, dx: 18, a: q });
    const s = g.on(2); g.plot((x) => P3(x) - R0 * s, -4, 5, { c: C.te, w: 4, a: s }); g.label([3.55, P3(3.55) - R0], r`(x-c)Q(x)`, { c: C.te, at: 'e', dx: -16, a: s });
    g.dot([c, 0], { c: C.te, r: 7, a: s });
    if (g.on(4) > 0) for (const z of [-2, 1, 3]) { g.dot([z, 0], { c: C.or, r: 9, a: g.on(4) }); g.label([z, 0], `${z}`, { c: C.or, dy: 24, a: g.on(4) }); }
    g.seg([c, 0], [c, R0], { c: C.re, w: 6, d: g.on(3), a: g.on(3) }); g.label([c, R0 / 2], r`P(c)=${f(R0)}`, { c: C.re, at: 'w', dx: 12, a: g.on(3) * (Math.abs(R0) > 1.2 ? 1 : 0) });
    g.label([c, 0], 'c', { c: C.ye, dy: R0 > 0 ? -20 : 22, dx: -12 });
    g.handle([c, R0], (x) => { p.c = x; }, { a: g.on(0) });
  },
  steps: [
    [r`P(x)=(x-\ye{c})\,Q(x)+\re{r}`, r`Polynomial division works like whole-number division: divisor times quotient, plus remainder.`],
    [r`\deg\re{r}<\deg(x-\ye{c})=1\quad\text{so}\quad\re{r}\text{ is a constant}`, r`The remainder must be smaller than the divisor. Here that means degree less than 1, or the remainder is 0. Either way it is just a number.`],
    [r`P(\ye{c})=(\ye{c}-\ye{c})\,Q(\ye{c})+\re{r}`, r`The equation is true for every $x$, so choose the best one, $x=c$. The green curve is $P$ with the remainder taken away. It crosses zero at $c$.`],
    [r`P(\ye{c})=0\cdot Q(\ye{c})+\re{r}=\re{r}`, r`The quotient disappears without us ever computing it. The remainder is the height of the graph at $c$.`],
    [r`P(\ye{c})=0\quad\text{exactly when}\quad(x-\ye{c})\text{ is a factor of }P`, r`Remainder 0 means $P(x)=(x-c)Q(x)$ exactly. So the factors and the x-intercepts are the same information. Drag $c$ to a root.`],
  ],
  memory: { made: true, title: 'Plug in, see what is left', text: r`The remainder is what is left over, and it is also the height of the graph. No height, no leftovers, so it fits perfectly: a factor.` },
  checks: [() => { const c = R(-3, 4), x = R(-3, 4), b = c - 2, d = c * b - 5; return [(x - c) * (x * x + b * x + d) + P3(c), P3(x)]; }],
};

const divisors = (n) => range(Math.abs(n), (i) => i + 1).filter((d) => n % d === 0);
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const rationalRoot = {
  slug: 'rational-root-theorem', name: 'Rational root theorem',
  tex: r`x=\frac{\te{p}}{\pu{q}}\ \text{ is a root:}\quad\te{p}\text{ divides }\re{a_0},\quad\pu{q}\text{ divides }\bl{a_n}`,
  assume: r`Coefficients are integers, $\frac{\te{p}}{\pu{q}}$ is in lowest terms, and $\re{a_0}\neq0$.`,
  params: { p: [3, 1, 5, 1, 'p', 'te'], q: [2, 1, 4, 1, 'q', 'pu'] },
  live: (s) => r`${f(s.q)}x^3${fs(s.q - s.p)}x^2${fs(-2 * s.q - s.p)}x${fs(2 * s.p)}=0\quad\text{has root }\tfrac{${s.p}}{${s.q}}`,
  view: [-4.6, 5.6, -3.1, 3.1],
  draw(g, s) {
    const x0 = s.p / s.q, F = (x) => ((s.q * x - s.p) * (x - 1) * (x + 2)) / (2.6 * s.q), top = divisors(2 * s.p), bot = divisors(s.q);
    g.axes({ mulY: 2.6 * s.q }); g.plot(F, -5, 6, { c: C.wh, w: 5, d: g.on(0) });
    const seen = new Set(), e = g.on(4);
    if (e > 0.01) for (const t of top) for (const b of bot) for (const sg of [1, -1]) { const v = (sg * t) / b; if (seen.has(v)) continue; seen.add(v); const hit = Math.abs(F(v)) < 1e-9; g.seg([v, -0.16], [v, 0.16], { c: hit ? C.or : C.gy, w: hit ? 6 : 4, a: e }); if (hit) { g.dot([v, 0], { c: C.or, r: 10, a: e }); } }
    g.dot([x0, 0], { c: C.te, r: 9, a: g.on(0) }); g.label([x0, 0], r`\tfrac{${s.p}}{${s.q}}`, { c: C.te, dy: 30, dx: 12 });
    // tables of divisors
    const col = (title, list, x, c, a, y = 2.7) => { g.label([x, y], title, { c, a, at: 'w' }); g.label([x, y - 0.6], r`\pm${list.join(',\\,\\pm')}`, { c, a, at: 'w', size: 0.95 }); };
    col(r`p\text{ divides }a_0=${2 * s.p}`, top, -4.4, C.te, g.on(2)); col(r`q\text{ divides }a_3=${s.q}`, bot, 1.9, C.pu, g.on(3), -1.5);
    g.text([0.5, -2.8], `${seen.size} candidates to test`, { c: C.gy, a: e });
  },
  steps: [
    [r`\bl{a_3}\left(\frac{\te{p}}{\pu{q}}\right)^3+a_2\left(\frac{\te{p}}{\pu{q}}\right)^2+a_1\left(\frac{\te{p}}{\pu{q}}\right)+\re{a_0}=0`, r`Suppose a fraction in lowest terms is a root. We show it for degree 3. Every degree works the same way.`],
    [r`\bl{a_3}\te{p}^3+a_2\te{p}^2\pu{q}+a_1\te{p}\pu{q}^2+\re{a_0}\pu{q}^3=0`, r`Multiply by $q^3$ to clear the fractions. Now everything is a whole number, and we can talk about divisibility.`],
    [r`\te{p}\left(\bl{a_3}\te{p}^2+a_2\te{p}\pu{q}+a_1\pu{q}^2\right)=-\re{a_0}\pu{q}^3`, r`Move the last term over and factor $p$ from the rest. So $p$ divides $a_0q^3$. It shares no factor with $q$, so it must divide $a_0$.`],
    [r`\pu{q}\left(a_2\te{p}^2+a_1\te{p}\pu{q}+\re{a_0}\pu{q}^2\right)=-\bl{a_3}\te{p}^3`, r`Now isolate the first term and factor $q$ from the rest. By the same reasoning, $q$ must divide $a_3$.`],
    [r`x=\pm\frac{\text{divisors of }\re{a_0}}{\text{divisors of }\bl{a_3}}`, r`Out of infinitely many fractions, only this short list can be roots. It does not promise that any of them works. Orange ticks do; gray ones do not.`],
  ],
  memory: { made: true, title: 'Last over first', text: r`The top comes from the last coefficient, the bottom from the first. Quick check with $2x-3=0$: the root is $\frac32$, last over first.` },
  checks: [() => { const p = RI(1, 5), q = RI(1, 4), x = p / q; return [q * x ** 3 + (q - p) * x * x + (-2 * q - p) * x + 2 * p, 0]; }, () => { const p = RI(1, 5), q = RI(1, 4), k = gcd(p, q); return [(2 * p) % (p / k) + (q % (q / k)), 0]; }],
};

const asymptotes = {
  slug: 'asymptotes', name: 'Asymptotes of rational functions',
  tex: r`\lim_{x\to\pm\infty}\frac{\bl{a}x^n+\cdots}{\ye{b}x^m+\cdots}=\begin{cases}0&n<m\\ \bl{a}/\ye{b}&n=m\\ \text{does not exist}&n>m\end{cases}`,
  assume: r`$\bl{a},\ye{b}\neq0$. Vertical asymptotes are where the denominator is 0 and the numerator is not.`,
  params: { a: [2, -3, 4, 0.5, 'a', 'bl'], b: [1, 0.5, 3, 0.5, 'b', 'ye'] },
  live: (p) => r`x=1000:\quad\frac{${f(p.a)}(1000)^2+3}{${f(p.b)}(1000)^2-4}=${f((p.a * 1e6 + 3) / (p.b * 1e6 - 4), 5)}\qquad\frac ab=${f(p.a / p.b, 5)}`,
  view(p, on) { const z = on(2) * (1 - on(5)), s = lerp(7, 26, z); return [-s, s, Math.min(-5, p.a / p.b - 4), Math.max(7, p.a / p.b + 4)]; }, stretch: true,
  draw(g, p) {
    const F = (x) => (p.a * x * x + 3) / (p.b * x * x - 4), v = 2 / Math.sqrt(p.b), H = p.a / p.b, z = g.on(2) * (1 - g.on(5)), B = g.bounds, step = z > 0.5 ? 5 : 1;
    g.axes({ step, stepY: 1 });
    const o = g.during(4, 4);
    for (const [s, e] of [[B[0], -v], [-v, v], [v, B[1]]]) g.plot(F, s + 1e-4, e - 1e-4, { c: C.wh, w: 5, a: 1 - 0.7 * o, d: g.on(0), n: 500 });
    g.seg([B[0], H], [B[1], H], { c: C.or, w: 3, dash: 10, a: g.on(3) * (1 - 0.6 * o) }); g.label([B[1], H], r`y=\tfrac ab=${f(H)}`, { c: C.or, at: 'e', dx: -30, dy: H >= 0 ? -24 : 24, a: g.on(3) * (1 - o) });
    if (o > 0.01) { g.plot((x) => (p.a * x + 3) / (p.b * x * x - 4), v + 1e-3, B[1], { c: C.te, w: 4, a: o }); g.plot((x) => (0.15 * p.a * x ** 3 + 3) / (p.b * x * x - 4), v + 1e-3, B[1], { c: C.re, w: 4, a: o });
      g.label([B[1] * 0.6, 0], r`n<m`, { c: C.te, dy: 24, a: o }); g.text([B[0] * 0.95, B[2] * 0.75], 'red: n > m, runs away', { c: C.re, at: 'w', a: o }); }
    const w = g.on(5); for (const s of [-1, 1]) { g.seg([s * v, B[2]], [s * v, B[3]], { c: C.pu, w: 3, dash: 10, a: w }); g.label([s * v, B[2]], `x=${f(s * v)}`, { c: C.pu, at: s > 0 ? 'w' : 'e', dx: s * 10, dy: 40, a: w }); }
  },
  steps: [
    [r`f(x)=\frac{\bl{a}x^2+3}{\ye{b}x^2-4}`, r`What happens far to the left and right? Both the top and the bottom grow without limit, so we cannot tell yet.`],
    [r`f(x)=\frac{\bl{a}x^2+3}{\ye{b}x^2-4}\cdot\frac{\frac{1}{x^2}}{\frac{1}{x^2}}=\frac{\bl{a}+\frac{3}{x^2}}{\ye{b}-\frac{4}{x^2}}`, r`Divide top and bottom by the highest power in the denominator. For $x\neq0$ the value does not change.`],
    [r`\lim_{x\to\pm\infty}\frac{3}{x^2}=0,\qquad\lim_{x\to\pm\infty}\frac{4}{x^2}=0`, r`A fixed number over something enormous is almost nothing. Zoom out and the wiggles in the middle stop mattering.`],
    [r`\lim_{x\to\pm\infty}f(x)=\frac{\bl{a}+0}{\ye{b}-0}=\frac{\bl{a}}{\ye{b}}`, r`Equal degrees: only the leading coefficients survive. The graph settles toward the line $y=\frac ab$.`],
    [r`\frac{\bl{a}x^n}{\ye{b}x^m}=\frac{\bl{a}}{\ye{b}}\,x^{\,n-m}`, r`In general the leading terms win. If $n<m$ the power is negative and the value dies to 0 (green). If $n>m$ it is positive and the size grows without bound (red), so there is no horizontal asymptote.`],
    [r`\ye{b}x^2-4=0\quad\text{so}\quad x=\pm\frac{2}{\sqrt{\ye{b}}}`, r`Vertical asymptotes are a different question: where is the bottom 0 while the top is not? Near there we divide by almost nothing, so the values blow up.`],
  ],
  memory: { title: 'BOBO BOTN EATS DC', text: r`Bigger On Bottom, 0. Bigger On Top, None. Exponents Are The Same, Divide Coefficients. Say it “bobo botn eats D.C.”` },
  checks: [() => { const a = R(1, 4), b = R(1, 3), x = 1e6; return [(a * x * x + 3) / (b * x * x - 4), a / b]; }, () => { const b = R(0.5, 3), x = 2 / Math.sqrt(b); return [b * x * x - 4, 0]; }],
};

export default { n: 2, name: 'Polynomial and rational functions', short: 'Polynomials', blurb: 'Roots, factors and what happens when a denominator reaches zero.', formulas: [quadratic, vertex, vieta, remainder, rationalRoot, asymptotes] };
