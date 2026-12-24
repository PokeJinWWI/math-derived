// Every formula: structure, KaTeX validity, numeric identities, and a dry run of its drawing code
// over every step and random slider settings (no NaN may reach the screen).
import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import { units, all, variants, bySlug } from '../src/content/index.js';
import connections from '../src/content/connections.js';
import { groups } from '../src/content/calculator.js';
import { groups as mistakes, graded, direction } from '../src/content/mistakes.js';
import { types, chapters } from '../src/content/problems/index.js';
import todo from '../src/content/todo.js';
import graphs, { graphScene } from '../src/content/graphs.js';
import { Pen } from '../src/pen.js';
import { tex } from '../src/tex.js';
import { C, macros, partName, relate, f as num } from '../src/kit.js';

const EXPECTED = { 1: 5, 2: 6, 3: 6, 4: 5, 5: 6, 6: 5, 7: 6, 8: 5, 9: 7, 10: 6, 11: 4 };
test('the agreed units and formula counts are present', () => {
  assert.deepEqual(Object.fromEntries(units.map((u) => [u.n, u.formulas.length])), EXPECTED);
  assert.equal(all.length, 61);
  assert.equal(new Set(all.map((f) => f.slug)).size, 61);
});

const render = (s, where) => { try { katex.renderToString(s, { throwOnError: true, strict: (code) => (code === 'unicodeTextInMathMode' ? 'error' : 'ignore'), macros: { ...macros } }); } catch (e) { assert.fail(`${where}: ${e.message}\n${s}`); } };
const prose = (s, where) => { const parts = s.split('$'); assert.equal(parts.length % 2, 1, `${where}: unbalanced $`); parts.forEach((x, i) => { if (i % 2) render(x, where); else assert.ok(!/[\\{}]/.test(x), `${where}: TeX outside $: ${x}`); }); };
const init = (s) => Object.fromEntries(Object.entries(s.params || {}).map(([k, v]) => [k, v[0]]));
const shuffle = (s) => Object.fromEntries(Object.entries(s.params || {}).map(([k, [, lo, hi, st]]) => [k, +(lo + Math.round((Math.random() * (hi - lo)) / st) * st).toFixed(6)]));
const extremes = (s) => Object.entries(s.params || {}).flatMap(([k, [, lo, hi]]) => [{ ...init(s), [k]: lo }, { ...init(s), [k]: hi }]);

function dryRun(scene, n, where) {
  const pen = new Pen(), sets = [init(scene), ...extremes(scene), ...Array.from({ length: 8 }, () => shuffle(scene))], texts = new Set();
  sets.forEach((p, k) => {
    for (let t = -1; t <= n - 1; t += k ? 0.5 : 0.25) {
      for (const [w, h] of k ? [[900, 560]] : [[900, 560], [375, 300]]) {
        pen.begin(scene, p, t, w, h); scene.draw(pen, p);
        for (const b of [pen.solid, pen.glass]) for (let i = 0; i < b.n * 3; i++) if (!Number.isFinite(b.pos[i])) assert.fail(`${where}: NaN drawn at t=${t} with ${JSON.stringify(p)}`);
        for (const l of pen.labels) { assert.ok(!ADVANCED.test(l.tex) && !/NaN|Infinity|\\text\{undefined\}/.test(l.tex), `${where}: bad label ${l.tex} with ${JSON.stringify(p)}`); if (!l.text) texts.add(relate(l.tex)); }
        // every callback must accept a drag without producing a bad value
        if (t === n - 1) for (const hd of pen.handles) { const q = { ...p }; hd.fn(0.37, 0.61); for (const v of Object.values(p)) assert.ok(Number.isFinite(v), `${where}: drag gave ${v}`); Object.assign(p, q); }
      }
    }
  });
  texts.forEach((x) => render(x, where));
}

test('connections name real formulas, and every formula has one', () => {
  const seen = new Set(), pairs = new Set(connections.map(([a, b]) => a + b));
  assert.equal(pairs.size, connections.length, 'duplicate connection');
  for (const [a, b, why] of connections) { assert.ok(bySlug.has(a) && bySlug.has(b) && a !== b, `${a} -> ${b}`); prose(why, `${a} -> ${b}`); seen.add(a).add(b); }
  assert.deepEqual(all.map((f) => f.slug).filter((s) => !seen.has(s)), []);
});
test('equals signs are exact and rounded values use ≈', () => {
  assert.equal(relate(`b=\\sqrt{${num(5)}}=${num(Math.sqrt(5))}`), 'b=\\sqrt{5}\\approx 2.236');
  assert.equal(relate(`x=${num(1 / 3)}\\qquad y=${num(2)}`), 'x\\approx 0.333\\qquad y=2');
  assert.equal(relate(`x\\approx ${num(3)}`, true), 'x=3');
});
test('calculator tips are well formed', () => {
  for (const t of groups.flatMap((g) => g.tips)) for (const x of [t.why, ...t.do, t.note || '']) { const p = x.split('`'); assert.equal(p.length % 2, 1, `${t.t}: unbalanced key`); p.forEach((q, i) => { if (i % 2 === 0) prose(q, t.t); }); (t.slugs || []).forEach((s) => assert.ok(bySlug.has(s), `${t.t}: ${s}`)); }
});

