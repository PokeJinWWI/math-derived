import test from 'node:test';
import assert from 'node:assert/strict';
import { areas, section, faceFlat, partForm } from '../src/slice.js';
import { cutCard, partCard, areaAt, eye } from '../src/solids.js';
import { transform, copy } from '../src/pick.js';
import { clean, emptyDoc } from '../src/doc.js';
import { fromInk, sides, angles, lean, radii, setRadius, isPara, circle } from '../src/shape.js';

const cube = { id: 'a', type: 'solid', shape: 'cube', dims: { s: 2 }, x: 0, y: 0, w: 400, h: 400, rot: [0.9, 0.4], zoom: 1, show: {}, cut: [[1, 0, 1], [1, 0, -1], [-1, 0, 1]] }; // straight down the middle
const area2 = (p) => { let s = [0, 0, 0]; for (let i = 2; i < p.length; i++) { const u = p[i - 1].map((v, k) => v - p[0][k]), w = p[i].map((v, k) => v - p[0][k]); s = [s[0] + u[1] * w[2] - u[2] * w[1], s[1] + u[2] * w[0] - u[0] * w[2], s[2] + u[0] * w[1] - u[1] * w[0]]; } return Math.hypot(...s) / 2; };
test('a cut divides the faces it crosses, and nothing is lost', () => {
  const l = areas(cube), keys = l.map((f) => f.key); assert.equal(keys.length, 10); assert.equal(new Set(keys).size, 10); assert.ok(Math.abs(l.reduce((s, f) => s + area2(f.p), 0) - 24) < 1e-9);
  for (const shape of ['cylinder', 'cone', 'sphere']) assert.ok(new Set(areas({ shape, dims: { r: 2, h: 4 }, cut: [[2, 0, 0], [0, 2, 0.3], [-2, 0, 0.1]] }).map((f) => f.key[0])).size <= 3);
});
test('a tap finds the cut first, then the face in front', () => {
  const { P } = eye(cube, 400, 400), [x, y] = P([0, 0, 0]); assert.equal(areaAt(cube, [x, y], 400, 400).cut, true); const whole = areaAt({ ...cube, cut: undefined }, [x, y], 400, 400); assert.equal(whole.cut, false); assert.match(whole.face, /^\d$/); assert.equal(areaAt(cube, [2, 2], 400, 400).face, undefined);
});
test('a cut that was pulled out is its own piece', () => {
  const k = eye(cube, 400, 400).k, q = { ...cutCard(cube, k), id: 'b', x: 500, y: 0, show: {} }; assert.equal(section(cube, cube.cut).name, 'square'); assert.ok(Math.abs(eye(q, q.w, q.h).k - k) < 0.02 * k);
  const p = { strokes: [], cards: [cube, q] }, only = { strokes: new Set(), cards: new Set(['a']) }, m = transform(p, only, { dx: 30, dy: 0 }).page; assert.equal(m.cards[0].x, 30); assert.equal(m.cards[1].x, 500);
  let n = 0; const two = copy(p, { strokes: new Set(), cards: new Set(['a', 'b']) }, () => `n${n++}`).page.cards; assert.equal(two[3].of, two[2].id);
  const read = (cards) => clean({ ...emptyDoc(), pages: [{ strokes: [], cards }] }).doc.pages[0].cards; assert.deepEqual(read([{ ...cube, out: ['+', 'f3', 'evil', 7] }])[0].out, ['+', 'f3']); assert.equal(read([q]).length, 0); assert.equal(read([{ ...cube, cut: undefined }, q]).length, 1);
});
const volume = (F) => Math.abs(F.faces.reduce((s, { p, n }) => { let v = 0; for (let i = 2; i < p.length; i++) { const [a, b, c] = [p[0], p[i - 1], p[i]]; v += area2([a, b, c]) * (a[0] * n[0] + a[1] * n[1] + a[2] * n[2]) / 3; } return s + v; }, 0));
test('the two parts of a cut solid add up to the whole', () => {
  const by = [[1, 0.2, 0.3], [-0.4, 1, 0.1], [-0.5, -0.8, -0.2]];
  for (const [shape, dims, whole] of [['cube', { s: 2 }, 8], ['box', { l: 2, w: 3, h: 4 }, 24], ['cylinder', { r: 1.5, h: 4 }, Math.PI * 9], ['cone', { r: 2, h: 3 }, Math.PI * 4], ['sphere', { r: 2 }, (32 * Math.PI) / 3], ['pyramid', { n: 4, s: 3, h: 3 }, 9]]) { const like = { shape, dims }, v = ['+', '-'].map((side) => volume(partForm({ like: { ...like }, by, side }))); assert.ok(v.every((x) => x > 0.05 * whole), shape); assert.ok(Math.abs(v[0] + v[1] - whole) < 0.02 * whole, `${shape} ${v}`); }
});
test('parts and faces are saved, follow their solid, and go away with it', () => {
  const k = eye(cube, 400, 400).k, part = { ...partCard(cube, k, '+'), id: 'p', x: 1, y: 2, show: {} }, side = { ...cutCard(cube, k, '3'), id: 'f', x: 1, y: 2, show: {} }, read = (cards) => clean(JSON.parse(JSON.stringify({ ...emptyDoc(), pages: [{ strokes: [], cards }] }))).doc.pages[0].cards;
  assert.ok(Math.abs(eye(part, part.w, part.h).k - k) < 0.02 * k); const l = read([cube, part, side]); assert.deepEqual(l.map((c) => c.id), ['a', 'p', 'f']); assert.deepEqual(l[1].by, cube.cut); assert.equal(read([part, side]).length, 0); assert.deepEqual(read([{ ...cube, cut: undefined }, part, side]).map((c) => c.id), ['a', 'f']); assert.equal(read([cube, { ...side, face: '77' }]).length, 1);
});
test('faces lie flat at their true size, round sides unrolled', () => {
  const roll = faceFlat({ shape: 'cylinder', dims: { r: 2, h: 5 } }, 's').flat, s = sides(roll); assert.ok(Math.abs(s[0] - 4 * Math.PI) < 1e-9 && Math.abs(s[1] - 5) < 1e-9);
  const cone = faceFlat({ shape: 'cone', dims: { r: 3, h: 4 } }, 's').flat, a = area2(cone.map((q) => [...q, 0])); assert.ok(Math.abs(a - 15 * Math.PI) < 0.1, a); assert.equal(faceFlat({ shape: 'sphere', dims: { r: 1 } }, 's'), null); assert.equal(faceFlat({ shape: 'prism', dims: { n: 3, s: 2, h: 4 } }, '0').name, 'equilateral triangle');
});
test('flat shapes change by their sizes', () => {
  const p = lean([[0, 0], [4, 0], [4, 3], [0, 3]], 60); assert.ok(isPara(p)); assert.ok(Math.abs(angles(p)[0] - 60) < 1e-6); assert.ok(Math.abs(sides(p)[0] - 4) < 1e-9 && Math.abs(sides(p)[1] - 3) < 1e-9);
  const o = circle(1).map(([x, y]) => [3 * x, 2 * y]), { e } = radii(o), q = setRadius(o, e, 1, 5), r = radii(q, e).r; assert.ok(Math.abs(r[0] - 3) < 0.01 && Math.abs(r[1] - 5) < 0.01);
});
test('cleaning up a sketch always finishes', () => { // corners close together at the end of the list once ran forever
  let s = 3; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const t0 = Date.now();
  for (let i = 0; i < 1500; i++) { const n = 3 + Math.floor(r() * 7), c = Array.from({ length: n }, (_, j) => { const a = (2 * Math.PI * (j + r() * 0.6)) / n; return [200 + 100 * Math.cos(a) * (0.4 + r()), 200 + 100 * Math.sin(a) * (0.4 + r())]; }); fromInk([[...c, c[0]].flatMap((q, j, l) => (j ? Array.from({ length: 8 }, (_, k) => [l[j - 1][0] + ((q[0] - l[j - 1][0]) * k) / 7 + r() * 5, l[j - 1][1] + ((q[1] - l[j - 1][1]) * k) / 7 + r() * 5]) : []))]); }
  assert.ok(Date.now() - t0 < 20000);
});
