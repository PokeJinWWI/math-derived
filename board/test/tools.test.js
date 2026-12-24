import test from 'node:test';
import assert from 'node:assert/strict';
import { TOOLS, COURSES, active, toolOf } from '../src/tools/index.js';
import * as far from '../src/tools/endBehavior.js';
import * as ssa from '../src/tools/ambiguous.js';
import { readAll, solveAll } from '../src/equation.js';
import { fitAll } from '../src/graph.js';
import { clean, toPage } from '../src/doc.js';

const sol = (s, v = {}) => solveAll(readAll(s), v)[0], near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e * Math.max(1, Math.abs(b)), `${a} vs ${b}`);
const graph = (eq) => { const c = { id: 'g', type: 'graph', eq, params: {}, x: 0, y: 0, w: 600, h: 420, show: {} }; c.view = fitAll([sol(eq)], c.w, c.h); return c; };

test('the highest-power term', () => {
  for (const [s, t, ends] of [
    ['y=x^3-6x', 'y = x^{3}', [-1, 1]], ['y=-2x^4+x^3', 'y = -2x^{4}', [-1, -1]], ['y=-x^5', 'y = -x^{5}', [1, -1]], ['y=(x-1)^2(2x+3)', 'y = 2x^{3}', [-1, 1]], ['y=3-x/2', 'y = -\\frac{1}{2}x', [1, -1]],
    ['y=(2x^2-3)/(x^2-4)', 'y = 2', [0, 0]], ['y=(x^2-1)/(x-2)', 'y = x', [-1, 1]], ['y=(x+1)/(x^2-4)', 'y = \\frac{1}{x}', [0, 0]], ['y=(1-3x)/(2x^3+1)', 'y = -\\frac{3}{2x^{2}}', [0, 0]], ['y=x^4/(x-1)', 'y = x^{3}', [-1, 1]],
  ]) { const l = far.lead(sol(s)); assert.equal(far.leadTex(l), t, s); assert.deepEqual(far.ends(l).map((v) => v + 0), ends, s); }
  for (const s of ['y=sin(x)', 'y=5', 'y=2^x', 'y=0', 'y=sqrt(x)', 'x^2+y^2=4']) assert.equal(far.lead(sol(s)), null, s);
  assert.match(far.conclusion(far.lead(sol('y=-x^3')))[0], /x \\to \\infty\$, \$y \\to -\\infty\$\. As \$x \\to -\\infty\$, \$y \\to \\infty/);
  // what it says is what the function does
  for (const s of ['y=x^3-6x', 'y=-2x^4+x^3', 'y=(1-3x)/(2x^3+1)', 'y=(2x^2-3)/(x^2-4)']) { const o = sol(s), l = far.lead(o), g = far.leadAt(l); for (const x of [-1e5, 1e5]) near(o.f(x) / g(x), 1, 1e-3); }
});
test('zooming out ends with the two curves together, and goes back exactly', () => {
  for (const s of ['y=x^3-6x', 'y=-2x^4+x^3', 'y=x^2+x', 'y=(x-3)^5', 'y=(2x^2-3)/(x^2-4)', 'y=(x^2-1)/(x-2)', 'y=(x+1)/(x^2-4)']) {
    const c = graph(s), o = sol(s), on = { ...c, ...far.start(c, o, () => c.view) }, done = { ...on, ...far.move(on, 1) }, v = done.view, l = far.lead(o), g = far.leadAt(l);
    assert.ok(on.end.k > 1); assert.ok(v.sx < c.view.sx); assert.ok(v.sy >= 0.99e-9 && v.sx >= 0.99e-6);
    for (const u of [-0.95, -0.6, 0.6, 0.95]) { const x = v.cx + (u * c.w) / 2 / v.sx; if (Math.abs((g(x) - v.cy) * v.sy) < c.h / 2) assert.ok(Math.abs(o.f(x) - g(x)) * v.sy <= 3.5, `${s} at ${u}`); }
    let back = on; for (let i = 1; i <= 300; i++) back = { ...back, ...far.move(back, i / 300) }; back = far.stop(back); for (const k of ['sx', 'sy', 'cx', 'cy']) near(back.view[k], c.view[k], 1e-9); assert.equal(back.end, undefined);
  }
  // a window off to the side starts again from a fitted one
  const c = graph('y=x^3'), off = { ...c, view: { ...c.view, cx: 500 } }; assert.equal(far.start(off, sol('y=x^3'), () => c.view).view, c.view);
  // ink on the graph is kept in the graph's units, so it follows the zoom
  const on = { ...c, ...far.start(c, sol('y=x^3'), () => c.view) }, z = { ...on, ...far.move(on, 1) }; near(toPage({}, z, [0, 0])[0], 300);
  // changing a slider keeps the moment
  const mid = { ...on, ...far.move(on, 0.5) }, n = far.again(mid, sol('y=a x^3-4x', { a: 3 })); assert.equal(n.end.t, 0.5); assert.deepEqual(far.again(mid, sol('y=sin(x)')), {});
});
test('how many triangles', () => {
  const n = (angle, b, a) => ssa.solve({ angle, b, a }).hits.length;
  assert.equal(n(30, 5, 2.4), 0); assert.equal(n(30, 5, 2.5), 1); assert.equal(n(30, 5, 3.5), 2); assert.equal(n(30, 5, 5), 1); assert.equal(n(30, 5, 7), 1); assert.equal(n(90, 3, 3), 0); assert.equal(n(90, 3, 5), 1); assert.equal(n(120, 3, 3), 0); assert.equal(n(120, 3, 2.9), 0); assert.equal(n(120, 3, 5), 1);
  // every triangle has the given sides and angle, and the words agree with the count
  for (let angle = 10; angle <= 150; angle += 7) for (let b = 2; b <= 8; b += 0.9) for (let a = 0.5; a <= 9; a += 0.7) {
    const D = { angle, b, a }, { C, hits, h } = ssa.solve(D); near(Math.hypot(...C), b);
    for (const x of hits) { near(Math.hypot(C[0] - x, C[1]), a); near((Math.atan2(C[1], C[0]) * 180) / Math.PI, angle); assert.ok(x > 0); }
    const s = angle >= 90 ? (a > b ? 1 : 0) : a < h ? 0 : a < b ? 2 : 1; assert.equal(hits.length, s, JSON.stringify(D)); assert.ok(ssa.conclusion(D)[0].startsWith(['No triangle', 'One triangle', 'Two triangles'][s]));
  }
  assert.match(ssa.conclusion({ angle: 40, b: 8, a: 6 })[1], /\\approx 5\.142/); assert.match(ssa.conclusion({ angle: 30, b: 5, a: 6 })[1], /= 2\.5\$/);
});
test('the side swings through every landing', () => {
  const c = ssa.start(), hits = ssa.solve(c.dims).hits, stops = ssa.landings(c); assert.equal(stops.length, 2); assert.ok(stops[0] < 0.5 && stops[1] > 0.5);
  stops.forEach((t, i) => { const [x, y] = ssa.end({ ...c, t }); near(y, 0); near(x, hits[1 - i]); });
  for (const t of [0, 0.2, 0.5, 0.8, 1]) { const q = ssa.swing(c, ssa.tip({ ...c, t }, 600, 400), 600, 400, 0); near(q.t, t); }
  const p = ssa.tip({ ...c, t: stops[1] }, 600, 400); assert.equal(ssa.swing(c, [p[0] + 4, p[1] + 2], 600, 400).t, stops[1]); // it catches on the base
  for (const D of [{ angle: 10, b: 8, a: 9 }, { angle: 150, b: 8, a: 9 }, { angle: 90, b: 8, a: 9 }]) for (const t of [0, 0.5, 1]) { const [x, y] = ssa.tip({ ...c, dims: D, t }, 600, 400); assert.ok(x > 0 && x < 600 && y > 0 && y < 400); }
});
test('every tool starts off, and every listed topic has a finished tool', () => {
  assert.deepEqual(active({}), []); assert.deepEqual(active({ course: 'precalc', topics: [] }), []); assert.deepEqual(active({ course: null, topics: ['poly'] }), []); assert.deepEqual(active({ course: 'constructor', topics: ['poly'] }), []);
  assert.deepEqual(active({ course: 'precalc', topics: ['triangles', 'poly', 'gone'] }), ['end', 'zeros', 'rational', 'ssa', 'cosines']);
  for (const c of Object.values(COURSES)) for (const t of Object.values(c.topics)) { assert.ok(t.tools.length); t.tools.forEach((k) => assert.ok(TOOLS[k])); }
});
test('tools survive saving, and boards from before still open', () => {
  const g = graph('y=x^3-6x'), page = { strokes: [], cards: [{ ...g, end: { t: 0.4, k: 12, p: 3 }, show: { answer: true } }, { ...ssa.start(), id: 's', x: 1, y: 2, show: {}, t: 0.3 }] };
  const { doc, lost } = clean(JSON.parse(JSON.stringify({ version: 1, cur: 0, pages: [page] }))), [a, b] = doc.pages[0].cards; assert.equal(lost, 0); assert.deepEqual(a.end, { t: 0.4, k: 12, p: 3 }); assert.equal(a.show.answer, true); assert.equal(b.t, 0.3); assert.deepEqual(b.dims, { angle: 30, b: 5, a: 3.5 }); assert.equal(toolOf(b), TOOLS.ssa);
  const old = clean({ version: 1, cur: 0, pages: [{ strokes: [], cards: [g, { ...graph('y=sin(x)'), end: { t: 1 } }, { type: 'tool', tool: 'constructor' }] }] }); assert.equal(old.lost, 1); assert.ok(!('end' in old.doc.pages[0].cards[0])); assert.ok(!old.doc.pages[0].cards[1].end); assert.equal(toolOf(old.doc.pages[0].cards[0]), null);
});

