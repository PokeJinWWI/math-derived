// Which of the model's answers to use: the most likely one that the board can really draw.
import { typed } from './latex.js';
import { mathTex } from '../src/text.js';
import { readAll } from '../src/equation.js';
import { readCurve } from '../src/tools/index.js';
import { letters, parseExpr } from '../src/expr.js';
const NAMES = [['\\sin', ['sS5', 'i1l/|', 'nmhu']], ['\\sin', ['sS', 'mn'], true], ['\\cos', ['cC<(', 'oO0aD', 'sS5,']], ['\\cos', ['cC', 'D'], true], ['\\tan', ['tT', 'a', 'nmhu']], ['\\ln', ['l', 'n']]];
const NEXT = new Set(['x', 't', '(', '\\theta', '\\left']);
/** A name that was read letter by letter, such as 5 i n, becomes sin again. Short ones only in front of x, t or a parenthesis. */
export function mend(tokens) {
  const out = []; for (let i = 0; i < tokens.length;) {
    if ((/^[sS]$/.test(tokens[i]) && tokens[i + 1] === '\\sin') || (/^[cC]$/.test(tokens[i]) && tokens[i + 1] === '\\cos')) { i++; continue; } // its first letter was read twice
    const f = NAMES.find(([, l, strict]) => l.every((set, k) => tokens[i + k]?.length === 1 && set.includes(tokens[i + k])) && (NEXT.has(tokens[i + l.length]) || (!strict && /[a-z]/i.test(tokens[i]) && 'ion'.includes(tokens[i + 1])))); if (f) { out.push(f[0]); i += f[1].length; } else out.push(tokens[i++]); }
  return out;
}
const TRIG = /^(sin|cos|tan|sec|csc|cot)$/, walk = (n, f) => { if (!n) return; f(n); walk(n.a, f); walk(n.b, f); };
/** How odd a reading is. 0 for something the board can draw with ordinary letters. The numbers are on the same scale as the scores. */
function odd(s) {
  let cost = 0; try { if (!readCurve(s)) readAll(s); } catch { cost += 4; }
  if ((s.match(/\(/g) || []).length !== (s.match(/\)/g) || []).length) cost += 1.5;
  const names = new Set(); for (const side of s.split(/[=<>≤≥≈≠,∈∉∪∩⊂⊆∅∞ℝℤℕℚ𝕎{}[\]]+/u).filter((q) => q.trim())) try {
    const tree = parseExpr(side, { calls: true }); letters(tree, names);
    walk(tree, (n) => { if (n.t === 'f' && TRIG.test(n.n)) { const l = letters(n.a); if (l.size && ![...l].some((c) => 'xyt'.includes(c) || c === '\\theta')) cost += 1.5; } // sin B is rare, sin(Bx) is not
      if (n.t === '*' && n.imp && n.b.t === 'n') cost += 2; }); // nobody writes A5
  } catch { /* counted above */ }
  for (const c of 'io') if (names.has(c)) cost += 3; return cost + 0.8 * Math.max(0, [...names].filter((c) => !'xyt\\theta'.includes(c)).length - 2); // y = A sin(Bx) + C is common, y = As/mx + B is not
}
/** lists: the answers for each picture of the same ink. Returns { text, sure } or null. */
export function choose(lists) {
  const all = new Map(), tops = [];
  lists.forEach((list, k) => {
    const mine = new Map();
    for (const { out, score: raw, clear } of list) for (const fixed of new Set([out, mend(out)])) { const same = fixed.length === out.length, score = raw - (same ? 0 : 0.5), text = typed(fixed), key = text && text.length <= 200 && !/[\\"`;\n]/.test(text) && mathTex(text); if (!key) continue; const q = mine.get(key); if (!q || q.score < score) mine.set(key, { text, score, plain: clear && same }); }
    tops.push([...mine].sort((a, b) => b[1].score - a[1].score)[0]);
    for (const [key, q] of mine) { const o = all.get(key) || { text: q.text, plain: true, p: lists.map(() => -7) }; o.p[k] = q.score; o.plain &&= q.plain; all.set(key, o); }
  });
  let best = null, top = -Infinity; for (const [key, o] of all) { const v = o.p.reduce((s, x) => s + x, 0) / lists.length - odd(o.text); if (v > top) { top = v; best = [key, o]; } }
  return best && { text: best[1].text, sure: best[1].plain && tops.every((t) => t?.[0] === best[0]) };
}
