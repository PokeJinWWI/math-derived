// Problem types from chapters 1, 3, 4 and 5. Every problem here was written for this app: never copy the textbook's.
import { r, C, f, lerp, clamp } from '../../kit.js';
import { ax, vline, hline, hole, inset } from './draw.js';

const G = (x) => x * (36 - 2 * x);
const setUp = {
  slug: 'set-up-a-function', name: 'Set up a function from a word problem', ch: [1, 3],
  spot: ['The question says “write a function”, “express … in terms of …”, or asks for the largest or smallest value of something.', 'There are two or more unknown amounts, and a fixed total that ties them together.'],
  idea: r`You need two equations with two different jobs. One is for the amount you care about. The other is the fact that ties the unknowns together. Use the second one to remove an unknown from the first, and you have a function of one variable.`,
  plan: [
    ['Draw it and name the unknowns', 'Give every letter a meaning and a unit.'],
    ['Write a formula for what you want', 'It is fine if it has two unknowns at first.'],
    ['Find the fact that ties them together', 'Look for a number that stays the same: a total length, cost or volume.'],
    ['Substitute to leave one variable', 'Solve the fact for one letter and put it into the formula.'],
    ['State the domain', 'Lengths must be positive. That limits the input.'],
    ['Answer the question that was asked', 'With units, in a sentence.'],
  ],
  ask: 'A long metal sheet is 36 centimeters wide. Both sides are folded straight up by the same amount to make a rain gutter. Write a function for the area of the rectangular opening at the end, and find the fold that makes this area as large as possible.',
  params: { x: [5, 0.5, 17.5, 0.5, 'x', 'or'] },
  liveLabel: 'Fold the sheet',
  live: (p) => r`x=${f(p.x)}\text{ cm}\qquad A=${f(G(p.x))}\text{ cm}^2`,
  stretch: true, view: [-1, 22.5, -12, 178],
  draw(g, p) {
    const e = g.on(5), k = lerp(Math.min(g.w / 48, g.h / 30), Math.min(g.w / 110, g.h / 62), e), w = 36 - 2 * p.x, at = inset(g, [9, lerp(52, 22, e)], k), x = p.x;
    if (e > 0.01) {
      ax(g, { a: e, step: 2, stepY: 20, x: r`x\text{ (cm)}`, y: r`A\text{ (cm}^2)` });
      g.plot(G, 0, 18, { c: C.wh, w: 5, a: e, d: e }); g.seg([x, 0], [x, G(x)], { c: C.or, w: 2, dash: 6, a: e * 0.7 }); g.handle([x, G(x)], (u) => { p.x = clamp(u, 0.5, 17.5); }, { c: C.or, a: e });
      const top = g.on(6); g.dot([9, 162], { c: C.ye, r: 9, a: top }); g.label([9, 162], '(9,162)', { c: C.ye, dy: 20, a: top });
    }
    g.poly([at(-w / 2, 0), at(w / 2, 0), at(w / 2, x), at(-w / 2, x)], { c: C.bl, fill: 0.25, w: 0 });
    g.path([at(-w / 2, x), at(-w / 2, 0), at(w / 2, 0), at(w / 2, x)], { c: C.wh, w: 6 });
    const big = 1 - e; g.label(at(-w / 2, x / 2), 'x', { c: C.or, dx: -18, a: big }); g.label(at(w / 2, x / 2), 'x', { c: C.or, dx: 18, a: big });
    g.label(at(0, 0), g.on(2) > 0.5 ? '36-2x' : 'w', { c: C.te, dy: -20, a: big * (g.on(1)) }); g.label(at(0, x / 2), 'A', { c: C.bl, a: big * g.on(1) });
  },
  steps: [
    [r`x=\text{height of each side, in cm}`, r`Name the unknowns first. Let $x$ be the height folded up on each side, and let $A(x)$ be the area of the opening in square centimeters.`],
    [r`A=\text{height}\cdot\text{width}=x\,w`, r`The opening is a rectangle. Its width is the flat part that is left, so call that $w$. We now have two unknowns, which is one too many.`],
    [r`x+w+x=36\quad\text{so}\quad w=36-2x`, r`The fact that ties them together is the sheet: the two sides and the bottom use up all 36 centimeters.`],
    [r`A(x)=x(36-2x)`, r`Replace $w$. The area now depends on $x$ alone, so it is a function of $x$.`],
    [r`0<x<18`, r`Both lengths must be positive. $x>0$, and $36-2x>0$ gives $x<18$.`],
    [r`x(36-2x)=0\quad\text{at}\quad x=0\text{ and }x=18`, r`This is a parabola that opens down. It is symmetric, so its highest point is halfway between its zeros.`],
    [r`x=\frac{0+18}{2}=9\qquad A(9)=9\cdot18=162`, r`The middle is $x=9$. The sides are then 9 centimeters tall and the bottom is $36-18=18$ centimeters wide.`],
    [r`\text{Fold up 9 cm on each side. Area: }162\text{ cm}^2`, r`Check: $9+18+9=36$, so the whole sheet is used. Then answer in words, because the question asked for the fold and not just for $x$.`],
  ],
  watch: [
    { t: 'Starting without defining x', why: 'If you never say what the letter means, nobody can check the equation.', bad: r`$A=x(36-2x)$ as the first line`, good: r`Let $x$ be the height of each side in centimeters.` },
    { t: 'Forgetting that there are two sides', why: 'Label every edge in the drawing, then add them up.', bad: r`$w=36-x$`, good: r`$w=36-2x$` },
    { t: 'Leaving out the domain', why: 'The formula accepts any number. The metal sheet does not.', bad: r`$A(x)=x(36-2x)$, for all $x$`, good: r`$A(x)=x(36-2x)$, for $0<x<18$` },
  ],
  formulas: [['vertex-form', 'Finds the highest point of a parabola.'], ['quadratic-formula', 'Finds the zeros when it does not factor.'], ['average-rate-of-change', 'The other common way to describe a function from a story.']],
  checks: [() => [G(9), 162], () => { const x = Math.random() * 18; return [Math.max(G(x), 162), 162]; }, () => { const u = Math.random() * 9; return [G(9 - u), G(9 + u)]; }],
};