test('mistakes page is well formed and its pictures draw', () => {
  for (const t of mistakes.flatMap((g) => g.tips)) { for (const x of [t.why, t.bad, t.good]) prose(x, t.t); (t.slugs || []).forEach((s) => assert.ok(bySlug.has(s), `${t.t}: ${s}`)); }
  for (const s of [graded, direction]) { dryRun(s, 1, 'lab'); assert.ok(s.status(init(s))); }
});
test('the to-do list is well formed', () => { for (const [a, b, state] of todo) { prose(a, a); prose(b, a); assert.ok(['open', 'done'].includes(state), a); } });
test('rounded values keep three decimal places', () => {
  assert.equal(relate(num(1.5001)), '1.500'); assert.equal(relate(num(1.5)), '1.5'); assert.equal(relate(num(2)), '2'); assert.equal(relate(num(-0.00001)), '0.000'); assert.equal(relate(num(1.125)), '1.125');
});
// Class rule: nothing beyond what the course teaches, even when it is correct.
const ADVANCED = /\\(Rightarrow|implies|iff|Leftrightarrow|Longleftrightarrow|varepsilon|epsilon|rho|varphi|phi|mid|in|notin|forall|exists|therefore|mapsto|leftrightarrow|sum|partial|nabla|hat|imath|jmath)(?![a-zA-Z])|:=|[Ii]nduction/;

for (const f of [...all, ...variants]) {
  test(`${f.unit.n}. ${f.slug}`, () => {
    for (const k of ['slug', 'name', 'tex', 'assume', 'draw', 'live', 'steps', 'memory', 'checks']) assert.ok(f[k], `missing ${k}`);
    assert.ok(Object.keys(f.params).length, 'needs at least one interaction');
    assert.ok(f.steps.length >= 4 && f.memory.title && f.memory.text && f.checks.length);
    for (const x of [f.tex, f.assume, f.memory.text, f.memory.tex || '', f.live(init(f)), ...f.steps.flat()]) assert.ok(!ADVANCED.test(x), `advanced notation: ${x}`);
    render(f.tex, 'formula'); prose(f.assume, 'assume'); prose(f.memory.text, 'memory'); if (f.memory.tex) render(f.memory.tex, 'memory');
    f.steps.forEach(([t, why], i) => { render(t, `step ${i + 1}`); prose(why, `step ${i + 1}`); });
    f.checks.forEach((c, i) => { for (let k = 0; k < 200; k++) { const [a, b] = c(); assert.ok(Math.abs(a - b) <= 1e-4 * Math.max(1, Math.abs(a), Math.abs(b)), `check ${i + 1}: ${a} vs ${b}`); } });
    [init(f), ...extremes(f), ...Array.from({ length: 30 }, () => shuffle(f))].forEach((p) => { const s = relate(f.live(p), true); assert.ok(!/NaN|Infinity|--|(?<![\d.])1x|[+-] 0x|\\(sin|cos|tan|sec|csc|cot)(=|\\approx)/.test(s), `live: ${s} ${JSON.stringify(p)}`); render(s, 'live'); });
    dryRun(f, f.steps.length, 'proof');
    if (f.memory.scene) dryRun(f.memory.scene, 1, 'memory scene');
  });
}

for (const [slug, G] of Object.entries(graphs)) {
  test(`graph: ${slug}`, () => {
    const F = bySlug.get(slug);
    assert.ok(F, 'names a real proof'); render(G.tex, 'curve'); prose(G.note, 'note'); assert.ok(!ADVANCED.test(G.tex + G.note));
    dryRun(graphScene(G, F), F.steps.length, 'graph');
    // every named point on the graph is inside the view, and a dragged point is on a curve or an axis
    for (const p of [init(F), ...extremes(F), ...Array.from({ length: 30 }, () => shuffle(F))]) for (let s = 0; s < F.steps.length; s++) {
      const q = G.plot(p, (k) => (k <= s ? 1 : 0));
      for (const [x, y, , name, drag] of q.points) {
        if (name !== undefined) assert.ok(x >= q.x[1] - 1e-9 && x <= q.x[2] && y >= q.y[1] - 1e-9 && (y <= q.y[2] || drag), `point (${x}, ${y}) is outside with ${JSON.stringify(p)}`);
        if (drag) { assert.ok(F.params[drag], `no slider ${drag}`); assert.ok(Math.abs(y) < 1e-9 || q.curves.some(([f]) => Math.abs(f(x) - y) < 1e-6), `point is off the curve with ${JSON.stringify(p)}`); }
      }
    }
  });
}

