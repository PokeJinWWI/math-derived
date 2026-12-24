import { r, C, f, fp, lerp, mix, range, R, RI, clamp } from '../kit.js';

const compound = {
  slug: 'compound-interest', name: 'Compound interest',
  tex: r`A=\bl{P}\left(1+\frac{\ye{r}}{\te{n}}\right)^{\te{n}\pu{t}}`,
  assume: r`Interest is added $\te{n}$ times a year at yearly rate $\ye{r}$, and nothing is deposited or withdrawn. The rate slider goes unrealistically high so you can see the growth.`,
  params: { P: [100, 50, 150, 10, 'P', 'bl'], r: [0.4, 0.05, 0.6, 0.05, 'r', 'ye'], n: [2, 1, 4, 1, 'n', 'te'], t: [3, 1, 4, 1, 't', 'pu'] },
  live: (p) => r`A=${f(p.P)}\left(1+\tfrac{${f(p.r)}}{${p.n}}\right)^{${p.n}\cdot${p.t}}\approx ${f(p.P * (1 + p.r / p.n) ** (p.n * p.t))}`,
  view: (p) => [-0.7, p.n * p.t + 1.2, -0.13, 1.16], stretch: true,
  draw(g, p) {
    const N = p.n * p.t, q = 1 + p.r / p.n, max = p.P * q ** N, H = (k) => (p.P * q ** k) / max;
    g.seg([-0.6, 0], [N + 1.1, 0], { c: C.gy, w: 2 });
    for (let k = 0; k <= N; k++) {
      const s = k === 0 ? g.on(0) : k === 1 ? g.on(1) : k === 2 ? g.on(2) : clamp(g.on(3) * (N - 1) - (k - 3));
      if (s < 0.01) continue;
      const base = k ? H(k - 1) : H(0);
      g.rect(k + 0.1, 0, 0.8, base * (k ? 1 : s), { c: C.bl, fill: 0.4, w: 2, a: s });
      if (k) { g.rect(k + 0.1, base, 0.8, (H(k) - base) * s, { c: C.ye, fill: 0.65, w: 2, a: s }); if (k < 3) g.seg([k - 0.1, base], [k + 0.1, base], { c: C.gy, w: 2, a: s }); }
      if (N <= 12 || k % 2 === 0) g.label([k + 0.5, 0], `${k}`, { c: C.gy, dy: -14, a: s, size: 0.8 });
      if (k === 0) g.label([0.5, H(0)], 'P', { c: C.bl, dy: 16, a: s });
      if (k === 1) g.label([1.5, H(1)], r`+\,P\tfrac rn`, { c: C.ye, dy: 24, a: s * (1 - g.on(2)) });
      if (k === 2) g.label([2.5, H(2)], r`\times\left(1+\tfrac rn\right)`, { c: C.ye, dy: 24, a: s * (1 - g.on(3)) });
    }
    g.text([(N + 1) / 2, 0], 'number of times interest was added', { c: C.gy, dy: -36, size: 0.85 });
    if (g.on(4) > 0.01) { for (let y = 0; y < p.t; y++) { const a = g.on(4); g.seg([y * p.n + 1.05, 1.08], [(y + 1) * p.n + 0.95, 1.08], { c: C.pu, w: 4, a }); g.text([y * p.n + 1 + p.n / 2, 1.08], `year ${y + 1}`, { c: C.pu, dy: 15, a, size: 0.85 }); } g.label([N + 0.5, 1], 'A', { dy: 14, a: g.on(4) * (N < 3 ? 0 : 0) }); }
  },
  steps: [
    [r`A_0=\bl{P}`, r`Start with the principal, $P$.`],
    [r`A_1=\bl{P}+\bl{P}\cdot\frac{\ye{r}}{\te{n}}=\bl{P}\left(1+\frac{\ye{r}}{\te{n}}\right)`, r`One period is $\frac1n$ of a year, so it earns $\frac rn$ of the balance. Factor out $P$: adding interest is the same as multiplying.`],
    [r`A_2=A_1\left(1+\frac{\ye{r}}{\te{n}}\right)=\bl{P}\left(1+\frac{\ye{r}}{\te{n}}\right)^2`, r`The next period multiplies by the same number again. Now the interest earns interest, so the yellow piece is taller.`],
    [r`A_k=\bl{P}\left(1+\frac{\ye{r}}{\te{n}}\right)^k`, r`After $k$ periods we have multiplied $k$ times.`],
    [r`A=\bl{P}\left(1+\frac{\ye{r}}{\te{n}}\right)^{\te{n}\pu{t}}`, r`In $t$ years there are $k=nt$ periods.`],
  ],
  memory: { made: true, title: 'Rate splits, count multiplies', text: r`Compounding $n$ times a year splits the rate ($r$ over $n$) and multiplies the count ($n$ times $t$). The $n$ always appears twice: once dividing, once multiplying.` },
  checks: [() => { const P = 100, q = R(0.01, 0.5), n = RI(1, 12), t = RI(1, 5); let A = P; for (let i = 0; i < n * t; i++) A += (A * q) / n; return [A, P * (1 + q / n) ** (n * t)]; }],
};

