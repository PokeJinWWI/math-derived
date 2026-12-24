import test from 'node:test';
import assert from 'node:assert/strict';
import { huesOf, huesFor, paint } from '../src/hues.js';
import { THEMES } from '../src/theme.js';
import { readAll } from '../src/equation.js';
const T = THEMES.light;
test('letters used together never share a color, and x and y have none', () => {
  for (const l of ['abcdhk', 'rs', 'ab', 'pmqn', 'ABCDEF', 'εa']) { const h = huesOf([...l], T); assert.equal(new Set(Object.values(h)).size, l.length, l); } assert.deepEqual(huesOf(['x', 'y'], T), {}); assert.equal(huesOf(['a', 'b'], T).a, huesOf(['a'], T).a);
  assert.equal(THEMES.dark.vars.length, T.vars.length); const c = { type: 'solid', shape: 'cylinder', dims: { r: 2, h: 5 } }; assert.equal(new Set(Object.values(huesFor(c, T))).size, 2); assert.ok(huesFor({ ...c, tags: { r: 'x', h: 'k' } }, T).k);
});
test('only variables are colored, never the names of functions', () => {
  const q = readAll('y = a sin(b x) + c'), t = paint(q.eqs[0].tex, huesOf(q.params, T)); assert.match(t, /\\sin/); assert.equal((t.match(/textcolor/g) || []).length, 3); assert.equal(paint('\\text{cab} + \\frac{a}{2}', { a: '#111111' }), '\\text{cab} + \\frac{\\textcolor{#111111}{a}}{2}'); assert.match(paint('\\varepsilon', { ε: '#222222' }), /textcolor/); assert.equal(paint('x^{2}', huesOf(['a'], T)), 'x^{2}');
});
