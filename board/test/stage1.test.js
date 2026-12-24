import test from 'node:test';
import assert from 'node:assert/strict';
import { items, write, equation } from './ink.js';
import { sketchOf, pausedSketch, degreeOf, flatLabels, asWritten, sizeFor } from '../src/sketch.js';
import { withSizes, named, sides, angles, likeDrawn, fromInk } from '../src/shape.js';
import { clean, emptyDoc } from '../src/doc.js';
import { link, outline, cutCard, partCard } from '../src/solids.js';
import { inside } from '../src/lasso.js';
const T = 2 * Math.PI, line = (...p) => p.slice(1).flatMap((q, i) => Array.from({ length: 15 }, (_, j) => [p[i][0] + ((q[0] - p[i][0]) * j) / 14, p[i][1] + ((q[1] - p[i][1]) * j) / 14])), arc = (x, y, a, b, s, e) => Array.from({ length: 41 }, (_, i) => { const t = s + ((e - s) * i) / 40; return [x + a * Math.cos(t), y + b * Math.sin(t)]; });
const A = [200, 100], B = [100, 300], C = [380, 300], TRI = [[line(A, B, C, A)], [line(A, B), line(B, C), line(C, A)]], CAN = [arc(200, 100, 80, 24, 0, T), line([120, 100], [120, 300]), line([280, 100], [280, 300]), arc(200, 300, 80, 24, Math.PI, 0)];
const real = { skip: !items && 'no handwriting in this copy' }, at = (l) => { const p = l.flat(), m = (k) => (Math.min(...p.map((q) => q[k])) + Math.max(...p.map((q) => q[k]))) / 2; return [m(0), m(1)]; };

