// Problem types from chapters 6 to 9. Every problem here was written for this app: never copy the textbook's.
import { r, C, f, rad, deg, polar, clamp, PI } from '../../kit.js';
import { ax, vline, hole } from './draw.js';

const third = (q) => Math.sqrt(74 - 70 * Math.cos(rad(q)));
const triangleLaw = {
  slug: 'choose-a-triangle-law', name: 'Choose a law and solve a triangle', ch: [6],
  spot: ['The triangle has no right angle, so SOH-CAH-TOA does not apply.', 'You know three measurements, at least one of them a side, and you need the others.'],
  idea: r`Look for a pair: a side and the angle across from it, both known. If you have a pair, the law of sines works, because it compares pairs. If you do not, use the law of cosines to make one.`,
  plan: [
    ['Draw and label the triangle', r`Side $a$ goes across from angle $A$, and so on.`],
    ['Look for a known pair', 'A side and its opposite angle.'],
    ['Pair: law of sines', 'If the pair comes with one more side instead of an angle, check for two triangles.'],
    ['No pair: law of cosines', 'This happens with three sides, or two sides and the angle between them.'],
    ['Then find the smaller angle first', r`The smaller of two angles is always acute, so $\sin^{-1}$ gives the right one.`],
    ['Check the order', 'The longest side must be across from the largest angle.'],
  ],
  ask: r`Two boats leave the same dock in directions $64^\circ$ apart. One travels 5 km and the other 7 km. How far apart are they? Find the other two angles of the triangle.`,
  params: { q: [64, 20, 150, 1, r`C`, 'ye'] },
  liveLabel: 'Change the angle at the dock',
  live: (p) => r`C=${f(p.q)}^\circ\qquad c=${f(third(p.q))}\text{ km}`,
  view: [-5.2, 8.2, -1.6, 6.2],
  draw(g, p) {
    const O = [0, 0], A = [7, 0], q = rad(p.q), B = polar(5, q), s = g.on(2), t = g.on(4), u = g.on(6), wa = Math.atan2(B[1], B[0] - 7);
    g.poly([O, A, B], { c: C.dk, fill: 0.35, w: 0 });
    g.angle(O, 0, q, { c: C.ye, r: 0.9, label: p.q === 64 ? r`64^\circ` : 'C', gap: 20 });
    g.angle(A, wa, PI, { c: C.bl, r: 1, label: 'A', a: t, gap: 18 }); const wb = Math.atan2(-B[1], -B[0]); let e = Math.atan2(-B[1], 7 - B[0]); g.angle(B, wb, e, { c: C.te, r: 0.7, label: 'B', a: u, gap: 18 });
    g.seg(O, A, { c: C.te, w: 5 }); g.seg(O, B, { c: C.bl, w: 5 }); g.seg(A, B, { c: C.or, w: 5, dash: s > 0.5 ? 0 : 9 });
    g.label([3.5, 0], r`b=7`, { c: C.te, dy: -20 }); g.label([B[0] / 2, B[1] / 2], r`a=5`, { c: C.bl, at: 'e', dx: -14, dy: 6 }); g.label([(A[0] + B[0]) / 2, B[1] / 2], 'c', { c: C.or, dx: 14, dy: 14 });
    g.dot(O, { r: 8 }); g.text(O, 'dock', { c: C.gy, dy: -18, dx: -12, size: 0.85 }); g.dot(A, { c: C.te, r: 8 }); g.handle(B, (x, y) => { p.q = clamp(deg(Math.atan2(Math.max(0.01, y), x)), 20, 150); }, { c: C.bl });
  },
  steps: [
    [r`a=5,\quad b=7,\quad C=64^\circ`, r`Label the triangle. Let $C$ be the angle at the dock, and let $c$ be the distance between the boats in kilometers. It is across from $C$.`],
    [r`\text{pairs: }(5,A?)\quad(7,B?)\quad(c?,64^\circ)`, r`Look for a complete pair. None has both parts, so the law of sines would leave two unknowns. We know two sides and the angle between them: use the law of cosines.`],
    [r`c^2=5^2+7^2-2(5)(7)\cos64^\circ`, r`The angle in the law of cosines is always the one across from the side on the left.`],
    [r`c=\sqrt{74-70\cos64^\circ}\approx6.581\text{ km}`, r`Type it all at once, in degree mode. Do the multiplication before the subtraction: it is not $4\cos64^\circ$.`],
    [r`\frac{\sin A}{5}=\frac{\sin64^\circ}{c}`, r`Now there is a complete pair: $c$ and $64^\circ$. Find $A$ first, because it is across from the shorter known side, so it must be acute.`],
    [r`A=\sin^{-1}\left(\frac{5\sin64^\circ}{c}\right)\approx43.066^\circ`, r`Use the stored value of $c$, not 6.581. Rounding early can change the last decimal place.`],
    [r`B=180^\circ-64^\circ-A\approx72.934^\circ`, r`The angles of a triangle add up to $180^\circ$.`],
    [r`5<6.581<7\qquad43.066^\circ<64^\circ<72.934^\circ`, r`Check the order: shortest side across from the smallest angle, longest across from the largest. It matches. The boats are about 6.581 km apart.`],
  ],
  watch: [
    { t: 'Using the law of sines without a pair', why: 'Every fraction would have an unknown in it.', bad: r`$\frac{\sin64^\circ}{5}=\frac{\sin B}{7}$`, good: r`$c^2=5^2+7^2-2(5)(7)\cos64^\circ$` },
    { t: 'Subtracting before multiplying', why: r`The 70 is attached to the cosine.`, bad: r`$74-70\cos64^\circ=4\cos64^\circ$`, good: r`$74-70\cos64^\circ\approx43.314$` },
    { t: 'Finding the largest angle with inverse sine', why: r`$\sin^{-1}$ never gives an obtuse angle, so it can be wrong for the largest one.`, bad: r`Finding the angle across from the longest side first`, good: 'Find the smaller angle first, then subtract from 180°' },
    { t: 'Leaving letters undefined', why: 'The problem never mentions A, B or c.', bad: r`$c\approx6.581$`, good: r`Let $c$ be the distance between the boats. The boats are about 6.581 km apart.` },
  ],
  formulas: [['law-of-cosines', 'Two sides and the angle between them, or three sides.'], ['law-of-sines', 'Any time you have a complete pair.'], ['ambiguous-case', 'When two sides and an angle not between them are given.'], ['triangle-area', 'If the question asks for the area.']],
  checks: [() => [third(64), 6.581], () => [deg(Math.asin((5 * Math.sin(rad(64))) / third(64))), 43.066], () => [116 - deg(Math.asin((5 * Math.sin(rad(64))) / third(64))), 72.934], () => [deg(Math.acos((25 + third(64) ** 2 - 49) / (10 * third(64)))), 72.934], () => [74 - 70 * Math.cos(rad(64)), 43.314]],
};

