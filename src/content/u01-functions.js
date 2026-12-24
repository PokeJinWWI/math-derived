import { r, C, f, fp, fs, lerp, mix, rot, range, R, RI, PI } from '../kit.js';

const curve = (x) => x * x / 4;
const averageRate = {
  slug: 'average-rate-of-change', name: 'Average rate of change',
  tex: r`\frac{\pu{\Delta y}}{\te{\Delta x}}=\frac{f(\bl{b})-f(\ye{a})}{\bl{b}-\ye{a}}`,
  assume: r`$\ye{a}\neq\bl{b}$, and $f$ is defined at both. The picture uses $f(x)=\tfrac14x^2$.`,
  params: { a: [-1, -3, 4.5, 0.1, 'a', 'ye'], b: [4, -3, 4.5, 0.1, 'b', 'bl'] },
  live: (p) => p.a === p.b ? r`\ye{a}=\bl{b}\ \text{gives}\ \tfrac{0}{0}\text{. Move the points apart.}` : r`\frac{${f(curve(p.b))}-${fp(curve(p.a))}}{${f(p.b)}-${fp(p.a)}}=${f((curve(p.b) - curve(p.a)) / (p.b - p.a), 3)}`,
  view: [-3.6, 6, -1, 5.6],
  draw(g, p) {
    const A = [p.a, curve(p.a)], B = [p.b, curve(p.b)], K = [p.b, A[1]], m = (B[1] - A[1]) / (B[0] - A[0] || 1e-9);
    g.axes(); g.plot(curve, -5, 6, { c: C.wh, w: 4, d: g.on(0) });
    g.label([-2.9, curve(-2.9)], 'y=f(x)', { at: 'w', dx: 16 });
    const line = (x) => A[1] + m * (x - A[0]);
    g.seg([-9, line(-9)], [12, line(12)], { c: C.or, w: 3, a: 0.8 * g.on(3) });
    g.seg(A, B, { c: C.or, w: 4, d: g.on(3) });
    g.seg(A, K, { c: C.te, w: 5, d: g.on(1) }); g.label(mix(A, K, 0.5), r`\Delta x=b-a`, { c: C.te, dy: B[1] >= A[1] ? -20 : 20, a: g.on(1) });
    g.seg(K, B, { c: C.pu, w: 5, d: g.on(2) }); g.label(mix(K, B, 0.5), r`\Delta y`, { c: C.pu, at: 'w', dx: 12, a: g.on(2) });
    if (g.on(4) > 0.01) for (let i = 1; i <= 6; i++) { const q = mix(A, B, i / 6), o = mix(A, B, (i - 1) / 6), e = g.on(4); g.path([o, [q[0], o[1]], q], { c: C.or, w: 2.5, a: e, d: e }); }
    for (const [q, n, c, k] of [[A, 'a', C.ye, 'a'], [B, 'b', C.bl, 'b']]) {
      g.seg([q[0], 0], q, { c, w: 2, dash: 6, a: 0.7 }); g.label([q[0], 0], n, { c, dy: -18 });
      g.handle(q, (x) => { p[k] = x; }, { c, a: g.on(0) });
    }
  },
  steps: [
    [r`(\ye{a},f(\ye{a}))\quad\text{and}\quad(\bl{b},f(\bl{b}))`, 'Pick two moments on the graph. We want one number for how fast the output changes between them.'],
    [r`\te{\Delta x}=\bl{b}-\ye{a}`, 'The run: how far the input moved. Subtract the start from the end.'],
    [r`\pu{\Delta y}=f(\bl{b})-f(\ye{a})`, 'The rise: how far the output moved. Keep the same order, end minus start.'],
    [r`\frac{\pu{\Delta y}}{\te{\Delta x}}=\frac{f(\bl{b})-f(\ye{a})}{\bl{b}-\ye{a}}`, 'Output change per one unit of input is a division. On the graph it is the slope of the secant line through both points.'],
    [r`f(\ye{a})+\frac{\Delta y}{\Delta x}(\bl{b}-\ye{a})=f(\ye{a})+\Delta y=f(\bl{b})`, 'Why call it the average? A steady climb at this one rate starts and ends exactly where the real curve does.'],
  ],
  memory: { title: 'Rise before you run', text: 'You rise out of bed before you run, so rise goes on top. And end minus start, both times: if b comes first above, b comes first below.' },
  checks: [() => { const a = R(-3, 0), b = R(1, 4), m = (curve(b) - curve(a)) / (b - a); return [curve(a) + m * (b - a), curve(b)]; }],
};

