import test from 'node:test';
import assert from 'node:assert/strict';
import { solutions, unmeasured, shown, guess, num, mul, sqrt, add } from '../src/solve.js';
import { knife, plane, section, halves, cutLike, partForm } from '../src/slice.js';
import { merged, SAME } from '../src/join.js';
import { basis, outline, drawSolid } from '../src/solids.js';
import { centered } from '../src/shape.js';
import { FLATS } from '../src/forms.js';
import { clean, emptyDoc } from '../src/doc.js';
const S = (shape, dims, more = {}) => ({ id: 'a', type: 'solid', shape, dims, rot: [0.95, 0.36], zoom: 1, x: 0, y: 0, w: 300, h: 300, show: {}, ...more }), say = (c, k) => { const q = solutions(c).find((z) => z.k === k); return q && shown(q.v); }, F = (k, a, more = {}) => S('flat', {}, { pts: centered(FLATS[k][2](...a)).pts, round: k === 'circle', scaled: true, rot: [-Math.PI / 2, Math.PI / 2], ...more });

test('values are exact and rounded to three decimals', () => {
  const cone = S('cone', { r: 3, h: 4 }); assert.equal(say(cone, 'vol'), '12\\pi \\approx 37.699'); assert.equal(say(cone, 'slant'), '5'); assert.equal(say(cone, 'surf'), '24\\pi \\approx 75.398');
  assert.equal(say(S('sphere', { r: 3 }), 'vol'), '36\\pi \\approx 113.097'); assert.equal(say(S('cube', { s: 3 }), 'sd'), '3\\sqrt{3} \\approx 5.196'); assert.equal(say(S('box', { l: 3, w: 4, h: 5 }), 'sd'), '5\\sqrt{2} \\approx 7.071'); assert.equal(say(S('pyramid', { n: 4, s: 6, h: 4 }), 'surf'), '96'); assert.equal(say(S('cylinder', { r: 1.5, h: 2 }), 'vol'), '\\frac{9\\pi}{2} \\approx 14.137');
  assert.equal(say(S('pyramid', { n: 5, s: 2, h: 3 }), 'vol'), '\\approx 6.882'); assert.equal(shown(num(0.5)), '0.5'); assert.equal(shown(mul(num(1), sqrt(num(2)))), '\\sqrt{2} \\approx 1.414'); assert.equal(shown(guess(1 / 3)), '\\frac{1}{3} \\approx 0.333'); assert.equal(shown(add(num(0.1), num(0.2))), '0.3');
});
test('a size without a number is answered in letters', () => {
  const x = S('cube', { s: 3 }, { tags: { s: 'x' } }); assert.equal(say(x, 'vol'), 'x^{3}'); assert.equal(say(x, 'sd'), 'x \\sqrt{3}'); assert.equal(say(S('cylinder', { r: 2, h: 5 }, { tags: { r: 'r', h: 'h' } }), 'vol'), '\\pi r^{2} h'); assert.equal(say(S('cylinder', { r: 2, h: 5 }, { tags: { h: 'h' } }), 'vol'), '4\\pi h');
  assert.equal(say(F('rectangle', [3, 4], { scaled: false, tags: { s0: 'x', s1: 'y', s2: 'x', s3: 'y' } }), 'area'), 'x y'); assert.equal(say(F('triangle', [3, 4, 5], { scaled: false }), 'area'), '\\frac{a b}{2}'); assert.equal(say(F('triangle', [4, 5, 6], { scaled: false }), 'area'), undefined, 'a guess is never shown as a measurement');
  for (const c of [x, F('polygon', [5, 2], { scaled: false }), S('prism', { n: 5, s: 2, h: 4 }, { tags: { s: 's', h: 'h' } })]) for (const q of solutions(c)) assert.doesNotMatch(shown(q.v), /NaN|undefined|Infinity/);
});
test('flat shapes, cuts and pieces', () => {
  assert.equal(say(F('triangle', [3, 4, 5]), 'area'), '6'); assert.equal(say(F('triangle', [6, 5, 5]), 'area'), '12'); assert.equal(say(F('circle', [2]), 'area'), '4\\pi \\approx 12.566'); assert.equal(say(F('polygon', [6, 2]), 'area'), '6\\sqrt{3} \\approx 10.392'); assert.equal(say(F('rectangle', [3, 4]), 'diag'), '5');
  assert.equal(say(S('cube', { s: 2 }, { cut: [[1, 1, -1], [1, -1, 1], [-1, 1, 1]] }), 'cut'), '2\\sqrt{3} \\approx 3.464'); const half = S('part', {}, { like: { shape: 'sphere', dims: { r: 3 } }, by: [[3, 0, 0], [0, 3, 0], [-3, 0, 0]], side: '+' }); assert.equal(say(half, 'vol'), '18\\pi \\approx 56.549');
  assert.deepEqual(solutions(S('slice', { d: 1, tilt: 0, side: 60 })), []);
});
test('what was revealed is kept with the board, and drawn', () => {
  const { doc } = clean({ ...emptyDoc(), pages: [{ strokes: [], cards: [S('cone', { r: 3, h: 4 }, { solved: ['vol', 'slant', '<b>', 7] })] }] }); assert.deepEqual(doc.pages[0].cards[0].solved, ['vol', 'slant']);
  const g = new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } }); globalThis.document ||= { createElement: () => ({ getContext: () => g, addEventListener() {} }) }; let o = null; try { o = drawSolid(g, { ...S('pyramid', { n: 4, s: 6, h: 4 }), solved: ['slant', 'vol'] }, { fills: ['#111111', '#222222'], solid: [1, 2, 3], plane: [1, 2, 3], line: '#000000', section: '#000000', fold: '#111111', axis: '#000000', bg: '#ffffff' }, 300, 300); } catch (e) { if (!/WebGL|three|canvas/i.test(String(e))) throw e; } if (o) assert.ok(o.notes.includes('Volume: $48$'));
});

