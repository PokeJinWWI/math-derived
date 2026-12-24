import test from 'node:test';
import assert from 'node:assert/strict';
import { read, solve } from '../src/equation.js';
import { MathError, parseExpr, compile, toTex } from '../src/expr.js';
import { ktex, ptTex, lineTex, eqTex } from '../src/num.js';
import { members, crossings, famTex } from '../src/analyze.js';

const go = (s, v) => solve(read(s), v);
const xs = (a) => a.map((k) => eqTex('x', k));
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b)), `${m}: ${a} vs ${b}`);

test('reads calculator-style typing', () => {
  const at = (s, x) => compile(parseExpr(s))(x);
  for (const [s, x, y] of [
    ['-x^2', 3, -9], ['2x^2', 3, 18], ['(-x)^2', 3, 9], ['2^-x', 1, 0.5], ['2^3^2', 0, 512], ['1/2x', 4, 2], ['1/(2x)', 4, 0.125], ['x^2x', 3, 27],
    ['sin(x)^2', 1, Math.sin(1) ** 2], ['sin^2(x)', 1, Math.sin(1) ** 2], ['sin^2 x', 1, Math.sin(1) ** 2], ['sin^-1(x)', 0.5, Math.PI / 6], ['arcsin(x)', 0.5, Math.PI / 6],
    ['sin 2x + 1', 1, Math.sin(2) + 1], ['sin x cos x', 1, Math.sin(1) * Math.cos(1)], ['3sinx', 1, 3 * Math.sin(1)], ['xsinx', 2, 2 * Math.sin(2)], ['sin(2x)/3', 1, Math.sin(2) / 3],
    ['ln x^2', 3, Math.log(9)], ['log(1000)', 0, 3], ['log_2(x)', 8, 3], ['log_(2)(x)', 8, 3], ['e^(2x)', 1, Math.E ** 2], ['e^2x', 3, 3 * Math.E ** 2], ['πx', 2, 2 * Math.PI], ['x²', 5, 25], ['x⁻¹'.replace('⁻¹', '^-1'), 4, 0.25],
    ['|x-3|+1', 1, 3], ['2|x|', -4, 8], ['||x|-3|', 1, 2], ['√(x)', 9, 3], ['sqrt x', 9, 3], ['sqrt2x', 3, 3 * Math.SQRT2], ['x^(1/3)', -8, -2], ['x^(2/3)', -8, 4], ['x^(-1/3)', -8, -0.5], ['cbrt(x)', -27, -3],
    ['(x+1)(x-1', 3, 8], ['2*-x', 3, -6], ['x--1', 3, 4], ['sec(x)', 1, 1 / Math.cos(1)], ['cot x', 1, 1 / Math.tan(1)], ['.5x', 4, 2], ['exp(x)', 1, Math.E],
  ]) {
    near(at(s, x), y, s);
  }
  assert.ok(Number.isNaN(at('sqrt(x)', -1))); assert.ok(Number.isNaN(at('x^(1/2)', -1))); assert.ok(Number.isNaN(at('x^0', 0)));
  assert.ok(Number.isNaN(at('1/x', 0)));
});

test('writes the formula back the way it was read', () => {
  const t = (s) => toTex(parseExpr(s));
  assert.equal(t('(x^2-1)/(x-2)'), '\\frac{x^{2} - 1}{x - 2}');
  assert.equal(t('1/2x'), '\\frac{1}{2} x');
  assert.equal(t('2*3'), '2 \\cdot 3');
  assert.equal(t('x-(x-1)'), 'x - \\left(x - 1\\right)');
  assert.equal(t('(-x)^2'), '\\left(-x\\right)^{2}');
  assert.equal(t('sin^2 x'), '\\sin^{2}\\left(x\\right)');
  // reading the picture back: value of printed form agrees for nested signs
  assert.equal(t('2*(x+1)'), '2 \\left(x + 1\\right)');
  assert.equal(t('x*(-3)'), 'x \\left(-3\\right)');
  assert.equal(t('x-(-3)'), 'x - \\left(-3\\right)');
  assert.equal(t('a sin(b x) + d'), 'a \\sin\\left(b x\\right) + d');
});

test('refuses what it cannot draw, in plain words', () => {
  for (const s of ['', '=', 'y=', 'y = x +', 'y = (x', 'y = x)', 'y > x', 'r = 2cos(theta)', 'x^3 + y^3 = 1', 'x = sin(y)', 'y = i x', 'y = @', 'x = 1 = y', 'sin', 'y = |x', 'x + y', 'y^2 = x^3', '1,2', 'y = x*/2', 'f(x) = y', 'y = csc^-1(x)']) {
    if (s === 'y = (x') { read(s); continue; }
    assert.throws(() => read(s), (e) => e instanceof MathError, s);
  }
});

