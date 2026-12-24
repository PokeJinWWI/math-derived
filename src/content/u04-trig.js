import { r, C, f, fs, lerp, mix, rot, polar, range, R, PI, TAU, deg, rad, clamp } from '../kit.js';

const arcLength = {
  slug: 'arc-length', name: 'Radians and arc length',
  tex: r`\ye{s}=\bl{r}\,\te{\theta}`,
  assume: r`$\te{\theta}$ is in radians. In degrees, convert first: multiply by $\frac{\pi}{180}$.`,
  params: { r: [2, 1, 2.6, 0.1, 'r', 'bl'], q: [2.4, 0.3, 6.28, 0.01, r`\theta`, 'te'] },
  live: (p) => r`s=${f(p.r)}\times${f(p.q)}=${f(p.r * p.q)}\qquad\theta=${f(p.q)}\text{ rad}=${f(deg(p.q), 0)}^\circ`,
  view: [-4.2, 4.2, -2.9, 2.9],
  draw(g, p) {
    const o = [0, 0], R0 = p.r, th = p.q;
    g.circle(o, R0, { c: C.gy, w: 2.5, d: g.on(0) });
    g.seg(o, [R0, 0], { c: C.bl, w: 5, d: g.on(0) }); g.label([R0 / 2, 0], 'r', { c: C.bl, dy: -18 });
    // a copy of the radius bends onto the circle
    const b = g.on(1);
    const bend = (a0, len, k) => range(41, (i) => { const s = (len * i) / 40, phi = (s / R0) * k; const q = k < 0.01 ? [0, s] : [R0 / k * (Math.cos(phi) - 1), (R0 / k) * Math.sin(phi)]; return rot([R0 + q[0], q[1]], a0); });
    const full = Math.floor(th), spread = g.on(2);
    if (g.on(0) > 0.5) g.path(bend(0, R0, b), { c: C.bl, w: 7, a: g.on(1) });
    g.seg(o, polar(R0, 1), { c: C.gy, w: 2, a: b }); g.angle(o, 0, 1, { a: b * (1 - spread), label: r`1\text{ rad}`, c: C.te, gap: 34 });
    for (let i = 0; i <= full; i++) { const k = Math.min(1, th - i); if (k <= 0.001) continue; const d = i ? clamp(spread * (full + 1) - i + 1) : spread > 0 ? 1 : 0; g.path(g.arcPts(o, R0, i, i + k), { c: i % 2 ? C.ye : C.or, w: 7, d, a: d }); if (k === 1 || k > 0.3) { const m = polar(R0, i + k / 2); g.label(m, k === 1 ? 'r' : r`${f(k)}r`, { c: i % 2 ? C.ye : C.or, dx: 20 * Math.cos(i + k / 2), dy: 20 * Math.sin(i + k / 2), a: d * (1 - g.on(3)) }); } }
    g.seg(o, polar(R0, th), { c: C.te, w: 3, a: spread }); g.angle(o, 0, th, { c: C.te, a: spread, label: r`\theta` });
    g.label(polar(R0, th / 2), r`s=r\theta`, { c: C.ye, dx: 44 * Math.cos(th / 2), dy: 28 * Math.sin(th / 2), a: g.on(3), size: 1.2 });
    g.handle(polar(R0, th), (x, y) => { p.q = (Math.atan2(y, x) + TAU) % TAU; }, { c: C.te, a: spread });
  },
  steps: [
    [r`\bl{r}`, 'Start with a circle and its radius. We want an angle unit that comes from the circle itself, not from a choice like 360.'],
    [r`\te{1\text{ radian}}:\quad\text{arc}=\bl{r}`, 'Bend one radius along the edge. The angle it covers is one radian. That is the definition, and it is the same angle for every circle size.'],
    [r`\te{\theta}=\text{the number of radii that fit along the arc}`, 'Lay down more radii. An angle in radians just counts them, including fractions.'],
    [r`\ye{s}=\te{\theta}\times\bl{r}`, r`$\theta$ copies of a length $r$ have total length $r\theta$. There is nothing more to it.`],
    [r`\te{\theta}=2\pi\quad\text{so}\quad\ye{s}=2\pi\bl{r}`, r`Check with a full turn: the circumference $2\pi r$ holds $2\pi\approx6.283$ radii. So $360^\circ=2\pi\text{ rad}$ and $1^\circ=\frac{\pi}{180}\text{ rad}$.`],
  ],
  memory: { made: true, title: 'Radian = radius-an', text: r`A radian is a radius, bent. Counting radians counts radii, so the arc is (number of radii) times (radius). If the answer looks far too big, you left $\theta$ in degrees.` },
  checks: [() => { const q = R(0.5, 3), th = R(0.1, 6), n = 20000; let s = 0; for (let i = 0; i < n; i++) s += Math.hypot(...[0, 1].map((k) => polar(q, (th * (i + 1)) / n)[k] - polar(q, (th * i) / n)[k])); return [s, q * th]; }],
};