const Hh = 9 * Math.sin(rad(35)), Bx = 9 * Math.cos(rad(35));
const count = (a) => (a < Hh - 1e-9 ? 0 : a >= 9 ? 1 : 2);
const twoTriangles = {
  slug: 'two-triangles', name: 'Check for two possible triangles', ch: [6],
  spot: ['You know two sides and an angle that is not between them.', 'The side across from the known angle is the shorter of the two sides. This is when two triangles are possible.', 'The question may say “find all possible triangles”.'],
  idea: r`The side across from the angle hangs from a corner like a swinging door. If it is too short, it never reaches the bottom. If it is a little longer than the height, it touches the bottom in two places, and both are real triangles.`,
  plan: [
    ['Draw it with the known angle at the bottom left', 'Put the unknown side along the bottom.'],
    ['Find the height', r`$h=b\sin A$ is the shortest length that reaches the bottom.`],
    ['Compare a with h and b', r`$a<h$: none. $a=h$: one. $h<a<b$: two. $a\ge b$: one.`],
    ['Use the law of sines for the first angle', r`$\sin^{-1}$ gives the acute one.`],
    ['Subtract from 180° for the second', 'It has the same sine.'],
    ['Finish each triangle separately', 'They have different third angles and third sides.'],
  ],
  ask: r`In a triangle, angle $A=35^\circ$, side $a=6$ and side $b=9$. Find all possible measures of the other angles and of side $c$.`,
  params: { a: [6, 3, 11, 0.1, 'a', 'or'] },
  liveLabel: 'Change the length of side a',
  live: (p) => r`h\approx5.162\qquad a=${f(p.a)}\qquad\text{triangles: }${count(p.a)}`,
  view: [-1, 15.4, -1.8, 6.6],
  draw(g, p) {
    const T = [Bx, Hh], n = count(p.a), w = n ? Math.sqrt(Math.max(0, p.a * p.a - Hh * Hh)) : 0, P = [Bx + w, 0], Q = [Bx - w, 0], one = g.on(3), two = g.on(5), h = g.on(1);
    g.arrow([0, 0], [15, 0], { c: C.gy, w: 3, head: 11 }); g.seg([0, 0], T, { c: C.te, w: 5 }); g.label([Bx / 2, Hh / 2], 'b=9', { c: C.te, at: 'e', dx: -10, dy: 12 }); g.angle([0, 0], 0, rad(35), { c: C.ye, r: 1.3, label: r`35^\circ`, gap: 22 });
    g.arc(T, p.a, -PI + 0.35, -0.35, { c: C.gy, w: 2, a: 0.8 * h });
    g.seg(T, [Bx, 0], { c: C.pu, w: 3, dash: 7, a: h }); g.square([Bx, 0], [Bx - 1, 0], T, { a: h }); g.label([Bx, Hh / 2], 'h', { c: C.pu, dx: 13, a: h });
    if (!n) g.seg(T, polar(p.a, -PI / 2 + 0.5, T), { c: C.or, w: 5 });
    else { g.poly([[0, 0], P, T], { c: C.or, fill: 0.14, w: 0, a: one }); g.seg(T, P, { c: C.or, w: 5 }); g.dot(P, { c: C.or, r: 8 }); g.label([(P[0] + Bx) / 2, Hh / 2], 'a', { c: C.or, dx: 14, dy: 10 }); g.label(P, 'B_1', { c: C.or, dy: -20, a: one });
      if (n === 2) { g.poly([[0, 0], Q, T], { c: C.re, fill: 0.2, w: 0, a: two }); g.seg(T, Q, { c: C.re, w: 5, a: g.on(2) }); g.dot(Q, { c: C.re, r: 8, a: g.on(2) }); g.label(Q, 'B_2', { c: C.re, dy: -20, a: two }); } }
    g.dot(T, { r: 7 }); g.label(T, 'C', { dy: 18 }); g.label([0, 0], 'A', { dx: -14, dy: -12 });
  },
  steps: [
    [r`A=35^\circ,\quad a=6,\quad b=9`, r`Draw $A$ at the bottom left and $b$ going up from it. We do not know side $c$, so the bottom is just a long line for now.`],
    [r`\pu{h}=9\sin35^\circ\approx5.162`, r`Let $h$ be the height from corner $C$ straight down. It makes a right triangle with hypotenuse 9, so $\sin35^\circ=\frac h9$.`],
    [r`5.162<6<9`, r`Side $a$ is longer than the height, so it reaches the bottom. It is shorter than $b$, so it can also swing back to the left. That gives two triangles.`],
    [r`\frac{\sin B}{9}=\frac{\sin35^\circ}{6}\quad\text{so}\quad\sin B=\frac{9\sin35^\circ}{6}\approx0.860`, r`We have a complete pair, $a$ and $A$. The law of sines gives the sine of $B$, not $B$ itself.`],
    [r`\or{B_1\approx59.358^\circ}\qquad\re{B_2=180^\circ-B_1\approx120.642^\circ}`, r`The calculator gives $B_1$. The angle $180^\circ-B_1$ has the same sine, because it is the same height on the unit circle.`],
    [r`\or{C_1\approx85.642^\circ}\qquad\re{C_2\approx24.358^\circ}`, r`Subtract $A$ and each $B$ from $180^\circ$. Both results are positive, so both triangles are real.`],
    [r`\or{c_1=\frac{6\sin C_1}{\sin35^\circ}\approx10.430}\qquad\re{c_2=\frac{6\sin C_2}{\sin35^\circ}\approx4.314}`, r`Use the law of sines once in each triangle. Keep the full values of the angles in the calculator.`],
    [r`\text{Triangle 1 and triangle 2 are both answers}`, r`Report them separately: $B_1$, $C_1$, $c_1$ together and $B_2$, $C_2$, $c_2$ together. Mixing them would describe a triangle that does not exist.`],
  ],
  watch: [
    { t: 'Trusting the calculator for the only answer', why: r`$\sin^{-1}$ never gives an obtuse angle.`, bad: r`$B\approx59.358^\circ$`, good: r`$B\approx59.358^\circ$ or $B\approx120.642^\circ$` },
    { t: 'Always writing two triangles', why: r`If $a\ge b$, the second triangle does not fit: the angles would add up to $180^\circ$ or more.`, bad: 'Two triangles every time', good: r`Check that $A+B_2<180^\circ$` },
    { t: 'Going on when no triangle exists', why: r`If $a<h$, then $\sin B$ comes out bigger than 1, and the calculator gives an error.`, bad: r`$\sin B\approx1.200$, so $B\approx1.200^\circ$`, good: r`$\sin B>1$ is impossible, so there is no triangle` },
  ],
  formulas: [['ambiguous-case', 'The full reason behind the four cases.'], ['law-of-sines', 'Finds the angle and then the last side.'], ['unit-circle', r`Why $\sin B=\sin(180^\circ-B)$.`]],
  checks: [() => [Hh, 5.162], () => [Hh / 6, 0.860], () => [deg(Math.asin(Hh / 6)), 59.358], () => { const c = 145 - deg(Math.asin(Hh / 6)); return [c, 85.642]; }, () => { const c = 145 - deg(Math.asin(Hh / 6)); return [(6 * Math.sin(rad(c))) / Math.sin(rad(35)), 10.430]; }, () => { const c = deg(Math.asin(Hh / 6)) - 35; return [(6 * Math.sin(rad(c))) / Math.sin(rad(35)), 4.314]; }, () => { const c = Bx + Math.sqrt(36 - Hh * Hh); return [c, 10.430]; }],
};

