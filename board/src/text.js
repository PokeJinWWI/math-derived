// Typed words with math between $ signs, such as "Find the vertex of $y = x^2 - 4$". Math is only set neatly, never worked out.
import { parseExpr, toTex } from './expr.js';
import { looksSet, setTex, withDomain } from './sets.js';
const REL = { '=': '=', '<': '<', '>': '>', '≤': '\\le ', '≥': '\\ge ', '≈': '\\approx ', '≠': '\\ne ', ',': ',\\ ' };
/** LaTeX for typed math, or null when it can't be read as math. */
export function mathTex(s) {
  if (looksSet(s) || withDomain(s)) { const t = setTex(s); if (t) return t; }
  try {
    return s.replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/!=/g, '≠').split(/([=<>≤≥≈≠,])/).map((p) => p.trim()).filter((p) => p !== '').map((p) => REL[p] ?? toTex(parseExpr(p, { calls: true }))).join(' ') || null;
  } catch { return null; }
}
/** [{ tex } | { text }] for each line. An unpaired $ is an ordinary dollar sign. */
export function lines(s) {
  return String(s).split('\n').map((line) => {
    const p = line.split('$');
    if (p.length % 2 === 0) { const end = p.pop(); p[p.length - 1] += `$${end}`; }
    return p.map((x, i) => { const t = i % 2 ? mathTex(x) : null; return t ? { tex: t } : { text: x }; }).filter((x) => x.tex || x.text);
  });
}
/** Every equation inside a piece of text. */
export const equations = (s) => [...String(s).matchAll(/\$([^$\n]+)\$/g)].map((q) => q[1].trim()).filter((q) => q.includes('='));
