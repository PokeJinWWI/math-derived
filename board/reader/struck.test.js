import test from 'node:test';
import assert from 'node:assert/strict';
import { struck, mendSets } from './struck.js';
import { typed } from './latex.js';
const L = (...p) => p.slice(1).flatMap((q, i) => Array.from({ length: 9 }, (_, k) => [p[i][0] + ((q[0] - p[i][0]) * k) / 8, p[i][1] + ((q[1] - p[i][1]) * k) / 8])), O = (x, y, a, b) => Array.from({ length: 30 }, (_, i) => [x + a * Math.cos((i / 29) * 6.28), y + b * Math.sin((i / 29) * 6.28)]);
const G = { ℤ: (x) => [L([x, 0], [x + 36, 0], [x, 50], [x + 38, 50]), L([x + 27, 0], [x - 6, 50])], ℕ: (x) => [L([x, 50], [x, 0], [x + 36, 50], [x + 36, 0]), L([x + 8, 50], [x + 8, 10])], ℚ: (x) => [O(x + 20, 25, 20, 25), L([x + 12, 4], [x + 12, 46]), L([x + 24, 36], [x + 42, 56])], ℝ: (x) => [L([x, 0], [x, 50]), L([x + 8, 0], [x + 8, 50]), L([x, 0], [x + 24, 0], [x + 34, 10], [x + 26, 23], [x + 8, 25]), L([x + 16, 25], [x + 36, 50])] };
const X = (x) => [L([x, 18], [x + 30, 50]), L([x + 30, 18], [x, 50])], E = (x) => [L([x + 30, 10], [x, 26], [x + 30, 42]), L([x, 26], [x + 28, 26])];
test('the doubled letters are told apart by their lines', () => { for (const [k, f] of Object.entries(G)) assert.equal(struck(f(0)), k); assert.equal(struck([[[0, 0]]]), null); assert.equal(struck(L([0, 0], [9, 0]).map((q) => [q])), null); });
test('what follows "is in" becomes a number set', () => {
  for (const [read, k] of [['2', 'ℤ'], ['7', 'ℤ'], ['Z', 'ℤ'], ['ℝ', 'ℕ'], ['N', 'ℕ'], ['D', 'ℚ'], ['ℝ', 'ℝ']]) assert.equal(mendSets(`x ∈ ${read}`, [...X(0), ...E(50), ...G[k](100)]).text, `x ∈ ${k}`); assert.equal(mendSets('x ∈ 2', [...X(0), ...E(50), ...G.ℤ(100)]).sure, true); assert.equal(mendSets('x ∈ ℝ', [...X(0), ...E(50), ...G.ℕ(100)]).sure, false);
  for (const s of ['y = x^2', '{x | x > 2}', 'x ∈ [0, 5)']) assert.deepEqual(mendSets(s, X(0)), { text: s, sure: true });
});
test('a lone 1, l or slash in braces is the bar', () => { const say = (s) => typed(s.split(' ')); for (const c of ['1', 'l', '/', '|', '\\mid', ':']) assert.equal(say(`\\{ x ${c} x > 2 \\}`).replace(/ /g, ''), '{x|x>2}'); assert.equal(say('\\{ x \\in \\mathbf { Z } 1 x > 2 \\}'), '{x ∈ ℤ|x > 2}'); assert.equal(say('\\mathbb { N }'), 'ℕ'); assert.equal(say('\\{ 1 , 2 , 3 \\}'), '{1, 2, 3}'); });
