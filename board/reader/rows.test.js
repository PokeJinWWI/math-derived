import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { rows } from './rows.js';
import { label as labelOf } from './latex.js';
import { items, equation } from '../test/ink.js';
const real = { skip: !items && 'no handwriting in this copy' };
import { label } from './latex.js';
test('lines are told apart, and a fraction stays whole', () => {
  const bar = [[0, 40], [60, 40]], ch = (x, y, h = 30) => [[x, y], [x + 15, y + h]], eq = [[[80, 34], [100, 34]], [[80, 46], [100, 46]]];
  assert.equal(rows([ch(0, 0), ch(20, 2), ch(0, 60), ch(25, 58)]).length, 2); assert.equal(rows([ch(20, 0), bar, ch(20, 50), ...eq, ch(110, 25)]).length, 1); assert.equal(rows([ch(20, 0), bar, ch(20, 48)]).length, 1);
  const f = new URL('../trial/results.json', import.meta.url); if (existsSync(f)) for (const [k, r] of Object.entries(JSON.parse(readFileSync(f)).items)) assert.equal(rows(r.strokes).length, 1, k); // real handwriting, when it is there
});
test('labels on drawings', () => {
  const say = (s) => label(s.split(' ')); assert.deepEqual(say('x = 5'), { name: '', value: 5, degrees: false }); assert.deepEqual(say('x = r = 3 . 5'), { name: 'r', value: 3.5, degrees: false }); assert.deepEqual(say('x = 3 0 ^ { \\circ }'), { name: '', value: 30, degrees: true }); assert.equal(say('x = A').name, 'A'); assert.equal(say('x = 5 = 3'), null); assert.equal(say('x ='), null);
});

test('stacked equations are read one by one, even when the lines touch', real, () => {
  for (const [k, v] of Object.entries(items)) assert.equal(rows(v.strokes).length, 1, k);
  for (const list of [['y = x^2 - 4', 'y = 2^x', 'y = 1/x'], ['y = x^2 - 4', 'y = x^3 - 4x'], ['y = x^2 - 4', 'y = sqrt(x + 3)', 'y = 3cos(x) - 1'], ['x^2/25 + y^2/9 = 1', 'y = 2x + 3']]) for (const gap of [40, 10, 0]) { const parts = list.map((k, i) => equation(k, 100, i * (100 + gap), 100)), got = rows(parts.flat()); assert.equal(got.length, list.length, `${list} ${gap}`); got.forEach((g, i) => assert.ok(g.length === parts[i].length && parts[i].every((s) => g.includes(s)), `${list[i]} ${gap}`)); }
  assert.equal(rows([...equation('y = x^2 - 4', 0, 0, 100), ...equation('y = 2^x', 520, 5, 100)]).length, 2); // side by side
});
test('labels with letters and degree signs', () => {
  assert.deepEqual(labelOf(['x']), { name: 'x', value: null, degrees: false }); assert.deepEqual(labelOf(['x', '=', '4', '0', '^', '{', '\\circ', '}']), { name: '', value: 40, degrees: true });
});
test('splitting lines always finishes', () => { let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, t0 = performance.now(); for (let i = 0; i < 200; i++) assert.ok(rows(Array.from({ length: 1 + Math.floor(rnd() * 40) }, () => { const x = rnd() * 400, y = rnd() * 400; return Array.from({ length: 1 + Math.floor(rnd() * 20) }, (_, k) => [x + k * rnd() * 5, y + rnd() * 6]); })).length); assert.ok(performance.now() - t0 < 20000); });