const sector = {
  slug: 'sector-area', name: 'Sector area',
  tex: r`A=\tfrac12\bl{r}^2\te{\theta}`,
  assume: r`$\te{\theta}$ is in radians.`,
  params: { r: [2.4, 1.2, 2.8, 0.1, 'r', 'bl'], q: [1.8, 0.4, 3.1, 0.05, r`\theta`, 'te'] },
  live: (p) => r`A=\tfrac12(${f(p.r)})^2(${f(p.q)})=${f(0.5 * p.r ** 2 * p.q)}`,
  view: [-4.4, 4.4, -1.5, 4],
  draw(g, p) {
    const n = 14, u = g.on(2), e = g.on(3), c0 = [0, 0];
    const mid = PI / 2;
    g.sector(c0, p.r, mid - p.q / 2, mid + p.q / 2, { c: C.bl, fill: 0.25, a: 1 - g.on(1) });
    for (let i = 1; i <= n; i++) {
      const rho = (p.r * i) / n, L2 = (rho * p.q) / 2, k = 1 - u, col = i % 2 ? C.bl : C.ye;
      // arc of constant length whose curvature relaxes to zero
      const pts = range(33, (j) => { const s = lerp(-L2, L2, j / 32), ph = (s / rho) * k; return k < 0.01 ? [s, rho] : [(rho / k) * Math.sin(ph), rho + (rho / k) * (Math.cos(ph) - 1)]; });
      g.path(pts, { c: i === n ? C.ye : C.bl, w: (p.r / n) * g.sx * lerp(1.02, 0.78, g.on(1) * (1 - e)), a: g.on(1) * (i === n ? 0.95 : 0.25 + 0.45 * (i / n)) });
    }
    const B = p.r * p.q / 2;
    g.poly([[0, 0], [B, p.r], [-B, p.r]], { c: C.wh, fill: 0, w: 4, a: e });
    g.label([0, p.r], r`r\theta`, { c: C.ye, dy: 24, a: u, size: 1.2 }); g.seg([0, 0], [0, p.r], { c: C.bl, w: 3, dash: 7, a: e }); g.label([0, p.r / 2], 'r', { c: C.bl, at: 'w', dx: 10, a: e, size: 1.2 });
    const a = (1 - g.on(2)); const P1 = polar(p.r, mid - p.q / 2), P2 = polar(p.r, mid + p.q / 2);
    g.seg(c0, P1, { c: C.bl, w: 4, a }); g.seg(c0, P2, { c: C.bl, w: 4, a }); g.label(mix(c0, P1, 0.5), 'r', { c: C.bl, dx: 14, dy: -12, a }); g.angle(c0, mid - p.q / 2, mid + p.q / 2, { c: C.te, label: r`\theta`, a });
    const z = g.on(4); g.circle([-3.1, 0.1], 1, { c: C.gy, w: 2, a: z }); g.sector([-3.1, 0.1], 1, 0, p.q, { c: C.te, a: z }); g.label([-3.1, -1.15], r`\tfrac{\theta}{2\pi}\text{ of }\pi r^2`, { c: C.te, a: z });
  },
  steps: [
    [r`\text{radius }\bl{r},\quad\text{angle }\te{\theta}`, 'We want the area of this slice.'],
    [r`\text{ring at radius }x:\quad\text{length}=x\,\te{\theta}`, r`Slice it into thin curved strips. By the arc length formula, the strip at distance $x$ from the center has length $x\theta$.`],
    [r`\text{lengths grow steadily from }0\text{ to }\bl{r}\te{\theta}`, 'Straighten every strip. Each keeps its length and thickness, so the area does not change as the strips get thinner.'],
    [r`A=\tfrac12\cdot\text{base}\cdot\text{height}=\tfrac12(\bl{r}\te{\theta})(\bl{r})=\tfrac12\bl{r}^2\te{\theta}`, r`Because the lengths grow steadily, the strips stack into a triangle with base $r\theta$ and height $r$.`],
    [r`\frac{\te{\theta}}{2\pi}\cdot\pi\bl{r}^2=\tfrac12\bl{r}^2\te{\theta}`, r`The strips show why. For a strict proof, use proportion: equal angles cut equal areas, so the sector is $\frac{\theta}{2\pi}$ of the whole circle. Same answer.`],
  ],
  memory: { made: true, title: 'A slice is a triangle in disguise', text: r`You already know $\frac12bh$. For a slice, the base is the crust, $r\theta$, and the height is $r$. So $A=\frac12\cdot r\theta\cdot r$, or half of $r$ times the arc.` },
  checks: [() => { const q = R(1, 3), th = R(0.2, 6), n = 4000; let A = 0; for (let i = 0; i < n; i++) A += ((q * (i + 0.5)) / n) * th * (q / n); return [A, 0.5 * q * q * th]; }],
};