const V = (t) => (t * t) / 2 + 2, sumV = (n, right) => { const w = 4 / n; let s = 0; for (let i = 0; i < n; i++) s += w * V(w * (i + right)); return s; };
const areaUnder = {
  slug: 'area-under-a-curve', name: 'Estimate the area under a curve', ch: [3, 7, 13],
  spot: ['The question asks for the area between a graph and the horizontal axis.', 'You are given a rate, such as a speed, and asked for the total amount, such as a distance.', 'It mentions left or right endpoint rectangles.'],
  idea: r`For one short piece, amount equals rate times time. That is height times width: a rectangle. Add up the rectangles to estimate the total. Narrower rectangles waste less space, so the estimate gets better.`,
  plan: [
    ['Find the width of each rectangle', 'Divide the length of the interval by the number of rectangles.'],
    ['List the inputs', 'Left endpoints start at the beginning. Right endpoints start one width later.'],
    ['Find the heights', 'Put each input into the function.'],
    ['Add, then multiply by the width', 'The width is the same every time, so factor it out.'],
    ['Say if it is too high or too low', 'Look at whether the function goes up or down.'],
  ],
  ask: r`A cyclist speeds up so that the speed after $t$ seconds is $v(t)=\frac{t^2}{2}+2$ meters per second. Use 4 rectangles to estimate the distance traveled from $t=0$ to $t=4$.`,
  params: { n: [4, 1, 40, 1, 'n', 'ye'] },
  liveLabel: 'n is the number of rectangles',
  live: (p) => r`\bl{\text{left}}=${f(sumV(p.n, 0))}\qquad\or{\text{right}}=${f(sumV(p.n, 1))}`,
  stretch: true, view: [-0.35, 4.6, -0.9, 11],
  draw(g, p) {
    const w = 4 / p.n, L = g.on(2), Rr = g.on(4), thin = p.n > 16 ? 1 : 2.5;
    ax(g, { step: 1, stepY: 2, x: r`t\text{ (s)}`, y: r`v\text{ (m/s)}` });
    g.area(V, 0, 4, { c: C.te, fill: 0.16, a: 1 - L });
    for (let i = 0; i < p.n; i++) { const a = V(i * w), b = V((i + 1) * w); g.rect(i * w, a, w, b - a, { c: C.or, fill: 0.4, w: thin, a: Rr }); g.rect(i * w, 0, w, a * L, { c: C.bl, fill: 0.32, w: thin, a: g.on(1) }); }
    for (let i = 0; i <= p.n; i++) g.seg([i * w, 0], [i * w, V(i * w)], { c: C.bl, w: 2.5, dash: 6, a: g.during(1, 1) });
    g.plot(V, 0, 4, { c: C.wh, w: 5 });
    if (p.n <= 6) for (let i = 0; i < p.n; i++) g.dot([i * w, V(i * w)], { c: C.bl, r: 7, a: L });
    if (p.n <= 6) for (let i = 1; i <= p.n; i++) g.dot([i * w, V(i * w)], { c: C.or, r: 7, a: Rr });
  },
  steps: [
    [r`\text{distance}=\text{speed}\cdot\text{time}`, r`This works only when the speed is constant. Here it changes, so split the 4 seconds into short pieces and treat the speed as constant on each one. The total is the area under the graph.`],
    [r`\text{width}=\frac{4-0}{4}=1\text{ second}`, r`Divide the length of the interval by the number of rectangles.`],
    [r`\bl{v(0)=2,\quad v(1)=2.5,\quad v(2)=4,\quad v(3)=6.5}`, r`Left endpoints: each rectangle gets its height from the speed at the start of its second. There are 4 rectangles, so there are 4 heights. We do not use $v(4)$.`],
    [r`\text{left}=1(2+2.5+4+6.5)=15`, r`Add the heights and multiply by the width. Seconds times meters per second gives meters.`],
    [r`\text{right}=1(2.5+4+6.5+10)=23`, r`Right endpoints use the speed at the end of each second. Drop $v(0)$ and include $v(4)=10$.`],
    [r`15<\text{distance}<23`, r`The speed only goes up. So the left rectangles are always too short and the right ones always too tall. The true distance is between them.`],
    [r`\frac{15+23}{2}=19\text{ meters}`, r`The average of the two is a better estimate. Now slide $n$ up to 40 and watch the two totals close in on each other: 18.27 and 19.07.`],
  ],
  watch: [
    { t: 'Using one height too many', why: 'Four rectangles have five edges, but only four heights.', bad: r`$2+2.5+4+6.5+10$`, good: r`Left: $2+2.5+4+6.5$. Right: $2.5+4+6.5+10$.` },
    { t: 'Forgetting the width', why: 'It is easy to miss when the width is 1. With 8 rectangles the width here would be 0.5.', bad: 'Adding the heights only', good: r`$\text{width}\cdot(\text{sum of heights})$` },
    { t: 'Assuming left is always too low', why: 'That is true only when the function is increasing. If it is decreasing, left is too high.', bad: 'Left endpoints underestimate', good: 'The function is increasing, so left endpoints underestimate' },
    { t: 'Leaving out the units', why: 'The area is not in square units when the axes measure something else.', bad: '19', good: '19 meters' },
  ],
  formulas: [['arithmetic-sum', 'Adds the heights quickly when the graph is a line.'], ['sum-of-squares', 'Gives an exact total when the function has a square in it.'], ['limits-at-infinity', 'What happens as the number of rectangles grows.']],
  checks: [() => [sumV(4, 0), 15], () => [sumV(4, 1), 23], () => [sumV(40, 0), 18.27], () => [sumV(40, 1), 19.07]],
};

