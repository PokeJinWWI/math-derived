// A set of numbers on a number line: {x | x > 2}, [0, 5), or a condition such as -1 < x ≤ 3.
import { make, lerp, ease } from './kit.js';
import { readSet, intervals, numberTex, wholes } from '../sets.js';
const cache = new Map(), of = (c) => { let q = cache.get(c.eq); if (!q) { q = readSet(c.eq); if (!q) throw new Error('no set'); cache.set(c.eq, q); if (cache.size > 60) cache.delete(cache.keys().next().value); } return q; };
const reach = (r) => { const v = r.flatMap((q) => [q.a, q.b]).filter(Boolean).map((k) => k.v), a = Math.min(0, ...v), b = Math.max(0, ...v), m = Math.max(r.only === 'ℤ' ? 6 : 3, (b - a) * 0.35); return [a - m, b + m]; };
const step = (d) => { for (let e = 1e-4; e < 1e9; e *= 10) for (const m of [1, 2, 5]) if (d / (m * e) <= 14) return m * e; return 1e9; };
export const line = make({
  id: 'numline', name: 'Number line', icon: 'numline', time: 2.5, slide: 'draw', size: [620, 130], typed: true,
  kinds: { more: { name: 'x > 2', icon: 'numline', eq: '{x | x > 2}' } },
  dims: (c) => { of(c); return {}; }, panes: (c) => [{ x: reach(of(c).region), y: [-1, 1], free: true }],
  paint(K, c, T) {
    const { region, tex, name } = of(c), p = K.bare(0), [lo, hi] = reach(region), s = Math.max(region.only === 'ℤ' ? 1 : 0, step(hi - lo)), px = 1 / p.view.sx, py = 1 / p.view.sy, y0 = -0.05; p.arrow([lo + 6 * px, y0], [hi - 4 * px, y0], T.axis, 2.4);
    for (let i = Math.ceil(lo / s); i * s < hi - 26 * px; i++) { const x = i * s; if (x < lo + 20 * px) continue; p.line([[x, y0 - 6 * py], [x, y0 + 6 * py]], T.axis, 2); p.tag(String(+x.toFixed(6)), [x, y0], T.axis, { way: -Math.PI / 2, r: 11, small: true, drop: true }); } p.tag(name, [hi, y0], T.axis, { way: Math.PI / 2, r: 14 });
    const t = ease(c.t); if (region.only === 'ℤ') { // separate numbers: a dot for each, and three small ones where they go on
      const l = wholes(region, lo + 18 * px, hi - 62 * px), n = Math.ceil(l.length * t); l.slice(0, n).forEach((x) => p.dot([x, y0], T.curve, 7)); if (t > 0.98) for (const [on, x, way] of [[region.some((q) => !q.b), hi, -1], [region.some((q) => !q.a), lo, 1]]) if (on) for (const k of [0, 1, 2]) p.dot([x + way * (34 + 9 * k) * px, y0 + 17 * py], T.curve, 2.6);
    } else for (const q of region) {
      const a = q.a ? q.a.v : null, b = q.b ? q.b.v : null; if (a !== null && a === b) { p.dot([a, y0], T.curve, 8); continue; } const from = a ?? b ?? 0, L = a ?? lo, R = b ?? hi - 4 * px, x1 = a === null ? (b === null ? lerp(from, lo + 6 * px, t) : b) : a, x2 = a === null ? (b === null ? lerp(from, R, t) : lerp(b, L + 6 * px, t)) : lerp(a, R, t);
      const u = Math.min(x1, x2), v = Math.max(x1, x2); p.line([[u + (a === null && t > 0.9 ? 16 * px : 0), y0], [v - (b === null && t > 0.9 ? 16 * px : 0), y0]], T.curve, 7); if (a === null && t > 0.9) p.arrow([u + 22 * px, y0], [lo + 1 * px, y0], T.curve, 6); if (b === null && t > 0.9) p.arrow([v - 22 * px, y0], [hi - 1 * px, y0], T.curve, 6);
      for (const [k, on, shown] of [[q.a, q.ac, true], [q.b, q.bc, a === null || t > 0.98]]) if (k && shown) { p.dot([k.v, y0], T.curve, 8, !on); if (Math.abs(k.v / s - Math.round(k.v / s)) > 1e-9) p.tag(numberTex(k), [k.v, y0], T.curve, { way: Math.PI / 2, r: 15 }); }
    }
    K.read(tex); if (!region.length) K.read('\\text{no numbers}', T.hole);
  },
  say: (c) => { const { region: r } = of(c); return r.only === 'ℤ' ? [`The numbers in it: $${intervals(r)}$.`, 'They stand apart, so there is nothing between the dots.'] : r.only ? [`$${intervals(r)}$. Fractions lie everywhere on the line, so it looks full, but numbers such as $\\sqrt{2}$ are missing.`] : [`In interval notation: $${intervals(r)}$.`, 'A filled circle belongs to the set. An open circle does not.']; },
});
/** Set notation typed in the box, as a card, or null. */
export function readLine(text) { const q = readSet(text); return q && { card: { ...line.start(), kind: 'own', eq: text.trim(), dims: {} }, tex: q.tex, letters: [] }; }