const S75 = Math.sqrt(75);
const vectorWord = {
  slug: 'combine-vectors', name: 'Combine two vectors in a word problem', ch: [6],
  spot: ['Two pushes, speeds or trips act together: wind and a plane, a current and a boat, two ropes.', 'Each one has a size and a direction.', 'The question asks for the actual speed and direction, or the total force.'],
  idea: r`You cannot add the sizes, because the directions are different. But every vector splits into a right part and an up part, and those add like ordinary numbers. Add the parts, then turn the result back into a size and a direction.`,
  plan: [
    ['Draw the vectors tip to tail', 'The result goes from the first tail to the last tip.'],
    ['Split each vector into parts', r`A vector of length $r$ at angle $\theta$ is $\langle r\cos\theta,r\sin\theta\rangle$.`],
    ['Add the matching parts', 'Left and down are negative.'],
    ['Find the length', 'Use the Pythagorean theorem.'],
    ['Find the direction', r`Use $\tan^{-1}$, then check the quadrant in your drawing.`],
  ],
  ask: r`A drone aims $30^\circ$ north of east and flies at 10 meters per second in still air. A wind blows toward the south at 4 meters per second. What are the drone’s actual speed and direction?`,
  params: { w: [4, 0, 8, 0.1, r`\text{wind}`, 're'] },
  liveLabel: 'Change the wind',
  live: (p) => r`\text{speed }${f(Math.hypot(S75, 5 - p.w))}\text{ m/s}\qquad\text{angle }${f(deg(Math.atan2(5 - p.w, S75)))}^\circ`,
  view: [-1.6, 10.8, -3.6, 6.4],
  draw(g, p) {
    const D = [S75, 5], E = [S75, 5 - p.w], c = g.on(1), wd = g.on(2), s = g.on(3), q = g.on(5), an = Math.atan2(5 - p.w, S75);
    ax(g, { x: r`\text{east}`, y: r`\text{north}` });
    g.seg([0, 0], [S75, 0], { c: C.bl, w: 3, dash: 8, a: c * (1 - s) }); g.seg([S75, 0], D, { c: C.bl, w: 3, dash: 8, a: c * (1 - wd) });
    g.label([S75 / 2, 0], r`10\cos30^\circ`, { c: C.bl, dy: -28, a: c * (1 - s) }); g.label([S75, 3.3], r`10\sin30^\circ`, { c: C.bl, at: 'e', dx: -8, dy: -14, a: c * (1 - wd) });
    g.arrow([0, 0], D, { c: C.bl, w: 5 }); g.label([S75 * 0.55, 5 * 0.55], '10', { c: C.bl, dx: -12, dy: 14 }); g.angle([0, 0], 0, PI / 6, { c: C.bl, r: 1.5, label: r`30^\circ`, gap: 22, a: 1 - s });
    g.arrow(D, E, { c: C.re, w: 5, d: wd, a: wd }); g.label([S75, 5 - p.w / 2], r`\text{wind}`, { c: C.re, at: 'w', dx: 10, a: wd });
    g.arrow([0, 0], E, { c: C.ye, w: 6, a: s, d: s }); g.label([S75 * 0.75, (5 - p.w) * 0.75], r`\text{actual}`, { c: C.ye, dy: 17, a: s });
    if (Math.abs(an) > 0.02) g.angle([0, 0], 0, an, { c: C.ye, r: 3.2, a: q }); g.label(polar(3.2, an / 2), r`\theta`, { c: C.ye, dx: 14, a: q * (Math.abs(an) > 0.09 ? 1 : 0) });
    g.handle(E, (x, y) => { p.w = clamp(5 - y, 0, 8); }, { c: C.re, a: wd });
  },
  steps: [
    [r`\bl{\vec d}:\ 10\text{ at }30^\circ\qquad\re{\vec w}:\ 4\text{ toward the south}`, r`Let $\vec d$ be the drone’s velocity in still air and $\vec w$ the wind, both in meters per second. Put east along the positive $x$-axis and north along the positive $y$-axis.`],
    [r`\bl{\vec d}=\langle10\cos30^\circ,\ 10\sin30^\circ\rangle=\langle5\sqrt3,\ 5\rangle`, r`Split the drone’s velocity. The east part is next to the angle, so it uses cosine. The north part uses sine.`],
    [r`\re{\vec w}=\langle0,\ -4\rangle`, r`The wind has no east part. It points south, so its north part is negative.`],
    [r`\ye{\vec v}=\langle5\sqrt3+0,\ 5-4\rangle=\langle5\sqrt3,\ 1\rangle`, r`Let $\vec v$ be the actual velocity. Add the matching parts. In the picture, this is the arrow from the start of $\vec d$ to the end of $\vec w$.`],
    [r`|\ye{\vec v}|=\sqrt{(5\sqrt3)^2+1^2}=\sqrt{76}\approx8.718`, r`The speed is the length of the arrow. It is not $10-4=6$, because the wind is not straight against the drone.`],
    [r`\theta=\tan^{-1}\left(\frac{1}{5\sqrt3}\right)\approx6.587^\circ`, r`Let $\theta$ be the angle above east. Both parts are positive, so the arrow is in the first quadrant and the calculator’s angle is the right one.`],
    [r`8.718\text{ m/s at }6.587^\circ\text{ north of east}`, r`Give both the speed and the direction, and say where the angle is measured from. It makes sense: the wind pushes the drone down toward east.`],
  ],
  watch: [
    { t: 'Adding the lengths', why: 'Lengths add only when the arrows point the same way.', bad: r`$10-4=6$ m/s`, good: r`$\sqrt{(5\sqrt3)^2+1^2}\approx8.718$ m/s` },
    { t: 'Losing the negative sign', why: 'South and west are negative.', bad: r`$\vec w=\langle0,4\rangle$`, good: r`$\vec w=\langle0,-4\rangle$` },
    { t: 'Trusting inverse tangent in every quadrant', why: r`$\tan^{-1}$ only gives angles from $-90^\circ$ to $90^\circ$. If the $x$ part is negative, add $180^\circ$.`, bad: r`$\langle-1,1\rangle$ points at $-45^\circ$`, good: r`$\langle-1,1\rangle$ points at $135^\circ$` },
  ],
  formulas: [['vector-magnitude', 'The length of the result.'], ['polar-conversion', 'The same change between length and angle, and right and up.'], ['law-of-cosines', 'Another way to find the length, from the triangle.'], ['dot-product', 'If the question asks for the angle between two vectors.']],
  checks: [() => [Math.hypot(S75, 1), 8.718], () => [deg(Math.atan(1 / S75)), 6.587], () => [10 * Math.cos(rad(30)), 5 * Math.sqrt(3)], () => [Math.sqrt(100 + 16 - 80 * Math.cos(rad(60))), 8.718]],
};