// ---- round 2
import * as unit from '../src/tools/unitCircle.js';
import * as conic from '../src/tools/conics.js';
import * as rev from '../src/tools/revolve.js';
import { camera, dot } from '../src/tools/space.js';
import { bounds, holdBoth } from '../src/graph.js';
import { frame3, eye, defaults } from '../src/solids.js';
import { circle } from '../src/shape.js';
import { owner } from '../src/pick.js';

test('a window opens wide enough for bigger functions, and only ever zooms out', () => {
  const see = (s, pts) => { const c = graph(s), [a, b, d, e] = bounds(c.view, c.w, c.h); for (const [x, y] of pts) assert.ok(x > a && x < b && y > d && y < e, `${s}: ${x}, ${y}`); };
  see('y=x^3-27x', [[-3, 54], [3, -54], [5.196, 0]]); see('y=(x-20)^2+30', [[20, 30], [0, 430]]); see('y=x^4-40x^2', [[4.47, -400]]); see('y=x^2+50', [[0, 50]]); see('y=ln(x)+100', [[1, 100]]); see('y=|x-40|', [[40, 0]]); see('y=5000', [[0, 5000]]);
  const usual = bounds(graph('y=x^2').view, 600, 420).map(Math.round); assert.deepEqual(usual, [-10, 10, -7, 7]); assert.deepEqual(bounds(graph('y=2^x').view, 600, 420).map(Math.round), usual);
  const v = { cx: 0, cy: 0, sx: 30, sy: 30 }; assert.equal(holdBoth(v, { ...v, sx: 60, sy: 60 }, 600, 420), v); const n = holdBoth(v, { cx: 0, cy: 0, sx: 30, sy: 3 }, 600, 420); assert.ok(n.sy <= 3.001 && n.sx <= 30);
});
test('the unit circle', () => {
  assert.equal(unit.value(Math.sin(Math.PI / 6)), '= \\frac{1}{2}'); assert.equal(unit.value(Math.cos((3 * Math.PI) / 4)), '= -\\frac{\\sqrt{2}}{2}'); assert.equal(unit.value(Math.cos(Math.PI / 2)), '= 0'); assert.equal(unit.value(Math.sin(1)), '\\approx 0.841');
  assert.equal(unit.angleTex(1 / 6), '\\theta = \\frac{\\pi}{3}'); assert.equal(unit.angleTex(0.5), '\\theta = \\pi'); assert.equal(unit.angleTex(0), '\\theta = 0'); assert.match(unit.angleTex(0.4), /approx 2\.513/);
  const c = unit.start(); for (const t of [0.1, 0.3, 0.6, 0.9]) near(unit.swing({ ...c, t }, unit.tip({ ...c, t }, 980, 330), 980, 330, 0).t, t);
  const p = unit.tip({ ...c, t: 1 / 6 }, 980, 330); assert.equal(unit.swing({ ...c, t: 0.2 }, [p[0] + 3, p[1] + 2], 980, 330).t, 1 / 6); assert.equal(unit.swing({ ...c, t: 0.95 }, unit.tip({ ...c, t: 0.05 }, 980, 330), 980, 330).t, 1);
});
test('the conics keep their rule about distances', () => {
  for (let t = 0; t <= 1; t += 0.05) {
    for (const [a, c] of [[5, 4], [3, 0], [1, 0.8], [4.8, 1.3]]) { const q = { kind: 'ellipse', dims: { a, c }, t }, [x, y] = conic.point(q), [d, e] = conic.distances(q); near(d + e, 2 * a); near((x * x) / (a * a) + (y * y) / (a * a - c * c), 1); }
    for (const [a, c] of [[2, 3], [5, 5.2], [0.5, 6]]) { const q = { kind: 'hyperbola', dims: { a, c }, t }, [x, y] = conic.point(q), [d, e] = conic.distances(q); near(Math.abs(d - e), 2 * a); near((x * x) / (a * a) - (y * y) / (c * c - a * a), 1); assert.ok(Math.abs(x) < 7.3); }
    for (const p of [0.5, 1, 2.5]) { const q = { kind: 'parabola', dims: { p }, t }, [x, y] = conic.point(q), [d, e] = conic.distances(q); near(d, e); near(x * x, 4 * p * y); }
  }
  for (const kind of ['ellipse', 'parabola', 'hyperbola']) { const c = conic.start(kind); for (const t of [0.1, 0.3, 0.6, 0.9]) near(conic.swing({ ...c, t }, conic.tip({ ...c, t }, 620, 500), 620, 500).t, t, 1e-6); }
  assert.deepEqual(conic.fix({ kind: 'ellipse', dims: { a: 3, c: 4 } }, 'a'), { a: 3, c: 2.8 }); assert.deepEqual(conic.fix({ kind: 'hyperbola', dims: { a: 3, c: 2 } }, 'c'), { a: 1.8, c: 2 });
  assert.match(conic.conclusion({ kind: 'ellipse', dims: { a: 5, c: 4 } })[1], /\{25\} \+ \\frac\{y\^2\}\{9\} = 1/); assert.match(conic.conclusion({ kind: 'ellipse', dims: { a: 3, c: 0 } })[0], /circle/); assert.match(conic.conclusion({ kind: 'parabola', dims: { p: 1 } })[1], /x\^2 = 4y/);
});
test('spinning keeps every point at its own distance from the line', () => {
  const tri = [[1, 0], [4, 0], [4, 4]], back = camera(rev.LOOK, 600, 400).back;
  for (const [line, d] of [[{ flat: false, at: 0 }, (p) => Math.hypot(p[0], p[2])], [{ flat: false, at: 6 }, (p) => Math.hypot(p[0] - 6, p[2])], [{ flat: true, at: 5 }, (p) => Math.hypot(p[1] - 5, p[2])]]) {
    const s = rev.sweep(tri, [], line, 360, back), want = tri.map((q) => Math.abs((line.flat ? q[1] : q[0]) - line.at)); assert.ok(s.faces.length > 100);
    for (const f of s.faces) for (const p of f.p) assert.ok(want.some((w) => Math.abs(w - d(p)) < 1e-9)); s.end.forEach((p, i) => tri[i].forEach((v, j) => near(p[j], v, 1e-6))); // back where it began
    const half = rev.sweep(tri, [], line, 180, back); half.end.forEach((p, i) => { near(p[2], 0, 1e-6); near((line.flat ? p[1] : p[0]) - line.at, line.at - (line.flat ? tri[i][1] : tri[i][0]), 1e-6); });
  }
  // the sides look away from the solid
  const cyl = rev.sweep([[0, 0], [3, 0], [3, 2], [0, 2]], [], { flat: false, at: 0 }, 360, back); for (const f of cyl.faces) { const m = [0, 1, 2].map((i) => f.p.reduce((s, p) => s + p[i], 0) / f.p.length); assert.ok(dot(f.n, [m[0], m[1] - 1, m[2]]) > 0); }
  assert.equal(rev.turnAt(0), 0); assert.equal(rev.turnAt(1), 360); assert.equal(rev.tiltAt(0), 0); assert.equal(rev.tiltAt(1), 1);
  const { right, up } = camera([0, 0], 100, 100); assert.deepEqual([right, up].map((v) => v.map((x) => x + 0)), [[1, 0, 0], [0, 1, 0]]);
});
test('regions under a curve', () => {
  const f = sol('y=sqrt(x)'); assert.deepEqual(rev.region(f, { a: 0, b: 4 }).top.at(-1), [4, 2]); assert.equal(rev.region(f, { a: -1, b: 4 }), null); assert.equal(rev.region(sol('y=1/x'), { a: -1, b: 1 }), null); assert.equal(rev.region(sol('y=tan(x)'), { a: 0, b: 2 }), null); assert.ok(rev.region(sol('y=tan(x)'), { a: 0, b: 1 })); assert.ok(rev.region(sol('y=(x^2-1)/(x-1)'), { a: 0, b: 2 }));
  assert.equal(rev.outlines({ area: { a: 0, b: 6, n: 0 } }, sol('y=sin(x)')).length, 2); assert.equal(rev.outlines({ area: { a: 0, b: 4, n: 10 } }, f).length, 10);
  // thin slices fill the same space as the smooth solid, checked with the known volume 8 pi
  const vol = (n) => rev.slices(f, { a: 0, b: 4 }, n).reduce((s, q) => s + Math.PI * q[2][1] ** 2 * (q[1][0] - q[0][0]), 0); near(vol(6), 8 * Math.PI, 1e-9); near(vol(60), 8 * Math.PI, 1e-9);
  assert.deepEqual(rev.firstArea(f), { a: 0, b: 4, n: 0 }); assert.deepEqual(rev.firstArea(sol('y=1/x')), { a: 1, b: 4, n: 0 }); assert.ok(rev.firstArea(sol('y=ln(x)')));
});
test('a shape lies down on the grid', () => {
  assert.deepEqual(rev.snapTo([[0.2, 0.3], [3.2, 0.3], [0.2, 4.3]], 1, false), [[0, 0], [3, 0], [0, 4]]); assert.deepEqual(rev.snapTo([[2.6, 1.7], [5.6, 1.7], [2.6, 5.7]], 1, false), [[3, 2], [6, 2], [3, 6]]);
  const c = rev.snapTo(circle(2).map((q) => [q[0] + 2.2, q[1] + 1.1]), 1, true); near(Math.min(...c.map((q) => q[0])), 0); assert.deepEqual(rev.toGrid([[0.2, 0.1], [3.8, -0.2], [0.1, 3.3]], 1, false), [[0, 0], [4, 0], [0, 3]]);
});
test('3D axes put solids at real coordinates', () => {
  const at = (shape, dims, more) => frame3({ shape, dims, ...more }); assert.deepEqual(at('box', { l: 3, w: 4, h: 5 }).o, [-1.5, -2, -2.5]); assert.deepEqual(at('cone', { r: 2, h: 4 }).o, [0, 0, -2]); assert.deepEqual(at('sphere', { r: 2 }).o, [0, 0, 0]); assert.equal(at('flat', {}), null);
  for (const shape of ['box', 'cube', 'prism', 'pyramid', 'cylinder', 'cone', 'sphere', 'slice']) { const c = { shape, dims: defaults(shape), rot: [0.95, 0.36], zoom: 1, show: { axes: true } }, { P } = eye(c, 460, 400), A = frame3(c); A.ends.forEach(([a, b], i) => [a, b].forEach((t) => { const [x, y] = P(A.o.map((v, j) => v + (i === j ? t : 0))); assert.ok(x > 0 && x < 460 && y > 0 && y < 400, shape); })); }
});
test('what is on a graph survives saving, and writing never hides under a spinning solid', () => {
  const g = { ...graph('y=sqrt(x)'), auto: true, area: { a: 0, b: 4, n: 6 }, rev: { axis: 'v', at: 5, t: 0.5, look: [0.6, 0.3], from: { cx: 0, cy: 0, sx: 30, sy: 30 } } }, axes = { ...g, id: 'x', eq: '', area: undefined, rev: undefined, flat: { pts: [[0, 0], [3, 0], [0, 4]], round: false } };
  const cards = [g, axes, { ...conic.start('hyperbola'), id: 'c', x: 0, y: 0, show: {} }, { ...unit.start(), id: 'u', x: 0, y: 0 }], { doc, lost } = clean(JSON.parse(JSON.stringify({ version: 1, cur: 0, pages: [{ strokes: [], cards }] }))), [a, b, c, u] = doc.pages[0].cards; assert.equal(lost, 0);
  assert.deepEqual(a.area, g.area); assert.deepEqual(a.rev, g.rev); assert.equal(a.auto, true); assert.equal(b.eq, ''); assert.deepEqual(b.flat, axes.flat); assert.equal(c.kind, 'hyperbola'); assert.deepEqual(c.dims, { a: 2, c: 3 }); assert.equal(u.tool, 'unit'); assert.equal(toolOf(a).name, 'Spin');
  assert.equal(owner([a], [[300, 300]]), undefined); assert.ok(owner([{ ...a, rev: undefined }], [[300, 300]]));
});