const Rf = (x) => (2 * (x + 1)) / (x + 3);
const rational = {
  slug: 'graph-a-rational-function', name: 'Graph a rational function', ch: [4],
  spot: ['The function is one polynomial divided by another.', 'The question asks for a graph, asymptotes, holes, a domain or end behavior.'],
  idea: r`A fraction does something special in three places: where the bottom is 0, where the top is 0, and far to the left and right. Find those, and the shape in between has very little choice left.`,
  plan: [
    ['Factor the top and the bottom', 'Everything else is read from the factors.'],
    ['Find the holes', 'A factor that cancels completely makes a hole.'],
    ['Find the vertical asymptotes', 'A factor still left on the bottom makes one.'],
    ['Find the end behavior', 'Compare the highest powers on the top and bottom.'],
    ['Find the intercepts', r`Set the top equal to 0 for $x$-intercepts. Put in $x=0$ for the $y$-intercept.`],
    ['Test a point on each side of each asymptote', 'This tells you if the graph goes up or down there.'],
  ],
  ask: r`Graph $f(x)=\frac{2x^2-2x-4}{x^2+x-6}$. Label every asymptote and hole.`,
  params: { x: [4, -8, 8, 0.1, 'x', 'or'] },
  liveLabel: 'Try a value of x',
  live: (p) => (Math.abs(p.x + 3) < 1e-6 || Math.abs(p.x - 2) < 1e-6 ? r`x=${f(p.x)}\text{ is not in the domain}` : r`f(${f(p.x)})=${f(Rf(p.x))}`),
  view: [-9, 8, -5, 9],
  draw(g, p) {
    ax(g); const B = g.bounds, q = g.on(7), h = g.on(2), v = g.on(3), H = g.on(4), i = g.on(5), s = g.on(6);
    vline(g, -3, 'x=-3', { a: v, left: true }); hline(g, 2, 'y=2', { a: H });
    g.plot(Rf, B[0], -3.001, { c: C.wh, w: 5, a: q }); g.plot(Rf, -2.999, B[1], { c: C.wh, w: 5, a: q });
    g.dot([-1, 0], { c: C.te, r: 8, a: i }); g.label([-1, 0], '(-1,0)', { c: C.te, at: 'e', dx: 2, dy: 17, size: 0.88, a: i }); g.dot([0, 2 / 3], { c: C.te, r: 8, a: i }); g.label([0, 2 / 3], r`(0,\tfrac23)`, { c: C.te, at: 'w', dx: 7, dy: -27, size: 0.88, a: i });
    g.dot([-4, 6], { c: C.pu, r: 8, a: s }); g.label([-4, 6], '(-4,6)', { c: C.pu, at: 'e', dx: -12, a: s }); g.dot([-2, -2], { c: C.pu, r: 8, a: s }); g.label([-2, -2], '(-2,-2)', { c: C.pu, at: 'w', dx: 12, a: s });
    if (Math.abs(p.x + 3) > 0.02 && Math.abs(Rf(p.x)) < 40) g.handle([p.x, Rf(p.x)], (x) => { p.x = clamp(x, -8, 8); }, { c: C.or, a: q });
    hole(g, [2, 1.2], { a: h, c: C.re }); g.label([2, 1.2], r`(2,\tfrac65)`, { c: C.re, dx: 4, dy: 36, a: h });
  },
  steps: [
    [r`f(x)=\frac{2x^2-2x-4}{x^2+x-6}`, r`Write the problem down, then draw axes with an even scale. We will add one feature at a time.`],
    [r`f(x)=\frac{2(x-2)(x+1)}{(x+3)(x-2)}`, r`Factor the top and the bottom completely. The bottom is 0 at $x=-3$ and at $x=2$, so neither one is in the domain.`],
    [r`f(x)=\frac{2(x+1)}{x+3},\quad x\ne2\qquad\re{\text{hole at }\left(2,\tfrac65\right)}`, r`The factor $x-2$ cancels, so the graph has a hole there. For its height, put $x=2$ into what is left: $\frac{2\cdot3}{5}=\frac65$.`],
    [r`x+3=0\quad\text{so}\quad\ye{x=-3}`, r`The factor $x+3$ stays on the bottom. Near $x=-3$ we divide by numbers close to 0, so the graph shoots up or down. Draw a dashed line with its equation.`],
    [r`\frac{2x^2}{x^2}=2\quad\text{so}\quad\ye{y=2}`, r`Far out, the highest powers decide everything. Both are $x^2$, so the graph levels off at the ratio of their coefficients.`],
    [r`\te{f(-1)=0\qquad f(0)=\tfrac{-4}{-6}=\tfrac23}`, r`The top is 0 at $x=-1$. It is also 0 at $x=2$, but that is the hole and not an intercept. Put in $x=0$ for the $y$-intercept.`],
    [r`\pu{f(-4)=6\qquad f(-2)=-2}`, r`Test one point on each side of the vertical asymptote. On the left the graph is above $y=2$, so it goes up. On the right it goes down.`],
    [r`\text{Domain: }x\ne-3,\ x\ne2`, r`Connect the points and follow the asymptotes. Draw the hole as an open circle.`],
  ],
  watch: [
    { t: 'Calling a hole an asymptote', why: 'The bottom is 0 in both cases. If the factor cancels completely, the graph is only missing one point.', bad: r`Vertical asymptotes: $x=-3$ and $x=2$`, good: r`Vertical asymptote: $x=-3$. Hole at $\left(2,\frac65\right)$` },
    { t: 'Canceling and forgetting the hole', why: r`The simpler formula works at $x=2$, but the original one does not.`, bad: r`$f(x)=\frac{2(x+1)}{x+3}$`, good: r`$f(x)=\frac{2(x+1)}{x+3}$, $x\ne2$` },
    { t: 'Labeling an asymptote with a number', why: 'An asymptote is a line, so it needs an equation.', bad: 'Horizontal asymptote: 2', good: r`Horizontal asymptote: $y=2$` },
  ],
  formulas: [['asymptotes', 'Why the highest powers decide the end behavior.'], ['limits-at-infinity', 'The exact meaning of leveling off.'], ['quadratic-formula', 'Finds zeros when a part does not factor.']],
  checks: [() => { const x = Math.random() * 10 + 2.1; return [(2 * x * x - 2 * x - 4) / (x * x + x - 6), Rf(x)]; }, () => [Rf(2), 6 / 5], () => [Rf(-4), 6], () => [Rf(-2), -2], () => [Rf(0), 2 / 3], () => [Rf(1e7), 2]],
};

