import { r, C, f, fp, fs, lerp, mix, range, R, RI, clamp, choose, PI } from '../kit.js';

const arithTerm = {
  slug: 'arithmetic-term', name: 'Arithmetic sequence: nth term',
  tex: r`a_{\pu n}=\bl{a_1}+(\pu n-1)\,\ye d`,
  assume: r`Each term is the previous term plus the same number $\ye d$.`,
  params: { a: [2, 0.5, 4, 0.5, 'a_1', 'bl'], d: [1, 0, 1.5, 0.25, 'd', 'ye'], n: [6, 2, 9, 1, 'n', 'pu'] },
  live: (p) => r`a_{${p.n}}=${f(p.a)}+(${p.n}-1)(${f(p.d)})=${f(p.a + (p.n - 1) * p.d)}`,
  view: (p) => [-0.6, p.n + 1.4, -0.12 * (p.a + (p.n - 1) * p.d + 2), (p.a + (p.n - 1) * p.d) * 1.12 + 0.8], stretch: true,
  draw(g, p) {
    const A = (k) => p.a + (k - 1) * p.d;
    g.seg([0, 0], [p.n + 1.2, 0], { c: C.gy, w: 2 });
    for (let k = 1; k <= p.n; k++) {
      const s = k === 1 ? 1 : k === 2 ? g.on(1) : k === 3 ? g.on(2) : clamp(g.on(3) * (p.n - 2) - (k - 4)); if (s < 0.01) continue;
      g.rect(k - 0.4, 0, 0.8, p.a, { c: C.bl, fill: 0.4, w: 2, a: s }); for (let j = 1; j < k; j++) if (p.d) g.rect(k - 0.4, p.a + (j - 1) * p.d, 0.8, p.d * (j === k - 1 ? s : 1), { c: C.ye, fill: 0.45, w: 2, a: s });
      g.label([k, 0], `a_{${k}}`, { c: k === p.n ? C.pu : C.gy, dy: -18, a: s }); g.label([k, A(k)], f(A(k)), { dy: 15, a: s });
      if (k > 1 && k < 4 && p.d) g.label([k + 0.4, A(k) - p.d / 2], '+d', { c: C.ye, at: 'w', dx: 5, a: s * (1 - g.on(k)) });
    }
    const e = g.on(4); g.seg([1, p.a], [p.n, A(p.n)], { c: C.or, w: 4, a: e, d: e }); g.label([p.n + 0.45, p.a / 2], 'a_1', { c: C.bl, at: 'w', dx: 6, a: e }); g.label([p.n + 0.45, (p.a + A(p.n)) / 2], r`(n-1)d`, { c: C.ye, at: 'w', dx: 6, a: e * (p.d ? 1 : 0) });
  },
  steps: [
    [r`a_1=\bl{a_1}+0\cdot\ye d`, 'The first term is where we start. No steps taken yet.'],
    [r`a_2=\bl{a_1}+\ye d`, 'The second term is one step up.'],
    [r`a_3=(\bl{a_1}+\ye d)+\ye d=\bl{a_1}+2\ye d`, 'The third term is two steps up. The number of steps is one less than the position.'],
    [r`a_{k+1}=a_k+\ye d=\big(\bl{a_1}+(k-1)\ye d\big)+\ye d=\bl{a_1}+k\ye d`, r`Does the pattern hold forever? It is true for $k=1$. If it is true for term $k$, adding one more $d$ makes it true for term $k+1$. So it is true for every term.`],
    [r`a_{\pu n}=\bl{a_1}+(\pu n-1)\ye d`, r`From term 1 to term $n$ there are $n-1$ gaps. The tops of the columns lie on a line with slope $d$: an arithmetic sequence is a linear function on whole numbers.`],
  ],
  memory: { made: true, title: 'Fence posts and gaps', text: r`With $n$ fence posts there are $n-1$ gaps between them. Terms are posts, and each gap adds $d$. That is where the $-1$ comes from.` },
  checks: [() => { const a = R(-5, 5), d = R(-3, 3), n = RI(1, 30); let t = a; for (let i = 1; i < n; i++) t += d; return [t, a + (n - 1) * d]; }],
};

