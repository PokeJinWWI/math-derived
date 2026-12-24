// Drawing helpers shared by the problem types.
import { C } from '../../kit.js';
/** Axes a grader would accept, with room for names such as "t (s)". */
export const ax = (g, o = {}) => {
  g.axes({ ...o, x: '', y: '' });
  const [, x1, , y1] = g.bounds, a = o.a ?? 1;
  g.label([x1, 0], o.x || 'x', { c: C.gy, at: 'e', dx: -4, dy: o.nameY ?? (o.x ? 17 : -16), size: 0.9, a });
  g.label([0, y1], o.y || 'y', { c: C.gy, at: 'w', dx: 11, dy: -13, size: 0.9, a });
};
/** A dashed asymptote with its equation. */
export const vline = (g, x, s, o = {}) => { const B = g.bounds; g.seg([x, B[2]], [x, B[3]], { c: C.ye, w: 3, dash: 9, ...o }); g.label([x, o.at ?? B[2]], s, { c: o.c || C.ye, at: o.left ? 'e' : 'w', dx: o.left ? -9 : 9, dy: o.dy ?? 20, a: o.a }); };
export const hline = (g, y, s, o = {}) => { const B = g.bounds; g.seg([B[0], y], [B[1], y], { c: C.ye, w: 3, dash: 9, ...o }); g.label([o.at ?? B[1], y], s, { c: o.c || C.ye, at: o.at === undefined ? 'e' : 'w', dx: -6, dy: o.dy ?? 16, a: o.a }); };
/** An open circle: a point the graph does not include. */
export const hole = (g, p, o = {}) => { g.dot(p, { c: o.c || C.or, r: 9, a: o.a }); g.dot(p, { c: C.bg, r: 5, a: o.a }); };
/** Places a picture at p with a scale of k pixels per unit, whatever the scale of the axes. */
export const inset = (g, [x, y], k) => (u, v) => [x + (u * k) / g.sx, y + (v * k) / g.sy];