const P1 = (x) => (x + 2) * (x * x - 2 * x + 5);
const fromRoots = {
  slug: 'polynomial-from-roots', name: 'Write a polynomial from its roots', ch: [4],
  spot: ['You are given zeros, roots or a graph, and asked for the equation.', 'You are also given one more point on the graph.', 'One of the roots may be a complex number.'],
  idea: r`Every root gives a factor: if $r$ is a root, then $x-r$ is a factor. The roots fix where the graph crosses, but not how tall it is. One extra point fixes the height.`,
  plan: [
    ['List all the roots', r`With real coefficients, $a+bi$ always comes with $a-bi$.`],
    ['Turn each root into a factor', 'If the graph touches the axis and turns back, use that factor an even number of times.'],
    ['Put a number a in front', 'Without it you only have one of many possible answers.'],
    ['Multiply complex factors first', 'The imaginary parts cancel.'],
    ['Use the extra point to find a', 'Then check that a root still gives 0.'],
  ],
  ask: r`A polynomial of degree 3 has real coefficients. Two of its roots are $-2$ and $1+2i$, and its graph passes through $(1,6)$. Find its equation.`,
  params: { a: [1, -1, 1.5, 0.1, 'a', 'pu'] },
  liveLabel: 'Change a until the graph goes through (1, 6)',
  live: (p) => r`p(1)=${f(p.a)}\cdot3\cdot4=${f(p.a * 12)}`,
  stretch: true, view: [-3.4, 3.2, -9, 19],
  draw(g, p) {
    ax(g, { stepY: 2 }); const s = g.on(2), done = g.on(5), a = lerp(p.a, 0.5, done);
    if (done < 0.5) for (const k of [-0.5, 0.25, 1, 1.5]) g.plot((x) => k * P1(x), -3.6, 3.4, { c: C.gy, w: 2, a: 0.4 * s * (1 - done) });
    g.plot((x) => a * P1(x), -3.6, 3.4, { c: C.wh, w: 5, a: s });
    g.dot([-2, 0], { c: C.te, r: 9 }); g.label([-2, 0], '-2', { c: C.te, dx: -14, dy: 18 }); g.dot([1, 6], { c: C.ye, r: 9 }); g.label([1, 6], '(1,6)', { c: C.ye, at: 'w', dx: 13, dy: -6 });
  },
  steps: [
    [r`\text{roots: }-2,\quad1+2i,\quad1-2i`, r`Degree 3 means three roots, counted with repeats. The coefficients are real, so $1+2i$ must come with $1-2i$. The graph crosses the $x$-axis only at $-2$. Complex roots do not show on it.`],
    [r`\big(x+2\big)\big(x-(1+2i)\big)\big(x-(1-2i)\big)`, r`Each root $r$ gives a factor $x-r$. For $-2$ that is $x-(-2)=x+2$.`],
    [r`p(x)=\pu{a}(x+2)\big(x-(1+2i)\big)\big(x-(1-2i)\big)`, r`Let $a$ be the leading coefficient. Every value of $a$ except 0 gives the same roots, so there is a whole family of graphs.`],
    [r`\big((x-1)-2i\big)\big((x-1)+2i\big)=(x-1)^2-(2i)^2`, r`Group each complex factor as $(x-1)$ minus or plus $2i$. This is the difference of squares template: $(A-B)(A+B)=A^2-B^2$.`],
    [r`(x-1)^2+4=x^2-2x+5`, r`Since $i^2=-1$, we get $-(2i)^2=+4$. The imaginary parts are gone, as they should be.`],
    [r`6=\pu{a}(1+2)(1-2+5)=12\pu{a}\quad\text{so}\quad\pu{a=\tfrac12}`, r`Now use the point. Put $x=1$ and $p(1)=6$ into $p(x)=a(x+2)(x^2-2x+5)$, and solve for $a$.`],
    [r`p(x)=\tfrac12(x+2)(x^2-2x+5)=\tfrac12x^3+\tfrac12x+5`, r`Multiply out if the question asks for standard form. The $x^2$ terms cancel.`],
    [r`p(-2)=-4-1+5=0\qquad p(1)=\tfrac12+\tfrac12+5=6`, r`Check one root and the given point in the final answer. Both work.`],
  ],
  watch: [
    { t: 'Leaving out a', why: 'The roots alone do not decide the height of the graph.', bad: r`$p(x)=(x+2)(x^2-2x+5)$, so $p(1)=12$`, good: r`$p(x)=\frac12(x+2)(x^2-2x+5)$, so $p(1)=6$` },
    { t: 'Forgetting the other complex root', why: 'With real coefficients, complex roots come in pairs.', bad: r`$(x+2)(x-(1+2i))$`, good: r`$(x+2)(x-(1+2i))(x-(1-2i))$` },
    { t: 'Getting the sign of a factor wrong', why: r`The factor must be 0 when you put the root in.`, bad: r`Root $-2$, factor $x-2$`, good: r`Root $-2$, factor $x+2$` },
  ],
  formulas: [['remainder-factor-theorem', 'Why a root gives a factor.'], ['vieta', 'A quick check: the sum and product of the roots.'], ['rational-root-theorem', 'The reverse problem: finding roots from the equation.'], ['quadratic-formula', r`Gives back $1\pm2i$ from $x^2-2x+5$.`]],
  checks: [() => { const x = Math.random() * 4 - 2; return [P1(x) / 2, x ** 3 / 2 + x / 2 + 5]; }, () => [P1(1) / 2, 6], () => [P1(-2), 0]],
};