const continuous = {
  slug: 'continuous-growth', name: 'e and continuous growth',
  tex: r`A=\bl{P}e^{\ye{r}\pu{t}},\qquad e=\lim_{m\to\infty}\left(1+\frac1m\right)^m`,
  assume: r`We take that limit as the definition of $e$. That the limit exists is proved in calculus. Here $\ye{r}>0$.`,
  params: { n: [1, 1, 24, 1, 'n', 'te'], r: [1, 0.3, 1.2, 0.1, 'r', 'ye'] },
  live: (p) => r`t=2:\quad\left(1+\tfrac{${f(p.r)}}{${p.n}}\right)^{${2 * p.n}}\approx ${f((1 + p.r / p.n) ** (2 * p.n), 3)}\qquad e^{${f(2 * p.r)}}\approx ${f(Math.exp(2 * p.r), 3)}`,
  view: (p) => [-0.18, 2.35, -0.1 * Math.exp(2 * p.r), Math.exp(2 * p.r) * 1.05], stretch: true,
  draw(g, p) {
    const grow = g.on(3), n = Math.max(1, Math.round(lerp(p.n, 60, grow * (1 - g.on(4)) ))), M = Math.exp(2 * p.r);
    g.axes({ x: 't', y: 'A', step: 0.5, stepY: M > 5 ? 2 : 1 });
    const st = (k) => { const pts = [[0, 1]]; for (let i = 1; i <= 2 * k; i++) { const v = (1 + p.r / k) ** (i - 1); pts.push([i / k, v], [i / k, v * (1 + p.r / k)]); } return pts; };
    if (g.on(1) > 0.01) for (const [k, c] of [[1, C.gy], [2, C.gy], [4, C.gy]]) if (k < n) g.path(st(k), { c, w: 2, a: 0.6 * g.on(1) });
    g.path(st(n), { c: C.te, w: 4, d: g.on(0) });
    g.plot((t) => Math.exp(p.r * t), 0, 2, { c: C.or, w: 5, a: g.on(3), d: g.on(3) });
    g.label([2, M], r`e^{rt}`, { c: C.or, at: 'e', dx: -14, dy: 4, a: g.on(3) });
    g.label([2, (1 + p.r / n) ** (2 * n)], `n=${n}`, { c: C.te, dy: -26, at: 'e', dx: -6 });
    g.label([0, 1], 'P', { c: C.bl, at: 'e', dx: -8 }); g.dot([0, 1], { c: C.bl, r: 7 });
    if (g.on(2) > 0.01) { const a = g.during(2, 3); [1, 2, 10, 100, 1000].forEach((m, i) => g.label([0.12, M * (0.95 - i * 0.085)], r`m=${m}:\ \left(1+\tfrac1m\right)^m=${f((1 + 1 / m) ** m, 3)}`, { at: 'w', c: C.wh, a, size: 0.85 })); }
  },
  steps: [
    [r`A=\bl{P}\left(1+\frac{\ye{r}}{\te{n}}\right)^{\te{n}\pu{t}}`, r`Start from compound interest. What if interest is added every second, or every instant? Slide $n$ up and the stairs get finer.`],
    [r`m=\frac{\te{n}}{\ye{r}}\quad\text{so}\quad\frac{\ye{r}}{\te{n}}=\frac1m,\quad \te{n}=m\ye{r}`, r`Rename things so that only one quantity grows. As $n\to\infty$, so does $m$.`],
    [r`A=\bl{P}\left(1+\frac1m\right)^{m\ye{r}\pu{t}}=\bl{P}\left[\left(1+\frac1m\right)^m\right]^{\ye{r}\pu{t}}`, r`Substitute, then use $x^{uv}=(x^u)^v$. The bracket no longer depends on $P$, $r$ or $t$.`],
    [r`\lim_{m\to\infty}\left(1+\frac1m\right)^m=e\approx2.718`, r`The table settles on one number. More compounding helps less and less, and it stops at $e$. The stairs become the smooth orange curve.`],
    [r`A=\bl{P}e^{\ye{r}\pu{t}}`, r`Take the limit as $m\to\infty$. Only the bracket changes and it settles on $e$. The exponent $rt$ stays the same. So $e$ is the growth factor for 100% growth, compounded continuously, for one unit of time.`],
  ],
  memory: { title: 'PERT, and Andrew Jackson', text: r`Say $Pe^{rt}$ as “Pert”. For the digits of $e$: 2.7, then 1828 twice (the year Andrew Jackson was elected president), then 45, 90, 45, the angles of a right isosceles triangle.`, tex: r`e\approx2.7\;\bl{1828}\;\bl{1828}\;\ye{45}\;\ye{90}\;\ye{45}` },
  checks: [() => { const q = R(0.1, 1), t = R(0.5, 3), n = 1e7; return [(1 + q / n) ** (n * t), Math.exp(q * t)]; }, () => [2.718281828459045, Math.E]],
};

