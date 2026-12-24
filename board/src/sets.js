// Set notation: {x ∈ ℝ | x > 2}, intervals such as [0, 5), ∪ and ∩, and conditions such as -1 < x ≤ 3.
// A region is a list of intervals { a, b, ac, bc }: a and b are exact values, null for no end, and ac, bc say whether the end belongs to it.
import { MathError, parseExpr, toTex, letters, compile } from './expr.js';
import { analyze } from './analyze.js';
import { ktex, K } from './num.js';
const fail = (m) => { throw new MathError(m); }, MARK = /[∈∉∪∩⊂⊆∅∞ℝℤℕℚ𝕎{}<>≤≥≠]/u;
/** The number sets. Whole numbers start at 0 and natural numbers at 1. */
export const SETS = { ℝ: ['R', 'real numbers'], ℚ: ['Q', 'rational numbers'], ℤ: ['Z', 'integers'], 𝕎: ['W', 'whole numbers'], ℕ: ['N', 'natural numbers'] }, LETTERS = Object.fromEntries(Object.entries(SETS).map(([k, [c]]) => [c, k]));
/** Typed words and look-alikes become the real symbols. */
export function tidySet(s) {
  return String(s).replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/!=|=\/=/g, '≠').replace(/\binfinity\b|\binf\b|\boo\b/gi, '∞').replace(/\bunion\b/gi, '∪').replace(/\bintersect(ion)?\b/gi, '∩').replace(/\bnot\s+in\b/gi, '∉').replace(/\bin\b/gi, '∈').replace(/[−–—]/g, '-')
    .replace(/\\ ?\{/g, '{').replace(/\\ ?\}/g, '}').replace(/([a-z])\s*[εϵ]\s*(?=[ℝℤℕℚ𝕎[({∅A-Z])/gu, '$1 ∈ ').replace(/ϵ/g, 'ε').replace(/([∈∉⊂⊆∪∩]\s*)([RZNQW])\2?(?![A-Za-z])/g, (m, a, c) => a + LETTERS[c]).replace(/^\s*([RZNQW])\1?\s*(?=[∪∩⊂⊆])/, (m, c) => `${LETTERS[c]} `).replace(/([∈∉⊂⊆∪∩]\s*)(?:the\s+)?(real|rational|integer|whole|natural)s?(?:\s+numbers?)?\b/gi, (m, a, w) => a + { real: 'ℝ', rational: 'ℚ', integer: 'ℤ', whole: '𝕎', natural: 'ℕ' }[w.toLowerCase()]);
}
/** Splits at these signs, but not inside parentheses, brackets or braces. Returns [part, sign, part, ...]. */
function split(s, signs) { const out = ['']; let deep = 0; for (const c of s) { if ('([{'.includes(c)) deep++; if (')]}'.includes(c)) deep--; if (!deep && signs.includes(c)) out.push(c, ''); else out[out.length - 1] += c; } return out.map((p) => p.trim()); }
const inBraces = (s) => /^\{[^]*\}$/.test(s) && split(s, '').length === 1, builder = (s) => /^\s*([a-z])\s*(?:∈([^|:]*))?\s*[|:]([^]*)$/.exec(s);
/** Is this about a set, and not an equation or a plain expression? */
export const looksSet = (s) => { const t = tidySet(s); if (/^\s*(\[[^,]*,[^,]*[\])]|\([^,]*,[^,]*\])\s*$/.test(t) || (/^\s*\{[^]*\}\s*$/.test(t) && builder(t.trim().slice(1, -1)))) return true; return MARK.test(t) && !/(^|[^a-z])[yr]\s*(=|\(|$)/i.test(t.replace(/\{[^]*\}/g, '')) && (/[∈∉∪∩⊂⊆∅∞ℝℤℕℚ𝕎<>≤≥≠]/u.test(t) || (/\{/.test(t) && /[|:,]/.test(t) && !/[=]/.test(t.replace(/^\s*[A-Z]\s*=/, '')))); };

// ---- working it out
// A region of separate numbers has only: 'ℤ', and one of fractions has only: 'ℚ'. Then just those numbers in its intervals belong to it.
const val = (k, no) => (k ? k.v : no), ends = (r) => r.flatMap((q) => [q.a, q.b]).filter(Boolean);
export const holds = (r, x) => (r.only !== 'ℤ' || Number.isInteger(x)) && within(r, x);
const within = (r, x) => r.some((q) => { const a = val(q.a, -Infinity), b = val(q.b, Infinity); return (x > a || (q.ac && x === a)) && (x < b || (q.bc && x === b)); });
/** The numbers where test is true, when it can only change at these values. */
function region(cuts, test) {
  const c = cuts.filter(Boolean).sort((p, q) => p.v - q.v).filter((k, i, l) => !i || k.v - l[i - 1].v > 1e-12 * Math.max(1, Math.abs(k.v))), out = []; let open = null; const start = (a, ac) => { open = { a, ac }; }, stop = (b, bc) => { out.push({ ...open, b, bc }); open = null; };
  for (let i = 0; i <= c.length; i++) {
    const lo = c[i - 1]?.v, hi = c[i]?.v, m = lo === undefined ? (hi === undefined ? 0 : hi - 1 - Math.abs(hi)) : hi === undefined ? lo + 1 + Math.abs(lo) : (lo + hi) / 2; if (test(m)) { if (!open) start(c[i - 1] || null, false); } else if (open) stop(c[i - 1], true);
    if (i < c.length) { const on = test(c[i].v); if (on) { if (!open) start(c[i], true); } else if (open) stop(c[i], false); }
  }
  if (open) stop(null, false); return out;
}
const ALL = [{ a: null, b: null, ac: false, bc: false }], only = (r, k) => { if (k) r.only = k; return r; }, meet = (p, q) => only(region([...ends(p), ...ends(q)], (x) => within(p, x) && within(q, x)), p.only === 'ℤ' || q.only === 'ℤ' ? 'ℤ' : p.only || q.only);
const both = (p, q) => region([...ends(p), ...ends(q)], (x) => within(p, x) || within(q, x)), spots = (r) => r.every((k) => k.a && k.b && k.a.v === k.b.v), full = (r) => !r.only && r.length === 1 && !r[0].a && !r[0].b;
function join(p, q) {
  if (p.only === q.only) return only(both(p, q), p.only); if (full(p) || !q.length) return p; if (full(q) || !p.length) return q; for (const [a, b] of [[p, q], [q, p]]) if (a.only === 'ℤ' && spots(b) && b.every((k) => Number.isInteger(k.a.v))) return only(both(a, b), 'ℤ'); return fail('The board can\'t draw separate numbers and whole stretches of the line as one set.');
}
const outside = (p) => (p.only ? fail('The board can\'t draw what is left when a set of separate numbers is taken out.') : region(ends(p), (x) => !within(p, x)));
/** One of the number sets. */
const numbers = (s) => { const from = (n) => only([{ a: exactOf(parseExpr(String(n)), n), b: null, ac: true, bc: false }], 'ℤ'); return s === 'ℝ' ? ALL : s === 'ℚ' ? only([...ALL], 'ℚ') : s === 'ℤ' ? only([...ALL], 'ℤ') : from(s === 'ℕ' ? 1 : 0); };
const number = (s) => { const t = s.replace(/^\+/, '').trim(); if (/^-\s*∞$/.test(t)) return { v: -Infinity }; if (t === '∞') return { v: Infinity }; const e = parseExpr(t); if (letters(e).size) fail('The ends of an interval have to be numbers.'); const v = compile(e)(0, 0); if (!Number.isFinite(v)) fail('One end isn\'t a number.'); const k = exactOf(e, v); return { ...k, v, ...(!k.q && { tex: toTex(e) }) }; };
/** Where x - (this number) is 0: the board's own way to get an exact value. */
const exactOf = (e, v) => { const k = analyze({ t: '-', a: { t: 'v', n: 'x' }, b: e }).xint[0]; return k && Math.abs(k.v - v) < 1e-9 * Math.max(1, Math.abs(v)) ? k : K(v); };
const TEST = { '<': (d) => d < 0, '>': (d) => d > 0, '≤': (d) => d <= 0, '≥': (d) => d >= 0, '=': (d) => d === 0, '≠': (d) => d !== 0 && !Number.isNaN(d) };
/** One comparison, such as x^2 < 4. name: the letter it is about. */
function compare(left, sign, right, name) {
  const swap = (s) => { const e = parseExpr(s); const l = [...letters(e)]; if (l.some((c) => c !== name)) fail(`Use only ${name} in the condition.`); return JSON.parse(JSON.stringify(e, (k, v) => (typeof v === 'bigint' ? `${v}n` : v)), (k, v) => (typeof v === 'string' && /^-?\d+n$/.test(v) ? BigInt(v.slice(0, -1)) : v?.t === 'v' ? { t: 'v', n: 'x' } : v)); };
  const g = { t: '-', a: swap(left), b: swap(right) }, o = analyze(g), f = compile(g), no = () => fail('That condition is too hard for the board to work out. Try a simpler one, such as x > 2.'); if (!letters(g).size) no(); if (!o.sureX || o.xfams.length || o.fams.length) no();
  const zeros = o.xint, cuts = [...zeros, ...o.va, ...o.holes.map((h) => h.x)], at = (x) => (zeros.some((k) => k.v === x) ? 0 : f(x)), test = (x) => { const d = at(x); return !Number.isNaN(d) && TEST[sign](d); }, out = region(cuts, test);
  for (let i = -400; i <= 400; i++) { const x = Math.sign(i) * (10 ** (Math.abs(i) / 130) - 1) + 0.000137; if (test(x) !== within(out, x) && Math.abs(f(x)) > 1e-7) no(); } return out;
}
/** x > 2, -1 < x ≤ 3, x ∈ [0, 5), and several of these with commas, "and" or "or". */
export function condition(text, name = 'x') {
  const s = tidySet(text); if (/\bor\b/i.test(s)) return s.split(/\bor\b/i).map((p) => condition(p, name)).reduce(join);
  return s.split(/\band\b/i).flatMap((p) => split(p, ',').filter((q) => q !== ',')).map((p) => {
    const t = split(p, '∈∉'); if (t.length === 3) { if (t[0] !== name) fail(`Write ${name} in front of ${t[1]}.`); const r = setOf(t[2]); return t[1] === '∈' ? r : outside(r); }
    const q = split(p, '<>≤≥=≠'); if (q.length < 3 || q.some((z) => !z)) fail('Write a condition such as x > 2.'); let r = ALL; for (let i = 1; i < q.length; i += 2) r = meet(r, compare(q[i - 1], q[i], q[i + 1], name)); return r;
  }).reduce(meet);
}
/** The numbers in a set that is written out. */
function setOf(text) {
  const s = text.trim(); if (!s) fail('A set is missing.'); const q = split(s, '∪∩'); if (q.length > 1) { let r = setOf(q[0]); for (let i = 1; i < q.length; i += 2) r = (q[i] === '∪' ? join : meet)(r, setOf(q[i + 1])); return r; }
  if (Object.hasOwn(SETS, s)) return numbers(s); if (s === '∅' || /^\{\s*\}$/.test(s)) return [];
  if (inBraces(s)) { const inner = s.slice(1, -1), b = builder(inner); if (b) return meet(b[2] ? setOf(b[2]) : ALL, condition(b[3], b[1])); if (/[<>≤≥≠]/.test(inner)) return condition(inner, (/[a-z]/.exec(inner) || ['x'])[0]); return split(inner, ',').filter((z) => z !== ',').map((z) => { const k = number(z); if (!Number.isFinite(k.v)) fail('∞ is not a number, so it can\'t be in a set.'); return [{ a: k, b: k, ac: true, bc: true }]; }).reduce(join, []); }
  const m = /^([[(])([^]*)([\])])$/.exec(s), two = m && split(m[2], ',').filter((z) => z !== ','); if (two?.length === 2) { const [a, b] = two.map(number); if (!(a.v < b.v) && !(a.v === b.v && m[1] === '[' && m[3] === ']')) fail('An interval goes from the smaller number to the larger one.'); if ((a.v === -Infinity && m[1] === '[') || (b.v === Infinity && m[3] === ']')) fail('Use a parenthesis next to ∞, since it is never reached.'); return [{ a: a.v === -Infinity ? null : a, b: b.v === Infinity ? null : b, ac: m[1] === '[', bc: m[3] === ']' }]; }
  if (m && m[1] === '(' && m[3] === ')' && two?.length === 1) return setOf(m[2]); if (/^[A-Z]$/.test(s)) fail(`The board doesn't know what ${s} is. Write the set out, such as {x | x > 2}.`); return fail('That isn\'t a set the board can read. Try {x | x > 2} or [0, 5).');
}
/** Something for a number line: { region, tex, name }, or null when the line isn't about a set. Throws MathError when it can't be worked out. */
export function readSet(text) {
  const s = tidySet(text).trim(); if (!s || s.length > 200 || !looksSet(s) || s.includes(';')) return null; const named = /^([A-Z])\s*=\s*([^]+)$/.exec(s), body = named ? named[2] : s, tex = setTex(s); if (!tex) fail('That set notation can\'t be read. Try {x | x > 2}.');
  const set = split(body, '⊂⊆').length === 1 && (/^[[({ℝℤℕℚ𝕎∅]/u.test(body)) && split(body, '∈∉<>≤≥≠=').length === 1; if (set) return { region: setOf(body), tex, name: builder(body.slice(1))?.[1] || 'x' };
  const name = (/(?:^|[^a-z])([a-z])(?![a-z])/.exec(body) || [])[1]; if (!name) return fail('The board can show this, but there is nothing to draw on a number line.'); return { region: condition(body, name), tex, name };
}
/** An equation with a condition after it: { eq, cond }, or null. The condition follows a comma, a bar, braces, or the word for. */
export function withDomain(text) {
  const s = tidySet(text), has = (c) => /[<>≤≥∈∉≠]/.test(c) && !/=(?!=)/.test(c.replace(/[≤≥≠]/g, '')); let m = /^([^{}]*=[^{}]*)\{([^{}]*[<>≤≥∈∉≠][^]*)\}\s*$/.exec(s); if (m) return { eq: m[1], cond: m[2].replace(/^\s*[a-z]\s*[|:]/, '') };
  m = /^([^]*?=[^]*?)\b(?:for|where|when|if)\b([^]+)$/i.exec(s); if (m && has(m[2])) return { eq: m[1], cond: m[2] }; const l = split(s, ','), i = l.findIndex((p, k) => k && p !== ',' && has(p)); if (i > 0 && l[0].includes('=')) return { eq: l.slice(0, i - 1).join(' '), cond: l.slice(i).join(' ') };
  const at = s.lastIndexOf('|'); if (at > 0 && (s.match(/\|/g).length % 2) && has(s.slice(at + 1)) && s.slice(0, at).includes('=')) return { eq: s.slice(0, at), cond: s.slice(at + 1) }; return null;
}

// ---- how it looks
const SIGN = { '∈': '\\in ', '∉': '\\notin ', '∪': '\\cup ', '∩': '\\cap ', '⊂': '\\subset ', '⊆': '\\subseteq ', '<': '<', '>': '>', '≤': '\\le ', '≥': '\\ge ', '=': '=', '≠': '\\ne ', ',': ',\\ ' };
/** LaTeX for set notation, or null. */
export function setTex(text) {
  const go = (s) => {
    s = s.trim(); if (!s) throw new Error('empty'); const w = /^([^]*?)\b(and|or)\b([^]*)$/i.exec(s); if (w && split(w[1], '').length === 1 && (w[1].match(/[([{]/g) || []).length === (w[1].match(/[)\]}]/g) || []).length) return `${go(w[1])}\\ \\text{${w[2]}}\\ ${go(w[3])}`;
    for (const signs of ['∈∉⊂⊆<>≤≥=≠,', '∪∩']) { const q = split(s, signs); if (q.length > 1) return q.map((p, i) => (i % 2 ? SIGN[p] : go(p))).join(' '); }
    if (Object.hasOwn(SETS, s)) return `\\mathbb{${SETS[s][0]}}`; if (s === '∅' || /^\{\s*\}$/.test(s)) return '\\varnothing'; if (s === '∞') return '\\infty '; if (/^-\s*∞$/.test(s)) return '-\\infty ';
    if (inBraces(s)) { const inner = s.slice(1, -1), b = builder(inner); return b ? `\\left\\{${b[1]}${b[2] ? ` \\in ${go(b[2])}` : ''} \\ \\middle|\\ ${go(b[3])}\\right\\}` : `\\left\\{${go(inner)}\\right\\}`; }
    const m = /^([[(])([^]*)([\])])$/.exec(s); if (m && split(m[2], ',').length === 3) return `\\left${m[1]}${go(m[2])}\\right${m[3]}`; if (m && m[1] === '(' && m[3] === ')' && MARK.test(m[2])) return `\\left(${go(m[2])}\\right)`; return toTex(parseExpr(s, { calls: true }));
  };
  try { return go(tidySet(text)); } catch { return null; }
}
/** One end of an interval, exactly as it was typed when the board has no exact form of its own. */
export const numberTex = (k) => { if (k.tex) return k.tex; const q = ktex(k); return `${q.ap ? '\\approx ' : ''}${q.t}`; };
/** The whole numbers of a region that lie from lo to hi. */
export const wholes = (r, lo, hi) => { const out = []; for (let n = Math.ceil(lo); n <= hi && out.length < 400; n++) if (holds(r, n)) out.push(n); return out; };
/** The numbers of a set of separate numbers, listed: ..., -1, 0, 1, ... */
function members(r) {
  const v = r.flatMap((q) => [q.a, q.b]).filter(Boolean).map((k) => k.v), lo = Math.floor(Math.min(0, ...v)) - 2, hi = Math.ceil(Math.max(0, ...v)) + 3, left = r.some((q) => !q.a), right = r.some((q) => !q.b), l = wholes(r, lo, hi), short = l.length > 11 ? [...l.slice(0, 4), '\\ldots', ...l.slice(-3)] : l; return [...(left ? ['\\ldots'] : []), ...short, ...(right ? ['\\ldots'] : [])].join(',\\ ') || '\\ ';
}
/** The region in interval notation, or as a list when its numbers stand apart. */
export function intervals(r) {
  if (!r.length) return '\\varnothing'; if (r.only === 'ℤ') return `\\left\\{${members(r)}\\right\\}`; if (r.only) return full(only([...r], '')) || (r.length === 1 && !r[0].a && !r[0].b) ? '\\mathbb{Q}' : `\\mathbb{Q} \\cap ${r.length > 1 ? `\\left(${intervals([...r])}\\right)` : intervals([...r])}`; const pts = r.filter((q) => q.a && q.b && q.a.v === q.b.v), rest = r.filter((q) => !pts.includes(q)), t = numberTex, l = rest.map((q) => [q.a ? q.a.v : -Infinity, `\\left${q.ac ? '[' : '('}${q.a ? t(q.a) : '-\\infty'},\\ ${q.b ? t(q.b) : '\\infty'}\\right${q.bc ? ']' : ')'}`]);
  if (pts.length) l.push([pts[0].a.v, `\\left\\{${pts.map((q) => t(q.a)).join(',\\ ')}\\right\\}`]); return l.sort((p, q) => p[0] - q[0]).map((q) => q[1]).join(' \\cup ');
}