const arithSum = {
  slug: 'arithmetic-sum', name: 'Arithmetic series: sum',
  tex: r`S_{\pu n}=\frac{\pu n}{2}\,(\bl{a_1}+\te{a_n})`,
  assume: r`The terms form an arithmetic sequence with common difference $d$.`,
  params: { a: [1, 0.5, 4, 0.5, 'a_1', 'bl'], d: [1, 0, 1.5, 0.25, 'd', 'ye'], n: [6, 2, 10, 1, 'n', 'pu'] },
  live: (p) => { const L = p.a + (p.n - 1) * p.d; return r`S_{${p.n}}=\tfrac{${p.n}}{2}(${f(p.a)}+${f(L)})=${f((p.n * (p.a + L)) / 2)}`; },
  view: (p, on) => { const T = 2 * p.a + (p.n - 1) * p.d; return [-1.4, p.n + 1.6, -T * 0.16, T * lerp(1.22, 2.1, on(1) * (1 - on(2)))]; }, stretch: true,
  draw(g, p) {
    const A = (k) => p.a + (k - 1) * p.d, T = A(1) + A(p.n), e = g.on(1), m = g.on(2), b = g.on(3);
    for (let k = 1; k <= p.n; k++) {
      g.rect(k - 1, 0, 0.94, A(k), { c: C.bl, fill: 0.4, w: 2, a: g.on(0) }); g.label([k - 0.53, 0], `a_{${k}}`, { c: C.bl, dy: -16, size: 0.85, a: p.n > 8 && k % 2 === 0 ? 0 : 1 }); g.label([k - 0.53, A(k) / 2], f(A(k)), { size: 0.85 });
      const j = p.n + 1 - k, y = lerp(T * 1.1, A(k), m); g.rect(k - 1, y, 0.94, A(j), { c: C.te, fill: 0.35, w: 2, a: e }); g.label([k - 0.53, y + A(j) / 2], f(A(j)), { size: 0.85, a: e });
    }
    g.poly([[-0.05, 0], [p.n - 0.01, 0], [p.n - 0.01, T], [-0.05, T]], { c: C.or, fill: 0, w: 5, a: b }); g.label([p.n / 2, T], 'n', { c: C.pu, dy: 18, a: b }); g.label([p.n, T / 2], r`a_1+a_n`, { c: C.or, at: 'w', dx: 10, a: b });
  },
  steps: [
    [r`S_{\pu n}=\bl{a_1+a_2+\cdots+a_n}`, r`Each column is one term, so the sum is the area of the blue staircase.`],
    [r`S_{\pu n}=\te{a_n+a_{n-1}+\cdots+a_1}`, r`Write the same sum backward. It is an identical staircase, turned around.`],
    [r`a_k+a_{n+1-k}=\bl{a_1}+\te{a_n}`, r`Fit them together. Going right, the blue column rises by $d$ and the green one falls by $d$, so every pair has the same total.`],
    [r`2S_{\pu n}=\pu n\,(\bl{a_1}+\te{a_n})`, r`Two staircases make a rectangle that is $n$ wide and $a_1+a_n$ tall.`],
    [r`S_{\pu n}=\frac{\pu n}{2}(\bl{a_1}+\te{a_n})=\frac{\pu n}{2}\big(2\bl{a_1}+(\pu n-1)d\big)`, r`Take half. The second form replaces $a_n$ with $a_1+(n-1)d$, for when you do not know the last term.`],
  ],
  memory: { title: 'Young Gauss: pair the ends', text: r`The story goes that Gauss, as a schoolboy, added 1 to 100 in moments by pairing: $1+100$, $2+99$, $3+98$. That is 50 pairs of 101, or 5050. In general: average of the first and last, times how many.` },
  checks: [() => { const a = R(-5, 5), d = R(-3, 3), n = RI(1, 40); let s = 0; for (let i = 0; i < n; i++) s += a + i * d; return [s, (n / 2) * (2 * a + (n - 1) * d)]; }],
};

