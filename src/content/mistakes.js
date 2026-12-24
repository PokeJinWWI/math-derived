// Common ways to lose points, from grading real homework. $...$ is math, `KEY` is a calculator key.
import { C, r } from '../kit.js';
export const groups = [
  { id: 'graphs', name: 'Graphs', intro: 'A graph is part of your answer. Someone else must be able to read every value from it.', tips: [
    { t: 'Label both axes', why: 'Write the variable at the positive end of each axis. In a word problem, add what it measures and the units.', bad: 'Two bare lines crossing', good: '$x$ at the right end, $y$ at the top. For a word problem: $t$ (seconds), $h$ (meters).', slugs: ['average-rate-of-change', 'transformations', 'quadratic-formula', 'vertex-form', 'continuous-growth', 'sinusoids', 'projectile-motion'] },
    { t: 'Put x on the right and y on top', why: 'The letter marks the positive direction. It is not just a name for the line. If $x$ is on the left, positive numbers go left and the whole graph must be flipped to match. Keep the standard position and this never comes up.', bad: '$y$ at the bottom, but the graph drawn as usual', good: '$y$ at the top and $x$ on the right, with arrows pointing that way', slugs: ['transformations', 'even-odd-symmetry', 'vertex-form'] },
    { t: 'Mark a scale, and keep it even', why: 'Number the tick marks. Equal spaces must stand for equal amounts along the same axis. The two axes may use different scales if you label both.', bad: 'Ticks at 1, 2, 5, 10, equally spaced', good: 'Ticks at 2, 4, 6, 8, equally spaced', slugs: ['transformations', 'quadratic-formula', 'remainder-factor-theorem', 'sinusoids', 'continuous-growth', 'polar-roses'] },
    { t: 'Draw each asymptote as a dashed line with its equation', why: 'An asymptote is a line, so its label is an equation, not a number. Do this for horizontal, vertical and slanted ones, even when the asymptote is an axis.', bad: 'A gap in the graph, or the label “2”', good: 'A dashed line labeled $y=2$, and another labeled $x=1$', slugs: ['asymptotes', 'hyperbola', 'limits-at-infinity'] },
  ] },
  { id: 'writing', name: 'Writing a solution', intro: 'The reader should never have to guess what you meant.', tips: [
    { t: 'Define every variable you make up', why: 'If the problem asks for the length $AB$ and you call it $x$, say so before you use it. Then answer the question that was asked, using its own name.', bad: '$x^2=5^2+12^2$, so $x=13$', good: 'Let $x=AB$. Then $x^2=5^2+12^2$, so $x=13$ and $AB=13$.', slugs: ['law-of-sines', 'law-of-cosines', 'triangle-area', 'herons-formula', 'ambiguous-case', 'arc-length', 'projectile-motion'] },
    { t: 'Give rounded answers to three decimal places', why: 'This is the AP standard. Zeros at the end count: they show how precise your answer is. An exact answer such as $\\frac32$ or $\\sqrt5$ needs no rounding, and is usually better.', bad: '$1.5001\\approx1.5$', good: '$1.5001\\approx1.500$', slugs: ['law-of-sines', 'law-of-cosines', 'compound-interest', 'continuous-growth', 'change-of-base', 'sector-area', 'herons-formula'] },
    { t: 'Round once, at the end', why: 'Rounding in the middle can change the third decimal place of the answer. Store the full value, or use Ans.', bad: '$\\sqrt5\\approx2.2$, so $10\\sqrt5\\approx22$', good: '$10\\sqrt5\\approx22.361$', slugs: ['law-of-sines', 'law-of-cosines', 'herons-formula', 'change-of-base'] },
    { t: 'Use only notation you can explain', why: 'The point is to show why something works. Symbols or shortcuts from a later course hide the reasoning, even when they are correct. Plain words are better: “so”, “means”, “for every $x$”.', bad: 'A rule from calculus or the internet with no reason given', good: 'A step from class, with a short reason' },
  ] },
  { id: 'symbols', name: 'Small symbols that matter', intro: 'Also easy to miss when you check your work.', tips: [
    { t: 'Use = only when it is exact', why: 'Once you round, write $\\approx$.', bad: '$\\sqrt5=2.236$', good: '$\\sqrt5\\approx2.236$', slugs: ['quadratic-formula', 'vector-magnitude', 'special-angles', 'nth-roots'] },
    { t: 'A trig function needs its angle', why: 'Sine alone is not a number. It has to be the sine of something.', bad: '$\\sin^2+\\cos^2=1$', good: '$\\sin^2\\theta+\\cos^2\\theta=1$', slugs: ['pythagorean-identities', 'quotient-reciprocal', 'sum-difference', 'double-angle', 'half-angle'] },
    { t: 'Keep writing the limit until you take it', why: 'The limit sign stays on every line until you substitute. After that it is gone.', bad: '$\\lim_{x\\to2}(x+3)=x+3=5$', good: '$\\lim_{x\\to2}(x+3)=2+3=5$', slugs: ['limits-at-infinity', 'sin-x-over-x', 'difference-quotient', 'power-rule', 'infinite-geometric'] },
    { t: 'Do not copy calculator notation', why: 'Write the mathematics, then the result.', bad: 'nCr(5,2) = 10', good: '$\\binom52=10$', slugs: ['binomial-theorem', 'change-of-base'] },
  ] },
];
export const mistakesFor = (slug) => groups.flatMap((g) => g.tips.filter((t) => t.slugs?.includes(slug)));