// ---- memory scene: signs by quadrant
const astc = {
  hint: 'Drag the point around. The lit letter tells you which functions are positive there.',
  params: { q: [0.7, 0, 6.28, 0.01, r`\theta`, 'te'] }, view: [-2.1, 2.1, -1.55, 1.55],
  draw(g, p) {
    const P = polar(1, p.q), quad = Math.floor((p.q % TAU) / (PI / 2)) % 4;
    [['A', 'All', 'positive', C.te], ['S', 'Students', 'sine', C.bl], ['T', 'Take', 'tangent', C.or], ['C', 'Calculus', 'cosine', C.ye]].forEach(([l, w, what, c], i) => {
      const sx = i === 0 || i === 3 ? 1 : -1, sy = i < 2 ? 1 : -1, on = i === quad ? 1 : 0.35;
      g.rect(0, 0, sx * 2.05, sy * 1.5, { c, w: 0, fill: i === quad ? 0.16 : 0.03 });
      g.label([sx * 1.5, sy * 1.05], l, { c, a: on, size: 3 }); g.text([sx * 1.5, sy * 0.62], w, { c, a: on }); g.text([sx * 1.5, sy * 0.4], what === 'positive' ? 'all are +' : `only ${what} is +`, { c: C.wh, a: on, size: 0.85 });
    });
    g.seg([-2.1, 0], [2.1, 0], { c: C.gy, w: 2 }); g.seg([0, -1.6], [0, 1.6], { c: C.gy, w: 2 }); g.circle([0, 0], 1, { w: 3 });
    g.seg([0, 0], [P[0], 0], { c: C.ye, w: 6 }); g.seg([P[0], 0], P, { c: C.bl, w: 6 }); g.seg([0, 0], P, { w: 3 }); g.handle(P, (x, y) => { p.q = (Math.atan2(y, x) + TAU) % TAU; }, { c: C.te });
  },
};

