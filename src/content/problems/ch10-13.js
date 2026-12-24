// Problem types from chapters 10 to 13. Every problem here was written for this app: never copy the textbook's.
import { r, C, f, lerp, range, rad, deg, polar, clamp, PI, TAU } from '../../kit.js';
import { ax, hline } from './draw.js';

const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const El = (s) => [-1 + 4 * Math.cos(s), 2 + 5 * Math.sin(s)];
const conicForm = {
  slug: 'conic-standard-form', name: 'Identify a conic and put it in standard form', ch: [10],
  spot: [r`The equation has $x^2$, $y^2$ or both, all multiplied out and set equal to 0.`, 'You are asked for the center, vertices, foci or a graph.'],
  idea: r`The multiplied-out form hides everything. Standard form shows the center and the sizes at a glance. Completing the square gets you there. It is the same move you use on a parabola, done once for $x$ and once for $y$.`,
  plan: [
    ['Name the conic from the squared terms', r`One square: parabola. Same sign, same number: circle. Same sign, different numbers: ellipse. Opposite signs: hyperbola.`],
    ['Group and factor', r`Put the $x$ terms together and the $y$ terms together. Factor out the numbers on $x^2$ and $y^2$.`],
    ['Complete each square', 'Add the same amount to the other side, including the number you factored out.'],
    ['Divide to get 1 on the right', 'Now read off the center and the two sizes.'],
    ['Find c', r`Ellipse: $c^2=a^2-b^2$. Hyperbola: $c^2=a^2+b^2$.`],
    ['Decide the direction', r`Ellipse: the larger number shows the long way. Hyperbola: the positive term shows the way it opens.`],
  ],
  ask: r`Identify the conic $25x^2+16y^2+50x-64y-311=0$. Find its center, vertices and foci, and graph it.`,
  params: { s: [0.6, 0, 6.28, 0.01, r`\text{point}`, 'or'] },
  liveLabel: 'Move a point around the curve. Add its distances to the two foci.',
  live: (p) => { const P = El(p.s); return r`${f(dist(P, [-1, 5]))}+${f(dist(P, [-1, -1]))}=${f(10)}`; },
  view: [-8.4, 7, -4.6, 8.4],
  draw(g, p) {
    const c = g.on(3), v = g.on(4), k = g.on(5), P = El(p.s); ax(g, {});
    g.path(range(121, (i) => El((TAU * i) / 120)), { c: C.bl, w: 5 });
    g.dot([-1, 2], { c: C.wh, r: 7, a: c }); g.label([-1, 2], '(-1,2)', { at: 'e', dx: -10, dy: 12, a: c });
    g.seg([-1, 2], [-1, 7], { c: C.pu, w: 4, a: v }); g.label([-1, 3.7], 'a=5', { c: C.pu, at: 'e', dx: -10, a: v }); g.seg([-1, 2], [3, 2], { c: C.te, w: 4, a: v }); g.label([1.6, 2], 'b=4', { c: C.te, dy: -17, a: v });
    for (const [y, s, dy] of [[7, '(-1,7)', 18], [-3, '(-1,-3)', -18]]) { g.dot([-1, y], { c: C.pu, r: 8, a: v }); g.label([-1, y], s, { c: C.pu, dy, a: v }); }
    for (const y of [5, -1]) { g.dot([-1, y], { c: C.ye, r: 8, a: k }); g.seg([-1, y], P, { c: C.or, w: 2.5, a: k }); g.label([-1, y], `(-1,${y})`, { c: C.ye, at: 'e', dx: -9, size: 0.85, a: k }); }
    g.handle(P, (x, y) => { p.s = (Math.atan2((y - 2) / 5, (x + 1) / 4) + TAU) % TAU; }, { c: C.or });
  },
  steps: [
    [r`25x^2+16y^2+50x-64y-311=0`, r`Both squared terms are positive, with different numbers: 25 and 16. So this is an ellipse.`],
    [r`25(x^2+2x)+16(y^2-4y)=311`, r`Group the $x$ terms and the $y$ terms, and move the number across. Factor 25 and 16 out, so that each square starts with a plain $x^2$ or $y^2$.`],
    [r`25(x^2+2x\ye{+1})+16(y^2-4y\ye{+4})=311\ye{+25+64}`, r`Take half of the middle number and square it: 1 and 4. Inside the parentheses we added 1 and 4, but each is multiplied by the number in front. So the left side really grew by $25\cdot1$ and $16\cdot4$.`],
    [r`25(x+1)^2+16(y-2)^2=400`, r`Each group is now a perfect square. The center is where both squares are 0: $(-1,2)$.`],
    [r`\frac{(x+1)^2}{16}+\frac{(y-2)^2}{25}=1`, r`Divide everything by 400. The larger number, 25, is under $y$, so the ellipse is taller than it is wide. $a=5$ goes up and down and $b=4$ goes left and right. The vertices are $(-1,7)$ and $(-1,-3)$.`],
    [r`c^2=a^2-b^2=25-16=9\quad\text{so}\quad c=3`, r`Let $c$ be the distance from the center to each focus. The foci are on the long axis: $(-1,5)$ and $(-1,-1)$.`],
    [r`x=-1:\ \frac{(y-2)^2}{25}=1\quad\text{so}\quad y=7\text{ or }y=-3`, r`Check a vertex in the equation. You can also move the point: its distances to the foci always add to $2a=10$.`],
  ],
  watch: [
    { t: 'Adding too little to the right side', why: 'What you add in the parentheses is multiplied by the number in front.', bad: r`$311+1+4$`, good: r`$311+25(1)+16(4)$` },
    { t: 'Reading the center with the wrong signs', why: r`The center makes each square 0.`, bad: r`$(x+1)^2$ and $(y-2)^2$: center $(1,-2)$`, good: r`Center $(-1,2)$` },
    { t: 'Using the wrong rule for c', why: r`In an ellipse the foci are inside, so $c$ is less than $a$. In a hyperbola they are outside, so $c$ is more than $a$.`, bad: r`Ellipse: $c^2=25+16$`, good: r`Ellipse: $c^2=25-16$` },
    { t: 'Putting the vertices the wrong way', why: 'Look at which variable is over the larger number.', bad: r`Vertices $(4,2)$ and $(-6,2)$`, good: r`Vertices $(-1,7)$ and $(-1,-3)$` },
  ],
  formulas: [['ellipse', 'Where the standard form comes from.'], ['hyperbola', 'The same, with a minus sign.'], ['parabola', 'When only one variable is squared.'], ['vertex-form', 'Completing the square, done once.'], ['transformations', r`Why $x+1$ moves the center to $-1$.`]],
  checks: [() => { const [x, y] = El(Math.random() * 6); return [25 * x * x + 16 * y * y + 50 * x - 64 * y - 311, 0]; }, () => { const P = El(Math.random() * 6); return [dist(P, [-1, 5]) + dist(P, [-1, -1]), 10]; }],
};

