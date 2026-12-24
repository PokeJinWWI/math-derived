import test from 'node:test';
import assert from 'node:assert/strict';
import { typed } from './latex.js';
import { cleanReadings, shapeOf } from '../src/readings.js';
import { readAll } from '../src/equation.js';
const say = (s) => typed(s.split(' '));

test('LaTeX from the model becomes neat typing the board can graph', () => {
  for (const [tex, want] of [
    ['y = x ^ { 2 } - 4', 'y = x^2 - 4'], ['y = \\frac { x ^ { 2 } - 1 } { x - 2 }', 'y = (x^2 - 1)/(x - 2)'], ['y = \\frac { 1 } { x }', 'y = 1/x'], ['y = \\sqrt { x + 3 }', 'y = sqrt(x + 3)'], ['y = \\sqrt [ 3 ] { x }', 'y = cbrt(x)'],
    ['y = \\left | x - 1 \\right | + 2', 'y = |x - 1| + 2'], ['y = 3 \\cos ( x ) - 1', 'y = 3cos(x) - 1'], ['y = e ^ { - x }', 'y = e^(-x)'], ['y = \\log _ { 2 } ( x )', 'y = log_2(x)'], ['y = - 2 ( x + 1 ) ^ { 2 } + 5', 'y = -2(x + 1)^2 + 5'],
    ['y = 2 ^ { x }', 'y = 2^x'], ['\\frac { x ^ { 2 } } { 2 5 } + \\frac { y ^ { 2 } } { 9 } = 1', '(x^2)/25 + (y^2)/9 = 1'], ['y = \\frac { 1 } { 2 } x', 'y = (1/2)x'], ['y = 1 0 0 ( 1 + 0 . 0 5 ) ^ { x }', 'y = 100(1 + 0.05)^x'],
  ]) { assert.equal(say(tex), want); assert.ok(readAll(want).eqs.length, want); }
  assert.equal(say('r = 4 \\sin ( 3 \\theta )').replace(/ /g, ''), 'r=4sin(3theta)');
  // neat typing must never change the math
  for (const [tex, same] of [['3 \\frac { x } { 2 }', '3*(x/2)'], ['2 ^ { \\frac { 1 } { 2 } }', '2^(1/2)'], ['x ^ { 2 x }', 'x^(2x)'], ['\\frac { 1 } { 2 } ^ { x }', '(1/2)^x']]) assert.equal(say(tex)?.replace(/[ *]/g, ''), same.replace(/[ *]/g, ''), tex);
  for (const bad of ['\\alpha + 1', 'x ^', '\\frac { 1 }', '', ') ) (', '\\begin{array} x', 'x }']) assert.equal(say(bad), null, bad);
});
test('an offline reading is still marked as offline after saving', () => {
  const r = { ...shapeOf([[[0, 0, 1], [10, 10, 1]]]), said: { kind: 'equation', sure: true, equation: 'y = x', text: '$y = x$', offline: true } }; assert.equal(cleanReadings([r])[0].said.offline, true);
  assert.ok(!('offline' in cleanReadings([{ ...r, said: { ...r.said, offline: 'yes' } }])[0].said));
});
test('set notation and epsilon', () => {
  const say = (s) => typed(s.split(' ')); assert.equal(say('\\{ x \\in \\mathbb { R } | x > 2 \\}'), '{x ∈ ℝ|x > 2}'); assert.equal(say('\\{ x | x \\leq 5 \\}'), '{x|x <= 5}'); assert.equal(say('x \\epsilon [ 0 , 5 )'), 'x ∈ [0, 5)'); assert.equal(say('( - \\infty , 3 ]'), '(-∞, 3]'); assert.equal(say('y = x + \\epsilon'), 'y = x + ε'); assert.equal(say('y = [ x + 1 ]'), 'y = (x + 1)'); assert.equal(say('A \\cup B'), 'A ∪ B');
});
