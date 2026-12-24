import test from 'node:test';
import assert from 'node:assert/strict';
import { netForm, opening, unfolds, turnedFor } from '../src/net.js';
import { halves, bodyForm } from '../src/slice.js';
import { standard } from '../src/forms.js';
import { eye, pickPoint, cornerNear, basis, defaults } from '../src/solids.js';
import { cornersOf } from '../src/slice.js';
import { clean, emptyDoc } from '../src/doc.js';
import { sketchOf } from '../src/sketch.js';
import { CUBES, drawn } from './cubes.js';
import { write, items } from './ink.js';
const base = { id: 'a', type: 'solid', rot: [0.95, 0.36], zoom: 1, show: {}, x: 0, y: 0, w: 400, h: 400 }, dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), area = (F) => F.reduce((t, { p, n }) => { let s = [0, 0, 0]; for (let i = 2; i < p.length; i++) { const u = p[i - 1].map((v, k) => v - p[0][k]), w = p[i].map((v, k) => v - p[0][k]); s = [s[0] + u[1] * w[2] - u[2] * w[1], s[1] + u[2] * w[0] - u[0] * w[2], s[2] + u[0] * w[1] - u[1] * w[0]]; } return t + Math.hypot(...s) / 2; }, 0);
const solids = ['cube', 'box', 'prism', 'pyramid', 'cylinder', 'cone'].map((shape) => ({ ...base, shape, dims: defaults(shape) })), more = [...solids, ...solids.flatMap((c) => halves(standard(c)).slice(0, 2).map((by) => ({ ...base, dims: {}, shape: 'part', like: standard(c), by, side: '+' }))), { ...base, shape: 'prism', dims: { n: 8, s: 2, h: 1 } }, { ...base, shape: 'pyramid', dims: { n: 7, s: 1, h: 6 } }], net = (c, open) => ({ ...base, shape: 'net', from: c, dims: { open }, ...opening(c) });
test('a net is flat, keeps every face, and never overlaps itself', () => {
  for (const c of more) {
    const name = `${c.shape} ${c.like?.shape || ''}`, F = netForm(net(c, 100)), n = F.faces[0].n, whole = bodyForm(standard(c)).faces; assert.equal(F.faces.length, whole.length, name); assert.ok(F.faces.every((f) => dot(f.n, n) > 1 - 1e-6), `${name} is flat`); assert.ok(Math.abs(area(F.faces) - area(whole)) < 1e-6 * area(whole));
    const e = F.faces[0].p[1].map((v, i) => v - F.faces[0].p[0][i]), l = Math.hypot(...e), u = e.map((v) => v / l), w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], Q = F.faces.map((f) => f.p.map((p) => [dot(p, u), dot(p, w)])), hit = (p, l2) => { let s = 0; return l2.every((a, i) => { const b = l2[(i + 1) % l2.length], c2 = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), k = Math.hypot(b[0] - a[0], b[1] - a[1]); if (k < 1e-9) return true; if (Math.abs(c2 / k) < 1e-3) return false; s ||= Math.sign(c2); return Math.sign(c2) === s; }); };
    Q.forEach((q, i) => { const m = [0, 1].map((k) => q.reduce((t, p) => t + p[k], 0) / q.length); assert.ok(!Q.some((r, j) => j !== i && hit(m, r)), `${name} overlaps`); });
  }
});
test('closed, a net is the solid itself, and open it faces the eye', () => { for (const c of more) { const F = netForm(net(c, 0)), far = (l) => { const P = l.flatMap((f) => f.p); return [0, 1, 2].reduce((t, k) => t + Math.max(...P.map((p) => p[k])) - Math.min(...P.map((p) => p[k])), 0); }; assert.ok(Math.abs(far(F.faces) - far(bodyForm(standard(c)).faces)) < 1e-6); const n = net(c, 100), { back } = basis({ ...n, ...turnedFor(n) }); assert.ok(Math.abs(dot(netForm(n).faces[0].n, back)) > 1 - 1e-6, c.shape); } });
test('a ball has no net, and a net survives saving with its pieces', () => {
  assert.equal(unfolds({ ...base, shape: 'sphere', dims: { r: 2 } }), false); const cut = halves(standard(solids[1]))[0], n = net({ ...solids[1], cut, out: ['+'] }, 60), read = (cards) => clean(JSON.parse(JSON.stringify({ ...emptyDoc(), pages: [{ strokes: [], cards }] }))).doc.pages[0].cards, l = read([n, { ...base, id: 'p', shape: 'part', of: 'a', side: '+', dims: {} }]);
  assert.equal(l.length, 2); assert.equal(l[0].dims.open, 60); assert.deepEqual(l[0].from.cut, cut); assert.deepEqual(l[1].by, cut); for (const bad of [{ from: null }, { from: { shape: 'sphere', type: 'solid', dims: { r: 2 } } }, { views: [1, 2] }]) assert.equal(read([{ ...n, ...bad }]).length, 0);
});
test('a cut catches on corners in front only, and not on the middle of an edge', () => {
  const c = { ...base, shape: 'cube', dims: { s: 2 } }, { P, back } = eye(c, 400, 400), L = cornersOf(standard(c)); let hidden = 0;
  L.forEach((q, i) => { const front = q.p.some((v, k) => v * back[k] > 0), at = P(q.p), got = pickPoint(c, at, 400, 400, 20), on = Math.max(...got.map((v, k) => Math.abs(v - q.p[k]))) < 1e-9; assert.equal(on, front, `${q.p}`); assert.equal(cornerNear(c, at, 400, 400, 6), front ? i : -1); if (!front) { hidden++; assert.ok(got.some((v, k) => Math.abs(Math.abs(v) - 1) < 1e-6 && v * back[k] > 0)); } }); assert.equal(hidden, 1);
  const [x, y] = P([1, 0.1, 1]), z = pickPoint(c, [x, y], 400, 400); assert.ok(Math.abs(z[1] - 0.1) < 1e-6, `${z}`); // stays where it was tapped
});
const P = (...p) => drawn(p, 5), rect = (x, y, w, h) => [P([x, y], [x + w, y], [x + w, y + h], [x, y + h], [x + 1, y + 2])], tri = (x, y, s) => [P([x, y + s], [x + s / 2, y], [x + s, y + s], [x + 2, y + s])], ring = (x, y, r) => [Array.from({ length: 40 }, (_, i) => [x + r * Math.cos((i / 39) * 6.28), y + r * Math.sin((i / 39) * 6.28)])], cube = (x, y, s) => { const f = CUBES.middle.flat(), a = Math.min(...f.map((p) => p[0])), b = Math.min(...f.map((p) => p[1])); return CUBES.middle.map((l) => drawn(l).map((q) => [x + (q[0] - a) * s, y + (q[1] - b) * s])); };
test('a shape next to another shape is never its label', () => {
  for (const [n, a] of Object.entries({ rect: rect(100, 100, 200, 150), tri: tri(100, 100, 180), ring: ring(200, 200, 90), cube: cube(100, 100, 1.2) })) { const x = Math.max(...a.flat().map((p) => p[0])) + 15; for (const s of [35, 60, 100]) for (const [m, b] of Object.entries({ rect: rect(x, 140, s, s * 0.8), tri: tri(x, 140, s), ring: ring(x + s / 2, 180, s / 2), cube: cube(x, 140, s / 145) })) { const q = sketchOf([...a, ...b]); assert.equal(q.labels.length, 0, `${n} ${m} ${s}`); assert.equal(q.others.length, 1); assert.ok(!b.some((l) => q.drawing.includes(l))); } }
});
test('writing next to a shape is still its label', { skip: !items && 'no handwriting in this copy' }, () => { const T = tri(100, 100, 200); for (const h of [24, 40]) for (const t of ['1', '3', '4', '5', '6', '8', '9', 'x', 'a', '10', '20', '100', '40°']) for (const [x, y] of [[200, 345], [330, 180]]) { const q = sketchOf([...T, ...write(t, x + (x > 300 ? h * 0.4 * t.length : 0), y, h)]); assert.equal(q.labels.length, 1, `${t} ${h} ${x}`); assert.equal(q.others.length, 0); } });