const Hx = (y, s = 1) => 2 + s * 3 * Math.sqrt(1 + ((y - 2) ** 2) / 16);
const conicFrom = {
  slug: 'conic-from-a-description', name: 'Write a conic from its features', ch: [10],
  spot: ['You are given points such as foci, vertices or a center, and asked for the equation.', 'There is no equation to start from.'],
  idea: r`Every ellipse and hyperbola needs only a center, two sizes and a direction. The features you are given lie on one line, so a quick sketch shows the direction and the center. Then the distances from the center are $a$ and $c$, and the last size comes from a formula.`,
  plan: [
    ['Sketch the points', 'You will see the direction at once.'],
    ['Find the center', 'It is halfway between the vertices, or halfway between the foci.'],
    ['Find a and c', r`$a$ is center to vertex. $c$ is center to focus.`],
    ['Decide which conic', r`Focus closer than the vertex: ellipse. Focus farther away: hyperbola.`],
    ['Find b', r`Ellipse: $b^2=a^2-c^2$. Hyperbola: $b^2=c^2-a^2$.`],
    ['Fill in the standard form', 'Then test a vertex.'],
  ],
  ask: r`A conic has vertices $(-1,2)$ and $(5,2)$, and one focus at $(7,2)$. Write its equation and the equations of its asymptotes.`,
  params: { y: [4.5, -4, 8, 0.1, r`\text{point}`, 'or'] },
  liveLabel: 'Move a point along the curve. Subtract its distances to the two foci.',
  live: (p) => { const P = [Hx(p.y), p.y]; return r`${f(dist(P, [-3, 2]))}-${f(dist(P, [7, 2]))}=${f(6)}`; },
  view: [-7, 11, -4.6, 8.6],
  draw(g, p) {
    const B = g.bounds, c = g.on(1), k = g.on(2), b = g.on(4), as = g.on(6), h = g.on(5), P = [Hx(p.y), p.y], n = 90, br = (s) => range(n + 1, (i) => { const y = lerp(B[2], B[3], i / n); return [Hx(y, s), y]; });
    ax(g);
    g.seg([2, 2], [5, 2], { c: C.pu, w: 5, a: k * (1 - as) }); g.label([3.4, 2], 'a=3', { c: C.pu, dy: 17, a: k * (1 - as) }); g.seg([2, 1.6], [7, 1.6], { c: C.te, w: 4, a: k * (1 - as) }); g.label([3.4, 1.6], 'c=5', { c: C.te, dy: -16, a: k * (1 - as) });
    g.poly([[-1, -2], [5, -2], [5, 6], [-1, 6]], { c: C.gy, fill: 0, w: 2, a: b }); g.label([5, 5], 'b=4', { c: C.bl, at: 'e', dx: -9, a: b * (1 - as) }); g.seg([5, 2], [5, 6], { c: C.bl, w: 4, a: b * (1 - as) });
    for (const s of [1, -1]) g.seg([B[0], 2 + (s * 4 * (B[0] - 2)) / 3], [B[1], 2 + (s * 4 * (B[1] - 2)) / 3], { c: C.ye, w: 3, dash: 9, a: as });
    g.label([-1.9, 2 + (4 * 3.9) / 3], r`y-2=-\tfrac43(x-2)`, { c: C.ye, at: 'w', dx: 20, dy: 6, a: as, size: 0.85 }); g.label([-1.9, 2 - (4 * 3.9) / 3], r`y-2=\tfrac43(x-2)`, { c: C.ye, at: 'w', dx: 20, dy: -4, a: as, size: 0.85 });
    g.path(br(1), { c: C.wh, w: 5, a: h }); g.path(br(-1), { c: C.wh, w: 5, a: h });
    for (const x of [-1, 5]) g.dot([x, 2], { c: C.pu, r: 8 }); g.label([-1, 2], '(-1,2)', { c: C.pu, at: 'e', dx: -4, dy: 20 }); g.label([5, 2], '(5,2)', { c: C.pu, dx: 4, dy: 20, a: 1 - k });
    g.dot([7, 2], { c: C.or, r: 8 }); g.label([7, 2], '(7,2)', { c: C.or, at: 'w', dx: 11, dy: -14 }); g.dot([-3, 2], { c: C.or, r: 8, a: h }); g.dot([2, 2], { c: C.te, r: 8, a: c }); g.label([2, 2], '(2,2)', { c: C.te, dy: 20, dx: -8, a: c * (1 - k) });
    g.seg([-3, 2], P, { c: C.or, w: 2, a: h * (1 - as) }); g.seg([7, 2], P, { c: C.or, w: 2, a: h * (1 - as) }); g.handle(P, (x, y) => { p.y = clamp(y, -4, 8); }, { c: C.or, a: h });
  },
  steps: [
    [r`\text{vertices }(-1,2),\ (5,2)\qquad\text{focus }(7,2)`, r`Plot the three points. They are on a horizontal line, so the conic opens left and right or is stretched left and right.`],
    [r`\text{center}=\left(\frac{-1+5}{2},\ 2\right)=(2,2)`, r`The center is halfway between the vertices.`],
    [r`\pu{a}=5-2=3\qquad\te{c}=7-2=5`, r`Let $a$ be the distance from the center to a vertex, and $c$ the distance from the center to a focus.`],
    [r`\te{c}>\pu{a}\quad\text{so it is a hyperbola}`, r`The focus is farther out than the vertex. In an ellipse the foci would be inside.`],
    [r`b^2=c^2-a^2=25-9=16\quad\text{so}\quad b=4`, r`This is the hyperbola rule. The box that is $2a$ wide and $2b$ tall helps you draw the asymptotes.`],
    [r`\frac{(x-2)^2}{9}-\frac{(y-2)^2}{16}=1`, r`It opens left and right, so the $x$ term is the positive one, and $a^2=9$ goes under it.`],
    [r`\ye{y-2=\pm\frac43(x-2)}`, r`The asymptotes go through the center and the corners of the box. Their slopes are $\pm\frac ba$, up 4 for every 3 across.`],
    [r`\frac{(5-2)^2}{9}-\frac{(2-2)^2}{16}=1-0=1`, r`Check a vertex. It works.`],
  ],
  watch: [
    { t: 'Choosing the conic by habit', why: r`Compare $c$ and $a$ before you write anything.`, bad: r`$\frac{(x-2)^2}{9}+\frac{(y-2)^2}{16}=1$`, good: r`$c>a$, so it is a hyperbola and there is a minus sign` },
    { t: 'Using the full distance between the vertices', why: r`That distance is $2a$, not $a$.`, bad: r`$a=6$`, good: r`$a=3$` },
    { t: 'Flipping the slope of the asymptotes', why: r`Slope is up over across. For a hyperbola that opens left and right, $b$ is up and $a$ is across.`, bad: r`$\pm\frac34$`, good: r`$\pm\frac43$` },
    { t: r`Writing the asymptotes through the origin`, why: 'They cross at the center.', bad: r`$y=\pm\frac43x$`, good: r`$y-2=\pm\frac43(x-2)$` },
  ],
  formulas: [['hyperbola', 'Why the distances subtract to a constant.'], ['ellipse', 'The same steps when the focus is inside.'], ['parabola', 'When you are given a focus and a directrix.'], ['eccentricity', r`$\frac ca$ tells you which conic it is.`]],
  checks: [() => { const y = Math.random() * 10 - 4, P = [Hx(y), y]; return [dist(P, [-3, 2]) - dist(P, [7, 2]), 6]; }, () => { const y = Math.random() * 10 - 4, x = Hx(y, -1); return [((x - 2) ** 2) / 9 - ((y - 2) ** 2) / 16, 1]; }, () => [(Hx(5e5) - 2) / (5e5 - 2), 0.75]],
};

