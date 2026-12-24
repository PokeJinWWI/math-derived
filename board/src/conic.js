// Lines and conics from an equation in x and y: Ax² + Bxy + Cy² + Dx + Ey + F = 0, with exact coefficients.
import { exact, has } from './expr.js';
import { asRat } from './analyze.js';
import { R, R0, R1, radd, rsub, rmul, rdiv, rneg, rzero, rnum, rsign, rsqrt, kr, K, kint, kadd, ksub, kmul, kneg, snap, eqTex, lineTex, ktex } from './num.js';

const add = (a, b, f) => { const o = new Map(a); b.forEach((v, k) => o.set(k, f(o.get(k) || R0, v))); return o; };
function poly2(n, ctx) {
  if (!has(n, 'x') && !has(n, 'y')) { const r = asRat(n, ctx); return r && new Map([['0,0', r]]); }
  if (n.t === 'v') return new Map([[n.n === 'x' ? '1,0' : '0,1', R1]]);
  if (n.t === 'neg') { const a = poly2(n.a, ctx); return a && add(new Map(), a, rsub); }
  if (n.t === '^') {
    const e = exact(n.b), a = e && e.d === 1n && e.n > 0n && e.n <= 4n && poly2(n.a, ctx);
    if (!a) return null;
    let p = a; for (let i = 1n; i < e.n; i++) p = mul(p, a);
    return p;
  }
  if (!'+-*/'.includes(n.t)) return null;
  const a = poly2(n.a, ctx), b = a && poly2(n.b, ctx);
  if (!b) return null;
  if (n.t === '+') return add(a, b, radd);
  if (n.t === '-') return add(a, b, rsub);
  if (n.t === '*') return mul(a, b);
  if (has(n.b, 'x') || has(n.b, 'y')) return null;
  const d = b.get('0,0');
  if (rzero(d)) return null;
  return new Map([...a].map(([k, v]) => [k, rdiv(v, d)]));
}
function mul(a, b) {
  const o = new Map();
  a.forEach((v, k) => b.forEach((w, l) => {
    const [i, j] = k.split(',').map(Number), [p, q] = l.split(',').map(Number), t = `${i + p},${j + q}`;
    o.set(t, radd(o.get(t) || R0, rmul(v, w)));
  }));
  return o;
}
/** Coefficients [A,B,C,D,E,F], or null when the equation is not of degree 2 or less. */
export function coefficients(left, right, ctx = {}) {
  const l = poly2(left, ctx), r = l && poly2(right, ctx);
  if (!r) return null;
  const p = add(l, r, rsub);
  for (const [k, v] of p) { const [i, j] = k.split(',').map(Number); if (i + j > 2 && !rzero(v)) return null; }
  return ['2,0', '1,1', '0,2', '1,0', '0,1', '0,0'].map((k) => p.get(k) || R0);
}

const two = R(2), four = R(4);
const lineThrough = (h, k, dx, dy) => (Math.abs(dx) < 1e-14 ? { p: [h, k], d: [0, 1] } : { p: [h, k], d: [dx, dy] });
const quad = (a, b, c) => { // real solutions of ax² + bx + c = 0, exact when possible
  if (rzero(a)) return rzero(b) ? [] : [kr(rneg(rdiv(c, b)))];
  const disc = rsub(rmul(b, b), rmul(four, rmul(a, c))), s = rsign(disc);
  if (s < 0) return [];
  const m = rneg(rdiv(b, rmul(two, a)));
  if (s === 0) return [kr(m)];
  const q = rsqrt(disc), w = q ? kr(rdiv(q, rmul(two, a))) : K(Math.sqrt(rnum(disc)) / (2 * rnum(a)));
  return [ksub(kr(m), w), kadd(kr(m), w)].sort((x, y) => x.v - y.v);
};

