// The board document. Every change makes a new object, so undo only has to remember the old one.
import { readAll, solveAll } from './equation.js';
import { SHAPES, defaults, derive } from './solids.js';
import { standard, form } from './forms.js';
import { partOf, partForm, section, divides, stretched, three, plane, surface } from './slice.js';
import { cutFlat } from './plate.js';
import { place, KEEP } from './join.js';
import { unfolds } from './net.js';
import { cleanTool } from './tools/index.js';
import { curveOf } from './tools/revolve.js';
import { lead } from './tools/endBehavior.js';
import { cleanReadings } from './readings.js';
import { INKS, clamp } from './theme.js';

export const PAGE = [1280, 720], HEAD = 58;
export const PAPERS = ['grid', 'lines'];
export const emptyPage = () => ({ strokes: [], cards: [] });
/** readings: what handwriting was read as. Unlike the rest, this list is added to in place, so all undo steps of a board share it. */
export const emptyDoc = () => ({ version: 1, cur: 0, pages: [emptyPage()], readings: [], apart: true }); // apart: a cut laid flat is a card of its own
let n = 0;
export const newId = () => `${Date.now().toString(36)}${(n++).toString(36)}`;

/** Position of a stored ink point on the page. Ink on a graph is stored in the graph's own units. */
export function toPage(s, card, [x, y]) {
  if (!card) return [x, y];
  if (card.type === 'graph') { const v = card.view; return [card.x + card.w / 2 + (x - v.cx) * v.sx, card.y + HEAD + card.h / 2 - (y - v.cy) * v.sy]; }
  return [card.x + x * card.w, card.y + HEAD + y * card.h];
}
export function fromPage(card, [x, y]) {
  if (!card) return [Math.round(x * 100) / 100, Math.round(y * 100) / 100];
  if (card.type === 'graph') { const v = card.view; return [v.cx + (x - card.x - card.w / 2) / v.sx, v.cy - (y - card.y - HEAD - card.h / 2) / v.sy].map((t) => +t.toPrecision(8)); }
  return [(x - card.x) / card.w, (y - card.y - HEAD) / card.h].map((t) => +t.toFixed(5));
}

/** Rubs out part of the ink: returns the strokes left after a circle passes over. */
export function rub(strokes, cards, x, y, r) {
  let changed = false;
  const out = [];
  for (const s of strokes) {
    const card = s.k ? cards.find((c) => c.id === s.k) : null;
    if (s.k && (!card || x < card.x || x > card.x + card.w || y < card.y + HEAD || y > card.y + HEAD + card.h)) { out.push(s); continue; }
    const P = s.p.map((p) => toPage(s, card, p)), R = r + s.w / 2;
    let near = false;
    for (let i = 0; i < P.length && !near; i++) { const [a, b] = P[i], [c, d] = P[i + 1] || P[i], l = (c - a) ** 2 + (d - b) ** 2, t = l ? clamp(((x - a) * (c - a) + (y - b) * (d - b)) / l, 0, 1) : 0; near = Math.hypot(a + t * (c - a) - x, b + t * (d - b) - y) < R; }
    if (!near) { out.push(s); continue; }
    changed = true;
    let run = [];
    const flush = () => { if (run.length > 1 || (run.length && s.p.length === 1)) out.push({ ...s, p: run }); run = []; };
    for (let i = 0; i < P.length; i++) {
      const m = P[i + 1] ? Math.max(1, Math.ceil(Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]) / 5)) : 1;
      for (let j = 0; j < m; j++) {
        const t = j / m, q = P[i + 1] || P[i], pt = [P[i][0] + t * (q[0] - P[i][0]), P[i][1] + t * (q[1] - P[i][1])];
        if (Math.hypot(pt[0] - x, pt[1] - y) < R) flush();
        else run.push(j ? [...fromPage(card, pt), s.p[i][2] + t * ((s.p[i + 1] || s.p[i])[2] - s.p[i][2])] : s.p[i]);
      }
    }
    flush();
  }
  return changed ? out : strokes;
}