const Pa = (x) => (x * x) / 9;
const conicWord = {
  slug: 'conic-word-problem', name: 'Solve a conic word problem', ch: [10],
  spot: ['The object has a named shape: a parabolic dish, an elliptical room, an arch, an orbit.', 'You get measurements such as a width and a depth, and no coordinates.'],
  idea: r`The problem has no axes, so you get to choose them. Put the vertex or the center at the origin and the equation is as short as it can be. Then every measurement turns into a point on the curve.`,
  plan: [
    ['Place the axes', r`Parabola: vertex at $(0,0)$. Ellipse or hyperbola: center at $(0,0)$.`],
    ['Write the standard form with letters', 'Choose the version that opens the right way.'],
    ['Turn measurements into a point', 'A full width gives half on each side.'],
    ['Put the point in and solve', 'This finds the missing number.'],
    ['Translate back', 'Answer about the object, with units.'],
  ],
  ask: 'The mirror inside a flashlight is a parabola turned around its center line. The opening is 12 centimeters wide and the mirror is 4 centimeters deep. The bulb goes at the focus. How far is the bulb from the deepest point of the mirror?',
  params: { x: [4, -6, 6, 0.1, 'x', 'or'] },
  liveLabel: 'Move the light ray. Compare the point’s distances to the focus and to the directrix.',
  live: (p) => r`\ye{\text{focus: }${f(dist([p.x, Pa(p.x)], [0, 2.25]))}}\qquad\text{directrix: }${f(Pa(p.x) + 2.25)}`,
  view: [-7.4, 7.4, -3, 7],
  draw(g, p) {
    const F = g.on(4), k = g.on(2), a = g.on(1), P = [p.x, Pa(p.x)], ray = g.on(5); ax(g, { a: a || 0.001 });
    g.plot(Pa, -6, 6, { c: C.wh, w: 6 });
    g.seg([-6, 5.1], [6, 5.1], { c: C.bl, w: 3, a: 1 - F }); for (const x of [-6, 6]) g.seg([x, 4.9], [x, 5.3], { c: C.bl, w: 3, a: 1 - F }); g.label([-3, 5.1], r`12\text{ cm}`, { c: C.bl, dy: 17, a: 1 - F });
    g.seg([-6.6, 0], [-6.6, 4], { c: C.te, w: 3, a: 1 - F }); g.label([-6.6, 2], '4', { c: C.te, dx: 14, a: 1 - F });
    g.dot([6, 4], { c: C.pu, r: 9, a: k }); g.label([6, 4], '(6,4)', { c: C.pu, at: 'e', dx: -14, dy: 4, a: k });
    hline(g, -2.25, 'y=-2.25', { c: C.gy, a: ray, dy: 15 });
    g.arrow([0, 2.25], P, { c: C.ye, w: 3, a: F }); g.arrow(P, [p.x, 6.9], { c: C.ye, w: 3, a: F }); g.seg(P, [p.x, -2.25], { c: C.gy, w: 2, dash: 6, a: ray });
    g.dot([0, 2.25], { c: C.ye, r: 10, a: F }); g.label([0, 2.25], '(0,2.25)', { c: C.ye, at: p.x > 0 ? 'e' : 'w', dx: p.x > 0 ? -13 : 13, dy: 12, a: F });
    g.handle(P, (x) => { p.x = clamp(x, -6, 6); }, { c: C.or, a: F });
  },
  steps: [
    [r`\text{width }12\text{ cm}\qquad\text{depth }4\text{ cm}`, r`Draw a slice through the middle of the mirror. It is a parabola that opens up. Mark the two measurements.`],
    [r`\text{vertex at }(0,0)`, r`Choose the axes. Put the deepest point at the origin, with the $y$-axis along the center line. Both $x$ and $y$ are in centimeters.`],
    [r`\pu{(6,4)}\text{ is on the curve}`, r`The opening is 12 wide, so its edge is 6 from the center line. It is 4 above the deepest point.`],
    [r`x^2=4\ye{p}y`, r`This is the standard form for a parabola that opens up from the origin. Here $p$ is the distance from the vertex to the focus. That is exactly what the question asks for.`],
    [r`6^2=4\ye{p}(4)\quad\text{so}\quad\ye{p}=\frac{36}{16}=2.25`, r`Put the point in for $x$ and $y$, and solve for $p$. The focus is $(0,2.25)$.`],
    [r`\text{The bulb is }2.25\text{ cm from the deepest point}`, r`Check that it makes sense: the bulb is inside the mirror, because 2.25 is less than 4. Every ray from the focus leaves straight up, and that is why flashlights use this shape.`],
  ],
  watch: [
    { t: 'Using the full width as x', why: 'The width goes from edge to edge. The point is measured from the center.', bad: r`$(12,4)$`, good: r`$(6,4)$` },
    { t: 'Not saying where the axes are', why: 'Coordinates mean nothing until the reader knows where the origin is.', bad: r`$x^2=9y$`, good: r`Let the vertex be at $(0,0)$. Then $x^2=9y$.` },
    { t: 'Stopping at the equation', why: 'Read the question again. It asks for a distance.', bad: r`$x^2=9y$`, good: r`$4p=9$, so the bulb is 2.25 cm from the deepest point` },
  ],
  formulas: [['parabola', r`Where $x^2=4py$ comes from.`], ['ellipse', 'For arches, rooms and orbits.'], ['hyperbola', 'For cooling towers and two-station location problems.']],
  checks: [() => [Pa(6), 4], () => { const x = Math.random() * 12 - 6; return [dist([x, Pa(x)], [0, 2.25]), Pa(x) + 2.25]; }],
};

const vx = 14 * Math.cos(rad(40)), vy = 14 * Math.sin(rad(40)), Yb = (t) => 1.5 + vy * t - 4.9 * t * t, T12 = 12 / vx;
const motion = {
  slug: 'parametric-motion', name: 'Describe motion with parametric equations', ch: [10],
  spot: ['Something is thrown, kicked or launched at an angle.', 'You need to know where it is and when, not just the shape of the path.', r`There are two equations that both use $t$.`],
  idea: r`Sideways motion and up-and-down motion do not affect each other. So write one equation for each. Gravity only appears in the vertical one. Time is the link: find $t$ from one equation, and use it in the other.`,
  plan: [
    ['Define t, x and y', 'Say where the origin is and give the units.'],
    ['Split the starting velocity', r`Sideways: $v\cos\theta$. Up: $v\sin\theta$.`],
    ['Write both equations', r`$y$ also has the starting height and gravity: $-4.9t^2$ in meters, $-16t^2$ in feet.`],
    ['Use what you know to find t', r`Known distance: use $x$. Known height, such as the ground: use $y$.`],
    ['Put t into the other equation', 'Then compare with what the question asks.'],
  ],
  ask: r`A soccer player heads a ball from 1.5 meters above the ground, at 14 meters per second and $40^\circ$ above horizontal. A 3 meter fence is 12 meters away. Does the ball go over the fence? Ignore air resistance.`,
  params: { t: [0.4, 0, 1.9, 0.01, 't', 'or'] },
  liveLabel: 'Move through time',
  live: (p) => r`t=${f(p.t)}\text{ s}\qquad x=${f(vx * p.t)}\text{ m}\qquad y=${f(Yb(p.t))}\text{ m}`,
  view: [-1.2, 25, -0.9, 8],
  draw(g, p) {
    const s = g.on(1), e = g.on(3), P = [vx * p.t, Yb(p.t)], q = rad(40); ax(g, { x: r`x\text{ (m)}`, y: r`y\text{ (m)}` });
    g.path(range(91, (i) => { const t = (1.99 * i) / 90; return [vx * t, Yb(t)]; }), { c: C.bl, w: 4, a: g.on(2) });
    g.seg([12, 0], [12, 3], { c: C.re, w: 8 }); g.label([12, 1.5], r`3\text{ m}`, { c: C.re, at: 'w', dx: 10 });
    const V = [4 * Math.cos(q), 1.5 + 4 * Math.sin(q)], a = 1 - g.on(2); g.arrow([0, 1.5], V, { c: C.ye, w: 5, a }); g.label(V, '14', { c: C.ye, dx: 14, dy: 10, a }); g.arrow([0, 1.5], [V[0], 1.5], { c: C.te, w: 4, a: s * a }); g.arrow([V[0], 1.5], V, { c: C.pu, w: 4, a: s * a }); g.label([V[0] / 2, 1.5], r`14\cos40^\circ`, { c: C.te, dy: -17, dx: 10, a: s * a }); g.label([V[0], 2.8], r`14\sin40^\circ`, { c: C.pu, at: 'w', dx: 9, a: s * a });
    const end = g.on(4), Q = [12, Yb(T12)]; g.seg([12, 3], Q, { c: C.or, w: 3, dash: 7, a: end }); g.dot(Q, { c: C.or, r: 9, a: e }); g.label(Q, r`y\approx5.434`, { c: C.or, at: 'w', dx: 12, dy: 12, a: end });
    g.dot([0, 1.5], { c: C.wh, r: 7 }); g.seg([P[0], 0], P, { c: C.gy, w: 2, dash: 6, a: g.on(2) }); g.handle(P, (x) => { p.t = clamp(x / vx, 0, 1.9); }, { c: C.wh, a: g.on(2) });
  },
  steps: [
    [r`x\text{ and }y\text{ in meters, }t\text{ in seconds}`, r`Let $t$ be the time since the ball was hit, $x$ the distance along the ground from the player, and $y$ the height of the ball.`],
    [r`\te{14\cos40^\circ}\text{ sideways}\qquad\pu{14\sin40^\circ}\text{ up}`, r`Split the starting velocity with a right triangle, just like any vector.`],
    [r`x=\te{(14\cos40^\circ)}\,t\qquad y=1.5+\pu{(14\sin40^\circ)}\,t-4.9t^2`, r`Nothing pushes the ball sideways, so $x$ grows at a constant rate. The height starts at 1.5, and gravity takes away $4.9t^2$.`],
    [r`12=(14\cos40^\circ)\,t\quad\text{so}\quad t=\frac{12}{14\cos40^\circ}\approx1.119\text{ s}`, r`The fence is at $x=12$. Use the sideways equation to find when the ball gets there.`],
    [r`y=1.5+(14\sin40^\circ)\,t-4.9t^2\approx5.434\text{ m}`, r`Put that time into the height equation. Use the stored value of $t$, not 1.119.`],
    [r`5.434-3=2.434`, r`The ball is about 5.434 meters high at the fence, and the fence is 3 meters tall. So it goes over, with about 2.434 meters to spare.`],
  ],
  watch: [
    { t: 'Putting gravity in both equations', why: 'Gravity only pulls down.', bad: r`$x=(14\cos40^\circ)\,t-4.9t^2$`, good: r`$x=(14\cos40^\circ)\,t$` },
    { t: 'Forgetting the starting height', why: 'The ball does not start on the ground.', bad: r`$y=(14\sin40^\circ)\,t-4.9t^2$`, good: r`$y=1.5+(14\sin40^\circ)\,t-4.9t^2$` },
    { t: 'Mixing units', why: r`$-16t^2$ is for feet, and $-4.9t^2$ is for meters.`, bad: r`Meters with $-16t^2$`, good: r`Meters with $-4.9t^2$` },
    { t: 'Finding only the time', why: 'The question asks about the fence.', bad: r`$t\approx1.119$`, good: 'The ball is about 5.434 m high at the fence, so it goes over' },
  ],
  formulas: [['projectile-motion', 'Where both equations come from.'], ['vector-magnitude', 'The starting velocity is a vector.'], ['quadratic-formula', 'Finds when the ball lands.'], ['parametric-ellipse', 'Another path drawn with two equations.']],
  checks: [() => [T12, 1.119], () => [Yb(T12), 5.434], () => [Yb(T12) - 3, 2.434]],
};

