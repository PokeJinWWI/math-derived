// Exact numbers. A Rat is a BigInt fraction. A K ("constant") is a decimal that also remembers its
// exact form a + bπ (a, b fractions) when it has one, so labels know when to write = and when ≈.
const abs = (n) => (n < 0n ? -n : n);
const gcd = (a, b) => { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a; };

export const R = (n, d = 1n) => {
  n = BigInt(n); d = BigInt(d);
  if (d === 0n) throw new RangeError('zero denominator');
  if (d < 0n) { n = -n; d = -d; }
  const g = gcd(n, d) || 1n;
  return { n: n / g, d: d / g };
};
export const R0 = R(0), R1 = R(1);
export const radd = (a, b) => R(a.n * b.d + b.n * a.d, a.d * b.d);
export const rsub = (a, b) => R(a.n * b.d - b.n * a.d, a.d * b.d);
export const rmul = (a, b) => R(a.n * b.n, a.d * b.d);
export const rdiv = (a, b) => R(a.n * b.d, a.d * b.n);
export const rneg = (a) => ({ n: -a.n, d: a.d });
export const rzero = (a) => a.n === 0n;
export const req = (a, b) => a.n === b.n && a.d === b.d;
export const rsign = (a) => (a.n > 0n ? 1 : a.n < 0n ? -1 : 0);
export const rnum = (a) => {
  const x = Number(a.n) / Number(a.d);
  if (Number.isFinite(x)) return x;
  // very large parts: drop common low digits first
  const cut = BigInt(Math.max(0, Math.min(a.n.toString().length, a.d.toString().length) - 25));
  return Number(a.n / 10n ** cut) / Number(a.d / 10n ** cut);
};
/** Exact fraction for a decimal such as "1.25" or 1e-7. */
export function rdec(x) {
  const m = /^(-?)(\d*)\.?(\d*)(?:e([+-]?\d+))?$/i.exec(String(x));
  if (!m || !(m[2] || m[3])) return null;
  const e = Number(m[4] || 0) - m[3].length, n = BigInt((m[2] || '') + (m[3] || '')) * (m[1] ? -1n : 1n);
  return e >= 0 ? R(n * 10n ** BigInt(e)) : R(n, 10n ** BigInt(-e));
}
const isqrt = (n) => { if (n < 2n) return n; let x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; return x; };
/** Exact square root, or null. */
export const rsqrt = (a) => { if (a.n < 0n) return null; const n = isqrt(a.n), d = isqrt(a.d); return n * n === a.n && d * d === a.d ? R(n, d) : null; };

/** Nearest fraction with a denominator up to maxD. */
export function near(x, maxD) {
  let [h0, k0, h1, k1] = [0, 1, 1, 0], y = x;
  for (let i = 0; i < 40; i++) {
    const a = Math.floor(y), h = a * h1 + h0, k = a * k1 + k0;
    if (k > maxD || !Number.isSafeInteger(h)) break;
    [h0, k0, h1, k1] = [h1, k1, h, k];
    if (Math.abs(y - a) < 1e-13) break;
    y = 1 / (y - a);
  }
  return k1 ? R(h1, k1) : null;
}

// ---- constants a + bπ
export const K = (v) => ({ v, q: null });
export const kr = (r) => ({ v: rnum(r), q: [r, R0] });
export const kint = (n) => kr(R(n));
export const kpi = (r = R1) => ({ v: rnum(r) * Math.PI, q: [R0, r] });
const kq = (a, b) => ({ v: rnum(a) + rnum(b) * Math.PI, q: [a, b] });
export const kadd = (a, b) => (a.q && b.q ? kq(radd(a.q[0], b.q[0]), radd(a.q[1], b.q[1])) : K(a.v + b.v));
export const kneg = (a) => (a.q ? kq(rneg(a.q[0]), rneg(a.q[1])) : K(-a.v));
export const ksub = (a, b) => kadd(a, kneg(b));
export const kzero = (a) => a.v === 0;
export function kmul(a, b) {
  if (a.v === 0 || b.v === 0) return kint(0);
  if (a.q && b.q) {
    if (rzero(b.q[1])) return kq(rmul(a.q[0], b.q[0]), rmul(a.q[1], b.q[0]));
    if (rzero(a.q[1])) return kq(rmul(b.q[0], a.q[0]), rmul(b.q[1], a.q[0]));
  }
  return K(a.v * b.v);
}
export function kdiv(a, b) {
  if (b.v === 0) return K(NaN);
  if (a.v === 0) return kint(0);
  if (a.q && b.q) {
    if (rzero(b.q[1])) return kq(rdiv(a.q[0], b.q[0]), rdiv(a.q[1], b.q[0]));
    if (rzero(a.q[0]) && rzero(b.q[0])) return kr(rdiv(a.q[1], b.q[1]));
  }
  return K(a.v / b.v);
}
/** Recognise a decimal that came out of exact input as a simple fraction or a simple multiple of π. */
export function snap(v, pi = false) {
  if (!Number.isFinite(v)) return K(v);
  const tol = 1e-11 * Math.max(1, Math.abs(v));
  const r = near(v, 120);
  if (r && Math.abs(rnum(r) - v) < tol) return kr(r);
  if (pi) { const s = near(v / Math.PI, 24); if (s && Math.abs(rnum(s) * Math.PI - v) < tol) return kpi(s); }
  return K(v);
}

// ---- display: class rule, a rounded value keeps three decimals
export const dec = (v) => v.toFixed(3).replace(/^-(?=0\.000$)/, '');
const ratTex = (r) => (r.d === 1n ? `${r.n}` : `${r.n < 0n ? '-' : ''}\\frac{${abs(r.n)}}{${r.d}}`);
const plain = (r) => r.d <= 1000n && abs(r.n) < 1000000n;
/** { t: LaTeX, ap: true when the text is a rounded value } */
export function ktex(k) {
  if (k.q) {
    const [a, b] = k.q;
    if (rzero(b) && plain(a)) return { t: ratTex(a), ap: false };
    if (rzero(a) && plain(b)) {
      const n = abs(b.n) === 1n ? '\\pi' : `${abs(b.n)}\\pi`;
      return { t: (b.n < 0n ? '-' : '') + (b.d === 1n ? n : `\\frac{${n}}{${b.d}}`), ap: false };
    }
    // a terminating decimal of at most three places is exact as written
    if (rzero(b) && 1000n % a.d === 0n) return { t: String(k.v), ap: false };
  }
  return { t: dec(k.v), ap: true };
}
export const eqTex = (name, k) => { const s = ktex(k); return `${name} ${s.ap ? '\\approx' : '='} ${s.t}`; };
export const ptTex = (x, y) => { const a = ktex(x), b = ktex(y); return `${a.ap || b.ap ? '\\approx ' : ''}\\left(${a.t},\\, ${b.t}\\right)`; };
/** y = mx + b */
export function lineTex(m, b) {
  if (kzero(m)) return eqTex('y', b);
  const M = ktex(m), B = ktex(b.v < 0 ? kneg(b) : b);
  const mt = M.t === '1' ? '' : M.t === '-1' ? '-' : M.t;
  return `y ${M.ap || (B.ap && !kzero(b)) ? '\\approx' : '='} ${mt}x${kzero(b) ? '' : ` ${b.v < 0 ? '-' : '+'} ${B.t}`}`;
}
