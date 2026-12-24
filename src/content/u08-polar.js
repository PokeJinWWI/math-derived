import { r, C, f, fp, fs, lerp, mix, rot, polar, range, R, RI, PI, TAU, deg, clamp } from '../kit.js';
const { sin, cos, hypot, atan2, abs, sqrt } = Math;
const wrap = (a) => ((a % TAU) + TAU) % TAU;

const convert = {
  slug: 'polar-conversion', name: 'Polar and rectangular coordinates',
  tex: r`\bl x=\pu r\cos\te\theta,\quad\ye y=\pu r\sin\te\theta,\quad\pu r^2=\bl x^2+\ye y^2,\quad\tan\te\theta=\frac{\ye y}{\bl x}`,
  assume: r`The last one needs $\bl x\neq0$, and it does not know the quadrant. Always check which quadrant the point is in.`,
  params: { r: [2.4, 0.4, 3, 0.05, 'r', 'pu'], q: [0.8, 0, 6.28, 0.01, r`\theta`, 'te'] },
  live: (p) => r`(${f(p.r)},\ ${f(deg(p.q), 0)}^\circ)\quad\text{is the point}\quad(${f(p.r * cos(p.q))},\ ${f(p.r * sin(p.q))})`,
  view: [-4, 4, -3.1, 3.1],
  draw(g, p) {
    const P = polar(p.r, p.q), F = [P[0], 0], up = P[1] >= 0 ? 1 : -1, rt = P[0] >= 0 ? 1 : -1, z = g.on(1);
    for (let i = 1; i <= 4; i++) g.circle([0, 0], i, { c: C.dk, w: 1.5, a: 1 - 0.7 * z }); for (let i = 0; i < 12; i++) g.seg([0, 0], polar(4.2, (i * PI) / 6), { c: C.dk, w: 1.2, a: 1 - 0.7 * z });
    g.axes({ a: 0.25 + 0.75 * z });
    g.seg([0, 0], P, { c: C.pu, w: 5, d: g.on(0) }); g.label(mix([0, 0], P, 0.55), 'r', { c: C.pu, dx: -14 * rt, dy: 14 * up }); g.angle([0, 0], 0, p.q, { c: C.te, label: r`\theta` });
    g.seg([0, 0], F, { c: C.bl, w: 6, a: z, d: z }); g.seg(F, P, { c: C.ye, w: 6, a: z, d: z }); g.label([P[0] / 2, 0], g.on(2) > 0.5 ? r`r\cos\theta` : 'x', { c: C.bl, dy: -20 * up, a: z }); g.label([P[0], P[1] / 2], g.on(2) > 0.5 ? r`r\sin\theta` : 'y', { c: C.ye, at: rt > 0 ? 'w' : 'e', dx: 10 * rt, a: z }); if (abs(P[0]) > 0.3 && abs(P[1]) > 0.3) g.square(F, [0, 0], P, { a: z });
    const e = g.on(4); const Q = [-P[0], -P[1]]; g.seg([0, 0], Q, { c: C.re, w: 3, dash: 8, a: e }); g.dot(Q, { c: C.re, r: 8, a: e }); g.text(Q, 'same tangent', { c: C.re, dy: -18 * up, a: e });
    g.label(P, `(${f(p.r)},\\,${f(p.q)})`, { c: C.wh, dy: 24 * up, dx: 12 * rt, a: 1 - z });
    g.handle(P, (x, y) => { p.r = hypot(x, y); p.q = wrap(atan2(y, x)); }, { c: C.wh });
  },
  steps: [
    [r`(\pu r,\te\theta)`, r`Polar coordinates say: face the direction $\theta$, then walk $r$. Rectangular coordinates say: walk $x$, then $y$. Both reach the same point.`],
    [r`(\bl x,\ye y)`, r`Drop a line to the x-axis. The same point now makes a right triangle with hypotenuse $r$.`],
    [r`\cos\te\theta=\frac{\bl x}{\pu r}\ \text{ so }\ \bl x=\pu r\cos\te\theta\qquad\sin\te\theta=\frac{\ye y}{\pu r}\ \text{ so }\ \ye y=\pu r\sin\te\theta`, r`Use the definitions of cosine and sine, and multiply by $r$. This is the unit circle scaled by $r$, so it works in every quadrant.`],
    [r`\bl x^2+\ye y^2=\pu r^2(\cos^2\te\theta+\sin^2\te\theta)=\pu r^2`, r`To go the other way, use the Pythagorean theorem for $r$.`],
    [r`\frac{\ye y}{\bl x}=\frac{\pu r\sin\te\theta}{\pu r\cos\te\theta}=\tan\te\theta`, r`Divide for the angle. The point straight across the origin has the same ratio, so if $x<0$, add $180^\circ$ to what $\tan^{-1}$ gives.`],
  ],
  memory: { made: true, title: 'x goes with cos, y goes with sin, r goes in front', text: r`It is the unit circle with a zoom. Alphabet check: $x$ before $y$, cosine before sine. Going back is Pythagoras for $r$ and slope for $\theta$.` },
  checks: [() => { const q = R(-6, 6), l = R(0.2, 5), P = polar(l, q); return [hypot(...P), l]; }, () => { const q = R(0.1, 1.4), P = polar(R(1, 4), q); return [atan2(P[1], P[0]), q]; }],
};