const Lm = (x) => (Math.sqrt(x + 1) - 2) / (x - 3);
const limit = {
  slug: 'evaluate-a-limit', name: 'Find a limit when plugging in fails', ch: [7],
  spot: [r`The question has $\lim$ in it.`, r`Plugging in the number gives $\frac00$.`],
  idea: r`$\frac00$ is not an answer. It means that the top and bottom share something that goes to 0. A limit does not care about the point itself, only about what happens nearby. So you may cancel the shared factor and then plug in.`,
  plan: [
    ['Plug in first', 'If you get a number, you are done.'],
    [r`$\frac00$: rewrite it`, 'Factor a polynomial. Multiply by the conjugate if there is a square root. Combine small fractions.'],
    ['Cancel the shared factor', r`This is allowed because $x$ is near the number but never equal to it.`],
    ['Plug in again', 'Keep writing the limit until this step.'],
    ['A nonzero number over 0', r`This is a vertical asymptote. Check each side.`],
  ],
  ask: r`Find $\lim_{x\to3}\frac{\sqrt{x+1}-2}{x-3}$.`,
  params: { x: [5, -1, 7, 0.01, 'x', 'or'] },
  liveLabel: 'Move x toward 3 from either side',
  live: (p) => (Math.abs(p.x - 3) < 1e-6 ? r`x=3\text{ gives }\tfrac00` : r`x=${f(p.x)}\qquad y=${f(Lm(p.x))}`),
  stretch: true, view: [-1.6, 7.6, -0.04, 0.6],
  draw(g, p) {
    ax(g, { step: 1, stepY: 0.1 }); const e = g.on(4), F = (x) => (Math.abs(x - 3) < 1e-5 ? 0.25 : Lm(x));
    g.plot(F, -1, 7.6, { c: C.wh, w: 5 }); g.dot([-1, 0.5], { c: C.wh, r: 6 });
    g.seg([3, 0], [3, 0.25], { c: C.ye, w: 3, dash: 7, a: e }); g.seg([0, 0.25], [3, 0.25], { c: C.ye, w: 3, dash: 7, a: e }); g.label([0, 0.25], r`\tfrac14`, { c: C.ye, at: 'w', dx: 9, dy: 17, a: e });
    if (Math.abs(p.x - 3) > 0.02) g.handle([p.x, F(p.x)], (x) => { p.x = clamp(x, -1, 7); }, { c: C.or }); else g.handle([p.x, 0], (x) => { p.x = clamp(x, -1, 7); }, { c: C.or });
    hole(g, [3, 0.25], { c: C.ye }); g.label([4.6, Lm(4.6)], r`y=\frac{\sqrt{x+1}-2}{x-3}`, { c: C.wh, dy: 34 });
  },
  steps: [
    [r`\frac{\sqrt{3+1}-2}{3-3}=\frac00`, r`Try plugging in first. We get $\frac00$, so there is a hole in the graph at $x=3$. The question is how high the hole is.`],
    [r`\lim_{x\to3}\frac{\sqrt{x+1}-2}{x-3}\cdot\frac{\sqrt{x+1}+2}{\sqrt{x+1}+2}`, r`There is a square root, so multiply the top and bottom by the conjugate. This is the same as multiplying by 1.`],
    [r`\lim_{x\to3}\frac{(x+1)-4}{(x-3)(\sqrt{x+1}+2)}`, r`The top is the difference of squares template: $(A-B)(A+B)=A^2-B^2$ with $A=\sqrt{x+1}$ and $B=2$. Leave the bottom factored.`],
    [r`\lim_{x\to3}\frac{x-3}{(x-3)(\sqrt{x+1}+2)}=\lim_{x\to3}\frac{1}{\sqrt{x+1}+2}`, r`The top simplifies to $x-3$. That is the shared factor. It cancels because $x$ gets close to 3 but is never equal to 3.`],
    [r`\frac{1}{\sqrt{3+1}+2}=\frac14`, r`Now plugging in works. The limit sign goes away at the moment you substitute.`],
    [r`x=2.9:\ y\approx0.252\qquad x=3.1:\ y\approx0.248`, r`Check with numbers close to 3 on both sides. One is a little above 0.25 and the other a little below. Closer numbers give values even closer to 0.25.`],
  ],
  watch: [
    { t: 'Answering 0 or “undefined”', why: r`$\frac00$ only says that you are not finished.`, bad: r`$\frac00=0$`, good: r`$\frac00$, so rewrite the fraction` },
    { t: 'Dropping the limit sign too early', why: r`Until you substitute, the expression still depends on $x$, so it is not equal to a number.`, bad: r`$\frac{1}{\sqrt{x+1}+2}=\frac14$`, good: r`$\lim_{x\to3}\frac{1}{\sqrt{x+1}+2}=\frac14$` },
    { t: 'Multiplying out the bottom', why: 'You need that factor so you can cancel it.', bad: r`$(x-3)(\sqrt{x+1}+2)=x\sqrt{x+1}+2x-3\sqrt{x+1}-6$`, good: r`Leave it as $(x-3)(\sqrt{x+1}+2)$` },
  ],
  formulas: [['limits-at-infinity', r`When $x$ grows without end instead.`], ['sin-x-over-x', r`A famous $\frac00$ that needs a picture.`], ['difference-quotient', r`Every slope at a point is a $\frac00$ limit.`]],
  checks: [() => { const x = Math.random() * 3 + 3.5; return [Lm(x), 1 / (Math.sqrt(x + 1) + 2)]; }, () => [Lm(3.00001), 0.25], () => [Lm(2.9), 0.252], () => [Lm(3.1), 0.248]],
};