const I1 = (x) => 6 / (x - 1);
const inequality = {
  slug: 'solve-an-inequality', name: 'Solve a polynomial or rational inequality', ch: [4],
  spot: [r`There is a $<$, $>$, $\le$ or $\ge$ with a variable that is squared, cubed or on the bottom of a fraction.`, 'The answer will be one or more intervals, not a few numbers.'],
  idea: r`A fraction or polynomial can change sign only where it is 0 or undefined. Find those places. They cut the number line into pieces, and inside each piece the sign never changes. So one test number settles the whole piece.`,
  plan: [
    ['Get 0 on one side', 'Then the question is only about the sign.'],
    ['Combine into one fraction and factor', 'Do not multiply both sides by something with a variable in it.'],
    ['Find where the top or bottom is 0', 'Mark these on a number line.'],
    ['Test one number in each piece', 'You need only the sign, not the value.'],
    ['Decide about the endpoints', 'Never include a number that makes the bottom 0.'],
  ],
  ask: r`Solve $x\ge\frac{6}{x-1}$.`,
  params: { x: [2, -5, 6, 0.1, 'x', 'or'] },
  liveLabel: 'Try a value of x. Is the left side at least as big?',
  live: (p) => (Math.abs(p.x - 1) < 1e-6 ? r`x=1\text{ makes the bottom }0` : r`\bl{x}=${f(p.x)}\qquad\te{\tfrac{6}{x-1}}=${f(I1(p.x))}`),
  view: [-5.6, 6.6, -5, 6],
  draw(g, p) {
    ax(g); const B = g.bounds, m = g.on(3), t = g.on(4), s = g.on(5);
    g.plot((x) => x, B[0], B[1], { c: C.bl, w: 4 }); g.plot(I1, B[0], 0.999, { c: C.te, w: 4 }); g.plot(I1, 1.001, B[1], { c: C.te, w: 4 });
    g.label([5, 5], 'y=x', { c: C.bl, at: 'e', dx: -12, dy: 4 }); g.label([-4.6, I1(-4.6)], r`y=\tfrac{6}{x-1}`, { c: C.te, dy: -22 });
    vline(g, 1, 'x=1', { a: 0.9, at: -3.6 });
    g.seg([-2, 0], [1, 0], { c: C.or, w: 9, a: s }); g.seg([3, 0], [B[1], 0], { c: C.or, w: 9, a: s });
    for (const x of [-2, 3]) { g.seg([x, 0], [x, x], { c: C.or, w: 2, dash: 6, a: m }); g.dot([x, x], { c: C.or, r: 7, a: m }); g.dot([x, 0], { c: C.or, r: 9, a: m }); }
    hole(g, [1, 0], { a: m });
    [[-3.6, '-', C.re], [-0.6, '+', C.te], [2, '-', C.re], [4.6, '+', C.te]].forEach(([x, k, c]) => g.label([x, 0], k, { c, dy: 24, size: 1.7, a: t }));
    g.seg([p.x, B[2]], [p.x, B[3]], { c: C.wh, w: 1.5, a: 0.5 }); g.dot([p.x, p.x], { c: C.bl, r: 6 }); if (Math.abs(p.x - 1) > 0.05) g.dot([p.x, I1(p.x)], { c: C.te, r: 6 });
    g.handle([p.x, B[2] + 0.5], (x) => { p.x = clamp(x, -5, 6); }, { c: C.wh });
  },
  steps: [
    [r`x\ge\frac{6}{x-1}`, r`We want every $x$ where the line is at or above the curve. The bottom cannot be 0, so $x\ne1$.`],
    [r`x-\frac{6}{x-1}\ge0`, r`Subtract instead of multiplying by $x-1$. That expression could be negative, and multiplying by a negative flips the inequality.`],
    [r`\frac{x(x-1)-6}{x-1}=\frac{x^2-x-6}{x-1}=\frac{(x-3)(x+2)}{x-1}\ge0`, r`Use a common denominator, combine and factor. Now we need the sign of a single fraction.`],
    [r`x=3,\quad x=-2,\quad x=1`, r`The top is 0 at 3 and $-2$. The bottom is 0 at 1. These are the only places where the sign can change.`],
    [r`\begin{array}{c|cccc}x&-3&0&2&4\\\hline\text{sign}&-&+&-&+\end{array}`, r`Test one number in each of the four pieces. For example, at $x=0$ the signs are $\frac{(-)(+)}{(-)}$, which is positive.`],
    [r`-2\le x<1\quad\text{or}\quad x\ge3`, r`Keep the positive pieces. Include $-2$ and 3, because the fraction equals 0 there and $\ge$ allows it. Leave out 1, because the fraction is undefined there.`],
    [r`x=0:\ 0\ge-6\qquad x=2:\ 2\ge6\text{ is false}`, r`Check in the original. A number from the answer works, and a number from outside it does not.`],
  ],
  watch: [
    { t: 'Multiplying by an expression with x', why: 'You do not know if it is positive or negative, so you do not know if the inequality flips.', bad: r`$x(x-1)\ge6$`, good: r`$x-\frac{6}{x-1}\ge0$` },
    { t: 'Including a zero of the bottom', why: r`The fraction is undefined there, even with $\ge$.`, bad: r`$-2\le x\le1$`, good: r`$-2\le x<1$` },
    { t: 'Writing two pieces as one', why: r`$x$ cannot be in both pieces at once.`, bad: r`$3\le x<1$`, good: r`$-2\le x<1$ or $x\ge3$` },
  ],
  formulas: [['quadratic-formula', 'Finds the places where the sign can change.'], ['asymptotes', 'The sign can also change across a vertical asymptote.'], ['remainder-factor-theorem', 'Helps factor a cubic on top.']],
  checks: [() => { const x = Math.random() * 10 + 1.1; return [x - I1(x), ((x - 3) * (x + 2)) / (x - 1)]; }, () => { const x = Math.random() * 14 - 7, ok = (x >= -2 && x < 1) || x >= 3; return [+(x >= I1(x)), +ok]; }],
};