const off = [0, 0, 1, 1];
/** A rational graph that starts with everything missing. Each button adds one thing a grader looks for. */
export const graded = {
  params: { labels: off, scale: off, asym: off }, view: [-5.6, 7.6, -4.6, 8.6],
  buttons: [['labels', 'Label the axes'], ['scale', 'Add a scale'], ['asym', 'Draw the asymptotes']],
  status: (p) => { const m = [!p.labels && 'axis labels', !p.scale && 'a scale', !p.asym && 'dashed asymptotes with equations'].filter(Boolean); return m.length ? `Missing: ${m.join(', ')}.` : 'Nothing to mark off.'; },
  draw(g, p) {
    const B = g.bounds, F = (x) => (2 * x + 1) / (x - 1);
    if (p.labels) g.axes({ grid: !!p.scale, nums: !!p.scale }); else { g.axes({ grid: !!p.scale, nums: !!p.scale, x: '', y: '', head: 0 }); }
    g.plot(F, B[0], 0.999, { c: C.wh, w: 5 }); g.plot(F, 1.001, B[1], { c: C.wh, w: 5 });
    g.label([3.1, 4.4], r`y=\tfrac{2x+1}{x-1}`, { c: C.wh, at: 'w', dx: 6, dy: 14 });
    if (p.asym) { g.seg([B[0], 2], [B[1], 2], { c: C.gy, w: 3, dash: 10 }); g.seg([1, B[2]], [1, B[3]], { c: C.gy, w: 3, dash: 10 }); g.label([-4.6, 2], 'y=2', { c: C.gy, dy: 18 }); g.label([1, -3.9], 'x=1', { c: C.gy, at: 'w', dx: 10 }); }
  },
};
/** Moving an axis letter to the other end reverses that axis, and the point has to move with it. */
export const direction = {
  params: { sx: off, sy: off }, view: [-5.2, 5.2, -4, 4],
  buttons: [['sx', 'Put x on the left'], ['sy', 'Put y at the bottom']],
  status: (p) => (p.sx || p.sy ? `For these labels, (3, 2) has to go here: ${p.sx ? '3 to the left' : '3 to the right'}, ${p.sy ? '2 down' : '2 up'}. Plotting it in the usual spot would be wrong.` : 'Standard axes. (3, 2) is 3 to the right and 2 up.'),
  draw(g, p) {
    const X = p.sx ? -1 : 1, Y = p.sy ? -1 : 1, P = [3 * X, 2 * Y];
    for (let i = -5; i <= 5; i++) { g.seg([i, -4], [i, 4], { c: C.dk, w: 1, a: 0.6 }); if (i) g.label([i, 0], `${i * X}`, { c: C.gy, dy: -14, size: 0.75, a: Math.abs(i) < 5 ? 1 : 0 }); }
    for (let i = -4; i <= 4; i++) { g.seg([-6, i], [6, i], { c: C.dk, w: 1, a: 0.6 }); if (i) g.label([0, i], `${i * Y}`, { c: C.gy, dx: -15, size: 0.75, a: Math.abs(i) < 4 ? 1 : 0 }); }
    g.arrow([-4.8 * X, 0], [4.8 * X, 0], { c: p.sx ? C.re : C.gy, w: 3 }); g.arrow([0, -3.7 * Y], [0, 3.7 * Y], { c: p.sy ? C.re : C.gy, w: 3 });
    g.label([4.8 * X, 0], 'x', { c: p.sx ? C.re : C.wh, dy: 20, size: 1.3 }); g.label([0, 3.6 * Y], 'y', { c: p.sy ? C.re : C.wh, dx: 20, size: 1.3 });
    if (p.sx || p.sy) { g.circle([3, 2], 0.14, { c: C.gy, w: 2 }); g.text([3, 2], 'usual spot', { c: C.gy, dy: 20, size: 0.8 }); }
    g.seg([P[0], 0], P, { c: C.ye, w: 3, dash: 7 }); g.seg([0, P[1]], P, { c: C.ye, w: 3, dash: 7 }); g.dot(P, { c: C.ye, r: 9 }); g.label(P, '(3,2)', { c: C.ye, dy: 20 * Y });
  },
};
/** From the class's 5-point homework rubric. */
export const turnIn = ['Every problem is done, and they are in order', 'Each problem is written down before its solution', 'The work is in pencil, with every step shown', 'Answers are checked and corrected in red pen', 'All resource pages are attached'];
export const codes = [
  ['SAW', 'Show all work', 'Write each step. A list of answers with no work earns 0.'],
  ['WV', 'Write vertically', 'One step per line, going down the page, with the equals signs lined up.'],
  ['WTP', 'Write the problem down', 'Copy the problem or equation first, so your work makes sense by itself.'],
  ['UMS', 'Use more space', 'Leave a blank line between problems, and give each graph its own space.'],
  ['TSCR', 'Too small, can’t read', 'Write exponents and fractions large enough to tell apart.'],
  ['TM', 'Too messy', 'Erase fully. If a problem goes wrong, start it again in a clean spot.'],
  ['INC', 'Incomplete', 'Try every part. If you are stuck, show how far you got.'],
];