test('real digits beside a triangle never become part of it, however tall', real, () => {
  for (const tri of TRI) for (const h of [24, 40, 60, 80]) for (const [a, b, c] of [['4', '3', '5'], ['12', 'x', '4'], ['1', '6', '7']]) {
    const q = sketchOf([...tri, ...write(a, 150 - h * (0.75 + 0.4 * (a.length - 1)), 200, h), ...write(b, 240, 300 + 0.75 * h, h), ...write(c, 290 + 0.75 * h, 190, h)]);
    assert.ok(q && !q.solid, `${h} ${a}`); assert.equal(q.got.pts.length, 3, `${h} ${a}`); assert.equal(q.labels.length, 3, `${h} ${a}`);
    const f = flatLabels(q.got.pts.map(([x, y]) => [x, -y]), q.got.round, q.labels.map((l) => ({ name: '', value: at(l)[1] > 300 ? 3 : at(l)[0] < 200 ? 4 : 5, at: at(l) })), q.size); assert.deepEqual(Object.values(f.side).sort(), [3, 4, 5]);
  }
});
test('tall real digits beside a solid are labels too', real, () => { for (const h of [30, 45, 60]) { const q = sketchOf([...CAN, ...write('5', 290 + h * 0.6, 200, h), ...write('4', 200, 330 + h * 0.6, h)]); assert.ok(q?.solid, `${h}`); assert.equal(q.got.shape, 'cylinder'); assert.equal(q.labels.length, 2, `${h}`); assert.deepEqual(q.labels.map((l) => sizeFor(q.got, { name: '', value: 5 }, at(l), q.size)?.key).sort(), ['h', 'r']); } });
test('a degree sign stays with its number, near or far, with or without an arc', real, () => {
  for (const gap of [0.08, 0.2, 0.35, 0.5]) for (const mark of [[], [arc(100, 300, 36, 36, -1.1, 0)]]) {
    const q = sketchOf([...TRI[0], ...mark, ...write('60°', 165, 278, 26, gap), ...write('80°', 200, 165, 24, gap)]); assert.equal(q.labels.length, 2, `${gap}`); assert.equal(q.marks.length, mark.length);
    for (const l of q.labels) { const d = degreeOf(l); assert.ok(d.degrees, `${gap}`); assert.equal(d.ink.length, l.length - 1); }
    const f = flatLabels(q.got.pts.map(([x, y]) => [x, -y]), false, q.labels.map((l) => ({ name: '', value: at(l)[1] > 220 ? 60 : 80, degrees: true, at: at(l) })), q.size); assert.equal(Object.keys(f.angle).length, 2);
  }
  for (const t of ['40', '100', '4', '5', 'x', '90']) assert.equal(degreeOf(write(t, 0, 0, 40)).degrees, false, t);
});
test('letters, sizes that fit and sizes that cannot', () => {
  const P = [A, B, C], say = (name, value, x, y, degrees = false) => ({ name, value, degrees, at: [x, y] });
  let f = flatLabels(P, false, [say('x', null, 130, 190), say('A', null, 200, 78), say('', 7, 240, 325)], 344); assert.deepEqual(f.tags, { s0: 'x', c0: 'A' }); assert.deepEqual(f.side, { 1: 7 });
  f = flatLabels(P, false, [say('A', null, 130, 190), say('a', null, 85, 318)], 344); assert.deepEqual(f.tags, { s0: 'a', c1: 'A' }); // the place decides, since many letters look the same small and large
  assert.deepEqual(asWritten(flatLabels(P, false, [say('', 3, 130, 190), say('', 4, 240, 325), say('', 10, 310, 190)], 344)), { s0: '3', s1: '4', s2: '10' });
  const up = P.map(([x, y]) => [x, -y]); assert.equal(withSizes(up, { 0: 3, 1: 4, 2: 10 }), null); const n = named(up, { c1: 'A', s0: 'x' }); assert.equal(n.corners[1], 'A'); assert.equal(new Set(n.corners).size, 3); assert.equal(n.sides[0], 'x'); assert.equal(new Set(n.sides).size, 3);
  const q = likeDrawn(withSizes(up, { 0: 3, 1: 4, 2: 5 }), up); assert.ok(Math.abs(q[1][1] - q[2][1]) < 1e-9); // a level side stays level
});
test('any polygon is redrawn to its written sizes when they are possible', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-3, `${a} ${b}`), trap = [[0, 0], [6, 0], [4.5, 3], [1.5, 3]];
  let q = withSizes(trap, { 0: 10, 1: 5, 2: 4, 3: 5 }); [10, 5, 4, 5].forEach((v, i) => near(sides(q)[i], v)); q = withSizes(trap, { 0: 8 }, { 0: 70 }); near(sides(q)[0], 8); near(angles(q)[0], 70); assert.equal(withSizes(trap, { 0: 20, 1: 2, 2: 2, 3: 2 }), null);
});
test('a pause offers a shape for sketches and never for writing', real, () => {
  for (const k of [1, 2, 3]) for (const [name, v] of Object.entries(items)) for (let j = 1; j <= v.strokes.length; j++) assert.equal(pausedSketch(v.strokes.slice(0, j).map((s) => s.map(([x, y]) => [x * k, y * k])), 130), null, `${name}, ${j} strokes, ${k} times as large`);
  assert.equal(pausedSketch(CAN, 130).got.shape, 'cylinder'); assert.equal(pausedSketch(CAN.slice(0, 2), 130), null); assert.equal(pausedSketch(TRI[1], 130).got.pts.length, 3); assert.equal(pausedSketch([arc(200, 200, 90, 88, 0, T)], 130).got.round, true);
  const q = pausedSketch([...equation('y = 2x + 3', 100, -80, 80), ...CAN], 130); assert.equal(q.got.shape, 'cylinder'); assert.equal(q.from, items['y = 2x + 3'].strokes.length);
});
test('recognition always finishes, even on scribbles', () => {
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, t0 = performance.now(); let worst = 0;
  for (let i = 0; i < 150; i++) { const n = 1 + Math.floor(rnd() * 24), mess = Array.from({ length: n }, () => { let x = rnd() * 400, y = rnd() * 400; const s = 10 + rnd() * 60; return Array.from({ length: 1 + Math.floor(rnd() * 40) }, () => [(x += (rnd() - 0.5) * s), (y += (rnd() - 0.5) * s)]); }), t = performance.now(); sketchOf(mess); pausedSketch(mess, 100); pausedSketch(mess, 50, true); worst = Math.max(worst, performance.now() - t); }
  for (const odd of [[], [[]], [[[0, 0]]], [[[5, 5], [5, 5], [5, 5]]], Array(30).fill([[0, 0], [100, 0]]), Array(12).fill(TRI[0][0])]) { sketchOf(odd); pausedSketch(odd, 100); fromInk(odd); }
  assert.ok(worst < 3000, `${worst} ms`); assert.ok(performance.now() - t0 < 60000);
});
test('an arrow ends at the drawn piece, not at its card', () => {
  const from = { id: 's', type: 'solid', shape: 'box', dims: { l: 4, w: 3, h: 3 }, rot: [0.95, 0.36], w: 400, h: 400, x: 0, y: 0, cut: [[-2, -1.5, 0], [2, -1.5, 0], [2, 1.5, 0.5]], out: ['+', 'f1'] };
  for (const p of [cutCard(from, 40), cutCard(from, 40, '1'), partCard(from, 40, '+')]) for (const [x, y] of [[700, 100], [700, 700], [-600, 50]]) { const c = { ...p, x, y, show: {} }, { a, b } = link(from, c), F = outline(c, from).map((q) => [q[0] + x, q[1] + y + 58]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), on = (d) => [b[0] + ((b[0] - a[0]) / l) * d, b[1] + ((b[1] - a[1]) / l) * d]; assert.ok(!inside(b, F)); assert.ok(inside(on(9), F), `${x} ${y}`); }
  assert.equal(link(from, { ...cutCard(from, 40), x: 100, y: 100, show: {} }), null);
});
test('labels, fill colors and the hidden fold line survive saving, and bad ones do not', () => {
  const base = { x: 0, y: 0, w: 300, h: 300, show: {}, zoom: 1, rot: [0, 0] }, pts = [[0, 0], [3, 0], [0, 4]], doc = (cards) => ({ ...emptyDoc(), pages: [{ strokes: [], cards }] }), back = (cards) => clean(JSON.parse(JSON.stringify(doc(cards)))).doc.pages[0].cards;
  const [f] = back([{ ...base, id: 'a', type: 'solid', shape: 'flat', dims: {}, pts, way: 1, at: 0.5, folded: true, tags: { s0: 'x', c1: 'A', a2: '40°', s1: '<b>', z9: 'x', s2: '10' } }]); assert.deepEqual(f.tags, { s0: 'x', c1: 'A', a2: '40°', s2: '10' }); assert.equal(f.folded, true);
  const cut = [[-2, -1.5, 0], [2, -1.5, 0], [2, 1.5, 0.5]], l = back([{ ...base, id: 's', type: 'solid', shape: 'box', dims: { l: 4, w: 3, h: 3 }, cut, out: ['+', 'f1'], tints: { '+': 0, f1: 3, f2: 1 }, tags: { l: 'x' } }, { ...base, id: 'p', type: 'solid', shape: 'part', of: 's', side: '+', dims: {}, tint: 0 }, { ...base, id: 'q', type: 'cut', of: 's', face: '1', u: 40, tint: 3 }]);
  assert.deepEqual(l[0].tints, { '+': 0, f1: 3 }); assert.deepEqual(l[0].tags, { l: 'x' }); assert.equal(l[1].tint, 0); assert.equal(l[2].tint, 3); const [old] = back([{ ...base, id: 'o', type: 'solid', shape: 'cube', dims: { s: 3 }, tint: 'red' }]); assert.ok(!('tags' in old) && !('tints' in old));
});
