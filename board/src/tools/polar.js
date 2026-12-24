// Polar curves, polar and rectangular coordinates, roots of a complex number, and parametric curves.
import { MathError, parseExpr, compile, letters, subst, toTex } from '../expr.js';
import { make, TAU, clamp, n2, eq, angTex, piTex, settle, isNice, co } from './kit.js';

// ---- reading a typed polar or parametric equation. One letter plays the part of x while it is being read.
const rename = (n, to) => (n.t === 'v' ? (n.n === 'x' ? { ...n, n: to } : n) : { ...n, ...(n.a && { a: rename(n.a, to) }), ...(n.b && { b: rename(n.b, to) }) });
function side(text, name, shown, bad) { const at = new RegExp(`(arcsin|arccos|arctan|sqrt|cbrt|sin|cos|tan|cot|sec|csc|ln|log|exp|abs|pi)|(${name})|([a-z])`, 'gi'); let no = false; const s = text.replace(at, (m, word, me, other) => { if (other && bad.includes(other.toLowerCase())) no = true; return me ? ' x ' : m; }); if (no) throw new MathError(`Use only ${shown === 't' ? 't' : 'θ'} after the equals sign, plus letters for sliders.`); const body = parseExpr(s); return { body, tex: toTex(rename(body, shown)), letters: [...letters(body)].filter((k) => k !== 'x') }; }
const memo = new Map(), once = (k, f) => { if (!memo.has(k)) { if (memo.size > 300) memo.clear(); memo.set(k, f()); } return memo.get(k); };
/** "r = 2cos(3θ)" */
export const readPolar = (text) => once(`p${text}`, () => {
  const m = /^\s*r\s*(?:\(\s*(?:θ|theta)\s*\))?\s*=\s*([^=]+)$/i.exec(text); if (!m) return null; const o = side(m[1], 'θ|theta', '\\theta', 'xyr'); if (o.letters.length > 4) throw new MathError('Use at most four letters besides r and θ.'); return { ...o, tex: `r = ${o.tex}` };
});
/** "x = 3cos(t), y = 2sin(t)" */
export const readParam = (text) => once(`t${text}`, () => {
  const m = /^\s*x\s*(?:\(\s*t\s*\))?\s*=\s*([^=]+?)\s*[,;]\s*y\s*(?:\(\s*t\s*\))?\s*=\s*([^=]+)$/i.exec(text); if (!m) return null;
  const [a, b] = [m[1], m[2]].map((q) => side(q, 't', 't', 'xy')), all = [...new Set([...a.letters, ...b.letters])]; if (all.length > 4) throw new MathError('Use at most four letters besides x, y and t.'); return { a, b, letters: all, tex: `x = ${a.tex},\\ y = ${b.tex}` };
});
const must = (q) => { if (!q) throw new MathError('That is not a polar or parametric equation.'); return q; };
const slider = (k) => (k === 'n' ? ['n', 3, 1, 8, 1] : [k, 1, -5, 5, 0.1]);
const fnOf = (body, d) => { const f = compile(subst(body, d)); return (x) => f(x); };