/** Shape, features and drawable pieces. Labels are LaTeX. */
export function conic(coef, ctx = {}) {
  const [A, B, C, D, E, F] = coef, [a, b, c, d, e, f] = coef.map(rnum);
  const o = { asym: [], points: [], extra: [], lines: [], curves: [], xint: [], yint: [], notes: [] };
  o.xint = quad(A, D, F); o.yint = quad(C, E, F);
  const disc = rsub(rmul(B, B), rmul(four, rmul(A, C)));
  if (rzero(A) && rzero(B) && rzero(C)) {
    if (rzero(D) && rzero(E)) { o.type = 'none'; o.notes.push(rzero(F) ? 'This is true for every point, so there is no curve to draw.' : 'No point makes this true, so there is no graph.'); return o; }
    o.type = 'line'; o.lines = [rzero(E) ? lineThrough(-f / d, 0, 0, 1) : lineThrough(0, -f / e, 1, -d / e)];
    return o;
  }
  const s = rsign(disc);
  const sum = [rmul(rmul(four, rmul(A, C)), F), rmul(B, rmul(D, E)), rneg(rmul(A, rmul(E, E))), rneg(rmul(C, rmul(D, D))), rneg(rmul(F, rmul(B, B)))];
  const delta = sum.reduce(radd);
  if (ctx.approx) {
    const size = sum.reduce((t, v) => t + Math.abs(rnum(v)), 0);
    if ((s === 0 ? false : Math.abs(rnum(disc)) < 1e-9 * (b * b + Math.abs(4 * a * c))) || (!rzero(delta) && Math.abs(rnum(delta)) < 1e-9 * size)) { o.type = 'unsure'; return o; }
  }
  if (s !== 0) {
    const H = kr(rdiv(rsub(rmul(two, rmul(C, D)), rmul(B, E)), disc)), Kk = kr(rdiv(rsub(rmul(two, rmul(A, E)), rmul(B, D)), disc)), h = H.v, k = Kk.v;
    const G = f + (d * h + e * k) / 2;
    o.center = [h, k];
    const slopes = () => {
      if (rzero(C)) return [null, kr(rneg(rdiv(A, B)))];
      const q = rsqrt(disc);
      return [1, -1].map((t) => (q ? kr(rdiv(radd(rneg(B), rmul(R(t), q)), rmul(two, C))) : K((-b + t * Math.sqrt(rnum(disc))) / (2 * c))));
    };
    const asLine = (m) => (m ? { ...lineThrough(h, k, 1, m.v), tex: lineTex(m, ksub(Kk, kmul(m, H))) } : { ...lineThrough(h, k, 0, 1), tex: eqTex('x', H) });
    if (rzero(delta)) {
      if (s < 0) { o.type = 'point'; o.dots = [[h, k]]; o.notes.push('Only one point satisfies this equation.'); } else { o.type = 'two lines'; o.lines = slopes().map(asLine); o.notes.push('This equation gives two intersecting lines, not a hyperbola.'); }
      return o;
    }
    // principal axes
    const t = rzero(B) ? 0 : Math.atan2(b, a - c) / 2, u = rzero(B) ? [1, 0] : [Math.cos(t), Math.sin(t)], v = [-u[1], u[0]];
    const l1 = a * u[0] ** 2 + b * u[0] * u[1] + c * u[1] ** 2, l2 = a * v[0] ** 2 + b * v[0] * v[1] + c * v[1] ** 2;
    const p = -G / l1, q = -G / l2; // u²/p + v²/q = 1
    const pt = (w, m) => { const g = (x0, x) => (x === 0 ? x0 : rzero(B) ? kadd(x0, snap(x)) : snap(x0.v + x)); return { x: g(H, w[0] * m), y: g(Kk, w[1] * m) }; };
    if (s < 0) {
      if (p < 0) { o.type = 'none'; o.notes.push('No real point satisfies this equation, so there is no graph.'); return o; }
      const P = Math.sqrt(p), Q = Math.sqrt(q);
      o.curves = [() => Array.from({ length: 241 }, (_, i) => { const w = (i / 240) * 2 * Math.PI, x = P * Math.cos(w), y = Q * Math.sin(w); return [h + x * u[0] + y * v[0], k + x * u[1] + y * v[1]]; })];
      o.reach = Math.max(P, Q);
      if (rzero(B) && rzero(rsub(A, C))) { o.type = 'circle'; o.points = [{ n: 'Center', x: H, y: Kk }]; o.radius = snap(P); o.notes.push(`$${eqTex('r', o.radius)}$`); return o; }
      o.type = 'ellipse';
      const [M, m, w, z] = P >= Q ? [P, Q, u, v] : [Q, P, v, u], cc = Math.sqrt(Math.abs(p - q));
      o.points = [{ n: 'Center', x: H, y: Kk }, ...[1, -1].map((g) => ({ n: 'Vertex', ...pt(w, g * M) })), ...[1, -1].map((g) => ({ n: 'Focus', ...pt(w, g * cc) }))];
      o.minor = [1, -1].map((g) => pt(z, g * m));
      return o;
    }
    o.type = 'hyperbola';
    const [w, z, M, m] = p > 0 ? [u, v, Math.sqrt(p), Math.sqrt(-q)] : [v, u, Math.sqrt(q), Math.sqrt(-p)], cc = Math.hypot(M, m);
    o.asym = slopes().map(asLine);
    o.reach = 2 * Math.max(M, Math.min(m, 2 * M));
    o.points = [{ n: 'Center', x: H, y: Kk }, ...[1, -1].map((g) => ({ n: 'Vertex', ...pt(w, g * M) })), ...[1, -1].map((g) => ({ n: 'Focus', ...pt(w, g * cc) }))];
    o.curves = [1, -1].map((g) => (far) => {
      const T = Math.acosh(Math.max(2, far([h, k]) / Math.min(M, m)) + 1);
      return Array.from({ length: 401 }, (_, i) => { const r = (i / 200 - 1) * T, x = g * M * Math.cosh(r), y = m * Math.sinh(r); return [h + x * w[0] + y * z[0], k + x * w[1] + y * z[1]]; });
    });
    return o;
  }
  // parabola family: λu² + pu + qv + F = 0
  const lam = a + c, n = Math.hypot(Math.sqrt(Math.abs(a)), Math.sqrt(Math.abs(c)));
  const u = rzero(B) ? (rzero(A) ? [0, 1] : [1, 0]) : [Math.sqrt(Math.abs(a)) / n, (Math.sign(b * lam) * Math.sqrt(Math.abs(c))) / n], v = rzero(B) ? [u[1], u[0]] : [-u[1], u[0]];
  const p = d * u[0] + e * u[1], q = d * v[0] + e * v[1];
  if (rzero(delta)) {
    const w = p * p - 4 * lam * f, r = Math.abs(w) < 1e-12 * Math.max(1, p * p) ? [0] : w < 0 ? [] : [Math.sqrt(w), -Math.sqrt(w)];
    o.lines = r.map((x) => { const t = (-p + x) / (2 * lam); return lineThrough(t * u[0], t * u[1], v[0], v[1]); });
    o.type = r.length ? 'lines' : 'none';
    o.notes.push(r.length === 2 ? 'This equation gives two parallel lines.' : r.length ? 'This equation gives a single line.' : 'No real point satisfies this equation, so there is no graph.');
    return o;
  }
  o.type = 'parabola';
  const u0 = -p / (2 * lam), v0 = -(f - (p * p) / (4 * lam)) / q, fl = -q / (4 * lam);
  const at = (x, y) => ({ x: snap(x * u[0] + y * v[0]), y: snap(x * u[1] + y * v[1]) });
  const V = at(u0, v0), Z = at(u0, v0 + fl);
  o.center = [V.x.v, V.y.v]; o.reach = Math.max(4 * Math.abs(fl), 1);
  o.points = [{ n: 'Vertex', ...V }, { n: 'Focus', ...Z }];
  const dl = v0 - fl;
  o.extra = [{ ...lineThrough(u0 * u[0] + dl * v[0], u0 * u[1] + dl * v[1], u[0], u[1]), n: 'Directrix', tex: rzero(B) ? eqTex(rzero(A) ? 'x' : 'y', snap(dl)) : lineTex(snap(u[1] / u[0]), snap(dl * v[1] - (u[1] / u[0]) * dl * v[0])) }];
  o.curves = [(far) => { const W = far(o.center); return Array.from({ length: 401 }, (_, i) => { const r = i / 200 - 1, x = r * Math.abs(r) * W, y = v0 - (lam / q) * x * x; return [(u0 + x) * u[0] + y * v[0], (u0 + x) * u[1] + y * v[1]]; }); }];
  return o;
}
export { ktex, kneg, kint };