const geoSum = {
  slug: 'geometric-sum', name: 'Geometric series: sum',
  tex: r`S_{\pu n}=\bl a\,\frac{1-\ye r^{\pu n}}{1-\ye r}`,
  assume: r`$\ye r\neq1$. If $r=1$ every term is $a$, so the sum is just $na$.`,
  params: { a: [2, 1, 3, 0.1, 'a', 'bl'], r: [0.75, 0.3, 1.3, 0.05, 'r', 'ye'], n: [6, 2, 8, 1, 'n', 'pu'] },
  live: (p) => p.r === 1 ? r`r=1:\quad S=${p.n}\cdot${f(p.a)}=${f(p.n * p.a)}` : r`S_{${p.n}}=${f(p.a)}\cdot\frac{1-${f(p.r)}^{${p.n}}}{1-${f(p.r)}}=${f((p.a * (1 - p.r ** p.n)) / (1 - p.r))}`,
  view: (p) => [-1.7, p.n + 1.5, -1.75, 1.6], stretch: true,
  draw(g, p) {
    const N = p.n, M = Math.max(p.a, p.a * p.r ** N), H = (k) => (1.15 * p.a * p.r ** k) / M, e1 = g.on(1), e2 = g.on(2), e3 = g.on(3), nm = (k) => (k === 0 ? 'a' : k === 1 ? 'ar' : `ar^{${k}}`);
    g.label([-0.3, 0.45], 'S', { c: C.bl, at: 'e', size: 1.3 }); g.seg([-0.2, 0], [N + 1.1, 0], { c: C.gy, w: 2 });
    for (let k = 0; k < N; k++) { const dead = k ? 1 - 0.8 * e2 : 1; g.rect(k + 0.1, 0, 0.8, H(k) * g.on(0), { c: C.bl, fill: 0.45, w: 2, a: dead }); g.label([k + 0.5, H(k)], nm(k), { c: C.bl, dy: 15, a: g.on(0) * dead }); }
    g.label([-0.3, -1.15], 'rS', { c: C.ye, at: 'e', size: 1.3, a: e1 }); g.seg([-0.2, -1.55], [N + 1.1, -1.55], { c: C.gy, w: 2, a: e1 });
    for (let k = 0; k < N; k++) { const x = lerp(k, k + 1, e1), h = lerp(H(k), H(k + 1), e1), y = lerp(0, -1.55, e1), dead = k < N - 1 ? 1 - 0.8 * e2 : 1; g.rect(x + 0.1, y, 0.8, h, { c: C.ye, fill: 0.45, w: 2, a: Math.min(1, e1 * 3) * dead }); g.label([x + 0.5, y + h], nm(k + 1), { c: C.ye, dy: 15, a: e1 * dead }); if (k < N - 1) g.seg([k + 1.12, -1.4], [k + 1.88, 0.12 + H(k + 1)], { c: C.re, w: 3, a: 0.7 * g.during(2, 2), d: e2 }); }
    void e3;
  },
  steps: [
    [r`S_{\pu n}=\bl a+\bl a\ye r+\bl a\ye r^2+\cdots+\bl a\ye r^{\pu n-1}`, r`Each term is the previous one times $r$. Adding them one at a time is slow. We look for a trick to cancel almost everything.`],
    [r`\ye rS_{\pu n}=\bl a\ye r+\bl a\ye r^2+\cdots+\bl a\ye r^{\pu n-1}+\bl a\ye r^{\pu n}`, r`Multiply the whole sum by $r$. Every term turns into the next one, so the row slides one place to the right.`],
    [r`S_{\pu n}-\ye rS_{\pu n}=\bl a-\bl a\ye r^{\pu n}`, r`Subtract. Everything in the middle appears in both rows and cancels. Only the first term of one row and the last term of the other survive.`],
    [r`S_{\pu n}(1-\ye r)=\bl a(1-\ye r^{\pu n})`, 'Factor both sides.'],
    [r`S_{\pu n}=\bl a\,\frac{1-\ye r^{\pu n}}{1-\ye r}`, r`Divide by $1-r$, which is why $r=1$ is not allowed. The $n$ counts terms, not the last exponent, which is $n-1$.`],
  ],
  memory: { made: true, title: 'Shift, subtract, survivors', text: r`Shift the row by multiplying by $r$, subtract, and only two survive: the first term and the one after the last. That is $a-ar^n$. The $1-r$ on the bottom is the receipt for the shift.` },
  checks: [() => { const a = R(-3, 3), q = R(0.2, 0.9) * (Math.random() < 0.5 ? -1 : 1.5), n = RI(1, 15); if (Math.abs(q - 1) < 0.02) return [0, 0]; let s = 0; for (let i = 0; i < n; i++) s += a * q ** i; return [s, (a * (1 - q ** n)) / (1 - q)]; }],
};