const Dd = (t) => 1.5 * t * t + t;
const rates = {
  slug: 'average-and-instant-rate', name: 'Find an average and an instantaneous rate', ch: [7, 13],
  spot: ['“Average velocity” or “average rate of change” comes with two times.', '“At the moment when” or “at exactly” comes with one time. That is an instantaneous rate.'],
  idea: r`An average rate is the slope between two points. An instantaneous rate has only one point, and one point has no slope. So take a second point very close by, find the slope, and see what it approaches as the gap closes.`,
  plan: [
    ['Average: use both endpoints', 'Change in output divided by change in input.'],
    ['Instant: name a small gap h', r`The two times are $t$ and $t+h$.`],
    ['Write the slope with h in it', 'This is the difference quotient.'],
    ['Simplify until h cancels', r`At first it is $\frac00$ when $h=0$.`],
    [r`Let $h$ go to 0`, 'What is left is the rate at that moment. Add units.'],
  ],
  ask: r`A sled has moved $d(t)=1.5t^2+t$ meters after $t$ seconds. Find its average velocity from $t=2$ to $t=4$, and its velocity at exactly $t=2$.`,
  params: { h: [2, 0.01, 2.5, 0.01, 'h', 'ye'] },
  liveLabel: 'Shrink the gap h',
  live: (p) => r`\text{slope from }2\text{ to }${f(2 + p.h)}:\quad${f((Dd(2 + p.h) - 8) / p.h)}\text{ m/s}`,
  stretch: true, view: [-0.4, 5.1, -4, 38],
  draw(g, p) {
    ax(g, { step: 1, stepY: 5, x: r`t\text{ (s)}`, y: r`d\text{ (m)}` }); const B = g.bounds, tan = g.on(6), h = p.h, q = [2 + h, Dd(2 + h)], m = (q[1] - 8) / h, s = g.on(1);
    g.plot(Dd, 0, 5.4, { c: C.bl, w: 5 }); const line = (k, o) => g.plot((x) => 8 + k * (x - 2), B[0], B[1], o);
    line(7, { c: C.te, w: 4, a: tan }); g.label([4.2, 8 + 7 * 2.2], r`\text{slope }7`, { c: C.te, at: 'w', dx: 2, dy: -20, a: tan });
    line(m, { c: C.ye, w: 4, a: s });
    g.seg([2, 8], [2 + h, 8], { c: C.gy, w: 3, dash: 7, a: s }); g.seg([2 + h, 8], q, { c: C.gy, w: 3, dash: 7, a: s }); g.label([2 + h / 2, 8], g.on(2) > 0.5 ? 'h' : '2', { c: C.ye, dy: -15, a: s * (h > 0.35 ? 1 : 0) });
    g.dot([2, 8], { c: C.wh, r: 8 }); g.label([2, 8], '(2,8)', { at: 'e', dx: -10, dy: 12 }); g.handle(q, (x) => { p.h = clamp(x - 2, 0.01, 2.5); }, { c: C.ye, a: Math.max(s, 0.6) });
  },
  steps: [
    [r`d(2)=8\text{ m}\qquad d(4)=28\text{ m}`, r`Find the positions at both times. The points $(2,8)$ and $(4,28)$ are on the graph.`],
    [r`\frac{d(4)-d(2)}{4-2}=\frac{28-8}{2}=10\text{ m/s}`, r`Average velocity is the change in distance divided by the change in time. On the graph, it is the slope of the line through the two points.`],
    [r`\frac{d(2+h)-d(2)}{h}`, r`Now for exactly $t=2$. Let $h$ be the time in seconds after $t=2$. This is the average velocity over that short gap.`],
    [r`\frac{1.5(2+h)^2+(2+h)-8}{h}`, r`Put $2+h$ in for every $t$, and use $d(2)=8$. Square it carefully: $(2+h)^2=4+4h+h^2$, so the first part is $6+6h+1.5h^2$.`],
    [r`\frac{7h+1.5h^2}{h}=7+1.5h`, r`The numbers without $h$ add to 0. This always happens when the algebra is right. Then $h$ cancels.`],
    [r`\lim_{h\to0}(7+1.5h)=7`, r`As the gap closes, the slope gets closer and closer to 7.`],
    [r`\text{velocity at }t=2\text{ is }7\text{ m/s}`, r`The line through the two points has turned into the line that just touches the curve. It makes sense that 7 is less than the average of 10, because the sled keeps speeding up after $t=2$.`],
  ],
  watch: [
    { t: 'Averaging the two outputs', why: 'An average rate is a slope, not the middle of two positions.', bad: r`$\frac{8+28}{2}=18$`, good: r`$\frac{28-8}{4-2}=10$ m/s` },
    { t: 'Adding h after the function', why: r`$h$ goes inside, wherever $t$ was.`, bad: r`$d(2+h)=d(2)+h$`, good: r`$d(2+h)=1.5(2+h)^2+(2+h)$` },
    { t: 'Plugging in h = 0 too soon', why: r`That gives $\frac00$. Cancel first.`, bad: r`$\frac{d(2+0)-d(2)}{0}$`, good: r`$\lim_{h\to0}(7+1.5h)=7$` },
  ],
  formulas: [['average-rate-of-change', 'The slope between two points.'], ['difference-quotient', 'The same slope with a gap that shrinks.'], ['power-rule', 'A shortcut you can check your answer with.']],
  checks: [() => [Dd(2), 8], () => [Dd(4), 28], () => { const h = Math.random() + 0.1; return [(Dd(2 + h) - Dd(2)) / h, 7 + 1.5 * h]; }],
};

