// Problem types from chapter 2. Every problem here was written for this app: never copy the textbook's.
import { r, C, f, lerp, range, PI, TAU } from '../../kit.js';

const L = (x) => 3 * Math.sin(x), Q = (x) => 2 * Math.cos(x) ** 2;
const trigEquation = {
  slug: 'solve-trig-equations', name: 'Solve a trig equation', ch: [2, 8],
  spot: [r`The unknown is inside a trig function, and the question says “solve” or “find all”.`, r`There is an interval such as $0\le x<2\pi$, or you are asked for every solution.`, r`If it says “prove” or “verify” instead, it is an identity. That is a different job: there is nothing to solve for.`],
  idea: r`There are two separate jobs. First comes algebra: treat $\sin x$ as one number and solve for that number. Then comes the unit circle: find every angle that gives that number.`,
  plan: [
    ['Get one trig function', r`If both $\sin x$ and $\cos x$ appear, use $\sin^2x+\cos^2x=1$ to replace the squared one.`],
    ['Move everything to one side', 'You need 0 on the other side before you can factor.'],
    ['Factor and set each factor to 0', r`This gives values of $\sin x$ or $\cos x$, not angles yet.`],
    ['Throw out impossible values', r`Sine and cosine are never above 1 or below $-1$.`],
    ['Find every angle on the circle', r`Most values happen at two angles in one turn. Keep the ones in the interval.`],
  ],
  ask: r`Solve $3\sin x=2\cos^2x$ for $0\le x<2\pi$.`,
  params: { x: [1.2, 0, 6.28, 0.01, 'x', 'ye'] },
  liveLabel: 'Try a value of x. Are the two sides equal?',
  live: (p) => r`\bl{3\sin(${f(p.x)})}=${f(L(p.x))}\qquad\te{2\cos^2(${f(p.x)})}=${f(Q(p.x))}`,
  view: (p, on) => { const k = on(4) * (1 - on(6)); return [[-0.7, -2.3], [7, 2.3], [-3.5, -2.3], [3.5, 1.4]].map(([a, b]) => lerp(a, b, k)); },
  draw(g, p) {
    const k = g.during(4, 5), a = 1 - k, end = g.on(6);
    // the two sides as graphs
    if (a > 0.01) {
      const B = g.bounds;
      g.arrow([-0.5, 0], [6.95, 0], { c: C.gy, w: 2, a, head: 11 }); g.label([6.95, 0], 'x', { c: C.gy, dy: 18, a });
      g.arrow([0, -3.4], [0, 3.5], { c: C.gy, w: 2, a, head: 11 }); g.label([0, 3.5], 'y', { c: C.gy, dx: 16, dy: -6, a });
      for (const y of [-3, -2, -1, 1, 2, 3]) { g.seg([0, y], [TAU, y], { c: C.dk, w: 1, a: 0.5 * a }); g.label([0, y], `${y}`, { c: C.gy, at: 'e', dx: -8, size: 0.72, a, tick: true }); }
      [r`\tfrac{\pi}{2}`, r`\pi`, r`\tfrac{3\pi}{2}`, r`2\pi`].forEach((s, i) => { const x = ((i + 1) * PI) / 2; g.seg([x, B[2]], [x, B[3]], { c: C.dk, w: 1, a: 0.5 * a }); g.label([x, 0], s, { c: C.gy, dx: i === 1 ? -11 : 12, dy: -17, size: 0.76, a, tick: true }); });
      g.plot(L, 0, TAU, { c: C.bl, w: 5, a, d: g.on(0) }); g.plot(Q, 0, TAU, { c: C.te, w: 5, a, d: g.on(0) });
      g.label([4.1, L(4.1)], r`y=3\sin x`, { c: C.bl, at: 'e', dx: -12, dy: -8, a }); g.label([3.75, 1.5], r`y=2\cos^2x`, { c: C.te, at: 'w', dx: 10, dy: 12, a });
      for (const [x, s] of [[PI / 6, r`\tfrac{\pi}{6}`], [(5 * PI) / 6, r`\tfrac{5\pi}{6}`]]) { g.seg([x, 0], [x, 1.5], { c: C.or, w: 3, dash: 7, a: end }); g.dot([x, 1.5], { c: C.or, r: 9, a: end }); g.label([x, 0], s, { c: C.or, dy: -20, a: end }); }
      g.seg([p.x, L(p.x)], [p.x, Q(p.x)], { c: C.ye, w: 4, a: a * (1 - end) });
      g.dot([p.x, L(p.x)], { c: C.bl, r: 6, a }); g.dot([p.x, Q(p.x)], { c: C.te, r: 6, a });
      g.handle([p.x, 0], (x) => { p.x = Math.min(6.28, Math.max(0, x)); }, { a });
    }
    // which angles have that sine
    if (k > 0.01) {
      const two = g.on(5);
      g.arrow([-1.5, 0], [1.6, 0], { c: C.gy, w: 2, a: k, head: 11 }); g.label([1.6, 0], r`\cos x`, { c: C.gy, at: 'w', dx: 6, a: k });
      g.arrow([0, -2.3], [0, 1.4], { c: C.gy, w: 2, a: k, head: 11 }); g.label([0, 1.4], r`\sin x`, { c: C.gy, at: 'w', dx: 10, a: k });
      g.circle([0, 0], 1, { c: C.wh, w: 3, a: k });
      g.seg([-1.5, 0.5], [1.5, 0.5], { c: C.ye, w: 3, dash: 9, a: k }); g.label([-1.5, 0.5], r`\sin x=\tfrac12`, { c: C.ye, dy: 22, a: k });
      g.seg([-1.5, -2], [1.5, -2], { c: C.re, w: 3, dash: 9, a: k }); g.label([-1.5, -2], r`\sin x=-2`, { c: C.re, dy: 18, a: k }); g.text([0, -1.5], 'never touches the circle', { c: C.re, size: 0.85, a: k * (1 - two) });
      const c = Math.sqrt(3) / 2, P = [c, 0.5], N = [-c, 0.5];
      g.seg([0, 0], P, { c: C.or, w: 4, a: k * two }); g.seg([0, 0], N, { c: C.pu, w: 4, a: k * two });
      g.angle([0, 0], 0, PI / 6, { c: C.or, a: k * two, r: 0.42, label: r`\tfrac{\pi}{6}` }); g.angle([0, 0], 0, (5 * PI) / 6, { c: C.pu, a: k * two, r: 0.24, fill: 0.1 }); g.label([0, 0.24], r`\tfrac{5\pi}{6}`, { c: C.pu, dx: -16, dy: 18, a: k * two });
      g.dot(P, { c: C.or, r: 9, a: k }); g.dot(N, { c: C.pu, r: 9, a: k });
    }
  },
  steps: [
    [r`\bl{3\sin x}=\te{2\cos^2x}`, r`Write the problem down first. We want every $x$ from 0 up to, but not including, $2\pi$ where the two sides are equal. On the graph, that is where the curves cross.`],
    [r`3\sin x=2(1-\sin^2x)`, r`There are two different trig functions, so we cannot factor yet. Since $\sin^2x+\cos^2x=1$, we can write $\cos^2x$ as $1-\sin^2x$. Now everything is in terms of $\sin x$.`],
    [r`2\sin^2x+3\sin x-2=0`, r`Multiply out the right side and move every term to the left. This is a quadratic. Its unknown is $\sin x$ instead of $x$.`],
    [r`(2\sin x-1)(\sin x+2)=0`, r`Factor it the same way as $2u^2+3u-2=(2u-1)(u+2)$, where $u=\sin x$. A product is 0 only when one of its factors is 0.`],
    [r`\sin x=\tfrac12\quad\text{or}\quad\sin x=-2`, r`Set each factor equal to 0. Sine is a height on the unit circle, so it is never below $-1$. That makes $\sin x=-2$ impossible. Say so in your work. Do not just drop it.`],
    [r`x=\frac{\pi}{6}\quad\text{or}\quad x=\pi-\frac{\pi}{6}=\frac{5\pi}{6}`, r`Now find the angles. The height $\frac12$ happens twice in one turn: at $\frac{\pi}{6}$ and at its mirror image across the vertical axis.`],
    [r`3\cdot\tfrac12=\tfrac32\qquad 2\left(\pm\tfrac{\sqrt3}{2}\right)^2=2\cdot\tfrac34=\tfrac32`, r`Check in the original equation. At both angles sine is $\frac12$. Cosine is $\frac{\sqrt3}{2}$ at one and $-\frac{\sqrt3}{2}$ at the other, and squaring makes those the same. Both sides match.`],
    [r`x=\frac{\pi}{6},\ \frac{5\pi}{6}`, r`That is the answer for this interval. If the question asks for all solutions, go around again: $x=\frac{\pi}{6}+2\pi n$ or $x=\frac{5\pi}{6}+2\pi n$, where $n$ is any integer.`],
  ],
  watch: [
    { t: 'Dividing by a trig function', why: r`In $\sin x\cos x=\sin x$, dividing by $\sin x$ loses every solution where $\sin x=0$. Move everything to one side and factor.`, bad: r`$\cos x=1$, so $x=0$`, good: r`$\sin x(\cos x-1)=0$, so $x=0$ or $x=\pi$` },
    { t: 'Stopping at one angle', why: r`The calculator gives one angle. The circle usually has a second one.`, bad: r`$\sin x=\frac12$, so $x=\frac{\pi}{6}$`, good: r`$\sin x=\frac12$, so $x=\frac{\pi}{6}$ or $x=\frac{5\pi}{6}$` },
    { t: 'Including the end of the interval', why: r`$0\le x<2\pi$ includes 0 but not $2\pi$. They are the same point on the circle, so counting both would count it twice.`, bad: r`$\cos x=1$, so $x=0,\ 2\pi$`, good: r`$\cos x=1$, so $x=0$` },
    { t: 'Leaving n undefined', why: r`If you write $+2\pi n$, say what $n$ is.`, bad: r`$x=\frac{\pi}{6}+2\pi n$`, good: r`$x=\frac{\pi}{6}+2\pi n$, where $n$ is any integer` },
  ],
  formulas: [['pythagorean-identities', r`Step 2 swaps $\cos^2x$ for $1-\sin^2x$.`], ['unit-circle', 'Why sine is a height, and why it stays between −1 and 1.'], ['special-angles', r`Where $\sin\frac{\pi}{6}=\frac12$ comes from.`], ['quadratic-formula', 'Use it when the quadratic does not factor.'], ['double-angle', r`Use it first if the equation has $\sin2x$ or $\cos2x$.`]],
  // the answers work, and nothing else in the interval does
  checks: [() => [L(PI / 6), Q(PI / 6)], () => [L((5 * PI) / 6), Q((5 * PI) / 6)], () => { let n = 0; for (let i = 0; i < 4000; i++) { const h = (x) => L(x) - Q(x), a = (TAU * (i + 0.37)) / 4001; if (h(a) * h(a + TAU / 4001) < 0) n++; } return [n, 2]; }, () => { const u = Math.random() * 4 - 2; return [2 * u * u + 3 * u - 2, (2 * u - 1) * (u + 2)]; }],
};