test('rational functions: asymptotes, holes, intercepts', () => {
  let o = go('y = (x^2-1)/(x-2)');
  assert.deepEqual(xs(o.va), ['x = 2']); assert.equal(o.ha.length, 0);
  assert.equal(lineTex(o.slant[0].m, o.slant[0].b), 'y = x + 2');
  assert.deepEqual(xs(o.xint), ['x = -1', 'x = 1']); assert.equal(ktex(o.yint).t, '\\frac{1}{2}');
  o = go('y = (x^2-4)/(x-2)');
  assert.equal(o.va.length, 0); assert.equal(ptTex(o.holes[0].x, o.holes[0].y), '\\left(2,\\, 4\\right)'); assert.equal(o.slant.length, 0); assert.equal(o.ha.length, 0);
  o = go('y = (x-1)(x+2)/((x-1)^2(x+3))'); // factor cancels only partly
  assert.deepEqual(xs(o.va), ['x = -3', 'x = 1']); assert.equal(o.holes.length, 0); assert.equal(ktex(o.ha[0]).t, '0');
  o = go('y = (2x^2+1)/(3x^2-6)');
  assert.deepEqual(xs(o.va), ['x \\approx -1.414', 'x \\approx 1.414']); assert.equal(eqTex('y', o.ha[0]), 'y = \\frac{2}{3}'); assert.equal(o.xint.length, 0);
  o = go('y = x/x'); assert.equal(ptTex(o.holes[0].x, o.holes[0].y), '\\left(0,\\, 1\\right)'); assert.equal(o.yint, null);
  o = go('y = (1/x)/(1/(x-1))'); // x = 0 is an asymptote, x = 1 a hole
  assert.deepEqual(xs(o.va), ['x = 0']); assert.equal(ptTex(o.holes[0].x, o.holes[0].y), '\\left(1,\\, 0\\right)'); assert.equal(o.xint.length, 0);
  o = go('y = x^3/(x-1)'); assert.ok(o.curved && !o.slant.length && !o.ha.length);
  o = go('y = 1/(x^2+1)'); assert.equal(o.va.length, 0); assert.equal(ktex(o.ha[0]).t, '0');
  o = go('y = 1/(x-π)'); assert.equal(eqTex('x', o.va[0]), 'x \\approx 3.142'); assert.ok(o.sure);
  o = go('y = (x^2-2)/(x-sqrt(2))'); assert.equal(o.sure, false);
  o = go('y = (x-a)/(x-b)', { a: '1.5', b: '1.5' }); assert.equal(eqTex('x', o.holes[0].x), 'x = \\frac{3}{2}'); assert.equal(o.va.length, 0);
  o = go('y = x^2 - 2'); assert.deepEqual(xs(o.xint), ['x \\approx -1.414', 'x \\approx 1.414']);
  o = go('y = (x-1)^2(x+2)'); assert.deepEqual(xs(o.xint), ['x = -2', 'x = 1']);
});

test('random rational functions agree with their factors', () => {
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  for (let k = 0; k < 300; k++) {
    const num = Array.from({ length: ri(0, 3) }, () => ri(-4, 4)), den = Array.from({ length: ri(1, 3) }, () => ri(-4, 4)), A = ri(1, 5);
    const w = (l) => l.map((r) => `(x-(${r}))`).join('') || '1', s = `y = ${A}${w(num).startsWith('(') ? '' : '*'}${w(num)}/(${w(den)})`;
    const c = (l, r) => l.filter((v) => v === r).length, all = [...new Set(den)].sort((a, b) => a - b), o = go(s);
    assert.deepEqual(o.va.map((v) => v.v), all.filter((r) => c(den, r) > c(num, r)), s);
    assert.deepEqual(o.holes.map((h) => h.x.v), all.filter((r) => c(den, r) <= c(num, r)), s);
    for (const h of o.holes) assert.ok(Math.abs(o.f(h.x.v + 1e-7) - h.y.v) < 1e-3, s);
    assert.deepEqual(o.xint.map((v) => v.v), [...new Set(num)].filter((r) => !den.includes(r)).sort((a, b) => a - b), s);
  }
});

