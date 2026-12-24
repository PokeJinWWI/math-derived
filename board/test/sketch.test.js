import test from 'node:test';
import assert from 'node:assert/strict';
import { solidFrom, sketchOf, pausedSketch } from '../src/sketch.js';
import { CUBES, drawn } from './cubes.js';
import { write, items } from './ink.js';
import { mesh, SHAPES } from '../src/solids.js';
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
/** A hand-drawn line: ends miss a little, the middle sways. */
const hand = (P, most) => { const shake = Math.min(most, 0.12 * P.reduce((t, q, i) => (i ? t + Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) : 0), 0)), off = () => [rnd() * shake * 2, rnd() * shake * 2], s = off(), e = off(), b = rnd() * shake; return P.map((q, i) => { const t = i / (P.length - 1 || 1); return [q[0] + s[0] * (1 - t) + e[0] * t + b * Math.sin(Math.PI * t) + rnd() * 0.8, q[1] + s[1] * (1 - t) + e[1] * t + b * Math.sin(Math.PI * t) + rnd() * 0.8]; }); };
const line = (a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]), arc = (x, y, a, b, t0, t1, n = 50) => Array.from({ length: n + 1 }, (_, i) => { const t = t0 + ((t1 - t0) * i) / n; return [x + a * Math.cos(t), y + b * Math.sin(t)]; }), path = (...p) => p.slice(1).flatMap((q, i) => line(p[i], q).slice(i ? 1 : 0));
const dashes = (a, b, n = 6) => Array.from({ length: n }, (_, i) => line([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n], [a[0] + ((b[0] - a[0]) * (i + 0.55)) / n, a[1] + ((b[1] - a[1]) * (i + 0.55)) / n], 5));
const T = 2 * Math.PI;
const A = [100, 200], B = [260, 200], C = [260, 360], F = [100, 360], up = (q) => [q[0] + 70, q[1] - 60];
export const SKETCHES = {
  sphere: [[arc(200, 200, 100, 100, 0, T), arc(200, 200, 100, 28, 0, Math.PI)], [arc(200, 200, 100, 95, 1, T + 1), arc(200, 200, 98, 30, 0, T)]],
  cylinder: [[arc(200, 100, 80, 24, 0, T), line([120, 100], [120, 300]), line([280, 100], [280, 300]), arc(200, 300, 80, 24, Math.PI, 0)], [arc(200, 100, 80, 24, 0, T), arc(200, 300, 80, 24, 0, T), line([120, 100], [120, 300]), line([280, 100], [280, 300])], [arc(100, 200, 25, 70, 0, T), arc(320, 200, 25, 70, 0, T), line([100, 130], [320, 130]), line([100, 270], [320, 270])]],
  cone: [[arc(200, 300, 90, 26, 0, T), path([110, 300], [200, 90], [290, 300])], [line([200, 90], [110, 300]), line([200, 90], [290, 300]), arc(200, 300, 90, 26, Math.PI, 0)]],
  cube: [[path(A, B, C, F, A), line(A, up(A)), line(B, up(B)), line(C, up(C)), path(up(A), up(B), up(C))], [path(A, B, C, F, A), path(up(A), up(B), up(C), up(F), up(A)), line(A, up(A)), line(B, up(B)), line(C, up(C)), line(F, up(F))]],
  box: [[path([80, 200], [330, 200], [330, 320], [80, 320], [80, 200]), line([80, 200], [150, 150]), line([330, 200], [400, 150]), line([330, 320], [400, 270]), path([150, 150], [400, 150], [400, 270]), ...dashes([80, 320], [150, 270], 4), ...dashes([150, 270], [150, 150]), ...dashes([150, 270], [400, 270], 9)]],
  pyramid4: [[path([200, 80], [90, 260], [200, 320], [330, 270], [200, 80]), line([200, 80], [200, 320])], [path([90, 280], [240, 310], [340, 250], [190, 225], [90, 280]), ...[[90, 280], [240, 310], [340, 250], [190, 225]].map((q) => line([215, 70], q))]],
  pyramid3: [[path([200, 80], [90, 270], [230, 330], [330, 260], [200, 80]), line([200, 80], [230, 330]), ...dashes([90, 270], [330, 260], 8)]],
  prism3: [[path([100, 300], [160, 180], [220, 300], [100, 300]), line([160, 180], [330, 120]), line([220, 300], [390, 240]), line([330, 120], [390, 240]), ...dashes([100, 300], [270, 240]), ...dashes([270, 240], [390, 240], 5), ...dashes([270, 240], [330, 120])], [path([100, 300], [160, 180], [220, 300], [100, 300]), line([160, 180], [330, 120]), line([220, 300], [390, 240]), line([330, 120], [390, 240]), ...dashes([100, 300], [270, 240])]],
  prism6: [[...(() => { const h = Array.from({ length: 6 }, (_, i) => [200 + 100 * Math.cos((T * i) / 6 + 0.2), 120 + 34 * Math.sin((T * i) / 6 + 0.2)]), d = h.map((q) => [q[0], q[1] + 190]); return [path(...h, h[0]), path(...d, d[0]), ...h.map((q, i) => line(q, d[i]))]; })()]],
};
const want = { pyramid4: ['pyramid', 4], pyramid3: ['pyramid', 3], prism3: ['prism', 3], prism6: ['prism', 6] };
test('sketched solids are recognized, shaky lines included', () => {
  const miss = {}; let all = 0, wrong = 0;
  for (const [name, list] of Object.entries(SKETCHES)) list.forEach((s, v) => { const [shape, n] = want[name] || [name]; for (let i = 0; i < 40; i++) { all++; const k = 0.8 + rnd(), t = rnd() * 0.12, c = Math.cos(t), z = Math.sin(t), got = solidFrom(s.map((p) => hand(p, 5)).map((p) => p.map(([x, y]) => [k * (x * c - y * z), k * (x * z + y * c)]))); if (got?.shape !== shape || (n && got.dims.n !== n)) { const key = `${name} ${v}`; miss[key] = (miss[key] || 0) + 1; if (got) { wrong++; miss[`${key} as ${got.shape}${got.dims.n || ''}`] = (miss[`${key} as ${got.shape}${got.dims.n || ''}`] || 0) + 1; } } } });
  const bad = Object.values(Object.fromEntries(Object.entries(miss).filter(([k]) => !k.includes(' as ')))).reduce((a, b) => a + b, 0); if (process.env.SHOW) console.log(all, bad, wrong, miss);
  assert.ok(bad < 0.08 * all, JSON.stringify(miss)); assert.ok(wrong < 0.03 * all, JSON.stringify(miss));
});
test('flat shapes, writing and half-finished sketches are not solids', () => {
  const sq = path([100, 100], [300, 100], [300, 300], [100, 300], [100, 100]), circle = arc(200, 200, 100, 100, 0, T);
  for (const s of [[sq], [sq, line([100, 100], [300, 300])], [sq, line([90, 200], [310, 200])], [circle], [circle, line([90, 200], [310, 200])], [path([200, 80], [90, 280], [320, 280], [200, 80]), line([200, 80], [210, 280])], [arc(200, 100, 80, 24, 0, T)], [path([80, 200], [130, 100], [300, 100], [250, 200], [80, 200]), line([80, 200], [300, 100])], [line([0, 0], [100, 100]), line([100, 0], [0, 100])], [arc(100, 100, 30, 40, 0, T), line([200, 60], [200, 140])], [path([100, 300], [100, 180], [170, 110], [240, 180], [240, 300], [100, 300]), line([100, 180], [240, 180])], [], [[[0, 0]]]]) for (let i = 0; i < 10; i++) assert.equal(solidFrom(s.map((p) => hand(p, 4))), null, `${s.length} ${s[0]?.length}`);
});
test('the cubes the user drew are cubes, however their lines are split into strokes', () => {
  let all = 0, miss = 0; for (const [name, l] of Object.entries(CUBES)) for (const s of [l, l.flatMap((p) => p.slice(1).map((q, i) => [p[i], q])), l.map((p) => [...p].reverse()).reverse()]) for (let i = 0; i < 12; i++) {
    const ink = s.map((p) => drawn(p)).map((p) => (i ? hand(p, 4) : p)), q = sketchOf(ink); all++; if (q?.got.shape !== 'cube' || pausedSketch(ink, 100)?.got.shape !== 'cube') { assert.ok(i, `${name} as it was drawn`); miss++; continue; }
    if (items && s === l) { const [a, b, c, d] = [0, 1, 2, 3].map((k) => (k < 2 ? Math.min : Math.max)(...ink.flat().map((z) => z[k % 2]))), z = sketchOf([...ink, ...write('4', (a + c) / 2, d + 30, 30)]); assert.equal(z?.got.shape, 'cube', `${name} with a label`); assert.equal(z.labels.length, 1); }
  }
  if (process.env.SHOW) console.log('cubes', all, miss); assert.ok(miss < 0.06 * all, `${miss} of ${all}`);
});
test('a hexagon, a house and an open box are not cubes', () => {
  const hex = Array.from({ length: 7 }, (_, i) => [200 + 100 * Math.cos((T * i) / 6), 200 + 100 * Math.sin((T * i) / 6)]), mid = [200, 200];
  for (const s of [[path(...hex)], [path(...hex), line(hex[0], hex[3])], [path(...hex), line(mid, hex[0]), line(mid, hex[2])], [path(A, B, C, F, A), line(A, up(A)), line(B, up(B))]]) for (let i = 0; i < 10; i++) assert.notEqual(sketchOf(s.map((p) => hand(p, 4)))?.got.shape, 'cube', `${s.length}`);
});
