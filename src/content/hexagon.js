import { C, r, polar, PI, range } from '../kit.js';
// The magic hexagon: sin, cos on top; tan, cot in the middle; sec, csc below; 1 in the center.
export const ring = ['\\tan', '\\sin', '\\cos', '\\cot', '\\csc', '\\sec']; // clockwise from the left corner
const at = (i) => polar(1.55, PI - (i * PI) / 3);
const col = { '\\sin': C.bl, '\\cos': C.ye, '\\tan': C.or, '\\cot': C.te, '\\sec': C.pu, '\\csc': C.re };
const T = (s) => s + '\\theta';
export const hexagon = (start) => ({
  hint: 'Click any corner, then change the pattern with the slider.',
  params: { m: [start, 1, 4, 1, r`\text{pattern}`, 'te'], i: [0, 0, 5, 1, r`\text{corner}`, 'ye'] },
  view: [-2.9, 2.9, -2.6, 2.45],
  draw(g, p) {
    const i = p.i, n = (k) => (i + k + 6) % 6, hot = new Set([i]);
    range(6, (k) => g.seg(at(k), at((k + 1) % 6), { c: C.dk, w: 3 })); range(3, (k) => g.seg(at(k), at(k + 3), { c: C.dk, w: 2 }));
    let line = '', name = '';
    if (p.m === 1) {
      name = 'Clockwise: each function = next ÷ the one after'; hot.add(n(1)).add(n(2));
      g.arrow(at(i), at(n(1)), { c: C.wh, w: 5 }); g.arrow(at(n(1)), at(n(2)), { c: C.wh, w: 5 });
      line = `${T(ring[i])}=\\dfrac{${T(ring[n(1)])}}{${T(ring[n(2)])}}`;
    } else if (p.m === 2) {
      name = 'Across the center: reciprocals'; hot.add(n(3)); g.seg(at(i), at(n(3)), { c: C.wh, w: 5 });
      line = `${T(ring[i])}=\\dfrac{1}{${T(ring[n(3)])}}`;
    } else if (p.m === 3) {
      name = 'Neighbors multiply to the one between them'; hot.add(n(-1)).add(n(1)); g.arrow(at(n(-1)), at(i), { c: C.wh, w: 5 }); g.arrow(at(n(1)), at(i), { c: C.wh, w: 5 });
      line = `${T(ring[i])}=${T(ring[n(-1)])}\\,${T(ring[n(1)])}`;
    } else {
      name = 'Shaded triangles: top² + top² = bottom²';
      const tri = [[1, 2, 'c'], [0, 'c', 5], ['c', 3, 4]], sel = { 0: 1, 1: 0, 2: 0, 3: 2, 4: 2, 5: 1 }[i];
      tri.forEach((t, k) => g.poly(t.map((q) => (q === 'c' ? [0, 0] : at(q))), { c: k === sel ? C.te : C.gy, fill: k === sel ? 0.35 : 0.12, w: k === sel ? 4 : 1.5 }));
      hot.clear(); tri[sel].forEach((q) => hot.add(q));
      line = [r`\sin^2\theta+\cos^2\theta=1`, r`\tan^2\theta+1=\sec^2\theta`, r`1+\cot^2\theta=\csc^2\theta`][sel];
    }
    range(6, (k) => { const on = hot.has(k); g.circle(at(k), 0.36, { c: on ? col[ring[k]] : C.gy, fill: on ? 0.28 : 0.08, w: k === i ? 6 : on ? 3.5 : 1.5 }); g.label(at(k), ring[k], { c: on ? col[ring[k]] : C.gy, size: 1.15 }); g.button(at(k), 0.42 * g.sx, () => { p.i = k; }); });
    g.circle([0, 0], 0.27, { c: C.wh, fill: 0.12, w: hot.has('c') || p.m === 2 ? 4 : 1.5 }); g.label([0, 0], '1', { size: 1.15 });
    g.text([0, 2.05], name, { c: C.gy }); g.label([0, -2.15], line, { size: 1.35 });
  },
});
