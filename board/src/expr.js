// Reads typed math, turns it into a tree, writes it back as LaTeX, and evaluates it.
import { R, rdec, rnum, rzero, radd, rsub, rmul, rdiv, rneg } from './num.js';

export class MathError extends Error {}
const fail = (m) => { throw new MathError(m); };

const NAMES = ['arcsin', 'arccos', 'arctan', 'sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'ln', 'log', 'sqrt', 'cbrt', 'exp', 'pi', 'theta'];
const TRIG = ['sin', 'cos', 'tan', 'sec', 'csc', 'cot'];
const INV = { sin: 'arcsin', cos: 'arccos', tan: 'arctan' };
const SUP = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 };

function tokens(s) {
  s = s.replace(/[−–—]/g, '-').replace(/[·×∙⋅]/g, '*').replace(/÷/g, '/').replace(/√/g, 'sqrt').replace(/∛/g, 'cbrt').replace(/π/g, 'pi').replace(/θ/g, 'theta')
    .replace(/[⁰¹²³⁴-⁹]+/g, (m) => `^(${[...m].map((c) => SUP[c]).join('')})`).replace(/\*\*/g, '^').replace(/[[{]/g, '(').replace(/[\]}]/g, ')').replace(/X/g, 'x').replace(/Y/g, 'y');
  const out = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const num = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
    if (num) { out.push({ k: 'n', v: num[0] }); i += num[0].length; continue; }
    if (/[a-z]/i.test(c)) {
      const rest = s.slice(i);
      const name = /^abs\s*\(/.test(rest) ? 'abs' : NAMES.find((n) => rest.startsWith(n));
      if (name) { out.push({ k: name === 'pi' || name === 'theta' ? 'v' : 'f', v: name }); i += name.length; } else { out.push({ k: 'v', v: c }); i++; }
      continue;
    }
    if (c === 'ε') { out.push({ k: 'v', v: c }); i++; continue; }
    if ('+-*/^()|_'.includes(c)) { out.push({ k: c, v: c }); i++; continue; }
    if ('<>≤≥∈∉∪∩∞ℝℤℕℚ'.includes(c)) fail('Put a condition after a comma, as in y = x^2, x > 0. A set by itself, such as {x | x > 2}, goes on a number line.');
    if (c === ',') fail('Type one equation at a time, without commas.');
    fail(`I can't read the symbol "${c}".`);
  }
  return out;
}

const N = (v) => ({ t: 'n', v: String(v), r: rdec(v) });

