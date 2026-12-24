// Finds the features of y = f(x). Everything reported as certain comes from algebra on the typed equation,
// not from looking at the picture. When the algebra does not apply, the result says so (sure: false).
import { has, exact, compile, some } from './expr.js';
import { R, R0, R1, rdec, rzero, rnum, rdiv, K, kint, kr, kpi, kadd, ksub, kmul, kdiv, kneg, kzero, snap, ktex, eqTex, lineTex } from './num.js';
import { padd, psub, pmul, pneg, pdivmod, pgcd, pval, deg, roots, constant, deriv, X, ratioAt } from './poly.js';

const free = (n) => !has(n, 'x') && !has(n, 'y');

/** Value of an x-free expression, exact when possible. */
export function konst(n) {
  const r = exact(n);
  if (r) return kr(r);
  switch (n.t) {
    case 'pi': return kpi();
    case 'neg': return kneg(konst(n.a));
    case '+': return kadd(konst(n.a), konst(n.b));
    case '-': return ksub(konst(n.a), konst(n.b));
    case '*': return kmul(konst(n.a), konst(n.b));
    case '/': return kdiv(konst(n.a), konst(n.b));
  }
  return snap(compile(n)(0, 0), true);
}

/** Fraction standing in for a constant. ctx.approx is set when it is not exact. */
export function asRat(n, ctx) {
  const k = konst(n);
  if (!Number.isFinite(k.v)) return null;
  if (k.q && rzero(k.q[1])) return k.q[0];
  ctx.approx = true;
  return rdec(k.v);
}

/** Write the tree as N/D with polynomials; E collects every factor that was ever divided by. */
function ratio(n, ctx) {
  if (free(n)) { const r = asRat(n, ctx); return r && { N: constant(r), D: [R1], E: [R1] }; }
  if (n.t === 'v') return { N: X, D: [R1], E: [R1] };
  if (n.t === 'neg') { const a = ratio(n.a, ctx); return a && { ...a, N: pneg(a.N) }; }
  if (n.t === '^') {
    const e = exact(n.b);
    if (!e || e.d !== 1n || e.n > 12n || e.n < -12n) return null;
    const a = ratio(n.a, ctx);
    if (!a) return null;
    let { N, D, E } = a, m = Number(e.n);
    if (m <= 0) { if (!N.length) return null; E = pmul(E, N); [N, D] = [D, N]; m = -m; }
    let P = [R1], Q = [R1];
    for (let i = 0; i < m; i++) { P = pmul(P, N); Q = pmul(Q, D); }
    return deg(P) > 24 || deg(Q) > 24 ? null : { N: P, D: Q, E };
  }
  if (!'+-*/'.includes(n.t)) return null;
  const a = ratio(n.a, ctx), b = a && ratio(n.b, ctx);
  if (!b) return null;
  const E = pmul(a.E, b.E);
  let out;
  if (n.t === '*') out = { N: pmul(a.N, b.N), D: pmul(a.D, b.D), E };
  else if (n.t === '/') { if (!b.N.length) return null; out = { N: pmul(a.N, b.D), D: pmul(a.D, b.N), E: pmul(E, b.N) }; } else out = { N: (n.t === '+' ? padd : psub)(pmul(a.N, b.D), pmul(b.N, a.D)), D: pmul(a.D, b.D), E };
  return deg(out.N) > 24 || deg(out.D) > 24 || deg(E) > 48 ? null : out;
}

const blank = () => ({ sure: true, sureX: true, va: [], ha: [], slant: [], holes: [], xint: [], fams: [], xfams: [], yint: null });

