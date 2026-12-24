import test from 'node:test';
import assert from 'node:assert/strict';
import { fromInk, centered, polyName, angles, sides, signed, convex, part, fill, axes, circle, tidy, setSide, sideRange, letters } from '../src/shape.js';
import { basis, turned } from '../src/solids.js';
import { makeRoom, core, area } from '../src/pick.js';
import { edgeAt } from '../src/dock.js';
import { pull, fold, spin, spinName, nameOf, standard, axisOf, wayOf, form, FLATS } from '../src/forms.js';
import { section, plane } from '../src/slice.js';
import { readShape, pickPoint, eye, SHAPES, defaults, faces3 } from '../src/solids.js';
import { readAll, solveAll } from '../src/equation.js';
import { fitAll, bounds } from '../src/graph.js';
import { clean } from '../src/doc.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);
let seed = 7; const shake = (k) => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647 - 0.5) * 2 * k; };
/** A hand-drawn path through these points. */
const drawn = (p, k = 3) => p.slice(1).flatMap((b, i) => Array.from({ length: 20 }, (_, j) => [p[i][0] + ((b[0] - p[i][0]) * j) / 19 + shake(k), p[i][1] + ((b[1] - p[i][1]) * j) / 19 + shake(k)]));
const name = (...s) => { const q = fromInk(s); return q && (q.round ? 'circle' : polyName(q.pts)); };