/** calls: for display only. f(x) stays a function of x, and letters the graphs can't use are allowed. */
export function parseExpr(src, { calls = false } = {}) {
  const T = tokens(src);
  let i = 0, bars = 0;
  const peek = () => T[i]?.k, take = () => T[i++];
  if (!T.length) fail('Something is missing next to the = sign.');

  const expr = () => {
    let a = term();
    while (peek() === '+' || peek() === '-') { const k = take().k; a = { t: k, a, b: term() }; }
    return a;
  };
  const starts = () => { const k = peek(); return k === 'n' || k === 'v' || k === 'f' || k === '(' || (k === '|' && !bars); };
  const term = () => {
    let a = signed();
    for (;;) {
      if (peek() === '*' || peek() === '/') { const k = take().k; a = { t: k, a, b: signed() }; } else if (starts()) a = { t: '*', a, b: power(), imp: true };
      else return a;
    }
  };
  const signed = () => {
    if (peek() === '-') { take(); return { t: 'neg', a: signed() }; }
    if (peek() === '+') { take(); return signed(); }
    return power();
  };
  const power = () => {
    const a = atom();
    if (peek() !== '^') return a;
    take();
    return { t: '^', a, b: exponent() };
  };
  const exponent = () => {
    if (peek() === '-') { take(); return { t: 'neg', a: exponent() }; }
    return power();
  };
  const group = () => {
    take();
    const keep = bars; bars = 0;
    const a = expr();
    if (peek() === ')') take(); else if (i < T.length) fail('Check the parentheses.'); // a missing last ")" is allowed, as on a calculator
    bars = keep;
    return a;
  };
  const atom = () => {
    const t = T[i];
    if (!t) fail('The equation is not finished.');
    if (t.k === 'n') { take(); return N(t.v); }
    if (t.k === 'v') {
      take();
      if (calls && peek() === '(' && /^[fghkPQ]$/.test(t.v)) return { t: 'call', n: t.v, a: group() };
      if (calls && t.v === 'theta') return { t: 'v', n: '\\theta' };
      if (calls && t.v !== 'pi' && t.v !== 'e') return { t: 'v', n: t.v };
      if (t.v === 'theta' || t.v === 'r') fail(t.v === 'r' ? 'Polar equations are not in this version. If r is a number, use another letter.' : 'Use x for the angle. Polar equations are not in this version.');
      if (t.v === 'i') fail('This board graphs real numbers only, so i can\'t be used.');
      return t.v === 'pi' ? { t: 'pi' } : t.v === 'e' ? { t: 'e' } : { t: 'v', n: t.v };
    }
    if (t.k === '(') return group();
    if (t.k === '|') {
      take(); bars++;
      const a = expr();
      if (peek() !== '|') fail('An absolute value bar | is missing.');
      take(); bars--;
      return { t: 'f', n: 'abs', a };
    }
    if (t.k === 'f') return func();
    fail(t.k === ')' ? 'There is an extra ) or something is missing before it.' : `Something is missing before "${t.v}".`);
  };
  const func = () => {
    let n = take().v, pow = null, base = null;
    if (n === 'log' && peek() === '_') { take(); base = atom(); }
    if (peek() === '^') {
      take(); pow = exponent();
      if (pow.t === 'neg' && pow.a.t === 'n' && pow.a.v === '1') {
        if (!INV[n]) fail(`Write ${n}^-1 another way. Only sin, cos and tan have an inverse here.`);
        n = INV[n]; pow = null;
      }
    }
    let a;
    if (peek() === '(') a = group();
    else if (n === 'sqrt' || n === 'cbrt') a = atom();
    else {
      if (!T[i]) fail(`${n} needs something after it, such as ${n}(x).`);
      a = peek() === '-' ? signed() : power();
      while (starts() && peek() !== 'f') a = { t: '*', a, b: power(), imp: true };
    }
    const f = base ? { t: 'log', b: base, a } : n === 'exp' ? { t: '^', a: { t: 'e' }, b: a } : { t: 'f', n, a };
    return pow ? { t: '^', a: f, b: pow } : f;
  };
  const a = expr();
  if (i < T.length) fail(T[i].k === ')' ? 'There is an extra ).' : `I can't read the part starting at "${T[i].v}".`);
  return a;
}

const kids = (n) => [n.a, n.b].filter(Boolean);
export const has = (n, name) => (n.t === 'v' ? n.n === name : kids(n).some((k) => has(k, name)));
export const some = (n, f) => f(n) || kids(n).some((k) => some(k, f));
export function letters(n, out = new Set()) { if (n.t === 'v') out.add(n.n); kids(n).forEach((k) => letters(k, out)); return out; }
export function subst(n, vals) {
  if (n.t === 'v') return n.n in vals ? N(vals[n.n]) : n;
  if (!n.a && !n.b) return n;
  return { ...n, ...(n.a && { a: subst(n.a, vals) }), ...(n.b && { b: subst(n.b, vals) }) };
}

