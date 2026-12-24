import { C, polar, TAU, PI } from './kit.js';
// The home page picture: a point on a circle, and the wave its height traces out.
export const hero = {
  params: { a: [0.9, 0, 6.28, 0.01] },
  view: [-1.2, 7.6, -1.35, 1.35],
  draw(g, p) {
    const s = g.on(0), P = polar(1, p.a), x0 = 1.35;
    g.circle([0, 0], 1, { c: C.gy, w: 2, d: s });
    g.seg([-1.15, 0], [x0 + TAU, 0], { c: C.dk, w: 2 });
    g.path(g.arcPts([0, 0], 1, 0, p.a), { c: C.ye, w: 5, d: s });
    g.seg([0, 0], P, { c: C.wh, w: 3, a: s });
    g.seg([P[0], 0], P, { c: C.bl, w: 5, a: s });
    g.plot((x) => Math.sin(x - x0), x0, x0 + TAU, { c: C.dk, w: 3, d: s });
    g.plot((x) => Math.sin(x - x0), x0, x0 + Math.max(0.001, p.a), { c: C.bl, w: 5, a: s });
    g.seg([x0, 0], [x0 + p.a, 0], { c: C.ye, w: 5, a: s });
    g.seg(P, [x0 + p.a, P[1]], { c: C.gy, w: 1.5, dash: 6, a: 0.8 * s });
    g.seg([x0 + p.a, 0], [x0 + p.a, P[1]], { c: C.bl, w: 5, a: s });
    g.label([x0 + p.a, P[1] / 2], '\\sin\\theta', { c: C.bl, at: p.a > PI * 1.5 ? 'e' : 'w', dx: p.a > PI * 1.5 ? -10 : 10, a: s * (Math.abs(P[1]) > 0.2) });
    g.label([x0 + p.a / 2, 0], '\\theta', { c: C.ye, dy: P[1] > 0 ? -16 : 16, a: s * (p.a > 0.5) });
    g.handle(P, (x, y) => { p.a = (Math.atan2(y, x) + TAU) % TAU; }, { a: s });
  },
};
