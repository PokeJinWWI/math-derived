// Small helpers shared by the engine and every content file. No DOM here, so tests can import it.
export const r = String.raw;
export const C = {
  bl: '#58C4DD', ye: '#FFD84D', te: '#4FD6A8', re: '#FF7565', pu: '#BE9BF0', or: '#FFA45C',
  wh: '#F1F1EC', gy: '#8D949E', dk: '#3A4048', bg: '#0F1113',
};
export const macros = Object.fromEntries(
  ['bl', 'ye', 'te', 're', 'pu', 'or', 'gy'].map((k) => ['\\' + k, `\\textcolor{${C[k].slice(1)}}{#1}`]),
);
/** The name of a part, the same whether it comes from a proof, a label or rendered math. */
export const partName = (s) => s.replace(/[\s\u200b\u2063]/g, '').replace(/\u2212/g, '-');
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
export const lerp = (a, b, s) => a + (b - a) * s;
export const mix = (p, q, s) => p.map((v, i) => lerp(v, q[i], s));
export const rot = ([x, y], a, [cx, cy] = [0, 0]) => {
  const c = Math.cos(a), s = Math.sin(a);
  return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
};
export const polar = (rad, a, [cx, cy] = [0, 0]) => [cx + rad * Math.cos(a), cy + rad * Math.sin(a)];
export const range = (n, f = (i) => i) => Array.from({ length: n }, (_, i) => f(i));
/** Format a number for display: at most d decimals, no trailing zeros, no "-0". */
const show = (x, d = 2) => {
  if (!Number.isFinite(x)) return '\\text{undefined}';
  const s = String(+x.toFixed(d));
  return s === '-0' ? '0' : s;
};
/** A number for display. A rounded value carries an invisible mark, so `relate` can tell = from ≈. */
const MARK = '\u2063';
export const f = (x, d = 2) => {
  if (!Number.isFinite(x)) return show(x, d);
  for (let k = 0; k <= Math.max(3, d); k++) if (Math.abs(x - +x.toFixed(k)) <= 1e-9 * Math.max(1, Math.abs(x))) return show(x, k); // exact
  return x.toFixed(Math.max(3, d)).replace(/^-(?=0\.0+$)/, '') + MARK; // AP style: 1.5001 is written 1.500, not 1.5
};
/** Write ≈ where either side of an equals sign was rounded, and = where both sides are exact. */
export function relate(s, live = false) {
  if (live) s = s.replace(/\\approx\s?/g, '=').replace(/[+-] 0(x(\^\d)?|(?=[=)]|$))/g, '').replace(/(?<![\d.])1(?=x|\\left\(x)/g, ''); // no "1x" or "+ 0x"
  if (s.includes(MARK)) {
    const parts = s.split(/(=|\\q?quad|\\;|,\\ |:\\ |<|>|\\geq?|\\leq?(?!ft))/), rounded = (i) => (parts[i] || '').includes(MARK);
    for (let i = 1; i < parts.length; i += 2) if (parts[i] === '=' && (rounded(i - 1) || rounded(i + 1))) parts[i] = '\\approx ';
    s = parts.join('').replaceAll(MARK, '');
  }
  return s;
}
/** Same, but wrapped in parentheses when negative. */
export const fp = (x, d = 2) => (x < 0 && +x.toFixed(3) !== 0 ? `(${f(x, d)})` : f(x, d));
/** Signed, for writing "+ 3" or "- 3" inside a sum. */
export const fs = (x, d = 2) => (x < 0 && +x.toFixed(3) !== 0 ? `- ${f(-x, d)}` : `+ ${f(x, d)}`);
export const deg = (x) => (x * 180) / Math.PI;
export const rad = (x) => (x * Math.PI) / 180;
export const PI = Math.PI;
export const TAU = 2 * Math.PI;
export const fact = (n) => (n < 2 ? 1 : n * fact(n - 1));
export const choose = (n, k) => Math.round(fact(n) / fact(k) / fact(n - k));
/** Random number for the numeric checks. */
export const R = (a, b) => a + Math.random() * (b - a);
export const RI = (a, b) => Math.floor(R(a, b + 1));
