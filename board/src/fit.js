// A sketch gives way to its clean drawing in the same place and at the same size. The board has no edges, and nothing else on it moves.
import { HEAD } from './doc.js';
import { outline, eye, SHAPES } from './solids.js';

export const boxOf = (pts) => pts.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
const mid = (b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], across = (b) => Math.hypot(b[2] - b[0], b[3] - b[1]);
/** The outline of a solid or flat shape as it is drawn on the board, without the empty margin of its card. */
export function drawnAt(c) {
  if (c.shape === 'slice') { const m = Math.min(c.w, c.h) * 0.4, x = c.x + c.w / 2, y = c.y + HEAD + c.h / 2; return [[x - m, y - m], [x + m, y - m], [x + m, y + m], [x - m, y + m]]; }
  return outline(c).map(([x, y]) => [c.x + x, c.y + HEAD + y]);
}
export const drawnBox = (c) => boxOf(drawnAt(c));
/** The card, sized and placed so that its drawing has the same center as a box on the board and is as big from corner to corner. */
export function fitTo(card, box) {
  const c = { ...card, x: 0, y: 0, w: 100, h: 100 }, { size } = eye(c, 100, 100), near = (v) => Math.round(v * 100) / 100;
  if (!SHAPES[c.shape].form && c.shape !== 'slice') { delete c.span; if (size < 2.5) c.span = size; } // a model with small sizes fills its card too
  const w = near(Math.max(24, (100 * across(box)) / across(drawnBox(c)))), n = { ...c, w, h: w }, [a, b] = mid(drawnBox(n)), [x, y] = mid(box);
  return { ...n, x: near(x - a), y: near(y - b) };
}
/** The page after the strokes in gone give way to a card. Everything else stays as it is. */
export function swapIn(p, gone, card) { const out = new Set(gone); return { ...p, strokes: p.strokes.filter((s) => !out.has(s)), cards: [...p.cards, card] }; }
