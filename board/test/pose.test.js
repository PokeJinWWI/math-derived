import test from 'node:test';
import assert from 'node:assert/strict';
import { poseOf, traced } from '../src/pose.js';
import { solidFrom, sketchOf } from '../src/sketch.js';
import { basis } from '../src/solids.js';
import { CUBES, drawn } from './cubes.js';
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const rough = (l, by) => l.map((s) => { const [a, b, c, d] = [rnd(), rnd(), rnd(), rnd()].map((v) => (v - 0.5) * by), p = drawn(s, 7); return p.map(([x, y], i) => { const t = i / (p.length - 1); return [x + a + (c - a) * t + (rnd() - 0.5) * 1.5, y + b + (d - b) * t + (rnd() - 0.5) * 1.5]; }); });
/** How well the upright direction of the model matches, and which way it leans on the screen. */
const axis = (turn) => [turn[2], turn[5]];

test('a sketched solid turns the way it was drawn', () => {
  for (const [shape, dims] of [['cylinder', { r: 1.5, h: 5 }], ['cone', { r: 2, h: 5 }], ['pyramid', { n: 4, s: 3, h: 5 }], ['prism', { n: 3, s: 3, h: 6 }]]) for (const roll of [0, 0.7, 1.57, 3.14]) {
    const b = basis({ rot: [0.8, 0.4] }), c = Math.cos(roll), s = Math.sin(roll), card = { shape, dims, turn: [...b.right.map((v, i) => v * c + b.up[i] * s), ...b.up.map((v, i) => v * c - b.right[i] * s)] }, p = poseOf({ shape, dims: dims.n ? { n: dims.n } : {} }, rough(traced(card, 40, [300, 300]), 5)), [x, y] = axis(p.turn), [u, v] = axis(card.turn);
    const same = (x * u + y * v) / Math.hypot(x, y) / Math.hypot(u, v); assert.ok((shape === 'cone' || shape === 'pyramid' ? same : Math.abs(same)) > 0.97, `${shape} ${roll}: ${same}`); assert.ok(p.off < 0.045, `${shape} ${roll}: off ${p.off}`);
  }
});
test('proportions follow the drawing, and a cube stays a cube', () => {
  const of = (shape, dims, rot = [0.7, 0.45]) => poseOf({ shape, dims: {} }, rough(traced({ shape, dims, rot }, 40), 4)).dims; const tall = of('cylinder', { r: 1, h: 6 }), low = of('cylinder', { r: 4, h: 2 }); assert.ok(tall.h / tall.r > 3.5, JSON.stringify(tall)); assert.ok(low.h / low.r < 1, JSON.stringify(low));
  const long = of('box', { l: 7, w: 2, h: 2 }), l = [long.l, long.w].sort((a, b) => b - a); assert.ok(l[0] > 1.7 * l[1] && l[0] > 1.7 * long.h, JSON.stringify(long)); assert.deepEqual(of('cube', { s: 3 }), { s: 3 });
});
test('the user\'s own cubes: the clean lines lie on the drawn ones', () => {
  for (const [name, l] of Object.entries(CUBES)) { const p = poseOf({ shape: 'cube', dims: {} }, l.map((s) => drawn(s))); assert.ok(p.off < 0.075, `${name}: ${p.off}`); const r = p.turn.slice(0, 3), u = p.turn.slice(3); assert.ok(Math.abs(dot(r, r) - 1) < 1e-6 && Math.abs(dot(u, u) - 1) < 1e-6 && Math.abs(dot(r, u)) < 1e-6); assert.ok(u[2] > 0.7, `${name} stands upright`); }
});
test('finding the angle always finishes, and never takes long', () => {
  for (const shape of ['cube', 'box', 'prism', 'pyramid', 'cylinder', 'cone']) for (let i = 0; i < 3; i++) { const t = performance.now(), mess = Array.from({ length: 9 }, () => drawn([[rnd() * 300, rnd() * 300], [rnd() * 300, rnd() * 300]])); poseOf({ shape, dims: {} }, mess); assert.ok(performance.now() - t < 6000); }
  assert.equal(poseOf({ shape: 'sphere', dims: {} }, [[[0, 0], [9, 9]]]), null); assert.equal(poseOf({ shape: 'cube', dims: {} }, []), null);
});
test('cubes drawn in different ways are never taken for cones', () => {
  const A = [100, 200], B = [220, 200], C = [220, 320], F = [100, 320], u = (q) => [q[0] + 55, q[1] - 45], p = (...l) => l, ways = {
    'a square, then slanted lines': [p(A, B, C, F, A), p(A, u(A)), p(B, u(B)), p(C, u(C)), p(u(A), u(B), u(C))], 'two squares, joined': [p(A, B, C, F, A), p(u(A), u(B), u(C), u(F), u(A)), p(A, u(A)), p(B, u(B)), p(C, u(C)), p(F, u(F))], 'line by line': [p(A, B), p(B, C), p(C, F), p(F, A), p(A, u(A)), p(u(A), u(B)), p(u(B), B), p(u(B), u(C)), p(u(C), C)], 'one long stroke first': [p(F, A, u(A), u(B), u(C), C, F), p(A, B, C), p(B, u(B))],
  };
  const got = { cube: 0, other: 0, none: 0 }; for (const [name, l] of Object.entries(ways)) for (let i = 0; i < 12; i++) for (const by of [4, 9]) { const q = sketchOf(rough(l, by)), s = q?.solid ? q.got.shape : null; assert.ok(!['cone', 'cylinder', 'sphere', 'pyramid'].includes(s), `${name}: ${s}`); got[s === 'cube' || s === 'box' ? 'cube' : s ? 'other' : 'none']++; }
  for (const [name, l] of Object.entries(CUBES)) for (let i = 0; i < 6; i++) { const s = solidFrom(rough(l, 6))?.shape; assert.ok(!s || s === 'cube' || s === 'box', `${name}: ${s}`); }
  assert.ok(got.cube > 0.85 * (got.cube + got.other + got.none), JSON.stringify(got));
});
