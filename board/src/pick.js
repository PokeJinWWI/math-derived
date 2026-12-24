// Selecting and moving things. Everything here works in page units and returns new objects.
import { HEAD, toPage, fromPage } from './doc.js';
import { inside, circled } from './lasso.js';
import { drawnAt } from './fit.js';

export const MINI = 60;
/** Text and covers have no title above them. */
export const bare = (c) => c.type === 'text' || c.type === 'cover';
export const plot = (c) => [c.x, c.y + HEAD, c.x + c.w, c.y + HEAD + c.h];
/** The part of the board a card takes up. A graph has its equation above it. */
export function area(c) {
  if (bare(c)) return [c.x, c.y, c.x + c.w, c.y + c.h];
  if (c.mini) { const x = c.x + c.w / 2, y = c.y + HEAD + c.h / 2; return [x - MINI / 2, y - MINI / 2, x + MINI / 2, y + MINI / 2]; }
  return c.type === 'graph' ? [c.x, c.y + HEAD - 36, c.x + c.w, c.y + HEAD + c.h] : plot(c);
}
/** The same, without the empty margin around a model. */
export function core(c) { const a = area(c); if (c.type !== 'solid' || c.mini) return a; const m = Math.min(c.w, c.h) * 0.4, y = (a[1] + a[3]) / 2, x = (a[0] + a[2]) / 2; return [x - m, y - m, x + m, y + m]; }
const meet = (a, b, gap = 0) => a[0] < b[2] + gap && a[2] > b[0] - gap && a[1] < b[3] + gap && a[3] > b[1] - gap;
/**
 * After something appears or grows, its neighbors slide out of the way, the shortest way that is free. Handwriting stays put.
 * note(c): extra height under a card. view: the part of the board on the screen, where neighbors should stay if they can. Returns the page, or the same page when nothing is in the way.
 */
export function makeRoom(p, id, note = () => 0, view = null, gap = 14) {
  const box = (c) => { const b = core(c); return [b[0], b[1], b[2], b[3] + (c.mini ? 0 : note(c))]; }, ink = p.strokes.filter((s) => !s.k).map((s) => inkBox(points(p, s), s.w)), pos = new Map(p.cards.map((c) => [c.id, c])), done = new Set([id]), line = [id];
  while (line.length) {
    const here = box(pos.get(line.shift()));
    for (const c of p.cards) {
      if (done.has(c.id) || c.type === 'cover') continue; // a cover stays over what it hides
      const b = box(pos.get(c.id)); if (!meet(here, b)) continue;
      const settled = [...done].map((d) => box(pos.get(d))), others = p.cards.filter((q) => q.id !== c.id && !done.has(q.id)).map((q) => box(pos.get(q.id)));
      const ways = [[here[2] + gap - b[0], 0], [here[0] - gap - b[2], 0], [0, here[3] + gap - b[1]], [0, here[1] - gap - b[3]]].map(([x, y]) => { const m = [b[0] + x, b[1] + y, b[2] + x, b[3] + y]; return { x, y, cost: Math.abs(x) + Math.abs(y) + 5000 * settled.filter((q) => meet(q, m)).length + 600 * ink.filter((q) => meet(q, m)).length + 250 * others.filter((q) => meet(q, m)).length + (view && (m[0] < view[0] || m[1] < view[1] || m[2] > view[2] || m[3] > view[3]) ? 700 : 0) }; }).sort((q, z) => q.cost - z.cost)[0];
      const old = pos.get(c.id); pos.set(c.id, { ...old, x: Math.round(old.x + ways.x), y: Math.round(old.y + ways.y) }); done.add(c.id); line.push(c.id);
    }
  }
  return done.size === 1 ? p : { ...p, cards: p.cards.map((c) => pos.get(c.id)) };
}
const holds = ([a, b, c, d], [x, y]) => x >= a && x <= c && y >= b && y <= d;
const host = (p, s) => (s.k ? p.cards.find((c) => c.id === s.k) : null);
export const points = (p, s) => { const c = host(p, s); return s.p.map((q) => [...toPage(s, c, q), q[2]]); };
/** The graph or model that ink belongs to: the top one that holds every point. */
export const owner = (cards, pts) => [...cards].reverse().find((c) => !bare(c) && !c.mini && !c.rev && pts.every((q) => holds(plot(c), q)));

export function spread(boxes) { return boxes.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])], [Infinity, Infinity, -Infinity, -Infinity]); }
export const inkBox = (pts, w) => { const b = spread(pts.map(([x, y]) => [x, y, x, y])); return [b[0] - w / 2, b[1] - w / 2, b[2] + w / 2, b[3] + w / 2]; };
/** sel: { strokes: Set of strokes, cards: Set of ids }. */
export const bounds = (p, sel) => spread([...p.strokes.filter((s) => sel.strokes.has(s)).map((s) => inkBox(points(p, s), s.w)), ...p.cards.filter((c) => sel.cards.has(c.id)).map(area)]);