const convert = {
  slug: 'convert-polar', name: 'Convert between polar and rectangular', ch: [11],
  spot: [r`You are given $(x,y)$ and asked for $(r,\theta)$, or the reverse.`, r`You are given an equation in $r$ and $\theta$ and asked for one in $x$ and $y$, or the reverse.`],
  idea: r`Both systems describe the same point. One says how far right and how far up. The other says how far and in what direction. A single right triangle connects them, so every conversion comes from that triangle.`,
  plan: [
    ['Draw the triangle', r`$x=r\cos\theta$, $y=r\sin\theta$ and $x^2+y^2=r^2$.`],
    ['Point to polar: find r first', 'Use the Pythagorean theorem.'],
    ['Then the angle, with its quadrant', r`$\tan\theta=\frac yx$ has two answers in one turn. Your drawing picks one.`],
    ['Equation: hunt for useful groups', r`Look for $r\cos\theta$, $r\sin\theta$ and $r^2$. If they are missing, multiply both sides by $r$.`],
    ['Tidy up', 'Complete the square if it looks like a circle.'],
  ],
  ask: r`(a) Write the point $(-2,2\sqrt3)$ in polar form. (b) Write $r=6\cos\theta$ as an equation in $x$ and $y$, and describe the graph.`,
  params: { q: [0.7, 0, 3.14, 0.01, r`\theta`, 'or'] },
  liveLabel: 'For part (b): turn the angle',
  live: (p) => { const R0 = 6 * Math.cos(p.q); return r`r=${f(R0)}\qquad(x,y)=(${f(R0 * Math.cos(p.q))},\ ${f(R0 * Math.sin(p.q))})`; },
  view: [-4.6, 7.4, -3.8, 4.4],
  draw(g, p) {
    const b = g.on(3), a = 1 - b, P = [-2, 2 * Math.sqrt(3)], R0 = 6 * Math.cos(p.q), Q = polar(R0, p.q), t = g.on(2), s = g.on(1), c = g.on(6); ax(g);
    g.seg([0, 0], [-2, 0], { c: C.bl, w: 4, a }); g.seg([-2, 0], P, { c: C.te, w: 4, a }); g.label([-1, 0], '-2', { c: C.bl, dy: -30, a }); g.label([-2, 1.7], r`2\sqrt3`, { c: C.te, at: 'e', dx: -10, a });
    g.seg([0, 0], P, { c: C.ye, w: 5, a: s * a }); g.label([-1.4, 2.42], 'r=4', { c: C.ye, at: 'w', dx: 9, dy: 6, a: s * a }); g.dot(P, { c: C.wh, r: 9, a }); g.angle([0, 0], 0, (2 * PI) / 3, { c: C.or, r: 0.8, label: r`\tfrac{2\pi}{3}`, gap: 24, a: t * a });
    g.circle([3, 0], 3, { c: C.wh, w: 5, a: b });
    g.seg([0, 0], polar(Math.max(4.2, Math.abs(R0)), p.q), { c: C.gy, w: 2, dash: 7, a: b * (1 - c) }); g.seg([0, 0], Q, { c: R0 < 0 ? C.re : C.ye, w: 5, a: b * (1 - c) }); g.angle([0, 0], 0, p.q, { c: C.or, r: 0.8, a: b * (1 - c) });
    g.handle(Q, (x, y) => { if (Math.hypot(x, y) > 0.3) p.q = (Math.atan2(y, x) + PI) % PI; }, { c: C.or, a: b * (1 - c) });
    g.dot([3, 0], { c: C.te, r: 8, a: c }); g.seg([3, 0], [3, 3], { c: C.te, w: 4, a: c }); g.label([3, 1.5], '3', { c: C.te, at: 'w', dx: 10, a: c }); g.label([3, 0], '(3,0)', { c: C.te, dy: -32, a: c });
  },
  steps: [
    [r`\text{(a)}\quad x=-2,\quad y=2\sqrt3`, r`Plot the point first. It is left and up, so it is in the second quadrant. Remember that.`],
    [r`r=\sqrt{(-2)^2+(2\sqrt3)^2}=\sqrt{4+12}=4`, r`$r$ is the distance from the origin, the hypotenuse of the triangle.`],
    [r`\tan\theta=\frac{2\sqrt3}{-2}=-\sqrt3\quad\text{so}\quad\theta=\frac{2\pi}{3}`, r`The calculator gives $\tan^{-1}(-\sqrt3)=-\frac{\pi}{3}$, which points into the fourth quadrant. Add $\pi$ to reach the second: $-\frac{\pi}{3}+\pi=\frac{2\pi}{3}$. The point is $\left(4,\frac{2\pi}{3}\right)$.`],
    [r`\text{(b)}\quad r=6\cos\theta`, r`Nothing here matches $x$, $y$ or $r^2$ yet. We need an $r$ next to the cosine.`],
    [r`r^2=6r\cos\theta`, r`Multiply both sides by $r$. This is the key move. It adds no new points, because the origin is already on the graph, at $\theta=\frac{\pi}{2}$.`],
    [r`x^2+y^2=6x`, r`Now replace the groups: $r^2$ is $x^2+y^2$, and $r\cos\theta$ is $x$.`],
    [r`(x-3)^2+y^2=9`, r`Move $6x$ to the left and complete the square by adding 9 to both sides. This is a circle with center $(3,0)$ and radius 3.`],
  ],
  watch: [
    { t: 'Taking the calculator’s angle as it is', why: r`$\tan^{-1}$ cannot tell opposite quadrants apart.`, bad: r`$\left(4,-\frac{\pi}{3}\right)$, which is $(2,-2\sqrt3)$`, good: r`$\left(4,\frac{2\pi}{3}\right)$` },
    { t: r`Replacing cosine with x`, why: r`$x$ is $r\cos\theta$, not $\cos\theta$.`, bad: r`$r=6x$`, good: r`$r^2=6r\cos\theta$, so $x^2+y^2=6x$` },
    { t: 'Leaving r in the answer', why: r`An equation in $x$ and $y$ should have no $r$ or $\theta$.`, bad: r`$r^2=6x$`, good: r`$x^2+y^2=6x$` },
  ],
  formulas: [['polar-conversion', 'The triangle behind every conversion.'], ['unit-circle', r`The special case $r=1$.`], ['vertex-form', 'Completing the square, for the last step.'], ['special-angles', r`Why $\tan\theta=-\sqrt3$ gives $\frac{2\pi}{3}$.`]],
  checks: [() => [4 * Math.cos((2 * PI) / 3), -2], () => [4 * Math.sin((2 * PI) / 3), 2 * Math.sqrt(3)], () => { const q = Math.random() * PI, [x, y] = polar(6 * Math.cos(q), q); return [(x - 3) ** 2 + y * y, 9]; }],
};