// ---- polar curves
const rOf = (c) => once(`r${c.eq}${JSON.stringify(c.dims)}`, () => {
  const f = fnOf(readPolar(c.eq).body, c.dims), far = (a, b) => Array.from({ length: 721 }, (_, i) => Math.abs(f(a + ((b - a) * i) / 720))).filter((v) => Number.isFinite(v) && v < 1e4).reduce((m, v) => Math.max(m, v), 0);
  const xy = (q) => { const r = f(q); return [r * Math.cos(q), r * Math.sin(q)]; }, shut = [0.3, 1.1, 2.3].every((q) => { const a = xy(q), b = xy(q + TAU); return !a.every(Number.isFinite) || !b.every(Number.isFinite) || Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6; }), end = shut ? TAU : 2 * TAU;
  return { f, end, most: far(0, end) };
});
const ringStep = (m) => { for (let e = 0.001; e < 1e6; e *= 10) for (const s of [1, 2, 5]) if (m / (s * e) <= 5) return s * e; return 1; };
const POLAR = {
  circle: { name: 'Circle', icon: 'round', eq: 'r = a cos(θ)', dims: { a: 4 } }, rose: { name: 'Rose', icon: 'rose', eq: 'r = a cos(n θ)', dims: { a: 4, n: 3 } },
  limacon: { name: 'Limaçon', icon: 'limacon', eq: 'r = a + b cos(θ)', dims: { a: 1, b: 2 } }, lemniscate: { name: 'Lemniscate', icon: 'eight', eq: 'r = a sqrt(cos(2θ))', dims: { a: 4 } }, spiral: { name: 'Spiral', icon: 'spiral', eq: 'r = a θ', dims: { a: 0.5 } },
};
function polarSay(c) {
  const { a, b, n } = c.dims, { most } = rOf(c), last = 'Red is where $r$ is negative: the point is drawn on the opposite side of the angle.';
  if (c.eq === POLAR.rose.eq) return a === 0 ? ['$a = 0$, so every point is at the pole.'] : n === 1 ? ['With $n = 1$ this is a circle through the pole.', last] : [`$n = ${n}$ is ${n % 2 ? 'odd' : 'even'}, so there are ${n % 2 ? `${n}` : `$2(${n}) = ${2 * n}$`} petals, each ${n2(Math.abs(a))} long.`, n % 2 ? `The second half of the turn traces the same petals again. ${last}` : last];
  if (c.eq === POLAR.circle.eq) return [`A circle through the pole with diameter $|a| = ${n2(Math.abs(a))}$. Its center is $\\left(${n2(a / 2)}, 0\\right)$.`, `It is finished after half a turn. ${last}`];
  if (c.eq === POLAR.limacon.eq) { const p = Math.abs(a), q = Math.abs(b); return [!q ? 'With $b = 0$ this is a circle around the pole.' : p < q ? `$|a| < |b|$, so the limaçon has an inner loop${a ? '' : ', which here is the whole circle again'}.` : p === q ? '$|a| = |b|$, so it touches the pole once. This is a cardioid.' : p < 2 * q ? '$|b| < |a| < 2|b|$, so it has a dent but never reaches the pole.' : '$|a| \\ge 2|b|$, so it has no dent and no loop.', ...(p < q ? [last] : [])]; }
  if (c.eq === POLAR.lemniscate.eq) return ['A lemniscate, $r^2 = a^2\\cos 2\\theta$. There is no point where $\\cos 2\\theta$ is negative, so the pencil lifts.'];
  if (c.eq === POLAR.spiral.eq) return ['$r$ grows by the same amount for every radian, so the turns are evenly spaced.'];
  return [`The farthest it gets from the pole is $r ${eq(most)}$.`, last];
}
const EVERY = (end) => Array.from({ length: Math.round(end / (Math.PI / 12)) + 1 }, (_, i) => (i * Math.PI) / 12 / end);
export const polar = make({
  id: 'polar', name: 'Polar curves', icon: 'polar', time: 12, slide: 'angle', size: [920, 460], kinds: POLAR, typed: true, toggles: { both: ['graph', 'Rectangular graph beside it', true] },
  dims: (c) => Object.fromEntries(must(readPolar(c.eq)).letters.map((k) => [k, slider(k)])),
  panes(c) { const { most, end } = rOf(c), m = (most || 1) * 1.22, two = c.show?.both !== false, y = (most || 1) * 1.15; return [{ x: [-m, m], y: [-m, m], at: two ? [0, 0, 0.5, 1] : [0, 0, 1, 1] }, { x: [-end * 0.06, end * 1.06], y: [-y, y], at: [0.53, 0.08, 0.47, 0.84], free: true }]; },
  hold(c) { const { f, end } = rOf(c), q = c.t * end, r = f(q) || 0; return [[r * Math.cos(q), r * Math.sin(q)]]; },
  drag(c, [x, y], _, e) { const { f, end, most } = rOf(c), now = c.t * end; if (/* no direction at the pole */ Math.hypot(x, y) < Math.max(e, most * 0.03)) return { t: c.t }; let q = Math.atan2(y, x); if (f(now) < 0) q += Math.PI; q += Math.round((now - q) / TAU) * TAU; return { t: settle(clamp(q / end, 0, 1), EVERY(end), (e * 0.7) / most / end) }; },
  paint(K, c, T) {
    const { f, end, most } = rOf(c), th = c.t * end, r = f(th), A = K.bare(0), s = ringStep(most || 1), at = (q, v) => [v * Math.cos(q), v * Math.sin(q)], rim = (most || 1) * 1.04;
    for (let k = s; k <= rim * 1.05; k += s) { A.curve((q) => at(q, k), 0, TAU, T.grid, 1.4); A.tag(n2(k), at(0, k), T.axis, { way: -1.3, r: 9, small: true, drop: true }); }
    for (let i = 0; i < 12; i++) { const q = (i * Math.PI) / 6; A.line([[0, 0], at(q, rim)], i % 3 ? T.grid : T.axis, i % 3 ? 1.2 : 2); A.tag(i ? piTex(q) : '0', at(q, rim), T.axis, { way: q, r: 9, small: true, drop: true }); }
    if (th > 0) { A.arc([0, 0], 30, 0, Math.min(th, TAU), T.green, 3); A.line([[0, 0], at(th, rim)], T.green, 2.2, { dash: [6, 6] }); }
    // the trail, red wherever r is negative
    const trail = (Q, point, col, lw) => { const N = Math.max(2, Math.ceil(720 * c.t)); let run = [], red = null; const flush = () => { if (run.length > 1) Q.line(run, red ? T.red : col, lw); run = []; }; const edge = (a, b) => { for (let j = 0; j < 40; j++) { const m = (a + b) / 2; if (Number.isFinite(f(m))) a = m; else b = m; } return a; }; for (let i = 0; i <= N; i++) { const q = (th * i) / N, v = f(q), was = (th * (i - 1)) / N; if (i && Number.isFinite(v) !== Number.isFinite(f(was))) { const e = Number.isFinite(v) ? edge(q, was) : edge(was, q); run.push(point(e, f(e))); } if (!Number.isFinite(v) || Math.abs(v) > 1e4) { flush(); red = null; continue; } if (red !== null && v < -1e-9 !== red) { run.push(point(q, v)); flush(); } red = v < -1e-9; run.push(point(q, v)); } flush(); };
    if (c.t > 0) trail(A, at, T.blue, 4.5);
    if (Number.isFinite(r)) { A.line([[0, 0], at(th, r)], r < 0 ? T.red : T.point, 4.5); A.grip(at(th, r), T.line); }
    K.read(readPolar(c.eq).tex); K.read(`\\theta ${angTex(th)}`, T.green); K.read(Number.isFinite(r) ? `r ${eq(r)}` : '\\text{no point here}', r < 0 ? T.red : T.point);
    if (!K.see('both')) return;
    const B = K.axes(1, { names: ['\\theta', 'r'], pi: true }); if (c.t > 0) trail(B, (q, v) => [q, v], T.blue, 4); if (Number.isFinite(r)) { B.line([[th, 0], [th, r]], r < 0 ? T.red : T.point, 4.5); B.dot([th, r], T.line); }
  },
  say: polarSay,
});

