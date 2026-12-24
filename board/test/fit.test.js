import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boxOf, drawnAt, drawnBox, fitTo, swapIn } from '../src/fit.js';
import { sketchOf } from '../src/sketch.js';
import { clean, emptyDoc } from '../src/doc.js';
import { cardAt } from '../src/pick.js';
import { SHAPES, defaults } from '../src/solids.js';
import { centered } from '../src/shape.js';
import { FLATS } from '../src/forms.js';
import { CUBES, drawn } from './cubes.js';
const near = (a, b, e, what) => assert.ok(Math.abs(a - b) <= e, `${what}: ${a} and ${b}`), mid = (b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], across = (b) => Math.hypot(b[2] - b[0], b[3] - b[1]);
const same = (c, box, what) => { const d = drawnBox(c); mid(d).forEach((v, i) => near(v, mid(box)[i], 0.1, `${what}, center`)); near(across(d) / across(box), 1, 0.01, `${what}, size`); };
const solid = (shape, dims = defaults(shape)) => ({ id: shape, type: 'solid', shape, dims, rot: [0.95, 0.36], zoom: 1, show: {} }), flat = (pts, round = false) => ({ id: 'f', type: 'solid', shape: 'flat', dims: {}, pts: centered(pts).pts, round, rot: [-Math.PI / 2, Math.PI / 2], zoom: 1, show: {} });
const PLACES = [[300, 200, 420, 330], [-900, -700, -760, -580], [-40, -30, 60, 80], [5000, 10, 5700, 640], [100, 100, 130, 140]]; // also left of 0, above 0, large and small

test('the user\'s own cubes turn into cubes where they were drawn, at any place and size', () => {
  for (const [name, lines] of Object.entries(CUBES)) for (const [dx, dy, k] of [[0, 0, 1], [-1500, -1200, 1], [40, 40, 0.4]]) {
    const q = sketchOf(lines.map((l) => drawn(l).map(([x, y]) => [x * k + dx, y * k + dy]))); assert.equal(q.got.shape, 'cube'); const box = boxOf(q.drawing.flat()); same(fitTo(solid('cube', q.got.dims), box), box, `${name} ${dx} ${k}`);
  }
});
test('every solid and flat shape lands on its box', () => {
  const cards = [...Object.keys(SHAPES).filter((k) => !SHAPES[k].form).map((k) => solid(k)), flat(FLATS.triangle[2](3, 4, 5)), flat(FLATS.rectangle[2](7, 2)), flat(FLATS.circle[2](2), true)];
  for (const c of cards) for (const box of PLACES) same(fitTo(c, box), box, `${c.shape} ${box}`);
});
test('sizes that are read from labels change neither the place nor the size on the board', () => {
  const box = [-300, -200, -160, -40]; for (const s of [0.5, 1, 3, 40]) { const c = fitTo(solid('cube'), box), n = fitTo({ ...c, dims: { s } }, drawnBox(c)); same(n, box, `s = ${s}`); assert.ok(n.w < 2 * across(box), 'the card is not much larger than its drawing'); }
  const a = fitTo(flat(FLATS.rectangle[2](4, 3)), box); same(fitTo({ ...a, pts: FLATS.rectangle[2](12, 2).map(([x, y]) => [x - 6, y - 1]) }, drawnBox(a)), box, 'flat');
});
test('nothing else on the board moves when a sketch gives way to its drawing', () => {
  const A = fitTo(solid('cube'), [100, 100, 240, 240]), B = { ...fitTo(solid('cone'), [250, 100, 380, 240]), id: 'b' }, s = { c: 'ink', w: 4, p: [[120, 90, 1], [130, 95, 1]] }, gone = { c: 'ink', w: 4, p: [[250, 100, 1], [380, 240, 1]] }, p = { strokes: [s, gone], cards: [A] }, q = swapIn(p, [gone], B);
  assert.equal(q.cards[0], A); assert.deepEqual(q.strokes, [s]); assert.equal(q.cards[1], B); assert.equal(p.strokes.length, 2);
  const js = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), part = (from, to) => js.slice(js.indexOf(from), js.indexOf(to, js.indexOf(from))); // settle() pushes neighbors away and can move the whole view
  const convert = part('function convert(', '\n}\n'), swap = part('function addShape(', '\n}\n').split('\n').slice(3).join('\n'); assert.ok(convert.includes('swapIn(') && swap.includes('swapIn(')); assert.doesNotMatch(convert + swap, /settle\(|home\(\)|reveal\(/);
});
test('a small drawing keeps its place and size when the board is opened again', () => {
  for (const c of [fitTo(solid('cube', { s: 1 }), [-90, -60, -50, -25]), fitTo(flat(FLATS.triangle[2](3, 4, 5)), [10, 10, 40, 34])]) { const { doc } = clean({ ...emptyDoc(), pages: [{ strokes: [], cards: [c] }] }), n = doc.pages[0].cards[0]; same(n, drawnBox(c), c.shape); }
});
test('a tap on a model is not taken by the empty margin of the one beside it', () => {
  const a = { ...fitTo(solid('box', { l: 4, w: 4, h: 4 }), [0, 0, 140, 140]), id: 'a' }, b = { ...fitTo(solid('sphere'), [146, 0, 286, 140]), id: 'b' }, right = drawnBox(a)[2], [x] = drawnAt(a).filter((q) => q[0] === right), edge = [right - 3, drawnAt(a).filter((q) => q[0] > right - 1).reduce((t, q, _, l) => t + q[1] / l.length, 0)];
  assert.ok(x && b.x < edge[0], 'the margin of b reaches over a'); assert.equal(cardAt([a, b], edge).id, 'a'); assert.equal(cardAt([b, a], [150, 70]).id, 'b'); assert.equal(cardAt([a, b], [-500, 0]), undefined);
});
test('a finished solid takes nothing from the shape beside it', () => {
  const T = 2 * Math.PI, arc = (x, y, a, b, s, e) => Array.from({ length: 50 }, (_, i) => { const t = s + ((e - s) * i) / 49; return [x + a * Math.cos(t), y + b * Math.sin(t)]; }), can = (x, y, r, h) => [arc(x, y - h / 2, r, 0.28 * r, 0, T), drawn([[x - r, y - h / 2], [x - r, y + h / 2]]), drawn([[x + r, y - h / 2], [x + r, y + h / 2]]), arc(x, y + h / 2, r, 0.28 * r, Math.PI, 0)];
  const square = drawn([[452, 252], [548, 252], [548, 348], [452, 348], [452, 252]]), tri = drawn([[425, 355], [535, 355], [452, 245], [425, 355]]);
  for (const [other, body] of [[square, can(700, 300, 40, 110)], [tri, can(600, 300, 45, 120)]]) { const q = sketchOf([other, ...body]); assert.equal(q.got.shape, 'cylinder'); assert.deepEqual(q.others, [[other]]); assert.equal(q.drawing.length, 4); }
});