const unitCircle = {
  slug: 'unit-circle', name: 'The unit circle', kind: 'definition',
  tex: r`(x,y)=(\ye{\cos\theta},\ \bl{\sin\theta})\qquad\or{\tan\theta}=\frac{\bl{\sin\theta}}{\ye{\cos\theta}}`,
  assume: r`The circle has radius 1, and $\theta$ is measured counterclockwise from the positive x-axis. $\tan\theta$ needs $\cos\theta\neq0$.`,
  params: { q: [0.75, 0, 6.28, 0.01, r`\theta`, 'te'] },
  live: (p) => r`\theta=${f(deg(p.q), 0)}^\circ:\quad\cos\theta=${f(Math.cos(p.q), 3)},\ \sin\theta=${f(Math.sin(p.q), 3)},\ \tan\theta=${Math.abs(Math.cos(p.q)) < 0.005 ? r`\text{undefined}` : f(Math.tan(p.q), 3)}`,
  view: [-1.9, 2.1, -1.35, 1.35],
  draw(g, p) {
    const s1 = g.on(1), acute = clamp(p.q, 0.3, 1.3), th = lerp(acute, p.q, g.on(3)), H = lerp(1.55, 1, s1), P = polar(H, th), T = polar(H, th);
    g.axes({ step: 0.5, a: 0.4 + 0.6 * s1 }); g.circle([0, 0], 1, { c: C.wh, w: 3, d: g.on(2), a: g.on(2) });
    g.poly([[0, 0], [P[0], 0], P], { c: C.gy, fill: 0.12, w: 0 });
    g.seg([0, 0], [P[0], 0], { c: C.ye, w: 6, d: g.on(0) }); g.seg([P[0], 0], P, { c: C.bl, w: 6, d: g.on(0) }); g.seg([0, 0], P, { c: C.wh, w: 4, d: g.on(0) });
    if (Math.abs(P[1]) > 0.12 && Math.abs(P[0]) > 0.12) g.square([P[0], 0], [0, 0], P, {});
    const up = P[1] >= 0 ? 1 : -1, rt = P[0] >= 0 ? 1 : -1;
    g.label([P[0] / 2, 0], s1 > 0.5 ? r`\cos\theta` : r`\text{adj}`, { c: C.ye, dy: -20 * up }); g.label([P[0], P[1] / 2], s1 > 0.5 ? r`\sin\theta` : r`\text{opp}`, { c: C.bl, at: (rt > 0) !== (g.on(4) > 0.5) ? 'w' : 'e', dx: 10 * rt * (1 - 2 * g.on(4)) });
    g.label([P[0] / 2, P[1] / 2], s1 > 0.5 ? '1' : r`\text{hyp}`, { dy: 18 * up, dx: -14 * rt });
    g.angle([0, 0], 0, th, { c: C.te, label: r`\theta`, r: 0.2 });
    const t = Math.tan(th), z = g.on(4);
    if (Math.abs(Math.cos(th)) > 0.05) { g.seg([1, -3], [1, 3], { c: C.gy, w: 1.5, a: z }); g.seg(P[0] > 0 ? P : [0, 0], [1, t], { c: C.gy, w: 2, dash: 6, a: z }); g.seg([1, 0], [1, t], { c: C.or, w: 6, a: z, d: z }); g.label([1, clamp(t / 2, -0.9, 0.9)], r`\tan\theta`, { c: C.or, at: 'w', dx: 34, a: z }); }
    g.label(P, r`(\cos\theta,\sin\theta)`, { dy: 26 * up, dx: 26 * rt, a: g.during(2, 3), at: rt > 0 ? 'w' : 'e' });
    g.handle(T, (x, y) => { p.q = (Math.atan2(y, x) + TAU) % TAU; }, { c: C.te, a: g.on(2) });
  },
  steps: [
    [r`\ye{\cos\theta}=\frac{\ye{\text{adj}}}{\text{hyp}},\qquad\bl{\sin\theta}=\frac{\bl{\text{opp}}}{\text{hyp}}`, r`Start from right triangles. All triangles with the same angle are similar, so these ratios depend only on $\theta$.`],
    [r`\text{hyp}=1\quad\text{so}\quad\ye{\cos\theta}=\ye{\text{adj}},\quad\bl{\sin\theta}=\bl{\text{opp}}`, r`Since size does not matter, choose the easiest size. With hypotenuse 1, dividing does nothing, and the sides are the cosine and sine.`],
    [r`P=(\ye{\cos\theta},\,\bl{\sin\theta})`, r`Put the angle at the origin. The far corner is 1 away, so it lies on the unit circle, and its coordinates are the two sides.`],
    [r`\ye{\cos\theta=x},\qquad\bl{\sin\theta=y}\qquad\text{for every }\theta`, r`Triangles stop at $90^\circ$, but the point can keep going. So we define sine and cosine as the coordinates, for every angle, including the signs. This agrees with the triangles where both exist.`],
    [r`\or{\tan\theta}=\frac{y}{x}=\frac{\bl{\sin\theta}}{\ye{\cos\theta}}`, r`Tangent is the slope of the radius. Extend it to the line $x=1$: with run 1, the rise is the tangent. At $90^\circ$ it never meets that line, so tangent is undefined.`],
  ],
  memory: { title: 'SOH-CAH-TOA, then All Students Take Calculus', text: r`SOH: sine is opposite over hypotenuse. CAH: cosine is adjacent over hypotenuse. TOA: tangent is opposite over adjacent. For signs, go around the quadrants: All, Sine, Tangent, Cosine are positive. And cosine comes before sine alphabetically, like $x$ before $y$.`, scene: astc },
  checks: [() => { const t = R(0, 6), P = polar(1, t); return [P[0] ** 2 + P[1] ** 2, 1]; }, () => { const t = R(0.1, 1.4), h = R(1, 5); return [(h * Math.sin(t)) / h, Math.sin(t)]; }],
};