// ---- logarithms on a slide rule: distance from 1 is the logarithm
const L = Math.log10;
const ruler = (g, y, x0, top, a, max = 100, c = C.gy) => {
  g.seg([x0, y], [x0 + L(max), y], { c, w: 2.5, a });
  for (let d = 1; d <= max; d = +(d + (d < 10 ? (d < 5 ? 0.5 : 1) : d < 30 ? 1 : 5)).toFixed(1)) {
    const big = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30, 40, 60, 100].includes(d), x = x0 + L(d);
    g.seg([x, y], [x, y + top * (big ? 0.075 : 0.04)], { c, w: big ? 2.2 : 1.2, a: a * (big ? 1 : 0.6) });
    if (big) g.label([x, y + top * 0.075], `${d}`, { c, dy: top * 13, a, size: 0.78 });
  }
};
const slide = { view: [-0.08, 2.06, -0.62, 0.75] };

const productRule = {
  slug: 'log-product-rule', name: 'Log product rule',
  tex: r`\log_b(\bl{M}\ye{N})=\log_b\bl{M}+\log_b\ye{N}`,
  assume: r`$b>0$, $b\neq1$, $\bl{M}>0$, $\ye{N}>0$.`,
  params: { M: [3, 1.5, 10, 0.5, 'M', 'bl'], N: [8, 1.5, 10, 0.5, 'N', 'ye'] },
  live: (p) => r`\log ${f(p.M)}+\log ${f(p.N)}=${f(L(p.M), 3)}+${f(L(p.N), 3)}=${f(L(p.M) + L(p.N), 3)}=\log ${f(p.M * p.N)}`,
  ...slide,
  draw(g, p) {
    const m = L(p.M), n = L(p.N), s = g.on(2);
    g.text([0, -0.52], 'Each number sits at a distance from 1 equal to its logarithm.', { c: C.gy, at: 'w', size: 0.85 });
    ruler(g, 0, 0, -1, g.on(0));
    g.arrow([0, 0.12], [m, 0.12], { c: C.bl, w: 6, d: g.on(0) }); g.label([m / 2, 0.12], r`x=\log_bM`, { c: C.bl, dy: 20 });
    const y = lerp(0.4, 0.12, s), x = m * s;
    g.arrow([x, y], [x + n, y], { c: C.ye, w: 6, d: g.on(0) }); g.label([x + n / 2, y], r`y=\log_bN`, { c: C.ye, dy: 20 });
    g.seg([m, 0.12], [m, 0], { c: C.bl, w: 2, dash: 5 }); g.dot([m, 0], { c: C.bl, r: 7 }); g.label([m, 0], g.on(1) > 0.5 ? 'M=b^x' : 'M', { c: C.bl, dy: -52, dx: g.on(1) > 0.5 ? -14 : 0 });
    g.dot([n, 0], { c: C.ye, r: 7, a: 1 - s }); g.seg([n, 0.4], [n, 0], { c: C.ye, w: 2, dash: 5, a: 1 - s }); g.label([n, 0], g.on(1) > 0.5 ? 'N=b^y' : 'N', { c: C.ye, dy: -52, dx: g.on(1) > 0.5 ? 18 : 0, a: 1 - s });
    g.seg([m + n, 0.12], [m + n, 0], { c: C.te, w: 2.5, dash: 5, a: s }); g.dot([m + n, 0], { c: C.te, r: 10, a: s }); g.label([m + n, 0], r`MN=${f(p.M * p.N)}`, { c: C.te, dy: -54, a: s });
    const e = g.on(3); g.seg([0, 0.5], [m + n, 0.5], { c: C.te, w: 6, d: e, a: e }); g.label([(m + n) / 2, 0.5], r`\log_b(MN)`, { c: C.te, dy: 22, a: e });
  },
  steps: [
    [r`\bl{x=\log_bM},\qquad\ye{y=\log_bN}`, r`Give the two logs names. A log answers a question: what exponent on $b$ gives this number?`],
    [r`\bl{M}=b^{\bl{x}},\qquad\ye{N}=b^{\ye{y}}`, r`Rewrite both as exponentials. This is just what the names mean.`],
    [r`\bl{M}\ye{N}=b^{\bl{x}}\,b^{\ye{y}}=b^{\bl{x}+\ye{y}}`, r`Multiplying powers of the same base adds the exponents. On the ruler, put the arrows end to end: they land on the product.`],
    [r`\log_b(\bl{M}\ye{N})=\bl{x}+\ye{y}=\log_b\bl{M}+\log_b\ye{N}`, r`Read the last line as a logarithm: the exponent that gives $MN$ is $x+y$. This is how a slide rule multiplies by adding lengths.`],
  ],
  memory: { made: true, title: 'Logs are one level down', text: r`Logs turn each operation into the next easier one: multiply becomes add, divide becomes subtract, power becomes multiply. Warning: there is no rule for the log of a sum.`, tex: r`\times\to+\qquad\div\to-\qquad x^p\to p\,\times` },
  checks: [() => { const M = R(0.1, 20), N = R(0.1, 20), b = R(1.5, 9), l = (x) => Math.log(x) / Math.log(b); return [l(M * N), l(M) + l(N)]; }],
};