const S = (u) => (u * u * (3 - u)) / 2;
const transformations = {
  slug: 'transformations', name: 'Transformations of functions',
  tex: r`y=\bl{a}\,f\big(\ye{b}(x-\te{h})\big)+\pu{k}`,
  assume: r`$\bl{a}\neq0$ and $\ye{b}\neq0$.`,
  params: { a: [1.5, -2, 2, 0.25, 'a', 'bl'], b: [2, -3, 3, 0.25, 'b', 'ye'], h: [3, -4, 4, 0.5, 'h', 'te'], k: [-1.5, -3, 3, 0.5, 'k', 'pu'] },
  live: (p) => p.b === 0 || p.a === 0 ? r`\text{Zero would flatten the graph. Pick another value.}` : r`(2,2)\;\to\;\left(\tfrac{2}{${f(p.b)}}${fs(p.h)},\ ${f(p.a)}\cdot2${fs(p.k)}\right)=(${f(2 / p.b + p.h)},\ ${f(2 * p.a + p.k)})`,
  view: [-5, 7.5, -4.4, 4.4],
  draw(g, p) {
    const b = Math.abs(p.b) < 0.05 ? 0.05 : p.b;
    const ib = lerp(1, 1 / b, g.on(2)), h = p.h * g.on(3), a = lerp(1, p.a, g.on(4)), k = p.k * g.on(5);
    const M = (u) => [u * ib + h, a * S(u) + k], us = range(141, (i) => -1.05 + (4.45 * i) / 140);
    g.axes();
    g.path(us.map((u) => [u, S(u)]), { c: C.gy, w: 3, d: g.on(0), dash: g.on(2) > 0.01 ? 9 : 0 });
    g.label([-1.05, S(-1.05)], 'v=f(u)', { c: C.gy, dy: 18 });
    g.path(us.map(M), { c: C.wh, w: 5, a: Math.max(0.001, g.on(1)) });
    // the same handful of points, before and after
    for (const u of [-1, 0, 1, 2, 3]) { const q = M(u); if (u !== 2) { g.dot([u, S(u)], { c: C.gy, r: 4 }); g.dot(q, { c: C.wh, r: 5, a: g.on(1) }); } }
    const P0 = [2, S(2)], P1 = [2 * ib, 2], P2 = [2 * ib + h, 2], P3 = [2 * ib + h, 2 * a], P4 = M(2);
    g.arrow(P0, P1, { c: C.ye, a: g.on(2) }); g.arrow(P1, P2, { c: C.te, a: g.on(3) }); g.arrow(P2, P3, { c: C.bl, a: g.on(4) }); g.arrow(P3, P4, { c: C.pu, a: g.on(5) });
    g.dot(P0, { c: C.gy, r: 7 }); g.label(P0, '(u,v)', { c: C.wh, dy: 20, a: 1 - 0.4 * g.on(2) });
    g.dot(P4, { c: C.or, r: 9, a: g.on(1) }); g.label(P4, '(x,y)', { c: C.or, at: 'w', dx: 14, a: g.on(2) });
  },
  steps: [
    [r`v=f(u)`, 'Start with any graph and follow one point on it, $(u,v)$. If we know where every point goes, we know the new graph.'],
    [r`y=\bl{a}\,f(\underbrace{\ye{b}(x-\te{h})}_{\textstyle u})+\pu{k}`, r`In the new equation, $f$ receives $b(x-h)$. To get the old output $v$, that input must equal the old $u$.`],
    [r`u=\ye{b}(x-\te{h})\quad\text{so}\quad x-\te{h}=\frac{u}{\ye{b}}`, r`Solve for $x$ to see where the point lands. Horizontally, everything is divided by $b$. If $b>1$ the graph is squeezed, not stretched.`],
    [r`x=\frac{u}{\ye{b}}+\te{h}`, r`Add $h$. That is why $x-h$ moves the graph right: solving undoes the subtraction.`],
    [r`\bl{a}\,f(u)=\bl{a}v`, r`Outside of $f$ there is nothing to undo. The height is multiplied by $a$, just as it reads. A negative $a$ flips the graph over.`],
    [r`y=\bl{a}v+\pu{k}`, r`Then add $k$ to every height.`],
    [r`(u,v)\ \text{ moves to }\ \left(\frac{u}{\ye{b}}+\te{h},\;\bl{a}v+\pu{k}\right)`, 'One rule moves every point. Change the sliders and watch the same five points travel.'],
  ],
  memory: { made: true, title: 'Inside lies, outside tells the truth', text: 'Numbers inside the parentheses do the opposite of what they seem to say: minus moves right, times 2 squeezes. Numbers outside do exactly what they say.' },
  checks: [() => { const a = R(0.5, 2), b = R(0.5, 3), h = R(-3, 3), k = R(-3, 3), u = R(-1, 3), x = u / b + h; return [a * S(b * (x - h)) + k, a * S(u) + k]; }],
};