const Lh = (x) => Math.cos(x) / (1 - Math.sin(x)) - Math.tan(x), Sc = (x) => 1 / Math.cos(x);
const identity = {
  slug: 'prove-an-identity', name: 'Prove a trig identity', ch: [8],
  spot: ['The question says “prove”, “verify” or “show that”.', 'There is an equals sign, but nothing to solve for. The two sides are supposed to match for every angle where both are defined.'],
  idea: r`Pick the messier side and rewrite it, one step at a time, until it looks like the other side. You are not allowed to treat the two sides as already equal, because that is exactly what you are trying to show.`,
  plan: [
    ['Choose the more complicated side', 'There is more you can do with it.'],
    ['Look for a template', r`$1-\sin x$ on the bottom calls for its conjugate, $1+\sin x$. Two fractions call for a common denominator.`],
    ['Use a Pythagorean identity', r`Watch for $1-\sin^2x$, $1-\cos^2x$ and $\sec^2x-1$.`],
    ['Stuck? Change everything to sine and cosine', 'It is longer, but it usually works.'],
    ['Stop when it matches', 'Write the other side last, as your conclusion.'],
  ],
  ask: r`Prove that $\frac{\cos x}{1-\sin x}-\tan x=\sec x$ wherever both sides are defined.`,
  params: { x: [0.8, 0, 6.28, 0.01, 'x', 'or'] },
  liveLabel: 'Both sides at the same x',
  live: (p) => r`\bl{\text{left}}=${f(Lh(p.x))}\qquad\te{\text{right}}=${f(Sc(p.x))}`,
  view: [-0.6, 7, -4, 4],
  draw(g, p) {
    const B = g.bounds, e = 0.004, end = g.on(5);
    g.arrow([B[0], 0], [B[1] - 0.05, 0], { c: C.gy, w: 2, head: 11 }); g.label([B[1], 0], 'x', { c: C.gy, at: 'e', dx: -6, dy: 17 }); g.arrow([0, B[2]], [0, B[3] - 0.05], { c: C.gy, w: 2, head: 11 }); g.label([0, B[3]], 'y', { c: C.gy, at: 'w', dx: 11, dy: -13 });
    for (const y of [-3, -2, -1, 1, 2, 3]) { g.seg([0, y], [2 * PI, y], { c: C.dk, w: 1, a: 0.5 }); g.label([0, y], `${y}`, { c: C.gy, at: 'e', dx: -8, size: 0.72, tick: true }); }
    [[PI, r`\pi`], [2 * PI, r`2\pi`]].forEach(([x, s]) => { g.seg([x, -0.08], [x, 0.08], { c: C.gy, w: 2 }); g.label([x, 0], s, { c: C.gy, dy: -16, size: 0.8, tick: true }); });
    vline(g, PI / 2, r`x=\tfrac{\pi}{2}`, { w: 2, at: B[3], dy: -20 }); vline(g, (3 * PI) / 2, r`x=\tfrac{3\pi}{2}`, { w: 2 });
    for (const [a, b] of [[0, PI / 2 - e], [PI / 2 + e, (3 * PI) / 2 - e], [(3 * PI) / 2 + e, 2 * PI]]) { g.plot(Lh, a, b, { c: C.bl, w: 9, a: 0.75 }); g.plot(Sc, a, b, { c: C.te, w: 3, a: Math.max(0.001, end) }); }
    if (Math.abs(Lh(p.x)) < 5) g.dot([p.x, Lh(p.x)], { c: C.or, r: 8 }); g.handle([p.x, 0], (x) => { p.x = clamp(x, 0, 6.28); }, { c: C.or });
  },
  steps: [
    [r`\text{Left side}=\frac{\cos x}{1-\sin x}-\tan x`, r`The left side is messier, so start there. The goal is $\sec x$. We work down one side only, and do not touch the other.`],
    [r`=\frac{\cos x}{1-\sin x}\cdot\frac{1+\sin x}{1+\sin x}-\tan x`, r`The bottom is $1-\sin x$. Multiply by its conjugate over itself, which is multiplying by 1.`],
    [r`=\frac{\cos x(1+\sin x)}{1-\sin^2x}-\tan x`, r`This is the difference of squares template again: $(1-\sin x)(1+\sin x)=1-\sin^2x$.`],
    [r`=\frac{\cos x(1+\sin x)}{\cos^2x}-\tan x=\frac{1+\sin x}{\cos x}-\tan x`, r`The Pythagorean identity gives $1-\sin^2x=\cos^2x$. Then one $\cos x$ cancels.`],
    [r`=\frac{1}{\cos x}+\frac{\sin x}{\cos x}-\tan x`, r`Split the fraction. Both parts have the same bottom.`],
    [r`=\sec x+\tan x-\tan x=\sec x`, r`Rename each piece by its definition. The tangents cancel and we have reached the right side, so the identity is proved.`],
  ],
  watch: [
    { t: 'Working on both sides at once', why: 'If you add, multiply or square across the equals sign, you are using the thing you are trying to prove.', bad: r`Adding $\tan x$ to both sides`, good: 'Change only the left side until it becomes the right side' },
    { t: 'Checking one angle and calling it a proof', why: 'Numbers can show that an identity is false. They cannot show it is always true.', bad: r`It works for $x=0$, so it is true`, good: 'A chain of steps, each with a reason' },
    { t: 'Canceling parts of a sum', why: 'Only factors cancel.', bad: r`$\frac{1+\sin x}{\cos x}=\frac{1+\tan x}{1}$`, good: r`$\frac{1+\sin x}{\cos x}=\frac{1}{\cos x}+\frac{\sin x}{\cos x}$` },
    { t: 'Dropping the angle', why: 'Sine alone means nothing.', bad: r`$1-\sin^2=\cos^2$`, good: r`$1-\sin^2x=\cos^2x$` },
  ],
  formulas: [['pythagorean-identities', r`Changes $1-\sin^2x$ into $\cos^2x$.`], ['quotient-reciprocal', 'The names for tangent and secant.'], ['sum-difference', r`Use it when there is $\sin(u+v)$.`], ['double-angle', r`Use it when there is $2x$.`]],
  checks: [() => { const x = Math.random() * 1.2; return [Lh(x), Sc(x)]; }, () => { const x = 2 + Math.random() * 2; return [Lh(x), Sc(x)]; }],
};