test('trig families', () => {
  let o = go('y = tan(x)'); assert.deepEqual(members(o.fams[0], -5, 5).map((k) => ktex(k).t), ['-\\frac{3\\pi}{2}', '-\\frac{\\pi}{2}', '\\frac{\\pi}{2}', '\\frac{3\\pi}{2}']);
  assert.equal(famTex(o.fams[0]), 'x = \\frac{\\pi}{2} + \\pi n');
  o = go('y = 2sin(3x - π/2) + 1'); // zeros of sin u = -1/2
  const z = o.xfams.flatMap((f) => members(f, 0, 2.2)).map((k) => k.v).sort((a, b) => a - b);
  z.forEach((x) => near(o.f(x) + 1, 1, 'zero')); assert.equal(z.length, crossings(o.f, 0, 2.2).length);
  for (const s of ['y=sec(2x)-2', 'y=csc(x+1)+3', 'y=cot(x/2)', 'y=-3cos(-2x+1)+1', 'y=tan(πx)-1', 'y=sin(x)-0.3', 'y=cot(3x)+2']) {
    o = go(s);
    const a = o.xfams.flatMap((f) => members(f, -6, 6.05)).map((k) => k.v).sort((p, q) => p - q), b = crossings(o.f, -6, 6.05, 6000).map((k) => k.v);
    assert.equal(a.length, b.length, s); a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-7, s));
    o.fams.flatMap((f) => members(f, -6, 6)).forEach((k) => assert.ok(Math.abs(o.f(k.v + 1e-7)) > 1e5, s));
  }
  assert.equal(go('y = sin(x) + 2').xfams.length, 0); assert.equal(go('y = sec(x)').xfams.length, 0);
  assert.equal(go('y = sin(πx)').piScale, false); assert.equal(go('y = sin(x)').piScale, true);
  assert.equal(go('y = 5').fams.length, 0);
});

test('exponentials, logs, roots, absolute value, inverse trig', () => {
  let o = go('y = 2^(x-1) - 8'); assert.equal(eqTex('y', o.ha[0]), 'y = -8'); assert.deepEqual(xs(o.xint), ['x = 4']); assert.equal(ktex(o.yint).t, '-\\frac{15}{2}');
  o = go('y = e^x'); assert.equal(o.xint.length, 0); assert.equal(ktex(o.yint).t, '1');
  o = go('y = ln(x+2)'); assert.deepEqual(xs(o.va), ['x = -2']); assert.deepEqual(xs(o.xint), ['x = -1']); assert.equal(ktex(o.yint).t, '0.693');
  o = go('y = log_2(x) - 3'); assert.deepEqual(xs(o.xint), ['x = 8']); assert.equal(o.yint, null);
  o = go('y = -2sqrt(x+4)+2'); assert.deepEqual(xs(o.xint), ['x = -3']); assert.equal(ktex(o.yint).t, '-2');
  assert.equal(go('y = sqrt(x)+1').xint.length, 0);
  assert.deepEqual(xs(go('y = |2x-1|-3').xint).sort(), ['x = -1', 'x = 2']);
  o = go('y = arctan(x)'); assert.deepEqual(o.ha.map((k) => ktex(k).t), ['\\frac{\\pi}{2}', '-\\frac{\\pi}{2}']);
  o = go('y = x sin(x)'); assert.equal(o.sure, false); assert.equal(o.noVA, true);
  o = go('y = sin(x)/x'); assert.equal(o.sure, false); assert.ok(!o.noVA);
});

test('conics', () => {
  let o = go('(x-1)^2/9 - (y+2)^2/4 = 1');
  assert.equal(o.type, 'hyperbola'); assert.deepEqual(o.asym.map((l) => l.tex).sort(), ['y = -\\frac{2}{3}x - \\frac{4}{3}', 'y = \\frac{2}{3}x - \\frac{8}{3}']);
  assert.deepEqual(o.points.map((p) => ptTex(p.x, p.y)), ['\\left(1,\\, -2\\right)', '\\left(4,\\, -2\\right)', '\\left(-2,\\, -2\\right)', '\\approx \\left(4.606,\\, -2\\right)', '\\approx \\left(-2.606,\\, -2\\right)']);
  o = go('x^2 + y^2 = 25'); assert.equal(o.type, 'circle'); assert.equal(ktex(o.radius).t, '5');
  o = go('x^2/25 + y^2/9 = 1'); assert.equal(o.type, 'ellipse'); assert.equal(ptTex(o.points[3].x, o.points[3].y), '\\left(4,\\, 0\\right)');
  o = go('x^2/9 + y^2/25 = 1'); assert.equal(ptTex(o.points[3].x, o.points[3].y), '\\left(0,\\, 4\\right)');
  o = go('y^2 = 8x'); assert.equal(o.type, 'parabola'); assert.equal(ptTex(o.points[1].x, o.points[1].y), '\\left(2,\\, 0\\right)'); assert.equal(o.extra[0].tex, 'x = -2');
  o = go('x^2 = -4y'); assert.equal(ptTex(o.points[1].x, o.points[1].y), '\\left(0,\\, -1\\right)'); assert.equal(o.extra[0].tex, 'y = 1');
  o = go('xy = 1'); assert.equal(o.type, 'hyperbola'); assert.deepEqual(o.asym.map((l) => l.tex), ['x = 0', 'y = 0']);
  assert.equal(go('x = 3').type, 'line'); assert.equal(go('2x+3y=6').type, 'line'); assert.equal(go('x^2+y^2=0').type, 'point'); assert.equal(go('x^2+y^2=-1').type, 'none');
  assert.equal(go('x^2-y^2=0').type, 'two lines'); assert.equal(go('x^2=4').lines.length, 2); assert.equal(go('x^2=-4').type, 'none'); assert.equal(go('0x=0').type, 'none');
  assert.equal(go('x^2/a^2+y^2/b^2=1', { a: '0', b: '1' }).type, 'none');
  assert.equal(go('x^2+y^2=π').type, 'circle');
});