const rose = {
  slug: 'polar-roses', name: 'Rose curves',
  tex: r`\pu r=\bl a\cos(\ye n\te\theta)\;\text{has}\;\begin{cases}\ye n\text{ petals}&\ye n\text{ odd}\\2\ye n\text{ petals}&\ye n\text{ even}\end{cases}`,
  assume: r`$\ye n$ is a whole number, at least 2, and $\bl a>0$. Sine works the same way, rotated.`,
  params: { n: [4, 2, 7, 1, 'n', 'ye'], a: [2.6, 1.4, 3, 0.1, 'a', 'bl'], q: [1, 0, 6.28, 0.01, r`\theta`, 'te'] },
  live: (p) => r`\pu r=${f(p.a)}\cos(${p.n}\cdot${f(p.q)})=${f(p.a * cos(p.n * p.q))}\qquad\text{${p.n % 2 ? p.n : 2 * p.n} petals}`,
  view: [-4.3, 4.3, -3.15, 3.15],
  draw(g, p) {
    const F = (t) => polar(p.a * cos(p.n * t), t), end = lerp(p.q, TAU, g.on(1)), rr = p.a * cos(p.n * p.q), neg = rr < 0;
    for (let i = 1; i <= 3; i++) g.circle([0, 0], i, { c: C.dk, w: 1.5 }); g.axes({ grid: false });
    g.path(range(721, (i) => F((TAU * i) / 720)), { c: C.dk, w: 2, a: 0.9 });
    // color by the sign of r
    const N = Math.max(4, Math.round((720 * end) / TAU)); let run = [], sg = 1;
    const flush = () => { if (run.length > 1) g.path(run, { c: sg > 0 ? C.pu : C.re, w: 5, a: g.on(0) }); };
    for (let i = 0; i <= N; i++) { const t = (end * i) / N, s = cos(p.n * t) >= 0 ? 1 : -1, q = F(t); if (s !== sg && run.length) { run.push(q); flush(); run = []; } sg = s; run.push(q); } flush();
    const ray = 1 - g.on(1) * (1 - g.on(3)); g.seg([0, 0], polar(3.1, p.q), { c: C.te, w: 2.5, dash: 8, a: ray }); g.seg([0, 0], F(p.q), { c: neg ? C.re : C.pu, w: 4, a: ray }); g.angle([0, 0], 0, p.q, { c: C.te, r: 0.45, a: ray, label: r`\theta` });
    const e = g.on(2) , seen = new Set(), tot = 2 * p.n;
    if (e > 0.01) for (let k = 0; k < tot; k++) { const t = (k * PI) / p.n, q = F(t), key = q.map((v) => v.toFixed(3).replace('-0.000', '0.000')).join(), dup = seen.has(key); seen.add(key); g.dot(q, { c: k % 2 ? C.re : C.pu, r: 7, a: e }); g.label(q, `${k}`, { c: k % 2 ? C.re : C.pu, dx: (dup ? 34 : 18) * Math.sign(q[0] || 1) * (abs(q[0]) > 0.2 ? 1 : 0.6), dy: (dup ? 34 : 18) * (q[1] / p.a), a: e, size: 0.9 }); }
    if (g.on(4) > 0.5) g.text([-4.2, 2.95], `${seen.size} different tips`, { at: 'w', c: C.or, size: 1.2 });
    g.handle(polar(3.1, p.q), (x, y) => { p.q = wrap(atan2(y, x)); }, { c: C.te, a: ray });
  },
  steps: [
    [r`\pu r=\bl a\cos(\ye n\te\theta)`, r`As the ray turns, the distance $r$ rises and falls like a cosine wave. When $r$ is negative (red), the point is plotted on the opposite side of the origin.`],
    [r`-\bl a\le\pu r\le\bl a`, r`One full turn of the ray draws the whole curve. A petal is a trip out from the origin and back.`],
    [r`|\cos(\ye n\te\theta)|=1\quad\text{so}\quad\ye n\te\theta=k\pi\quad\text{so}\quad\te\theta=\frac{k\pi}{\ye n}`, r`Petal tips are where $|r|$ is largest. From $0$ to $2\pi$ that happens for $k=0,1,\dots,2n-1$, so there are $2n$ tips, numbered in the picture. Are they all different?`],
    [r`\pu r=\bl a\cos(k\pi)=(-1)^k\bl a\quad\text{so}\quad\text{direction}=\frac{k\pi}{\ye n}+k\pi=\frac{k(\ye n+1)\pi}{\ye n}`, r`For odd $k$, $r$ is negative and the tip is turned by $\pi$. Adding $k\pi$ covers both cases, because an even $k$ adds only full turns.`],
    [r`\ye n\text{ odd}:\ \ \frac{\ye n+1}{2}\cdot k\cdot\frac{2\pi}{\ye n}\quad\text{so}\quad\text{only }\ye n\text{ directions}`, r`If $n$ is odd, $n+1$ is even, so every tip is at a multiple of $\frac{2\pi}{n}$. There are only $n$ of those: red tips land on purple ones and the curve is traced twice.`],
    [r`\ye n\text{ even}:\ \ k(\ye n+1)\cdot\frac{2\pi}{2\ye n}\quad\text{so}\quad2\ye n\text{ directions}`, r`If $n$ is even, $n+1$ is odd and shares no factor with $2n$, so the $2n$ tips are all different. Slide $n$ between odd and even to compare.`],
  ],
  memory: { made: true, title: 'Odd stays, even doubles', text: r`Odd: what you see is what you get, $n$ petals. Even: evenly shared by positive and negative $r$, so there are twice as many. For the start: cosine has a petal on the x-axis, sine does not.` },
  checks: range(6, (i) => () => { const n = i + 2, s = new Set(range(2 * n, (k) => polar(cos(k * PI), (k * PI) / n).map((v) => Math.round(v * 1e4) + 0).join())); return [s.size, n % 2 ? n : 2 * n]; }),
};