test('a label never picks up the stored picture of a different formula', () => {
  const { r: letter, ar } = { r: tex('r'), ar: tex('ar', false, false) };
  assert.notEqual(letter, ar); assert.ok(/>a<.*>r</.test(ar), 'the label ar keeps its a');
});
test('every named keyword points at something in its picture', () => {
  let count = 0;
  for (const f of [...all, ...variants, ...types]) f.steps.forEach(([, why], i) => {
    for (const [, words, list] of why.matchAll(/\[\[([^|\]]+)\|([^\]]+)\]\]/g)) {
      const pen = new Pen(), p = init(f); pen.begin(f, p, i, 900, 560); f.draw(pen, p); count++;
      for (const n of list.split(',')) assert.ok(n in C || pen.names.has(partName(n)), `${f.slug} step ${i + 1}: "${words}" asks for ${n}`);
    }
  });
  assert.ok(count > 15);
});
test('the corner of the area model stays r by s for every x', () => {
  const F = bySlug.get('vieta-areas'), size = (pts) => [0, 1].map((k) => Math.max(...pts.map((v) => v[k])) - Math.min(...pts.map((v) => v[k])));
  for (const step of [3, 4, 5]) for (const x of [0, 0.4, 1, 2, 2.5, 4, 6]) {
    const pen = new Pen(), p = { ...init(F), x }, seen = [], poly = pen.poly; // keep the size of every sheet named rs
    pen.poly = function (pts, o) { if (this.tag?.includes('rs')) seen.push(size(pts)); return poly.call(this, pts, o); };
    pen.begin(F, p, step, 900, 560); F.draw(pen, p);
    assert.equal(seen.length, 2, 'two corner layers');
    for (const [w, d] of seen) assert.ok(Math.abs(w - p.r) < 1e-9 && Math.abs(d - p.s) < 1e-9, `step ${step + 1}, x=${x}: the corner is ${w} by ${d}`);
  }
});
test('problem types are listed in chapter order, with no repeats', () => {
  assert.equal(new Set([...types, ...all, ...variants].map((x) => x.slug)).size, types.length + all.length + variants.length);
  assert.deepEqual(types.map((x) => x.ch[0]), types.map((x) => x.ch[0]).sort((a, b) => a - b));
});
for (const T of types) {
  test(`type: ${T.slug}`, () => {
    for (const k of ['name', 'ask', 'idea', 'params', 'live', 'liveLabel', 'draw', 'view']) assert.ok(T[k], `missing ${k}`);
    assert.ok(T.ch.length && T.ch.every((c) => chapters[c]), 'chapter');
    assert.ok(T.spot.length >= 2 && T.plan.length >= 3 && T.steps.length >= 4 && T.watch.length >= 3 && T.formulas.length && T.checks.length);
    const words = [T.ask, T.idea, ...T.spot, ...T.plan.flat(), ...T.steps.map((s) => s[1]), ...T.watch.flatMap((w) => [w.why, w.bad, w.good]), ...T.formulas.map((x) => x[1])];
    for (const x of [...words, ...T.steps.map((s) => s[0]), T.live(init(T))]) assert.ok(!ADVANCED.test(x), `advanced notation: ${x}`);
    words.forEach((x) => prose(x, T.slug));
    T.steps.forEach(([t], i) => { render(t, `step ${i + 1}`); assert.equal(relate(t), t, 'type rounded values by hand, after \\approx'); });
    T.formulas.forEach(([s]) => assert.ok(bySlug.has(s), `no formula ${s}`));
    T.checks.forEach((c, i) => { for (let k = 0; k < 50; k++) { const [a, b] = c(); assert.ok(Math.abs(a - b) <= 5.01e-4, `check ${i + 1}: ${a} vs ${b}`); } });
    [init(T), ...extremes(T), ...Array.from({ length: 30 }, () => shuffle(T))].forEach((p) => { const s = relate(T.live(p), true); assert.ok(!/NaN|Infinity|--/.test(s), s); render(s, 'live'); });
    dryRun(T, T.steps.length, 'worked example');
  });
}