const matrixSystem = {
  slug: 'solve-with-matrices', name: 'Solve a system with an inverse matrix', ch: [9],
  spot: ['There are two equations with the same two unknowns.', 'The question asks you to use a matrix or an inverse.', 'In a word problem, you have two totals made of the same two things.'],
  idea: r`To solve $5x=30$ you multiply by $\frac15$, which undoes the 5. A system can be written as one matrix equation, $AX=B$. The inverse matrix $A^{-1}$ undoes $A$ in the same way.`,
  plan: [
    ['Define the unknowns and write both equations', 'Line up the unknowns in the same order.'],
    [r`Write it as $AX=B$`, r`$A$ holds the coefficients, one row for each equation.`],
    ['Find the determinant', 'If it is 0, there is no inverse and no single answer.'],
    ['Write the inverse', 'Swap the main diagonal, change the signs of the other two, and divide by the determinant.'],
    ['Multiply on the left', r`$X=A^{-1}B$. The order matters.`],
    ['Check in both original equations', 'Not only the first.'],
  ],
  ask: '3 pens and 2 notebooks cost 16 dollars. 5 pens and 4 notebooks cost 30 dollars. Use an inverse matrix to find the price of each.',
  params: { x: [3.5, 0, 5.3, 0.1, 'x', 'or'] },
  liveLabel: 'If a pen costs x, what must a notebook cost?',
  live: (p) => r`\bl{\text{1st: }y=${f((16 - 3 * p.x) / 2)}}\qquad\te{\text{2nd: }y=${f((30 - 5 * p.x) / 4)}}`,
  view: [-0.9, 8.2, -0.9, 8.6],
  draw(g, p) {
    ax(g, { x: r`x\text{: pen}`, y: r`y\text{: notebook}` }); const s = g.on(5), a = (x) => (16 - 3 * x) / 2, b = (x) => (30 - 5 * x) / 4;
    g.plot(a, 0, 16 / 3, { c: C.bl, w: 5 }); g.plot(b, 0, 6, { c: C.te, w: 5 });
    g.label([0.45, a(0.45)], '3x+2y=16', { c: C.bl, at: 'w', dx: 14, dy: 8 }); g.label([4.4, b(4.4)], '5x+4y=30', { c: C.te, at: 'w', dx: 14, dy: 10 });
    g.seg([p.x, 0], [p.x, Math.max(a(p.x), b(p.x))], { c: C.or, w: 2, dash: 6, a: 1 - s }); g.dot([p.x, a(p.x)], { c: C.bl, r: 7, a: 1 - s }); g.dot([p.x, b(p.x)], { c: C.te, r: 7, a: 1 - s }); g.handle([p.x, 0], (x) => { p.x = clamp(x, 0, 5.3); }, { c: C.or, a: 1 - s });
    g.dot([2, 5], { c: C.ye, r: 10, a: s }); g.label([2, 5], '(2,5)', { c: C.ye, at: 'w', dx: 14, dy: 12, a: s });
  },
  steps: [
    [r`3x+2y=16\qquad5x+4y=30`, r`Let $x$ be the price of a pen and $y$ the price of a notebook, in dollars. Each sentence is one equation. Each equation is a line, and we want the point on both.`],
    [r`\begin{bmatrix}3&2\\5&4\end{bmatrix}\begin{bmatrix}x\\y\end{bmatrix}=\begin{bmatrix}16\\30\end{bmatrix}`, r`Write the system as $AX=B$. Multiply the rows by the column to see that it gives back the two equations.`],
    [r`\det A=3\cdot4-2\cdot5=2`, r`The determinant is not 0, so $A$ has an inverse and the lines cross exactly once.`],
    [r`A^{-1}=\frac12\begin{bmatrix}4&-2\\-5&3\end{bmatrix}`, r`Swap the 3 and the 4. Change the signs of the 2 and the 5. Divide by the determinant.`],
    [r`\begin{bmatrix}x\\y\end{bmatrix}=\frac12\begin{bmatrix}4&-2\\-5&3\end{bmatrix}\begin{bmatrix}16\\30\end{bmatrix}`, r`Multiply both sides by $A^{-1}$ on the left. On the left side, $A^{-1}A$ is the identity matrix, so only the unknowns remain.`],
    [r`=\frac12\begin{bmatrix}64-60\\-80+90\end{bmatrix}=\begin{bmatrix}2\\5\end{bmatrix}`, r`Row times column: $4\cdot16-2\cdot30=4$, and $-5\cdot16+3\cdot30=10$. Then take half of each.`],
    [r`3(2)+2(5)=16\qquad5(2)+4(5)=30`, r`Both equations check. A pen costs 2 dollars and a notebook costs 5 dollars.`],
  ],
  watch: [
    { t: 'Multiplying on the wrong side', why: 'With matrices, order matters. Here the other order cannot even be multiplied.', bad: r`$X=BA^{-1}$`, good: r`$X=A^{-1}B$` },
    { t: 'Forgetting to divide by the determinant', why: 'Swapping and changing signs is only part of the inverse.', bad: r`$x=4,\ y=10$`, good: r`$x=2,\ y=5$` },
    { t: 'Writing division by a matrix', why: 'There is no such operation. Multiply by the inverse instead.', bad: r`$X=\frac BA$`, good: r`$X=A^{-1}B$` },
  ],
  formulas: [['inverse-matrix', 'Why the swap and sign change work.'], ['determinant', 'Why a determinant of 0 means no inverse.']],
  checks: [() => [(4 * 16 - 2 * 30) / 2, 2], () => [(-5 * 16 + 3 * 30) / 2, 5], () => [3 * 2 + 2 * 5, 16], () => [5 * 2 + 4 * 5, 30]],
};

export default [triangleLaw, twoTriangles, vectorWord, limit, rates, identity, matrixSystem];