const cx = (p) => ({ z: polar(p.r, p.a), w: polar(p.s, p.b) });
const multiply = {
  slug: 'complex-multiplication', name: 'Multiplying complex numbers',
  tex: r`\bl{z_1}\ye{z_2}=\bl{r_1}\ye{r_2}\big(\cos(\bl\alpha+\ye\beta)+i\sin(\bl\alpha+\ye\beta)\big)`,
  assume: r`$\bl{z_1=r_1(\cos\alpha+i\sin\alpha)}$, $\ye{z_2=r_2(\cos\beta+i\sin\beta)}$ and $i^2=-1$.`,
  params: { r: [1.4, 0.5, 1.8, 0.05, 'r_1', 'bl'], a: [0.5, 0.1, 1.6, 0.01, r`\alpha`, 'bl'], s: [1.75, 0.5, 1.8, 0.05, 'r_2', 'ye'], b: [0.7, 0.1, 1.5, 0.01, r`\beta`, 'ye'] },
  live: (p) => { const { z, w } = cx(p); return r`\bl{(${f(z[0])}${fs(z[1])}i)}\ye{(${f(w[0])}${fs(w[1])}i)}\approx ${f(z[0] * w[0] - z[1] * w[1])}${fs(z[0] * w[1] + z[1] * w[0])}i`; },
  view: [-2.9, 3.1, -0.55, 3.4],
  draw(g, p) {
    const { z, w } = cx(p), m = g.on(4), q = g.on(5), o = [0, 0], Z = [z[0] * w[0] - z[1] * w[1], z[0] * w[1] + z[1] * w[0]];
    g.axes({ x: r`\text{Re}`, y: r`\text{Im}` }); g.circle(o, 1, { c: C.gy, w: 1.5 });
    g.poly([o, [1, 0], w], { c: C.ye, fill: 0.2, w: 2 }); g.label([1, 0], '1', { dy: -16 });
    // the same triangle, turned by alpha and scaled by r1
    const k = lerp(1, p.r, q), t = p.a * m, T = (v) => { const u = rot(v, t); return [u[0] * k, u[1] * k]; };
    if (m > 0.01) { g.poly([o, T([1, 0]), T(w)], { c: C.te, fill: 0.25, w: 3, a: m }); }
    // the product built from the two parts of z2: a straight part, and a part turned 90° by i
    const c1 = g.during(1, 2), c2 = g.during(2, 3), E = [z[0] * w[0], z[1] * w[0]];
    g.seg(o, [w[0], 0], { c: C.or, w: 5, a: c1 }); g.seg([w[0], 0], w, { c: C.pu, w: 5, a: c1 }); g.label([w[0] / 2, 0], r`r_2\cos\beta`, { c: C.or, dy: -18, a: c1 }); g.label([w[0], w[1] / 2], r`i\,r_2\sin\beta`, { c: C.pu, at: 'w', dx: 40, dy: 12, a: g.during(1, 1) });
    g.arrow(o, E, { c: C.or, w: 5, a: c2 }); g.arrow(E, Z, { c: C.pu, w: 5, a: c2 }); g.square(E, o, Z, { a: c2 }); g.label(E, r`z_1\cdot r_2\cos\beta`, { c: C.or, at: 'w', dx: 14, dy: 16, a: c2 }); g.label(mix(E, Z, 0.6), r`z_1\cdot i\,r_2\sin\beta`, { c: C.pu, at: 'w', dx: 12, dy: 8, a: c2 });
    g.arrow(o, Z, { c: C.te, w: 5, a: g.during(3, 3) }); g.label(Z, 'z_1z_2', { c: C.te, dy: 20, a: g.during(3, 3) });
    g.arrow(o, z, { c: C.bl, w: 6 }); g.arrow(o, w, { c: C.ye, w: 6 }); g.label(z, 'z_1', { c: C.bl, at: 'w', dx: 14 }); g.label(w, 'z_2', { c: C.ye, dy: 20, dx: 4 });
    g.angle(o, 0, p.a, { c: C.bl, label: r`\alpha`, r: 0.42 }); g.angle(o, m > 0.5 ? p.a : 0, m > 0.5 ? p.a + p.b : p.b, { c: C.ye, label: r`\beta`, r: 0.66 });
    g.arrow(o, Z, { c: C.te, w: 7, a: q }); g.label(Z, 'z_1z_2', { c: C.te, dy: 20, a: q }); g.label(mix(o, Z, 0.6), 'r_1r_2', { c: C.te, at: 'e', dx: -14, a: q });
    g.handle(z, (x, y) => { p.r = hypot(x, y); p.a = atan2(y, x); }, { c: C.bl }); g.handle(w, (x, y) => { p.s = hypot(x, y); p.b = atan2(y, x); }, { c: C.ye });
  },
  steps: [
    [r`\bl{z_1}=\bl{r_1}(\cos\bl\alpha+i\sin\bl\alpha),\quad\ye{z_2}=\ye{r_2}(\cos\ye\beta+i\sin\ye\beta)`, r`Write each number by its length and angle. This is just $x=r\cos\theta$ and $y=r\sin\theta$ again.`],
    [r`\bl{z_1}\ye{z_2}=\bl{r_1}\ye{r_2}\big(\cos\bl\alpha\cos\ye\beta+i\cos\bl\alpha\sin\ye\beta+i\sin\bl\alpha\cos\ye\beta+i^2\sin\bl\alpha\sin\ye\beta\big)`, r`Multiply the two parentheses term by term.`],
    [r`\bl{z_1}\ye{z_2}=\bl{r_1}\ye{r_2}\big[(\cos\bl\alpha\cos\ye\beta-\sin\bl\alpha\sin\ye\beta)+i(\sin\bl\alpha\cos\ye\beta+\cos\bl\alpha\sin\ye\beta)\big]`, r`Use $i^2=-1$, then collect real and imaginary parts. In the picture, multiplying by $i$ turns the purple piece a quarter turn, so the two pieces of the product meet at a right angle.`],
    [r`\bl{z_1}\ye{z_2}=\bl{r_1}\ye{r_2}\big(\cos(\bl\alpha+\ye\beta)+i\sin(\bl\alpha+\ye\beta)\big)`, r`Both brackets are the sum identities. The angles simply add.`],
    [r`\text{angle}:\ \bl\alpha+\ye\beta`, r`See it: take the yellow triangle, whose corners are 0, 1 and $z_2$. Multiplying by $z_1$ first turns it by $\alpha$.`],
    [r`\text{length}:\ \bl{r_1}\ye{r_2}`, r`Then it scales by $r_1$. The corner that was at 1 lands on $z_1$, and the corner that was at $z_2$ lands on the product.`],
  ],
  memory: { made: true, title: 'Lengths multiply, angles add', text: r`Think “stretch and spin”. Dividing undoes it: divide lengths, subtract angles. Quick test: $i\cdot i$ is a quarter turn twice, which is a half turn, so $i^2=-1$.` },
  checks: [() => { const p = { r: R(0.5, 2), a: R(0, 6), s: R(0.5, 2), b: R(0, 6) }, { z, w } = cx(p); return [z[0] * w[0] - z[1] * w[1], p.r * p.s * cos(p.a + p.b)]; }, () => { const p = { r: R(0.5, 2), a: R(0, 6), s: R(0.5, 2), b: R(0, 6) }, { z, w } = cx(p); return [z[0] * w[1] + z[1] * w[0], p.r * p.s * sin(p.a + p.b)]; }],
};

