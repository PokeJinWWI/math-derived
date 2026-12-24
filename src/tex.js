import katex from 'katex';
import { macros, relate } from './kit.js';
const cache = new Map();
export function tex(s, display = false, access = true) {
  s = relate(s);
  const key = `${display ? 'D' : 'i'}${access ? 'a' : ''}|${s}`; // the bar keeps the label 'ar' apart from the accessible 'r'
  if (!cache.has(key)) {
    if (cache.size > 4000) cache.clear();
    cache.set(key, katex.renderToString(s, { displayMode: display, throwOnError: false, macros: { ...macros }, output: access ? 'htmlAndMathml' : 'html' }));
  }
  return cache.get(key);
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Prose with $inline math$. */
const plain = (s) => esc(s).replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g, '$1');
export const prose = (s) => s.split('$').map((x, i) => (i % 2 ? tex(x) : plain(x))).join('');

const HUES = { blue: 'bl', yellow: 'ye', green: 'te', orange: 'or', purple: 'pu', red: 're', gray: 'gy', white: 'wh' };
const KEYWORD = /\[\[([^|\]]+)\|([^\]]+)\]\]|\b(blue|yellow|green|orange|purple|red|gray|white)\b(?: (?:strips?|rectangles?|areas?|parts?|curves?|lines?|points?|heights?|bars?|layers?|triangles?|pieces?|shapes?|squares?|arrows?|lengths?|sides?|graphs?|steps?|chords?|tips?|path|column|staircase|spots?|ones?)\b)?/gi;
/** Prose whose keywords can be clicked: [[words|names of parts]], and any color word such as "blue strip". */
export const linked = (s) => s.split('$').map((x, i) => (i % 2 ? tex(x) : esc(x).replace(KEYWORD, (all, words, names, hue) => `<span role="button" tabindex="0" class="ref" data-names="${names || HUES[hue.toLowerCase()]}">${words || all}</span>`))).join('');
