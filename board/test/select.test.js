import test from 'node:test';
import assert from 'node:assert/strict';
import { tapped, looped, transform, copy, remove, bounds, points, area } from '../src/pick.js';
import { readShape, callText, fromSketch, SHAPES, defaults, CALLS } from '../src/solids.js';
import { lines, mathTex, equations } from '../src/text.js';
import { clean, HEAD } from '../src/doc.js';

const line = (a, b, k) => ({ c: 'ink', w: 4, p: [[...a, 1], [...b, 1]], ...(k && { k }) });
const G = { id: 'g', type: 'graph', eq: 'y=x', params: {}, x: 500, y: 0, w: 400, h: 300, view: { cx: 0, cy: 0, sx: 20, sy: 20 }, show: {} };
const T = { id: 't', type: 'text', text: 'hi', c: 'ink', size: 40, x: 0, y: 500, w: 80, h: 50 };
const near = (a, b) => a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < 0.2, `${a} vs ${b}`));

test('a tap takes the writing close by, or the card under it', () => {
  const a = line([10, 10], [40, 40]), b = line([50, 10], [80, 40]), far = line([300, 10], [330, 40]), p = { strokes: [a, b, far], cards: [G, T] };
  assert.deepEqual([...tapped(p, [25, 25]).strokes], [a, b]); assert.deepEqual([...tapped(p, [600, 200]).cards], ['g']); assert.deepEqual([...tapped(p, [20, 520]).cards], ['t']);
  const none = tapped(p, [300, 400]); assert.equal(none.strokes.size + none.cards.size, 0);
});
test('a loop takes what is mostly inside', () => {
  const a = line([10, 10], [40, 40]), out = line([90, 90], [400, 400]), onG = line([0, 0], [2, 2], 'g'), p = { strokes: [a, out, onG], cards: [G] };
  const s = looped(p, [[0, 0], [100, 0], [100, 100], [0, 100]]); assert.deepEqual([...s.strokes], [a]); assert.equal(s.cards.size, 0);
  const all = looped(p, [[480, -10], [920, -10], [920, 380], [480, 380]]); assert.deepEqual([...all.cards], ['g']); assert.equal(all.strokes.size, 0); // its ink comes along anyway
});
test('moving, resizing and rotating', () => {
  const a = line([10, 10], [40, 10]), onG = line([0, 0], [2, 2], 'g'), p = { strokes: [a, onG], cards: [G, T] }, sel = { strokes: new Set([a]), cards: new Set() };
  const m = transform(p, sel, { dx: 5, dy: 7 }); assert.deepEqual(m.page.strokes[0].p, [[15, 17, 1], [45, 17, 1]]); assert.ok(m.sel.strokes.has(m.page.strokes[0])); assert.equal(m.page.strokes[1], onG);
  const r = transform(p, sel, { o: [10, 10], turn: Math.PI / 2 }); near(r.page.strokes[0].p[1], [10, 40, 1]);
  const k = transform(p, sel, { o: [10, 10], k: 2 }); near(k.page.strokes[0].p[1], [70, 10, 1]); assert.equal(k.page.strokes[0].w, 8);
  // ink dropped on a graph belongs to it, and moves back off it
  const on = transform(p, sel, { dx: 600, dy: 150 }); assert.equal(on.page.strokes[0].k, 'g'); near(points(on.page, on.page.strokes[0])[0], [610, 160, 1]);
  const off = transform(on.page, on.sel, { dx: -600, dy: -150 }); assert.equal(off.page.strokes[0].k, undefined); near(off.page.strokes[0].p[0], [10, 10, 1]);
  // a graph carries its ink, and resizing it keeps the same window
  const g = transform(p, { strokes: new Set(), cards: new Set(['g']) }, { o: [500, HEAD], k: 1.5 }), c = g.page.cards[0]; assert.equal(c.w, 600); assert.equal(c.w / c.view.sx, G.w / G.view.sx); near(area(c), [500, HEAD - 36, 1100, HEAD + 450]); assert.equal(g.page.strokes[1], onG);
});
test('copy and delete take a graph\'s ink along', () => {
  const onG = line([0, 0], [2, 2], 'g'), a = line([10, 10], [40, 10]), p = { strokes: [onG, a], cards: [G] }, sel = { strokes: new Set([a]), cards: new Set(['g']) };
  const d = copy(p, sel, () => 'new'); assert.equal(d.page.cards.length, 2); assert.equal(d.page.strokes.length, 4); assert.equal(d.page.strokes[2].k, 'new'); assert.deepEqual([...d.sel.cards], ['new']);
  const x = remove(p, { strokes: new Set(), cards: new Set(['g']) }); assert.deepEqual(x, { strokes: [a], cards: [] }); assert.ok(bounds(p, sel)[2] >= 900);
});
test('solids can be typed by name', () => {
  assert.deepEqual(readShape('cuboid(3,4,5)'), { shape: 'box', dims: { l: 3, w: 4, h: 5 } }); assert.deepEqual(readShape(' Cone(1/2, sqrt(4)) ').dims, { r: 0.5, h: 2 }); assert.equal(readShape('y = cos(x)'), null); assert.equal(readShape('c(x)'), null);
  for (const bad of ['cuboid(3,4)', 'cube()', 'sphere', 'prism(2,3,4)', 'prism(3.5,3,4)', 'cone(0,4)', 'cone(-1,4)', 'cylinder(a,4)', 'sphere(5000)']) assert.throws(() => readShape(bad), { name: 'Error' }, bad);
  for (const [name, [shape, ...keys]] of Object.entries(CALLS)) { assert.ok(SHAPES[shape]); assert.deepEqual(Object.keys(SHAPES[shape].dims), keys, name); assert.deepEqual(readShape(callText(shape, defaults(shape))), { shape, dims: defaults(shape) }); }
});
test('sizes missing from a sketch are named, never guessed', () => {
  const q = fromSketch('cuboid', { l: 7, w: null, h: 2 }); assert.deepEqual(q.dims, { l: 7, w: 3, h: 2 }); assert.deepEqual(q.missing, ['width']);
  assert.equal(fromSketch('other'), null); assert.equal(fromSketch('toString'), null);
});
test('text keeps math as it was written', () => {
  assert.equal(mathTex('f(x)=x^2-4'), 'f\\!\\left(x\\right) = x^{2} - 4'); assert.equal(mathTex('2 <= x < 5'), '2 \\le  x < 5'); assert.equal(mathTex('x +'), null); assert.match(mathTex('sin(theta)'), /theta/);
  assert.deepEqual(lines('Find $x^2$ now\nIt costs $5'), [[{ text: 'Find ' }, { tex: 'x^{2}' }, { text: ' now' }], [{ text: 'It costs $5' }]]);
  assert.deepEqual(equations('Graph $y=x^2$ for $x$, then $y=2x$'), ['y=x^2', 'y=2x']); assert.deepEqual(equations('none'), []);
});
test('text and cubes survive saving', () => {
  const { doc, lost } = clean({ version: 1, cur: 0, pages: [{ strokes: [{ c: 'ink', w: 4, k: 't', p: [[1, 1, 1]] }], cards: [T, { id: 'c', type: 'solid', shape: 'cube', dims: { s: 4 }, x: 0, y: 0, w: 300, h: 300 }, { type: 'text', text: 5 }] }] });
  assert.equal(lost, 1); assert.deepEqual(doc.pages[0].cards[0], T); assert.equal(doc.pages[0].cards[1].dims.s, 4); assert.equal(doc.pages[0].strokes.length, 0);
});
