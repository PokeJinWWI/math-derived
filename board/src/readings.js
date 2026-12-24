// What handwriting was read as, so the same ink is never sent twice. Readings are kept with the board and saved in its file.
import { clamp } from './theme.js';

const UNIT = 1e4, MOST = 200, ROOM = 200_000; // a board keeps at most this many readings, and this many characters of them
const KINDS = ['equation', 'solid', 'flat', 'text', 'none'], NAMES = ['cuboid', 'cube', 'prism', 'pyramid', 'cylinder', 'cone', 'sphere', 'other', ''], SIZES = ['l', 'w', 'h', 's', 'n', 'r'];

/**
 * What a piece of writing looks like, wherever it is and however large: { z, s }. z is its size on the board.
 * s has one row for each stroke: how many points it has, then five of them measured from the corner of the whole selection.
 * Color and place are left out, so moving, resizing, recoloring and copying change nothing. Turning does: a 6 becomes a 9.
 */
export function shapeOf(strokes) {
  let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of strokes) for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  const z = Math.max(c - a, d - b, 0.01);
  return { z: +z.toFixed(2), s: strokes.map((p) => [p.length, ...[0, 1, 2, 3, 4].flatMap((i) => { const [x, y] = p[Math.round((i * (p.length - 1)) / 4)]; return [Math.round(((x - a) / z) * UNIT), Math.round(((y - b) / z) * UNIT)]; })]) };
}
/** The same writing? Ink is stored to a hundredth of a unit, so small writing needs a little more slack. */
export function alike(p, q) {
  if (p.s.length !== q.s.length) return false;
  const slack = 4 + 600 / Math.max(1, Math.min(p.z, q.z)), left = [...q.s];
  return p.s.every((r) => { const i = left.findIndex((t) => t[0] === r[0] && t.every((v, j) => !j || Math.abs(v - r[j]) <= slack)); if (i < 0) return false; left.splice(i, 1); return true; });
}

/** book: the board's list of readings, [{ z, s, said }]. Every undo step of one board shares the same list, so undo never forgets. */
export const recall = (book, ink) => book.find((r) => alike(r, ink)) || null;
export function remember(book, ink, said) {
  const old = book.findIndex((r) => alike(r, ink)); if (old >= 0) book.splice(old, 1);
  const r = { ...ink, said }; book.push(r); trim(book); return r;
}
function trim(book) {
  if (book.length > MOST) book.splice(0, book.length - MOST);
  let n = 0, i = book.length; while (i > 0 && (n += JSON.stringify(book[i - 1]).length) <= ROOM) i--;
  book.splice(0, i); // the oldest go first
}

/**
 * ask(): sends the ink and resolves to a reading, or rejects. Returns read(book, strokes, ask, again), which gives { r } right away
 * when the ink is known, or { wait }, a promise for r. Ink that is already on its way is never sent a second time.
 * Failures are not kept, and neither are practice answers.
 */
export function makeReader() {
  const going = [];
  return function read(book, strokes, ask, again = false) {
    const ink = shapeOf(strokes), same = going.find((g) => g.book === book && alike(g.ink, ink)); if (same) return { wait: same.wait };
    const r = again ? null : recall(book, ink); if (r) return { r };
    const g = { book, ink }; going.push(g);
    g.wait = (async () => { try { const said = await ask(); return said.practice ? { ...ink, said } : remember(book, ink, said); } finally { going.splice(going.indexOf(g), 1); } })();
    return { wait: g.wait };
  };
}

/** The user changed the typed line before using it. It is what this ink opens with from now on. as: 'graph' or 'solid'. */
export function correct(r, as, typed) {
  r.said = { ...r.said, [as]: typed.slice(0, 400), ...(as === 'graph' && r.said.kind === 'equation' && { text: typed.split(';').map((t) => t.trim()).filter(Boolean).map((t) => `$${t}$`).join('\n').slice(0, 2000) }) };
}

const line = (v, n) => (typeof v === 'string' ? v.replace(/[^\P{C}\n]/gu, '').slice(0, n) : '');
/** Readings from a file: keeps only what this app wrote, in the form it wrote it. */
export function cleanReadings(list) {
  const book = (Array.isArray(list) ? list : []).slice(-MOST).flatMap((r) => {
    const o = r?.said, z = r?.z, s = r?.s;
    if (!o || !KINDS.includes(o.kind) || !(Number.isFinite(z) && z > 0) || !Array.isArray(s) || !s.length || !s.every((t) => Array.isArray(t) && t.length === 11 && Number.isInteger(t[0]) && t[0] > 0 && t.every((v) => Number.isInteger(v) && v >= 0 && (v <= UNIT || v === t[0])))) return [];
    const graph = line(o.graph, 400).replace(/\n/g, ' '), solid = line(o.solid, 400).replace(/\n/g, ' ');
    return [{ z: clamp(z, 0.01, 1e7), s: s.map((t) => [...t]), said: { kind: o.kind, sure: o.sure === true, equation: line(o.equation, 200).replace(/\n/g, ' '), text: line(o.text, 2000), shape: NAMES.includes(o.shape) ? o.shape : '', sketch: o.sketch === true, sizes: Object.fromEntries(SIZES.map((k) => { const v = o.sizes?.[k]; return [k, typeof v === 'number' && v > 0 && v <= 1000 ? v : null]; })), ...(o.offline === true && { offline: true, ...(o.by === 2 && { by: 2 }) }), ...(graph && { graph }), ...(solid && { solid }) } }];
  });
  trim(book); return book;
}
