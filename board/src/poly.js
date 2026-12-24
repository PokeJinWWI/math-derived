// Polynomials with exact fraction coefficients: p[i] is the coefficient of x^i.
import { R, R0, R1, radd, rsub, rmul, rdiv, rneg, rzero, rnum, near, kr, K, snap } from './num.js';

export const trim = (p) => { p = [...p]; while (p.length && rzero(p[p.length - 1])) p.pop(); return p; };
export const deg = (p) => p.length - 1; // the zero polynomial has degree -1
export const padd = (a, b, f = radd) => trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => f(a[i] || R0, b[i] || R0)));
export const psub = (a, b) => padd(a, b, rsub);
export const pneg = (a) => a.map(rneg);
export function pmul(a, b) {
  if (!a.length || !b.length) return [];
  const out = Array(a.length + b.length - 1).fill(R0);
  a.forEach((x, i) => b.forEach((y, j) => { out[i + j] = radd(out[i + j], rmul(x, y)); }));
  return trim(out);
}
export function pdivmod(a, b) {
  let r = [...a];
  const q = Array(Math.max(0, a.length - b.length + 1)).fill(R0), lead = b[b.length - 1];
  for (let i = r.length - b.length; i >= 0; i--) {
    const c = rdiv(r[i + b.length - 1], lead);
    q[i] = c;
    b.forEach((v, j) => { r[i + j] = rsub(r[i + j], rmul(c, v)); });
  }
  return [trim(q), trim(r)];
}
const monic = (p) => (p.length ? p.map((c) => rdiv(c, p[p.length - 1])) : p);
export function pgcd(a, b) { while (b.length) [a, b] = [b, monic(pdivmod(a, b)[1])]; return monic(a); }
export const pval = (p, x) => p.reduceRight((s, c) => radd(rmul(s, x), c), R0);
export const deriv = (p) => trim(p.slice(1).map((c, i) => rmul(c, R(i + 1))));

function floatRoots(p) {
  const n = p.length - 1, f = (x) => { let s = 0; for (let i = n; i >= 0; i--) s = s * x + p[i]; return s; };
  if (n < 1) return [];
  if (n === 1) return [-p[0] / p[1]];
  const top = 1 + Math.max(...p.slice(0, -1).map((c) => Math.abs(c / p[n])));
  const cuts = [-top, ...floatRoots(p.slice(1).map((c, i) => c * (i + 1))), top], out = [];
  for (let i = 1; i < cuts.length; i++) {
    let a = cuts[i - 1], b = cuts[i], fa = f(a);
    const fb = f(b);
    if (fb === 0) { out.push(b); continue; }
    if (fa === 0 || fa * fb > 0) continue;
    for (let k = 0; k < 200; k++) { const m = (a + b) / 2, fm = f(m); if (m === a || m === b) break; if (fm * fa > 0) { a = m; fa = fm; } else b = m; }
    out.push((a + b) / 2);
  }
  return [...new Set(out)].sort((x, y) => x - y);
}
/** All real roots, each once. Fractions are recognised and checked exactly. */
export function roots(p) {
  if (deg(p) < 1) return [];
  const sf = monic(pdivmod(p, pgcd(p, deriv(p)))[0]);
  return floatRoots(sf.map(rnum)).map((v) => {
    const r = near(v, 100000);
    return r && Math.abs(rnum(r) - v) < 1e-6 * Math.max(1, Math.abs(v)) && rzero(pval(sf, r)) ? kr(r) : K(v);
  });
}
export const constant = (r) => (rzero(r) ? [] : [r]);
export const X = [R0, R1];
/** Value of n/d at a root, exact when the root is. */
export function ratioAt(n, d, x) {
  if (x.q) return kr(rdiv(pval(n, x.q[0]), pval(d, x.q[0])));
  const f = (p) => p.reduceRight((s, c) => s * x.v + rnum(c), 0);
  return snap(f(n) / f(d));
}