const Li = (q) => 2 + 4 * Math.cos(q), K = (2 * PI) / 3;
const graphPolar = {
  slug: 'graph-a-polar-equation', name: 'Graph a polar equation', ch: [11],
  spot: [r`The equation gives $r$ in terms of $\theta$, such as $r=2+4\cos\theta$.`, 'You are asked to sketch it, or to say how many petals or loops it has.'],
  idea: r`Think of a searchlight that turns. At each angle $\theta$ you walk out a distance $r$ along the beam. If $r$ is negative, you walk backward, to the opposite side. The easiest way to keep track is to graph $r$ against $\theta$ on ordinary axes first, and then wrap that graph around the origin.`,
  plan: [
    [r`Graph $r$ against $\theta$ on ordinary axes`, 'It is just a sine or cosine wave.'],
    ['Find where r is 0', 'The polar graph passes through the origin at these angles.'],
    ['Find where r is largest and smallest', 'These are the far tips.'],
    ['Mark where r is negative', 'Those points are drawn on the opposite side.'],
    ['Go through the angles in order', 'Draw one section at a time, from zero to zero.'],
    ['Use symmetry to check', 'Cosine: matches across the horizontal axis. Sine: matches across the vertical axis.'],
  ],
  ask: r`Sketch $r=2+4\cos\theta$ for $0\le\theta\le2\pi$.`,
  params: { q: [1, 0, 6.28, 0.01, r`\theta`, 'or'] },
  liveLabel: 'Turn the beam',
  live: (p) => r`\theta=${f(p.q)}\qquad r=2+4\cos(${f(p.q)})=${f(Li(p.q))}`,
  view: (p, on) => { const k = on(3); return [[-0.7, -3.2], [7, 7], [-3, -4.4], [6.8, 4.4]].map(([a, b]) => lerp(a, b, k)); },
  draw(g, p) {
    const k = g.on(3), a = 1 - k, neg = g.on(2), R0 = Li(p.q), tick = [[PI / 2, r`\tfrac{\pi}{2}`], [PI, r`\pi`], [(3 * PI) / 2, r`\tfrac{3\pi}{2}`], [TAU, r`2\pi`]];
    if (a > 0.01) {
      for (const y of [-2, 2, 4, 6]) { g.seg([0, y], [TAU, y], { c: C.dk, w: 1, a: a * 0.5 }); g.label([0, y], `${y}`, { c: C.gy, at: 'e', dx: -8, size: 0.75, a, tick: true }); }
      for (const [x, s] of tick) { g.seg([x, -2.6], [x, 6.4], { c: C.dk, w: 1, a: a * 0.5 }); g.label([x, 0], s, { c: C.gy, dx: 11, dy: -17, size: 0.76, a, tick: true }); }
      g.arrow([-0.4, 0], [6.95, 0], { c: C.gy, w: 2, head: 11, a }); g.label([6.95, 0], r`\theta`, { c: C.gy, dy: 17, a }); g.arrow([0, -2.8], [0, 6.8], { c: C.gy, w: 2, head: 11, a }); g.label([0, 6.8], 'r', { c: C.gy, dx: 15, dy: -5, a });
      g.plot(Li, 0, TAU, { c: C.bl, w: 5, a }); g.plot(Li, K, 2 * K, { c: C.re, w: 6, a: a * Math.max(neg, 0.001) }); g.area(Li, K, 2 * K, { c: C.re, fill: 0.25, a: a * neg });
      for (const [x, s] of [[K, r`\tfrac{2\pi}{3}`], [2 * K, r`\tfrac{4\pi}{3}`]]) { g.dot([x, 0], { c: C.ye, r: 8, a: a * g.on(1) }); g.label([x, 0], s, { c: C.ye, dy: 24, a: a * g.on(1) }); }
      g.seg([p.q, 0], [p.q, R0], { c: C.or, w: 3, a }); g.handle([p.q, R0], (x) => { p.q = clamp(x, 0, 6.28); }, { c: C.or, a });
    }
    if (k > 0.01) {
      for (const R of [2, 4, 6]) { g.circle([0, 0], R, { c: C.dk, w: 1.5, a: k * 0.7 }); g.label([R, 0], `${R}`, { c: C.gy, dx: -8, dy: -13, size: 0.75, a: k, tick: true }); }
      const B = g.bounds; g.arrow([B[0], 0], [B[1] - 0.05, 0], { c: C.gy, w: 2, head: 11, a: k }); g.label([B[1], 0], r`\theta=0`, { c: C.gy, at: 'e', dx: -6, dy: 17, size: 0.85, a: k }); g.seg([0, B[2]], [0, B[3]], { c: C.gy, w: 2, a: k }); g.label([0, B[3]], r`\theta=\tfrac{\pi}{2}`, { c: C.gy, at: 'w', dx: 9, dy: -16, size: 0.85, a: k });
      const arc = (q0, q1, c, d) => g.path(range(81, (i) => { const q = lerp(q0, q1, i / 80); return polar(Li(q), q); }), { c, w: 5, a: k * (d > 0.002 ? 1 : 0), d });
      arc(0, K, C.bl, 1); arc(K, 2 * K, C.re, g.on(4)); arc(2 * K, TAU, C.bl, g.on(5));
      g.seg([0, 0], polar(6.4, p.q), { c: C.gy, w: 2, dash: 7, a: k }); g.seg([0, 0], polar(R0, p.q), { c: R0 < 0 ? C.re : C.or, w: 4, a: k });
      const t = g.on(4); g.dot([2, 0], { c: C.re, r: 8, a: t }); g.label([2, 0], r`\theta=\pi,\ r=-2`, { c: C.re, at: 'w', dx: 6, dy: 18, size: 0.85, a: t }); g.dot([6, 0], { c: C.bl, r: 8, a: k });
      g.handle(polar(R0, p.q), (x, y) => { const s = Math.sign(R0) || 1; if (Math.hypot(x, y) > 0.25) p.q = Math.min(6.28, (Math.atan2(y * s, x * s) + TAU) % TAU); }, { c: C.or, a: k });
    }
  },
  steps: [
    [r`r=2+4\cos\theta`, r`Forget polar for a moment. Graph $r$ against $\theta$ like any function: a cosine wave with midline 2 and amplitude 4. It goes from 6 down to $-2$ and back.`],
    [r`2+4\cos\theta=0\quad\text{so}\quad\theta=\ye{\frac{2\pi}{3}},\ \ye{\frac{4\pi}{3}}`, r`Set $r=0$. That means $\cos\theta=-\frac12$. At these two angles the polar graph passes through the origin.`],
    [r`\re{r<0}\quad\text{for}\quad\frac{2\pi}{3}<\theta<\frac{4\pi}{3}`, r`Between the zeros the wave is below the axis. This is the part that people get wrong, so mark it now.`],
    [r`0\le\theta\le\frac{2\pi}{3}:\quad r\text{ goes }6\to2\to0`, r`Now wrap it around. Start at $r=6$ facing right. At $\theta=\frac{\pi}{2}$ the distance is 2. At $\frac{2\pi}{3}$ we reach the origin.`],
    [r`\frac{2\pi}{3}\le\theta\le\frac{4\pi}{3}:\quad\re{r\text{ goes }0\to-2\to0}`, r`The beam points left, but $r$ is negative, so we walk backward and draw on the right. At $\theta=\pi$, $r=-2$ lands on the right side, 2 units out. This makes a small inner loop.`],
    [r`\frac{4\pi}{3}\le\theta\le2\pi:\quad r\text{ goes }0\to2\to6`, r`$r$ is positive again. The last section returns to the start and closes the big loop.`],
    [r`2+4\cos(-\theta)=2+4\cos\theta`, r`Check the symmetry. Cosine is even, so the top and bottom halves must match. They do.`],
  ],
  watch: [
    { t: 'Plotting a negative r in the direction of the angle', why: r`Negative $r$ means go backward. It is the same as adding $\pi$ to the angle.`, bad: r`$(-2,\pi)$ drawn 2 units to the left`, good: r`$(-2,\pi)$ drawn 2 units to the right` },
    { t: 'Connecting the points out of order', why: r`The curve follows $\theta$. Skipping around hides the inner loop.`, bad: 'Plotting a few points and joining the nearest ones', good: r`Going through $\theta$ in order, from zero to zero` },
    { t: 'Counting petals by the number alone', why: r`For $r=a\cos(n\theta)$, an even $n$ gives $2n$ petals and an odd $n$ gives $n$. With odd $n$, the negative parts retrace petals already drawn.`, bad: r`$r=3\cos2\theta$ has 2 petals`, good: r`$r=3\cos2\theta$ has 4 petals` },
  ],
  formulas: [['polar-roses', 'Why the number of petals depends on even or odd.'], ['polar-conversion', 'What the two coordinates mean.'], ['even-odd-symmetry', 'Where the symmetry checks come from.'], ['sinusoids', 'Graphing the wave in the first step.']],
  checks: [() => [Li(0), 6], () => [Li(K), 0], () => [Li(2 * K), 0], () => [Li(PI), -2], () => [polar(Li(PI), PI)[0], 2], () => { const q = K + Math.random() * K; return [Math.min(0, Li(q)), Li(q)]; }],
};

