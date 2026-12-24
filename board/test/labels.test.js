import test from 'node:test';
import assert from 'node:assert/strict';
import { solidFrom, apart, sizeFor } from '../src/sketch.js';
import { withSizes, sides, angles } from '../src/shape.js';
import { follows, check } from '../src/steps.js';
const T = 2 * Math.PI, line = (a, b, n = 20) => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]), arc = (x, y, a, b, s, e) => Array.from({ length: 41 }, (_, i) => { const t = s + ((e - s) * i) / 40; return [x + a * Math.cos(t), y + b * Math.sin(t)]; }), path = (...p) => p.slice(1).flatMap((q, i) => line(p[i], q).slice(i ? 1 : 0));
const three = (x, y) => [arc(x, y, 7, 7, -2.2, 1.5), arc(x, y + 14, 8, 8, -1.5, 2.2)].flat(), five = (x, y) => [path([x, y], [x, y + 11], [x + 9, y + 12], [x + 8, y + 24], [x - 2, y + 25]), line([x, y], [x + 12, y])], eq = (x, y) => [line([x, y], [x + 12, y]), line([x, y + 7], [x + 12, y + 7])];
const mid = (l) => { const p = l.flat(), x = p.map((q) => q[0]), y = p.map((q) => q[1]); return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2]; };
test('numbers on a sketched solid belong to the edge they are next to', () => {
  const can = [arc(200, 100, 80, 24, 0, T), line([120, 100], [120, 300]), line([280, 100], [280, 300]), arc(200, 300, 80, 24, Math.PI, 0)], a = apart([...can, ...five(305, 190), three(200, 340)]);
  assert.equal(a.drawing.length, 4); assert.equal(a.labels.length, 2); const got = solidFrom(a.drawing); assert.equal(got.shape, 'cylinder');
  assert.deepEqual(a.labels.map((l) => sizeFor(got, { name: '', value: 5 }, mid(l), a.size).key).sort(), ['h', 'r']); assert.deepEqual(sizeFor(got, { name: 'd', value: 6 }, [0, 0], 1), { key: 'r', value: 3 }); assert.equal(sizeFor(got, { name: 'q', value: 6 }, [0, 0], 1), null); assert.equal(sizeFor(got, { name: '', value: 5 }, [900, 900], a.size), null);
  const A = [80, 200], up = (q) => [q[0] + 70, q[1] - 50], box = [path(A, [330, 200], [330, 320], [80, 320], A), line(A, up(A)), line([330, 200], up([330, 200])), line([330, 320], up([330, 320])), path(up(A), up([330, 200]), up([330, 320]))], b = apart([...box, three(205, 340), ...five(415, 200), three(382, 305)]);
  const g = solidFrom(b.drawing); assert.equal(g.shape, 'box'); assert.deepEqual(b.labels.slice(0, 3).map((l) => sizeFor(g, { name: '', value: 2 }, mid(l), 330)?.key), ['l', 'h', 'w']);
});
test('dashes are part of the drawing, not labels', () => {
  const d = Array.from({ length: 8 }, (_, i) => line([100 + i * 20, 200], [111 + i * 20, 200], 5)), r = apart([line([100, 200], [200, 60]), line([200, 60], [260, 200]), ...d]); assert.equal(r.labels.length, 0); assert.equal(r.drawing.length, 10);
});
test('a drawn triangle takes the sizes written on it', () => {
  const p = [[0, 0], [5, 0.4], [1.2, 3.1]], near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6 * (1 + b), `${a} ${b}`), S = (q) => sides(q), A = (q) => angles(q);
  let q = withSizes(p, { 0: 3, 1: 4, 2: 5 }); near(S(q)[0], 3); near(S(q)[1], 4); near(S(q)[2], 5); assert.equal(withSizes(p, { 0: 1, 1: 2, 2: 9 }), null);
  q = withSizes(p, { 0: 7 }, { 0: 40, 1: 60 }); near(A(q)[0], 40); near(A(q)[1], 60); near(S(q)[0], 7); assert.equal(withSizes(p, {}, { 0: 100, 1: 90 }), null);
  q = withSizes(p, { 0: 6, 2: 4 }, { 0: 60 }); near(A(q)[0], 60); near(S(q)[0], 6); near(S(q)[2], 4); near(S(q)[1], Math.sqrt(28));
  q = withSizes(p, { 1: 5, 0: 6 }, { 0: 50 }); near(A(q)[0], 50); near(S(q)[1], 5); near(S(q)[0], 6); q = withSizes(p, { 0: 10 }); near(S(q)[0], 10); near(A(q)[0], A(p)[0]); q = withSizes(p, { 0: 6, 1: 6 }); near(A(q)[1], A(p)[1]);
  const r = withSizes([[0, 0], [4, 0], [4, 2], [0, 2]], { 0: 9, 1: 5 }); near(S(r)[0], 9); near(S(r)[1], 5); const t = withSizes([[0, 0], [4, 0], [4, 2], [0, 2]], { 0: 9, 2: 5 }); near(S(t)[0], 9); near(S(t)[2], 5); assert.equal(withSizes([[0, 0], [4, 0], [4, 2], [0, 2]], { 0: 1, 1: 1, 2: 1, 3: 9 }), null);
});
test('algebra steps: right, wrong and unsure', () => {
  for (const [a, b] of [['2x + 3 = 7', '2x = 4'], ['2x = 4', 'x = 2'], ['x^2 - 5x + 6 = 0', '(x - 2)(x - 3) = 0'], ['(x + 1)^2', 'x^2 + 2x + 1'], ['y = 2(x + 3)', 'y = 2x + 6'], ['x^2 + 6x = 7', '(x + 3)^2 = 16'], ['x^3 = 8', 'x = 2'], ['sin^2(x) + cos^2(x)', '= 1'], ['(x-3)^2 = 0', 'x = 3']]) assert.equal(follows(a, b), true, `${a} -> ${b}`);
  for (const [a, b] of [['2x + 3 = 7', '2x = 10'], ['(x + 1)^2', 'x^2 + 1'], ['x^2 = 9', 'x = 3'], ['3(x - 2) = 9', '3x - 2 = 9'], ['x^2 = 4x', 'x = 4'], ['2^x = 8', 'x = 4']]) assert.equal(follows(a, b), false, `${a} -> ${b}`);
  for (const [a, b] of [['x^2 = 9', 'x = 3 or x = -3'], ['words', 'x = 1'], ['x + y = 2', 'x = 5'], ['x > 2', 'x > 3']]) assert.equal(follows(a, b), null, `${a} -> ${b}`);
  assert.deepEqual(check(['2x + 3 = 7', '2x = 4', 'x = 3']), { bad: 3, unsure: [] }); assert.equal(check(['2x = 4', 'x = 2']).bad, 0);
});