const view = basis({ rot: [0.95, 0.36] }), slash = (like, a, b) => { const c = knife(like, a, b, view, 0.25); return c && { ...plane(c), name: section(like, c).name }; }, near = (a, b) => Math.abs(a - b) < 1e-6;
test('the knife: common cuts first, and halfway when it is close', () => {
  const cube = { shape: 'cube', dims: { s: 3 } }; let q = slash(cube, [-3, 0.1], [3, 0.2]); assert.equal(q.name, 'square'); assert.ok(near(Math.abs(q.n[2]), 1) && near(q.d, 0)); q = slash(cube, [-3, -0.8], [3, -0.8]); assert.ok(near(Math.abs(q.n[2]), 1) && Math.abs(q.d) > 0.6);
  q = slash({ shape: 'cylinder', dims: { r: 2, h: 5 } }, [0.1, 4], [0, -4]); assert.equal(q.name, 'rectangle'); assert.ok(near(q.d, 0)); q = slash({ shape: 'cone', dims: { r: 2, h: 5 } }, [0, 4], [0.1, -4]); assert.equal(q.name, 'isosceles triangle'); q = slash({ shape: 'sphere', dims: { r: 2 } }, [-3, -2.9], [3, 3]); assert.ok(near(q.d, 0));
  q = slash({ shape: 'cylinder', dims: { r: 2, h: 5 } }, [-3, -1.6], [3, 1.6]); assert.equal(q.name, 'ellipse', 'an odd angle stays as it was drawn'); assert.equal(slash(cube, [-3, 9], [3, 9]), null); assert.equal(slash(cube, [0, 0], [0, 0]), null);
});
test('the knife cuts every solid without trouble, from any side', () => {
  let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647 - 0.5; for (const like of [{ shape: 'cube', dims: { s: 3 } }, { shape: 'box', dims: { l: 5, w: 2, h: 3 } }, { shape: 'prism', dims: { n: 5, s: 2, h: 4 } }, { shape: 'pyramid', dims: { n: 4, s: 3, h: 5 } }, { shape: 'cone', dims: { r: 2, h: 5 } }, { shape: 'cylinder', dims: { r: 2, h: 5 } }, { shape: 'sphere', dims: { r: 2 } }, { shape: 'part', like: { shape: 'sphere', dims: { r: 2 } }, by: [[2, 0, 0], [0, 2, 0], [-2, 0, 0]], side: '+' }]) for (let i = 0; i < 25; i++) { const v = basis({ rot: [r() * 6, r() * 3] }), c = knife(like, [r() * 8, r() * 8], [r() * 8, r() * 8], v, 0.25); if (c) assert.ok(plane(c) && section(like, c), JSON.stringify(like)); }
  for (const how of ['half', 'level', 'upright', 'front', 'diagonal']) for (const at of [0.3, 0.5]) assert.ok(section({ shape: 'box', dims: { l: 3, w: 4, h: 5 } }, cutLike({ shape: 'box', dims: { l: 3, w: 4, h: 5 } }, how, at)), how);
});