const quotientRule = {
  slug: 'log-quotient-rule', name: 'Log quotient rule',
  tex: r`\log_b\frac{\bl{M}}{\ye{N}}=\log_b\bl{M}-\log_b\ye{N}`,
  assume: r`$b>0$, $b\neq1$, $\bl{M}>0$, $\ye{N}>0$.`,
  params: { M: [40, 10, 90, 5, 'M', 'bl'], N: [5, 1.5, 10, 0.5, 'N', 'ye'] },
  live: (p) => r`\log ${f(p.M)}-\log ${f(p.N)}=${f(L(p.M), 3)}-${f(L(p.N), 3)}=${f(L(p.M / p.N), 3)}=\log ${f(p.M / p.N)}`,
  ...slide,
  draw(g, p) {
    const m = L(p.M), n = L(p.N), s = g.on(2);
    g.text([0, -0.52], 'Dividing walks backward along the same ruler.', { c: C.gy, at: 'w', size: 0.85 });
    ruler(g, 0, 0, -1, g.on(0));
    g.arrow([0, 0.12], [m, 0.12], { c: C.bl, w: 6, d: g.on(0) }); g.label([m / 2, 0.12], r`x=\log_bM`, { c: C.bl, dy: 20, a: 1 - 0.5 * s });
    const y = lerp(0.4, 0.27, s), tail = lerp(0, m, s), head = lerp(n, m - n, s);
    g.arrow([tail, y], [head, y], { c: C.ye, w: 6, d: g.on(0) }); g.label([(tail + head) / 2, y], r`y=\log_bN`, { c: C.ye, dy: 20 });
    g.seg([m, 0.12], [m, 0], { c: C.bl, w: 2, dash: 5 }); g.dot([m, 0], { c: C.bl, r: 7 }); g.label([m, 0], g.on(1) > 0.5 ? 'M=b^x' : 'M', { c: C.bl, dy: -52, dx: g.on(1) > 0.5 ? -14 : 0 });
    g.seg([m - n, y], [m - n, 0], { c: C.te, w: 2.5, dash: 5, a: s }); g.dot([m - n, 0], { c: C.te, r: 10, a: s }); g.label([m - n, 0], r`\tfrac MN=${f(p.M / p.N)}`, { c: C.te, dy: -58, a: s });
    const e = g.on(3); g.seg([0, 0.55], [m - n, 0.55], { c: C.te, w: 6, d: e, a: e }); g.label([(m - n) / 2, 0.55], r`\log_b\tfrac MN`, { c: C.te, dy: 26, a: e });
  },
  steps: [
    [r`\bl{x=\log_bM},\qquad\ye{y=\log_bN}`, 'Name both logs.'],
    [r`\bl{M}=b^{\bl{x}},\qquad\ye{N}=b^{\ye{y}}`, 'Rewrite them as exponentials.'],
    [r`\frac{\bl{M}}{\ye{N}}=\frac{b^{\bl{x}}}{b^{\ye{y}}}=b^{\bl{x}-\ye{y}}`, r`Dividing powers of the same base subtracts the exponents. On the ruler, start at $M$ and walk back by the yellow length.`],
    [r`\log_b\frac{\bl{M}}{\ye{N}}=\bl{x}-\ye{y}=\log_b\bl{M}-\log_b\ye{N}`, r`Read it as a log. With $M=1$ it says $\log_b\frac1N=-\log_bN$, because $\log_b1=0$.`],
  ],
  memory: { made: true, title: 'Top stays, bottom takes away', text: r`Everything from the top of the fraction gets a plus. Everything from the bottom gets a minus. This also works when there are several factors.`, tex: r`\log\frac{\bl{A\,B}}{\ye{C\,D}}=\bl{\log A+\log B}\ye{-\log C-\log D}` },
  checks: [() => { const M = R(0.1, 20), N = R(0.1, 20), b = R(1.5, 9), l = (x) => Math.log(x) / Math.log(b); return [l(M / N), l(M) - l(N)]; }],
};