test('rough sketches become clean shapes', () => {
  assert.equal(name(drawn([[100, 300], [200, 100], [300, 305], [104, 296]])), 'isosceles triangle');
  assert.equal(name(drawn([[100, 100], [100, 300], [250, 304], [98, 103]])), 'right triangle');
  assert.equal(name(drawn([[100, 100], [300, 106], [296, 205], [102, 200], [101, 98]])), 'rectangle');
  assert.equal(name(drawn([[100, 100], [205, 103], [200, 201], [98, 200], [101, 98]])), 'square');
  assert.equal(name(drawn(Array.from({ length: 41 }, (_, i) => [200 + 80 * Math.cos((i / 40) * 6.35), 200 + 84 * Math.sin((i / 40) * 6.35)]), 1)), 'circle');
  assert.equal(name(drawn([[100, 300], [200, 100]]), drawn([[205, 95], [310, 290]]), drawn([[305, 300], [95, 304]])), 'isosceles triangle'); // three strokes
  assert.equal(name(drawn([[100, 100], [300, 110]])), null); assert.equal(name(drawn([[0, 0], [100, 0], [100, 100]])), null); assert.equal(fromInk([]), null);
});
test('a line across a sketch is kept as the fold line', () => {
  const q = fromInk([drawn([[100, 300], [200, 100], [300, 300], [100, 300]]), drawn([[140, 220], [262, 222]])]); assert.ok(q.line);
  const { pts, move } = centered(q.pts, 0.02), w = wayOf(pts, ...q.line.map(move)); assert.equal(w.way, 0); assert.ok(w.at > 0.35 && w.at < 0.45, String(w.at));
});
test('polygons', () => {
  assert.equal(polyName(FLATS.triangle[2](3, 4, 5)), 'right triangle'); near(angles(FLATS.triangle[2](3, 4, 5)).reduce((a, b) => a + b), 180); assert.equal(FLATS.triangle[2](1, 2, 3), null);
  assert.deepEqual(sides(FLATS.triangle[2](5, 6, 7)).map((v) => +v.toFixed(9)), [5, 6, 7]); assert.equal(polyName(FLATS.polygon[2](6, 2)), 'regular hexagon');
  const dent = [[0, 0], [4, 0], [4, 4], [2, 1], [0, 4]]; assert.ok(!convex(dent)); assert.equal(fill(dent).length, 3); near(fill(dent).reduce((s, t) => s + signed(t.map((i) => dent[i])), 0), signed(dent));
  const h = part([[0, 0], [4, 0], [4, 4], [0, 4]], [0, 1], [1, 0]); near(Math.abs(signed(h.right)), 4); near(Math.abs(signed(h.left)), 12); assert.equal(h.ends.length, 2);
  assert.equal(polyName(tidy([[0, 0], [100, 4], [98, 52], [-2, 49]])), 'rectangle');
});
/** Volume from the faces, by the divergence theorem. Also shows that every face points outward and nothing is missing. */
const volume = (F) => F.faces.reduce((v, { p, n }) => { for (let i = 2; i < p.length; i++) { const [a, b, c] = [p[0], p[i - 1], p[i]], u = b.map((x, k) => x - a[k]), w = c.map((x, k) => x - a[k]), x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], area = Math.hypot(...x) / 2; v += (area * (a[0] * n[0] + a[1] * n[1] + a[2] * n[2])) / 3; } return v; }, 0);
const flat = (t, more) => { const q = readShape(t); return { type: 'solid', ...q, rot: [0.9, 0.4], zoom: 1, ...more }; };
test('spinning makes the right solids', () => {
  const tri = flat('triangle(3,4,5)'), list = axes(tri.pts), names = list.map((x) => spinName(tri.pts, false, x)); assert.deepEqual([...names].sort(), ['Cone', 'Cone', 'Two cones']);
  for (const [t, nm] of [['triangle(3,4,5)', 'Cone'], ['rectangle(3,4)', 'Cylinder'], ['circle(2)', 'Sphere'], ['triangle(4,5,5)', 'Cone']]) { const c = flat(t, { shape: 'spin', dims: { turn: 360 } }), n = axes(c.pts, c.round).length; assert.ok(Array.from({ length: n }, (_, axis) => nameOf({ ...c, axis })).includes(nm), t); }
  list.forEach((_, axis) => { const c = { ...tri, shape: 'spin', dims: { turn: 360 }, axis }, x = axisOf(c), F = spin(tri.pts, false, x, 360, 720), v = volume(F); near(v, spinName(tri.pts, false, x) === 'Cone' ? (Math.PI * F.R ** 2 * F.H) / 3 : (Math.PI * 2.4 ** 2 * 5) / 3, 0.01); });
  near(volume(spin(circle(2), true, { o: [0, 0], e: [0, 1], half: true }, 360, 400)), (4 / 3) * Math.PI * 8, 0.2); near(volume(spin(tri.pts, false, list[0], 90, 720)), volume(spin(tri.pts, false, list[0], 360, 720)) / 4, 0.01);
  const cone = standard({ ...tri, shape: 'spin', dims: { turn: 360 } }); assert.equal(cone.shape, 'cone'); near(cone.dims.r * cone.dims.h, 12);
});
test('cones stand on their base', () => { for (const t of ['triangle(3,4,5)', 'triangle(4,5,5)']) for (let axis = 0; axis < 4; axis++) { const c = flat(t, { shape: 'spin', dims: { turn: 360 }, axis }); if (nameOf(c) !== 'Cone') continue; const p = form(c).faces.flatMap((f) => f.p), low = Math.min(...p.map((q) => q[2])); assert.ok(p.some((q) => Math.abs(q[2] - low) < 1e-9 && Math.hypot(q[0], q[1]) > 1)); } });
test('pulling and folding', () => {
  const tri = flat('triangle(3,4,5)'); near(volume(pull(tri.pts, 2)), 12); near(volume(pull(circle(1), 3, true)), 3 * Math.PI, 0.02); near(volume(pull([[0, 0], [4, 0], [4, 4], [2, 1], [0, 4]], 1)), 10);
  assert.equal(nameOf({ ...tri, shape: 'pull', dims: { h: 2 } }), 'Prism with a right triangle base'); assert.equal(nameOf(flat('triangle(4,4,4)', { shape: 'pull', dims: { h: 2 } })), 'Prism with an equilateral triangle base');
  const F = (a) => fold(tri.pts, 0, 0.5, a); assert.ok(F(180).faces.every((f) => f.p.every((q) => Math.abs(q[2]) < 1e-9))); assert.ok(F(90).faces.filter((f) => f.group).flatMap((f) => f.p).every((q) => q[2] > -1e-9)); near(Math.max(...F(90).faces.flatMap((f) => f.p).map((q) => q[2])), (Math.max(...tri.pts.map((q) => q[1])) - Math.min(...tri.pts.map((q) => q[1]))) / 2);
});
const box = { shape: 'cube', dims: { s: 2 } };
test('slicing gives the true shape', () => {
  const hex = section(box, [[1, 0, -1], [0, 1, -1], [1, -1, 0]]); assert.equal(hex.name, 'regular hexagon'); hex.angles.forEach((a) => near(a, 120));
  const tri = section(box, [[1, 1, 0], [1, 0, 1], [0, 1, 1]]); assert.equal(tri.name, 'equilateral triangle'); assert.equal(section(box, [[1, 1, 1], [-1, 1, 1], [1, -1, -1]]).name, 'rectangle'); assert.equal(section(box, [[1, 0, 0], [0, 1, 0], [-1, 0, 0]]).name, 'square');
  assert.equal(plane([[0, 0, 0], [1, 1, 1], [2, 2, 2]]), null);
  const cyl = { shape: 'cylinder', dims: { r: 1, h: 6 } }, cone = { shape: 'cone', dims: { r: 2, h: 4 } }, by = (c, n, d) => { const e = Math.abs(n[2]) > 0.99 ? [1, 0, 0] : [-n[1] || 0, n[0] || 0, 0].map((v, _, a) => v / (Math.hypot(...a) || 1)), f = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]], o = n.map((v) => v * d); return section(c, [o, o.map((v, i) => v + e[i]), o.map((v, i) => v + f[i])])?.name; };
  const s = (deg) => [Math.sin((deg * Math.PI) / 180), 0, Math.cos((deg * Math.PI) / 180)], side = (Math.atan2(4, 2) * 180) / Math.PI;
  assert.equal(by(cyl, [0, 0, 1], 1), 'circle'); assert.equal(by(cyl, s(30), 0), 'ellipse'); assert.equal(by(cyl, [1, 0, 0], 0.5), 'rectangle'); assert.equal(by(cyl, s(80), 0), 'part of an ellipse');
  assert.equal(by(cone, [0, 0, 1], 0), 'circle'); assert.equal(by(cone, s(20), 0), 'ellipse'); assert.equal(by(cone, s(side), 0.2), 'part of a parabola'); assert.equal(by(cone, [1, 0, 0], 0.5), 'part of a hyperbola'); assert.equal(by(cone, [1, 0, 0], 0), 'isosceles triangle');
  assert.equal(by({ shape: 'sphere', dims: { r: 2 } }, s(40), 1), 'circle'); assert.equal(by({ shape: 'sphere', dims: { r: 2 } }, s(40), 3), undefined);
});
test('taps land on corners, middles and faces', () => {
  const c = { ...box, type: 'solid', rot: [0.95, 0.36], zoom: 1 }, { P, back } = eye(c, 400, 400);
  assert.deepEqual(pickPoint(c, P([1, 1, 1]).map((v) => v + 4), 400, 400), [1, 1, 1]); { const m = pickPoint(c, P([1, 0, 1]).map((v) => v - 3), 400, 400); near(m[0], 1); near(m[2], 1); assert.notEqual(m[1], 0); } assert.equal(pickPoint(c, [2, 2], 400, 400), null);
  const f = pickPoint(c, P([1, 0.45, 0.4]), 400, 400, 5); near(f[0], 1); near(f[1], 0.45); near(f[2], 0.4);
  const s = { shape: 'sphere', dims: { r: 2 }, rot: [0.95, 0.36], zoom: 1 }, q = pickPoint(s, [220, 190], 400, 400); near(Math.hypot(...q), 2); assert.ok(q.reduce((t, v, i) => t + v * back[i], 0) > 0);
  for (const shape of ['cylinder', 'cone', 'prism', 'pyramid', 'box']) assert.ok(pickPoint({ shape, dims: defaults(shape), rot: [0.95, 0.36], zoom: 1 }, [200, 210], 400, 400), shape); assert.ok(faces3({ shape: 'pull', dims: { h: 1 }, pts: circle(1, 6) }).length === 8);
});
test('several equations share letters and a window', () => {
  const q = readAll('y = x^2 - 3; y = A sin(x) + B'), s = solveAll(q, { A: 1, B: 0 }); assert.deepEqual(q.params, ['A', 'B']); near(s[0].f(2), 1); near(s[1].f(1), Math.sin(1));
  const v = fitAll(s, 600, 420), b = bounds(v, 600, 420); assert.ok(b[0] <= -6 && b[1] >= 6 && b[2] <= -3 && b[3] >= 1); assert.equal(readAll('y=x').eqs.length, 1); for (const bad of ['', ';', 'y=x; y=', 'y=1;y=2;y=3;y=4;y=5;y=6']) assert.throws(() => readAll(bad));
});
test('shapes and cuts survive saving', () => {
  const c = { id: 'a', x: 0, y: 0, w: 400, h: 360, ...flat('triangle(3,4,5)', { shape: 'fold', dims: { angle: 60, at: 0.4 }, way: 0.5 }), show: {} }, k = { id: 'b', x: 0, y: 0, w: 400, h: 300, type: 'solid', rot: [0, 0], zoom: 1, show: { angles: false }, ...box, cut: [[1, 1, 1], [1, 0, 1], [0, 0, -1]] };
  const { doc, lost } = clean(JSON.parse(JSON.stringify({ version: 1, cur: 0, pages: [{ cards: [c, k, { type: 'solid', shape: 'spin' }, { type: 'solid', shape: 'cube', dims: { s: 2 }, cut: ['x'] }, { type: 'graph', eq: 'y=x; y=2x' }] }] })));
  assert.equal(lost, 1); const [a, b, piece, d, g] = doc.pages[0].cards; assert.equal(piece.shape, 'flat'); assert.equal(piece.sec, true); assert.ok(piece.pts.length > 2); assert.equal(piece.of, 'b'); assert.equal(b.w, 200); assert.equal(piece.show.deg, false); assert.deepEqual(clean(JSON.parse(JSON.stringify(doc))).doc, doc); // an older board: the flat cut becomes a card of its own, once
  assert.deepEqual(a.pts, c.pts); assert.deepEqual(a.dims, c.dims); assert.equal(a.way, 0.5); assert.deepEqual(b.cut, k.cut); assert.equal(b.show.angles, false); assert.equal(d.cut, undefined); assert.equal(g.eq, 'y=x; y=2x');
  for (const s in SHAPES) assert.ok(defaults(s)); for (const bad of ['triangle(1,2,3)', 'polygon(2,1)', 'circle()', 'rectangle(a,2)']) assert.throws(() => readShape(bad), bad);
});