const box = (c) => { const P = outline(c).map(([x, y]) => [c.x + x, c.y + y]); return [Math.min(...P.map((p) => p[0])), Math.min(...P.map((p) => p[1])), Math.max(...P.map((p) => p[0])), Math.max(...P.map((p) => p[1]))]; };
test('two halves become the whole shape again, in the same place', () => {
  for (const [shape, dims] of [['sphere', { r: 2 }], ['cylinder', { r: 2, h: 5 }], ['cone', { r: 2, h: 5 }], ['cube', { s: 3 }], ['box', { l: 3, w: 4, h: 5 }], ['prism', { n: 6, s: 2, h: 4 }], ['pyramid', { n: 4, s: 3, h: 5 }]]) for (const by of halves({ shape, dims })) {
    const parts = ['-', '+'].map((side) => { const own = { type: 'solid', shape: 'part', like: { shape, dims }, by, side, dims: {} }; return { own, m: SAME, at: partForm(own).middle }; }), c = S('joined', {}, { parts }), q = merged(c); assert.equal(q.shape, shape); assert.deepEqual(Object.values(q.dims).sort(), Object.values(dims).sort()); box(q).forEach((v, i) => assert.ok(Math.abs(v - box(c)[i]) < 1.5, `${shape} ${v} ${box(c)[i]}`));
  }
});
test('a solid that was never measured leaves pieces without numbers', () => {
  const cube = { shape: 'cube', dims: { s: 3 }, tags: { s: 's' } }; assert.deepEqual(unmeasured({ shape: 'box', dims: { l: 3, w: 3, h: 1.5 } }, [cube]).tags, { l: 'l', w: 'w', h: 'h' }); assert.deepEqual(unmeasured({ shape: 'box', dims: { l: 3, w: 3, h: 1.5 } }, [{ ...cube, tags: {} }]), {}); assert.deepEqual(unmeasured({ shape: 'part', like: { shape: 'sphere', dims: { r: 2 } }, by: [[2, 0, 0], [0, 2, 0], [-2, 0, 0]], side: '+' }, [{ tags: { r: 'r' } }]).tags, { r: 'r' });
  const own = { type: 'solid', shape: 'box', dims: { l: 3, w: 3, h: 1.5 }, tags: { l: 'l', w: 'w', h: 'h' } }, q = merged(S('joined', {}, { parts: [{ own, m: SAME, at: [0, 0, -0.75] }, { own, m: SAME, at: [0, 0, 0.75] }] })); assert.equal(q.shape, 'cube'); assert.deepEqual(q.tags, { s: 's' }); assert.equal(say(q, 'vol'), 's^{3}');
});
test('two cubes make a cuboid, and other pairs stay joined pieces', () => {
  const own = { type: 'solid', shape: 'cube', dims: { s: 2 } }, two = (a, b, at) => merged(S('joined', {}, { parts: [{ own: a, m: SAME, at: at.map((v) => -v) }, { own: b, m: SAME, at }] })); const q = two(own, own, [1, 0, 0]); assert.equal(q.shape, 'box'); assert.deepEqual([q.dims.l, q.dims.w, q.dims.h].sort(), [2, 2, 4]);
  assert.equal(two({ type: 'solid', shape: 'cylinder', dims: { r: 1, h: 2 } }, { type: 'solid', shape: 'cone', dims: { r: 1, h: 2 } }, [0, 0, 1]).shape, 'joined'); assert.equal(two(own, { type: 'solid', shape: 'pyramid', dims: { n: 4, s: 2, h: 2 } }, [0, 0, 1]).shape, 'joined');
});
test('two right triangles make a rectangle, and two half circles a circle', () => {
  const T = { type: 'solid', shape: 'flat', dims: {}, pts: [[-2, -1.5], [2, -1.5], [-2, 1.5]], round: false, scaled: true }, turned = [-1, 0, 0, 0, -1, 0, 0, 0, 1], q = merged(S('joined', {}, { plane: true, rot: [-Math.PI / 2, Math.PI / 2], parts: [{ own: T, m: SAME, at: [0, 0, 0] }, { own: T, m: turned, at: [0, 0, 0] }] })); assert.equal(q.shape, 'flat'); assert.equal(q.pts.length, 4); assert.equal(q.scaled, true);
  const H = { type: 'solid', shape: 'flat', dims: {}, round: 'arc', scaled: true, pts: Array.from({ length: 49 }, (_, i) => [2 * Math.cos((i * Math.PI) / 48), 2 * Math.sin((i * Math.PI) / 48)]) }, c = merged(S('joined', {}, { plane: true, rot: [-Math.PI / 2, Math.PI / 2], parts: [{ own: H, m: SAME, at: [0, 0, 0] }, { own: H, m: turned, at: [0, 0, 0] }] })); assert.equal(c.round, true);
});