const geoInf = {
  slug: 'infinite-geometric', name: 'Infinite geometric series',
  tex: r`\bl a+\bl a\ye r+\bl a\ye r^2+\cdots=\frac{\bl a}{1-\ye r}`,
  assume: r`$|\ye r|<1$. If $|r|\ge1$ and $a\neq0$, the series diverges: it has no sum.`,
  params: { a: [1.2, 0.5, 2, 0.1, 'a', 'bl'], r: [0.6, -0.8, 0.8, 0.05, 'r', 'ye'] },
  live: (p) => r`\frac{${f(p.a)}}{1-${fp(p.r)}}=${f(p.a / (1 - p.r), 3)}\qquad\text{first 8 terms: }${f((p.a * (1 - p.r ** 8)) / (1 - p.r), 3)}`,
  view: (p) => { const L = p.a / (1 - p.r), M = Math.max(p.a, L) * 1.18; return [-0.12 * M, M * 1.25, (p.r < 0 ? -0.2 : -0.12) * M, M]; }, // r < 0: the sum is named below the axis
  draw(g, p) {
    const L = p.a / (1 - p.r), F = (x) => p.a + p.r * x, B = g.bounds, e = g.on(0), lift = clamp(Math.max(g.h / 26, g.w / 42), 17, 34); // lift: how far a label sits from its line, in pixels
    g.axes({ step: L > 5 ? 2 : L > 1.5 ? 1 : 0.5 }); g.seg([-9, -9], [20, 20], { c: C.gy, w: 3 }); const at = p.r < 0 ? B[3] * 0.84 : L * 0.4; g.label([at, at], 'y=x', { c: C.gy, at: 'w', dx: 16, dy: -8 });
    g.seg([B[0], F(B[0])], [B[1], F(B[1])], { c: C.ye, w: 4 });
    // the name of the yellow line goes where nothing else is drawn: past the crossing, or past the zigzag when the line falls
    if (p.r >= 0) g.label([L * 1.08, F(L * 1.08)], 'y=a+rx', { c: C.ye, at: 'w', dx: 14, dy: -lift });
    else if (p.r < -0.22) g.label([p.a * 1.06, F(p.a * 1.06)], 'y=a+rx', { c: C.ye, at: 'w', dx: 12, dy: 0.7 * lift });
    else g.label([B[1], F(B[1])], 'y=a+rx', { c: C.ye, at: 'e', dx: -12, dy: -lift });
    // zigzag: up to the line, across to y = x. The across moves are a, ar, ar², ...
    // A move that goes left is a negative term, so it is red.
    let x = 0; const steps = 14, shown = 1 + 13 * g.on(1);
    for (let k = 0; k < steps; k++) {
      const s = clamp(k === 0 ? e : shown - k), y = F(x), x0 = x, neg = y < x, tone = neg ? C.re : C.bl; if (s < 0.01) break;
      g.seg([x, x], [x, y], { c: C.or, w: 3.5, d: s * 2 });
      g.as(['a', 'ar'][k] || `ar${k}`, () => { if (s > 0.5) g.seg([x0, y], [y, y], { c: tone, w: 5, d: s * 2 - 1 }); });
      if (k < 3 && Math.abs(y - x) > B[1] * (neg ? 0.03 : 0.05)) {
        const m = (x + y) / 2, name = ['a', 'ar', 'ar^2'][k];
        if (neg) g.label([Math.max((L + x) / 2, L + g.u(20)), y], name, { c: tone, dy: -lift, a: s }); // below the move, to the right of the dashed line at the sum
        else if (p.r > 0) g.label([m, F(m)], name, { c: tone, dx: -12 * p.r, dy: lift, a: s }); // above the yellow line, which would hide it
        else if (k === 0 || (p.a - y) * g.sy > 1.2 * lift) g.label([m, y], name, { c: tone, dy: k ? Math.min(lift, ((p.a - y) * g.sy) / 2) : lift, a: s }); // ar² has to fit under the first move
      }
      x = y;
    }
    const z = g.on(3); g.dot([L, L], { c: C.te, r: 10, a: g.on(2) }); g.seg([L, L], [L, 0], { c: C.te, w: 3, dash: 8, a: z }); g.label([L, 0], r`\tfrac{a}{1-r}`, { c: C.te, dy: p.r < 0 ? -Math.min(lift + 2, 28) : 28, dx: p.r < 0 ? 0 : 26, a: z }); g.seg([0, 0], [L, 0], { c: C.te, w: 7, a: z, d: z });
  },
  steps: [
    [r`S_1=\bl a`, r`How can infinitely many numbers have a finite sum? Walk up to the yellow line, then across to the gray line. The [[first walk across|a]] has length $a$.`],
    [r`S_{n+1}=\bl a+\ye r\,S_n`, r`Each new trip across is $r$ times the last one, because the yellow line has slope $r$. So the trips are $a$, $ar$, $ar^2$, and so on. How far right you are is their sum so far, and it squeezes toward the crossing point. If $r$ is negative, every other trip goes left. Those trips are red, because they take away from the total.`],
    [r`S_n=\bl a\,\frac{1-\ye r^n}{1-\ye r}\qquad\text{and, if }|\ye r|<1,\ \lim_{n\to\infty}\ye r^n=0`, r`For the proof, use the finite sum. Multiplying a number of size less than 1 by itself again and again shrinks it toward 0.`],
    [r`S=\lim_{n\to\infty}\bl a\,\frac{1-\ye r^n}{1-\ye r}=\frac{\bl a}{1-\ye r}`, r`The only part with $n$ disappears. The value is what the partial sums approach.`],
    [r`x=\bl a+\ye rx\quad\text{so}\quad x=\frac{\bl a}{1-\ye r}`, r`The crossing point agrees: solve where the two lines meet. If $|r|\ge1$ the walk moves away from the crossing or never closes in on it, so there is no sum.`],
  ],
  memory: { made: true, title: 'First over one minus ratio', text: r`Say it as a chant: “first, over, one minus ratio”. Check it with $\frac12+\frac14+\frac18+\cdots$. Eat half the cake, then half of what is left, forever: you eat 1 cake, and $\frac{1/2}{1-1/2}=1$.` },
  checks: [() => { const a = R(-3, 3), q = R(-0.9, 0.9); let s = 0; for (let i = 0; i < 400; i++) s += a * q ** i; return [s, a / (1 - q)]; }],
};

