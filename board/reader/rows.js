// Handwriting on several lines is read one line at a time.
const span = (l, k) => [Math.min(...l.flat().map((p) => p[k])), Math.max(...l.flat().map((p) => p[k]))];
const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), cuts = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
/** Every equals sign: two short level strokes, one right above the other. */
function signs(strokes, letter) {
  const bars = strokes.map((s) => { const [a, b] = span([s], 0), [c, d] = span([s], 1); return { s, a, b, y: (c + d) / 2, w: b - a, h: d - c }; }).filter((q) => q.w > 0 && q.h < 0.45 * q.w && !strokes.some((s) => s !== q.s && s.some((c, i) => i && cuts(s[i - 1], c, q.s[0], q.s[q.s.length - 1])))), out = [], taken = new Set();
  const pairs = bars.flatMap((p, i) => bars.slice(i + 1).map((q) => ({ p, q, gap: Math.abs(p.y - q.y), wide: Math.max(p.w, q.w), slim: Math.min(p.w, q.w), both: Math.min(p.b, q.b) - Math.max(p.a, q.a) }))).filter((z) => z.gap > 0 && (z.gap < 0.9 * z.slim || z.gap < Math.min(2.2 * z.wide, 0.8 * letter)) && z.wide < 3.2 * z.slim && z.both > 0.4 * z.slim && !bars.some((r) => r !== z.p && r !== z.q && (r.y - z.p.y) * (r.y - z.q.y) < 0 && Math.min(r.b, z.p.b, z.q.b) > Math.max(r.a, z.p.a, z.q.a))).sort((a, b) => a.gap - b.gap);
  for (const { p, q } of pairs) if (!taken.has(p) && !taken.has(q)) { taken.add(p); taken.add(q); out.push({ x: (Math.min(p.a, q.a) + Math.max(p.b, q.b)) / 2, y: (p.y + q.y) / 2, l: [p.s, q.s] }); }
  return out;
}
/** Splits strokes into equations, top to bottom. Each equals sign holds one line together, even when the lines touch. Without two of them, a clear gap is needed. A fraction stays together. */
export function rows(strokes) {
  const high = strokes.map((s) => { const [a, b] = span([s], 1); return b - a; }).sort((a, b) => a - b), letter = high[Math.floor(high.length * 0.75)] || 1, eq = signs(strokes, letter).sort((a, b) => a.y - b.y);
  if (eq.length > 1) {
    const lines = []; for (const e of eq) { const l = lines.find((q) => Math.abs(q[0].y - e.y) < 0.6 * letter); if (l) l.push(e); else lines.push([e]); }
    const at = lines.map((l) => l.reduce((t, e) => t + e.y, 0) / l.length), own = new Map(lines.flatMap((l, i) => l.flatMap((e) => e.l.map((s) => [s, i])))), out = lines.map(() => []), gapY = (s, i) => { const [a, b] = span([s], 1); return Math.abs((a + b) / 2 - at[i]); };
    for (const s of strokes) out[own.get(s) ?? at.reduce((b, _, i) => (gapY(s, i) < gapY(s, b) ? i : b), 0)].push(s);
    fix(out, own, letter); return out.flatMap((l, i) => beside(l, lines[i], letter));
  }
  return byGap(strokes);
}
/** Parts of a fraction stay with their bar: what sits right above or below a bar goes where the bar went. */
function fix(out, own, letter) {
  for (const l of out) for (const bar of [...l]) {
    const [a, b] = span([bar], 0), [c, d] = span([bar], 1); if (own.has(bar) || d - c > 0.2 * (b - a) || b - a < 0.75 * letter || l.some((s) => s !== bar && [s[0], s[s.length - 1]].some((q) => Math.hypot(q[0] - bar[0][0], q[1] - bar[0][1]) < 0.35 * letter))) continue; // the top of a root is not a fraction bar
     const y = (c + d) / 2;
    for (const m of out) if (m !== l) for (const s of [...m]) { if (own.has(s)) continue; const [p, q] = span([s], 0), [t, u] = span([s], 1), x = (p + q) / 2, h = u - t, off = Math.max(t - y, y - u, 0); if (x > a && x < b && q - p < b - a && off < 0.8 * Math.max(h, 1) && !m.some((z) => z !== s && !own.has(z) && near(z, s) < off)) { m.splice(m.indexOf(s), 1); l.push(s); } }
  }
}
const near = (p, q) => Math.hypot(...[0, 1].map((k) => { const [a, b] = span([p], k), [c, d] = span([q], k); return Math.max(a - d, c - b, 0); }));
/** Two equations next to each other have a wide space between them. */
function beside(l, eq, letter) {
  if (eq.length < 2) return [l]; const list = l.map((s) => ({ s, x: span([s], 0) })).sort((a, b) => a.x[0] - b.x[0]), out = [[]]; let end = -Infinity;
  const xs = eq.map((e) => e.x).sort((a, b) => a - b);
  for (const q of list) { if (out[out.length - 1].length && q.x[0] - end > 1.1 * letter && xs.some((x) => x < end) && xs.some((x) => x > q.x[0]) && holdsSign(out[out.length - 1], eq)) out.push([]); out[out.length - 1].push(q.s); end = Math.max(end, q.x[1]); }
  return out;
}
const holdsSign = (l, eq) => eq.some((e) => e.l.every((s) => l.includes(s)));
function byGap(strokes) {
  const list = strokes.map((s) => ({ s: [s], y: span([s], 1) })).sort((a, b) => a.y[0] - b.y[0]), out = [];
  for (const r of list) { const l = out[out.length - 1]; if (l && r.y[0] <= l.y[1]) { l.s.push(...r.s); l.y[1] = Math.max(l.y[1], r.y[1]); } else out.push({ s: [...r.s], y: [...r.y] }); }
  const tall = out.map((l) => l.y[1] - l.y[0]).sort((a, b) => a - b), full = tall[Math.floor(tall.length * 0.75)] || 1, wide = (l) => { const [a, b] = span(l.s, 0); return b - a; };
  for (let i = 0; i < out.length - 1;) { // flat pieces (bars, minus and equals signs) and close pieces belong to the line next to them
    const a = out[i], b = out[i + 1], gap = b.y[0] - a.y[1], flat = (l) => l.y[1] - l.y[0] < 0.35 * full || (l.s.length === 1 && wide(l) > 3 * (l.y[1] - l.y[0]));
    if (gap < 0.22 * full || ((flat(a) || a.bar || flat(b)) && gap < 0.8 * full)) { a.bar = flat(b); a.s.push(...b.s); a.y[1] = Math.max(a.y[1], b.y[1]); out.splice(i + 1, 1); if (i) i--; } else i++;
  }
  const order = new Map(strokes.map((s, i) => [s, i])); return out.map((l) => l.s.sort((a, b) => order.get(a) - order.get(b)));
}