const deMoivre = {
  slug: 'de-moivre', name: 'De Moivre’s theorem',
  tex: r`\big[\bl r(\cos\te\theta+i\sin\te\theta)\big]^{\ye n}=\bl r^{\ye n}\big(\cos\ye n\te\theta+i\sin\ye n\te\theta\big)`,
  assume: r`$\ye n$ is a positive whole number. In the picture, height is the power. Drag to turn it.`,
  params: { r: [1.12, 0.8, 1.2, 0.01, 'r', 'bl'], q: [0.95, 0.2, 1.6, 0.01, r`\theta`, 'te'], n: [6, 1, 9, 1, 'n', 'ye'] },
  live: (p) => r`r^n=${f(p.r)}^{${p.n}}=${f(p.r ** p.n)}\qquad n\theta=${p.n}\cdot${f(deg(p.q), 0)}^\circ=${f(p.n * deg(p.q), 0)}^\circ`,
  three: (p, on) => ({ theta: lerp(-PI / 2, -1.05, on(2)), phi: lerp(1.54, 0.42, on(2)), dist: lerp(11.5, 13, on(2)), at: [0, 0, lerp(0, 1.7, on(2))] }),
  draw(g, p) {
    const h = 0.55 * g.on(2), pt = (k, lift = h) => [...polar(p.r ** k, p.q * k), k * lift], n = p.n, M = Math.max(1, p.r ** n);
    for (let i = 1; i <= Math.ceil(M); i++) g.circle([0, 0, 0], i, { c: C.dk, w: 1.5 }); g.circle([0, 0, 0], 1, { c: C.gy, w: 2 });
    g.seg([-M - 0.4, 0, 0], [M + 0.6, 0, 0], { c: C.gy, w: 1.5 }); g.seg([0, -M - 0.4, 0], [0, M + 0.6, 0], { c: C.gy, w: 1.5 }); g.label([M + 0.8, 0, 0], r`\text{Re}`, { c: C.gy, size: 0.8 }); g.label([0, M + 0.8, 0], r`\text{Im}`, { c: C.gy, size: 0.8, a: 1 - g.on(2) });
    if (h > 0.01) g.arrow([0, 0, 0], [0, 0, h * (n + 1)], { c: C.gy, w: 2, head: 9 });
    const top = lerp(Math.min(2, n), n, g.on(2)), c1 = g.on(1);
    g.path(range(121, (i) => pt((top * i) / 120)), { c: C.pu, w: 4, a: Math.max(c1, 0.001) });
    for (let k = 1; k <= n; k++) { const a = k === 1 ? 1 : k === 2 ? c1 : g.on(2); if (a < 0.01) continue; const P = pt(k), hot = k === n; g.arrow([0, 0, k * h], P, { c: k === 1 ? C.bl : hot ? C.ye : C.wh, w: k === 1 || hot ? 6 : 3, a }); g.label(P, k === 1 ? 'z' : `z^{${k}}`, { c: k === 1 ? C.bl : hot ? C.ye : C.wh, dy: 16, dx: 12, a }); if (h > 0.05) g.seg(P, [P[0], P[1], 0], { c: C.gy, w: 1, a: 0.5 * a }); }
    const e = g.on(4), F = [...polar(p.r ** n, p.q * n), 0]; g.arrow([0, 0, 0], F, { c: C.te, w: 7, a: e }); g.label(F, r`r^n,\ n\theta`, { c: C.te, dy: -18, a: e });
  },
  steps: [
    [r`z=\bl r(\cos\te\theta+i\sin\te\theta)`, r`Looking straight down at the complex plane. What happens when we multiply $z$ by itself again and again?`],
    [r`z^2=\bl r\cdot\bl r\big(\cos(\te\theta+\te\theta)+i\sin(\te\theta+\te\theta)\big)=\bl r^2(\cos2\te\theta+i\sin2\te\theta)`, r`Multiply lengths, add angles. One more turn of $\theta$, one more factor of $r$.`],
    [r`\text{Suppose, for some }k\ge1:\quad z^k=\bl r^k(\cos k\te\theta+i\sin k\te\theta)`, r`Tilt the view and stack the powers. The pattern looks clear, but we need a proof for every $n$. We know it is true for $k=1$. Now suppose it is true for one power $k$, and check the next one.`],
    [r`z^{k+1}=z^k\cdot z=\bl r^k\bl r\big(\cos(k\te\theta+\te\theta)+i\sin(k\te\theta+\te\theta)\big)`, r`Multiply by one more $z$. The product rule adds one more angle and one more length. So if it is true for $k$, it is true for $k+1$, and that climbs to every whole number.`],
    [r`z^{\ye n}=\bl r^{\ye n}(\cos\ye n\te\theta+i\sin\ye n\te\theta)`, r`The powers climb a spiral staircase: each step turns by $\theta$ and stretches by $r$. If $r>1$ it opens out, if $r<1$ it closes in, and if $r=1$ it stays on a cylinder.`],
  ],
  memory: { made: true, title: 'De Moivre de-moves the exponent', text: r`The exponent moves off the whole number and onto the parts: up on the $r$ as a power, and down in front of $\theta$ as a multiplier.` },
  checks: [() => { const l = R(0.7, 1.3), q = R(0, 6), n = RI(1, 9); let z = [1, 0]; const w = polar(l, q); for (let i = 0; i < n; i++) z = [z[0] * w[0] - z[1] * w[1], z[0] * w[1] + z[1] * w[0]]; return [z[0], l ** n * cos(n * q)]; }],
};