const sumSquares = {
  slug: 'sum-of-squares', name: 'Sum of squares',
  tex: r`1^2+2^2+\cdots+\pu n^2=\frac{\pu n(\pu n+1)(2\pu n+1)}{6}`,
  assume: r`$\pu n$ is a positive whole number. Drag to look at the blocks from every side.`,
  params: { n: [4, 1, 5, 1, 'n', 'pu'] },
  live: (p) => r`${range(p.n, (i) => `${(i + 1) ** 2}`).join('+')}=\frac{${p.n}\cdot${p.n + 1}\cdot${2 * p.n + 1}}{6}=${(p.n * (p.n + 1) * (2 * p.n + 1)) / 6}`,
  three: (p, on) => { const n = p.n; return { theta: lerp(-0.9, -2.2, on(3)), phi: 0.42, dist: lerp(3.2 * n + 5, 3.4 * n + 6, on(1)) + 4 * on(1) * (1 - on(2)), at: [n / 2, n / 2, n / 2 + (0.28 * n + 0.3) * on(1) * (1 - on(2))] }; },
  draw(g, p) {
    const n = p.n, sp = g.on(1), fitin = g.on(2), out = 1 - fitin, hi = g.on(3), flat = g.on(4);
    const cube = (x, y, z, c, off, a = 1) => { g.box([x + off[0], y + off[1], z + off[2]], [1, 1, 1], { c, a }); };
    const d = (n * 0.75 + 0.6) * out;
    // Three copies, each with k² blocks in layer k, that tile an n × n × (n+1) box plus one staircase.
    for (let k = 1; k <= n; k++) for (let i = 1; i <= k; i++) for (let j = 1; j <= k; j++) {
      cube(i - 1, j - 1, k, C.bl, [0, 0, d * sp]);
      if (sp > 0.01) {
        cube(k - 1, j - 1, i - 1, C.ye, [d * sp, 0, -d * 0.3 * sp], sp);
        const stair = i - 1 === 0; // the layer that sticks out at x = 0
        if (stair && flat > 0) continue;
        cube(i - 2, k - 1, j - 1, stair && hi > 0.5 ? C.or : C.te, [-d * sp * 0.4, d * sp, -d * 0.3 * sp], sp);
      }
    }
    // cut the staircase layer in half and close it into a flat half-thick slab
    if (flat > 0.01) for (let y = 1; y <= n; y++) for (let z = 0; z <= n; z++) { const own = z <= y - 1; const s = own ? 1 : flat; const th = own ? lerp(1, 0.5, flat) : 0.5; g.box([-th - (own ? 0 : (1 - flat) * 1.5), y - 1, z], [th, 1, 1], { c: own ? C.or : C.re, a: s }); }
    const e = g.on(2); const A = [n, 0, 0]; g.label([n / 2, -0.5, 0], 'n', { c: C.pu, a: e * (1 - hi), size: 1.3 }); g.label([n + 0.5, n / 2, 0], 'n', { c: C.pu, a: e * (1 - hi), size: 1.3 }); void A;
    g.label([-0.6, n + 0.9, (n + 1) / 2], 'n+1', { c: C.pu, a: hi, size: 1.3 }); g.label([-0.7, n / 2, -0.6], 'n', { c: C.pu, a: hi, size: 1.3 }); g.label([n / 2, -0.7, -0.4], flat > 0.5 ? r`n+\tfrac12` : 'n', { c: C.or, a: hi, size: 1.3 });
    if (sp < 0.5) for (let k = 1; k <= n; k++) g.label([k + 0.5, 0, k + 0.4], `${k}^2`, { c: C.bl, a: 1 - 2 * sp });
  },
  steps: [
    [r`\bl{S_n}=1^2+2^2+\cdots+\pu n^2`, r`Build the sum from blocks: one square layer for each term. Its volume is the number we want.`],
    [r`3S_n=\bl{S_n}+\ye{S_n}+\te{S_n}`, r`Make three copies. Each has the same layers, just stacked in a different direction.`],
    [r`3S_n=\text{one solid block, almost}`, r`Slide them together and they interlock with no gaps. Turn the picture to check.`],
    [r`3S_n=\underbrace{\pu n\cdot\pu n\cdot(\pu n+1)}_{\text{box}}+\or{\underbrace{\tfrac12\pu n(\pu n+1)}_{\text{staircase}}}`, r`On the back there is a box, plus one extra layer (orange) in a staircase. Its size is $1+2+\cdots+n$, the arithmetic sum.`],
    [r`3S_n=\pu n(\pu n+1)\left(\pu n+\tfrac12\right)=\frac{\pu n(\pu n+1)(2\pu n+1)}{2}`, r`Slice the staircase layer in half and use the second half to fill the empty corner. Now it is a full rectangle, half a block thick. Algebra: factor out $n(n+1)$.`],
    [r`S_n=\frac{\pu n(\pu n+1)(2\pu n+1)}{6}`, r`Divide by 3. The 6 is three copies times the half.`],
    [r`\frac{k(k+1)(2k+1)}{6}+(k+1)^2=\frac{(k+1)(2k^2+7k+6)}{6}=\frac{(k+1)(k+2)(2k+3)}{6}`, r`A second proof, without the picture. For $n=1$ both sides are 1. If the formula holds for $k$, add $(k+1)^2$: factoring gives the same formula with $k+1$ in place of $k$. So it holds for every positive whole number.`],
  ],
  memory: { made: true, title: 'This one, the next one, and both together', text: r`Take $n$ (this one), $n+1$ (the next one), and add them: $2n+1$ (both together). Multiply all three and divide by 6. For $n=4$: $4\cdot5\cdot9/6=30$.` },
  checks: [() => { const n = RI(1, 50); let s = 0; for (let i = 1; i <= n; i++) s += i * i; return [s, (n * (n + 1) * (2 * n + 1)) / 6]; },
    // the block picture is a real tiling: no overlaps, and exactly box + staircase
    ...range(5, (m) => () => { const n = m + 1, s = new Set(); let c = 0; for (let k = 1; k <= n; k++) for (let i = 1; i <= k; i++) for (let j = 1; j <= k; j++) for (const q of [[i - 1, j - 1, k], [k - 1, j - 1, i - 1], [i - 2, k - 1, j - 1]]) { s.add(q.join()); c++; } let box = 0; for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) for (let z = 0; z <= n; z++) box += s.has([x, y, z].join()) ? 1 : 0; return [s.size === c && box === n * n * (n + 1) ? c : -1, n * (n + 1) * (n + 0.5)]; })],
};

