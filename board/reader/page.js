// The offline reader, as the board sees it: window.offlineReader.read(strokes) gives a reading in the same form as the other reader.
import { picture } from './picture.js';
import { label as labelOf } from './latex.js';
import { choose } from './choose.js';
import { rows } from './rows.js';
import { mendSets } from './struck.js';
const NORMAL = 0.15, THICK = 0.26;
let worker = null, ready = null, n = 0; const waiting = new Map();
const ask = (m) => new Promise((ok, no) => { const id = n++; waiting.set(id, [ok, no]); worker.postMessage({ id, ...m }); });
function start() {
  return (ready ||= (async () => {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data: { id, out, bad } }) => { const [ok, no] = waiting.get(id); waiting.delete(id); if (bad) no(new Error(bad)); else ok(out); };
    worker.onerror = (e) => { e.preventDefault(); for (const [, no] of waiting.values()) no(new Error(e.message || 'worker')); waiting.clear(); };
    await ask({ start: true });
  })().catch((e) => { worker?.terminate(); worker = ready = null; throw e; }));
}
/** Two pictures, with a normal and a thick line. The likeliest answer that the board can draw wins. When the two differ, the board says that part of it is a guess. */
export async function read(strokes) {
  await start(); const list = rows(strokes); if (list.length < 2) return one(strokes);
  const got = []; for (const r of list) got.push(await one(r)); if (!got.some((g) => g.equation)) return one(strokes); // a line that can't be read never hides the others
  return { ...got[0], kind: 'text', sure: got.every((g) => g.sure), equation: '', text: got.map((g) => g.text || '?').join('\n') };
}
/** A lone digit is hard to read without anything beside it, so "x =" is drawn in front, the size of the label. */
function lead(strokes) {
  const P = strokes.flat(), x = Math.min(...P.map((p) => p[0])), y0 = Math.min(...P.map((p) => p[1])), h = Math.max(...P.map((p) => p[1])) - y0 || 1, line = (a, b, c, d) => Array.from({ length: 9 }, (_, i) => [x - (2.6 - a - ((c - a) * i) / 8) * h, y0 + (b + ((d - b) * i) / 8) * h, 1]);
  return [line(0.1, 0.35, 0.7, 0.95), line(0.7, 0.33, 0.08, 0.97), line(1.25, 0.52, 1.95, 0.5), line(1.27, 0.75, 1.96, 0.74), ...strokes];
}
/** A label on a drawing: { name, value, degrees }, or null. Two of three readings have to agree. */
export async function label(strokes) {
  await start(); const seen = new Map(), ink = lead(strokes);
  for (const thick of [0.11, 0.16, 0.22]) { const q = labelOf(await ask({ pixels: picture(ink, thick), label: true })), k = JSON.stringify(q); if (q) { seen.set(k, (seen.get(k) || 0) + 1); if (seen.get(k) > 1) return q; } }
  return null;
}
async function one(strokes) {
  const lists = []; for (const thick of [NORMAL, THICK]) lists.push(await ask({ pixels: picture(strokes, thick) })); let best = choose(lists); if (best) { const q = mendSets(best.text, strokes); best = { text: q.text, sure: best.sure && q.sure }; }
  return { offline: true, by: 2, kind: best ? 'equation' : 'none', sure: !!best?.sure, equation: best?.text || '', text: best ? `$${best.text}$` : '', shape: '', sketch: false, sizes: {} };
}
window.offlineReader = { read, label, lines: (strokes) => rows(strokes).length };
