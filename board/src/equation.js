// From the typed line to something that can be drawn.
import { MathError, parseExpr, toTex, letters, has, subst, compile } from './expr.js';
import { analyze, eqTex } from './analyze.js';
import { coefficients, conic } from './conic.js';
import { withDomain, condition, holds, setTex } from './sets.js';
import { snap } from './num.js';

const HELP = 'This version draws y = (something with x), lines and conics. Try solving for y first.';

// ---- solving for y when it appears only to the first power: write a side as p·y + q (null stands for 0)
const ONE = parseExpr('1');
const add = (a, b) => (a && b ? { t: '+', a, b } : a || b);
const neg = (a) => a && (a.t === 'neg' ? a.a : { t: 'neg', a });
const sub = (a, b) => (!b ? a : !a ? neg(b) : b.t === 'neg' ? add(a, b.a) : { t: '-', a, b });
const mul = (a, b) => (!a || !b ? null : a === ONE ? b : b === ONE ? a : { t: '*', a, b });
function sides(n) {
  if (!has(n, 'y')) return { p: null, q: n };
  if (n.t === 'v') return { p: ONE, q: null };
  if (n.t === 'neg') { const a = sides(n.a); return a && { p: neg(a.p), q: neg(a.q) }; }
  if (!'+-*/'.includes(n.t)) return null;
  const a = sides(n.a), b = a && sides(n.b);
  if (!b) return null;
  if (n.t === '+') return { p: add(a.p, b.p), q: add(a.q, b.q) };
  if (n.t === '-') return { p: sub(a.p, b.p), q: sub(a.q, b.q) };
  if (n.t === '/') return b.p ? null : { p: { t: '/', a: a.p, b: b.q }, q: a.q && { t: '/', a: a.q, b: b.q } };
  if (a.p && b.p) return null;
  return a.p ? { p: mul(a.p, b.q), q: mul(a.q, b.q) } : { p: mul(a.q, b.p), q: mul(a.q, b.q) };
}
function forY(left, right) {
  const l = sides(left), r = l && sides(right);
  if (!r) return null;
  let p = sub(l.p, r.p), q = sub(r.q, l.q);
  if (!l.p || p?.t === 'neg') { p = neg(p); q = sub(l.q, r.q); }
  if (!p) return null;
  q ||= parseExpr('0');
  return { p, q, body: p === ONE ? q : { t: '/', a: q, b: p } };
}

/** { kind: 'fn' | 'conic', tex, params, ... } or throws MathError with a plain message. */
export function read(text) {
  let s = String(text).trim();
  if (!s) throw new MathError('Type an equation, such as y = x^2.');
  if (s.length > 200) throw new MathError('That equation is too long.');
  const part = withDomain(s); if (part) { const q = read(part.eq); if (q.kind !== 'fn') throw new MathError('A condition works with y = (something with x).'); return { ...q, tex: `${q.tex},\\quad ${setTex(part.cond)}`, dom: condition(part.cond) }; }
  const name = /^([fghk])\s*\(\s*x\s*\)\s*=(?!.*=)/i.exec(s);
  let left, right, head = 'y';
  if (name) { head = `${name[1]}(x)`; right = parseExpr(s.slice(name[0].length)); left = { t: 'v', n: 'y' }; if (has(right, 'y')) throw new MathError(HELP); } else {
    const parts = s.split('=');
    if (parts.length > 2) throw new MathError('Use only one = sign.');
    if (parts.length === 1) {
      right = parseExpr(s); left = { t: 'v', n: 'y' };
      if (has(right, 'y')) throw new MathError('Add an = sign to make this an equation.');
    } else { left = parseExpr(parts[0]); right = parseExpr(parts[1]); }
  }
  const isY = (n) => n.t === 'v' && n.n === 'y';
  const params = [...new Set([...letters(left), ...letters(right)])].filter((c) => c !== 'x' && c !== 'y');
  if (params.length > 6) throw new MathError('Use at most six letters besides x and y.');
  let body = null, tex = name ? `${head} = ${toTex(right)}` : `${toTex(left)} = ${toTex(right)}`;
  if (isY(left) && !has(right, 'y')) body = right;
  else if (isY(right) && !has(left, 'y')) body = left;
  if (body) return { kind: 'fn', tex, params, body };
  const trial = Object.fromEntries(params.map((p, i) => [p, 1.25 + i / 4]));
  if (!coefficients(subst(left, trial), subst(right, trial))) {
    const s = forY(left, right), z = s && analyze(subst(s.p, trial));
    // dividing by p is only safe when every place where p is 0 can be found
    if (!s || z.zero || !z.sureX || z.xfams.length) throw new MathError(HELP);
    return { kind: 'fn', tex, params, body: s.body, solved: s };
  }
  return { kind: 'conic', tex, params, left, right };
}