const E1 = (t) => 1280 * 0.75 ** t;
const expModel = {
  slug: 'exponential-model', name: 'Write an exponential model from two values', ch: [5],
  spot: ['Something is multiplied by the same number in every equal time step: value, population, medicine, temperature difference.', 'You are given two amounts at two times.', 'You are asked when it reaches a certain amount. That part needs a logarithm.'],
  idea: r`In $y=a\cdot b^t$, dividing one value by another cancels $a$ and leaves only the multiplier. So divide first to find $b$. After that, $a$ is easy.`,
  plan: [
    ['Define the variables', 'Say what time 0 means.'],
    ['Write both facts as equations', r`Put each pair into $y=a\cdot b^t$.`],
    ['Divide the equations', r`$a$ cancels, and $b$ is what is left.`],
    ['Go back for a', 'Use either fact.'],
    ['Use a logarithm if the time is unknown', 'It brings the exponent down.'],
  ],
  ask: 'An electric scooter loses the same percent of its value every year. It is worth 720 dollars after 2 years and 405 dollars after 4 years. Write a function for its value. When will it be worth 100 dollars?',
  params: { t: [0, 0, 10, 0.1, 't', 'or'] },
  liveLabel: 'Move through time',
  live: (p) => r`t=${f(p.t)}\text{ years}\qquad V=${f(E1(p.t))}\text{ dollars}`,
  stretch: true, view: [-0.7, 10.8, -260, 1420],
  draw(g, p) {
    ax(g, { step: 1, stepY: 200, x: r`t\text{ (years)}`, y: r`V\text{ (dollars)}`, nameY: -34 }); const c = g.on(5), a0 = g.on(4), e = g.on(6), T = 8.862;
    g.arrow([2, 720], [4, 720], { c: C.te, w: 3, a: g.during(2, 3) }); g.arrow([4, 720], [4, 440], { c: C.te, w: 3, a: g.during(2, 3) }); g.label([4, 600], r`\times b^2`, { c: C.te, at: 'w', dx: 10, a: g.during(2, 3) });
    g.plot(E1, 0, 10.8, { c: C.wh, w: 5, a: c, d: c });
    hline(g, 100, 'V=100', { c: C.pu, a: e, dy: 15 }); g.seg([T, 0], [T, 100], { c: C.pu, w: 3, a: e }); g.dot([T, 100], { c: C.pu, r: 8, a: e });
    g.dot([0, 1280], { c: C.te, r: 9, a: a0 }); g.label([0, 1280], '(0,1280)', { c: C.te, at: 'w', dx: 14, a: a0 });
    for (const [x, y] of [[2, 720], [4, 405]]) { g.dot([x, y], { c: C.ye, r: 9 }); g.label([x, y], `(${x},${y})`, { c: C.ye, at: 'w', dx: 8, dy: 17 }); }
    g.handle([p.t, E1(p.t)], (x) => { p.t = clamp(x, 0, 10); }, { c: C.or, a: c });
  },
  steps: [
    [r`V(t)=a\cdot b^t`, r`Let $t$ be the time in years since the scooter was new, and $V(t)$ its value in dollars. Losing the same percent each year means multiplying by the same number $b$. The starting value is $a$.`],
    [r`720=a\cdot b^2\qquad405=a\cdot b^4`, r`Each sentence gives one equation. There are two unknowns and two equations.`],
    [r`\frac{405}{720}=\frac{a\cdot b^4}{a\cdot b^2}=b^2`, r`Divide the later fact by the earlier one. The $a$ cancels. The 2 in $b^2$ is the number of years between them.`],
    [r`b^2=0.5625\quad\text{so}\quad\te{b=0.75}`, r`A multiplier here must be positive, so take only the positive square root. The scooter keeps 75% of its value each year, which means it loses 25%.`],
    [r`a=\frac{720}{0.75^2}=\te{1280}`, r`Go back to either equation to find $a$. This is the price when new: 1280 dollars.`],
    [r`V(t)=1280(0.75)^t`, r`Check it with the fact we did not just use: $1280(0.75)^4=405$.`],
    [r`100=1280(0.75)^t\quad\text{so}\quad0.75^t=\frac{100}{1280}`, r`For “when”, the output is known and $t$ is not. Get the power alone before you take a logarithm.`],
    [r`t=\frac{\ln\left(\frac{100}{1280}\right)}{\ln0.75}\approx8.862\text{ years}`, r`Take $\ln$ of both sides. The power rule brings $t$ down, and then you divide. Type the exact fraction so that you round only once.`],
  ],
  watch: [
    { t: 'Subtracting to find the change', why: 'A constant difference is linear. A constant percent is a ratio, so divide.', bad: r`$\frac{405-720}{2}$ per year`, good: r`$b^2=\frac{405}{720}$` },
    { t: 'Mixing up the percent lost and the multiplier', why: 'If 25% is lost, 75% stays.', bad: r`$1280(0.25)^t$`, good: r`$1280(0.75)^t$` },
    { t: 'Multiplying a by b', why: 'The exponent belongs only to $b$.', bad: r`$1280(0.75)^t=960^t$`, good: r`$\frac{100}{1280}=(0.75)^t$` },
    { t: 'Rounding before the last step', why: r`With $\frac{100}{1280}\approx0.08$ the answer becomes 8.780.`, bad: r`$\frac{\ln0.08}{\ln0.75}\approx8.780$`, good: r`$\frac{\ln\left(\frac{100}{1280}\right)}{\ln0.75}\approx8.862$` },
  ],
  formulas: [['log-power-rule', 'Brings the unknown exponent down.'], ['change-of-base', r`Why dividing by $\ln0.75$ gives the exponent.`], ['compound-interest', 'The same idea with a percent that is added.'], ['continuous-growth', r`The version that uses $e$.`]],
  checks: [() => [E1(2), 720], () => [E1(4), 405], () => [Math.log(100 / 1280) / Math.log(0.75), 8.862], () => [Math.log(0.08) / Math.log(0.75), 8.78]],
};