const evenOdd = {
  slug: 'even-odd-symmetry', name: 'Even and odd symmetry', kind: 'definition',
  tex: r`\begin{aligned}\bl{\text{even: }}&f(-x)=f(x)\\ \or{\text{odd: }}&f(-x)=-f(x)\end{aligned}`,
  assume: r`The rule must hold for every $x$ in the domain, and the domain must contain $-x$ whenever it contains $x$.`,
  params: { x: [1.4, 0.2, 2.2, 0.05, 'x', 'ye'], n: [4, 1, 7, 1, 'n', 'pu'] },
  live: (p) => r`(-${f(p.x)})^{${p.n}}=${f((-p.x) ** p.n)},\qquad ${f(p.x)}^{${p.n}}=${f(p.x ** p.n)}\quad(\text{${p.n % 2 ? 'odd' : 'even'}})`,
  view: [-4, 4, -2.9, 2.9],
  draw(g, p) {
    const E = (x) => x * x / 2.2, O = (x) => x ** 3 / 4.5, x = p.x, ev = 1 - g.on(3), od = g.during(3, 3), pw = g.during(4, 4), ex = g.on(5);
    g.axes();
    const pair = (F, c, a) => { if (a < 0.02) return; for (const s of [1, -1]) { const show = s > 0 ? 1 : g.on(1); g.seg([s * x, 0], [s * x, F(s * x)], { c: C.ye, w: 3, dash: 6, a: a * show }); g.dot([s * x, F(s * x)], { c: s > 0 ? C.ye : c, r: 8, a: a * show }); g.label([s * x, 0], s > 0 ? 'x' : '-x', { c: C.ye, dy: F(s * x) > 0 ? -18 : 18, a: a * show }); } };
    if (ev > 0.01) {
      g.plot(E, 0, 2.6, { c: C.bl, w: 5, a: ev, d: g.on(0) });
      const w = Math.cos(PI * g.on(2)); // fold the right half over the y-axis
      if (g.on(2) > 0) g.path(range(60, (i) => { const u = (2.6 * i) / 59; return [u * w, E(u)]; }), { c: C.bl, w: 5, a: ev });
      pair(E, C.bl, ev);
      g.seg([0, -3], [0, 3], { c: C.te, w: 3, a: ev * g.on(2) }); g.text([0, 2.75], 'fold line', { c: C.te, at: 'w', dx: 14, a: ev * g.on(2) });
    }
    if (od > 0.01) {
      g.plot(O, 0, 2.6, { c: C.or, w: 5, a: od });
      const th = PI * g.on(3); g.path(range(60, (i) => { const u = (2.6 * i) / 59; return rot([u, O(u)], th); }), { c: C.or, w: 5, a: od });
      pair(O, C.or, od); g.arc([0, 0], 0.5, 0, th, { c: C.te, w: 3, a: od }); g.text([0, 0], 'half turn', { c: C.te, at: 'e', dx: -14, dy: 62, a: od });
    }
    if (pw > 0.01) { const F = (u) => (u / 1.5) ** p.n; g.plot(F, -4, 4, { c: p.n % 2 ? C.or : C.bl, w: 5, a: pw }); pair(F, C.wh, pw); g.label([-3.9, 2.4], r`y=x^{${p.n}}\ \text{(scaled)}`, { at: 'w', c: C.pu, a: pw }); }
    if (ex > 0.01) {
      const F = (u) => Math.exp(u) / 3, e = (u) => (F(u) + F(-u)) / 2, o = (u) => (F(u) - F(-u)) / 2;
      g.plot(F, -4, 4, { c: C.wh, w: 5, a: ex }); g.plot(e, -4, 4, { c: C.bl, w: 4, a: ex }); g.plot(o, -4, 4, { c: C.or, w: 4, a: ex });
      g.seg([x, 0], [x, e(x)], { c: C.bl, w: 5, a: ex }); g.seg([x, e(x)], [x, F(x)], { c: C.or, w: 5, a: ex });
      g.label([-2.6, e(-2.6)], r`\text{even part}`, { c: C.bl, at: 'e', dx: -8, a: ex }); g.label([-1.6, o(-1.6)], r`\text{odd part}`, { c: C.or, at: 'w', dx: 16, a: ex }); g.dot([x, F(x)], { a: ex });
    }
    g.handle([x, 0], (q) => { p.x = Math.abs(q); }, { a: g.on(0) });
  },
  steps: [
    [r`(x,\,f(x))`, 'Take a point on the graph. Symmetry is a question about what happens on the other side of the y-axis.'],
    [r`(-x,\,f(-x))`, r`Its partner sits at the opposite input. Compare the two heights.`],
    [r`f(-x)=f(x)\quad\text{means }\bl{\text{even}}`, 'Equal heights at opposite inputs means the left half is the right half folded over the y-axis. We name this even.'],
    [r`f(-x)=-f(x)\quad\text{means }\or{\text{odd}}`, 'Opposite heights send $(x,y)$ to $(-x,-y)$, which is a half turn about the origin. We name this odd.'],
    [r`(-x)^{\pu{n}}=(-1)^{\pu{n}}x^{\pu{n}}=\begin{cases}\bl{x^n}&n\text{ even}\\ \or{-x^n}&n\text{ odd}\end{cases}`, r`Here is where the names come from. For a whole number $n$, pull $-1$ out of each of the $n$ factors: an even number of them cancels in pairs, an odd number leaves one behind.`],
    [r`f(x)=\bl{\frac{f(x)+f(-x)}{2}}+\or{\frac{f(x)-f(-x)}{2}}`, r`Most functions, like $e^x$, are neither. But every one is an even part plus an odd part. Swap $x$ with $-x$ in each fraction to check.`],
  ],
  memory: { made: true, title: 'Even folds, odd spins', text: 'Even: fold the paper on the y-axis and the halves match. Odd: spin the paper half a turn and nothing changes. For polynomials, look at the exponents: all even is even, all odd is odd. A constant counts as x to the 0, which is even.' },
  checks: [() => { const x = R(-2, 2), F = Math.exp; return [(F(x) + F(-x)) / 2 + (F(x) - F(-x)) / 2, F(x)]; }, () => { const x = R(0, 2), n = RI(1, 7); return [(-x) ** n, (-1) ** n * x ** n]; }],
};