const R1 = (q) => 2 * Math.sqrt(3) * Math.cos(q), R2 = (q) => 2 * Math.sin(q);
const polarMeet = {
  slug: 'polar-intersections', name: 'Find where two polar curves meet', ch: [11],
  spot: [r`There are two equations for $r$, and the question asks for their intersections.`, 'The graph shows more crossings than your algebra found. That is the usual trap.'],
  idea: r`Setting the two equations equal finds places where both curves are at the same point at the same angle. But two curves can also cross at a point they reach at different angles. The origin is the most common one. So use algebra for the first kind, and a graph for the rest.`,
  plan: [
    ['Sketch both curves', 'Count the crossings, so you know how many to expect.'],
    ['Set the two r values equal', r`Solve for $\theta$ like any trig equation.`],
    ['Find r at each angle', 'Put the angle into either equation.'],
    ['Check the origin separately', r`Does each curve have $r=0$ somewhere? The angles do not need to match.`],
    ['Compare with the sketch', r`If one is still missing, remember that $(r,\theta)$ and $(-r,\theta+\pi)$ are the same point.`],
  ],
  ask: r`Find all points where $r=2\sqrt3\cos\theta$ and $r=2\sin\theta$ meet.`,
  params: { q: [0.5, 0, 3.14, 0.01, r`\theta`, 'or'] },
  liveLabel: 'Turn the angle. When are the two points together?',
  live: (p) => r`\bl{2\sqrt3\cos\theta}=${f(R1(p.q))}\qquad\te{2\sin\theta}=${f(R2(p.q))}`,
  view: [-2.4, 4.2, -2, 2.6],
  draw(g, p) {
    const S = Math.sqrt(3), m = g.on(3), o = g.on(5), P = polar(S, PI / 3), a = polar(R1(p.q), p.q), b = polar(R2(p.q), p.q); ax(g);
    g.circle([S, 0], S, { c: C.bl, w: 4 }); g.circle([0, 1], 1, { c: C.te, w: 4 });
    g.label([2 * S * 0.86, -1.35], r`r=2\sqrt3\cos\theta`, { c: C.bl, at: 'w', dx: -14, dy: -16 }); g.label([-1, 1], r`r=2\sin\theta`, { c: C.te, at: 'e', dx: -8 });
    g.seg(polar(-2.4, p.q), polar(3.6, p.q), { c: C.gy, w: 2, dash: 7 }); g.dot(b, { c: C.te, r: 8 });
    g.dot(P, { c: C.ye, r: 10, a: m }); g.label(P, r`\left(\sqrt3,\tfrac{\pi}{3}\right)`, { c: C.ye, at: 'w', dx: 2, dy: 36, a: m }); g.dot([0, 0], { c: C.ye, r: 10, a: o }); g.text([0, 0], 'origin', { c: C.ye, at: 'e', dx: -14, dy: -16, a: o });
    g.handle(a, (x, y) => { if (Math.hypot(x, y) > 0.15) p.q = (Math.atan2(y, x) + PI) % PI; }, { c: C.bl });
  },
  steps: [
    [r`\bl{r=2\sqrt3\cos\theta}\qquad\te{r=2\sin\theta}`, r`Sketch first. Both are circles through the origin, and the picture shows two crossings. So we should finish with two points.`],
    [r`2\sqrt3\cos\theta=2\sin\theta`, r`Look for an angle where both curves have the same $r$.`],
    [r`\tan\theta=\sqrt3\quad\text{so}\quad\theta=\frac{\pi}{3}`, r`Divide both sides by $2\cos\theta$. That is safe here: if $\cos\theta$ were 0, the left side would be 0 and the right side would not. One solution is enough, because each circle is complete after $\theta$ goes from 0 to $\pi$.`],
    [r`r=2\sin\frac{\pi}{3}=\sqrt3`, r`Put the angle into either equation. The point is $\left(\sqrt3,\frac{\pi}{3}\right)$. The other equation agrees: $2\sqrt3\cdot\frac12=\sqrt3$.`],
    [r`2\sqrt3\cos\theta=0\text{ at }\theta=\tfrac{\pi}{2}\qquad2\sin\theta=0\text{ at }\theta=0`, r`The sketch shows a second crossing, at the origin. Test it separately: does each curve ever have $r=0$? Both do, but at different angles. That is why the algebra missed it.`],
    [r`\left(\sqrt3,\ \frac{\pi}{3}\right)\quad\text{and the origin}`, r`Two crossings in the sketch and two answers. Turn the angle and watch: both points visit the origin, but never at the same time.`],
  ],
  watch: [
    { t: 'Forgetting the origin', why: 'Algebra finds only the points reached at the same angle.', bad: r`Only $\left(\sqrt3,\frac{\pi}{3}\right)$`, good: r`$\left(\sqrt3,\frac{\pi}{3}\right)$ and the origin` },
    { t: 'Giving only the angle', why: r`A point needs both $r$ and $\theta$.`, bad: r`$\theta=\frac{\pi}{3}$`, good: r`$\left(\sqrt3,\frac{\pi}{3}\right)$` },
    { t: 'Listing the same point twice', why: r`$\left(-\sqrt3,\frac{4\pi}{3}\right)$ is the same point as $\left(\sqrt3,\frac{\pi}{3}\right)$.`, bad: r`Two answers, one for $\frac{\pi}{3}$ and one for $\frac{4\pi}{3}$`, good: 'One answer, after checking the sketch' },
  ],
  formulas: [['polar-conversion', 'One point can have many polar names.'], ['polar-roses', 'Curves that cross many times.'], ['special-angles', r`Why $\tan\frac{\pi}{3}=\sqrt3$.`], ['quotient-reciprocal', r`Turns $\frac{\sin\theta}{\cos\theta}$ into $\tan\theta$.`]],
  checks: [() => [R1(PI / 3), Math.sqrt(3)], () => [R2(PI / 3), Math.sqrt(3)], () => [R1(PI / 2), 0], () => [R2(0), 0], () => { const q = Math.random() * PI, [x, y] = polar(R1(q), q); return [(x - Math.sqrt(3)) ** 2 + y * y, 3]; }, () => { const q = Math.random() * PI, [x, y] = polar(R2(q), q); return [x * x + (y - 1) ** 2, 1]; }],
};

