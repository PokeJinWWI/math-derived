// End behavior: the view zooms out on a polynomial or rational function until it can't be told apart from
// its highest-power term. The zoom is k times in x and k^p times in y, where p is the power of that term.
// That keeps the term's own curve still on the screen while the graph settles onto it.
import { ktex, kneg, kr, R } from '../num.js';

export const lead = (sol) => (sol?.kind === 'fn' && !sol.dom && sol.lead) || null;
export const leadAt = ({ c, p }) => (x) => c.v * x ** p;
/** The highest-power term in LaTeX, as an equation. */
export function leadTex({ c, p }) {
  const s = ktex(c), eq = s.ap ? '\\approx' : '=', x = Math.abs(p) === 1 ? 'x' : `x^{${Math.abs(p)}}`;
  if (p === 0) return `y ${eq} ${s.t}`;
  if (p > 0) return `y ${eq} ${s.t === '1' ? '' : s.t === '-1' ? '-' : s.t}${x}`;
  const minus = c.v < 0 ? '-' : '', a = minus ? kneg(c) : c;
  if (a.q && a.q[0].d !== 1n) return `y ${eq} ${minus}\\frac{${ktex(kr(R(a.q[0].n))).t}}{${a.q[0].d}${x}}`;
  return `y ${eq} ${minus}\\frac{${ktex(a).t}}{${x}}`;
}
/** What y does at each end: 1 for up, -1 for down, or 0 when it levels off. */
export const ends = ({ c, p }) => (p <= 0 ? [0, 0] : [Math.sign(c.v) * (p % 2 ? -1 : 1), Math.sign(c.v)]);
export function conclusion(l) {
  const flat = l.p === 0 ? ktex(l.c) : { t: '0' }, to = (s) => (s ? (s > 0 ? '\\infty' : '-\\infty') : flat.t), [a, b] = ends(l);
  return [`As $x \\to \\infty$, $y \\to ${to(b)}$. As $x \\to -\\infty$, $y \\to ${to(a)}$.`, `Far from the center, the graph looks like $${leadTex(l)}$${l.p === 0 && flat.ap ? ', rounded' : ''}.`];
}
/** How far to zoom out before the two curves are within 3 pixels of each other near the ends. */
export function reach(sol, view, w, h) {
  const l = lead(sol), g = leadAt(l), up = Math.max(0, l.p), X = w / 2 / view.sx + Math.abs(view.cx), Y = h / 2 / view.sy;
  const x0 = l.p > 0 ? Math.min(X, (Y / Math.abs(l.c.v)) ** (1 / l.p)) : X, most = Math.min(1000, view.sx / 1e-6, up ? (view.sy / 1e-9) ** (1 / up) : Infinity);
  const gap = (k) => Math.max(...[-1, -0.75, -0.5, 0.5, 0.75, 1].map((u) => { const x = u * x0 * k, d = Math.abs(sol.f(x) - g(x)); return Number.isFinite(d) ? (d * view.sy) / k ** up : 0; }));
  let k = 3; while (k < most && gap(k) > 3) k *= 1.1;
  return Math.max(1, Math.min(k, most));
}
/** Is the origin, and so both ends, in view? */
const centered = (v, w, h) => Math.abs(v.cx) * v.sx < w * 0.35 && Math.abs(v.cy) * v.sy < h * 0.45;
/** Starts the tool on a graph. fit(): a window for when this one is somewhere off to the side. */
export function start(card, sol, fit) { const view = centered(card.view, card.w, card.h) ? card.view : fit(); return { view, end: { t: 0, k: reach(sol, view, card.w, card.h), p: Math.max(0, lead(sol).p) } }; }
const scaled = (v, x, y) => ({ cx: v.cx * x, cy: v.cy * y, sx: v.sx / x, sy: v.sy / y });
/** Slides to moment t (0 to 1). It only rescales the window it finds, so panning and zooming in between are kept. */
export function move(card, t) { const { k, p, t: old } = card.end, x = k ** (t - old); return { view: scaled(card.view, x, x ** p), end: { ...card.end, t } }; }
/** The curve changed: work out the zoom again and stay at the same moment. */
export function again(card, sol) { if (!lead(sol)) return {}; const at = { ...card, ...move(card, 0) }; at.end = { t: 0, k: reach(sol, at.view, card.w, card.h), p: Math.max(0, lead(sol).p) }; return move(at, card.end.t); }
export const stop = (card) => ({ view: move(card, 0).view, end: undefined });