/** A circle the way people draw one: wobbly, tilted, a little oval, and not quite closed. */
const loop = (stretch, wobble, gap) => { const a0 = shake(3), p = shake(3), t = shake(1.5); return Array.from({ length: 60 }, (_, i) => { const a = a0 + (i / 59) * (2 * Math.PI - gap), r = 80 * (1 + wobble * Math.sin(2 * a + p)), x = r * Math.cos(a) * stretch, y = r * Math.sin(a); return [300 + x * Math.cos(t) - y * Math.sin(t), 300 + x * Math.sin(t) + y * Math.cos(t)]; }); };
test('hand-drawn circles are circles, ovals are ovals, and polygons keep their corners', () => {
  for (const [s, w, g] of [[1, 0.02, 0], [1.1, 0.05, 0.1], [1.1, 0.04, 0.5], [1.12, 0.03, -0.4]]) for (let i = 0; i < 40; i++) assert.equal(fromInk([loop(s, w, g)])?.round, true, `${s} ${w} ${g}`);
  for (let i = 0; i < 40; i++) assert.equal(fromInk([loop(1.8, 0.02, 0.1)])?.round, 'oval');
  for (const n of [5, 6, 8]) for (let i = 0; i < 40; i++) { const a = shake(3), q = fromInk([drawn(Array.from({ length: n + 1 }, (_, j) => [300 + 90 * Math.cos(a + (j / n) * 2 * Math.PI), 300 + 90 * Math.sin(a + (j / n) * 2 * Math.PI)]), 1)]); assert.equal(q?.round, false); assert.equal(q.pts.length, n); }
});
test('changing one side', () => {
  const t = FLATS.triangle[2](3, 4, 5); for (let i = 0; i < 3; i++) { const s = sides(t), [lo, hi] = sideRange(t, i), v = (lo + hi) / 2, q = sides(setSide(t, i, v)); near(q[i], v); near(q[(i + 1) % 3], s[(i + 1) % 3]); near(q[(i + 2) % 3], s[(i + 2) % 3]); assert.ok(sides(setSide(t, i, 99))[i] <= hi + 1e-9); assert.ok(signed(setSide(t, i, v)) > 0); }
  assert.deepEqual(sides(setSide(FLATS.rectangle[2](3, 4), 0, 7)).map((v) => +v.toFixed(6)), [7, 4, 7, 4]); sides(setSide(FLATS.polygon[2](6, 2), 2, 5)).forEach((v) => near(v, 5));
  const L = letters(centered(FLATS.triangle[2](6, 5, 5)).pts); assert.equal(L.corners[2], 'A'); assert.deepEqual(L.corners, ['B', 'C', 'A']); assert.deepEqual(L.sides, ['a', 'b', 'c']); // side a is across from A
});
test('turning a model', () => {
  const c = { shape: 'cube', dims: { s: 2 }, rot: [0.95, 0.36], zoom: 1 }, b = basis(c), full = { ...c, ...turned(c, [1, 0, 0], Math.PI * 2) }; basis(full).back.forEach((v, i) => near(v, b.back[i]));
  let q = c; for (let i = 0; i < 500; i++) q = { ...q, ...turned(q, [i % 3 === 0, i % 3 === 1, i % 3 === 2].map(Number), 0.3) }; const z = basis(q); near(Math.hypot(...z.right), 1); near(z.right.reduce((s, v, i) => s + v * z.up[i], 0), 0);
});
test('neighbors make room, writing stays put, and nothing ends up overlapping', () => {
  const S = (id, x, y, more) => ({ id, type: 'solid', shape: 'cube', dims: { s: 3 }, rot: [1, 0.3], x, y, w: 300, h: 300, ...more }), hits = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], ink = { c: 'ink', w: 4, p: [[900, 100, 1], [950, 150, 1]] };
  const p = { strokes: [ink], cards: [S('a', 0, 0, { w: 600, cut: [1, 2, 3] }), S('b', 320, 0), S('c', 640, 0), S('d', 320, 320)] }, q = makeRoom(p, 'a'); assert.equal(q.cards[0], p.cards[0]); assert.deepEqual(q.strokes, p.strokes);
  q.cards.forEach((x, i) => q.cards.slice(i + 1).forEach((y) => assert.ok(!hits(core(x), core(y)), `${x.id} ${y.id}`))); const far = { strokes: [], cards: [S('a', 0, 0), S('b', 2000, 0)] }; assert.equal(makeRoom(far, 'a'), far);
  const m = area(S('m', 100, 100, { mini: true })); assert.equal(m[2] - m[0], 60);
});
test('tools hold on to their edge', () => {
  assert.equal(edgeAt(1590, 400, 1600, 900, null), 'right'); assert.equal(edgeAt(1590, 5, 1600, 900, 'right'), 'right'); assert.equal(edgeAt(1520, 400, 1600, 900, 'right'), 'right'); assert.equal(edgeAt(1450, 400, 1600, 900, 'right'), null); assert.equal(edgeAt(800, 450, 1600, 900, null), null); assert.equal(edgeAt(1400, 6, 1600, 900, 'right'), 'top');
});