/** The top card at a point. What is drawn there comes before the empty margin of the model beside it. */
export function cardAt(cards, at) { const l = [...cards].reverse().filter((c) => holds(area(c), at)); return l[0]?.type !== 'solid' || l[0].mini ? l[0] : l.find((c) => c.type === 'solid' && !c.mini && inside(at, drawnAt(c))) || l[0]; }
const gap = (a, b) => Math.max(a[0] - b[2], b[0] - a[2], a[1] - b[3], b[1] - a[3]);
/** What a tap picks: the writing under it, with the strokes close by, or the top card. */
export function tapped(p, [x, y], reach = 14) {
  const over = [...p.cards].reverse().find((c) => c.type === 'cover' && !c.open && holds(area(c), [x, y])); if (over) return { strokes: new Set(), cards: new Set([over.id]) };
  const live = p.strokes.filter((s) => !s.k || (host(p, s) && !host(p, s).mini && !host(p, s).rev)), pts = new Map(live.map((s) => [s, points(p, s)]));
  const near = (s) => { const P = pts.get(s); return P.some(([a, b], i) => { const [c, d] = P[i + 1] || P[i], l = (c - a) ** 2 + (d - b) ** 2, t = l ? Math.min(1, Math.max(0, ((x - a) * (c - a) + (y - b) * (d - b)) / l)) : 0; return Math.hypot(a + t * (c - a) - x, b + t * (d - b) - y) < reach + s.w / 2; }); };
  const first = [...live].reverse().find(near);
  if (first) {
    const box = new Map(live.filter((s) => s.k === first.k).map((s) => [s, inkBox(pts.get(s), s.w)])), out = new Set([first]);
    for (const s of out) for (const [t, b] of box) if (!out.has(t) && gap(box.get(s), b) < 26) out.add(t); // a Set also visits what is added while looping
    return { strokes: out, cards: new Set() };
  }
  const c = cardAt(p.cards, [x, y]);
  return { strokes: new Set(), cards: new Set(c ? [c.id] : []) };
}
/** What a loop picks: strokes and cards that are mostly inside. Ink on a picked graph comes along with the graph. */
export function looped(p, loop) {
  const cards = new Set(p.cards.filter((c) => { const [a, b, d, e] = area(c); let n = 0; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) n += inside([a + ((i + 0.5) * (d - a)) / 5, b + ((j + 0.5) * (e - b)) / 5], loop); return n > 15; }).map((c) => c.id));
  const list = p.strokes.filter((s) => (!s.k || (host(p, s) && !host(p, s).mini && !host(p, s).rev)) && !cards.has(s.k)).map((s) => ({ s, w: s.w, pts: points(p, s) }));
  return { strokes: new Set(circled(list, loop).map((q) => q.s)), cards };
}
/**
 * Moves, resizes or rotates what is selected. m: { dx, dy } or { o: [x, y], k } or { o: [x, y], turn }.
 * Always starts from the untouched page p, so dragging never adds up rounding. Returns { page, sel }.
 */
export function transform(p, sel, { dx = 0, dy = 0, o = [0, 0], k = 1, turn = 0 }) {
  const c = Math.cos(turn), s = Math.sin(turn), at = ([x, y]) => { const a = (x - o[0]) * k, b = (y - o[1]) * k; return [o[0] + a * c - b * s + dx, o[1] + a * s + b * c + dy]; };
  const cards = p.cards.map((q) => {
    if (!sel.cards.has(q.id)) return q;
    const h = bare(q) ? 0 : HEAD, [x, y] = at([q.x, q.y + h]), n = { ...q, x, y: y - h };
    if (k !== 1) { n.w = q.w * k; n.h = q.h * k; if (q.view) n.view = { ...q.view, sx: q.view.sx * k, sy: q.view.sy * k }; if (q.rev) n.rev = { ...q.rev, from: { ...q.rev.from, sx: q.rev.from.sx * k, sy: q.rev.from.sy * k } }; if (q.size) n.size = q.size * k; }
    return n;
  });
  if (k !== 1) for (let near = new Set(sel.cards), again = true; again;) { // pieces keep the scale of what they came from
    again = false; cards.forEach((q, i) => { if (q.of === undefined || near.has(q.id) || !near.has(q.of)) return; const w = q.w * k, h = q.h * k; cards[i] = { ...q, w, h, x: q.x + (q.w - w) / 2, y: q.y + (q.h - h) / 2 }; near = new Set([...near, q.id]); again = true; });
  }
  const strokes = new Set(), list = p.strokes.map((q) => {
    if (!sel.strokes.has(q)) return q;
    if (sel.cards.has(q.k)) { strokes.add(q); return q; } // it rides along with its graph
    const pts = points(p, q).map((z) => [...at(z), z[2]]), to = owner(cards, pts), { k: _, ...rest } = q;
    const n = { ...rest, w: q.w * k, p: pts.map((z) => [...fromPage(to, z), z[2]]), ...(to && { k: to.id }) };
    strokes.add(n); return n;
  });
  return { page: { ...p, cards, strokes: list }, sel: { strokes, cards: new Set(sel.cards) } };
}
/** A second copy, a little lower and to the right. id() makes a new name for each card. */
export function copy(p, sel, id, by = 28) {
  const names = new Map(), cards = p.cards.filter((c) => sel.cards.has(c.id)).map((c) => { const n = id(); names.set(c.id, n); return { ...c, id: n, x: c.x + by, y: c.y + by }; }).map((c) => (names.has(c.of) ? { ...c, of: names.get(c.of) } : c));
  const all = [...p.cards, ...cards], ridden = p.strokes.filter((s) => names.has(s.k)).map((s) => ({ ...s, k: names.get(s.k) }));
  const free = p.strokes.filter((s) => sel.strokes.has(s) && !names.has(s.k)).map((s) => { const pts = points(p, s).map((z) => [z[0] + by, z[1] + by, z[2]]), to = owner(all, pts), { k: _, ...rest } = s; return { ...rest, p: pts.map((z) => [...fromPage(to, z), z[2]]), ...(to && { k: to.id }) }; });
  return { page: { ...p, cards: all, strokes: [...p.strokes, ...ridden, ...free] }, sel: { strokes: new Set(free), cards: new Set(cards.map((c) => c.id)) } };
}
export const remove = (p, sel) => ({ ...p, cards: p.cards.filter((c) => !sel.cards.has(c.id)), strokes: p.strokes.filter((s) => !sel.strokes.has(s) && !sel.cards.has(s.k)) });