test('the ambiguous case: every case can be made exactly, whatever A and b are', () => {
  const count = { under: 0, right: 1, between: 2, same: 1, more: 1 }; for (let angle = 10; angle <= 150; angle += 7) for (const b of [2, 3.7, 5, 8]) {
    const c = { dims: { angle, b, a: 3.5 } }, l = ssa.cases(c); assert.equal(Object.keys(l).length, angle >= 90 ? 3 : 5); for (const [k, [, name, a]] of Object.entries(l)) { const D = { angle, b, a }; if (a === ssa.DIMS.a[2]) continue; assert.equal(ssa.caseOf({ dims: D }), k, JSON.stringify(D)); assert.doesNotMatch(name, /triangle/); assert.equal(ssa.solve(D).hits.length, angle >= 90 ? (k === 'more' ? 1 : 0) : count[k], JSON.stringify([k, D])); }
  }
});
test('the ambiguous case: sliders catch on what matters, and a case stays true', () => {
  const c = { dims: { angle: 40, b: 6, a: 3.5 } }, h = 6 * Math.sin((40 * Math.PI) / 180); assert.equal(ssa.catches(c, 'a', 3.7), h); assert.equal(ssa.catches(c, 'a', 6.1), 6); assert.equal(ssa.catches(c, 'a', 5), 5); assert.equal(ssa.catches(c, 'angle', 31), 30); assert.equal(ssa.catches(c, 'angle', 37), 37);
  const saved = +h.toFixed(6), next = ssa.follow({ angle: 40, b: 6, a: saved }, { angle: 50, b: 6, a: saved }, 'angle'); assert.equal(ssa.caseOf({ dims: next }), 'right'); assert.match(ssa.conclusion(next)[0], /a = h/); assert.equal(ssa.follow({ angle: 40, b: 6, a: 6 }, { angle: 40, b: 5, a: 6 }, 'b').a, 5); assert.equal(ssa.follow({ angle: 40, b: 6, a: 5 }, { angle: 40, b: 5, a: 5 }, 'b').a, 5);
});