// ---- one point, two kinds of coordinates
export const polarPoint = make({
  id: 'polarpt', name: 'Polar and rectangular', icon: 'polarpt', time: 10, slide: 'angle', size: [560, 480], dims: () => ({ r: ['r', 4, 0.5, 5, 0.1] }), toggles: { names: ['turn', 'Another name for the point', false] },
  panes: () => [{ x: [-6, 6], y: [-5.6, 5.6] }], hold: ({ dims: { r }, t }) => [[r * Math.cos(TAU * t), r * Math.sin(TAU * t)]],
  drag(c, [x, y], _, e) { let t = Math.atan2(y, x) / TAU; if (t < 0) t += 1; if (c.t > 0.75 && t < 0.25) t = 1; else if (c.t < 0.25 && t > 0.75) t = 0; const r = clamp(Math.round(Math.hypot(x, y) * 2) / 2, 0.5, 5); return { t: settle(t, EVERY(TAU), e / r / TAU), dims: { r } }; },
  paint(K, { dims: { r }, t }, T) {
    const A = K.axes(0), q = TAU * t, p = [r * Math.cos(q), r * Math.sin(q)], f = [p[0], 0]; for (let k = 1; k <= 5; k++) A.curve((a) => [k * Math.cos(a), k * Math.sin(a)], 0, TAU, T.grid, 1.6);
    A.fill([[0, 0], f, p], T.point, 0.1); A.line([[0, 0], f], T.hole, 5.5); A.line([f, p], T.blue, 5.5); A.line([[0, 0], p], T.point, 5); if (q) A.arc([0, 0], 34, 0, q, T.green, 3);
    if (K.see('names')) { A.line([[0, 0], [-p[0] * 1.15, -p[1] * 1.15]], T.red, 2.6, { dash: [7, 7] }); A.arc([0, 0], 48, q, q + Math.PI, T.red, 2); A.tag('(-r,\\ \\theta + \\pi)', p, T.red, { way: q + 0.9, r: 26 }); }
    A.beside('r', [0, 0], p, T.point, [p[0], 0]); if (Math.abs(p[0]) > 0.4) A.beside('x', [0, 0], f, T.hole, [0, p[1]]); if (Math.abs(p[1]) > 0.4) A.beside('y', f, p, T.blue, [0, 0]); A.tag('\\theta', [0, 0], T.green, { way: q / 2, r: 42 }); A.grip(p, T.line);
    K.read(`r = ${n2(r)}`, T.point); K.read(`\\theta ${angTex(q)}`, T.green);
  },
  say({ dims: { r }, t }) { const q = TAU * t, z = (v) => (Math.abs(v) < 1e-9 ? 0 : v), x = z(r * Math.cos(q)), y = z(r * Math.sin(q)), s = piTex(q) || (q ? q.toFixed(3) : '0'), u = piTex(q + Math.PI) || (q + Math.PI).toFixed(3); return [`$x = r\\cos\\theta ${eq(x)}$ and $y = r\\sin\\theta ${eq(y)}$. Going back, $r^2 = x^2 + y^2$.`, `The same point is also $\\left(-${n2(r)},\\ ${u}\\right)$: turn half a circle more, then go backward. Adding $2\\pi$ to ${q ? `$${s}$` : 'the angle'} works too.`]; },
});