// ---- memory scene: the hand trick
const hand = {
  hint: 'Click a finger to fold it down, or use the slider.',
  params: { k: [1, 0, 4, 1, r`\text{finger}`, 'ye'] }, view: [-3.7, 3.7, -2.35, 2.75],
  draw(g, p) {
    const base = [0, -1.1], ang = [0, 30, 45, 60, 90];
    // left hand seen from the back: thumb at the right is 0°, little finger 90°
    const dir = [22, 62, 88, 112, 142], L0 = [1.95, 2.75, 3.0, 2.8, 2.3];
    g.circle([base[0], base[1] - 0.15], 1.02, { c: C.or, fill: 0.2, w: 4 });
    ang.forEach((a, i) => {
      const d = rad(dir[i]), down = i === p.k, s = polar(0.95, d, base), e = polar(down ? 1.25 : L0[i], d, base), c = down ? C.gy : i < p.k ? C.bl : C.ye;
      g.seg(s, e, { c, w: g.sx * 0.42, a: down ? 0.35 : 0.85 }); g.dot(e, { c, r: g.sx * 0.21, a: down ? 0.35 : 0.85 });
      g.label(polar(L0[i] + 0.42, d, base), `${a}^\\circ`, { c: down ? C.wh : C.gy, size: down ? 1.4 : 1 });
      g.button(polar((L0[i] + 0.9) / 2, d, base), g.sx * 0.6, () => { p.k = i; }); g.button(e, g.sx * 0.45, () => { p.k = i; });
    });
    const b = p.k, a = 4 - p.k;
    g.label([-3.6, -1.35], r`\sin ${ang[p.k]}^\circ=\tfrac{\sqrt{${b}}}{2}`, { c: C.bl, at: 'w', size: 1.25 }); g.label([3.6, -1.35], r`\cos ${ang[p.k]}^\circ=\tfrac{\sqrt{${a}}}{2}`, { c: C.ye, at: 'e', size: 1.25 });
    g.text([-3.6, -2.05], `${b} finger${b === 1 ? '' : 's'} below (thumb side)`, { c: C.bl, at: 'w', size: 0.8 }); g.text([3.6, -2.05], `${a} finger${a === 1 ? '' : 's'} above`, { c: C.ye, at: 'e', size: 0.8 });
  },
};

