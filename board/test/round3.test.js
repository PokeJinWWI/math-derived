import test from 'node:test';
import assert from 'node:assert/strict';
import { TOOLS, COURSES, readCurve, cleanTool } from '../src/tools/index.js';
import { readPolar, readParam } from '../src/tools/polar.js';
import { clean } from '../src/doc.js';
import { icon } from '../src/icons.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e * Math.max(1, Math.abs(b)), `${a} vs ${b}`);
const own = Object.entries(TOOLS).filter(([, t]) => t.start), kinds = (t) => (t.kinds ? Object.keys(t.kinds) : [undefined]);

test('every tool starts, has an icon and an answer, and survives saving', () => {
  const listed = Object.values(COURSES.precalc.topics).flatMap((t) => t.tools); assert.equal(new Set(listed).size, listed.length); assert.deepEqual([...listed].sort(), Object.keys(TOOLS).sort());
  for (const [id, T] of Object.entries(TOOLS)) { assert.ok(!icon(T.icon).includes('undefined'), id); for (const k of Object.values(T.kinds || {})) assert.ok(!icon(k.icon).includes('undefined'), `${id} ${k.icon}`); for (const [pic] of Object.values(T.toggles || {})) assert.ok(!icon(pic).includes('undefined'), pic); }
  for (const [id, T] of own) for (const kind of kinds(T)) {
    const c = { ...T.start(kind), id: 'x', x: 0, y: 0, t: 0.37, show: {} }; assert.equal(c.tool, id); const { doc, lost } = clean(JSON.parse(JSON.stringify({ version: 1, cur: 0, pages: [{ strokes: [], cards: [c] }] }))); assert.equal(lost, 0, id); const d = doc.pages[0].cards[0]; for (const k of ['tool', 'kind', 'eq', 't']) assert.deepEqual(d[k], c[k], `${id} ${k}`); assert.deepEqual(d.dims, c.dims, id);
    if (T.say) for (const t of [0, 0.5, 1]) for (const s of T.say({ ...c, t })) { assert.ok(!/NaN|undefined|Infinity|--|\+ -/.test(s), `${id} ${kind}: ${s}`); assert.equal(s.split('$').length % 2, 1, s); }
  }
  const num = (v, lo, hi, d) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d); assert.equal(cleanTool({ tool: 'constructor' }, num), null); assert.throws(() => cleanTool({ tool: 'polar', kind: 'own', eq: 'r = <b>' }, num));
});
test('dragging the open circle lands on the moment it came from', () => {
  for (const [id, T] of own) if (T.tips) for (const kind of kinds(T)) for (const t of [0.12, 0.35, 0.62, 0.88]) {
    const c = { ...T.start(kind), t }, tips = T.tips(c, c.w, c.h); tips.forEach((p, i) => { assert.ok(p.every(Number.isFinite) || c.tool === 'polar', id); if (!p.every(Number.isFinite)) return; const n = { ...c, ...T.swing(c, p, c.w, c.h, 0, i) }, q = T.tips(n, c.w, c.h)[i]; assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < 9, `${id} ${kind} ${t} ${i}: ${p} ${q}`); });
  }
});
test('polar equations', () => {
  assert.equal(readPolar('y = x^2'), null); assert.equal(readPolar('r = 2cos(3θ)').tex, 'r = 2 \\cos\\left(3 \\theta\\right)'); assert.deepEqual(readPolar('r = a + b sin(theta)').letters, ['a', 'b']); for (const bad of ['r = x + 1', 'r = r', 'r = 2cos(']) assert.throws(() => { const q = readPolar(bad); if (!q) throw new Error('unread'); }, undefined, bad);
  const at = (eq, th, dims = {}) => { const c = { ...readCurve(eq).card, dims, t: th / (2 * Math.PI) }, [p] = TOOLS.polar.tips(c, 920, 498), o = TOOLS.polar.tips({ ...readCurve('r = 0').card, dims: {}, t: 0 }, 920, 498)[0], one = TOOLS.polar.tips({ ...c, t: 0 }, 920, 498)[0]; return [(p[0] - o[0]) / (one[0] - o[0]), (o[1] - p[1]) / (one[0] - o[0])]; };
  // r is negative at pi for 1 + 2cos: the point is on the opposite side, at (1, 0), a third of the way to (3, 0)
  const [x, y] = at('r = 1 + 2cos(θ)', Math.PI); near(x, 1 / 3); near(y, 0); const [u, v] = at('r = 4cos(θ)', Math.PI / 4); near(u, 0.5); near(v, 0.5);
  const say = (kind, dims) => TOOLS.polar.say({ ...TOOLS.polar.start(kind), dims })[0]; assert.match(say('rose', { a: 4, n: 4 }), /8\$ petals/); assert.match(say('rose', { a: 4, n: 5 }), /5 petals/); assert.match(say('limacon', { a: 2, b: 2 }), /cardioid/); assert.match(say('limacon', { a: 3, b: 2 }), /dent/); assert.match(say('limacon', { a: 5, b: 2 }), /no dent/); assert.match(say('limacon', { a: 1, b: -2 }), /inner loop/);
});
test('parametric equations', () => {
  assert.equal(readParam('y = x^2'), null); assert.deepEqual(readParam('x = at, y = bt - 5t^2').letters, ['a', 'b']); assert.deepEqual(readParam('x=2t; y=tan(t)').letters, []); assert.throws(() => readParam('x = y + t, y = t')); assert.deepEqual(readCurve('x = 3cos(t), y = 2sin(t)').card.dims, { T: 6.28 });
  const c = TOOLS.param.start('ellipse'); for (const t of [0.1, 0.4, 0.9]) near(TOOLS.param.swing({ ...c, t }, TOOLS.param.tips({ ...c, t }, c.w, c.h)[0], c.w, c.h, 0, 0).t, t, 0.01);
});
test('roots of a complex number', () => {
  for (const n of [2, 3, 5, 8]) for (const a of [0, 60, 200]) { const c = { ...TOOLS.roots.start(), dims: { n, m: 4, a } }, s = TOOLS.roots.stops(c); assert.equal(s.length, n); for (const t of s) { const th = 2 * Math.PI * t * n; near(Math.cos(th), Math.cos((a * Math.PI) / 180)); near(Math.sin(th), Math.sin((a * Math.PI) / 180)); assert.ok(t >= 0 && t < 1); } }
});
test('answers say what is true', () => {
  const say = (id, dims, more = {}) => TOOLS[id].say({ ...TOOLS[id].start(more.kind), ...more, dims }).join(' ');
  assert.match(say('zeros', { n: 3 }), /odd.*crosses/); assert.match(say('zeros', { n: 4 }), /even.*touches/); assert.match(say('series', { a: 2, r: 0.5 }), /= 4\$/); assert.match(say('series', { a: 2, r: -1 }), /diverges/); assert.match(say('series', { a: 2, r: -0.5 }), /\\approx 1\.333/);
  assert.match(say('dot', { p: 1, q: 0, r: 0, s: 2 }), /perpendicular/); assert.match(say('dot', { p: -1, q: 0, r: 2, s: 0 }), /negative/); assert.match(say('matrix', { a: 0, b: 1, c: 1, d: 0 }), /= -1\$.*flipped/); assert.match(say('matrix', { a: 1, b: 2, c: 0.5, d: 1 }), /no inverse/);
  assert.match(say('vectors', { p: 4, q: 1, r: -1, s: 3 }), /\\langle 3, 4 \\rangle/); assert.match(say('cosines', { a: 3, b: 4 }, { t: 0.6 }), /Pythagorean/); assert.match(say('waves', { a: -2, b: 2, h: 0.25, k: 1 }, { kind: 'sin' }), /2\$, flipped.*= \\pi.*right \$\\frac\{\\pi\}\{4\}.*\$-1\$ to \$3\$/);
  assert.match(say('transform', { a: -0.5, b: 2, h: -3, k: 1 }, { kind: 'square' }), /divided by \$2\$.*left 3.*0\.5 of what it was and flips.*up 1/); assert.match(say('tangent', { p: 2 }, { kind: 'square' }), /= 1\$/);
});
test('typed limits on sliders hold', () => {
  const s = TOOLS.anglesum.fix({ dims: { p: 70, q: 60 } }, 'p'); assert.ok(s.p + s.q <= 86 && s.p >= 10 && s.q >= 10); assert.equal(TOOLS.transform.fix({ dims: { a: 0, b: 1, h: 0, k: 0 } }, 'a').a, 0.25);
  const { doc } = clean({ version: 1, cur: 0, pages: [{ strokes: [], cards: [{ type: 'tool', tool: 'zeros', dims: { n: 2.7 }, t: 9 }] }] }); assert.equal(doc.pages[0].cards[0].dims.n, 3); assert.equal(doc.pages[0].cards[0].t, 1);
});