// ---- roots of a complex number
const rootMoments = ({ dims: { n, a } }) => Array.from({ length: n }, (_, k) => (a / 360 + k) / n);
export const roots = make({
  id: 'roots', name: 'Complex roots', icon: 'roots', time: 12, slide: 'turn z', size: [560, 480], dims: () => ({ n: ['n', 3, 2, 8, 1], m: ['|w|', 4, 1, 5, 0.1], a: ['w^\\circ', 60, 0, 345, 15] }),
  panes: ({ dims: { m } }) => { const k = Math.max(m, 1.4) * 1.3; return [{ x: [-k * 1.1, k * 1.1], y: [-k, k] }]; }, stops: rootMoments,
  hold: ({ dims: { n, m }, t }) => { const p = m ** (1 / n); return [[p * Math.cos(TAU * t), p * Math.sin(TAU * t)]]; },
  drag(c, [x, y], _, e) { let t = Math.atan2(y, x) / TAU; if (t < 0) t += 1; if (c.t > 0.8 && t < 0.2) t = 1; else if (c.t < 0.2 && t > 0.8) t = 0; return { t: settle(t, rootMoments(c), (e * 0.8) / TAU) }; },
  paint(K, c, T) {
    const { n, m, a } = c.dims, A = K.axes(0, { names: ['\\text{real}', '\\text{imaginary}'] }), p = m ** (1 / n), at = (r, q) => [r * Math.cos(q), r * Math.sin(q)], q = TAU * c.t, w = at(m, (a * Math.PI) / 180), done = rootMoments(c).map((s, k) => [s, k]).filter(([s]) => s <= c.t + 1e-9);
    A.curve((u) => at(m, u), 0, TAU, T.hole, 1.8, { dash: [6, 6], a: 0.7 }); A.curve((u) => at(p, u), 0, TAU, T.blue, 2, { a: 0.7 });
    if (done.length === n) A.line([...done, done[0]].map(([s]) => at(p, TAU * s)), T.green, 2.6);
    A.line([[0, 0], at(m, n * q)], T.hole, 3.5); A.line([[0, 0], at(p, q)], T.blue, 4.5); done.forEach(([s, k]) => { A.dot(at(p, TAU * s), T.green, 8); A.tag(`z_{${k}}`, at(p, TAU * s), T.green, { way: TAU * s, r: 14 }); });
    A.dot(w, T.red, 8); A.tag('w', w, T.red, { way: (a * Math.PI) / 180, r: 14 }); A.dot(at(m, n * q), T.hole, 7); A.grip(at(p, q), T.blue); if (!done.some(([s]) => Math.abs(s - c.t) < 0.02)) A.tag('z', at(p, q), T.blue, { way: q, r: 16 }); if (Math.abs(((n * q * 180) / Math.PI - a) % 360) > 14) A.tag(`z^{${n}}`, at(m, n * q), T.hole, { way: n * q, r: 14 });
    K.read(`z^{${n}} = w`); K.read(`|w| = ${n2(m)},\\ \\text{angle } ${a}^\\circ`, T.red);
  },
  say: ({ dims: { n, m, a } }) => [`$z^{${n}}$ turns ${n} times as fast as $z$, so it meets $w$ ${n} times in one trip. There are ${n} roots, spaced $360^\\circ \\div ${n} ${isNice(360 / n) ? '=' : '\\approx'} ${isNice(360 / n) ? n2(360 / n) : (360 / n).toFixed(3)}^\\circ$ apart.`, `Each root has length $\\sqrt${n === 2 ? '' : `[${n}]`}{${n2(m)}} ${eq(m ** (1 / n))}$. The first angle is $${a}^\\circ \\div ${n} ${isNice(a / n) ? '=' : '\\approx'} ${isNice(a / n) ? n2(a / n) : (a / n).toFixed(3)}^\\circ$.`],
});

