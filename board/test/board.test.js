import test from 'node:test';
import assert from 'node:assert/strict';
import { rub, clean, emptyDoc, toPage, fromPage, HEAD } from '../src/doc.js';
import { sectionName, mesh, split, SHAPES, defaults } from '../src/solids.js';
import { trace, fitView, bounds } from '../src/graph.js';
import { read, solve } from '../src/equation.js';

test('the plane cuts the right curve', () => {
  const s = (tilt, side, d = 1) => sectionName({ tilt, side, d });
  assert.equal(s(0, 60), 'circle'); assert.equal(s(30, 60), 'ellipse'); assert.equal(s(60, 60), 'parabola'); assert.equal(s(75, 60), 'hyperbola'); assert.equal(s(90, 60), 'hyperbola');
  assert.equal(s(0, 60, 0), 'one point'); assert.equal(s(60, 60, 0), 'one line'); assert.equal(s(90, 60, 0), 'two intersecting lines');
});

test('solids have the measurements on their labels', () => {
  const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (const shape of ['prism', 'pyramid']) for (let n = 3; n <= 8; n++) {
    const { v } = mesh(shape, { n, s: 3, h: 4 });
    for (let i = 0; i < n; i++) assert.ok(Math.abs(len(v[i], v[(i + 1) % n]) - 3) < 1e-9);
    assert.ok(Math.abs(Math.max(...v.map((p) => p[2])) - Math.min(...v.map((p) => p[2])) - 4) < 1e-9);
  }
  const { lo, hi, cut } = split([[0, 0, 0], [2, 0, 0], [0, 2, 0]], [1, 0, 0], 1); assert.equal(lo.length, 4); assert.equal(hi.length, 3); assert.equal(cut.length, 2);
});

test('the eraser takes out only what it touches', () => {
  const s = { c: 'ink', w: 4, p: [[0, 0, 1], [200, 0, 1]] }, out = rub([s], [], 100, 0, 20);
  assert.equal(out.length, 2); assert.ok(out[0].p.at(-1)[0] < 80 && out[1].p[0][0] > 120); assert.deepEqual(out[1].p.at(-1), [200, 0, 1]);
  const same = [s]; assert.equal(rub(same, [], 100, 60, 20), same);
});

test('ink on a graph goes to the graph\'s units and back', () => {
  const c = { type: 'graph', x: 40, y: 20, w: 600, h: 400, view: { cx: 3, cy: -1, sx: 25, sy: 40 } }, p = [333.3, 222.2], q = toPage({}, c, fromPage(c, p));
  assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-3); assert.ok(HEAD > 0);
});

test('files are checked before they are opened', () => {
  for (const bad of [null, {}, { version: 2, pages: [{}] }, { version: 1, pages: [] }]) assert.throws(() => clean(bad));
  const { doc, lost } = clean({ version: 1, cur: 9, pages: [{ strokes: [{ c: 'evil', w: 1e9, p: [[1, 2, 1], [NaN, 1, 1]] }, { k: 'gone', p: [[1, 1, 1]] }], cards: [{ type: 'graph', eq: '<img src=x>' }, { type: 'graph', eq: 'y=x^2', x: 'a', view: { sx: -4 } }, { type: 'solid', shape: 'constructor' }, { type: 'solid', shape: 'box', dims: { l: -3 } }] }] });
  assert.equal(lost, 2); assert.equal(doc.cur, 0); assert.equal(doc.pages[0].cards.length, 2); assert.equal(doc.pages[0].strokes.length, 1); assert.equal(doc.pages[0].strokes[0].c, 'ink'); assert.equal(doc.pages[0].strokes[0].p.length, 1);
  assert.ok(doc.pages[0].cards[1].dims.l > 0); assert.deepEqual(clean(emptyDoc()).doc, emptyDoc());
  for (const s in SHAPES) assert.ok(defaults(s));
});

test('curves break at asymptotes and never join across them', () => {
  const w = 640, h = 420;
  for (const [s, runs] of [['y=1/x', 2], ['y=x^2', 1], ['y=(x^2-1)/(x-2)', 2], ['y=tan(x)', null], ['y=1/(x^2-4)', 3], ['y=sqrt(x)', 1], ['y=ln(x)', 1], ['y=x^(1/3)', 1], ['y=|x|/x', 2], ['y=tan(x^2)', null], ['y=(x^2-4)/(x-2)', 2]]) {
    const sol = solve(read(s)), v = fitView(sol, w, h), [x0, x1, y0, y1] = bounds(v, w, h), X = (x) => (x - x0) * v.sx, Y = (y) => (y1 - y) * v.sy;
    const r = trace(sol.f, x0, x1, [...sol.va, ...sol.holes.map((o) => o.x)].map((k) => k.v), X, Y, w, h);
    if (runs) assert.equal(r.length, runs, s);
    for (const pts of r) for (let i = 1; i < pts.length; i++) assert.ok(!(pts[i - 1][1] < 0 && pts[i][1] > h) && !(pts[i - 1][1] > h && pts[i][1] < 0), s);
    assert.ok(y0 < y1);
  }
});