const H = (t) => 50 * Math.cos((PI / 3) * (t - 5)) + 80, S = 20; // S meters per unit of height in the picture
const waveModel = {
  slug: 'model-a-wave', name: 'Write a wave from a word problem', ch: [2, 8],
  spot: ['Something goes up and down on a regular schedule: a wheel, a tide, a swing, hours of daylight.', 'You are given a highest and a lowest value, and when they happen.', 'You are asked to write a function, then use it to predict a value.'],
  idea: r`A wave needs only four numbers. The highest and lowest values give the two vertical ones, $A$ and $D$. The times give the two horizontal ones, $B$ and $C$. Find them one at a time, and the function writes itself.`,
  plan: [
    ['Define your variables', 'Say what each letter measures, with units.'],
    ['Mark the high and the low on a sketch', 'Each is a point: a time and a height.'],
    ['Use the heights', r`$D$ is halfway between them. $A$ is the distance from the middle to the top.`],
    ['Use the times', r`From a low to the next high is half a period. Then $B$ is $2\pi$ divided by the period.`],
    ['Choose where the wave starts', r`Cosine starts at a high, so let $C$ be the time of a high.`],
    ['Test a point you did not use', 'If the low comes out right, the function is right.'],
  ],
  ask: 'The tip of a wind turbine blade moves in a circle at a steady speed. It is at its lowest, 30 meters above the ground, 2 seconds after you start a timer. It next reaches its highest, 130 meters, at 5 seconds. Write a function for the height of the tip, and find the height at 4.5 seconds.',
  params: { t: [1, 0, 11, 0.1, 't', 'or'] },
  liveLabel: 'Watch the marked blade',
  live: (p) => r`t=${f(p.t)}\text{ s}\qquad h=${f(H(p.t))}\text{ m}`,
  view: [-7, 12.4, -0.9, 7.7],
  draw(g, p) {
    const hub = [-3.8, 4], tip = (t, k = 0) => { const q = (PI / 3) * (t - 5) + (k * TAU) / 3; return [hub[0] + 2.5 * Math.sin(q), hub[1] + 2.5 * Math.cos(q)]; }, P = (t) => [t, H(t) / S], w = g.on(6);
    // turbine, at the same height scale as the graph
    g.seg([-7, 0], [-0.9, 0], { c: C.gy, w: 3 }); g.poly([[-4, 0], [-3.6, 0], [-3.72, 4], [-3.88, 4]], { c: C.gy, fill: 0.5, w: 0 });
    g.circle(hub, 2.5, { c: C.dk, w: 2 });
    for (const k of [1, 2]) g.seg(hub, tip(p.t, k), { c: C.gy, w: 5 });
    g.seg(hub, tip(p.t), { c: C.wh, w: 6 }); g.dot(hub, { c: C.gy, r: 7 }); g.dot(tip(p.t), { c: C.or, r: 8 });
    // axes
    for (let t = 1; t <= 11; t++) { g.seg([t, 0], [t, 7], { c: C.dk, w: 1, a: 0.5 }); g.label([t, 0], `${t}`, { c: C.gy, dy: -14, size: 0.72, tick: true, a: g.sx > 26 || t % 2 === 0 ? 1 : 0 }); }
    for (let i = 1; i <= 7; i++) { g.seg([0, i], [11.4, i], { c: C.dk, w: 1, a: 0.5 }); g.label([0, i], `${i * S}`, { c: C.gy, at: 'e', dx: -7, size: 0.72, tick: true, a: g.sx > 26 || i % 2 === 0 ? 1 : 0 }); }
    g.arrow([0, 0], [11.9, 0], { c: C.gy, w: 2, head: 11 }); g.label([11.9, 0], r`t\text{ (s)}`, { c: C.gy, dy: 18, size: 0.85 });
    g.arrow([0, 0], [0, 7.6], { c: C.gy, w: 2, head: 11 }); g.label([0, 7.6], r`h\text{ (m)}`, { c: C.gy, at: 'w', dx: 9, dy: -4, size: 0.85 });
    // heights, then times
    const mid = g.on(1), amp = g.on(2), half = g.during(3, 3), per = g.on(4), st = g.on(5);
    for (const [x0, x1] of [[-6.3, -1.3], [0, 11.4]]) g.seg([x0, 4], [x1, 4], { c: C.pu, w: 3, dash: 9, a: mid }); g.label([8, 4], 'h=80', { c: C.pu, dy: 15, a: mid });
    g.arrow([5, 4], [5, 6.5], { c: C.bl, w: 5, a: amp * (1 - w), d: amp }); g.label([5, 5.2], '50', { c: C.bl, at: 'w', dx: 9, a: amp * (1 - w) });
    const bar = (x0, x1, s, a) => { g.seg([x0, 2.6], [x1, 2.6], { c: C.ye, w: 5, a }); for (const x of [x0, x1]) g.seg([x, 2.42], [x, 2.78], { c: C.ye, w: 4, a }); g.label([x1, 2.6], s, { c: C.ye, at: 'w', dx: 9, a }); };
    bar(2, 5, r`3\text{ s}`, half); bar(2, 8, r`6\text{ s}`, Math.max(0, per - st));
    g.seg([5, 0], [5, 6.5], { c: C.te, w: 4, dash: 8, a: st * (1 - g.on(7)) }); g.label([5, 0.6], 't=5', { c: C.te, at: 'w', dx: 9, a: st * (1 - g.on(7)) });
    g.path(range(166, (i) => P(i / 15)), { c: C.wh, w: 5, a: w, d: w });
    const lo = P(2), hi = P(5), chk = g.during(7, 7);
    g.dot(lo, { c: C.re, r: 9 + 5 * chk }); g.label([2, 0.6], '(2,30)', { c: C.re }); g.dot(hi, { c: C.re, r: 9 }); g.label(hi, '(5,130)', { c: C.re, at: 'w', dx: 10, dy: 15 });
    const now = P(p.t), last = g.on(8), an = P(4.5);
    g.seg(tip(p.t), now, { c: C.or, w: 2, dash: 6, a: 0.7 * w * (1 - last) }); g.handle(now, (x) => { p.t = Math.min(11, Math.max(0, x)); }, { c: C.or, a: w });
    g.seg([4.5, 0], an, { c: C.ye, w: 3, dash: 7, a: last }); g.dot(an, { c: C.ye, r: 9, a: last }); g.label([4.5, 0], r`h(4.5)\approx123.301`, { c: C.ye, dy: -Math.max(34, 1.2 * g.sx), a: last });
  },
  steps: [
    [r`\text{low: }(2,30)\qquad\text{high: }(5,130)`, r`Let $t$ be the time in seconds and $h(t)$ the height of the tip in meters. Each sentence of the problem gives one point. Because the blade turns at a steady speed, its height is a sine or cosine wave.`],
    [r`\pu{D}=\frac{130+30}{2}=\pu{80}`, r`The middle of the wave is the average of the highest and lowest heights. The midline is $h=80$, which is also the height of the hub.`],
    [r`\bl{A}=130-80=\bl{50}`, r`The amplitude $A$ is the distance from the middle to the top. Here that is the length of the blade.`],
    [r`5-2=3\text{ seconds is half a period}`, r`Going from the lowest point to the highest is half a turn, not a full one. A full turn brings the tip back to where it was, so the period is $2\cdot3=6$ seconds.`],
    [r`\ye{B}=\frac{2\pi}{6}=\ye{\frac{\pi}{3}}`, r`The inside of cosine must go through $2\pi$ in one period. So $B$ is $2\pi$ divided by the period: how much angle passes each second.`],
    [r`\te{C}=5`, r`Cosine starts at its highest value. Our wave is at its highest when $t=5$, so shift cosine right by 5.`],
    [r`h(t)=\bl{50}\cos\left(\ye{\frac{\pi}{3}}(t-\te{5})\right)+\pu{80}`, r`Put the four numbers into $A\cos(B(t-C))+D$. The marked blade and the point on the graph now move together.`],
    [r`h(2)=50\cos(-\pi)+80=50(-1)+80=30`, r`Test the point we did not use to find $C$. At $t=2$ the function gives 30 meters, which matches the problem.`],
    [r`h(4.5)=50\cos\left(-\frac{\pi}{6}\right)+80\approx123.301\text{ m}`, r`Now answer the question. The exact height is $25\sqrt3+80$ meters. Round only at the end, to three decimal places, and include the units.`],
  ],
  watch: [
    { t: 'Using half a period as the whole period', why: 'Low to high is half a turn. Low to the next low is a full one.', bad: r`$B=\frac{2\pi}{3}$`, good: r`The period is $2(5-2)=6$, so $B=\frac{2\pi}{6}=\frac{\pi}{3}$` },
    { t: 'Using the full height as the amplitude', why: 'Amplitude is measured from the middle, not from the bottom.', bad: r`$A=130-30=100$`, good: r`$A=\frac{130-30}{2}=50$` },
    { t: 'Forgetting to factor out B', why: r`The shift is only $C$ when $B$ is outside the parentheses.`, bad: r`$\cos\left(\frac{\pi}{3}t-5\right)$`, good: r`$\cos\left(\frac{\pi}{3}(t-5)\right)$` },
    { t: 'Thinking your answer is wrong because it looks different', why: r`Many functions describe the same wave. If you start at the low instead, use a negative cosine shifted by 2.`, bad: r`Erasing $-50\cos\left(\frac{\pi}{3}(t-2)\right)+80$`, good: 'Test a high and a low. If both match, and the period is right, it is the same wave.' },
    { t: 'Working in degree mode', why: r`$\frac{\pi}{3}$ is in radians, so the calculator must be too.`, bad: r`$h(4.5)\approx129.998$`, good: r`$h(4.5)\approx123.301$` },
  ],
  formulas: [['sinusoids', r`Where $A$, $B$, $C$ and $D$ come from, using sine.`], ['transformations', 'Stretching and moving any graph.'], ['unit-circle', 'Why a turning point makes a wave.'], ['arc-length', r`Why one full turn is $2\pi$ radians.`]],
  checks: [() => [H(2), 30], () => [H(5), 130], () => { const t = Math.random() * 10; return [H(t), H(t + 6)]; }, () => { const t = Math.random() * 10; return [H(t), -50 * Math.cos((PI / 3) * (t - 2)) + 80]; }, () => [H(4.5), 25 * Math.sqrt(3) + 80], () => [50 * Math.cos(((PI / 3) * (4.5 - 5) * PI) / 180) + 80, 129.998]],
};

export default [trigEquation, waveModel];