/** Put in the slider values and work out the features. */
export function solve(eq, values = {}) { const o = solved(eq, values); return eq.dom && o.kind === 'fn' ? only(o, eq.dom) : o; }
/** A curve that is only drawn where its condition is true. What lies outside goes, and the ends are marked. */
function only(o, dom) {
  const on = (k) => holds(dom, k.v), touches = (k) => dom.some((q) => (q.a ? q.a.v : -Infinity) <= k.v && (q.b ? q.b.v : Infinity) >= k.v && !(q.a && q.b && q.a.v === q.b.v)), f = o.f, far = dom.some((q) => !q.a || !q.b), ends = []; if (dom.only === 'ℤ') return { ...o, dom, ends, apart: true, f: (x) => (holds(dom, x) ? f(x) : NaN), xint: o.xint.filter(on), holes: o.holes.filter((h) => on(h.x)), va: [], ha: [], slant: [], fams: [], xfams: [], sureX: true, yint: holds(dom, 0) ? o.yint : null, ...(o.turns && { turns: [] }) };
  for (const q of dom) for (const [k, closed] of q.a && q.b && q.a.v === q.b.v ? [[q.a, true]] : [[q.a, q.ac], [q.b, q.bc]]) { const y = k ? f(k.v) : NaN; if (Number.isFinite(y) && !ends.some((e) => e.x.v === k.v)) ends.push({ x: k, y: snap(y), open: !closed }); }
  return { ...o, dom, ends, f: (x) => (holds(dom, x) ? f(x) : NaN), xint: o.xint.filter(on), holes: o.holes.filter((h) => on(h.x)), va: o.va.filter(touches), ha: far ? o.ha : [], slant: far ? o.slant : [], yint: holds(dom, 0) ? o.yint : null, ...(o.turns && { turns: o.turns.filter(([x]) => holds(dom, x)) }) };
}
function solved(eq, values) {
  const vals = Object.fromEntries(eq.params.map((p) => [p, values[p] ?? 1]));
  if (eq.kind === 'fn') {
    const o = { kind: 'fn', ...analyze(subst(eq.body, vals)), said: [] };
    if (!eq.solved) return o;
    const p = analyze(subst(eq.solved.p, vals)), q = compile(subst(eq.solved.q, vals));
    if (p.zero) return { kind: 'conic', type: 'none', asym: [], points: [], extra: [], lines: [], curves: [], xint: [], yint: [], notes: ['With these slider values, y drops out of the equation, so there is no curve to draw.'] };
    o.said.push(`Solved for $y$: $y = ${toTex(eq.body)}$`);
    // where p and q are both 0, every y works: a vertical line that the solved form loses
    for (const k of p.xint) if (Math.abs(q(k.v)) < 1e-9) o.said.push(`Every point on the line $${eqTex('x', k)}$ also fits the typed equation. That line isn't drawn.`);
    return o;
  }
  const ctx = {}, c = coefficients(subst(eq.left, vals), subst(eq.right, vals), ctx);
  return c ? { kind: 'conic', ...conic(c, ctx) } : { kind: 'conic', type: 'none', asym: [], points: [], extra: [], lines: [], curves: [], xint: [], yint: [], notes: ['These slider values make the equation undefined.'] };
}

/** Several equations for one set of axes, with ; between them. Letters are shared, so one slider can move every curve that uses it. */
export function readAll(text) {
  const parts = String(text).split(';').map((p) => p.trim()).filter(Boolean);
  if (parts.length > 5) throw new MathError('Use at most five equations on one graph.');
  if (String(text).length > 600) throw new MathError('That is too long for one graph.');
  const eqs = (parts.length ? parts : ['']).map(read), params = [...new Set(eqs.flatMap((q) => q.params))];
  if (params.length > 6) throw new MathError('Use at most six letters besides x and y.');
  return { eqs, params };
}
export const solveAll = (all, values) => all.eqs.map((q) => solve(q, values));