const roots = {
  slug: 'nth-roots', name: 'nth roots of a complex number',
  tex: r`z_k=\sqrt[\ye n]{\bl r}\left(\cos\frac{\te\theta+2\pi k}{\ye n}+i\sin\frac{\te\theta+2\pi k}{\ye n}\right),\quad k=0,\dots,\ye n-1`,
  assume: r`We solve $z^{\ye n}=w$ where $w=\bl r(\cos\te\theta+i\sin\te\theta)$ and $\bl r>0$.`,
  params: { r: [2.6, 0.4, 3, 0.05, 'r', 'bl'], q: [1.2, 0, 6.28, 0.01, r`\theta`, 'te'], n: [5, 2, 8, 1, 'n', 'ye'] },
  live: (p) => r`\sqrt[${p.n}]{${f(p.r)}}\approx ${f(p.r ** (1 / p.n), 3)}\qquad\tfrac{\theta}{n}=${f(deg(p.q) / p.n, 1)}^\circ\qquad\text{then every }${f(360 / p.n, 1)}^\circ`,
  view: [-4.2, 4.2, -3.15, 3.15],
  draw(g, p) {
    const w = polar(p.r, p.q), l = p.r ** (1 / p.n), Z = (k) => polar(l, (p.q + TAU * k) / p.n), e1 = g.on(1), e2 = g.on(2), e3 = g.on(3), e4 = g.on(4), o = [0, 0];
    g.axes({ x: r`\text{Re}`, y: r`\text{Im}` }); g.arrow(o, w, { c: C.bl, w: 5 }); g.label(w, 'w', { c: C.bl, dy: w[1] >= 0 ? 24 : -24 }); g.angle(o, 0, p.q, { c: C.te, r: 0.42, label: r`\theta`, a: 1 - 0.7 * e3 });
    g.circle(o, l, { c: C.pu, w: 2.5, a: e1, d: e1 }); g.label([0, -l], r`\sqrt[n]{r}`, { c: C.pu, dy: -18, dx: 12, a: e1 });
    if (e4 > 0.01) g.poly(range(p.n, Z), { c: C.or, fill: 0.18, w: 3, a: e4 * (p.n > 2 ? 1 : 0.8) });
    for (let k = 0; k < p.n; k++) { const s = k ? clamp(e3 * (p.n - 1) - k + 1) : e2; if (s < 0.01) continue; const q = Z(k); g.arrow(o, q, { c: k ? C.wh : C.ye, w: 5, a: s, d: s }); g.label(q, `z_{${k}}`, { c: k ? C.wh : C.ye, dx: 20 * (q[0] / l), dy: 20 * (q[1] / l), a: s }); if (k) g.arc(o, l * 0.55, (p.q + TAU * (k - 1)) / p.n, (p.q + TAU * k) / p.n, { c: k % 2 ? C.or : C.te, w: 4, a: s, d: s }); }
    if (e2 > 0.01) { const m = 1 - e3; g.path(range(81, (i) => { const t = 1 + ((p.n - 1) * i) / 80; return polar(l ** t, (p.q / p.n) * t); }), { c: C.ye, w: 2.5, dash: 7, a: e2 * m, d: e2 }); }
    g.handle(w, (x, y) => { p.r = hypot(x, y); p.q = wrap(atan2(y, x)); }, { c: C.bl });
  },
  steps: [
    [r`z^{\ye n}=w=\bl r(\cos\te\theta+i\sin\te\theta)`, r`We want every $z$ whose $n$th power is $w$. Drag $w$ anywhere.`],
    [r`z=\pu s(\cos\beta+i\sin\beta)\quad\text{so}\quad\pu s^{\,\ye n}(\cos\ye n\beta+i\sin\ye n\beta)=w`, r`Give the unknown its own length and angle, then use De Moivre. Matching lengths: $s^n=r$, so $s=\sqrt[n]{r}$. All answers lie on one circle.`],
    [r`\ye n\beta=\te\theta\quad\text{so}\quad\ye{\beta=\frac{\te\theta}{n}}`, r`Matching angles gives one answer right away. The dashed path shows its powers spinning out until they reach $w$.`],
    [r`\ye n\beta=\te\theta+2\pi k\quad\text{so}\quad\beta=\frac{\te\theta+2\pi k}{\ye n}`, r`But $\theta$ and $\theta+2\pi$ are the same direction. Angles may differ by any number of full turns, and dividing by $n$ turns those into different angles.`],
    [r`k=0,1,\dots,\ye n-1\quad\text{so}\quad\text{exactly }\ye n\text{ roots}`, r`At $k=n$ the angle has grown by a full $2\pi$, so the list repeats. Neighbors are $\frac{2\pi}{n}$ apart: the roots are the corners of a regular polygon.`],
  ],
  memory: { made: true, title: 'Slice the pizza', text: r`One circle with radius $\sqrt[n]{r}$. Cut it into $n$ equal slices. The first cut is at $\frac\theta n$, and each next one is $\frac{360^\circ}{n}$ further. Every cut is a root.` },
  checks: [() => { const l = R(0.4, 4), q = R(0, 6), n = RI(2, 8), k = RI(0, n - 1), a = (q + TAU * k) / n, z = polar(l ** (1 / n), a); let w = [1, 0]; for (let i = 0; i < n; i++) w = [w[0] * z[0] - w[1] * z[1], w[0] * z[1] + w[1] * z[0]]; return [w[0], l * cos(q)]; }],
};

export default { n: 8, name: 'Polar and complex numbers', short: 'Polar & complex', blurb: 'Location by distance and direction, and multiplication as turning.', formulas: [convert, rose, multiply, deMoivre, roots] };
