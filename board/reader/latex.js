// The model writes LaTeX, one piece at a time. This turns it into the board's typing.
import { mathTex } from '../src/text.js';
const SAME = { '\\cdot': '*', '\\times': '*', '\\ast': '*', '\\div': '/', '\\pi': ' pi ', '\\theta': ' theta ', '\\vartheta': ' theta ', '\\vert': '|', '\\lvert': '|', '\\rvert': '|', '\\mid': '|', '\\leq': '<=', '\\geq': '>=', '\\approx': '≈', '\\neq': '≠', '\\{': '(', '\\}': ')', '[': '(', ']': ')' };
const SKIP = new Set(['\\left', '\\right', '\\,', '\\!', '\\ ', '\\;', '\\:', '\\quad', '\\qquad', '\\displaystyle', '\\big', '\\Big', '\\bigl', '\\bigr', '\\mathrm', '\\mathbf', '\\mathit', '\\textrm', '\\operatorname', '\\boldsymbol', '~', '\\limits']);
const single = (s) => /^(\d+(\.\d+)?|[a-z])$/i.test(s.trim()), par = (s) => (single(s) ? s.trim() : `(${s.trim()})`);

/** neat: leave out parentheses that aren't needed. */
function convert(tokens, neat) {
  let i = 0; const box = neat ? par : (s) => `(${s})`;
  const arg = () => { while (SKIP.has(tokens[i])) i++; if (tokens[i] === '{') { i++; const s = run('}'); i++; return s; } return one(); };
  const one = () => {
    const t = tokens[i++]; if (t === undefined) throw new Error('the end is missing');
    if (t === '{') { const s = run('}'); i++; return s; }
    if (SKIP.has(t)) return ''; if (Object.hasOwn(SAME, t)) return SAME[t];
    if (t === '\\frac' || t === '\\cfrac') { const a = arg(), b = arg(), next = tokens[i]; return neat && (next === undefined || ['=', '+', '-', '}', ')', ','].includes(next)) ? `${box(a)}/${box(b)}` : `(${box(a)}/${box(b)})`; }
    if (t === '\\sqrt') { if (tokens[i] !== '[') return `sqrt(${arg()})`; i++; const n = run(']'); i++; const a = arg(); return n.trim() === '3' ? `cbrt(${a})` : `((${a})^(1/(${n})))`; }
    if (t === '^') return `^${box(arg())}`; if (t === '_') return `_${box(arg())}`;
    const f = /^\\(sin|cos|tan|sec|csc|cot|ln|log|arcsin|arccos|arctan|exp)$/.exec(t); if (f) return ` ${f[1]}`;
    if (t[0] === '\\') throw new Error(t); return t;
  };
  const run = (end) => { let s = ''; while (i < tokens.length && tokens[i] !== end) { const start = s, t = tokens[i], v = one(); s = neat && t === '\\frac' && start && !/[=+\-(,]\s*$/.test(start) && v[0] !== '(' ? `${start}(${v})` : neat && t === '\\frac' && start && !/[=+\-(,]\s*$/.test(start) ? `${start}(${v})` : start + v; } return s; };
  const s = run(null).trim(); if (i < tokens.length) throw new Error('extra'); return s;
}
const space = (s) => s.replace(/\s+/g, ' ').replace(/(\d|\)|\|) (?=(sin|cos|tan|sec|csc|cot|ln|log|arc|theta|pi))/g, '$1').replace(/ ?([=≈≠]|<=|>=) ?/g, ' $1 ').replace(/([\w)|]) ?([+-]) ?/g, '$1 $2 ').replace(/\( | (?=\))/g, (m) => m.trim()).replace(/\s+/g, ' ').trim();
/** The board's typing, or null when there is something the board can't type. */
export function typed(tokens) {
  let safe; try { safe = convert(tokens, false).replace(/\s+/g, ' '); } catch { return null; }
  const want = mathTex(safe); if (!want) return null;
  try { const nice = space(convert(tokens, true)); return mathTex(nice) === want ? nice : safe; } catch { return safe; }
}
/** A label on a drawing: 5, 2.5, r = 3, 30 degrees, x. Returns { name, value, degrees } or null. */
export function label(tokens) {
  const m = /^(?:([a-zA-Z]|\\theta)(?:=|$|(?=\^)))?(\d+(?:\.\d+)?)?(\^\{?\\circ\}?)?$/.exec(tokens.filter((t) => !SKIP.has(t)).join('').replace(/^[xX]=/, '')); if (!m || (!m[1] && !m[2])) return null;
  const value = m[2] === undefined ? null : Number(m[2]); return value !== null && !(value > 0 && value <= 1000) ? null : { name: m[1] || '', value, degrees: !!m[3] };
}