// ---- parametric curves
const PARAM = {
  ellipse: { name: 'Ellipse', icon: 'ellipse', eq: 'x = a cos(t), y = b sin(t)', dims: { a: 4, b: 3, T: 6.28 } }, line: { name: 'Line', icon: 'line', eq: 'x = a + 2t, y = b - t', dims: { a: -4, b: 3, T: 5 } },
  throw: { name: 'Thrown ball', icon: 'parabola', eq: 'x = a t, y = b t - 5t^2', dims: { a: 5, b: 12, T: 2.4 } }, knot: { name: 'Looping curve', icon: 'eight', eq: 'x = 4sin(2t), y = 3sin(3t)', dims: { T: 6.28 } },
};
const parOf = (c) => once(`q${c.eq}${JSON.stringify(c.dims)}`, () => { const q = readParam(c.eq), d = c.dims, f = fnOf(q.a.body, d), g = fnOf(q.b.body, d), end = Math.abs(d.T - TAU) < 0.02 ? TAU : d.T, pts = Array.from({ length: 401 }, (_, i) => [f((end * i) / 400), g((end * i) / 400)]).filter((p) => p.every((v) => Number.isFinite(v) && Math.abs(v) < 1e4)), hold = (i) => { const v = [0, ...pts.map((p) => p[i])], a = Math.min(...v), b = Math.max(...v), m = Math.max(0.5, (b - a) * 0.14); return [a - m, b + m]; }; return { f, g, end, X: hold(0), Y: hold(1) }; });
export const parametric = make({
  id: 'param', name: 'Parametric curves', icon: 'param', time: 9, slide: 't', size: [920, 460], kinds: PARAM, typed: true,
  dims: (c) => ({ ...Object.fromEntries(must(readParam(c.eq)).letters.map((k) => [k, k === 'n' ? slider(k) : [k, 1, -15, 15, 0.5]])), T: ['t \\text{ up to}', 6.28, 0.5, 20, 0.1] }),
  panes: (c) => { const { X, Y, end } = parOf(c), t = [-end * 0.08, end * 1.08]; return [{ x: X, y: Y, at: [0, 0, 0.54, 1] }, { x: t, y: X, at: [0.58, 0, 0.42, 0.48], free: true }, { x: t, y: Y, at: [0.58, 0.52, 0.42, 0.48], free: true }]; },
  hold(c) { const { f, g, end } = parOf(c); return [[f(c.t * end), g(c.t * end)]]; },
  drag(c, p) { const { f, g, end } = parOf(c); let best = c.t, cost = Infinity; for (let i = 0; i <= 600; i++) { const s = i / 600, d = Math.hypot(f(s * end) - p[0], g(s * end) - p[1]) * (1 + 3 * Math.abs(s - c.t)); if (d < cost) { cost = d; best = s; } } return { t: best }; },
  paint(K, c, T) {
    const { f, g, end } = parOf(c), s = c.t * end, A = K.axes(0), B = K.axes(1, { names: ['t', 'x'] }), C = K.axes(2, { names: ['t', 'y'] }), p = [f(s), g(s)];
    if (s > 0) { A.curve((u) => [f(u), g(u)], 0, s, T.line, 4.5, {}, 400); B.curve((u) => [u, f(u)], 0, s, T.hole, 4); C.curve((u) => [u, g(u)], 0, s, T.blue, 4); }
    A.line([[p[0], 0], p], T.blue, 3, { dash: [7, 6] }); A.line([[0, p[1]], p], T.hole, 3, { dash: [7, 6] }); B.line([[s, 0], [s, p[0]]], T.hole, 4); C.line([[s, 0], [s, p[1]]], T.blue, 4); B.dot([s, p[0]], T.hole); C.dot([s, p[1]], T.blue); A.grip(p, T.line);
    K.read(readParam(c.eq).tex); K.read(`t ${isNice(s) ? `= ${n2(s)}` : `\\approx ${s.toFixed(3)}`}`, T.green);
  },
  say(c) {
    const { a, b } = c.dims, { f, g, end } = parOf(c), q = `At $t = 0$ it starts at $(${n2(f(0))}, ${n2(g(0))})$. The curve alone doesn't show the time or the direction.`;
    if (c.eq === PARAM.ellipse.eq && a && b) return [`Square and add, and $t$ disappears: $\\frac{x^2}{${n2(a * a)}} + \\frac{y^2}{${n2(b * b)}} = 1$.`, q];
    if (c.eq === PARAM.line.eq) return [`From $x$, $t = \\frac{x ${a < 0 ? '+' : '-'} ${n2(Math.abs(a))}}{2}$. Put that in $y$: a line with slope $-\\frac{1}{2}$.`, q];
    if (c.eq === PARAM.throw.eq && a) return [`From $x$, $t = \\frac{x}{${n2(a)}}$. Put that in $y$: a parabola, $y ${isNice(b / a) && isNice(5 / a / a) ? '=' : '\\approx'} ${(isNice(b / a) ? n2 : (v) => v.toFixed(3))(b / a)}x - ${(isNice(5 / a / a) ? n2 : (v) => v.toFixed(3))(5 / a / a)}x^2$.`, `${q} It lands when $t ${eq(b / 5)}$.`];
    return [q, `It ends at $t ${end === TAU ? '= 2\\pi' : `= ${n2(end)}`}$.`];
  },
});
/** A polar or parametric equation typed in the box, as a card to start from, or null. Throws MathError when it can't be read. */
export function readCurve(text) {
  const p = readPolar(text), q = p ? null : readParam(text); if (!p && !q) return null; const T = p ? polar : parametric, c = { ...T.start(), kind: 'own', eq: text.trim() }; c.dims = Object.fromEntries(Object.entries(T.dims(c)).map(([k, d]) => [k, d[1]])); return { card: c, tex: (p || q).tex, letters: (p || q).letters };
}
