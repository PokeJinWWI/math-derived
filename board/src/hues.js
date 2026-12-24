// Every variable has a color of its own: the same in an equation, on its slider, on a model and in an answer. x and y stay as they are.
const FIRST = { r: 0, a: 0, s: 1, b: 1, l: 2, c: 2, w: 3, d: 3, h: 4, k: 4, m: 5, p: 5, n: 6, q: 6, t: 7, u: 7 }; // the color a letter gets when it is still free
/** { letter: color } for the letters that are used together. No two share a color, as long as there are enough. */
export function huesOf(letters, T) { if (!T.vars) return {};
  const out = {}, used = new Set(), n = T.vars.length, l = [...new Set(letters)].filter((c) => c && !['x', 'y'].includes(c)); for (const c of l) { let i = FIRST[c] ?? c.codePointAt(0) % n; for (let k = 0; k < n && used.has(i); k++) i = (i + 1) % n; used.add(i); out[c] = T.vars[i]; } return out;
}
const lone = (t) => (/^([A-Za-z\u03b8]|\u03b5)/.exec(t || '') || [])[0];
/** The letter that stands for a size of a solid: what was written on it, or its usual one. */
export const letterOf = (c, k) => lone(c.tags?.[k]) || k;
/** The colors for one card. sides: the letters on the sides of a flat shape. */
export function huesFor(c, T, sides = []) { return c.type === 'graph' ? huesOf(Object.keys(c.params || {}), T) : c.type === 'solid' ? huesOf([...(c.shape === 'part' ? ['r', 'l', 'w', 's', 'h'] : Object.keys(c.dims || {}).filter((k) => /^[a-z]$/.test(k) && k !== 'n')).map((k) => letterOf(c, k)), ...(c.round ? [letterOf(c, 'r')] : []), ...sides.map((s, i) => lone(c.tags?.[`s${i}`]) || lone(s))], T) : {}; }
/** The same LaTeX with its variables in color. Names of functions and words are left alone. */
export function paint(tex, hues) { return tex.replace(/\\(?:text|mathbb|mathrm|operatorname|textcolor)\{[^}]*\}|\\[A-Za-z]+|\\.|[A-Za-z\u03b5]/g, (m) => { const c = hues[m === '\\varepsilon' ? '\u03b5' : m === '\\theta' ? '\u03b8' : m]; return c ? `\\textcolor{${c}}{${m}}` : m; }); }
