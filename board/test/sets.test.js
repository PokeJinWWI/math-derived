import test from 'node:test';
import assert from 'node:assert/strict';
import { readSet, intervals, withDomain, setTex, holds, looksSet } from '../src/sets.js';
import { readAll, solveAll } from '../src/equation.js';
import { readCurve } from '../src/tools/index.js';
import { mathTex } from '../src/text.js';
import { clean, emptyDoc } from '../src/doc.js';
import { lead } from '../src/tools/endBehavior.js';
const I = (s) => intervals(readSet(s).region).replace(/\\left|\\right|\\ /g, '');

test('sets, intervals and conditions', () => {
  for (const [s, want] of [['{x | x > 2}', '(2,\\infty)'], ['{x ∈ ℝ | -1 < x ≤ 3}', '(-1,3]'], ['{x : x^2 = 4}', '\\{-2,2\\}'], ['[0, 5)', '[0,5)'], ['(-inf, -2] union (1, inf)', '(-\\infty,-2] \\cup (1,\\infty)'], ['x in [0, 3]', '[0,3]'], ['x != 2', '(-\\infty,2) \\cup (2,\\infty)'], ['x^2 < 4', '(-2,2)'], ['|x - 1| >= 3', '(-\\infty,-2] \\cup [4,\\infty)'], ['x < -1 or x > 1', '(-\\infty,-1) \\cup (1,\\infty)'], ['x > 1 and x < 5', '(1,5)'], ['x ∉ {2}', '(-\\infty,2) \\cup (2,\\infty)'], ['∅', '\\varnothing'], ['{t | 1/t > 0}', '(0,\\infty)'], ['[0, 4] ∩ (2, 9)', '(2,4]'], ['x ε [0, 5)', '[0,5)']]) assert.equal(I(s), want, s);
  assert.match(intervals(readSet('x < sqrt(2)').region), /\\approx 1\.414|\\sqrt/); assert.ok(holds(readSet('x ≤ 3').region, 3)); assert.ok(!holds(readSet('x < 3').region, 3));
});
test('what the board can\'t work out is said plainly', () => {
  for (const s of ['sin(x) > 0', '[2, ∞]', '[5, 2)', '{x | }', 'x ∈ A', '{x | x > 2', 'x >']) assert.throws(() => readSet(s), (e) => e.constructor.name === 'MathError', s); for (const s of ['y = x^2', 'r = 2cos(θ)', 'x = 3cos(t), y = 2sin(t)', 'cube(3)', '', 'x + 1', 'x = 3']) assert.equal(readSet(s), null, s); assert.equal(readCurve('r = 2cos(θ)').card.tool, 'polar'); assert.equal(readCurve('{x | x > 2}').card.tool, 'numline');
});
test('a condition limits a graph, and its ends are marked', () => {
  const one = (s) => solveAll(readAll(s), {})[0]; let o = one('y = x^2 - 1, x > -2'); assert.ok(Number.isNaN(o.f(-3))); assert.equal(o.f(0), -1); assert.deepEqual(o.ends.map((e) => [e.x.v, e.y.v, e.open]), [[-2, 3, true]]); assert.deepEqual(o.xint.map((k) => k.v), [-1, 1]); assert.equal(lead(o), null);
  o = one('y = 1/x, 0 < x ≤ 5'); assert.equal(o.va.length, 1); assert.equal(o.ha.length, 0); assert.equal(one('y = x + 1 {x >= 0}').ends[0].open, false); assert.equal(one('y = |x| | x > 1').f(0.5) !== one('y = |x|').f(0.5), true); assert.equal(one('y = |x - 2|').dom, undefined); assert.equal(one('y = x^2, x > 3').yint, null);
  assert.throws(() => readAll('x^2 + y^2 = 9, x > 0')); assert.equal(withDomain('y = 2x + 3'), null); assert.equal(readAll('y = x^2, x > 0; y = 2x').eqs.length, 2);
});
test('epsilon is a letter, and set notation is set neatly', () => {
  const q = readAll('y = x + ε'); assert.deepEqual(q.params, ['ε']); assert.match(q.eqs[0].tex, /varepsilon/); assert.equal(solveAll(q, { ε: 0.5 })[0].f(1), 1.5); for (const s of ['A ∪ B', 'x ∈ A', 'A ⊆ B', '{1, 2, 3}', 'x ∈ ℝ']) assert.ok(mathTex(s), s); assert.match(setTex('{x | x > 2}'), /middle\|/); assert.equal(looksSet('y = [x + 1]'), false);
});
test('a number line is kept with the board', () => {
  const c = { id: 'n', x: 0, y: 0, w: 620, h: 168, ...readCurve('{x | x > 2}').card }, g = { id: 'g', type: 'graph', eq: 'y = x^2, x > 0', params: {}, x: 0, y: 0, w: 600, h: 400, view: { cx: 0, cy: 0, sx: 30, sy: 30 } }, { doc, lost } = clean({ ...emptyDoc(), pages: [{ strokes: [], cards: [c, g, { ...c, id: 'bad', eq: 'nonsense' }] }] }); assert.equal(lost, 1); assert.equal(doc.pages[0].cards[0].eq, '{x | x > 2}'); assert.equal(doc.pages[0].cards[1].eq, 'y = x^2, x > 0');
});
test('number sets: separate numbers, and what can\'t be drawn', () => {
  for (const [s, want] of [['{x ∈ ℤ | -2 < x ≤ 3}', '\\{-1,0,1,2,3\\}'], ['{x in N | x < 5}', '\\{1,2,3,4\\}'], ['x in W', '\\{0,1,2,3,\\ldots\\}'], ['{x ∈ integers | x^2 < 9}', '\\{-2,-1,0,1,2\\}'], ['ℤ ∪ {7}', '\\{\\ldots,-2,-1,0'], ['x ∈ ℝ', '(-\\infty,\\infty)'], ['{x ∈ ℚ | x > 0}', '\\mathbb{Q} \\cap (0,\\infty)']]) assert.ok(I(s).startsWith(want), `${s}: ${I(s)}`);
  assert.throws(() => readSet('ℤ ∪ (1, 2)')); assert.throws(() => readSet('x ∉ ℤ')); assert.match(setTex('{x ∈ 𝕎 | x < 4}'), /mathbb\{W\}/); const r = readSet('x ∈ ℤ').region; assert.ok(holds(r, -4) && !holds(r, 0.5));
  const o = solveAll(readAll('y = x^2, x ∈ ℤ'), {})[0]; assert.equal(o.f(3), 9); assert.ok(Number.isNaN(o.f(2.5))); assert.equal(o.apart, true);
});