const G = (x) => x / 2 + 1, F2 = (u) => u * u / 4;
const composition = {
  slug: 'composition', name: 'Composition of functions', kind: 'definition',
  tex: r`(\bl{f}\circ\ye{g})(x)=\bl{f}\big(\ye{g}(x)\big)`,
  assume: r`$x$ must be in the domain of $\ye{g}$, and $\ye{g}(x)$ must be in the domain of $\bl{f}$. The picture uses $\ye{g(x)=\tfrac12x+1}$ and $\bl{f(x)=\tfrac14x^2}$.`,
  params: { x: [4, -1.5, 4.4, 0.1, 'x', 'te'] },
  live: (p) => r`\ye{g}(${f(p.x)})=\ye{${f(G(p.x))}}\;\to\;\bl{f}(\ye{${f(G(p.x))}})=\bl{${f(F2(G(p.x)))}}`,
  view: [-2, 6.4, -0.8, 5.2],
  draw(g, p) {
    const x = p.x, u = G(x), y = F2(u), rev = g.on(5);
    g.axes();
    g.seg([-9, -9], [12, 12], { c: C.gy, w: 2, dash: 9, a: 0.4 + 0.6 * g.on(2) }); g.label([4.7, 4.7], 'y=x', { c: C.gy, at: 'w', dx: 16 });
    g.plot(G, -4, 9, { c: C.ye, w: 4, d: g.on(0) }); g.label([5.6, G(5.6)], 'g', { c: C.ye, dy: 18 });
    g.plot(F2, -4, 6, { c: C.bl, w: 4, d: g.on(0) }); g.label([4.35, F2(4.35)], 'f', { c: C.bl, dx: -16 });
    const a = 1 - rev;
    g.arrow([x, 0], [x, u], { c: C.ye, d: g.on(1), a }); g.arrow([x, u], [u, u], { c: C.gy, d: g.on(2), a }); g.arrow([u, u], [u, y], { c: C.bl, d: g.on(3), a }); g.arrow([u, y], [0, y], { c: C.te, d: g.on(3), a: a * 0.9 });
    g.label([x, u], 'g(x)', { c: C.ye, at: 'w', dx: 10, dy: 14, a: g.on(1) * a }); g.dot([u, y], { c: C.bl, a: g.on(3) * a }); g.label([0, y], 'f(g(x))', { c: C.te, at: 'e', dx: -12, a: g.on(3) * a });
    if (rev > 0.01) { const v = F2(x), z = G(v); g.arrow([x, 0], [x, v], { c: C.bl, a: rev }); g.arrow([x, v], [v, v], { c: C.gy, a: rev }); g.arrow([v, v], [v, z], { c: C.ye, a: rev }); g.arrow([v, z], [0, z], { c: C.re, a: rev }); g.label([0, z], 'g(f(x))', { c: C.re, at: 'e', dx: -12, dy: 6, a: rev }); g.arrow([0.6, y], [0, y], { c: C.te, a: rev }); g.label([0, y], 'f(g(x))', { c: C.te, at: 'e', dx: -12, dy: -6, a: rev }); }
    g.label([x, 0], 'x', { c: C.te, dy: -20 }); g.handle([x, 0], (q) => { p.x = q; }, { c: C.te, a: g.on(0) });
  },
  steps: [
    [r`x`, 'A function is a machine: one input, one output. Composition connects two machines, so the output of one feeds the other.'],
    [r`x\;\longrightarrow\;\ye{g}(x)`, r`The input meets $g$ first, because $g$ is the one touching $x$. Go up to the yellow graph.`],
    [r`\ye{g}(x)=\text{the new input}`, r`We need this height as a horizontal position. The line $y=x$ does that: go across to it, and height becomes input.`],
    [r`\ye{g}(x)\;\longrightarrow\;\bl{f}\big(\ye{g}(x)\big)`, r`Now read the blue graph at that input. This is the output of the whole chain.`],
    [r`(\bl{f}\circ\ye{g})(x)=\bl{f}\big(\ye{g}(x)\big)=\tfrac14\left(\ye{\tfrac12x+1}\right)^2`, r`We give the chain its own name. To compute it, replace every $x$ in $f$ with all of $g(x)$, inside parentheses.`],
    [r`\ye{g}\big(\bl{f}(x)\big)=\tfrac12\left(\bl{\tfrac14x^2}\right)+1\;\neq\;\bl{f}\big(\ye{g}(x)\big)`, 'Order matters. The red path runs the machines the other way and almost always lands somewhere else.'],
  ],
  memory: { title: 'f following g', text: 'Read the circle as “following”: f ∘ g is “f following g”. So g goes first, and f follows.' },
  checks: [() => { const x = R(-3, 4); return [F2(G(x)), 0.25 * (0.5 * x + 1) ** 2]; }, () => { const x = R(-3, 4); return [G(F2(x)), 0.125 * x * x + 1]; }],
};