// ---- LaTeX
const prec = (n) => ({ '+': 1, '-': 1, neg: 1, '*': 2, '/': 3, '^': 4 }[n.t] || (n.t === 'n' && n.r.n < 0n ? 1 : 5));
export function toTex(n) {
  const par = (s) => `\\left(${s}\\right)`, wrap = (m, p) => (prec(m) < p ? par(toTex(m)) : toTex(m));
  switch (n.t) {
    case 'n': return n.v;
    case 'v': return n.n === 'ε' ? '\\varepsilon' : n.n;
    case 'pi': return '\\pi';
    case 'e': return 'e';
    case 'call': return `${n.n}\\!${par(toTex(n.a))}`;
    case '+': return `${toTex(n.a)} + ${wrap(n.b, prec(n.b) === 1 && n.b.t !== '+' && n.b.t !== '-' ? 2 : 1)}`;
    case '-': return `${toTex(n.a)} - ${wrap(n.b, 2)}`;
    case 'neg': return `-${wrap(n.a, 2)}`;
    case '*': {
      const a = n.a.t === 'neg' ? toTex(n.a) : wrap(n.a, 2), b = wrap(n.b, 2);
      return /^[\d.]/.test(b) || (/\d$/.test(a) && b.startsWith('\\frac')) ? `${a} \\cdot ${b}` : `${a} ${b}`;
    }
    case '/': return `\\frac{${toTex(n.a)}}{${toTex(n.b)}}`;
    case '^': {
      const e = toTex(n.b);
      if (n.a.t === 'f' && TRIG.includes(n.a.n)) return `\\${n.a.n}^{${e}}${par(toTex(n.a.a))}`;
      const bare = prec(n.a) === 5 && !['f', 'log'].includes(n.a.t);
      return `${bare || n.a.n === 'abs' ? toTex(n.a) : par(toTex(n.a))}^{${e}}`;
    }
    case 'log': return `\\log_{${toTex(n.b)}}${par(toTex(n.a))}`;
    case 'f': {
      const a = toTex(n.a);
      if (n.n === 'sqrt') return `\\sqrt{${a}}`;
      if (n.n === 'cbrt') return `\\sqrt[3]{${a}}`;
      if (n.n === 'abs') return `\\left|${a}\\right|`;
      return `\\${n.n}${par(a)}`;
    }
  }
}

/** Exact value of a constant made only of numbers and + - * / and whole powers, or null. */
export function exact(n) {
  const two = () => { const a = exact(n.a), b = a && exact(n.b); return b ? [a, b] : null; };
  switch (n.t) {
    case 'n': return n.r;
    case 'neg': { const a = exact(n.a); return a && rneg(a); }
    case '+': { const p = two(); return p && radd(...p); }
    case '-': { const p = two(); return p && rsub(...p); }
    case '*': { const p = two(); return p && rmul(...p); }
    case '/': { const p = two(); return p && !rzero(p[1]) ? rdiv(...p) : null; }
    case '^': {
      const p = two();
      if (!p || p[1].d !== 1n || p[1].n > 40n || p[1].n < -40n) return null;
      const [b, { n: e }] = p, m = e < 0n ? -e : e;
      if (rzero(b) && e <= 0n) return null;
      return e >= 0n ? R(b.n ** m, b.d ** m) : R(b.d ** m, b.n ** m);
    }
  }
  return null;
}

// ---- evaluation. Real numbers only; undefined comes out as NaN or ±Infinity.
const FN = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, sec: (u) => 1 / Math.cos(u), csc: (u) => 1 / Math.sin(u), cot: (u) => Math.cos(u) / Math.sin(u),
  arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan, ln: Math.log, log: Math.log10, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs,
};
/** Returns a function of x (and y). */
export function compile(n) {
  const a = n.a && compile(n.a), b = n.b && compile(n.b);
  switch (n.t) {
    case 'n': { const v = rnum(n.r); return () => v; }
    case 'v': return n.n === 'x' ? (x) => x : n.n === 'y' ? (x, y) => y : () => NaN;
    case 'pi': return () => Math.PI;
    case 'e': return () => Math.E;
    case 'neg': return (x, y) => -a(x, y);
    case '+': return (x, y) => a(x, y) + b(x, y);
    case '-': return (x, y) => a(x, y) - b(x, y);
    case '*': return (x, y) => a(x, y) * b(x, y);
    case '/': return (x, y) => { const d = b(x, y); return d === 0 ? NaN : a(x, y) / d; };
    case '^': {
      const e = exact(n.b);
      if (e) {
        const v = rnum(e), odd = e.d % 2n === 1n, neg = e.n % 2n !== 0n;
        if (rzero(e)) return (x, y) => (a(x, y) === 0 ? NaN : 1);
        // x^(1/3) of a negative number is real, x^(1/2) is not
        if (e.d !== 1n && odd) return (x, y) => { const u = a(x, y); return u < 0 ? (neg ? -1 : 1) * (-u) ** v : u ** v; };
        return (x, y) => a(x, y) ** v;
      }
      return (x, y) => { const u = a(x, y), w = b(x, y); return u === 0 && w === 0 ? NaN : u ** w; };
    }
    case 'log': return (x, y) => { const c = b(x, y); return c > 0 && c !== 1 ? Math.log(a(x, y)) / Math.log(c) : NaN; };
    case 'f': { const f = FN[n.n]; return (x, y) => f(a(x, y)); }
  }
}