function rational(ast) {
  const ctx = {}, q = ratio(ast, ctx);
  if (!q) return null;
  const o = blank(), g = pgcd(q.N, q.D);
  const n = pdivmod(q.N, g)[0], d = pdivmod(q.D, g)[0];
  let E = q.E;
  if (ctx.approx && deg(q.D) > 0) {
    // with a rounded coefficient, a shared factor can't be told from a near miss
    const rn = roots(n);
    if (roots(d).some((a) => rn.some((b) => Math.abs(a.v - b.v) < 1e-6 * Math.max(1, Math.abs(a.v))))) return { ...blank(), sure: false, sureX: false };
  }
  o.va = roots(d);
  for (let h = pgcd(E, d); deg(h) > 0; h = pgcd(E, d)) E = pdivmod(E, h)[0];
  o.holes = roots(E).map((x) => ({ x, y: ratioAt(n, d, x) }));
  if (deg(d) > 0) {
    if (deg(n) < deg(d)) o.ha = [kint(0)];
    else if (deg(n) === deg(d)) o.ha = [tidy(rdiv(n[n.length - 1], d[d.length - 1]), ctx)];
    else if (deg(n) === deg(d) + 1) { const [s] = pdivmod(n, d); o.slant = [{ m: tidy(s[1], ctx), b: tidy(s[0] || R0, ctx) }]; } else o.curved = true;
    if (!n.length) { o.ha = []; o.va = []; }
  }
  if (!n.length) o.zero = true;
  o.xint = roots(n).filter((x) => !o.holes.some((h) => h.x.v === x.v));
  if (n.length && (deg(n) || deg(d))) o.lead = { c: tidy(rdiv(n[n.length - 1], d[d.length - 1]), ctx), p: deg(n) - deg(d) }; // the ratio of the highest-power terms
  // where the curve turns around, so a window can show it
  if (n.length && deg(n) + deg(d) > 1) o.turns = roots(psub(pmul(deriv(n), d), pmul(n, deriv(d)))).filter((k) => !o.va.some((q) => Math.abs(q.v - k.v) < 1e-9 * Math.max(1, Math.abs(k.v)))).map((k) => [k.v, ratioAt(n, d, k).v]);
  if (!rzero(pval(q.E, R0))) o.yint = tidy(rdiv(pval(n, R0), pval(d, R0)), ctx);
  return o;
}
const tidy = (r, ctx) => (ctx.approx && r.d > 1000n ? K(rnum(r)) : kr(r));

/** node = A·core + D with A, D constant. */
function affine(n) {
  let A = kint(1), D = kint(0);
  for (;;) {
    if (n.t === 'neg') { A = kneg(A); n = n.a; } else if (n.t === '+' && free(n.b)) { D = kadd(D, kmul(A, konst(n.b))); n = n.a; } else if (n.t === '+' && free(n.a)) { D = kadd(D, kmul(A, konst(n.a))); n = n.b; } else if (n.t === '-' && free(n.b)) { D = ksub(D, kmul(A, konst(n.b))); n = n.a; } else if (n.t === '-' && free(n.a)) { D = kadd(D, kmul(A, konst(n.a))); A = kneg(A); n = n.b; } else if (n.t === '*' && free(n.a)) { A = kmul(A, konst(n.a)); n = n.b; } else if (n.t === '*' && free(n.b)) { A = kmul(A, konst(n.b)); n = n.a; } else if (n.t === '/' && free(n.b)) { A = kdiv(A, konst(n.b)); n = n.a; } else return { A, D, core: n };
  }
}
/** node = B·x + C, or null. */
function linear(n) {
  if (free(n)) return { B: kint(0), C: konst(n) };
  if (n.t === 'v') return { B: kint(1), C: kint(0) };
  if (n.t === 'neg') { const a = linear(n.a); return a && { B: kneg(a.B), C: kneg(a.C) }; }
  const a = n.a && n.b && linear(n.a), b = a && linear(n.b);
  if (!b) return null;
  if (n.t === '+') return { B: kadd(a.B, b.B), C: kadd(a.C, b.C) };
  if (n.t === '-') return { B: ksub(a.B, b.B), C: ksub(a.C, b.C) };
  if (n.t === '*' && kzero(a.B)) return { B: kmul(a.C, b.B), C: kmul(a.C, b.C) };
  if (n.t === '*' && kzero(b.B)) return { B: kmul(b.C, a.B), C: kmul(b.C, a.C) };
  if (n.t === '/' && kzero(b.B)) return { B: kdiv(a.B, b.C), C: kdiv(a.C, b.C) };
  return null;
}