/** What was written on a sketch, kept on its clean drawing: { s0: 'x', c1: 'A', a2: '40°', h: 'x' }. s, c and a are a side, a corner and an angle of a flat shape. */
export const cleanTags = (t) => { const l = Object.entries(t && typeof t === 'object' ? t : {}).filter(([k, v]) => /^([sca][0-7]|[lwhsr])$/.test(k) && typeof v === 'string' && /^([A-Za-zθ]°?|\d{1,4}(\.\d{1,6})?°?)$/.test(v)).slice(0, 30); return l.length ? { tags: Object.fromEntries(l) } : {}; };
/** What every flat piece starts with. */
const FLAT = { type: 'solid', shape: 'flat', dims: {}, scaled: true, rot: [-Math.PI / 2, Math.PI / 2], zoom: 1 };
/** Colors of what is filled: { '+': 0, f3: 1 }, and of a piece that was dragged out. */
const FILLED = /^([+-]|f(s|\d{1,2}))$/, tintOf = (v) => (Number.isInteger(v) && v >= 0 && v < 20 ? { tint: v } : {});
const num = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : d);
const turnOf = (c) => { if (Array.isArray(c.turn) && c.turn.length === 6 && c.turn.every(Number.isFinite)) { const [a, b, d, e, f, g] = c.turn; if (Math.abs(Math.hypot(a, b, d) - 1) < 1e-3 && Math.abs(Math.hypot(e, f, g) - 1) < 1e-3 && Math.abs(a * e + b * f + d * g) < 1e-3) return { turn: c.turn }; } return {}; };
/** A piece needs what it came from: a solid, or a flat shape that was cut by a line. Returns [the piece, up to date], or [] when it has nothing to show. */
export function fits(c, from) {
  if (from?.shape === 'net') from = { ...from.from, id: from.id }; // an unfolded solid still has its pieces
  if (c.of === undefined) return [c]; if (!from || from.type !== 'solid' || from === c) return [];
  if (c.shape === 'flat') { const q = derive(c, from); if (!q) return []; const { what: _, ...rest } = c; return [JSON.stringify([c.pts, c.round, c.what]) === JSON.stringify([q.pts, q.round, q.what]) ? c : { ...rest, ...q }]; }
  if (c.shape !== 'part' || from.cut?.length !== 3 || !standard(from) || !divides(standard(from), from.cut)) return []; const n = partOf(from); return [JSON.stringify([c.like, c.by]) === JSON.stringify([n.like, n.by]) ? c : { ...c, ...n }];
}
const spanOf = (c) => { const P = c.shape === 'flat' ? c.pts : form(c).faces.flatMap((f) => f.p); return P[0].map((_, i) => { let a = Infinity, b = -Infinity; for (const p of P) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); } return b - a; }); };
/** A piece whose solid changed keeps its scale on the board and its own cut, as far as the cut still fits. */
function refit(old, now) {
  if (old === now) return now; const a = spanOf(old), b = spanOf(now), q = a.map((v, i) => (v > 1e-9 ? b[i] / v : 1)), out = { ...now }, k = form(now).size / form(old).size, w = Math.max(60, old.w * k); Object.assign(out, { w, h: w, x: old.x + (old.w - w) / 2, y: old.y + (old.h - w) / 2 });
  if (now.line) { out.line = stretched(now.line, q); if (!cutFlat(out, out.line)) { delete out.line; delete out.out; delete out.tints; } }
  if (now.cut?.length) { const like = standard(out); let cut = stretched(now.cut, q), ring = cut.length === 3 && plane(cut) ? section(out, cut)?.ring : null; if (!ring) { delete out.cut; delete out.out; delete out.tints; } else { const F = surface(like), on = (p) => F.some((f) => Math.abs(f.n[0] * (p[0] - f.p[0][0]) + f.n[1] * (p[1] - f.p[0][1]) + f.n[2] * (p[2] - f.p[0][2])) < 0.01 * form(out).size); if (!cut.every(on)) cut = three(ring); out.cut = cut; } }
  return out;
}
/** Brings every piece of a card up to date, and the pieces of those pieces. */
export function follow(cards, id, deep = 0) {
  if (deep > 20) return cards; const from = cards.find((c) => c.id === id); for (const old of cards.filter((c) => c.of === id)) { const [n] = fits(old, from); if (!n || n === old) continue; const now = refit(old, n); cards = follow(cards.map((c) => (c.id === old.id ? now : c)), old.id, deep + 1); } return cards;
}
/** Leaves out pieces that have nothing to show anymore, and their pieces. */
export function whole(cards) { for (;;) { const at = new Map(cards.map((c) => [c.id, c])), l = cards.filter((c) => fits(c, at.get(c.of)).length); if (l.length === cards.length) return cards; cards = l; } }
const threes = (l) => Array.isArray(l) && l.length === 3 && l.every((q) => Array.isArray(q) && q.length === 3 && q.every((v) => Number.isFinite(v) && Math.abs(v) <= 1e4));
/** The solid a free part was cut from, checked all the way down. Throws when something is wrong. */
function cleanLike(o, deep = 0) {
  if (!o || deep > 12) throw new Error('no solid'); if (o.shape === 'part') { const q = { shape: 'part', like: cleanLike(o.like, deep + 1), by: o.by, side: o.side === '-' ? '-' : '+' }; if (!threes(q.by) || !plane(q.by) || !divides(q.like, q.by)) throw new Error('no part'); partForm(q); return q; }
  const size = (v) => { if (!(typeof v === 'number' && v > 1e-3 && v <= 1e4)) throw new Error('no size'); return v; }; if (o.shape === 'pull') { const pts = cleanPts(o.pts); if (!standard({ shape: 'pull', pts, round: false, dims: { h: size(o.dims?.h) } })) throw new Error('no solid'); return { shape: 'pull', dims: { h: o.dims.h }, pts }; }
  if (!['box', 'cube', 'prism', 'pyramid', 'cylinder', 'cone', 'sphere'].includes(o.shape)) throw new Error('no solid'); const dims = {}; for (const k in SHAPES[o.shape].dims) dims[k] = k === 'n' ? clamp(Math.round(size(o.dims?.n)), 3, 8) : size(o.dims?.[k]); return { shape: o.shape, dims };
}
const cleanPts = (l) => { const pts = (Array.isArray(l) ? l : []).slice(0, 260).filter((q) => Array.isArray(q) && q.length === 2 && q.every((v) => Number.isFinite(v) && Math.abs(v) <= 2000)); if (pts.length < 3) throw new Error('no shape'); return pts; };
const roundOf = (r) => (r === 'oval' || r === 'arc' ? r : !!r);
const lineOf = (c, more) => (Array.isArray(c.line) && c.line.length === 2 && c.line.every((q) => Array.isArray(q) && q.length === 2 && q.every((v) => Number.isFinite(v) && Math.abs(v) <= 2000)) && cutFlat(more, c.line) ? { line: c.line } : {});
const cutOf = (c, card) => (Array.isArray(c.cut) && c.cut.length <= 3 && c.cut.every((q) => Array.isArray(q) && q.length === 3 && q.every(Number.isFinite)) && standard(card) ? { cut: c.cut } : {});
const filledOf = (c) => { const out = (Array.isArray(c.out) ? c.out : []).filter((m) => FILLED.test(m)).slice(0, 40); if (!out.length) return {}; const l = Object.entries(c.tints || {}).filter(([k, v]) => out.includes(k) && 'tint' in tintOf(v)); return { out, ...(l.length && { tints: Object.fromEntries(l) }) }; };
/** Pieces first get the shape of what they came from, the oldest first. What a piece says about its own shape is never trusted. */
function settle(cards) {
  const at = new Map(cards.map((c) => [c.id, c])), done = new Map(), look = (c, trail) => {
    if (done.has(c.id)) return done.get(c.id); if (c.of === undefined) { done.set(c.id, c); return c; } if (trail.includes(c.id)) return null;
    const up = at.get(c.of), from = up && look(up, [...trail, c.id]); let [n] = from ? fits(c, from) : []; if (n) { const { cut: _, line: __, out: ___, tints: ____, ...rest } = n; n = { ...rest, ...(n.shape === 'flat' ? lineOf(c, n) : cutOf(c, n)), ...filledOf(c) }; if (c.u) { const { x, y, w, h } = place(n, [c.x + c.w / 2, c.y + HEAD + c.h / 2], c.u); n = { ...n, x, y, w, h }; delete n.u; } }
    done.set(c.id, n || null); return n || null;
  };
  return cards.flatMap((c) => { const n = look(c, []); return n ? [n] : []; });
}
/** Rebuilds a board from a file, keeping only fields this app knows. Throws when it isn't a board. */
export function clean(o) {
  if (!o || o.version !== 1 || !Array.isArray(o.pages) || !o.pages.length || o.pages.length > 500) throw new Error('not a board');
  let lost = 0;
  /** In older boards, a solid with a finished cut was twice as wide, with the flat shape drawn in its right half. */
  const older = (c) => { if (o.apart === true || c.cut?.length !== 3) return [c]; const w = c.w / 2, k = Math.min(w, c.h) / 9; return [{ ...c, w }, { id: newId(), ...FLAT, of: c.id, sec: true, u: Math.max(8, k), x: c.x + w, y: c.y, w, h: c.h, show: { corners: false, sides: false, deg: c.show.angles !== false } }]; };
  const moved = new Map(); // cards that got a new size, so the ink on them can keep its place
  /** The graphs a combined graph was made of. Kept only when their equations still add up to the ones it shows. */
  const wasOf = (c, eq) => { const l = (Array.isArray(c.was) ? c.was : []).slice(0, 5).flatMap((q) => (q?.type === 'graph' ? cleanCard({ ...q, was: undefined }) : [])); return l.length > 1 && l.length === c.was.length && l.map((q) => q.eq).filter(Boolean).join('; ') === c.eq && eq ? { was: l } : {}; };
  const cleanCard = (c) => {
      const base = { ...(Array.isArray(c?.solved) && c.solved.length && { solved: c.solved.filter((k) => typeof k === 'string' && /^[a-z0-9]{1,5}$/.test(k)).slice(0, 20) }), id: String(c?.id || newId()), x: num(c?.x, -1e6, 1e6, 40), y: num(c?.y, -1e6, 1e6, 40), w: num(c?.w, 24, 8000, 620), h: num(c?.h, 24, 8000, 440), ...(c?.mini === true && { mini: true }), show: Object.fromEntries(Object.entries(c?.show || {}).filter(([k]) => ['asym', 'holes', 'points', 'ints', 'dims', 'name', 'angles', 'corners', 'sides', 'deg', 'answer', 'sin', 'cos', 'axes', 'coords', 'both', 'names'].includes(k)).map(([k, v]) => [k, !!v])) };
      try {
        if (c.type === 'text' && typeof c.text === 'string' && c.text.trim()) return [{ id: base.id, type: 'text', text: c.text.slice(0, 3000), c: INKS.includes(c.c) ? c.c : 'ink', size: num(c.size, 6, 400, 40), x: base.x, y: base.y, w: num(c.w, 4, 8000, 200), h: num(c.h, 4, 8000, 50) }];
        if (c.type === 'graph') {
          const blank = c.eq === '', eq = blank ? { eqs: [], params: [] } : readAll(c.eq), params = {}, v = c.view, more = {};
          eq.params.forEach((k) => { params[k] = num(c.params?.[k], -1e6, 1e6, 1); });
          const sols = solveAll(eq, params), z = c.end, end = z && sols.some((s) => lead(s)) && { t: num(z.t, 0, 1, 0), k: num(z.k, 1, 1000, 10), p: Math.round(num(z.p, 0, 24, 1)) };
          const see = (q) => ({ cx: num(q?.cx, -1e12, 1e12, 0), cy: num(q?.cy, -1e12, 1e12, 0), sx: num(q?.sx, 1e-9, 1e7, 30), sy: num(q?.sy, 1e-9, 1e7, 30) }), pts = (Array.isArray(c.flat?.pts) ? c.flat.pts : []).slice(0, 260).filter((q) => Array.isArray(q) && q.length === 2 && q.every((v) => Number.isFinite(v) && Math.abs(v) <= 1e6));
          if (pts.length > 2) more.flat = { pts, round: roundOf(c.flat.round) };
          if (c.area && curveOf(sols)) { const a = num(c.area.a, -1e6, 1e6, 0); more.area = { a, b: Math.max(a + 0.01, num(c.area.b, -1e6, 1e6, a + 4)), n: Math.round(num(c.area.n, 0, 60, 0)) }; }
          if (c.rev && (more.flat || more.area)) more.rev = { axis: ['x', 'y', 'v', 'h'].includes(c.rev.axis) ? c.rev.axis : 'x', at: num(c.rev.at, -1e6, 1e6, 0), t: num(c.rev.t, 0, 1, 0), look: [num(c.rev.look?.[0], -1e4, 1e4, 0.62), num(c.rev.look?.[1], -1.5, 1.5, 0.36)], from: see(c.rev.from) };
          return [{ ...base, type: 'graph', eq: String(c.eq), params, pi: !!c.pi, view: { cx: num(v?.cx, -1e12, 1e12, 0), cy: num(v?.cy, -1e12, 1e12, 0), sx: num(v?.sx, 1e-9, 1e7, 30), sy: num(v?.sy, 1e-9, 1e7, 30) }, ...(end && { end }), ...more, ...(c.auto === true && { auto: true }), ...wasOf(c, eq) }];
        }
        if (c.type === 'cover') return [{ id: base.id, type: 'cover', x: base.x, y: base.y, w: num(c.w, 10, 8000, 300), h: num(c.h, 10, 8000, 120), ...(c.open === true && { open: true }) }];
        const way = { ...turnOf(c), rot: [num(c.rot?.[0], -1e4, 1e4, 0.6), num(c.rot?.[1], -Math.PI / 2, Math.PI / 2, 0.35)], zoom: num(c.zoom, 0.2, 6, 1) }, own = { ...(c.cut && { cut: c.cut }), ...(c.line && { line: c.line }), ...(c.out && { out: c.out }), ...(c.tints && { tints: c.tints }) };
        // before pieces were flat shapes, a cut or a face had a kind of its own. u: pixels for one unit
        if (c.type === 'cut' && typeof c.of === 'string') { moved.set(base.id, base); return [{ ...base, ...FLAT, of: c.of, ...(c.face !== undefined ? { face: String(c.face) } : { sec: true }), ...tintOf(c.tint), u: num(c.u, 0.5, 5000, 40), show: { corners: false, sides: false, deg: base.show.angles !== false, ...(base.show.name && { name: true }) } }]; }
        // a piece that is still tied to what it came from. Its shape, cut and fill are checked once that is known
        if (c.type === 'solid' && typeof c.of === 'string') return [c.shape === 'part' ? { ...base, type: 'solid', shape: 'part', of: c.of, side: c.side === '-' ? '-' : '+', ...tintOf(c.tint), dims: {}, ...way, ...own } : { ...base, ...FLAT, ...way, of: c.of, ...(c.side === '+' || c.side === '-' ? { side: c.side } : c.face !== undefined ? { face: String(c.face).slice(0, 3) } : { sec: true }), scaled: !!c.scaled, ...tintOf(c.tint), ...own }];
        if (c.type === 'solid' && c.shape === 'part') { const q = cleanLike(c), card = { ...base, type: 'solid', ...q, ...tintOf(c.tint), ...cleanTags(c.tags), dims: {}, ...way }; return [{ ...card, ...cutOf(c, card), ...filledOf(c) }]; }
        if (c.type === 'solid' && c.shape === 'net') {
          const [z] = cleanCard({ ...c.from, id: 'q', of: undefined }), ok = (m) => Array.isArray(m) && m.length === 9 && m.every(Number.isFinite) && [0, 1, 2].every((i) => [0, 1, 2].every((j) => Math.abs(m[3 * i] * m[3 * j] + m[3 * i + 1] * m[3 * j + 1] + m[3 * i + 2] * m[3 * j + 2] - (i === j ? 1 : 0)) < 1e-3)); if (!z || !unfolds(z) || !Array.isArray(c.views) || c.views.length !== 2 || !c.views.every(ok)) throw new Error('no net');
          const { id: _, x: __, y: ___, ...own2 } = z; return [{ ...base, type: 'solid', shape: 'net', from: own2, root: Math.floor(num(c.root, 0, 1e4, 0)), views: c.views, wide: num(c.wide, 60, 8000, base.w), dims: { open: num(c.dims?.open, 0, 100, 100) }, ...way }];
        }
        if (c.type === 'solid' && c.shape === 'joined') {
          const parts = (Array.isArray(c.parts) ? c.parts : []).slice(0, 12).map((q) => { const [z] = cleanCard({ ...q.own, id: 'q', of: undefined }), m = q.m, ok = Array.isArray(m) && m.length === 9 && m.every(Number.isFinite) && [0, 1, 2].every((i) => [0, 1, 2].every((j) => Math.abs(m[3 * i] * m[3 * j] + m[3 * i + 1] * m[3 * j + 1] + m[3 * i + 2] * m[3 * j + 2] - (i === j ? 1 : 0)) < 1e-3)); if (!z || !ok || z.type !== 'solid' || (c.plane ? z.shape !== 'flat' : !standard(z)) || !Array.isArray(q.at) || q.at.length !== 3 || !q.at.every((v) => Number.isFinite(v) && Math.abs(v) < 1e5)) throw new Error('no piece'); return { own: Object.fromEntries(KEEP.filter((k) => z[k] !== undefined).map((k) => [k, z[k]])), m, at: q.at }; });
          if (parts.length < 2) throw new Error('no pieces'); return [{ ...base, type: 'solid', shape: 'joined', ...(c.plane === true && { plane: true }), parts, dims: {}, ...way }];
        }
        if (c.type === 'tool') { const q = cleanTool(c, num); if (q) return [{ ...base, ...q }]; }
        if (c.type === 'solid' && Object.hasOwn(SHAPES, c.shape)) {
          const dims = defaults(c.shape), form = SHAPES[c.shape].form, strict = form || c.shape === 'slice', more = {};
          if (form) {
            Object.assign(more, { pts: cleanPts(c.pts), round: roundOf(c.round), scaled: !!c.scaled, axis: Math.floor(num(c.axis, 0, 99, 0)), ...(c.span && { span: num(c.span, 0.1, 5000, 4) }) });
            if (c.way !== undefined) { more.way = num(c.way, -7, 7, 0); more.at = num(c.at, 0.05, 0.95, 0.5); if (c.folded === true) more.folded = true; }
            Object.assign(more, tintOf(c.tint), c.sec === true && { sec: true }, more.round === 'arc' && typeof c.what === 'string' && /^[a-z ,]{3,80}$/.test(c.what) && { what: c.what }, c.shape === 'flat' && lineOf(c, more));
          }
          for (const k in dims) { const [, d, lo, hi] = SHAPES[c.shape].dims[k]; dims[k] = num(c.dims?.[k], k === 'n' || strict ? lo : 0.01, k === 'n' || (strict && k !== 'h') ? hi : 1000, d); }
          if (dims.n) dims.n = Math.round(dims.n);
          if (!form && c.span) more.span = num(c.span, 0.01, 2.5, 2.5);
          Object.assign(more, turnOf(c));
          Object.assign(more, cutOf(c, { ...more, shape: c.shape, dims }), filledOf(c));
          Object.assign(more, cleanTags(c.tags));
          return older({ ...base, ...more, type: 'solid', shape: c.shape, dims, rot: [num(c.rot?.[0], -1e4, 1e4, 0.6), num(c.rot?.[1], -Math.PI / 2, Math.PI / 2, 0.35)], zoom: num(c.zoom, 0.2, 6, 1) });
        }
      } catch { /* counted below */ }
      lost++;
      return [];
  };
  const pages = o.pages.map((p) => {
    const cards = settle((Array.isArray(p?.cards) ? p.cards : []).flatMap(cleanCard)), now = new Map(cards.map((c) => [c.id, c]));
    const ids = new Set(cards.filter((c) => c.type !== 'text' && c.type !== 'cover').map((c) => c.id));
    const strokes = (Array.isArray(p?.strokes) ? p.strokes : []).flatMap((s) => {
      const pts = (Array.isArray(s?.p) ? s.p : []).filter((q) => Array.isArray(q) && q.length === 3 && q.every((v) => Number.isFinite(v)));
      return pts.length && (!s.k || ids.has(s.k)) ? [{ c: INKS.includes(s.c) ? s.c : 'ink', w: num(s.w, 0.5, 120, 4), p: moved.has(s.k) ? pts.map(([x, y, f]) => [0.5 + ((x - 0.5) * moved.get(s.k).w) / now.get(s.k).w, 0.5 + ((y - 0.5) * moved.get(s.k).h) / now.get(s.k).h, f]) : pts, ...(s.k && { k: s.k }), ...(s.k && Number.isInteger(s.g) && s.g > 0 && s.g < 6 && { g: s.g }) }] : [];
    });
    return { strokes, cards };
  });
  return { doc: { version: 1, cur: clamp(Math.floor(num(o.cur, 0, 1e4, 0)), 0, pages.length - 1), pages, readings: cleanReadings(o.readings), apart: true, ...(PAPERS.includes(o.paper) && { paper: o.paper }) }, lost };
}