test('every drawn conic point satisfies its equation, and foci are correct', () => {
  const r = () => Math.floor(Math.random() * 11) - 5;
  let seen = new Set();
  for (let k = 0; k < 600; k++) {
    const [A, B, C, D, E, F] = [r(), k % 3 ? 0 : r(), r(), r(), r(), r()];
    const s = `(${A})x^2+(${B})x*y+(${C})y^2+(${D})x+(${E})y+(${F})=0`, o = go(s), g = (x, y) => A * x * x + B * x * y + C * y * y + D * x + E * y + F;
    seen.add(o.type);
    const far = () => 10;
    const ok = (x, y) => assert.ok(Math.abs(g(x, y)) < 1e-7 * (1 + (x * x + y * y) * 20 + 50), `${s} ${o.type} (${x},${y}) ${g(x, y)}`);
    o.curves.forEach((c) => c(far).forEach(([x, y]) => ok(x, y)));
    o.lines.forEach((l) => [-3, 0, 4].forEach((t) => ok(l.p[0] + t * l.d[0], l.p[1] + t * l.d[1])));
    o.xint.forEach((x) => ok(x.v, 0)); o.yint.forEach((y) => ok(0, y.v));
    const P = o.points.filter((p) => p.n === 'Focus').map((p) => [p.x.v, p.y.v]);
    if (P.length === 2) { const v = o.curves[0](far).map(([x, y]) => { const a = Math.hypot(x - P[0][0], y - P[0][1]), b = Math.hypot(x - P[1][0], y - P[1][1]); return o.type === 'ellipse' ? a + b : Math.abs(a - b); }); v.forEach((d) => assert.ok(Math.abs(d - v[0]) < 1e-6 * (1 + v[0]) * 10, s)); }
    if (o.type === 'parabola') { const l = o.extra[0]; o.curves[0](far).forEach(([x, y]) => { const w = Math.hypot(...l.d), d = Math.abs((x - l.p[0]) * l.d[1] - (y - l.p[1]) * l.d[0]) / w, m = Math.hypot(x - P[0][0], y - P[0][1]); assert.ok(Math.abs(d - m) < 1e-6 * (1 + d), `${s} ${d} ${m}`); }); }
  }
  for (const t of ['ellipse', 'hyperbola', 'parabola']) assert.ok(seen.has(t), t);
});

test('solves for y when y appears only to the first power', () => {
  for (const [s, x, y] of [['3x^2+x=y+1/x^2*2', 2, 13.5], ['x-y=1/x', 2, 1.5], ['1/x=x-2y', 2, 0.75], ['x^2y+y=1', 2, 0.2], ['2(y+x^3)=3y-1', 1, 3], ['(y-1)/x=x^2', 2, 9], ['y/2+x^3=y', 1, 2], ['e^x*y=x', 1, 1 / Math.E]]) near(go(s).f(x), y, s);
  const a = go('3x^2+x=y+1/x^2*2'); assert.deepEqual(xs(a.va), ['x = 0']); assert.equal(a.yint, null); assert.match(a.said[0], /Solved for/);
  assert.deepEqual(xs(go('y+1/x=1/x+3').holes.map((h) => h.x)), ['x = 0']); // still undefined where the typed equation is
  assert.match(go('x^3y=x^3').said[1], /x = 0/); assert.equal(go('x^3y=1').said.length, 1);
  for (const s of ['sin(y)=x', 'y^3=x', 'y*y*x=1', 'sin(x)y=1', 'y-y=1/x']) assert.throws(() => read(s), MathError, s);
  assert.equal(go('a*y+1/x=x', { a: 0 }).type, 'none');
});
