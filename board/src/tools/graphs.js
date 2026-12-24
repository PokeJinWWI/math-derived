// Tools about graphs of functions: transformations, inverses, zeros, holes and asymptotes, limits, compounding,
// sine waves, partial sums and the slope of a curve.
import { make, TAU, clamp, lerp, ease, n2, eq, signed, piTex, co, halves, isNice } from './kit.js';

const BASE = { square: { name: 'Square', icon: 'parabola', f: (x) => x * x, tex: (u) => `${u}^2`, dims: {} }, root: { name: 'Square root', icon: 'root', f: Math.sqrt, tex: (u) => `\\sqrt{${u}}` }, abs: { name: 'Absolute value', icon: 'vee', f: Math.abs, tex: (u) => `\\left|${u}\\right|` }, cube: { name: 'Cube', icon: 'cubic', f: (x) => x ** 3, tex: (u) => `${u}^3` } };
// ---- y = a f(b(x - h)) + k, one change at a time
const parts = ({ a, b, h, k }) => [['b', b !== 1], ['h', h !== 0], ['a', a !== 1], ['k', k !== 0]].filter(([, on]) => on).map(([q]) => q);
const sizeWord = (v) => { const m = Math.abs(v); return m === 1 ? '' : m > 1 ? `${n2(m)} times` : `${n2(m)} of`; };
export const transform = make({
  id: 'transform', name: 'Transformations', icon: 'shift', time: 8, slide: 'steps', size: [640, 450], kinds: BASE,
  dims: () => ({ a: ['a', 2, -3, 3, 0.25], b: ['b', 1, -3, 3, 0.25], h: ['h', 3, -6, 6, 0.5], k: ['k', -2, -5, 5, 0.5] }), fix: (c, q) => ((q === 'a' || q === 'b') && c.dims[q] === 0 ? { ...c.dims, [q]: 0.25 } : c.dims),
  stops: (c) => { const n = parts(c.dims).length; return Array.from({ length: Math.max(0, n - 1) }, (_, i) => (i + 1) / n); }, panes: () => [{ x: [-10, 10], y: [-7, 7] }],
  paint(K, c, T) {
    const A = K.axes(0), B = BASE[c.kind], { a, b, h, k } = c.dims, L = parts(c.dims), s = (q) => { const i = L.indexOf(q); return i < 0 ? 0 : ease(c.t * L.length - i); }, X = lerp(1, 1 / b, s('b')), H = h * s('h'), Y = lerp(1, a, s('a')), V = k * s('k'), at = (u) => [u * X + H, B.f(u) * Y + V], lo = c.kind === 'root' ? 0 : -60;
    A.curve((u) => [u, B.f(u)], lo, 60, T.axis, 2.6, { dash: [8, 7], a: 0.75 }, 1600); A.curve(at, lo, 60, T.blue, 4.5, {}, 1600);
    for (const u of c.kind === 'root' ? [0, 1, 4] : c.kind === 'cube' ? [-1, 0, 1] : [-2, 0, 2]) { A.line([[u, B.f(u)], at(u)], T.hole, 2, { dash: [4, 6] }); A.dot([u, B.f(u)], T.axis, 4.5); A.dot(at(u), T.hole); }
    const u = `${b < 0 || b !== 1 ? `${co(b)}\\left(` : ''}x${h ? ` ${signed(-h)}` : ''}${b !== 1 ? '\\right)' : ''}`, plain = b === 1 && !h, inside = c.kind === 'square' || c.kind === 'cube' ? (plain ? 'x' : b === 1 ? `\\left(${u}\\right)` : `\\left[${u}\\right]`) : plain ? 'x' : u;
    K.read(`y = ${co(a)}${B.tex(inside)}${k ? ` ${signed(k)}` : ''}`, T.blue); K.read(`\\text{started as } y = ${B.tex('x')}`, T.axis);
  },
  say({ dims: { a, b, h, k } }) {
    const out = []; if (b !== 1) out.push(`$b = ${n2(b)}$ is inside, so it does the opposite sideways: every $x$ is divided by $${n2(b)}$${b < 0 ? ', which also flips it left to right' : ''}.`); if (h) out.push(`$x ${signed(-h)}$ moves it ${h > 0 ? 'right' : 'left'} ${n2(Math.abs(h))}.`);
    if (a !== 1) out.push(`$a = ${n2(a)}$ ${Math.abs(a) === 1 ? 'keeps every height' : `makes every height ${sizeWord(a)} what it was`}${a < 0 ? `${Math.abs(a) === 1 ? ' but' : ' and'} flips it upside down` : ''}.`); if (k) out.push(`$${signed(k)}$ outside moves it ${k > 0 ? 'up' : 'down'} ${n2(Math.abs(k))}.`); return out.length ? out : ['Nothing has changed yet. Move a slider.'];
  },
});

// ---- an inverse, as a reflection across y = x
const INV = {
  line: { name: 'Line', icon: 'line', f: (x) => 2 * x + 1, d: [-9, 9], x: 2, F: 'y = 2x + 1', G: 'y = \\frac{x - 1}{2}' }, square: { name: 'Half a parabola', icon: 'parabola', f: (x) => x * x, d: [0, 9], x: 2, F: 'y = x^2,\\ x \\ge 0', G: 'y = \\sqrt{x}', more: 'Only half of $y = x^2$ is used. The whole parabola gives two $x$-values for one $y$, so its reflection would not be a function.' }, cube: { name: 'Cube', icon: 'cubic', f: (x) => x ** 3, d: [-3, 3], x: 1.5, F: 'y = x^3', G: 'y = \\sqrt[3]{x}' },
};
const LOG = { e: { name: 'Base e', icon: 'grow', f: Math.exp, d: [-9, 9], x: 1, F: 'y = e^x', G: 'y = \\ln x' }, two: { name: 'Base 2', icon: 'two', f: (x) => 2 ** x, d: [-9, 9], x: 2, F: 'y = 2^x', G: 'y = \\log_2 x' }, ten: { name: 'Base 10', icon: 'ten', f: (x) => 10 ** x, d: [-9, 9], x: 0.5, F: 'y = 10^x', G: 'y = \\log x' } };
const mirror = (id, name, KIND, extra) => make({
  id, name, icon: id === 'inverse' ? 'mirror' : 'grow', time: 5, slide: 'reflect', size: [560, 480], kinds: Object.fromEntries(Object.entries(KIND).map(([k, q]) => [k, { ...q, dims: { p: q.x } }])),
  dims: (c) => ({ p: ['x', 1, Math.max(-3, KIND[c.kind].d[0]), 3, 0.1] }), panes: () => [{ x: [-7, 7], y: [-6, 6] }], hold: (c) => [[c.dims.p, KIND[c.kind].f(c.dims.p)]],
  drag: (c, [x, y]) => { const { f, d } = KIND[c.kind], lo = Math.max(-3, d[0]); let best = 0, cost = Infinity; for (let i = 0; i <= 600; i++) { const u = lo + ((3 - lo) * i) / 600, e = Math.hypot(u - x, f(u) - y); if (e < cost) { cost = e; best = u; } } return { dims: { p: +best.toFixed(1) } }; },
  paint(K, c, T) {
    const A = K.axes(0), q = KIND[c.kind], s = ease(c.t), fold = ([x, y]) => [lerp(x, y, s), lerp(y, x, s)], p = [c.dims.p, q.f(c.dims.p)], r = fold(p); A.line([[-9, -9], [9, 9]], T.axis, 2.6, { dash: [10, 8] }); A.tag('y = x', [4.9, 4.9], T.axis, { way: -0.8, r: 12 });
    const paint = (g, col, lw) => A.curve(g, q.d[0], q.d[1], col, lw, {}, 1400); paint((x) => [x, q.f(x)], T.blue, 4.5); if (c.t > 0) paint((x) => fold([x, q.f(x)]), T.hole, 4.5);
    if (c.t > 0) { A.line([p, r], T.point, 2.6, { dash: [5, 6] }); A.dot(r, T.hole, 7.5); if (c.t > 0.98) A.tag(`(${isNice(p[1]) ? '' : '\\approx '}${isNice(p[1]) ? n2(p[1]) : p[1].toFixed(3)},\\ ${n2(p[0])})`, r, T.hole, { way: -0.5 }); } A.grip(p, T.blue); A.tag(`(${n2(p[0])},\\ ${isNice(p[1]) ? n2(p[1]) : `\\approx ${p[1].toFixed(3)}`})`, p, T.blue, { way: 2.4 }); K.read(q.F, T.blue);
  },
  say: (c) => { const q = KIND[c.kind]; return [`Every point $(a, b)$ goes to $(b, a)$, so $x$ and $y$ trade places. The reflection is $${q.G}$.`, ...(q.more ? [q.more] : []), ...(extra ? [extra] : [])]; },
});
export const inverse = mirror('inverse', 'Inverse as a reflection', INV), logInverse = mirror('loginv', 'Log as the inverse', LOG, 'The exponential never reaches the $x$-axis, so the log never reaches the $y$-axis.');

// ---- what a zero's multiplicity does
const zero = (n) => { const g = (x) => (x + 3) * (x - 1) ** n; let m = 0; for (let x = -3; x <= 1; x += 0.02) m = Math.max(m, Math.abs(g(x))); return (x) => (g(x) * 4) / m; };
export const multiplicity = make({
  id: 'zeros', name: 'Multiplicity of a zero', icon: 'touch', time: 6, slide: 'travel', size: [620, 430], dims: () => ({ n: ['m', 2, 1, 5, 1] }), panes: () => [{ x: [-6, 5], y: [-6, 6], free: true }], stops: () => [4.6 / 6.4],
  hold: ({ dims: { n }, t }) => { const x = -3.6 + 6.4 * t; return [[x, zero(n)(x)]]; }, drag: (c, [x]) => { const t = clamp((x + 3.6) / 6.4, 0, 1); return { t: Math.abs(x - 1) < 0.08 ? 4.6 / 6.4 : t }; },
  paint(K, c, T) { const A = K.axes(0), n = c.dims.n, f = zero(n), x = -3.6 + 6.4 * c.t; A.fn(f, T.axis, 2.4, { a: 0.45 }); for (const [ok, col] of [[(y) => y >= 0, T.blue], [(y) => y <= 0, T.red]]) A.curve((u) => [u, ok(f(u)) ? f(u) : NaN], -6, x, col, 5, {}, 900); A.dot([-3, 0], T.point); A.dot([1, 0], T.hole, 8); A.tag('x = 1', [1, 0], T.hole, { way: -1.2, r: 16 }); A.grip([x, f(x)], f(x) < -1e-9 ? T.red : T.blue); K.read(`y = a(x + 3)${n === 1 ? '(x - 1)' : `(x - 1)^{${n}}`}`); },
  say: ({ dims: { n } }) => [n % 2 ? `The multiplicity $m = ${n}$ is odd, so $(x - 1)${n === 1 ? '' : `^{${n}}`}$ changes sign and the graph crosses at $x = 1$.` : `The multiplicity $m = ${n}$ is even, so $(x - 1)^{${n}}$ is never negative. The graph touches the axis at $x = 1$ and turns back.`, n > 1 ? 'The higher the multiplicity, the flatter it is there.' : 'With $m = 1$ it goes straight through.'],
});

// ---- closing in on an x-value from both sides
const RAT = (x) => ((x + 2) * (x - 1)) / ((x - 3) * (x - 1)), RTEX = 'y = \\frac{(x + 2)(x - 1)}{(x - 3)(x - 1)}';
const NEAR = {
  hole: { name: 'Hole', icon: 'holes', f: RAT, tex: RTEX, c: 1, hole: -1.5, say: ['Both sides close in on $-\\frac{3}{2}$, but $x = 1$ makes $\\frac{0}{0}$, so one point is missing. That is a hole.', 'The factor $(x - 1)$ cancels. Put $x = 1$ into what is left: $\\frac{1 + 2}{1 - 3} = -\\frac{3}{2}$.'] },
  wall: { name: 'Vertical asymptote', icon: 'asym', f: RAT, tex: RTEX, c: 3, line: 'x', say: ['The bottom goes to 0 and the top does not, so $y$ grows without end: down on the left side, up on the right side.', '$x = 3$ is a vertical asymptote because $(x - 3)$ does not cancel.'] },
  level: { name: 'Horizontal asymptote', icon: 'level', f: RAT, tex: RTEX, far: 1, say: ['Far out on both sides, $y$ settles toward 1.', 'The top and bottom have the same highest power, so the asymptote is the ratio of their leading coefficients: $y = \\frac{1}{1} = 1$.'] },
};
const LIM = {
  same: { name: 'Both sides agree', icon: 'holes', f: (x) => Math.sin(x) / x, tex: 'y = \\frac{\\sin x}{x}', c: 0, hole: 1, say: ['Both sides close in on 1, so $\\lim_{x \\to 0}\\frac{\\sin x}{x} = 1$.', 'There is no value at $x = 0$ itself. The limit only asks where the graph is heading.'] },
  jump: { name: 'A jump', icon: 'jump', f: (x) => (x < 1 ? 0.5 * x + 1 : x > 1 ? 4 - x : NaN), tex: 'y = \\begin{cases} \\frac{1}{2}x + 1 & x < 1 \\\\ 4 - x & x > 1 \\end{cases}', c: 1, ends: [1.5, 3], say: ['From the left $y$ heads to 1.5, and from the right it heads to 3.', 'They disagree, so the limit as $x \\to 1$ does not exist.'] },
  moved: { name: 'A moved point', icon: 'points', f: (x) => (x === 2 ? NaN : 0.5 * x * x), tex: 'y = \\frac{1}{2}x^2 \\text{, but } f(2) = 4', c: 2, hole: 2, dot: 4, say: ['Both sides close in on 2, so the limit as $x \\to 2$ is 2.', 'But $f(2) = 4$. The limit and the value are different, so $f$ is not continuous there.'] },
  blow: { name: 'No bound', icon: 'asym', f: (x) => 1 / (x * x), tex: 'y = \\frac{1}{x^2}', c: 0, line: 'x', say: ['Both sides climb without end. We write $\\lim_{x \\to 0}\\frac{1}{x^2} = \\infty$.', 'No number is being approached, so this limit does not exist as a number.'] },
};
const gapAt = (t) => 2.4 * 10 ** (-3.6 * t);
const approach = (id, name, icon, KIND) => make({
  id, name, icon, time: 7, slide: 'closer', size: [640, 450], head: id === 'limit' ? 90 : 76, kinds: KIND, panes(c) { const q = KIND[c.kind]; if (q.far) { const z = 9 * 10 ** (1.1 * c.t); return [{ x: [-z, z], y: [-6, 6], free: true }]; } return [{ x: [-8, 8], y: [-5.5, 5.5] }]; },
  paint(K, c, T) {
    const A = K.axes(0), q = KIND[c.kind], at = q.far ? [-1, 1].map((s) => s * 8 * 10 ** (1.1 * c.t)) : [-1, 1].map((s) => q.c + s * gapAt(c.t)), y = at.map(q.f), num = (v) => (isNice(v) ? n2(v) : Math.abs(v) >= 1e4 ? v.toFixed(0) : v.toFixed(3)), cols = [T.blue, T.hole];
    const e = 9 * 13; for (const [a, b] of q.far ? [[-e, 3 - 1e-6], [3 + 1e-6, e]] : [[-9, q.c - 1e-6], [q.c + 1e-6, 9]]) A.curve((x) => [x, q.f(x)], a, b, T.line, 3.6, {}, q.far ? 6000 : 1500);
    if (q.line === 'x') A.line([[q.c, -30], [q.c, 30]], T.asym, 3, { dash: [12, 8] }); if (q.far && c.show?.answer) { A.line([[-200, q.far], [200, q.far]], T.asym, 3, { dash: [12, 8] }); } if (q.hole !== undefined) A.dot([q.c, q.hole], T.point, 8, true); if (q.dot !== undefined) A.dot([q.c, q.dot], T.point, 8); (q.ends || []).forEach((v) => A.dot([q.c, v], T.point, 8, true));
    if (id === 'rational') A.dot([1, -1.5], T.point, 8, true);
    at.forEach((x, i) => { A.line([[x, 0], [x, y[i]]], cols[i], 2.6, { dash: [6, 6] }); A.line([[x, y[i]], [0, y[i]]], cols[i], 2, { dash: [3, 6], a: 0.7 }); A.dot([x, y[i]], cols[i], 8); A.dot([x, 0], cols[i], 5); });
    K.read(q.tex); at.forEach((x, i) => K.read(`x ${isNice(x) ? '=' : '\\approx'} ${num(x)}:\\quad y ${isNice(y[i]) ? '=' : '\\approx'} ${num(y[i])}`, cols[i], 1));
  },
  say: (c) => KIND[c.kind].say,
});
export const rational = approach('rational', 'Holes and asymptotes', 'asym', NEAR), limits = approach('limit', 'Limit from both sides', 'close2', LIM);

// ---- compounding more and more often
const often = (t) => Math.round(365 ** t);
export const compound = make({
  id: 'compound', name: 'Compounding toward e', icon: 'steps', time: 9, slide: 'more often', size: [620, 450], panes: () => [{ x: [-0.12, 1.15], y: [-0.35, 3.1], free: true }],
  paint(K, c, T) {
    const A = K.axes(0, { names: ['\\text{years}', '\\text{dollars}'] }), n = often(c.t), v = (k) => (1 + 1 / n) ** k, pts = [[0, 1]]; for (let k = 1; k <= n; k++) pts.push([k / n, v(k - 1)], [k / n, v(k)]);
    if (c.show?.answer) { A.curve((x) => [x, Math.exp(x)], 0, 1, T.hole, 9, { a: 0.5 }); A.line([[0, Math.E], [1.2, Math.E]], T.asym, 2.6, { dash: [10, 8] }); A.tag('e', [1.06, Math.E], T.asym, { way: 1.57 }); }
    A.fill([[0, 0], ...pts, [1, 0]], T.blue, 0.13); A.line(pts, T.blue, n > 60 ? 3 : 4); A.dot([0, 1], T.line); A.dot([1, v(n)], T.blue, 8); K.read(`\\$1 \\text{ at } 100\\%,\\ \\text{added } ${n} ${n === 1 ? '\\text{ time}' : '\\text{ times}'} \\text{ a year}`); K.read(n === 1 ? '(1 + 1)^1 = 2' : `\\left(1 + \\frac{1}{${n}}\\right)^{${n}} ${eq(v(n))}`, T.blue);
  },
  say: () => ['Adding interest more often always helps, but less and less. It never passes $e \\approx 2.718$.', 'The steps blend into the smooth curve $y = e^x$, which is growth at every moment.'],
});

// ---- y = a sin(b(x - h)) + k
export const waves = make({
  id: 'waves', name: 'Amplitude, period and shift', icon: 'sine', time: 6, slide: 'draw', size: [820, 420], kinds: { sin: { name: 'Sine', icon: 'sine' }, cos: { name: 'Cosine', icon: 'cosine' } }, dims: () => ({ a: ['a', 2, -3, 3, 0.25], b: ['b', 1, 0.5, 4, 0.5], h: ['h \\div \\pi', 0, -1, 1, 0.25], k: ['k', 0, -2, 2, 0.5] }), panes: () => [{ x: [-1.2, 2 * TAU + 0.6], y: [-5.4, 5.4], free: true }],
  hold: (c) => { const x = 2 * TAU * c.t; return [[x, wave(c)(x)]]; }, drag: (c, [x]) => ({ t: clamp(x / 2 / TAU, 0, 1) }),
  paint(K, c, T) {
    const A = K.axes(0, { pi: true }), { a, b, h, k } = c.dims, f = wave(c), H = h * Math.PI, P = TAU / b, x = 2 * TAU * c.t, trig = c.kind === 'cos' ? Math.cos : Math.sin; A.curve((u) => [u, trig(u)], 0, 2 * TAU, T.axis, 2.2, { dash: [7, 7], a: 0.6 }, 700);
    A.line([[-2, k], [20, k]], T.point, 2.6, { dash: [10, 8] }); let top = H + (c.kind === 'cos' ? 0 : P / 4); while (top < 0) top += P; while (top - P >= 0) top -= P; const peak = k + a;
    if (a) { A.arrow([top, k], [top, peak], T.hole, 4); A.tag('a', [top, (k + peak) / 2], T.hole, { way: 0, r: 12 }); const z = k + Math.abs(a) + 0.75; A.line([[top, z], [top + P, z]], T.green, 3); for (const e of [top, top + P]) A.line([[e, z - 0.25], [e, z + 0.25]], T.green, 3); A.tag('\\text{period}', [top + P / 2, z], T.green, { way: 1.57, r: 9 }); }
    if (h) { A.arrow([0, k - Math.abs(a) - 0.7], [H, k - Math.abs(a) - 0.7], T.red, 4); A.tag('h', [H / 2, k - Math.abs(a) - 0.7], T.red, { way: -1.57, r: 9 }); }
    if (x > 0) A.curve((u) => [u, f(u)], 0, x, T.blue, 4.8, {}, 700); A.grip([x, f(x)], T.blue);
    const s = h ? `x ${h > 0 ? '-' : '+'} ${piTex(Math.abs(H))}` : 'x', u = b === 1 ? s : h ? `${n2(b)}\\left(${s}\\right)` : `${n2(b)}x`; K.read(`y = ${co(a)}\\${c.kind}\\left(${u}\\right)${k ? ` ${signed(k)}` : ''}`, T.blue);
  },
  say({ dims: { a, b, h, k } }) { return a ? [`Amplitude $|a| = ${n2(Math.abs(a))}$${a < 0 ? ', flipped over because $a$ is negative' : ''}. Period $\\frac{2\\pi}{b} = ${piTex(TAU / b)}$.`, `${h ? `It moves ${h > 0 ? 'right' : 'left'} $${piTex(Math.abs(h) * Math.PI)}$. ` : 'There is no sideways shift. '}The middle line is $y = ${n2(k)}$, so it runs from $${n2(k - Math.abs(a))}$ to $${n2(k + Math.abs(a))}$.`] : ['With $a = 0$ there is no wave, only the middle line.']; },
});
function wave(c) { const { a, b, h, k } = c.dims, f = c.kind === 'cos' ? Math.cos : Math.sin; return (x) => a * f(b * (x - h * Math.PI)) + k; }

// ---- adding up a geometric series
const LAST = 14, sums = ({ a, r }) => { let s = 0, q = a; return Array.from({ length: LAST }, () => { s += q; q *= r; return s; }); };
export const series = make({
  id: 'series', name: 'Partial sums', icon: 'steps', time: 8, slide: 'terms', size: [640, 440], dims: () => ({ a: ['a', 2, 0.5, 4, 0.5], r: ['r', 0.5, -1.2, 1.2, 0.1] }), panes({ dims: d }) { const s = [0, ...sums(d)], m = Math.abs(d.r) < 1 ? d.a / (1 - d.r) : 0, lo = Math.min(...s, m), hi = Math.max(...s, m), e = (hi - lo) * 0.16 || 1; return [{ x: [-1, LAST + 1.4], y: [lo - e, hi + e * 1.6], free: true }]; },
  paint(K, c, T) {
    const A = K.axes(0, { names: ['n', 'S_n'] }), { a, r } = c.dims, s = sums(c.dims), n = Math.max(1, Math.round(1 + (LAST - 1) * c.t)); if (c.show?.answer && Math.abs(r) < 1) { const L = a / (1 - r); A.line([[-2, L], [20, L]], T.asym, 3, { dash: [12, 8] }); }
    for (let i = 0; i < n; i++) { const from = i ? s[i - 1] : 0, x = i + 1, col = s[i] >= from ? T.blue : T.red; A.fill([[x - 0.32, 0], [x + 0.32, 0], [x + 0.32, from], [x - 0.32, from]], T.axis, 0.14); A.fill([[x - 0.32, from], [x + 0.32, from], [x + 0.32, s[i]], [x - 0.32, s[i]]], col, 0.55); A.dot([x, s[i]], T.line, 5); }
    const terms = Array.from({ length: Math.min(n, 4) }, (_, i) => n2(a * r ** i)); K.read(`S_{${n}} = ${terms.map((v, i) => (i ? signed(+v) : v)).join(' ')}${n > 4 ? ` ${r < 0 ? '-' : '+'} \\cdots`.replace('- \\cdots', '+ \\cdots') : ''}`); K.read(`S_{${n}} ${eq(s[n - 1])}`, T.blue);
  },
  say: ({ dims: { a, r } }) => (Math.abs(r) < 1 ? [`$|r| < 1$, so each piece added is smaller than the last and the sums settle on $\\frac{a}{1 - r} = \\frac{${n2(a)}}{${n2(1 - r)}} ${eq(a / (1 - r))}$.`, r < 0 ? 'The terms change sign, so the sums step back and forth around it.' : r ? 'Each step covers the same fraction of the distance that is left.' : 'With $r = 0$ only the first term counts.'] : [`$|r| \\ge 1$, so the pieces never shrink and the sums never settle. The series diverges: it has no sum.`]),
});

// ---- a secant line becoming a tangent line
const CURVE = { square: { name: 'Parabola', icon: 'parabola', f: (x) => 0.25 * x * x, d: (x) => 0.5 * x, tex: 'y = \\frac{1}{4}x^2', x: 1 }, cube: { name: 'Cubic', icon: 'cubic', f: (x) => 0.1 * x ** 3 - 0.6 * x, d: (x) => 0.3 * x * x - 0.6, tex: 'y = \\frac{1}{10}x^3 - \\frac{3}{5}x', x: 1 }, sine: { name: 'Sine', icon: 'sine', f: (x) => 2 * Math.sin(x), d: (x) => 2 * Math.cos(x), tex: 'y = 2\\sin x', x: 0 } };
const step = (t) => 3 * (1 - t);
export const tangent = make({
  id: 'tangent', name: 'Secant to tangent', icon: 'tangent', time: 6, slide: 'h shrinks', size: [620, 450], kinds: Object.fromEntries(Object.entries(CURVE).map(([k, q]) => [k, { ...q, dims: { p: q.x } }])), dims: () => ({ p: ['x', 1, -4, 3, 0.1] }), panes: () => [{ x: [-7, 7], y: [-4, 6] }],
  hold: (c) => { const { f } = CURVE[c.kind], x = c.dims.p, z = x + step(c.t); return [[z, f(z)], [x, f(x)]]; }, drag: (c, [x], i) => (i ? { dims: { p: clamp(Math.round(x * 10) / 10, -4, 3) } } : { t: x - c.dims.p < 0.06 ? 1 : clamp(1 - (x - c.dims.p) / 3, 0, 1) }),
  paint(K, c, T) {
    const A = K.axes(0), { f, d, tex } = CURVE[c.kind], x = c.dims.p, h = step(c.t), z = x + h, m = h < 1e-9 ? d(x) : (f(z) - f(x)) / h, P = [x, f(x)], Q = [z, f(z)]; A.fn(f, T.blue, 4.2); A.line([[x - 20, P[1] - 20 * m], [x + 20, P[1] + 20 * m]], h < 1e-9 ? T.green : T.hole, 3.6);
    if (h > 0.02) { A.line([P, [z, P[1]]], T.point, 3.2); A.line([[z, P[1]], Q], T.red, 3.2); if (h > 0.5) { A.beside('h', P, [z, P[1]], T.point, Q, true); if (Math.abs(Q[1] - P[1]) > 2.6) A.beside('f(x + h) - f(x)', [z, P[1]], Q, T.red, P, true); } } A.grip(Q, T.hole); A.grip(P, T.line);
    K.read(tex, T.blue); K.read(h < 1e-9 ? 'h \\to 0' : `h ${eq(h)}`, T.point); K.read(`\\text{slope } ${h < 1e-9 ? '\\to' : isNice(m) ? '=' : '\\approx'} ${isNice(m) ? n2(m) : m.toFixed(3)}`, h < 1e-9 ? T.green : T.hole);
  },
  say: (c) => { const { d } = CURVE[c.kind], x = c.dims.p; return [`As $h$ shrinks to 0, the line through two points turns into the line that just touches the curve at $x = ${n2(x)}$.`, `Its slope is $f'(${n2(x)}) = \\lim_{h \\to 0}\\frac{f(${n2(x)} + h) - f(${n2(x)})}{h} ${eq(d(x))}$.`]; },
});