const special = {
  slug: 'special-angles', name: 'Special angles',
  tex: r`\begin{array}{c|ccccc}\theta&0^\circ&30^\circ&45^\circ&60^\circ&90^\circ\\\hline\bl{\sin\theta}&0&\frac12&\frac{\sqrt2}{2}&\frac{\sqrt3}{2}&1\end{array}`,
  assume: r`Cosine is the same list backward, because $\cos\theta=\sin(90^\circ-\theta)$.`,
  params: { k: [1, 0, 4, 1, r`\text{angle}`, 'te'] },
  live: (p) => { const a = [0, 30, 45, 60, 90][p.k]; return r`\sin ${a}^\circ=\frac{\sqrt{${p.k}}}{2}\approx ${f(Math.sin(rad(a)), 3)}\qquad\cos ${a}^\circ=\frac{\sqrt{${4 - p.k}}}{2}\approx ${f(Math.cos(rad(a)), 3)}`; },
  view: (p, on) => mix([-0.35, 1.5, -0.25, 1.05], [-0.35, 1.7, -0.2, 1.12], on(4)),
  draw(g, p) {
    const h = Math.sqrt(3) / 2, A = 1 - g.on(4), cut = g.on(1), iso = g.during(4, 4), tb = g.on(5);
    if (A > 0.01) {
      g.poly([[0, 0], [0.5, 0], [0.5, h]], { c: C.bl, a: A, fill: 0.25, w: 4 });
      g.poly([[0.5 + 0.12 * cut, 0], [1 + 0.12 * cut, 0], [0.5 + 0.12 * cut, h]], { c: C.gy, a: A * (1 - 0.6 * cut), fill: 0.15, w: 3 });
      g.label([0.25, h / 2], '1', { a: A, dx: -16, dy: 8, size: 1.2 }); g.label([0.8 + 0.12 * cut, h / 2], '1', { a: A * (1 - 0.6 * cut), dx: 10, dy: 8, size: 1.2 });
      g.label([0.25, 0], cut > 0.5 ? r`\tfrac12` : '', { c: C.ye, a: A * cut, dy: -26, size: 1.2 }); g.label([0.5, 0], '1', { a: A * (1 - cut), dy: -18, size: 1.2 });
      g.label([0.5, h * 0.34], r`\tfrac{\sqrt3}{2}`, { c: C.or, a: A * g.on(2), dx: -20, size: 1.2 }); g.seg([0.5, 0], [0.5, h], { c: C.or, w: 5, a: A * g.on(2) }); g.square([0.5, 0], [0, 0], [0.5, h], { a: A * cut });
      g.angle([0, 0], 0, PI / 3, { a: A, label: r`60^\circ`, c: C.te }); g.angle([0.5, h], -PI / 2 - PI / 6, -PI / 2, { a: A * cut, label: r`30^\circ`, c: C.pu, gap: 24 });
    }
    if (iso > 0.01) { const a = Math.SQRT1_2; g.poly([[0, 0], [a, 0], [a, a]], { c: C.bl, a: iso, fill: 0.25, w: 4 }); g.square([a, 0], [0, 0], [a, a], { a: iso }); g.label([a / 2, 0], 'a', { c: C.ye, a: iso, dy: -18, size: 1.2 }); g.label([a, a / 2], 'a', { c: C.or, a: iso, dx: 16, size: 1.2 }); g.label([a / 2, a / 2], '1', { a: iso, dx: -14, dy: 12, size: 1.2 }); g.angle([0, 0], 0, PI / 4, { a: iso, label: r`45^\circ`, c: C.te }); g.angle([a, a], -PI * 0.75, -PI / 2, { a: iso, label: r`45^\circ`, c: C.pu, gap: 24 }); }
    if (tb > 0.01) {
      g.arc([0, 0], 1, 0, PI / 2, { c: C.wh, w: 3, a: tb }); g.seg([0, 0], [1.08, 0], { c: C.gy, w: 2, a: tb }); g.seg([0, 0], [0, 1.08], { c: C.gy, w: 2, a: tb });
      [0, 30, 45, 60, 90].forEach((d, i) => { const P = polar(1, rad(d)), on = i === p.k; g.seg([0, 0], P, { c: C.gy, w: 2, a: tb * (on ? 1 : 0.35) }); if (on) { g.seg([P[0], 0], P, { c: C.bl, w: 6, a: tb }); g.seg([0, 0], [P[0], 0], { c: C.ye, w: 6, a: tb }); } g.dot(P, { c: on ? C.te : C.gy, r: on ? 10 : 6, a: tb }); g.label(P, r`\sin ${d}^\circ=\tfrac{\sqrt{${i}}}{2}`, { at: 'w', dx: 16, dy: i === 4 ? 14 : 4, c: on ? C.bl : C.gy, a: tb, size: on ? 1.15 : 0.95 }); g.button(P, 24, () => { p.k = i; }); });
    }
  },
  steps: [
    [r`\text{equilateral triangle, side }1`, r`All three angles are $60^\circ$. We use side 1 so that it fits the unit circle.`],
    [r`\text{base}=\ye{\tfrac12},\quad\text{angles }\pu{30^\circ},\ \te{60^\circ},\ 90^\circ`, r`Cut it down the middle. The base is halved, and so is the top angle.`],
    [r`\or{\text{height}}=\sqrt{1^2-\left(\tfrac12\right)^2}=\sqrt{\tfrac34}=\or{\frac{\sqrt3}{2}}`, r`The Pythagorean theorem gives the third side.`],
    [r`\sin30^\circ=\ye{\tfrac12}=\cos60^\circ,\qquad\sin60^\circ=\or{\tfrac{\sqrt3}{2}}=\cos30^\circ`, r`The hypotenuse is 1, so each sine is just the opposite side. One triangle gives both angles.`],
    [r`a^2+a^2=1\quad\text{so}\quad a=\tfrac{1}{\sqrt2}=\tfrac{\sqrt2}{2}=\sin45^\circ=\cos45^\circ`, r`For $45^\circ$ the legs are equal. Solve $2a^2=1$, then multiply top and bottom by $\sqrt2$.`],
    [r`\frac{\sqrt0}{2},\;\frac{\sqrt1}{2},\;\frac{\sqrt2}{2},\;\frac{\sqrt3}{2},\;\frac{\sqrt4}{2}`, r`Write 0, $\frac12$ and 1 the same way and a pattern appears. Counting 0, 1, 2, 3, 4 under the root is the whole table.`],
  ],
  memory: { title: 'The left-hand trick', text: r`Hold up your left hand with its back facing you, thumb out to the right. Thumb is $0^\circ$, then 30, 45, 60, and the little finger is $90^\circ$. Fold down the angle you want. Fingers on the thumb side go under the root for sine, the others for cosine. Divide by 2.`, scene: hand },
  checks: [0, 30, 45, 60, 90].map((a, i) => () => [Math.sin(rad(a)), Math.sqrt(i) / 2]),
};