const roots = {
  slug: 'complex-powers-and-roots', name: 'Find powers and roots of a complex number', ch: [11],
  spot: [r`You see a complex number with a large exponent, such as $(1+i)^{10}$.`, r`You are asked for all solutions of something like $z^3=8i$.`],
  idea: r`In polar form, multiplying complex numbers multiplies the lengths and adds the angles. So a power multiplies the angle, and a root divides it. A root has several answers because one direction has many angles: you can add a full turn before you divide.`,
  plan: [
    ['Plot the number', 'Read its length and angle from the picture.'],
    ['Write it in polar form', r`$r(\cos\theta+i\sin\theta)$`],
    ['Power: raise r, multiply the angle', 'Then you are done.'],
    ['Root: take the root of r', 'All the answers have this same length.'],
    ['Divide the angle, once for each root', r`Add $2\pi$ before dividing to get the next one.`],
    ['Check the spacing', 'The roots are evenly spaced around a circle.'],
  ],
  ask: r`Find all solutions of $z^3=8i$. Write them in the form $a+bi$.`,
  params: { q: [0.9, 0, 6.28, 0.01, r`\text{angle of }z`, 'or'] },
  liveLabel: 'Move z around the circle. When does its cube point straight up?',
  live: (p) => r`\text{angle of }z=${f(deg(p.q))}^\circ\qquad\text{angle of }z^3=${f(deg(3 * p.q) % 360)}^\circ`,
  view: [-4, 4, -3.2, 3.5],
  draw(g, p) {
    const z = polar(2, p.q), s = g.on(2), n = g.on(3), all = g.on(4), S = Math.sqrt(3); ax(g, { x: r`\text{real}`, y: r`\text{imaginary}` });
    g.circle([0, 0], 2, { c: C.bl, w: 2.5, a: s });
    g.arrow([0, 0], polar(3, 3 * p.q), { c: C.pu, w: 4, a: 0.9 * s * (1 - all) }); g.label(polar(3.35, 3 * p.q), 'z^3', { c: C.pu, a: s * (1 - all) });
    g.arrow([0, 0], [0, 2.9], { c: C.ye, w: 4, a: 1 - s }); g.label([0, 2.5], r`8i\text{ (not to scale)}`, { c: C.ye, at: 'w', dx: 14, a: 1 - s });
    [[PI / 6, r`\sqrt3+i`, [S, 1], 'w', 12, n], [(5 * PI) / 6, r`-\sqrt3+i`, [-S, 1], 'e', -12, all], [(3 * PI) / 2, '-2i', [0, -2], 'w', 12, all]].forEach(([, t, P, at, dx, a]) => { g.seg([0, 0], P, { c: C.te, w: 4, a }); g.dot(P, { c: C.te, r: 9, a }); g.label(P, t, { c: C.te, at, dx, dy: P[1] > 0 ? 10 : -14, a }); });
    g.angle([0, 0], 0, PI / 6, { c: C.te, r: 0.9, label: r`\tfrac{\pi}{6}`, a: n * (1 - all) });
    g.seg([0, 0], z, { c: C.or, w: 3, a: s * (1 - all) }); g.handle(z, (x, y) => { p.q = Math.min(6.28, (Math.atan2(y, x) + TAU) % TAU); }, { c: C.or, a: s * (1 - 0.4 * all) }); g.label(polar(2.35, p.q), 'z', { c: C.or, a: s * (1 - all) });
  },
  steps: [
    [r`8i=8\left(\cos\frac{\pi}{2}+i\sin\frac{\pi}{2}\right)`, r`Plot $8i$. It is 8 units straight up, so its length is 8 and its angle is $\frac{\pi}{2}$. No formula is needed.`],
    [r`z=r(\cos\theta+i\sin\theta)\qquad z^3=r^3(\cos3\theta+i\sin3\theta)`, r`Let $r$ and $\theta$ be the length and angle of $z$. De Moivre’s theorem says that cubing $z$ cubes the length and triples the angle.`],
    [r`r^3=8\quad\text{so}\quad r=2`, r`Match the lengths. All the solutions are on a circle of radius 2.`],
    [r`3\theta=\frac{\pi}{2}\quad\text{so}\quad\theta=\frac{\pi}{6}`, r`Match the angles. This gives the first root: $2\left(\frac{\sqrt3}{2}+\frac12i\right)=\sqrt3+i$.`],
    [r`3\theta=\frac{\pi}{2}+2\pi\qquad3\theta=\frac{\pi}{2}+4\pi`, r`Straight up is also $\frac{\pi}{2}$ plus one full turn, or plus two. Dividing by 3 gives new angles: $\theta=\frac{5\pi}{6}$ and $\theta=\frac{3\pi}{2}$. Adding a third turn only brings back the first root.`],
    [r`z=\sqrt3+i,\qquad z=-\sqrt3+i,\qquad z=-2i`, r`Change each one to $a+bi$ with the unit circle. The three roots are $120^\circ$ apart, as they should be.`],
    [r`(-2i)^3=-8i^3=-8(-i)=8i`, r`Check the easiest one: $i^3=i^2\cdot i=-i$. It works.`],
  ],
  watch: [
    { t: 'Giving only one root', why: 'A cube root of a nonzero complex number has three values.', bad: r`$z=\sqrt3+i$`, good: r`$z=\sqrt3+i,\ -\sqrt3+i,\ -2i$` },
    { t: 'Dividing before adding the full turn', why: r`Add $2\pi$ to the original angle first. Then divide everything by 3.`, bad: r`$\theta=\frac{\pi}{6}+2\pi$`, good: r`$\theta=\frac{\frac{\pi}{2}+2\pi}{3}=\frac{5\pi}{6}$` },
    { t: 'Dividing the length', why: 'The length needs a cube root. Only the angle is divided.', bad: r`$r=\frac83$`, good: r`$r=\sqrt[3]{8}=2$` },
  ],
  formulas: [['de-moivre', 'Why a power multiplies the angle.'], ['nth-roots', 'The general formula, and the even spacing.'], ['complex-multiplication', 'Why lengths multiply and angles add.'], ['polar-conversion', r`Changing between $a+bi$ and polar form.`]],
  checks: [() => { const [a, b] = [Math.sqrt(3), 1]; return [a ** 3 - 3 * a * b * b, 0]; }, () => { const [a, b] = [Math.sqrt(3), 1]; return [3 * a * a * b - b ** 3, 8]; }, () => { const [a, b] = [-Math.sqrt(3), 1]; return [3 * a * a * b - b ** 3, 8]; }, () => { const [a, b] = [-Math.sqrt(3), 1]; return [a ** 3 - 3 * a * b * b, 0]; }, () => [2 * Math.cos((5 * PI) / 6), -Math.sqrt(3)]],
};