// ---- memory scene: Pascal's triangle
const pascal = {
  hint: 'Click any number to see the two above it that add up to it.',
  params: { n: [4, 0, 7, 1, r`\text{row }n`, 'pu'], k: [2, 0, 7, 1, 'k', 'ye'] }, view: [-4.6, 4.6, -5.4, 0.9],
  draw(g, p) {
    const k = Math.min(p.k, p.n), at = (n, j) => [(j - n / 2) * 1.08, -n * 0.62 + 0.4];
    for (let n = 0; n <= 7; n++) for (let j = 0; j <= n; j++) { const me = n === p.n && j === k, up = n === p.n - 1 && (j === k || j === k - 1), row = n === p.n, q = at(n, j); if (up) g.arrow(q, mix(q, at(p.n, k), 0.72), { c: C.te, w: 4 }); if (me) g.circle(q, 0.33, { c: C.ye, fill: 0.25, w: 3 }); g.label(q, `${choose(n, j)}`, { c: me ? C.ye : up ? C.te : row ? C.wh : C.gy, size: me ? 1.3 : row ? 1.15 : 0.95 }); g.button(q, 0.3 * g.sx, () => { p.n = n; p.k = j; }); }
    const co = range(p.n + 1, (j) => { const c = choose(p.n, j), A = p.n - j, x = (A ? (A > 1 ? `a^{${A}}` : 'a') : '') + (j ? (j > 1 ? `b^{${j}}` : 'b') : ''); const t = (c > 1 || !x ? c : '') + x; return j === k ? `\\ye{${t}}` : t; }).join('+');
    g.label([0, -4.85], `(a+b)^{${p.n}}=${co}`, { size: p.n > 5 ? 0.8 : 1 });
  },
};

