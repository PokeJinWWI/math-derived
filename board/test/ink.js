// Real handwriting for tests: digits and letters cut out of the user's own equations in trial/results.json. A small round 0 stands in for a degree sign.
import fs from 'node:fs';
const file = new URL('../trial/results.json', import.meta.url);
export const items = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).items : null; // the copy given to others has no handwriting in it
const G = { 0: ['y = 100(1 + 0.05)^t', 5], 1: ['x = 1', 4], 2: ['y = 2x + 3', 4], 3: ['y = 2x + 3', 10], 4: ['y = x^2 - 4', 7, 8], 5: ['f(x) = 5 - 3x', 8, 9], 6: ['y = 7x^4 - 8x^2 + 6', 14], 7: ['y = 7x^4 - 8x^2 + 6', 3], 8: ['y = 7x^4 - 8x^2 + 6', 9], 9: ['x^2 + y^2 = 9', 10], x: ['x = 1', 0, 1], a: ['y = a(x - h)^2 + k', 3] };
export const box = (l) => { const p = l.flat(), x = p.map((q) => q[0]), y = p.map((q) => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
const set = (l, x, y, h) => { const [a, b, , d] = box(l), k = h / (d - b); return l.map((s) => s.map((p) => [x + (p[0] - a) * k, y + (p[1] - b) * k])); };
/** t written h tall around x, y. gap: how far the degree sign floats from the number, next to its height. */
export function write(t, x, y, h, gap = 0.2) {
  let u = 0; const out = []; for (const c of t) { const ring = c === '°', [k, ...ids] = G[ring ? 0 : c], g = set(ids.map((i) => items[k].strokes[i]), u + (ring ? h * (gap - 0.18) : 0), ring ? -h * 0.05 : 0, ring ? h * 0.3 : h); out.push(...g); u = box(g)[2] + h * 0.18; }
  const [a, b, c, d] = box(out); return out.map((s) => s.map((p) => [p[0] - (a + c) / 2 + x, p[1] - (b + d) / 2 + y]));
}
export const equation = (k, x, y, h) => set(items[k].strokes, x, y, h);