const sinusoid = {
  slug: 'sinusoids', name: 'Sinusoidal functions',
  tex: r`y=\bl{A}\sin\big(\ye{B}(x-\te{C})\big)+\pu{D},\qquad\text{period}=\frac{2\pi}{\ye{B}}`,
  assume: r`$\bl{A}>0$ and $\ye{B}>0$. If $A$ is negative, the amplitude is $|A|$ and the wave is flipped. Drag the picture to look around in 3D.`,
  params: { A: [1.5, 0.5, 2, 0.1, 'A', 'bl'], B: [2, 0.5, 3, 0.25, 'B', 'ye'], C: [1, -2, 3, 0.1, 'C', 'te'], D: [0.6, -1.5, 1.5, 0.1, 'D', 'pu'] },
  live: (p) => r`\text{high }${f(p.D + p.A)},\quad\text{low }${f(p.D - p.A)},\quad\text{period }\tfrac{2\pi}{${f(p.B)}}\approx ${f(TAU / p.B)}`,
  three: (p, on) => ({ theta: lerp(-0.62, -PI / 2, on(1)), phi: lerp(0.35, 0, on(1)), dist: lerp(15, 14.5, on(1)), at: [lerp(2.6, 3.2, on(1)), 0, 0] }),
  draw(g, p) {
    const A = lerp(1, p.A, g.on(1)), D = p.D * g.on(2), B = lerp(1, p.B, g.on(3)), c = p.C * g.on(4), X = 8.6, flat = 1 - g.on(1);
    const H = (x) => [x, -A * Math.cos(B * (x - c)), A * Math.sin(B * (x - c)) + D], W = (x) => [x, 0, A * Math.sin(B * (x - c)) + D];
    g.arrow([-2.4, 0, 0], [X + 0.6, 0, 0], { c: C.gy, w: 2, head: 10 }); g.label([X + 0.9, 0, 0], 'x', { c: C.gy }); g.arrow([0, 0, -2.9], [0, 0, 2.9], { c: C.gy, w: 2, head: 10 }); g.label([0, 0, 3.1], 'y', { c: C.gy });
    { const fl = g.on(1); for (let k = 1; k <= 5; k++) { const x = (k * PI) / 2; g.seg([x, 0, -0.07], [x, 0, 0.07], { c: C.gy, w: 2, a: fl }); g.label([x, 0, 0], ['', r`\tfrac{\pi}{2}`, r`\pi`, r`\tfrac{3\pi}{2}`, r`2\pi`, r`\tfrac{5\pi}{2}`][k], { c: C.gy, dy: -17, size: 0.72, a: fl }); } for (const y of [-2, -1, 1, 2]) { g.seg([-0.07, 0, y], [0.07, 0, y], { c: C.gy, w: 2, a: fl }); g.label([0, 0, y], `${y}`, { c: C.gy, at: 'e', dx: -9, size: 0.72, a: fl }); } }
    const xs = range(261, (i) => -2 + ((X + 2) * i) / 260);
    if (flat > 0.01) { g.path(range(61, (i) => [0, Math.cos((TAU * i) / 60), Math.sin((TAU * i) / 60)]), { c: C.gy, w: 3, a: flat }); g.path(xs.filter((x) => x >= 0).map(H), { c: C.or, w: 4, a: flat, d: g.on(0) }); for (let x = 0; x <= X; x += 0.35) g.seg([x, 0, 0], H(x), { c: C.dk, w: 1.5, a: flat * 0.9 * g.on(0) }); }
    if (g.on(1) > 0.01) g.path(xs.map((x) => [x, 0, Math.sin(x)]), { c: C.gy, w: 2, a: g.on(1) * 0.7 });
    g.path(xs.map(W), { c: C.wh, w: 5, a: Math.max(g.on(1), 0.001) });
    const mid = g.on(2); g.seg([-2, 0, D], [X, 0, D], { c: C.pu, w: 3, a: mid, dash: 9 }); g.label([-2, 0, D], 'D', { c: C.pu, at: 'e', dx: -8, a: mid });
    const pk = c + PI / 2 / B; g.arrow([pk, 0, D], [pk, 0, D + A], { c: C.bl, w: 5, a: g.on(1) }); g.label([pk, 0, D + A / 2], 'A', { c: C.bl, at: 'e', dx: -10, a: g.on(1) });
    const T = TAU / B, e = g.on(3), z = D - A - 0.35; g.seg([c, 0, z], [c + T, 0, z], { c: C.ye, w: 5, a: e }); for (const x of [c, c + T]) g.seg([x, 0, z - 0.12], [x, 0, z + 0.12], { c: C.ye, w: 4, a: e }); g.label([c + T / 2, 0, z], r`\tfrac{2\pi}{B}`, { c: C.ye, dy: -24, a: e });
    const s = g.on(4); g.arrow([0, 0, D], [c, 0, D], { c: C.te, w: 5, a: s }); g.dot([c, 0, D], { c: C.te, r: 8, a: s }); g.label([c / 2, 0, D], 'C', { c: C.te, dy: -18, a: s * (Math.abs(p.C) > 0.3 ? 1 : 0) });
  },
  steps: [
    [r`y=\sin x`, r`A point goes around the unit circle while $x$ moves forward. In 3D that is a spring. Drag to look from the side: its height is the sine wave.`],
    [r`y=\bl{A}\sin x\qquad-1\le\sin x\le1\quad\text{so}\quad-\bl{A}\le y\le\bl{A}`, r`Seen from the side. Sine stays between $-1$ and 1, so multiplying by $A$ gives heights from $-A$ to $A$. $A$ is the amplitude.`],
    [r`y=\bl{A}\sin x+\pu{D}`, r`Adding $D$ lifts every point. The midline is $y=D$, the high is $D+A$ and the low is $D-A$.`],
    [r`\ye{B}x=2\pi\quad\text{so}\quad x=\frac{2\pi}{\ye{B}}=\text{period}`, r`One full wave happens when the input of sine goes from 0 to $2\pi$. That input is now $Bx$, so solve for $x$. A bigger $B$ means a shorter wave.`],
    [r`\ye{B}(x-\te{C})=0\quad\text{so}\quad x=\te{C}`, r`The wave starts when the inside is 0. That is now at $x=C$, so the graph shifts right by $C$. Factor $B$ out first, or you will read the wrong shift.`],
    [r`y=\bl{A}\sin\big(\ye{B}(x-\te{C})\big)+\pu{D}`, r`All four together. To build one from data: $A$ is half of high minus low, $D$ is their average, and $B$ is $2\pi$ over the period.`],
  ],
  memory: { made: true, title: 'A-B-C-D: Altitude, Beat, Crawl, Drift', text: r`Altitude: how tall ($A$). Beat: how fast it repeats ($B$ waves in $2\pi$). Crawl: how far sideways ($C$). Drift: how far up ($D$). The letters are already in order in the formula.` },
  checks: [() => { const A = R(0.5, 3), B = R(0.5, 4), c = R(-2, 2), D = R(-2, 2), x = R(-5, 5), y = (q) => A * Math.sin(B * (q - c)) + D; return [y(x + TAU / B), y(x)]; }, () => { const A = R(0.5, 3), B = R(0.5, 4), c = R(-2, 2), D = R(-2, 2); return [A * Math.sin(B * (c + PI / 2 / B - c)) + D, A + D]; }],
};

export default { n: 4, name: 'Trigonometric functions', short: 'Trig functions', blurb: 'Angles measured in radii, and coordinates on a circle.', formulas: [arcLength, sector, unitCircle, special, sinusoid] };