const Sn = (n) => 4000 * (1 - 0.9 ** n);
const series = {
  slug: 'series-word-problem', name: 'Add up a series in a word problem', ch: [12],
  spot: ['The question asks for a total over many steps, not for one step.', 'Each step adds the same amount, or multiplies by the same number.', '“In total”, “altogether” or “forever” are common clues.'],
  idea: r`First decide how one term becomes the next. Adding the same number is arithmetic. Multiplying by the same number is geometric. Then decide if you need one term or a sum. Most mistakes come from choosing wrong here, not from the formula.`,
  plan: [
    ['Write out the first three terms', 'Do this even when it feels too easy.'],
    ['Subtract and divide neighbors', 'Same difference: arithmetic. Same ratio: geometric.'],
    ['One term or a total?', 'Read the question again.'],
    ['Count the terms', 'Be careful about whether the first one is number 0 or number 1.'],
    ['Forever? Check the ratio', r`An infinite geometric sum exists only if the ratio is between $-1$ and 1.`],
  ],
  ask: 'A pump removes 400 liters of water from a flooded basement in the first minute. As the water gets lower, each minute it removes 90% as much as the minute before. How much does it remove in 10 minutes? How much could it ever remove?',
  params: { n: [10, 1, 40, 1, 'n', 'ye'] },
  liveLabel: 'Total after n minutes',
  live: (p) => r`n=${p.n}\qquad S=${f(Sn(p.n))}\text{ liters}`,
  stretch: true, view: [-1.5, 42, -330, 4500],
  draw(g, p) {
    ax(g, { step: 5, stepY: 500, x: r`n\text{ (minutes)}`, y: r`\text{liters}` }); const e = g.on(6), c = g.on(3);
    for (let i = 1; i <= p.n; i++) { const prev = Sn(i - 1), t = 400 * 0.9 ** (i - 1); g.rect(i - 0.9, 0, 0.8, prev, { c: C.bl, fill: 0.3, w: 0, a: c }); g.rect(i - 0.9, prev * c, 0.8, t, { c: C.ye, fill: 0.75, w: 0 }); }
    g.dot([p.n - 0.5, Sn(p.n)], { c: C.wh, r: 6, a: c }); hline(g, 4000, 'S=4000', { c: C.re, a: e, dy: 17 });
  },
  steps: [
    [r`400,\quad400(0.9),\quad400(0.9)^2,\ \ldots`, r`Write the first few terms: 400, 360 and 324 liters. The differences are $-40$ and $-36$, which do not match. The ratios are both 0.9. So this is geometric, with first term 400 and ratio 0.9.`],
    [r`S=400+400(0.9)+400(0.9)^2+\cdots+400(0.9)^9`, r`“In 10 minutes” means the total. Let $S$ be the sum of the first 10 terms. The last exponent is 9, because minute 1 has exponent 0.`],
    [r`0.9S=400(0.9)+400(0.9)^2+\cdots+400(0.9)^{10}`, r`Multiply every term by the ratio. Almost all the terms are the same as in $S$, moved over by one.`],
    [r`S-0.9S=400-400(0.9)^{10}`, r`Subtract. Everything in the middle cancels. Only the first term of $S$ and the last term of $0.9S$ are left.`],
    [r`S=\frac{400\left(1-0.9^{10}\right)}{1-0.9}\approx2605.286\text{ liters}`, r`Factor and divide. This is the geometric sum formula. If you forget it, these three lines bring it back.`],
    [r`0.9^n\text{ gets closer and closer to }0`, r`Now for “ever”. With $n$ minutes, the formula has $0.9^n$ in it. Multiplying by 0.9 again and again shrinks it toward 0.`],
    [r`\frac{400}{1-0.9}=4000\text{ liters}`, r`So the total gets as close as you like to 4000 liters, but never goes past it. If the basement holds more than that, this pump will never empty it.`],
  ],
  watch: [
    { t: 'Finding one term instead of the total', why: r`$400(0.9)^9$ is only what the pump removes during minute 10.`, bad: r`$400(0.9)^9\approx154.968$ liters`, good: r`$\frac{400(1-0.9^{10})}{1-0.9}\approx2605.286$ liters` },
    { t: 'Being off by one', why: 'With 10 terms, the exponents go from 0 to 9. The formula for the sum uses 10.', bad: r`Last term $400(0.9)^{10}$`, good: r`Last term $400(0.9)^9$` },
    { t: 'Using the infinite sum when it does not exist', why: 'If the ratio is 1 or more, the terms do not shrink and the total grows without end.', bad: r`$3+6+12+\cdots=\frac{3}{1-2}=-3$`, good: 'The ratio is 2, so there is no infinite sum' },
  ],
  formulas: [['geometric-sum', 'The subtraction trick in general.'], ['infinite-geometric', 'When a sum that never ends has a total.'], ['arithmetic-sum', 'When each step adds the same amount.'], ['arithmetic-term', 'When you need one term and not the total.'], ['compound-interest', 'The same kind of growth, with money.']],
  checks: [() => [Sn(10), 2605.286], () => { let s = 0; for (let i = 0; i < 10; i++) s += 400 * 0.9 ** i; return [s, Sn(10)]; }, () => [400 * 0.9 ** 9, 154.968], () => [Sn(400), 4000]],
};

const Ft = (x) => 4 / x;
const tangent = {
  slug: 'tangent-line', name: 'Find the slope at a point and the tangent line', ch: [13],
  spot: ['The question asks for the slope of a curve at one point, or for a tangent line.', 'It may say “use the definition” or “use a limit”.'],
  idea: r`A line needs a point and a slope. The point is easy: put $x$ into the function. The slope comes from a limit: take a second point $h$ away, find the slope between them, and let $h$ shrink to 0.`,
  plan: [
    ['Find the point', r`Put the $x$ value into $f$.`],
    ['Write the difference quotient', r`$\frac{f(a+h)-f(a)}{h}$, where $a$ is the $x$ value.`],
    ['Simplify until h cancels', 'For a fraction, use a common denominator. For a root, use the conjugate.'],
    [r`Let $h$ go to 0`, 'This is the slope.'],
    ['Use point-slope form', r`$y-y_1=m(x-x_1)$`],
  ],
  ask: r`Find the equation of the line tangent to $f(x)=\frac4x$ at $x=2$.`,
  params: { h: [2, 0.01, 3, 0.01, 'h', 'ye'] },
  liveLabel: 'Shrink h and watch the slope',
  live: (p) => r`\text{slope}=\frac{-2}{2+${f(p.h)}}=${f(-2 / (2 + p.h))}`,
  view: [-0.9, 7.2, -0.9, 6],
  draw(g, p) {
    ax(g); const B = g.bounds, t = g.on(5), s = g.on(1), q = [2 + p.h, Ft(2 + p.h)], m = -2 / (2 + p.h);
    g.plot(Ft, 0.3, B[1], { c: C.wh, w: 5 }); g.label([0.9, Ft(0.9)], r`y=\tfrac4x`, { c: C.wh, at: 'w', dx: 14, dy: 6 });
    g.plot((x) => 2 + m * (x - 2), B[0], B[1], { c: C.ye, w: 4, a: s * (1 - 0.6 * t) }); g.plot((x) => 4 - x, B[0], B[1], { c: C.te, w: 5, a: t }); g.label([3.2, 0.8], 'y=-x+4', { c: C.te, at: 'e', dx: -12, dy: -6, a: t });
    g.seg([2, 2], [q[0], 2], { c: C.gy, w: 3, dash: 7, a: s * (1 - t) }); g.seg([q[0], 2], q, { c: C.gy, w: 3, dash: 7, a: s * (1 - t) }); g.label([2 + p.h / 2, 2], 'h', { c: C.ye, dx: 10, dy: 14, a: s * (1 - t) * (p.h > 0.3 ? 1 : 0) });
    g.dot([2, 2], { r: 9 }); g.label([2, 2], '(2,2)', { at: 'e', dx: -8, dy: -16 }); g.handle(q, (x) => { p.h = clamp(x - 2, 0.01, 3); }, { c: C.ye, a: s });
  },
  steps: [
    [r`f(2)=\frac42=2`, r`Start with the point. The line touches the curve at $(2,2)$. Now we need the slope there.`],
    [r`\frac{f(2+h)-f(2)}{h}=\frac{\frac{4}{2+h}-2}{h}`, r`Let $h$ be the horizontal distance to a second point on the curve. This is the slope between the two points.`],
    [r`=\frac{4-2(2+h)}{h(2+h)}`, r`Combine the top over the common denominator $2+h$. Dividing by $h$ puts $h$ on the bottom too.`],
    [r`=\frac{-2h}{h(2+h)}=\frac{-2}{2+h}`, r`The top is $4-4-2h=-2h$. Now $h$ cancels, which is what we were waiting for.`],
    [r`\lim_{h\to0}\frac{-2}{2+h}=\frac{-2}{2+0}=-1`, r`As the second point slides toward the first, the slope approaches $-1$. That is the slope of the curve at $x=2$.`],
    [r`y-2=-1(x-2)\quad\text{so}\quad\te{y=-x+4}`, r`Use the point $(2,2)$ and the slope $-1$. Check with the picture: the line goes down, and it touches the curve at $(2,2)$.`],
  ],
  watch: [
    { t: 'Stopping at the slope', why: 'The question asks for a line, so the answer is an equation.', bad: r`$-1$`, good: r`$y=-x+4$` },
    { t: r`Writing f(2 + h) as f(2) + h`, why: r`The $h$ goes in with the 2, wherever $x$ was.`, bad: r`$\frac42+h$`, good: r`$\frac{4}{2+h}$` },
    { t: 'Losing the parentheses', why: 'The minus sign applies to all of it.', bad: r`$4-2\cdot2+h$`, good: r`$4-2(2+h)$` },
    { t: 'Leaving out the limit', why: r`The fraction with $h$ in it is a slope between two points. It is $-1$ only in the limit.`, bad: r`$\frac{-2}{2+h}=-1$`, good: r`$\lim_{h\to0}\frac{-2}{2+h}=-1$` },
  ],
  formulas: [['difference-quotient', 'The slope at a point, in general.'], ['power-rule', r`A quick check for powers of $x$.`], ['average-rate-of-change', 'The slope between two points.']],
  checks: [() => { const h = Math.random() + 0.1; return [(Ft(2 + h) - Ft(2)) / h, -2 / (2 + h)]; }, () => [(Ft(2.00001) - 2) / 0.00001, -1], () => [4 - 2, Ft(2)]],
};

export default [conicForm, conicFrom, conicWord, motion, convert, graphPolar, polarMeet, roots, series, tangent];
