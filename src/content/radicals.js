import { r, C, f, lerp, rot, R, PI } from '../kit.js';
const { sqrt } = Math;
// The algebra behind the ellipse and the hyperbola: √A ± √B = k, solved with a difference of squares.
export default {
  slug: 'two-radicals', name: 'The two-radical template',
  tex: r`\or{\sqrt A}\pm\te{\sqrt B}=\pu k\quad\text{so}\quad\or{\sqrt A}\mp\te{\sqrt B}=\frac{A-B}{\pu k}`,
  assume: r`$A\ge0$, $B\ge0$ and $\pu k\neq0$. Read the top signs together, then the bottom signs together. The picture uses $A>B$.`,
  params: { u: [3, 2.2, 3.5, 0.1, r`\sqrt A`, 'or'], v: [1.4, 0.5, 1.9, 0.1, r`\sqrt B`, 'te'] },
  live: (p) => { const k = p.u + p.v, A = p.u ** 2, B = p.v ** 2; return r`k=\sqrt{${f(A)}}+\sqrt{${f(B)}}=${f(k)}\qquad\frac{A-B}{k}=\frac{${f(A - B)}}{${f(k)}}=${f((A - B) / k)}=\sqrt{${f(A)}}-\sqrt{${f(B)}}`; },
  view: (p, on) => [-0.7, lerp(p.u + p.v + 1.3, Math.max(p.u + p.v + 1.3, 2 * p.u + 0.5), on(3)), lerp(-0.7, -1.75, on(3)), p.u + 0.55],
  draw(g, p) {
    const { u, v } = p, e = g.on(1), d = u - v, k3 = g.on(2), bars = g.on(3), sq = g.on(4);
    // big square A with the small square B cut out of its corner; the lower piece turns and joins the upper one
    g.poly([[0, 0], [u, 0], [u, u], [0, u]], { c: C.or, fill: 0, w: 2.5, a: 1 - 0.75 * e * (1 - sq) });
    g.rect(0, 0, v, v, { c: C.te, fill: 0.35 * (1 - e) + 0.08, w: 3, a: 1 - 0.7 * e }); g.label([v / 2, v / 2], 'B', { c: C.te, size: 1.2, a: 1 - e });
    g.rect(0, v, u, d, { c: C.or, fill: 0.35, w: 3 });
    const c0 = [(u + v) / 2, v / 2], c1 = [u + v / 2, (u + v) / 2], q = (e * PI) / 2, lift = Math.sin(e * PI) * 0.5, c = [lerp(c0[0], c1[0], e) + lift, lerp(c0[1], c1[1], e)];
    g.poly([[-d / 2, -v / 2], [d / 2, -v / 2], [d / 2, v / 2], [-d / 2, v / 2]].map((z) => { const w = rot(z, q); return [w[0] + c[0], w[1] + c[1]]; }), { c: C.or, fill: 0.35, w: 3 });
    g.label([u / 2, u], r`\sqrt A`, { c: C.or, dy: 20, a: 1 - e }); g.label([0, u / 2], r`\sqrt A`, { c: C.or, at: 'e', dx: -8, a: 1 - e }); g.label([v / 2, 0], r`\sqrt B`, { c: C.te, dy: -18, a: 1 - e });
    g.label([(u + v) / 2, u], k3 > 0.5 ? r`\sqrt A+\sqrt B=k` : r`\sqrt A+\sqrt B`, { c: C.pu, dy: 20, a: e }); g.label([u + v, (u + v) / 2], k3 > 0.5 ? r`\tfrac{A-B}{k}` : r`\sqrt A-\sqrt B`, { c: C.wh, at: 'w', dx: 10, a: e }); g.label([u / 2, (u + v) / 2], r`A-B`, { size: 1.2, a: e });
    // adding the two lengths leaves two copies of √A
    const y = -0.62, z = -1.12; g.seg([0, y], [u + v, y], { c: C.pu, w: 9, a: bars }); g.seg([u + v, y], [2 * u, y], { c: C.wh, w: 9, a: bars, d: bars }); g.label([(u + v) / 2, y], r`\sqrt A+\sqrt B`, { c: C.pu, dy: 17, a: bars }); g.label([u + v + d / 2, y], r`\sqrt A-\sqrt B`, { dy: 17, a: bars });
    g.seg([0, z], [u - 0.03, z], { c: C.or, w: 9, a: bars }); g.seg([u + 0.03, z], [2 * u, z], { c: C.or, w: 9, a: bars }); g.label([u / 2, z], r`\sqrt A`, { c: C.or, dy: -18, a: bars }); g.label([1.5 * u, z], r`\sqrt A`, { c: C.or, dy: -18, a: bars });
  },
  steps: [
    [r`\or{\sqrt A}\pm\te{\sqrt B}=\pu k`, r`Two square roots and a constant. If you square now, a $2\sqrt{AB}$ appears and you must square again later. In the picture, $A$ and $B$ are squares, so $\sqrt A$ and $\sqrt B$ are their sides.`],
    [r`A-B=\big(\or{\sqrt A}+\te{\sqrt B}\big)\big(\or{\sqrt A}-\te{\sqrt B}\big)`, r`A difference of squares, because $A=(\sqrt A)^2$ and $B=(\sqrt B)^2$. Cut the small square out of the big one, turn one piece, and the leftover area is a rectangle with exactly these two sides.`],
    [r`\or{\sqrt A}\mp\te{\sqrt B}=\frac{A-B}{\pu k}`, r`One of the two factors is $k$, which we know. Divide by it to get the other factor. It is called the conjugate, and it costs no squaring at all.`],
    [r`2\or{\sqrt A}=\pu k+\frac{A-B}{\pu k}`, r`Add the original equation and the conjugate equation. The $\sqrt B$ terms cancel for both choices of sign.`],
    [r`A=\frac14\left(\pu k+\frac{A-B}{\pu k}\right)^2`, r`Now one squaring removes the last root. This works best when $A-B$ is simple, so always compute $A-B$ first. Squaring can add false solutions, so check answers in the original equation.`],
    [r`\begin{aligned}\text{ellipse: }&\sqrt A+\sqrt B=2a\\\text{hyperbola: }&\sqrt A-\sqrt B=\pm2a\end{aligned}\qquad\begin{aligned}A&=(x+c)^2+y^2\\B&=(x-c)^2+y^2\end{aligned}`, r`Both conics are this template. In both, $A-B=4cx$, because everything else cancels. That one fact is the whole reason their equations come out so clean.`],
  ],
  memory: { made: true, title: 'Know the sum? Get the difference free', text: r`Two roots, one constant: do not square yet. Subtract what is under the roots, then divide by the constant. That hands you the conjugate. Then add, and square once. It is the same move as rationalizing: multiply by the conjugate and the roots pair up.` },
  checks: [() => { const A = R(0, 9), B = R(0, 9), k = sqrt(A) + sqrt(B); return [sqrt(A) - sqrt(B), (A - B) / k]; }, () => { const A = R(4, 9), B = R(0, 3), k = sqrt(A) - sqrt(B); return [((k + (A - B) / k) ** 2) / 4, A]; }],
};