const powerRule = {
  slug: 'log-power-rule', name: 'Log power rule',
  tex: r`\log_b\left(\bl{M}^{\ye{p}}\right)=\ye{p}\,\log_b\bl{M}`,
  assume: r`$b>0$, $b\neq1$, $\bl{M}>0$. The exponent $\ye{p}$ can be any real number.`,
  params: { M: [3, 1.5, 4, 0.5, 'M', 'bl'], p: [3, 0.5, 3, 0.5, 'p', 'ye'] },
  live: (p) => r`\log\left(${f(p.M)}^{${f(p.p)}}\right)=\log ${f(p.M ** p.p)}=${f(L(p.M ** p.p), 3)}\qquad ${f(p.p)}\log ${f(p.M)}=${f(p.p * L(p.M), 3)}`,
  ...slide,
  draw(g, p) {
    const m = L(p.M), e = g.on(2), N = Math.ceil(p.p);
    g.text([0, -0.52], 'Repeat the same step: each copy multiplies by M again.', { c: C.gy, at: 'w', size: 0.85 });
    ruler(g, 0, 0, -1, g.on(0));
    for (let i = 0; i < N; i++) { const k = Math.min(1, p.p - i), s = i ? Math.min(1, Math.max(0, e * (N - 1) - (i - 1))) : 1; if (s < 0.01) continue; g.arrow([i * m, 0.12], [(i + k) * m, 0.12], { c: i % 2 ? C.te : C.bl, w: 6, d: i ? s : g.on(0) }); if (i || p.p >= 1 || e < 0.5) g.label([(i + k / 2) * m, 0.12], k === 1 ? r`x` : r`${f(k)}x`, { c: i % 2 ? C.te : C.bl, dy: 20, a: s }); g.dot([(i + k) * m, 0], { c: C.gy, r: 5, a: s }); }
    g.dot([m, 0], { c: C.bl, r: 7 }); g.label([m, 0], g.on(1) > 0.5 ? 'M=b^x' : 'M', { c: C.bl, dy: -52, dx: g.on(1) > 0.5 ? -14 : 0 });
    g.seg([p.p * m, 0.12], [p.p * m, 0], { c: C.ye, w: 2.5, dash: 5, a: e }); g.dot([p.p * m, 0], { c: C.ye, r: 10, a: e }); g.label([p.p * m, 0], r`M^{${f(p.p)}}=${f(p.M ** p.p)}`, { c: C.ye, dy: -82, a: e });
    const z = g.on(3); g.seg([0, 0.45], [p.p * m, 0.45], { c: C.ye, w: 6, d: z, a: z }); g.label([(p.p * m) / 2, 0.45], r`p\cdot x=p\log_bM`, { c: C.ye, dy: 22, a: z });
  },
  steps: [
    [r`\bl{x=\log_bM}`, 'Name the log.'],
    [r`\bl{M}=b^{\bl{x}}`, 'Rewrite it as an exponential.'],
    [r`\bl{M}^{\ye{p}}=\left(b^{\bl{x}}\right)^{\ye{p}}=b^{\ye{p}\bl{x}}`, r`Raise both sides to the power $p$. A power of a power multiplies the exponents. On the ruler, take the same step $p$ times.`],
    [r`\log_b\left(\bl{M}^{\ye{p}}\right)=\ye{p}\,\bl{x}=\ye{p}\log_b\bl{M}`, r`Read it as a log. This is the tool that brings a variable down from an exponent so you can solve for it.`],
  ],
  memory: { made: true, title: 'The exponent jumps down in front', text: r`Picture $p$ sitting up high as an exponent. The log makes it jump down and land in front. It only works when the exponent covers the whole inside: $\log(M^p)$, not $(\log M)^p$.` },
  checks: [() => { const M = R(0.1, 20), p = R(-3, 3), b = R(1.5, 9), l = (x) => Math.log(x) / Math.log(b); return [l(M ** p), p * l(M)]; }],
};

