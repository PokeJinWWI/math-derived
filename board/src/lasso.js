// Circling handwriting: which strokes are inside the loop, and a clean picture of only those strokes.
export function inside([x, y], loop) {
  let hit = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) { const [a, b] = loop[i], [c, d] = loop[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit; }
  return hit;
}
/** strokes: [{ pts: [[x, y, f]], w }] in page units. A stroke counts when most of it is inside. */
export const circled = (strokes, loop) => strokes.filter((s) => s.pts.filter((p) => inside(p, loop)).length > s.pts.length * 0.6);
/** Where the picture sits: { x, y, k, w, h }, with k pixels per page unit. */
export function frame(strokes, most = 1024) {
  let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const s of strokes) for (const [x, y] of s.pts) { a = Math.min(a, x - s.w); b = Math.min(b, y - s.w); c = Math.max(c, x + s.w); d = Math.max(d, y + s.w); }
  const pad = 24, W = c - a + 2 * pad, H = d - b + 2 * pad, k = Math.min(2, most / Math.max(W, H));
  return { x: a - pad, y: b - pad, k, w: Math.max(32, Math.round(W * k)), h: Math.max(32, Math.round(H * k)) };
}