const binomial = {
  slug: 'binomial-theorem', name: 'Binomial theorem',
  tex: r`(\bl a+\ye b)^{\pu n}=\bl a^{\pu n}+\binom{\pu n}{1}\bl a^{\pu n-1}\ye b+\binom{\pu n}{2}\bl a^{\pu n-2}\ye b^2+\cdots+\ye b^{\pu n},\quad\binom nk=\frac{n!}{k!(n-k)!}`,
  assume: r`$\pu n$ is a whole number, 0 or more. The picture shows $n=2$ and $n=3$. Drag to turn it.`,
  params: { a: [1.8, 0.8, 2.2, 0.1, 'a', 'bl'], b: [1, 0.5, 1.8, 0.1, 'b', 'ye'], n: [3, 2, 6, 1, 'n', 'pu'] },
  live: (p) => r`(${f(p.a)}+${f(p.b)})^{${p.n}}=${range(p.n + 1, (k) => f(choose(p.n, k) * p.a ** (p.n - k) * p.b ** k)).join('+')}=${f((p.a + p.b) ** p.n)}`,
  three: (p, on) => ({ theta: lerp(-0.95, -1.35, on(3)), phi: lerp(lerp(0.9, 0.5, on(1)), 0.62, on(3)), dist: lerp(11, 20, on(3)), at: [lerp((p.a + p.b) / 2, 0, on(3)), lerp((p.a + p.b) / 2, 0, on(3)), lerp(lerp(0, 1.2, on(1)), 0.5, on(3))] }),
  draw(g, p) {
    const { a, b } = p, up = g.on(1), ex = g.on(2) * 0.55, so = g.on(3), col = [C.bl, C.te, C.or, C.ye], names = ['a^3', 'a^2b', 'ab^2', 'b^3'], cnt = [0, 0, 0, 0], total = [1, 3, 3, 1], two = 1 - up;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
      const m = i + j + k, s = [i ? b : a, j ? b : a, (k ? b : a) * Math.max(up, 0.03)]; if (k && up < 0.02) continue;
      const pos = [i ? a + ex : 0, j ? a + ex : 0, k ? (a + ex) * up : 0], q = cnt[m]++, w = a + b * 0.9, to = [(m - 1.5) * (a + 1.1) - s[0] / 2, (q - (total[m] - 1) / 2) * (w * 0.95) - s[1] / 2, 0], P = mix(pos, to, so);
      const c2 = [C.bl, C.te, C.ye][i + j]; g.box(P, s, { c: two > 0.5 ? c2 : col[m], a: k ? Math.min(1, up * 1.5) : 1 });
      const mid = [P[0] + s[0] / 2, P[1] + s[1] / 2, P[2] + s[2] + 0.02]; if (two > 0.5) g.label(mid, ['a^2', 'ab', 'b^2'][i + j], { a: two * 2 - 1, size: 1.2 }); else if (so > 0.5) g.label(mid, names[m], { a: so * 2 - 1, size: 0.95 });
    }
    if (so < 0.5) { const z = (1 - 2 * so); g.label([a / 2, -0.35, 0], 'a', { c: C.bl, a: z, size: 1.2 }); g.label([a + ex + b / 2, -0.35, 0], 'b', { c: C.ye, a: z, size: 1.2 }); g.label([a + b + ex + 0.35, a / 2, 0], 'a', { c: C.bl, a: z, size: 1.2 }); g.label([a + b + ex + 0.35, a + ex + b / 2, 0], 'b', { c: C.ye, a: z, size: 1.2 }); }
    if (so > 0.5) total.forEach((t, m) => g.label([(m - 1.5) * (a + 1.1), -(a + b) * 1.55, 0], `${t}`, { c: col[m], size: 1.6, a: so * 2 - 1 }));
  },
  steps: [
    [r`(\bl a+\ye b)^2=\bl a^2+\te{2\bl a\ye b}+\ye b^2`, r`A square with side $a+b$ splits into four pieces. The two $ab$ pieces are $ab$ and $ba$: choose $a$ from one factor and $b$ from the other, in either order.`],
    [r`(\bl a+\ye b)^3=(\bl a+\ye b)(\bl a+\ye b)(\bl a+\ye b)`, r`Three factors make a cube. In each direction a piece is either $a$ long or $b$ long, so there are $2^3=8$ pieces.`],
    [r`\text{one piece}=\text{one choice from each factor}`, r`Pull it apart. Multiplying out means: from every parenthesis, choose $a$ or $b$, and multiply your choices. Each way of choosing gives one piece.`],
    [r`(\bl a+\ye b)^3=\bl a^3+3\te{\bl a^2\ye b}+3\or{\bl a\ye b^2}+\ye b^3`, r`Sort the pieces by how many $b$'s they have. The coefficients just count the pieces: 1, 3, 3, 1.`],
    [r`\text{pieces with }k\ \ye b\text{'s}=\binom{\pu n}{k}=\frac{n!}{k!(n-k)!}`, r`In general, a piece $a^{n-k}b^k$ comes from choosing which $k$ of the $n$ factors give a $b$. That is the number of combinations.`],
    [r`(\bl a+\ye b)^{\pu n}=\bl a^{\pu n}+\binom{\pu n}{1}\bl a^{\pu n-1}\ye b+\binom{\pu n}{2}\bl a^{\pu n-2}\ye b^2+\cdots+\ye b^{\pu n}`, r`Add over every possible $k$. The two exponents always total $n$.`],
  ],
  memory: { title: 'Pascal’s triangle', text: r`Row $n$ gives the coefficients. Each number is the sum of the two above it, because the last factor gives either an $a$ or a $b$. The $a$ exponents count down, the $b$ exponents count up.`, scene: pascal },
  checks: [() => { const a = R(-2, 2), b = R(-2, 2), n = RI(0, 8); let s = 0; for (let k = 0; k <= n; k++) s += choose(n, k) * a ** (n - k) * b ** k; return [s, (a + b) ** n]; }, () => { const n = RI(1, 10), k = RI(1, n); return [choose(n, k), choose(n - 1, k - 1) + (k <= n - 1 ? choose(n - 1, k) : 0)]; }],
};

export default { n: 10, name: 'Sequences and series', short: 'Sequences', blurb: 'Adding many things at once by finding the right picture.', formulas: [arithTerm, arithSum, geoSum, geoInf, sumSquares, binomial] };