const HALF = kpi(R(1, 2)), PI = kpi(), TWO = kpi(R(2));
function wrapped(ast) {
  const { A, D, core } = affine(ast);
  if (free(core) || kzero(A) || ![A, D].every((k) => Number.isFinite(k.v))) return null;
  const o = blank(), k = kdiv(kneg(D), A); // core = k on the x-axis
  const at = (L, u) => kdiv(ksub(u, L.C), L.B);
  const line = (n) => { const L = linear(n); return L && !kzero(L.B) && Number.isFinite(L.B.v) && Number.isFinite(L.C.v) ? L : null; };
  if (core.t === 'f' && ['sin', 'cos', 'tan', 'sec', 'csc', 'cot'].includes(core.n)) {
    const L = line(core.a);
    if (!L) return null;
    o.trig = L.B;
    const fam = (u, period) => { const p = kdiv(period, L.B); return { start: at(L, u), period: p.v < 0 ? kneg(p) : p }; };
    if (core.n === 'tan' || core.n === 'sec') o.fams = [fam(HALF, PI)];
    if (core.n === 'cot' || core.n === 'csc') o.fams = [fam(kint(0), PI)];
    let name = core.n, c = k;
    if (name === 'sec' || name === 'csc') { name = name === 'sec' ? 'cos' : 'sin'; c = kzero(k) ? K(NaN) : kdiv(kint(1), k); }
    const ok = Math.abs(c.v) <= 1 + 1e-13, v = Math.max(-1, Math.min(1, c.v));
    if (name === 'sin' && ok) {
      const u = snap(Math.asin(v), true);
      o.xfams = kzero(u) ? [fam(u, PI)] : Math.abs(v) === 1 ? [fam(u, TWO)] : [fam(u, TWO), fam(ksub(PI, u), TWO)];
    } else if (name === 'cos' && ok) {
      const u = snap(Math.acos(v), true);
      o.xfams = v === 0 ? [fam(HALF, PI)] : Math.abs(v) === 1 ? [fam(u, TWO)] : [fam(u, TWO), fam(kneg(u), TWO)];
    } else if (name === 'tan') o.xfams = [fam(snap(Math.atan(c.v), true), PI)];
    else if (name === 'cot') o.xfams = [fam(kzero(c) ? HALF : snap(Math.atan(1 / c.v), true), PI)];
    return o;
  }
  const inner = core.t === '^' ? (free(core.a) ? core.b : core.a) : core.a, L = inner && line(inner);
  if (!L) return null;
  if (core.t === '^' && free(core.a)) {
    const b = konst(core.a).v;
    if (!(b > 0) || b === 1) return null;
    o.ha = [D];
    if (k.v > 0) o.xint = [at(L, snap(Math.log(k.v) / Math.log(b)))];
    return o;
  }
  if (core.t === '^') {
    const e = exact(core.b);
    if (!e || e.n <= 0n) return null;
    o.sureX = false; // no asymptotes or holes; intercepts are found numerically
    return o;
  }
  const isLog = core.t === 'log' || core.n === 'ln' || core.n === 'log';
  if (isLog) {
    const b = core.t === 'log' ? konst(core.b).v : core.n === 'ln' ? Math.E : 10;
    if (!(b > 0) || b === 1) return null;
    o.va = [at(L, kint(0))];
    o.xint = [at(L, snap(b ** k.v))];
    return o;
  }
  if (core.t !== 'f') return null;
  const sq = (x) => kmul(x, x);
  if (core.n === 'sqrt') { if (k.v >= 0) o.xint = [at(L, sq(k))]; } else if (core.n === 'cbrt') o.xint = [at(L, kmul(k, sq(k)))];
  else if (core.n === 'abs') o.xint = k.v < 0 ? [] : kzero(k) ? [at(L, k)] : [at(L, k), at(L, kneg(k))];
  else if (core.n === 'arctan') {
    const h = kmul(A, HALF); o.ha = [kadd(D, h), ksub(D, h)];
    if (Math.abs(k.v) < Math.PI / 2 - 1e-12) o.xint = [at(L, snap(Math.tan(k.v)))];
  } else if (core.n === 'arcsin') { if (Math.abs(k.v) <= Math.PI / 2 + 1e-12) o.xint = [at(L, snap(Math.sin(k.v)))]; } else if (core.n === 'arccos') { if (k.v >= -1e-12 && k.v <= Math.PI + 1e-12) o.xint = [at(L, snap(Math.cos(k.v)))]; } else return null;
  return o;
}

