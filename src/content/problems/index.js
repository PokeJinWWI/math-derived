// Problem types, in textbook order. ch: the CPM Precalculus Third Edition (13 chapters) chapters where the type comes up.
import a from './ch01-05.js';
import b from './ch02-trig.js';
import c from './ch06-09.js';
import d from './ch10-13.js';
/** Our own short topic names, not the book's titles. */
export const chapters = { 1: 'Functions and radians', 2: 'Trig functions and equations', 3: 'Algebra and area under a curve', 4: 'Polynomials and rational functions', 5: 'Exponentials and logarithms', 6: 'Triangles and vectors', 7: 'Limits and rates of change', 8: 'More trig: waves and identities', 9: 'Matrices', 10: 'Conics and parametric equations', 11: 'Polar and complex numbers', 12: 'Sequences and series', 13: 'Toward calculus' };
export const types = [...a, ...b, ...c, ...d].sort((p, q) => p.ch[0] - q.ch[0]);
types.forEach((x) => { x.problem = true; });
export const typeBySlug = new Map(types.map((x) => [x.slug, x]));
export const typesFor = (slug) => types.flatMap((x) => x.formulas.filter(([s]) => s === slug).map(([, why]) => [x, why]));
const list = (c) => (c.length < 3 ? c.join(' and ') : `${c.slice(0, -1).join(', ')} and ${c.at(-1)}`);
export const chapterList = (c) => `chapter${c.length > 1 ? 's' : ''} ${list(c)}`;
export const chapterTag = (x) => `CPM ${chapterList(x.ch)}`;