const changeBase = {
  slug: 'change-of-base', name: 'Change of base',
  tex: r`\log_{\ye{b}}\bl{x}=\frac{\ln\bl{x}}{\ln\ye{b}}`,
  assume: r`$\bl{x}>0$, $\ye{b}>0$, $\ye{b}\neq1$. Any other base works in place of $\ln$.`,
  params: { x: [32, 2, 90, 1, 'x', 'bl'], b: [2, 1.5, 10, 0.5, 'b', 'ye'] },
  live: (p) => r`\log_{${f(p.b)}}${f(p.x)}=\frac{\ln ${f(p.x)}}{\ln ${f(p.b)}}=\frac{${f(Math.log(p.x), 3)}}{${f(Math.log(p.b), 3)}}\approx ${f(Math.log(p.x) / Math.log(p.b), 3)}`,
  ...slide,
  draw(g, p) {
    const m = L(p.x), n = L(p.b), y = m / n, N = Math.min(40, Math.ceil(y - 1e-9)), e = g.on(3);
    g.text([0, -0.52], 'How many yellow steps does it take to reach x?', { c: C.gy, at: 'w', size: 0.85 });
    ruler(g, 0, 0, -1, g.on(0));
    g.dot([m, 0], { c: C.bl, r: 9 }); g.label([m, 0], r`x=${f(p.x)}`, { c: C.bl, dy: -52 });
    g.dot([n, 0], { c: C.ye, r: 7 }); g.label([n, 0], r`b`, { c: C.ye, dy: -52 });
    g.seg([0, 0.42], [m, 0.42], { c: C.bl, w: 6, d: g.on(2), a: g.on(2) }); g.label([m / 2, 0.42], r`\ln x`, { c: C.bl, dy: 20, a: g.on(2) });
    for (let i = 0; i < N; i++) { const k = Math.min(1, y - i), s = i ? Math.min(1, Math.max(0, e * N - i + 1)) : g.on(1); if (s > 0.01) g.arrow([i * n, 0.12], [(i + k) * n, 0.12], { c: i % 2 ? C.or : C.ye, w: 6, d: s, head: 12 }); }
    g.label([n / 2, 0.12], r`\ln b`, { c: C.ye, dy: 20, a: g.on(2) });
    g.label([m, 0.12], r`y=${f(y, 3)}\text{ steps}`, { c: C.te, at: 'w', dx: 14, a: g.on(4) });
  },
  steps: [
    [r`y=\log_{\ye{b}}\bl{x}`, r`Name what we want. Most calculators have $\ln$ and $\log$, but not every base $b$.`],
    [r`\ye{b}^{\,y}=\bl{x}`, r`Rewrite as an exponential: $y$ is how many times we multiply by $b$ to reach $x$.`],
    [r`\ln\left(\ye{b}^{\,y}\right)=\ln\bl{x}`, r`Equal positive numbers have equal logs, so take $\ln$ of both sides.`],
    [r`y\ln\ye{b}=\ln\bl{x}`, r`Use the power rule to bring $y$ down. On the ruler: $y$ yellow steps cover the blue length.`],
    [r`y=\frac{\ln\bl{x}}{\ln\ye{b}}`, r`Divide by $\ln b$, which is not 0 because $b\neq1$. It is a length divided by a step size, so the ruler you measure with does not matter.`],
  ],
  memory: { title: 'The base goes to the basement', text: r`In $\log_bx$ the base is already written lower. Keep it low: $b$ goes to the bottom of the fraction and $x$ stays on top.` },
  checks: [() => { const x = R(0.1, 90), b = R(1.2, 10), y = Math.log(x) / Math.log(b); return [b ** y, x]; }],
};

export default { n: 3, name: 'Exponential and logarithmic functions', short: 'Exponentials', blurb: 'Growth by multiplying, and the ruler that turns it into adding.', formulas: [compound, continuous, productRule, quotientRule, powerRule, changeBase] };