/** Built only from pieces that never blow up or skip a point. */
const tame = (n) => {
  if (free(n) || n.t === 'v') return true;
  if (n.t === 'neg') return tame(n.a);
  if ('+-*'.includes(n.t)) return tame(n.a) && tame(n.b);
  if (n.t === '/') return free(n.b) && tame(n.a);
  if (n.t === '^') { if (free(n.a)) return konst(n.a).v > 0 && tame(n.b); const e = exact(n.b); return !!e && e.n > 0n && tame(n.a); }
  return n.t === 'f' && ['sin', 'cos', 'abs', 'sqrt', 'cbrt', 'arctan', 'arcsin', 'arccos'].includes(n.n) && tame(n.a);
};

export function analyze(ast) {
  const f = compile(ast);
  let o = null;
  try { o = rational(ast) || wrapped(ast); } catch (e) { if (!(e instanceof RangeError)) throw e; }
  if (!o) o = { ...blank(), sure: false, sureX: false, noVA: tame(ast) };
  if (!o.yint) {
    const y = f(0);
    const cut = o.va.some((k) => k.v === 0) || o.holes.some((h) => h.x.v === 0) || o.fams.some((m) => Math.abs(m.start.v / m.period.v - Math.round(m.start.v / m.period.v)) < 1e-9);
    if (Number.isFinite(y) && !cut) o.yint = snap(y, true);
  }
  o.f = f;
  o.hasTrig = some(ast, (n) => n.t === 'f' && ['sin', 'cos', 'tan', 'sec', 'csc', 'cot'].includes(n.n) && !free(n));
  // sin(πx) is read on a plain number scale, sin(x) on a scale of π
  o.piScale = o.trig ? !(o.trig.q && rzero(o.trig.q[0])) : o.hasTrig;
  return o;
}

/** Members of start + n·period between x0 and x1. */
export function members({ start, period }, x0, x1, cap = 200) {
  const out = [];
  if (!(period.v > 0)) return out;
  for (let n = Math.ceil((x0 - start.v) / period.v - 1e-9); out.length < cap; n++) {
    const x = kadd(start, kmul(kint(n), period));
    if (x.v > x1 + 1e-9) break;
    out.push(x);
  }
  return out;
}
/** Sign changes of f between x0 and x1, checked so that a jump is not taken for a zero. */
export function crossings(f, x0, x1, n = 1200) {
  const out = [];
  let a = x0, fa = f(a);
  for (let i = 1; i <= n; i++) {
    const b = x0 + ((x1 - x0) * i) / n, fb = f(b);
    if (fb === 0) out.push(snap(b));
    else if (fa * fb < 0) {
      let p = a, q = b, fp = fa;
      for (let k = 0; k < 80; k++) { const m = (p + q) / 2, fm = f(m); if (m === p || m === q) break; if (fm === 0) { p = q = m; break; } if (fm * fp > 0) { p = m; fp = fm; } else q = m; }
      const z = (p + q) / 2;
      if (Math.abs(f(z)) < 1e-6 * Math.max(1, Math.abs(fa), Math.abs(fb)) && Math.abs(f(z)) < 1e-6) out.push(snap(z, true));
    }
    a = b; fa = fb;
  }
  return out;
}

export const famTex = ({ start, period }) => {
  const p = ktex(period), s = ktex(start), t = p.t === '1' ? 'n' : `${p.t} n`;
  return `x ${p.ap || s.ap ? '\\approx' : '='} ${kzero(start) ? '' : `${s.t} + `}${t}`;
};
export { eqTex, lineTex };