const inverse = {
  slug: 'inverse-functions', name: 'Inverse functions',
  tex: r`f\big(\ye{f^{-1}}(x)\big)=x\qquad y=\ye{f^{-1}}(x)\ \text{ means }\ x=\bl{f}(y)`,
  assume: r`$\bl{f}$ must be one-to-one. The example $\bl{y=ax^2+c}$ is restricted to $x\ge0$ to make it so.`,
  params: { a: [0.5, 0.2, 1.5, 0.1, 'a', 'bl'], c: [1, -1, 2, 0.25, 'c', 'pu'], t: [1.8, 0.2, 2.6, 0.05, 'x', 'te'] },
  live: (p) => { const y = p.a * p.t ** 2 + p.c; return r`f(${f(p.t)})=${f(y)}\qquad f^{-1}(${f(y)})=\sqrt{\tfrac{${f(y)}${fs(-p.c)}}{${f(p.a)}}}=${f(p.t)}`; },
  view: [-1.6, 7, -1.5, 5],
  draw(g, p) {
    const F = (x) => p.a * x * x + p.c, P = [p.t, F(p.t)], Q = [P[1], P[0]], M = [(P[0] + P[1]) / 2, (P[0] + P[1]) / 2], us = range(120, (i) => (i / 119) * 4.5), s = g.on(1);
    g.axes(); g.seg([-9, -9], [12, 12], { c: C.gy, w: 2, dash: 9, a: g.on(1) }); g.label([4.5, 4.5], 'y=x', { c: C.gy, at: 'w', dx: 16, a: g.on(1) });
    g.path(us.map((u) => [u, F(u)]), { c: C.bl, w: 5, d: g.on(0) }); g.label([1, F(1)], 'f', { c: C.bl, dx: -14, dy: 18 });
    if (s > 0) g.path(us.map((u) => mix([u, F(u)], [F(u), u], s)), { c: C.ye, w: 5 });
    g.label([Math.max(F(2.1), 0.5), 2.1], 'f^{-1}', { c: C.ye, dy: -24, dx: 12, a: g.on(3) });
    g.dot(mix(P, Q, s), { c: C.ye, r: 8, a: s }); g.label(Q, r`(y,x)`, { c: C.ye, at: 'w', dx: 14, dy: -6, a: s });
    g.arrow([0, 0], [p.c, 0], { c: C.pu, w: 6, a: g.during(2, 3) }); g.label([p.c / 2, 0], 'c', { c: C.pu, dy: -18, a: g.during(2, 3) });
    g.seg(P, Q, { c: C.te, w: 3, a: g.on(4) }); g.dot(M, { c: C.te, a: g.on(4) }); g.square(M, P, [9, 9], { c: C.te, a: g.on(4) });
    g.path([[P[0], 0], P], { c: C.bl, w: 2, dash: 6, a: 0.7 }); g.label([P[0], 0], 'x', { c: C.te, dy: -18 }); g.label(P, '(x,y)', { c: C.bl, at: 'e', dx: -14, dy: 8 });
    const e = g.on(5); g.arrow([P[1], 0], Q, { c: C.ye, a: e }); g.arrow(Q, [Q[1], Q[1]], { c: C.gy, a: e }); g.arrow([Q[1], Q[1]], P, { c: C.bl, a: e }); g.label([P[1], 0], r`\text{in}`, { c: C.ye, dy: -18, a: e }); g.arrow(P, [0, P[1]], { c: C.bl, a: e }); g.label([0, P[1]], r`\text{out}`, { c: C.bl, at: 'e', dx: -10, a: e });
    g.handle(P, (x) => { p.t = x; }, { c: C.te, a: g.on(0) });
  },
  steps: [
    [r`y=\bl{a}x^2+\pu{c},\qquad x\ge0`, r`$f$ takes $x$ to $y$. The inverse must take $y$ back to $x$. That only works if each $y$ came from one $x$, so we keep only $x\ge0$.`],
    [r`x=\bl{a}y^2+\pu{c}`, r`Swap the roles: every point $(x,y)$ becomes $(y,x)$. This already is the inverse, just not solved for $y$ yet.`],
    [r`x-\pu{c}=\bl{a}y^2`, r`Undo the last thing $f$ did first. It added $c$ last, so subtract $c$ first.`],
    [r`y=\sqrt{\frac{x-\pu{c}}{\bl{a}}}=\ye{f^{-1}}(x)`, r`Divide by $a$, then take the square root. We choose the nonnegative root because the original $x$ was at least 0. With $a>0$, the domain of $f^{-1}$ is $x\ge c$, which is the range of $f$.`],
    [r`\text{midpoint}=\left(\frac{x+y}{2},\frac{x+y}{2}\right),\qquad\text{slope}=\frac{x-y}{y-x}=-1`, r`Why the graphs mirror each other: the segment from $(x,y)$ to $(y,x)$ is centered on $y=x$ and perpendicular to it. That is a reflection.`],
    [r`f\big(\ye{f^{-1}}(x)\big)=\bl{a}\left(\sqrt{\frac{x-\pu{c}}{\bl{a}}}\right)^2+\pu{c}=(x-\pu{c})+\pu{c}=x`, 'Check: one undoes the other, so you get back what you put in. Follow the arrows from in to out.'],
  ],
  memory: { title: 'Socks and shoes', text: 'Morning: socks, then shoes. Night: shoes off first, then socks. To invert a function, undo the last step first. The same rule gives the inverse of f ∘ g: it is g⁻¹ ∘ f⁻¹.' },
  checks: [() => { const a = R(0.2, 2), c = R(-2, 2), x = c + R(0.1, 9); return [a * Math.sqrt((x - c) / a) ** 2 + c, x]; }],
};

export default { n: 1, name: 'Functions', blurb: 'What functions do, and how to move, chain and undo them.', formulas: [averageRate, transformations, evenOdd, composition, inverse] };
