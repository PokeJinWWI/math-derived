// Checks algebra written line by line. It says which line doesn't follow, never what the right line is.
import { parseExpr, letters, subst, compile } from './expr.js';
const at = (n, v) => compile(subst(n, v))(v.x ?? 0, v.y ?? 0);
function read(line) {
  const p = line.replace(/^\s*=/, '').split('='); if (p.length > 2 || /[<>≤≥±?]|\bor\b|\band\b/.test(line)) return null;
  try { const [a, b] = p.map((s) => parseExpr(s, { calls: false })); return { f: b ? { t: '-', a, b } : a, eq: !!b, more: /^\s*=/.test(line) }; } catch { return null; }
}
const spots = (names, n) => Array.from({ length: n }, (_, i) => Object.fromEntries(names.map((k, j) => [k, 0.37 + ((i * 1.7320508 + j * 2.2360679 + i * j * 0.61) % 5.3) - (i % 3) * 2.1])));
/** Every place where one side minus the other is 0, for one letter, from -60 to 60. */
function roots(f, k) {
  const g = (x) => at(f, { [k]: x }), out = [], step = 0.0625; let a = -60.013, u = g(a);
  for (let b = a + step; b < 60; b += step) { const v = g(b); if (Number.isFinite(u) && Number.isFinite(v)) { if (u * v < 0) { let [p, q, s] = [a, b, u]; for (let i = 0; i < 60; i++) { const m = (p + q) / 2, w = g(m); if (s * w <= 0) q = m; else { p = m; s = w; } } if (Math.abs(g((p + q) / 2)) < 1e-6 * (1 + Math.abs(u) + Math.abs(v))) out.push((p + q) / 2); } else { const m = (a + b) / 2, w = g(m); if (Math.abs(w) < Math.min(Math.abs(u), Math.abs(v)) || u * w < 0) { let [p, q] = [a, b]; for (let i = 0; i < 80; i++) { const l = p + (q - p) / 3, r = q - (q - p) / 3; if (Math.abs(g(l)) < Math.abs(g(r))) q = r; else p = l; } if (Math.abs(g((p + q) / 2)) < 1e-9 * (1 + Math.abs(u))) out.push((p + q) / 2); } } } a = b; u = v; }
  return out;
}
/** Do two lines say the same thing? true, false, or null when it can't be sure. */
export function follows(one, two) {
  const a = read(one), b = read(two); if (!a || !b || a.eq !== b.eq) return null;
  const names = [...new Set([...letters(a.f), ...letters(b.f)])], pts = spots(names, 14).map((v) => [at(a.f, v), at(b.f, v)]).filter((q) => q.every(Number.isFinite)); if (pts.length < 5) return null;
  if (!a.eq) return pts.every(([p, q]) => Math.abs(p - q) <= 1e-8 * (1 + Math.abs(p) + Math.abs(q)));
  const [p0, q0] = pts.reduce((m, q) => (Math.abs(q[0]) > Math.abs(m[0]) ? q : m)); if (Math.abs(p0) > 1e-9 && Math.abs(q0) > 1e-9 && pts.every(([p, q]) => Math.abs(p * q0 - q * p0) <= 1e-8 * (1 + Math.abs(p * q0) + Math.abs(q * p0)))) return true;
  if (names.length !== 1) return null;
  const k = names[0], zero = (f, x) => { const v = at(f, { [k]: x }); return Math.abs(v) <= 1e-5 * (1 + Math.abs(at(f, { [k]: x + 0.37 }))); }, A = roots(a.f, k), B = roots(b.f, k); if (!A.length && !B.length) return null;
  return A.every((x) => zero(b.f, x)) && B.every((x) => zero(a.f, x));
}
/** lines of typed math. Returns { bad: the first line that doesn't follow (counting from 1) or 0, unsure: lines it couldn't compare }. */
export function check(lines) {
  const unsure = []; for (let i = 1; i < lines.length; i++) { const r = follows(lines[i - 1], lines[i]); if (r === false) return { bad: i + 1, unsure }; if (r === null) unsure.push(i + 1); } return { bad: 0, unsure };
}