const Lg = (x) => Math.log2(x) + Math.log2(x - 6);
const logEquation = {
  slug: 'solve-a-log-equation', name: 'Solve a logarithm equation', ch: [5],
  spot: ['The unknown is inside a logarithm.', 'There may be two logarithms added or subtracted.', 'If the unknown is in an exponent instead, take a logarithm of both sides.'],
  idea: r`A logarithm is an exponent. So squeeze the logarithms into one, then rewrite it as a power. The logarithm disappears and ordinary algebra is left. But combining them can let in false answers, so you must check.`,
  plan: [
    ['Find the domain', 'The inside of every logarithm must be positive.'],
    ['Combine into one logarithm', 'Adding means multiply the insides. Subtracting means divide.'],
    ['Rewrite as a power', r`$\log_b M=k$ means $b^k=M$.`],
    ['Solve what is left', 'Often a quadratic.'],
    ['Check each answer in the domain', 'Reject any that does not fit, and say why.'],
  ],
  ask: r`Solve $\log_2x+\log_2(x-6)=4$.`,
  params: { x: [7, 6.1, 12, 0.1, 'x', 'or'] },
  liveLabel: 'Try a value of x. Is the left side 4?',
  live: (p) => r`\log_2(${f(p.x)})+\log_2(${f(p.x - 6)})=${f(Lg(p.x))}`,
  view: [-3.4, 12.6, -4.6, 7],
  draw(g, p) {
    ax(g); const B = g.bounds, d = g.on(1), s = g.on(5), k = g.on(6);
    g.rect(B[0], B[2], 6 - B[0], B[3] - B[2], { c: C.re, fill: 0.1, w: 0, a: d }); vline(g, 6, 'x=6', { a: d });
    g.plot(Lg, 6.002, B[1], { c: C.wh, w: 5 }); hline(g, 4, 'y=4', { c: C.te, dy: 16, at: -3 });
    g.label([10.4, Lg(10.4)], r`y=\log_2x+\log_2(x-6)`, { c: C.wh, at: 'e', dx: 24, dy: 24 });
    g.dot([-2, 0], { c: C.re, r: 9, a: s }); g.label([-2, 0], 'x=-2', { c: C.re, dy: 22, a: s }); g.text([-2, 0], 'not in the domain', { c: C.re, at: 'w', dx: -14, dy: -32, size: 0.85, a: k });
    g.seg([8, 0], [8, 4], { c: C.ye, w: 3, dash: 7, a: s }); g.dot([8, 4], { c: C.ye, r: 9, a: s }); g.label([8, 0], 'x=8', { c: C.ye, at: 'w', dx: 8, dy: 18, a: s });
    g.handle([p.x, Lg(p.x)], (x) => { p.x = clamp(x, 6.1, 12); }, { c: C.or, a: 1 - s });
  },
  steps: [
    [r`\log_2x+\log_2(x-6)=4`, r`Write the problem down. On the graph, we want the place where the curve reaches a height of 4.`],
    [r`x>0\text{ and }x-6>0\quad\text{so}\quad x>6`, r`Before any algebra, find the domain. You cannot take the logarithm of 0 or a negative number. Both conditions must hold, so $x>6$.`],
    [r`\log_2\big(x(x-6)\big)=4`, r`Same base, added together: the product rule turns them into one logarithm.`],
    [r`x(x-6)=2^4=16`, r`Read it as a question: 2 to what power gives $x(x-6)$? The answer is 4. So $x(x-6)$ is $2^4$.`],
    [r`x^2-6x-16=0`, r`Multiply out and get 0 on one side.`],
    [r`(x-8)(x+2)=0\quad\text{so}\quad x=8\text{ or }x=-2`, r`Factor and set each factor equal to 0.`],
    [r`x=8`, r`$-2$ is not greater than 6, so reject it: $\log_2(-2)$ is not a real number. For 8, check $\log_28+\log_22=3+1=4$.`],
  ],
  watch: [
    { t: 'Keeping an answer outside the domain', why: r`Both numbers solve $x(x-6)=16$, but only one solves the original equation.`, bad: r`$x=8$ or $x=-2$`, good: r`$x=8$. Reject $x=-2$, because $\log_2(-2)$ is undefined.` },
    { t: 'Adding the insides', why: 'Logarithms are exponents, and adding exponents multiplies the numbers.', bad: r`$\log_2(x+x-6)$`, good: r`$\log_2\big(x(x-6)\big)$` },
    { t: 'Splitting a logarithm of a difference', why: r`There is no rule for $\log_2(x-6)$.`, bad: r`$\log_2(x-6)=\log_2x-\log_26$`, good: r`Leave $\log_2(x-6)$ as it is` },
  ],
  formulas: [['log-product-rule', 'Turns two added logarithms into one.'], ['log-quotient-rule', 'Use it when they are subtracted.'], ['log-power-rule', 'Use it when there is a number in front.'], ['inverse-functions', 'Why a logarithm can be rewritten as a power.']],
  checks: [() => [Lg(8), 4], () => { const x = 6.1 + Math.random() * 6; return [2 ** Lg(x), x * (x - 6)]; }],
};

export default [setUp, areaUnder, rational, fromRoots, inequality, expModel, logEquation];
