// The handwriting reader comes first. It gets its files the first time something is read.
import '../reader/page.js';
import 'katex/dist/katex.min.css';
import '@fontsource/atkinson-hyperlegible/latin-400.css';
import '@fontsource/atkinson-hyperlegible/latin-700.css';
import './style.css';
import { readAll, solveAll } from './equation.js';
import { MathError, parseExpr, compile, letters } from './expr.js';
import { drawGraph, fitAll, holdBoth, bounds as windowOf } from './graph.js';
import { drawSolid, cutCard, partCard, halfCard, areaAt, cornerNear, outline, link, turned, basis, SHAPES, defaults, readShape, callText, fromSketch, pickPoint, eye, one } from './solids.js';
import { nameOf, standard, wayOf, form, spinLines, FLATS } from './forms.js';
import { fromInk, centered, sides, sideRange, setSide, named as names, isRegular, isPara, lean as leanTo, withSizes, likeDrawn, radii, setRadius, angles } from './shape.js';
import { plane, faceFlat, partOf, cornersOf, throughCenter, halves, cutLike, knife as slash, plain, measures, growth, grown, stretched } from './slice.js';
import { snapLine, cutFlat, halfLines, circleOf } from './plate.js';
import { merged, match, takeOff, pieceAt, place as placed } from './join.js';
import { unfolds, opening, turnedFor } from './net.js';
import { boxOf, drawnAt, drawnBox, fitTo, swapIn } from './fit.js';
import { poseOf } from './pose.js';
import { huesOf, huesFor, letterOf, paint } from './hues.js';
import { solutions, unmeasured, shown as valueTex } from './solve.js';
import { place, tex, prose } from './labels.js';
import { THEMES, INKS, clamp } from './theme.js';
import { frame, inside } from './lasso.js';
import { PAGE, HEAD, emptyDoc, emptyPage, newId, toPage, fromPage, rub, clean, follow, whole, PAPERS } from './doc.js';
import { area, bare, core, plot, points, owner, spread, inkBox, bounds, tapped, looped, transform, copy, remove, makeRoom, cardAt } from './pick.js';
import { makeReader, correct } from './readings.js';
import { sketchOf, sizeFor, degreeOf, flatLabels, asWritten, pausedSketch } from './sketch.js';
import { check } from './steps.js';
import { lines, equations } from './text.js';
import { icon } from './icons.js';
import { dock } from './dock.js';
import { keypad, penOpens } from './keypad.js';
import { TOOLS as TEACH, COURSES, active, topicsOn, toolOf, readCurve } from './tools/index.js';
import * as far from './tools/endBehavior.js';
import * as spinner from './tools/revolve.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); e.append(...kids); return e; };
const btn = (label, fn, props = {}) => { const b = el('button', { type: 'button', ...props }, label); b.addEventListener('click', fn); return b; };
/** An icon button. Its name shows when it is held or hovered. */
const ibtn = (pic, name, fn, props = {}) => { const b = btn('', fn, { 'aria-label': name, 'data-tip': name, ...props }); b.innerHTML = icon(pic); return b; };
const board = $('board'), plots = $('plots'), ink = $('ink'), live = $('live'), eq = $('eq'), app = $('app');

// ---- state
const KEY = window.boardName || 'mathboard-v1', PREF = `${window.boardName || 'mathboard'}-prefs`;
const prefs = { dark: false, tool: 'pen', color: 'ink', width: 5, ...load(PREF) };
prefs.dial ||= { dock: innerWidth < 700 ? 'bottom' : null, x: 0.9, y: 0.62 }; prefs.bar ||= { free: false, dock: null, x: 0.5, y: 0.75 };
if (!Array.isArray(prefs.topics)) prefs.topics = []; prefs.course ||= null; // every teaching tool starts off
if (!['select', 'pen', 'erase', 'hand'].includes(prefs.tool)) prefs.tool = 'select';
const nothing = () => ({ strokes: new Set(), cards: new Set() });
let doc = emptyDoc(), undo = [], redo = [], S = 1, cam = [0, 0], roamed = false, dpr = 1, editing = null, warned = false, sel = nothing();
let mode = 'move'; // what dragging does to the selection: move, turn, size or pan
let big = null; // the graph or model that fills the screen
let acting = false; // Interact: the solid is being worked on, not moved. Its tools replace the usual bar, and dragging turns it
let marks = []; // the corners that were tapped to choose a face
let arrow = null; // the piece whose arrow is selected
let plop = null; // what letting go would do: { id, over } for two graphs, { spots } for two pieces that match
let filling = null; // what a tap on the solid fills, so it can be dragged out: 'part' or 'face'
let offer = null; // [name, what it does]: a button beside the message next to the selection
let knife = false; // the pen is a knife: a line drawn across a shape cuts it
let pulling = false; // Drag a piece out is on. It stays on until its button is pressed again
let solving = false; // the Solve list is open
let more = false, knob = null; // extra tools are showing; which side of a flat shape has a slider
function load(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }
const savePrefs = () => { try { localStorage.setItem(PREF, JSON.stringify(prefs)); } catch { /* private window */ } };
const page = () => doc.pages[doc.cur];
const theme = () => THEMES[prefs.dark ? 'dark' : 'light'];
const setPage = (p) => { doc = { ...doc, pages: doc.pages.map((q, i) => (i === doc.cur ? { ...q, ...p } : q)) }; };
const SHAPING = ['cut', 'dims', 'pts', 'line', 'like', 'by', 'shape'];
const setCard = (id, c) => { setPage({ cards: page().cards.map((q) => (q.id === id ? { ...q, ...c } : q)) }); if (SHAPING.some((k) => k in c)) { const l = follow(page().cards, id); if (l !== page().cards) setPage({ cards: l }); } }; // pieces that were dragged out follow what they came from
/** Choices in the settings panel, all off at first: { key, name, hint, when }. */
let labelReader = null; // reads one label on a drawing, when this copy has something that can
const options = [{ key: 'explain', name: 'Explanations', hint: 'Answers and reasons under the teaching tools' }];
const card = (id) => page().cards.find((c) => c.id === id);
/** Record everything that changed since `before` as one undo step. */
function commit(before) {
  if (before === doc) return;
  { const p = page(), l = whole(p.cards); if (l !== p.cards) setPage({ cards: l }); } // a piece goes away with its solid, or with the cut it came from
  undo.push([before, doc]); if (undo.length > 300) undo.shift();
  redo = []; hideUndo(); autosave(); draw();
}
const change = (f) => { const b = doc; f(); commit(b); };
let saveTimer = 0;
const autosave = () => { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 400); };
function saveNow() {
  clearTimeout(saveTimer); saveTimer = 0;
  try { localStorage.setItem(KEY, JSON.stringify(doc)); warned = false; } catch { if (!warned) toast('This browser can\'t autosave the board. Use More, then Save to a file.', 9000); warned = true; }
}
addEventListener('pagehide', () => saveTimer && saveNow());
document.addEventListener('visibilitychange', () => document.hidden && saveTimer && saveNow());
addEventListener('storage', (e) => e.key === KEY && toast('This board is also open in another tab. Close one of them, or the last change wins.', 9000));

let toastTimer = 0;
/** A small quiet note in the corner. back: also offer Undo, for the change that was just made. A note of 9 seconds or more is important, so it stays while drawing. */
function toast(s, ms = 3500, back = false) {
  const t = $('toast');
  t.replaceChildren(el('span', {}, s), ...(back ? [btn('Undo', () => { t.className = ''; step(true); })] : []));
  t.className = back ? 'on back' : 'on'; if (ms >= 9000) t.classList.add('keep'); clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = ''; }, ms);
  t.style.left = '14px'; t.style.bottom = `${app.clientHeight - Math.min(app.clientHeight - 14, lowest(14, t.offsetWidth))}px`;
}
/** A note that offers one button. */
const offerNote = (s, label, fn) => { toast(s, 5000); const t = $('toast'); t.classList.add('back'); t.append(btn(label, () => { t.className = ''; fn(); })); };
const quiet = () => { const t = $('toast'); if (!t.classList.contains('keep')) t.className = ''; };
const hideUndo = () => { if ($('toast').classList.contains('back')) $('toast').className = ''; };

// ---- drawing one card
const solved = new Map(), NOTHING = { all: { eqs: [], params: [] }, params: [], sols: [] }; // a graph can also be just axes
function solution(c) {
  if (!c.eq) return NOTHING;
  const k = c.eq + JSON.stringify(c.params);
  if (!solved.has(k)) { if (solved.size > 200) solved.clear(); const q = readAll(c.eq); solved.set(k, { all: q, params: q.params, sols: solveAll(q, c.params) }); }
  return solved.get(k);
}
/** How far the labels of a small shape may reach past its card, so they stand beside the shape and not on it. */
const past = (c) => (c.type === 'solid' && !c.mini ? clamp((240 - c.w) / 2, 0, 36) : 0);
function paintCard(c, canvas, box, T, res, v = null) {
  if (!prefs.explain) c = { ...c, quiet: true, ...(c.show?.answer && { show: { ...c.show, answer: false } }) };
  const W = Math.round(c.w * res), H = Math.round(c.h * res);
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  const g = canvas.getContext('2d'); g.setTransform(W / c.w, 0, 0, H / c.h, 0, 0);
  const o = c.rev ? spinner.drawRev(g, c, solution(c).sols, spinner.curveOf(solution(c).sols), T, c.w, c.h, W / c.w) : c.type === 'graph' ? drawGraph(g, c, solution(c).sols, T, c.w, c.h, solution(c).all.eqs.map((q) => q.tex)) : c.type === 'tool' ? toolOf(c).draw(g, c, T, c.w, c.h, W / c.w) : drawSolid(g, c, T, c.w, c.h, W / c.w);
  place(box, o.labels, c.w, c.h, o.avoid, past(c));
  if (v) v.hits = o.labels.filter((l) => l.key && l.rect);
  for (const { dot, rect: r, c: color } of o.labels) if (dot && r) { // tie a label to its point when it had to move away
    const x = clamp(dot[0], r[0], r[2]), y = clamp(dot[1], r[1], r[3]), d = Math.hypot(x - dot[0], y - dot[1]);
    if (d > 20) { g.beginPath(); g.moveTo(dot[0] + ((x - dot[0]) * 9) / d, dot[1] + ((y - dot[1]) * 9) / d); g.lineTo(x, y); g.strokeStyle = color; g.lineWidth = 1.6; g.stroke(); }
  }
  return o.notes;
}

const chipIcon = (c) => icon(c.type === 'graph' ? 'graph' : c.type === 'tool' ? toolOf(c).icon : c.sec || c.face !== undefined ? 'cut' : 'solid');
function titleOf(c) {
  if (c.type === 'tool') return toolOf(c).name;
  if (c.type !== 'graph') return SHAPES[c.shape].form ? nameOf(c) : SHAPES[c.shape].name;
  const v = Object.entries(c.params), { eqs } = solution(c).all, C = theme().curves, H = huesFor(c, theme());
  return (eqs.length === 1 ? `<span>${tex(paint(eqs[0].tex, H))}</span>` : eqs.map((q, i) => `<span style="color:${C[i % C.length]}">${tex(paint(q.tex, H))}</span>`).join('')) + (v.length ? `<small>${v.map(([a, b]) => tex(paint(`${a} = ${b}`, H))).join(', ')}</small>` : '');
}
/** Typed words and math, as a block of lines. */
function words(c, T) {
  const d = el('div', { className: 'words' });
  d.style.cssText = `font-size:${c.size}px;color:${T[c.c]}`;
  for (const line of lines(c.text)) { const row = el('div'); for (const q of line) if (q.tex) { const m = el('span'); m.innerHTML = tex(q.tex); row.append(m); } else row.append(q.text); if (!line.length) row.append('\u200b'); d.append(row); }
  return d;
}
function measure(text, size) { const d = words({ text, size, c: 'ink' }, theme()); d.style.visibility = 'hidden'; plots.append(d); const z = [d.offsetWidth || 10, d.offsetHeight || 10]; d.remove(); return z; }

// ---- the view: the board has no edges. cam is the board point in the top left corner, S the scale.
const spot = (e) => { const b = board.getBoundingClientRect(); return [(e.clientX - b.left) / S + cam[0], (e.clientY - b.top) / S + cam[1]]; };
const scr = ([x, y]) => [(x - cam[0]) * S, (y - cam[1]) * S];
const seen = () => [cam[0], cam[1], cam[0] + board.clientWidth / S, cam[1] + board.clientHeight / S];
const onBoard = (g, scale) => g.setTransform(scale, 0, 0, scale, -cam[0] * scale, -cam[1] * scale);
/** How far the words under a card reach below its core. A solid's words start under its empty margin. */
const note = (c) => { const h = views.get(c.id)?.notes?.offsetHeight || 0; return h && c.type === 'solid' && !c.mini ? h + plot(c)[3] - core(c)[3] : Math.max(h, Math.min(20, past(c))); };
/** Everything on a page, and at least one ordinary sheet. */
function extent(p) {
  const all = [...p.cards.map((c) => { const b = area(c); return [b[0], b[1], b[2], b[3] + (c.mini ? 0 : note(c))]; }), ...p.strokes.filter((s) => !s.k).map((s) => inkBox(points(p, s), s.w))];
  if (!all.length) return [0, 0, ...PAGE];
  const b = spread(all); if (b[0] >= -4 && b[1] >= -4 && b[2] <= PAGE[0] + 4 && b[3] <= PAGE[1] + 4) return [0, 0, ...PAGE];
  const pad = 24, w = Math.max(PAGE[0], b[2] - b[0] + 2 * pad), h = Math.max(PAGE[1], b[3] - b[1] + 2 * pad); return [b[0] - pad, b[1] - pad, b[0] - pad + w, b[1] - pad + h];
}
let calm = 0;
/** Pictures are redrawn sharply once the zooming stops. */
function look2(x, y, s) { cam = [x, y]; if (s !== S) { S = s; clearTimeout(calm); calm = setTimeout(() => { calm = 0; refresh(); }, 160); } roamed = true; refresh(); }
/** Bring everything back into view. */
function home() { const W = board.clientWidth || 10, H = board.clientHeight || 10, [a, b, c, d] = extent(page()), s = Math.min(W / (c - a), H / (d - b)); S = s; cam = [a - (W / s - (c - a)) / 2, b - Math.min(12, (H / s - (d - b)) / 2)]; if (a === 0 && b === 0) cam = [0, 0]; roamed = false; refresh(); }
function zoomBoard(k, [px, py]) { const s = clamp(S * k, base() * 0.12, base() * 8), x = px / S + cam[0], y = py / S + cam[1]; look2(x - px / s, y - py / s, s); }
const base = () => Math.min((board.clientWidth || 10) / PAGE[0], (board.clientHeight || 10) / PAGE[1]);
/** Scroll just enough to show a card. */
function reveal(id) { const c = card(id); if (!c || big) return; const b = area(c), v = seen(), m = 24 / S, fit = (lo, hi, a, z) => (hi - lo > z - a - 2 * m ? lo - m - a : lo < a + m ? lo - m - a : hi > z - m ? hi + m - z : 0), dx = fit(b[0], b[2], v[0], v[2]), dy = fit(b[1], b[3] + 60, v[1], v[3]); if (!dx && !dy) return; const e = extent(page()), s = Math.min((v[2] - v[0]) * S / (e[2] - e[0]), (v[3] - v[1]) * S / (e[3] - e[1])); if (s > base() * 0.55 && s <= S * 1.01) home(); else look2(cam[0] + dx, cam[1] + dy, S); }
function layout() {
  dpr = Math.min(3, devicePixelRatio || 1);
  for (const c of [ink, live]) { c.width = Math.round((board.clientWidth || 10) * dpr); c.height = Math.round((board.clientHeight || 10) * dpr); }
  if (!roamed) home(); placeTools(); refresh(true);
}
// ---- ink
function strokePath(g, pts, w) { // pts: [x, y, pressure factor]
  if (pts.length === 1) { g.beginPath(); g.arc(pts[0][0], pts[0][1], (w * pts[0][2]) / 2, 0, 7); g.fill(); return; }
  for (let i = 1; i < pts.length; i++) segment(g, pts, i, w);
  const [a, b] = pts.slice(-2); g.lineWidth = w * b[2]; g.beginPath(); g.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); g.lineTo(b[0], b[1]); g.stroke();
}
/** One smooth piece, from midpoint to midpoint, so the line has no corners. */
function segment(g, pts, i, w) {
  const a = pts[i - 1], b = pts[i], z = pts[i - 2], from = z ? [(z[0] + a[0]) / 2, (z[1] + a[1]) / 2] : a;
  g.lineWidth = w * ((a[2] + b[2]) / 2); g.beginPath(); g.moveTo(from[0], from[1]); g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); g.stroke();
}
const ready = (g, c) => { g.strokeStyle = g.fillStyle = c; g.lineCap = g.lineJoin = 'round'; };
/** at: the board point in the corner. mark: show which writing is selected, like a highlighter. */
function paintInk(canvas, p, T, scale, at = [0, 0], mark = true) {
  const g = canvas.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.setTransform(scale, 0, 0, scale, -at[0] * scale, -at[1] * scale);
  const by = new Map(p.cards.filter((c) => !c.mini && !c.rev).map((c) => [c.id, c])), x1 = at[0] + canvas.width / scale, y1 = at[1] + canvas.height / scale;
  if (mark && sel.strokes.size) { g.beginPath(); for (const s of p.strokes) if (sel.strokes.has(s) && (!s.k || by.has(s.k))) points(p, s).forEach(([x, y], i, all) => { if (i) g.lineTo(x, y); else { g.moveTo(x, y); if (all.length === 1) g.lineTo(x + 0.1, y); } }); g.strokeStyle = T.axis; g.globalAlpha = 0.16; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 18 * base() / (canvas === ink ? S : base()); g.stroke(); g.globalAlpha = 1; }
  for (const { c, a, b } of arrows(p, mark)) { // an arrow goes from a solid to each piece of it
    const lit = mark && arrow === c.id, l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], z = Math.min(15, l * 0.5), end = [b[0] - u[0] * z * 0.7, b[1] - u[1] * z * 0.7];
    g.strokeStyle = g.fillStyle = lit ? T.blue : T.axis; g.globalAlpha = lit ? 1 : 0.85; g.lineWidth = lit ? 5 : 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(...a); g.lineTo(...end); g.stroke(); g.beginPath(); g.arc(a[0], a[1], lit ? 6 : 4, 0, 7); g.fill();
    g.beginPath(); g.moveTo(...b); g.lineTo(b[0] - u[0] * z - u[1] * z * 0.42, b[1] - u[1] * z + u[0] * z * 0.42); g.lineTo(b[0] - u[0] * z + u[1] * z * 0.42, b[1] - u[1] * z - u[0] * z * 0.42); g.closePath(); g.fill(); g.globalAlpha = 1;
  }
  for (const s of p.strokes) {
    const c = s.k ? by.get(s.k) : null;
    if (s.k && !c) continue;
    if (!c && !s.p.some(([x, y]) => x > at[0] - 60 && x < x1 + 60 && y > at[1] - 60 && y < y1 + 60)) continue; // out of sight
    ready(g, T[s.c]); g.save();
    if (c) { g.beginPath(); g.rect(c.x, c.y + HEAD, c.w, c.h); g.clip(); }
    strokePath(g, s.p.map((q) => [...toPage(s, c, q), q[2]]), s.w * (c?.grow || 1)); g.restore();
  }
  paintCovers(g, p, T, mark);
}

/** Every arrow on a page: { c, from, a, b }. */
const arrows = (p, mark = true) => p.cards.flatMap((c) => { const from = c.of !== undefined && p.cards.find((q) => q.id === c.of); if (!from || c.mini || from.mini || from.shape === 'net' || (mark && acting && (sel.cards.has(from.id) || sel.cards.has(c.id)))) return []; const q = link(from, c, HEAD); return q ? [{ c, from, ...q }] : []; });
/** The arrow under a finger. Its start inside the solid doesn't count, since that is where the solid is held. */
function arrowAt(at) {
  if (big) return null; let best = null, near = 13 / S; for (const { c, from, a, b } of arrows(page())) { const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = clamp(((at[0] - a[0]) * (b[0] - a[0]) + (at[1] - a[1]) * (b[1] - a[1])) / l, 0, 1), d = Math.hypot(a[0] + t * (b[0] - a[0]) - at[0], a[1] + t * (b[1] - a[1]) - at[1]); if (d < near && !inside([at[0] - from.x, at[1] - from.y - HEAD], outline(from))) { near = d; best = c.id; } } return best;
}
/** Covers hide everything under them until they are tapped. */
function paintCovers(g, p, T, mark) {
  for (const c of p.cards) if (c.type === 'cover' && (!c.open || mark)) { g.beginPath(); g.roundRect(c.x, c.y, c.w, c.h, 10); if (c.open) { g.globalAlpha = 0.5; g.strokeStyle = T.axis; g.lineWidth = 1.5; g.setLineDash([6, 6]); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; } else { g.fillStyle = T.grid; g.fill(); } }
}
let inkQueued = 0;
const queueInk = () => { inkQueued ||= requestAnimationFrame(() => { inkQueued = 0; paintInk(ink, shown(), theme(), S * dpr, cam); }); };

// ---- filling the screen with one card
/** The page as it looks now. With one card expanded, it is alone and as large as the screen. */
function shown() {
  const p = page(), c = big && card(big); if (!c) return p;
  const [x0, y0, x1, y1] = seen(), W = x1 - x0, H = y1 - y0, m = 56 / S, graph = c.type === 'graph', k = Math.min(W / c.w, (H - 2 * m) / c.h), w = graph ? W : c.w * k, h = graph ? H - m : c.h * k;
  return { cards: [{ ...c, mini: undefined, grow: Math.min(w / c.w, h / c.h), w, h, x: x0 + (W - w) / 2, y: y0 + (graph ? m : (H - h) / 2) - HEAD, ...(c.view && { view: { ...c.view, sx: c.view.sx * Math.min(w / c.w, h / c.h), sy: c.view.sy * Math.min(w / c.w, h / c.h) } }) }], strokes: p.strokes.filter((s) => s.k === big) };
}
/** A card the way it is on the screen now. */
const face = (id) => (big === id ? shown().cards[0] : card(id));
const restMode = (c) => (!big ? 'move' : c.type === 'graph' && !c.rev ? 'pan' : c.type === 'solid' || c.rev ? 'turn' : 'move');
function expand(id) { closeEq(); big = id; if (id) { const c = card(id); if (c.mini) setCard(id, { mini: undefined }); select({ strokes: new Set(), cards: new Set([id]) }); mode = restMode(c); if (prefs.tool === 'hand' || prefs.tool === 'erase') setTool('select'); } else mode = 'move'; stripKey = ''; refresh(); }
/** Neighbors slide aside when something appears or grows. */
function settle(id) { const was = page(), p = makeRoom(was, id, note, big ? null : seen()); setPage(p); if (p !== was && !big) { const v = seen(), out = p.cards.some((c) => { const b = core(c), a = core(was.cards.find((q) => q.id === c.id)); return b.join() !== a.join() && (b[0] < v[0] || b[1] < v[1] || b[2] > v[2] || b[3] > v[3]); }); if (out) home(); } } // show where they went

// ---- what is on the page
const views = new Map();
const HIDDEN = ['answer', 'names', 'cos', 'axes', 'coords', 'asym', 'holes', 'ints', 'points', 'name', 'deg']; // answers stay hidden until they are asked for
const on = (c, k) => (HIDDEN.includes(k) ? !!c.show?.[k] : c.show?.[k] !== false);
const field = (c) => (c.type === 'graph' ? 'params' : 'dims');
function build(c) {
  const v = { type: c.type, root: el('div', { className: 'block' }) };
  if (!bare(c)) { Object.assign(v, { plot: el('div', { className: 'plot', role: 'img' }), canvas: el('canvas'), box: el('div', { className: 'labels', 'aria-hidden': 'true' }), title: el('div', { className: 'title' }), notes: el('div', { className: 'notes' }), chip: el('div', { className: 'chip' }) }); v.plot.append(v.canvas, v.box); v.root.append(v.title, v.plot, v.notes, v.chip); v.chip.innerHTML = chipIcon(c); }
  plots.append(v.root); views.set(c.id, v); return v;
}
let framed = 0;
function refresh(now = false) { if (now === true) return draw(); framed ||= requestAnimationFrame(draw); }
function draw() {
  cancelAnimationFrame(framed); framed = 0;
  if (big && !card(big)) { big = null; mode = 'move'; }
  if (tour) tourStep();
  checkSelection();
  const p = shown(), T = theme(), sharp = S * dpr, all = new Map(page().cards.map((c) => [c.id, c])), solo = single();
  plots.style.transform = `translate(${-cam[0] * S}px,${-cam[1] * S}px) scale(${S})`;
  app.classList.toggle('big', !!big);
  for (const [id, v] of views) if (all.get(id)?.type !== v.type) { v.root.remove(); views.delete(id); } else v.root.hidden = !!big && id !== big;
  p.cards.forEach((c, z) => {
    const v = views.get(c.id) || build(c), picked = sel.cards.has(c.id), moving = play?.id === c.id;
    v.root.style.cssText = `left:${c.x}px;top:${c.y}px;width:${c.w}px;z-index:${z}`; v.root.classList.toggle('picked', picked);
    if (c.type === 'cover') return; // drawn with the ink, so it hides ink too
    if (c.type === 'text') { if (v.text !== c.text || v.size !== c.size || v.c !== c.c || v.T !== T) v.root.replaceChildren(words(c, T)); Object.assign(v, { text: c.text, size: c.size, c: c.c, T }); return; }
    v.root.classList.toggle('mini', !!c.mini); v.root.dataset.type = c.type;
    if (c.mini) { const a = area(c); v.chip.style.cssText = `left:${a[0] - c.x}px;top:${a[1] - c.y}px`; v.chip.title = titleText(c); return; }
    const res = calm && v.res ? v.res : Math.min(sharp, 2600 / Math.max(c.w, c.h)), from = all.get(c.id), live = acting && picked, dots = live && filling === 'face' ? marks : null, now = `${live}${dots}`;
    if (v.drawn === from && v.live === now && v.w === c.w && v.h === c.h && v.res === res && v.T === T && !moving) return;
    v.plot.style.height = `${c.h}px`; if (c.type === 'graph') v.title.innerHTML = titleOf(c); v.title.style.visibility = c.type !== 'graph' || big ? 'hidden' : ''; // it keeps its space, so the picture stays where the board thinks it is
    const notes = paintCard({ ...(moving ? stepOf(c) : c), px: res, live, ...(dots && { dots }) }, v.canvas, v.box, T, res, v).map((s) => `<p>${prose(s)}</p>`).join('');
    if (v.said !== notes) { v.notes.innerHTML = notes; v.said = notes; }
    v.plot.setAttribute('aria-label', c.type === 'graph' ? (c.eq ? `Graph of ${c.eq}` : 'Axes') : titleText(c));
    Object.assign(v, { drawn: play?.id === c.id ? null : from, w: c.w, h: c.h, res, T, live: now });
  });
  if (play) { if (card(play.id)) refresh(); else play = null; }
  if (tour) refresh();
  $('bigname').hidden = !big; if (big) $('bigname').innerHTML = titleOf(card(big));
  paintInk(ink, p, T, sharp, cam);
  { const u = 40 * S, at = `${-cam[0] * S}px ${-cam[1] * S}px`, l = (d) => `linear-gradient(${d},${T.grid} 1px,transparent 1px)`; board.style.backgroundImage = doc.paper === 'grid' ? `${l('to right')},${l('to bottom')}` : doc.paper === 'lines' ? l('to bottom') : ''; board.style.backgroundSize = `${u}px ${u}px`; board.style.backgroundPosition = at; }
  $('undo').disabled = !undo.length; $('redo').disabled = !redo.length;
  $('count').textContent = `${doc.cur + 1} / ${doc.pages.length}`; $('prev').disabled = doc.cur === 0; $('next').disabled = doc.cur === doc.pages.length - 1;
  const q = page(); $('clear').disabled = !q.cards.length && !q.strokes.length && doc.pages.length < 2; { const name = doc.pages.length > 1 ? 'Delete this page' : 'Clear this page'; $('clear').dataset.tip = name; $('clear').setAttribute('aria-label', name); } $('home').disabled = !roamed;
  $('hello').hidden = q.cards.length > 0 || q.strokes.length > 0 || doc.pages.length > 1;
  showTools(); placeGuess(); placeSigns();
}
const titleText = (c) => (c.type === 'graph' ? c.eq || 'Axes' : titleOf(c));
// ---- showing how a flat shape becomes a solid
let play = null; // { id, from: time it started }
function start(id) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; play = { id, from: performance.now(), big: form(card(id)).size }; refresh(); }
function stepOf(c) {
  const t = clamp((performance.now() - play.from) / 1500, 0, 1), s = t * t * (3 - 2 * t), D = c.dims, out = { ...c, big: play.big };
  if (t >= 1 || !SHAPES[c.shape].form) { play = null; return c; }
  out.dims = c.shape === 'spin' ? { turn: Math.max(5, Math.min(D.turn, D.turn * s)) } : c.shape === 'fold' ? { ...D, angle: Math.round(180 + (D.angle - 180) * s) } : c.shape === 'pull' ? { h: Math.max(D.h * 0.02, D.h * s) } : c.shape === 'net' ? { open: D.open * s } : D; if (c.shape === 'net') Object.assign(out, turnedFor(out));
  return out;
}
/** Opens a solid into its net, in the same place and at the same scale when there is room. The same button folds it up again. */
function unfold(id) {
  const c = card(id); if (tied(c)) return; const mid = [c.x + c.w / 2, c.y + c.h / 2], sized = (w, h) => ({ w, h, x: Math.round(mid[0] - w / 2), y: Math.round(mid[1] - h / 2) });
  if (c.shape === 'net') { play = null; const k = c.w / c.wide; change(() => { setPage({ cards: page().cards.map((q) => (q.id === id ? { ...c.from, id, ...sized(c.from.w * k, c.from.h * k), ...(c.mini && { mini: true }) } : q)) }); }); stripKey = ''; refresh(); return; }
  const { id: _, x: __, y: ___, mini: ____, ...from } = c, n = { ...c, type: 'solid', shape: 'net', from, ...opening(c), dims: { open: 100 }, zoom: 1, show: {} }; for (const k of ['pts', 'round', 'like', 'by', 'side', 'cut', 'out', 'tints', 'tags', 'axis', 'span', 'scaled']) delete n[k];
  const v = seen(), w = Math.round(Math.min(2 * 1.22 * 1.05 * form(n).size * eye(c, c.w, c.h).k, 0.94 * (v[2] - v[0]), 0.94 * (v[3] - v[1]))); change(() => { setPage({ cards: page().cards.map((q) => (q.id === id ? { ...n, ...turnedFor(n), ...sized(w, w), wide: w } : q)) }); if (!big) settle(id); }); stripKey = ''; reveal(id); start(id);
}
// ---- playing a teaching tool. Its moment, 0 to 1, is kept on the card, so it can also be dragged and is saved.
let tour = null; // { id, t, last, hold }: the tool that is playing. hold: milliseconds left of a short stop
const setMoment = (id, t) => { const c = card(id); setCard(id, toolOf(c).move(c, t)); };
function playTool(id) { if (tour?.id === id) { tour = null; autosave(); refresh(); return; } const c = card(id), t = toolOf(c).at(c); tour = { id, t: t >= 1 ? 0 : t, last: performance.now(), hold: 0 }; refresh(); }
function tourStep() {
  const c = card(tour.id), T = toolOf(c); if (!T || c.mini) { tour = null; return; }
  const now = performance.now(), dt = Math.min(60, now - tour.last); tour.last = now;
  if (tour.hold > 0) tour.hold -= dt; else { const t = tour.t + dt / 1000 / T.time, stop = T.stops(c).find((s) => s > tour.t + 1e-6 && s <= t); tour.t = Math.min(1, stop ?? t); if (stop) tour.hold = 900; }
  setMoment(tour.id, tour.t); if (tour.t >= 1) { tour = null; autosave(); }
}
/** The curve on a graph that End behavior works on: the first polynomial or rational one. */
const termOf = (c) => (c?.type === 'graph' && solution(c).sols.find((s) => far.lead(s))) || null;
const startEnd = (c) => ({ ...far.start(c, termOf(c), () => fitAll(solution(c).sols, c.w, c.h)), show: { ...c.show, answer: false } });
function toggleEnd(id) { let c = card(id); tour = null; if (c.rev) c = { ...c, ...flatAgain(c) }; change(() => setCard(id, { rev: undefined, ...(c.end ? far.stop(c) : startEnd(c)) })); stripKey = ''; refresh(); }
const areaOf = (c) => { const s = c?.type === 'graph' && spinner.curveOf(solution(c).sols); return (s && spinner.firstArea(s)) || null; };
/** The region under a curve, on or off. */
function toggleArea(id) { const c = card(id); tour = null; const r = c.rev && flatAgain(c); change(() => setCard(id, { ...r, area: c.area ? undefined : areaOf(c) })); stripKey = ''; refresh(); }
const flatAgain = (c) => ({ rev: undefined, view: c.rev.from });
/** Zoom out, never in, until the whole solid fits. */
function fitSpin(id) { const c = card(id), u = c.rev && spinner.holdSolid(c, solution(c).sols, c.w, c.h); if (u) setCard(id, { view: holdBoth(c.view, u, c.w, c.h) }); }
/** Spin what is on a graph. axis: 'x', 'y', 'v' for a line x = at, 'h' for y = at. The same button again lays it flat. */
function spinOn(id, axis) {
  let c = card(id); tour = null;
  if (!axis || c.rev?.axis === axis) { change(() => setCard(id, flatAgain(c))); if (mode === 'turn') mode = restMode(card(id)); stripKey = ''; refresh(); return; }
  change(() => {
    if (c.end) { setCard(id, far.stop(c)); c = card(id); }
    const pts = spinner.outlines(c, spinner.curveOf(solution(c).sols), 0).flatMap((q) => q.pts), i = axis === 'v' ? 0 : 1, at = axis === 'v' || axis === 'h' ? (pts.length ? Math.ceil(Math.max(...pts.map((q) => q[i])) - 1e-9) + 1 : 2) : 0;
    setCard(id, { rev: { axis, at, t: 0, look: c.rev?.look || spinner.LOOK, from: c.rev?.from || c.view } }); fitSpin(id);
  });
  if (big && mode === 'pan') mode = 'turn'; stripKey = ''; playTool(id);
}
const gridStep = (c) => { const s = Math.min(c.view.sx, c.view.sy); return s >= 24 ? 1 : s >= 10 ? 2 : s >= 4 ? 5 : 10 ** Math.ceil(Math.log10(40 / s)); };
/** A flat shape let go over a graph lies down on it, in the graph's units. */
function layOn(id) {
  const c = card(id); if (c?.shape !== 'flat' || !facing(c) || c.of !== undefined) return false;
  const mid = [c.x + c.w / 2, c.y + HEAD + c.h / 2], q = [...page().cards].reverse().find((z) => z.id !== id && z.type === 'graph' && !z.mini && !z.rev && !z.end && !z.flat && holds(plot(z), mid)); if (!q) return false;
  const { k } = eye(c, c.w, c.h), v = q.view, m = [v.cx + (mid[0] - q.x - q.w / 2) / v.sx, v.cy - (mid[1] - q.y - HEAD - q.h / 2) / v.sy], unit = Math.min(1, gridStep(q)), pts = asSeen(c).map(([x, y]) => (c.scaled ? [m[0] + x, m[1] + y] : [m[0] + (x * k) / v.sx, m[1] + (y * k) / v.sy]));
  const set = c.scaled ? spinner.snapTo(pts, gridStep(q), !!c.round) : spinner.toGrid(pts, unit, c.round), xs = set.map((z) => z[0]), ys = set.map((z) => z[1]), wide = Math.max(...xs) - Math.min(...xs), tall = Math.max(...ys) - Math.min(...ys);
  const u = { cx: (Math.max(...xs) + Math.min(...xs)) / 2, cy: (Math.max(...ys) + Math.min(...ys)) / 2, sx: q.w / (wide * 1.15), sy: q.h / (tall * 1.15) };
  setPage(remove(page(), { strokes: new Set(), cards: new Set([id]) })); setCard(q.id, { flat: { pts: set, round: c.round || false }, view: holdBoth(v, u, q.w, q.h) }); select(pick1(q.id)); toast('The shape is on the graph. Drag it to move it, or drag it off to take it back.', 6000, true); return true;
}
/** Dragged off its graph, a shape is a thing of its own again. */
function liftOff(id, at) {
  const c = card(id), k = Math.min(c.view.sx, c.view.sy), { pts, span } = centered(c.flat.pts), s = Math.max(120, Math.round(span * k * 1.6)), n = newId(), round = c.flat.round;
  setCard(id, { flat: undefined }); setPage({ cards: [...page().cards, { id: n, type: 'solid', shape: 'flat', dims: {}, pts, round, scaled: true, rot: FACE, zoom: 1, show: {}, w: s, h: s, x: Math.round(at[0] - s / 2), y: Math.round(at[1] - s / 2 - HEAD) }] }); select(pick1(n));
}
/** What a drag on a graph holds, besides the graph itself: an end of the region, or the shape lying on it. */
function onGraph(c, q, S0) {
  const v = c.view, X = (x) => c.w / 2 + (x - v.cx) * v.sx, Y = (y) => c.h / 2 - (y - v.cy) * v.sy, id = c.id;
  if (c.area) for (const k of ['a', 'b']) if (Math.hypot(X(c.area[k]) - q[0], Y(0) - q[1]) < 26 * S0) return { move(m) { const n = face(id), x = inCard(n, m)[0], s = 10 ** Math.floor(Math.log10(30 / n.view.sx)), raw = n.view.cx + (x - n.w / 2) / n.view.sx, z = +(Math.round(raw / s) * s).toFixed(6), A = card(id).area; setCard(id, { area: { ...A, [k]: k === 'a' ? Math.min(z, A.b - s) : Math.max(z, A.a + s) } }); } };
  if (c.flat && mode === 'move' && inside(q, c.flat.pts.map(([x, y]) => [X(x), Y(y)]))) {
    const p0 = c.flat.pts, unit = gridStep(c) / (v.sx >= 40 ? 2 : 1); let last = null;
    return { move(m, dx, dy) { last = spot(m); const p = p0.map(([x, y]) => [x + dx / v.sx, y - dy / v.sy]); setCard(id, { flat: { ...c.flat, pts: spinner.snapTo(p, unit, !!c.flat.round) } }); }, end() { if (last && !big && !holds(plot(card(id)), last)) liftOff(id, last); } };
  }
  return null;
}
const EXAMPLE = { end: 'y = x^3 - 6x', region: 'y = sqrt(x)' };
/** A tool from the Teaching tools list. One that works on a graph uses the selected graph, then the newest that fits, then an example. */
function useTool(k) {
  closeEq(); if (TEACH[k].start) { addCard(TEACH[k].start()); return; }
  const ok = k === 'end' ? termOf : areaOf, one = single(), fits = page().cards.filter((c) => !c.mini && ok(c)), c = one && ok(one) && !one.mini ? one : fits[fits.length - 1];
  if (c) { if (big && big !== c.id) expand(null); if (prefs.tool !== 'select') setTool('select'); select(pick1(c.id)); if (k === 'region' ? !c.area : !c.end) (k === 'region' ? toggleArea : toggleEnd)(c.id); reveal(c.id); return; }
  const eq = EXAMPLE[k], q = { type: 'graph', eq, params: {}, pi: false, w: 600, h: 420 }; q.view = fitAll(solution(q).sols, q.w, q.h); addCard({ ...q, auto: true, ...(k === 'end' ? startEnd(q) : { area: areaOf(q) }) });
}
document.fonts?.addEventListener?.('loadingdone', () => { views.forEach((v) => { v.drawn = null; v.box?.sizes?.clear(); }); refresh(); });
addEventListener('glass-lost', () => { views.forEach((v) => { v.drawn = null; }); refresh(); });

// ---- selecting
const some = () => sel.strokes.size + sel.cards.size > 0;
/** The one graph, model or text that is selected by itself, if any. */
const single = () => (sel.cards.size === 1 && !sel.strokes.size ? card([...sel.cards][0]) : null);
const same = (a, b) => a.strokes.size === b.strokes.size && a.cards.size === b.cards.size && [...a.strokes].every((s) => b.strokes.has(s)) && [...a.cards].every((c) => b.cards.has(c));
function select(s) { arrow = null; if (same(s, sel)) { refresh(); return; } stopReading(); sel = s; if (!big) mode = 'move'; more = acting = solving = false; filling = knob = null; marks = []; refresh(); }
/** Between information, where a solid is moved and read, and Interact, where it is turned and changed. */
function interact(go) { acting = go; filling = knob = null; marks = []; more = false; mode = go || big ? 'turn' : 'move'; stripKey = ''; refresh(); }
const pick1 = (id) => ({ strokes: new Set(), cards: new Set([id]) });
function checkSelection() { const p = page(), keep = new Set(p.strokes), ids = new Set(p.cards.map((c) => c.id)); if ([...sel.strokes].some((s) => !keep.has(s)) || [...sel.cards].some((c) => !ids.has(c))) { stopReading(); sel = { strokes: new Set([...sel.strokes].filter((s) => keep.has(s))), cards: new Set([...sel.cards].filter((c) => ids.has(c))) }; if (!some()) { mode = 'move'; knob = null; } } }
const holds = ([a, b, c, d], [x, y], m = 0) => x >= a - m && x <= c + m && y >= b - m && y <= d + m;
const inCard = (c, e) => { const [x, y] = spot(e); return [x - c.x, y - c.y - HEAD]; };
/** While a solid waits for its three points, a tap places one. */
function tapCut(e, c) {
  if (!acting || !c?.cut || c.cut.length > 2) return false;
  const p = pickPoint(c, inCard(c, e), c.w, c.h, 22 / S);
  if (!p) { toast('Tap a point on the solid itself.'); return true; }
  let cut = [...c.cut, p];
  if (cut.some((a, i) => cut.some((b, j) => j > i && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-6))) { toast('That point is already marked. Pick a different one.'); return true; }
  if (cut.length === 3 && !plane(cut)) { toast('These three points are in a line. Pick a different third point.'); return true; }
  if (cut.length === 3) cut = throughCenter(standard(c), cut, 2); change(() => { setCard(c.id, { cut }); }); stripKey = ''; refresh(); return true;
}
/** Slice on or off. A solid then waits for three points, and a flat shape for a line. A line that was already drawn over the shape is used. */
function toggleCut(id) {
  const c = card(id), flat = c.shape === 'flat', none = { cut: undefined, line: undefined, out: undefined, tints: undefined };
  change(() => { if (flat ? c.line : c.cut) { setCard(id, none); return; } if (!flat) { setCard(id, { cut: [] }); return; } const d = lineOn(c), a = leanOf(c), back = ([x, y]) => [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)], line = d && snapLine(c, back(d.a), back(d.b), snapNear(c), a); setCard(id, { line: line || [] }); if (line) setPage({ strokes: page().strokes.filter((s) => s !== d.stroke) }); });
  filling = null; stripKey = ''; refresh();
}
/** The knife is a kind of pen. A line from a to b, drawn across a shape, cuts straight in, the way it is seen. Returns the shape that was cut. on: the one that is being cut already. */
function slashAt(a, b, on = null) {
  const crossed = (c) => { const P = drawnAt(c), side = (p, q, z) => (q[0] - p[0]) * (z[1] - p[1]) - (q[1] - p[1]) * (z[0] - p[0]); return inside(a, P) || inside(b, P) || P.some((p, i) => { const q = P[(i + 1) % P.length]; return side(a, b, p) * side(a, b, q) < 0 && side(p, q, a) * side(p, q, b) < 0; }); };
  for (const c of on ? [card(on)] : [...page().cards].reverse()) {
    if (c?.type !== 'solid' || c.mini || !(isPlate(c) || standard(c)) || !crossed(c)) continue; const [p, q] = [a, b].map(([x, y]) => [x - c.x, y - c.y - HEAD]), flat = c.shape === 'flat', v = eye(c, c.w, c.h), at = ([x, y]) => [(x - c.w / 2) / v.k, (c.h / 2 - y) / v.k];
    const l = flat ? snapLine(c, onShape(c, p), onShape(c, q), snapNear(c), leanOf(c)) : slash(standard(c), at(p), at(q), v, 15 / S / v.k); if (!l) continue; if (JSON.stringify(l) !== JSON.stringify(flat ? c.line : c.cut)) setCard(c.id, flat ? { line: l } : { cut: l }); return c.id;
  } return on;
}
/** While the knife is drawn: a straight line, and the cut it makes. */
function slashing(e) { const g = live.getContext('2d'), a = stroke.pts[0], b = spot(e); stroke.to = b; if (Math.hypot(b[0] - a[0], b[1] - a[1]) * S > 12) stroke.on = slashAt(a, b, stroke.on); clearLive(); onBoard(g, S * dpr); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(...b); g.lineWidth = 2.5 / S; g.lineCap = 'round'; g.setLineDash([9 / S, 6 / S]); g.strokeStyle = theme().section; g.stroke(); g.setLineDash([]); refresh(); }
/** The knife is lifted. A tap on a shape that is cut separates it. */
function slashed(s) {
  clearLive(); const a = s.pts[0], b = s.to || a; if (Math.hypot(b[0] - a[0], b[1] - a[1]) * S < 10) { doc = s.before; const c = cardAt(page().cards, a); if (c && cutDone(c) && c.type === 'solid') { splitUp(c.id); select(nothing()); } else if (c?.type === 'solid') toast('Draw a line across it first.'); refresh(); return; }
  commit(s.before); if (!s.on) toast('Draw the line all the way across a solid or shape.'); else toast('Tap it to separate the pieces.', 5000, true); refresh();
}
const snapNear = (c) => 15 / S / eye(c, c.w, c.h).k;
/** A point of a flat shape's card, in the shape's own directions. */
const onShape = (c, [x, y]) => { const { k, right, up } = eye(c, c.w, c.h), a = (x - c.w / 2) / k, b = (c.h / 2 - y) / k; return [a * right[0] + b * up[0], a * right[1] + b * up[1]]; };
/** Cuts exactly in half. Pressing it again shows the next way to do that. */
function halve(id) {
  const c = card(id), flat = c.shape === 'flat', l = flat ? halfLines(c, leanOf(c)) : halves(standard(c)); if (!l.length) { toast('There is no cut here that leaves two equal halves.'); return; }
  const alike2 = (z) => { if (flat) { const L = c.line; return L?.length === 2 && z.every((p) => Math.abs((L[1][0] - L[0][0]) * (p[1] - L[0][1]) - (L[1][1] - L[0][1]) * (p[0] - L[0][0])) < 1e-6 * Math.hypot(L[1][0] - L[0][0], L[1][1] - L[0][1]) * eye(c, c.w, c.h).size); } const a = c.cut?.length === 3 && plane(c.cut), b = plane(z); return a && Math.abs(Math.abs(a.n[0] * b.n[0] + a.n[1] * b.n[1] + a.n[2] * b.n[2]) - 1) < 1e-6 && Math.abs(Math.abs(a.d) - Math.abs(b.d)) < 1e-6 * eye(c, c.w, c.h).size; };
  const next = l[(l.findIndex(alike2) + 1) % l.length]; change(() => setCard(id, flat ? { line: next } : { cut: next })); stripKey = ''; refresh();
}
const cutDone = (c) => (c?.shape === 'flat' ? !!cutFlat(c, c.line) : c?.cut?.length === 3 && !!standard(c));
/** A piece that is still tied to its solid can't change its size or shape. Returns true, and says so, when that is the case. */
function tied(c) { if (c?.of === undefined) return false; offerNote('Unlink it first.', 'Unlink', () => unlink(c.id)); return true; }
/** The piece stands on its own from now on. */
const freed = (c) => { const { of: _, face: __, ...q } = c; if (q.shape === 'flat') delete q.side; return q; };
function unlink(id) { arrow = null; change(() => setPage({ cards: page().cards.map((c) => (c.id === id ? freed(c) : c)) })); select(pick1(id)); stripKey = ''; refresh(); }
/** Ink on these cards goes back to the board, right where it is, and their pieces stand on their own. */
function letGo(ids) { const p = page(); setPage({ strokes: p.strokes.map((s) => { if (!ids.includes(s.k)) return s; const { k: _, g: __, ...q } = s; return { ...q, w: s.w, p: points(p, s).map((z) => [...fromPage(null, z), z[2]]) }; }), cards: p.cards.filter((c) => !ids.includes(c.id)).map((c) => (ids.includes(c.of) ? freed(c) : c)) }); }
/** Split: the original gives way to its two parts, a little apart. */
function splitUp(id) {
  const c = card(id); if (tied(c) || !cutDone(c)) return; const { k, P, right, up, back } = eye(c, c.w, c.h), view = [...right, ...up, ...back], flat = c.shape === 'flat', two = flat && cutFlat(c, c.line), at = (p) => { const [x, y] = P(p); return [c.x + x, c.y + HEAD + y]; };
  const made2 = ['-', '+'].map((side) => { const look = c.tints?.[side] !== undefined && c.out?.includes(side) ? { tint: c.tints[side] } : {}; if (flat) return placed({ shape: 'flat', pts: two[side].pts, round: two[side].round, scaled: !!c.scaled, show: { ...c.show, ...(c.show?.sides === undefined && !c.scaled && { sides: false, corners: false }) }, ...(c.sec ? { sec: true } : c.tint !== undefined && { tint: c.tint }), ...look }, at([...two[side].mid, 0]), k, view); const part = { shape: 'part', ...partOf(c), side }, { middle } = eye({ ...part, dims: {}, rot: c.rot, zoom: 1 }, 100, 100).F, show = { axes: false }; const own = Object.keys(look).length ? part : plain(part) || part; return placed({ ...own, ...unmeasured(own, [c]), show, ...look }, at(middle), k, view); });
  const mids = made2.map((q) => [q.x + q.w / 2, q.y + q.h / 2]), d = [mids[1][0] - mids[0][0], mids[1][1] - mids[0][1]], l = Math.hypot(...d), u = l * S > 8 ? d.map((v) => v / l) : [1, 0], along = (q) => outline(q).map(([x, y]) => (q.x + x) * u[0] + (q.y + y) * u[1]), gap = Math.max(...along(made2[0])) - Math.min(...along(made2[1])) + 26 / S, ids = [newId(), newId()];
  made2.forEach((q, i) => { const s = ((i ? 1 : -1) * gap) / 2; q.x += u[0] * s; q.y += u[1] * s; }); // both parts stay on the screen
  { const v = seen(), P = made2.flatMap((q) => outline(q).map(([x, y]) => [q.x + x, q.y + HEAD + y])), b = spread(P.map(([x, y]) => [x, y, x, y])), m = 16 / S, fit = (lo, hi, a, z) => (hi - lo > z - a - 2 * m ? 0 : lo < a + m ? a + m - lo : hi > z - m ? z - m - hi : 0), d2 = big ? [0, 0] : [fit(b[0], b[2], v[0], v[2]), fit(b[1], b[3], v[1], v[3])]; for (const q of made2) { q.x += d2[0]; q.y += d2[1]; } }
  change(() => { const z = page().cards.indexOf(c); letGo([id]); const cards = [...page().cards]; cards.splice(z, 0, ...made2.map((q, i) => ({ ...q, id: ids[i], x: Math.round(q.x), y: Math.round(q.y) }))); setPage({ cards }); });
  select({ strokes: new Set(), cards: new Set(ids) });
}
// ---- putting things together by dragging one onto the other
/** The piece that the dragged one would snap to: { q, card, spots }, or null. */
function partner(id) { const c = card(id); if (c?.type !== 'solid' || c.mini || big) return null; for (const q of [...page().cards].reverse()) { if (q.id === id || q.type !== 'solid' || q.mini) continue; const [a, b] = [plot(q), plot(c)], m = 40 / S; if (a[0] > b[2] + m || b[0] > a[2] + m || a[1] > b[3] + m || b[1] > a[3] + m) continue; const z = match(q, c, 46 / S); if (z) return { q, ...z }; } return null; }
function joinUp(id) { const z = partner(id); if (!z) return false; const c = card(id); if (tied(c) || tied(z.q)) return true; const n = newId(), q = merged({ ...z.card, id: n, x: Math.round(z.card.x * 100) / 100, y: Math.round(z.card.y * 100) / 100 }); letGo([id, z.q.id]); setPage({ cards: [...page().cards, q] }); select(pick1(n)); if (q.shape !== 'joined') toast(`${SHAPES[q.shape].form ? nameOf(q) : SHAPES[q.shape].name}.`, 6000, true); return true; }
const plainGraph = (c) => c?.type === 'graph' && !c.mini && !c.rev && !c.end;
const SNAP = ['type', 'eq', 'params', 'pi', 'view', 'w', 'h', 'show', 'flat', 'area', 'auto'], snapOf = (c) => ({ id: 'was', x: 0, y: 0, ...Object.fromEntries(SNAP.filter((k) => c[k] !== undefined).map((k) => [k, c[k]])) });
/** The equations of two graphs on one set of axes: { eq, all }, or a message when that isn't possible. */
function both(a, b) { const eq = [...(a.was || [a]), ...(b.was || [b])].map((q) => q.eq).filter(Boolean).join('; '); try { return { eq, all: eq ? readAll(eq) : { eqs: [], params: [] } }; } catch (e) { return e.message; } }
/** Puts graph b on graph a. They remember what they were, so Separate can undo it later. */
function combine(a, b) {
  const z = both(a, b); if (typeof z === 'string') { toast(z); return false; } const params = Object.fromEntries(z.all.params.map((k) => [k, a.params[k] ?? b.params[k] ?? 1])), sols = z.eq ? solveAll(z.all, params) : [], shift = (a.was || [a]).length;
  setPage({ cards: page().cards.filter((q) => q.id !== b.id), strokes: page().strokes.map((s) => (s.k === b.id ? { ...s, k: a.id, g: (s.g || 0) + shift } : s)) });
  setCard(a.id, { eq: z.eq, params, was: [...(a.was || [snapOf(a)]), ...(b.was || [snapOf(b)])], view: holdBoth(a.view, fitAll(sols, a.w, a.h), a.w, a.h), pi: sols.length > 0 && sols.every((s) => s.piScale), flat: a.flat || b.flat, auto: true }); return true;
}
/** Every graph gets its own axes back, with the slider values it has now. */
function separate(id) {
  const c = card(id), ids = c.was.map((_, i) => (i ? newId() : id));
  change(() => c.was.forEach((q, i) => {
    const n = { ...q, params: Object.fromEntries(Object.entries(q.params).map(([k, v]) => [k, c.params[k] ?? v])) }; if (!i) { const { was: _, flat: __, area: ___, ...rest } = c; setPage({ cards: page().cards.map((z) => (z.id === id ? { ...rest, ...n, id, x: c.x, y: c.y } : z)) }); return; }
    setPage({ cards: [...page().cards, { ...n, id: ids[i], ...freeSpot(n.w, n.h, area(c), true) }], strokes: page().strokes.map((s) => (s.k === id && s.g === i ? (({ g: _, ...r }) => ({ ...r, k: ids[i] }))(s) : s)) });
  })); select({ strokes: new Set(), cards: new Set(ids) }); ids.forEach(reveal);
}
/** While a graph is dragged: holding it still over another one shows the sign that letting go combines them. */
function hovering(id) {
  let timer = 0, over = null, rest = null; const stop = () => { clearTimeout(timer); timer = 0; };
  return { move(m) {
    const at = spot(m), c = card(id), mid = [c.x + c.w / 2, c.y + HEAD + c.h / 2], q = plainGraph(c) && [...page().cards].reverse().find((z) => z.id !== id && plainGraph(z) && (holds(plot(z), at) || holds(plot(z), mid))); if (!q) { stop(); over = null; plop = null; return; }
    if (q.id !== over || (!plop && Math.hypot(m.clientX - rest[0], m.clientY - rest[1]) > 9)) { stop(); over = q.id; plop = null; rest = [m.clientX, m.clientY]; timer = setTimeout(() => { if (!held || !card(id) || !card(q.id)) return; const z = both(card(q.id), card(id)); if (typeof z === 'string') toast(z); else { plop = { id, over: q.id }; refresh(); } }, 600); }
  }, end() { stop(); const z = plop; plop = null; if (z && card(z.over) && combine(card(z.over), card(id))) { select(pick1(z.over)); return true; } return false; } };
}
let reading = null; // the shape whose labels are being read
const plopBox = el('div', { id: 'plop', hidden: true }), linkBox = el('div', { id: 'linkbox', className: 'guess', hidden: true }), dotsBox = el('div', { id: 'dots', hidden: true, role: 'status', 'aria-label': 'Reading' }, el('i'), el('i'), el('i')); app.append(plopBox, linkBox, dotsBox);
/** Small signs on the board: letting go would join, an arrow is selected, labels are being read. */
function placeSigns() {
  const put = (b, x, y) => { b.style.left = `${clamp(x, 8, Math.max(8, app.clientWidth - b.offsetWidth - 8))}px`; b.style.top = `${clamp(y, 8, Math.max(8, app.clientHeight - b.offsetHeight - 8))}px`; };
  plopBox.hidden = !plop; if (plop?.spots) { plopBox.className = 'spot'; plopBox.replaceChildren(); const [x, y] = scr(plop.spots[0]); plopBox.style.cssText = `left:${x}px;top:${y}px`; } else if (plop) { const q = card(plop.over); if (!q) { plop = null; plopBox.hidden = true; } else if (plopBox.className !== 'over' || !plopBox.firstChild) { plopBox.className = 'over'; const b = el('span'); b.innerHTML = icon('combine'); b.append('Let go to combine'); plopBox.replaceChildren(b); } if (q) { const b = area(q), [x, y] = scr(b), [z, w] = scr(b.slice(2)); plopBox.style.cssText = `left:${x}px;top:${y}px;width:${z - x}px;height:${w - y}px`; } }
  const a = arrow && !big && !acting ? arrows(page()).find((z) => z.c.id === arrow) : null; if (!a) arrow = null; linkBox.hidden = !a; if (a) { if (!linkBox.firstChild) linkBox.append(btn('Unlink', () => { if (arrow) unlink(arrow); })); const [x, y] = scr([(a.a[0] + a.b[0]) / 2, (a.a[1] + a.b[1]) / 2]); put(linkBox, x - linkBox.offsetWidth / 2, y + 12); }
  const r = reading && card(reading); dotsBox.hidden = !r || !!big; if (r && !big) { const b = core(r), [x, y] = scr([b[2], b[1]]); put(dotsBox, x - 10, y - 6); }
}
/** The cut keeps its place on the solid when a size changes. */
function stretch(c, dims) {
  if (!c.cut?.length || ('n' in dims && dims.n !== c.dims.n)) return { ...(c.cut && { cut: [] }), ...('n' in dims && dims.n !== c.dims.n && c.out && { out: undefined }) };
  const f = (k) => (k in dims ? dims[k] / c.dims[k] : 1), q = 'l' in dims ? [f('l'), f('w'), f('h')] : c.shape === 'cube' ? [f('s'), f('s'), f('s')] : c.shape === 'sphere' ? [f('r'), f('r'), f('r')] : [f('r') * f('s'), f('r') * f('s'), f('h')];
  return { cut: c.cut.map((p) => p.map((v, i) => v * q[i])) };
}

/** The model whose letter or number is at this point. On a small shape it can be past the edge of the card. */
const numberAt = (cards, at) => [...cards].reverse().find((c) => c.type === 'solid' && !c.mini && views.get(c.id)?.hits?.some((l) => holds(l.rect, [at[0] - c.x, at[1] - c.y - HEAD])));
let lastTap = null; // the shape that was just tapped, for a second tap
/** A tap with the Select tool. Two quick taps on a solid or shape open Interact. */
function tapAt(e) {
  { const c = cardAt(shown().cards, spot(e)), now = performance.now(), twice = lastTap && c && lastTap.id === c.id && now - lastTap.t < 380 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 24; lastTap = c && !acting ? { id: c.id, t: now, x: e.clientX, y: e.clientY } : null; if (twice && c.type === 'solid' && !c.mini && !acting && !big) { lastTap = null; select(pick1(c.id)); interact(true); return; } }
  const at = spot(e), p = shown(), top = cardAt(p.cards, at), c = (!top || (top.type === 'solid' && !top.mini && !inside(at, drawnAt(top))) ? numberAt(p.cards, at) : null) || top;
  if (c?.type === 'cover') { select(pick1(c.id)); change(() => setCard(c.id, { open: c.open ? undefined : true })); return; } // one tap shows what is under it, another hides it again
  if (c?.mini) { change(() => { setCard(c.id, { mini: undefined }); settle(c.id); }); select(pick1(c.id)); reveal(c.id); return; }
  { const id = acting ? null : arrowAt(at); if (id) { select(nothing()); arrow = arrow === id ? null : id; refresh(); return; } arrow = null; }
  if (c && single()?.id === c.id && tapCut(e, c)) return;
  if (filling && c && single()?.id === c.id) {
    const n = face(c.id), spot2 = inCard(n, e), q = areaAt(n, spot2, n.w, n.h); let m = filling === 'part' ? q.side : q.face && `f${q.face}`;
    if (filling === 'face') { // a face is chosen by its corners. A tap in the middle of one works too, since a round face has no corners
      const L = cornersOf(standard(n)), i = cornerNear(n, spot2, n.w, n.h, 22 / S);
      if (i >= 0) { const common = (l) => L[l[0]].faces.filter((f) => l.every((j) => L[j].faces.includes(f))); marks = marks.includes(i) ? marks.filter((j) => j !== i) : [...marks, i]; let f = marks.length ? common(marks) : []; if (marks.length && !f.length) { toast('No face has all of these corners.'); marks = [i]; f = common(marks); } const flat = f.filter((z) => z !== 's'); m = marks.length > 1 && (f.length === 1 || (marks.length > 2 && flat.length === 1)) ? `f${flat[0] ?? f[0]}` : null; if (!m) { stripKey = ''; refresh(); return; } }
      marks = []; stripKey = '';
    }
    if (!m) { refresh(); return; } if (m[0] === 'f' && !faceFlat(c, m.slice(1))) { toast('This round side can\'t be laid flat.'); refresh(); return; }
    const was = c.out || [], out = was.includes(m) ? was.filter((z) => z !== m) : [...was, m]; change(() => setCard(c.id, { out: out.length ? out : undefined, tints: tintsFor(c, out) })); return;
  }
  if (c?.type === 'solid' || c?.type === 'tool') { // a letter or number next to a line opens its slider
    const q = inCard(c, e), hit = (views.get(c.id)?.hits || []).find((l) => holds(l.rect, q, 9 / S));
    if (hit) { select(pick1(c.id)); if (tied(c)) return; knob = hit.key; stripKey = ''; refresh(); return; }
  }
  const s = tapped(p, at, 14 / S); if (big && !s.strokes.size) { select(pick1(big)); return; }
  if (!some() || s.strokes.size + s.cards.size || prefs.tool === 'select') select(s);
}
const tintOf = (c, m) => c.tints?.[m] ?? (m.length === 1 ? 1 : 0);
/** Every filled part or face gets a color of its own, as long as there are colors left. */
function tintsFor(c, out) {
  const n = theme().fills.length, keep = Object.fromEntries(out.filter((m) => c.out?.includes(m)).map((m) => [m, tintOf(c, m)])), pieces = page().cards.filter((q) => q.of === c.id && q.tint !== undefined).map((q) => q.tint);
  for (const m of out) if (!(m in keep)) { const used = Object.values(keep), all = [...Array(n).keys()]; keep[m] = all.find((i) => !used.includes(i) && !pieces.includes(i)) ?? all.find((i) => !used.includes(i)) ?? out.length % n; }
  return out.length ? keep : undefined;
}
function loopAt(pts) {
  const s = looped(shown(), pts);
  select(s);
}
/** The thin frame around the selection, in board units, or null. Its corner dots resize. */
function frameBox() {
  if (big || acting || !some() || prefs.tool !== 'select' || !$('eqbox').hidden) return null; const c = single(); if (c?.mini) return null;
  const b = c ? (c.type === 'solid' ? core(c) : area(c)) : bounds(page(), sel), m = 7 / S; return [b[0] - m, b[1] - m, b[2] + m, b[3] + m];
}
const CORNERS = [[0, 1], [2, 1], [2, 3], [0, 3]];
function cornerAt(p) { const b = frameBox(); if (!b) return -1; let best = -1, near = 20 / S; CORNERS.forEach(([i, j], k) => { const d = Math.hypot(b[i] - p[0], b[j] - p[1]); if (d < near) { near = d; best = k; } }); return best; }
function placeFrame() { const f = $('frame'), b = frameBox(); f.hidden = !b; if (!b) return; const [x, y] = scr(b), [z, w] = scr(b.slice(2)); f.style.cssText = `left:${x}px;top:${y}px;width:${z - x}px;height:${w - y}px`; }
/** How small a selection may get, as a share of its size now. */
const leastOf = (pg, s) => Math.max(...[...s.cards].map((id) => { const q = pg.cards.find((z) => z.id === id); return q.type === 'text' ? 8 / q.size : q.mini ? 1 : Math.min(1, 110 / Math.min(q.w, q.h)); }), 0.15);
/** Dragging a piece out of its solid gives a copy that stands alone: the cut first, then a filled face, then a filled part. Let go close by and it goes back in. */
function pullOut(at, p) {
  const c = cardAt(p.cards, at), plate = c?.shape === 'flat'; if (c?.type !== 'solid' || c.mini || !(plate ? c.out && cutDone(c) : standard(c)) || cornerAt(at) >= 0) return null;
  const n = areaAt(c, [at[0] - c.x, at[1] - c.y - HEAD], c.w, c.h), { k } = eye(c, c.w, c.h), has = (f) => p.cards.some((q) => q.of === c.id && f(q)), full = cutDone(c);
  const q = plate ? (c.out.includes(n.side) && !has((z) => z.side === n.side) ? halfCard(c, k, n.side) : null) : n.cut && !has((z) => z.sec) ? cutCard(c, k) : c.out?.includes(`f${n.face}`) && !has((z) => z.face === n.face) ? cutCard(c, k, n.face) : full && c.out?.includes(n.side) && !has((z) => z.side === n.side) ? partCard(c, k, n.side) : null; if (!q) return null; { const m = q.side || (q.face !== undefined && `f${q.face}`); if (m) q.tint = tintOf(c, m); }
  $('toast').className = '';
  const id = newId(), before = doc, out = (dx, dy) => Math.hypot(dx, dy) > 45 / S; let far = false;
  setPage({ cards: [...page().cards, { ...q, id, show: q.show || {}, x: at[0] - q.w / 2, y: at[1] - HEAD - q.h / 2 }] }); select(pick1(id));
  return { move(m, dx, dy) { far = out(dx, dy); setCard(id, { x: Math.round(at[0] + dx - q.w / 2), y: Math.round(at[1] + dy - HEAD - q.h / 2) }); }, end() { if (!far) { doc = before; select(pick1(c.id)); } } };
}
/** What a drag with the Select tool does. Returns { move(e, dx, dy), end() }, or null to draw a loop. */
function grab(e) {
  const at = spot(e), p = shown(), solo = single(), S0 = 1 / S; let c = solo && face(solo.id);
  if (acting && solo && c.type === 'solid' && c.cut) { // the points of a cut
    const { P } = eye(c, c.w, c.h), q = inCard(c, e); let near = 24 * S0, i = -1; c.cut.forEach((z, j) => { const [x, y] = P(z), d = Math.hypot(x - q[0], y - q[1]); if (d < near) { near = d; i = j; } });
    if (i >= 0) return { move(m) { const n = face(solo.id), z = pickPoint(n, inCard(n, m), n.w, n.h, 16 * S0); if (z) { const cut = throughCenter(standard(n), n.cut.map((a, j) => (j === i ? z : a)), i); if (cut.length < 3 || plane(cut)) setCard(solo.id, { cut }); } } };
  }
  if (acting && solo && c.shape === 'flat' && c.line) { // the line that cuts a flat shape: drawn across it, and then held by its ends
    const draw = (a, z) => { const n = face(solo.id), line = snapLine(n, a, z, snapNear(n), leanOf(n)); return line; }, p0 = onShape(c, inCard(c, e));
    if (c.line.length < 2) return { move(m) { const n = face(solo.id); setCard(solo.id, { line: draw(p0, onShape(n, inCard(n, m))) || [] }); }, end() { stripKey = ''; if (card(solo.id).line.length < 2) toast('Draw the line all the way across the shape.'); } };
    const { k } = eye(c, c.w, c.h), i = c.line.findIndex((q) => Math.hypot(q[0] - p0[0], q[1] - p0[1]) * k < 24 * S0); if (i >= 0) { const o = c.line[1 - i]; return { move(m) { const n = face(solo.id), line = draw(o, onShape(n, inCard(n, m))); if (line) setCard(solo.id, { line }); } }; }
  }
  if (acting && solo?.type === 'solid' && !big && !holds(plot(c), at)) { const c0 = cam; return { move(m) { look2(c0[0] - (m.clientX - e.clientX) / S, c0[1] - (m.clientY - e.clientY) / S, S); } }; } // beside the solid, dragging moves the board
  if (!acting && !big && pulling) { const q = pullOut(at, p); if (q) return q; }
  const corner = cornerAt(at);
  const kept2 = [...sel.cards].map(card).find((q) => q?.of !== undefined && !sel.cards.has(q.of)); // a tied piece keeps the size of its solid
  if (kept2 && (corner >= 0 || mode === 'size') && !big) { tied(kept2); return { move() {} }; }
  if (corner >= 0) { // a corner dot: the opposite corner stays where it is
    const b = frameBox(), [i, j] = CORNERS[corner], o = [b[2 - i], b[4 - j]], d = [b[i] - o[0], b[j] - o[1]], l = d[0] ** 2 + d[1] ** 2, off = [b[i] - at[0], b[j] - at[1]], pg = page(), s = sel, least = leastOf(pg, s);
    return { move(m) { const z = spot(m), k = ((z[0] + off[0] - o[0]) * d[0] + (z[1] + off[1] - o[1]) * d[1]) / l, r = transform(pg, s, { o, k: clamp(k, least, 12) }); setPage(r.page); sel = r.sel; } };
  }
  const top = big ? c : cardAt(p.cards, at); // the end of a swinging side can be held in any mode
  if (top?.type === 'tool' && !top.mini && (toolOf(top).tip || toolOf(top).tips)) {
    const T = toolOf(top), q = inCard(top, e), far2 = (T.tips ? T.tips(top, top.w, top.h) : [T.tip(top, top.w, top.h)]).map((z) => Math.hypot(z[0] - q[0], z[1] - q[1])), i = far2.indexOf(Math.min(...far2));
    if (far2[i] < 28 * S0) { if (!sel.cards.has(top.id)) select(pick1(top.id)); if (tour?.id === top.id) tour = null; return { move(m) { const n = face(top.id); setCard(top.id, T.swing(n, inCard(n, m), n.w, n.h, 10 * S0, i)); } }; }
  }
  if (top?.type === 'graph' && !top.mini && !top.rev) { const go = onGraph(top, inCard(top, e), S0); if (go) { if (!sel.cards.has(top.id)) select(pick1(top.id)); return go; } }
  const box = some() && !big ? bounds(p, sel) : null, inSel = big ? !!solo : box && holds(solo && solo.type === 'solid' ? plot(c) : box, at, 14 * S0);
  if (inSel && mode === 'turn' && solo?.type === 'solid') {
    let last = at;
    if (c.shape === 'flat' || c.plane) { // a flat shape turns in its own plane, and catches on every 45 degrees
      const m = [c.x + c.w / 2, c.y + HEAD + c.h / 2], way = (p) => Math.atan2(m[1] - p[1], p[0] - m[0]), w0 = leanOf(c), a0 = way(at);
      return { move(e2) { let a = w0 + way(spot(e2)) - a0; const n = Math.round(a / (Math.PI / 4)) * (Math.PI / 4); if (Math.abs(a - n) < 0.05) a = n; setCard(solo.id, lean(a)); } };
    }
    return { move(m) {
      const n = face(solo.id), z = spot(m), dx = z[0] - last[0], dy = z[1] - last[1]; last = z;
      { const t = turned(n, [0, 0, 1], dx * 0.009 * Math.min(1, S)); setCard(solo.id, turned({ ...n, ...t }, basis({ ...n, ...t }).right, dy * 0.009 * Math.min(1, S))); }
    } };
  }
  if (inSel && mode === 'turn' && solo?.rev) { const from = solo.rev.look, S1 = Math.min(1, S); return { move(m, dx, dy) { setCard(solo.id, { rev: { ...card(solo.id).rev, look: [from[0] - dx * 0.009 * S1, clamp(from[1] + dy * 0.009 * S1, -1.5, 1.5)] } }); } }; }
  if (inSel && mode === 'pan' && solo?.type === 'graph') { let last = at; return { move(m) { const n = face(solo.id), z = spot(m); setCard(solo.id, { auto: undefined, view: { ...solo.view, ...card(solo.id).view, cx: n.view.cx - (z[0] - last[0]) / n.view.sx, cy: n.view.cy + (z[1] - last[1]) / n.view.sy } }); last = z; } }; }
  if (big) return mode === 'move' ? { move() {} } : null;
  if (inSel && mode === 'apart' && solo?.shape === 'joined') { // one piece comes off. Let go close by and it goes back on
    const i = pieceAt(c, inCard(c, e), inside); if (i < 0) return { move() {} }; const before = doc, l = takeOff(c, i).map((q) => ({ ...q, id: newId() })), [q] = l; let far = false; letGo([c.id]); setPage({ cards: [...page().cards, ...l.slice(1), q] }); select(pick1(q.id));
    return { move(m, dx, dy) { far = Math.hypot(dx, dy) > 45 / S; setCard(q.id, { x: Math.round(q.x + dx), y: Math.round(q.y + dy) }); }, end() { if (!far) { doc = before; select(pick1(c.id)); } } };
  }
  if (!inSel) { // anything but handwriting can be dragged right away
    c = cardAt(p.cards, at); if (!c || tapped(p, at, 14 * S0).strokes.size) return null;
    select(pick1(c.id));
  }
  const pg = page(), s = sel, lone = single(), b = lone && lone.type !== 'text' && !lone.mini ? plot(lone) : bounds(pg, s), o = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], apply = (m) => { const r = transform(pg, s, m); setPage(r.page); sel = r.sel; };
  if (inSel && mode === 'size') { const d0 = Math.hypot(at[0] - o[0], at[1] - o[1]), least = leastOf(pg, s); return { guide: o, move(m) { const z = spot(m), k = Math.exp((Math.hypot(z[0] - o[0], z[1] - o[1]) - d0) / (Math.max(b[2] - b[0], b[3] - b[1], 160) * 0.75)); apply({ o, k: clamp(k, least, 12) }); } }; }
  if (inSel && mode === 'turn' && solo?.type !== 'graph') { const a0 = Math.atan2(at[1] - o[1], at[0] - o[0]); return { move(m) { const z = spot(m); let turn = Math.atan2(z[1] - o[1], z[0] - o[0]) - a0; const n = Math.round(turn / (Math.PI / 4)) * (Math.PI / 4); if (Math.abs(turn - n) < 0.05) turn = n; apply({ o, turn }); } }; }
  const over = plainGraph(lone) ? hovering(lone.id) : null;
  return { move(m, dx, dy) { apply({ dx, dy }); over?.move(m); if (lone?.type === 'solid') { const z = partner(lone.id); plop = z ? { spots: z.spots } : null; } }, end() { plop = over ? plop : null; if (over?.end()) return; if (lone && !layOn(lone.id)) joinUp(lone.id); } };
}

// ---- turning ink and flat shapes into other things
const VIEWS = [[0.95, 0.36], [0, 0], [0, 1.57]], FACE = [-Math.PI / 2, Math.PI / 2], TILT = [-1.15, 0.5];
/** How far a flat shape is turned in its own plane, counterclockwise. */
const leanOf = (c) => { const { right, up } = basis(c); return Math.atan2(up[0], right[0]); };
const lean = (a) => { const c = Math.cos(a), s = Math.sin(a); return Math.abs(s) < 1e-9 && c > 0 ? { rot: FACE, turn: undefined } : { rot: FACE, turn: [c, -s, 0, s, c, 0] }; };
/** The corners the way they look now, with the turn worked in. */
const asSeen = (c) => { const a = leanOf(c), k = Math.cos(a), s = Math.sin(a); return Math.abs(a) < 1e-9 ? c.pts : c.pts.map(([x, y]) => [x * k - y * s, x * s + y * k]); };
const facing = (c) => Math.abs(basis(c).back[2]) > 0.999;
const viewsOf = (c) => (c.shape === 'flat' ? [FACE, FACE, FACE] : ['fold', 'pull'].includes(c.shape) ? [TILT, [-Math.PI / 2, 0], FACE] : VIEWS);
/** A straight line drawn on a flat shape, in the shape's own units: { stroke, a, b }. */
function lineOn(c) {
  if (c.shape !== 'flat' || !facing(c)) return null;
  c = face(c.id); const { k } = eye(c, c.w, c.h);
  for (const stroke of [...page().strokes].reverse()) {
    if (stroke.k !== c.id || stroke.p.length < 2) continue;
    const p = points(shown(), stroke).map(([x, y]) => [(x - c.x - c.w / 2) / k, (c.y + HEAD + c.h / 2 - y) / k]), a = p[0], b = p[p.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l > 0.3 && p.every((q) => Math.abs((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) / l < 0.12 * l)) return { stroke, a, b };
  }
  return null;
}
function reshape(id, shape) {
  const c0 = card(id), drawn = lineOn(c0), a = c0.shape === 'flat' ? leanOf(c0) : 0, c = a ? { ...c0, pts: asSeen(c0), ...(c0.way !== undefined && { way: c0.way + a }) } : c0, base = { ...(a && { pts: c.pts, way: c.way }), shape, turn: undefined, dims: defaults(shape), rot: shape === 'flat' ? FACE : shape === 'spin' ? VIEWS[0] : TILT, cut: undefined, line: undefined, out: undefined, tints: undefined };
  if (c.shape === shape || tied(c0)) return;
  change(() => {
    if (shape === 'fold') { const l = drawn ? wayOf(c.pts, drawn.a, drawn.b) : { way: c.way || 0, at: c.at ?? 0.5 }; base.way = l.way; base.dims.at = +clamp(l.at, 0.05, 0.95).toFixed(3); }
    if (shape === 'spin') { const i = drawn ? spinLines(c).findIndex((x) => [drawn.a, drawn.b].every((q) => Math.abs(x.e[0] * (q[1] - x.o[1]) - x.e[1] * (q[0] - x.o[0])) < 0.45)) : 0; base.axis = Math.max(0, i); if (i < 0) toast('Spin uses a side or a center line of the shape. Next line shows the others.', 7000); } // the side or center line that was drawn over
    if (shape === 'fold') base.folded = undefined; if (c.shape === 'fold') { base.way = c.way; base.at = c.dims.at; base.folded = true; } // its place is remembered, but the line only shows in Fold
    setCard(id, base); if (drawn && shape !== 'pull') setPage({ strokes: page().strokes.filter((s) => s !== drawn.stroke) });
  });
  if (shape !== 'flat') start(id);
}
/**
 * A sketch becomes a clean shape or solid in the same place, from its lines alone. Returns its id, or null when nothing was recognized.
 * want: 'solid' for solids only. still: the pen stays in hand and nothing gets selected. before: the board to go back to with Undo.
 */
function convert(list, { want, still = false, before = doc } = {}) {
  const of = new Map(list.map((s) => [points(page(), s), s])), q = sketchOf([...of.keys()]); if (!q || (want === 'solid' && !q.solid)) return null;
  const { got, labels, size } = q, gone = q.drawing.map((p) => of.get(p)), rest = q.others.map((l) => l.map((p) => of.get(p))), also = () => { for (const l of rest) convert(l, { want, still: true }); }; let id;
  if (q.solid) {
    id = addShape(got.shape, got.dims, { box: boxOf(q.drawing.flat()), list: gone, swap: true, free: true, still, before }); toast(still ? `${SHAPES[got.shape].name}.` : `${SHAPES[got.shape].name}. Tap a letter on it to give it a size.`, 6000, true);
    refine(id, labels, of, (read) => { const dims = {}, tags = {}, used = [], said = []; for (const r of read) { const z = !r.degrees && sizeFor(got, r, r.at, size); if (!z || z.key in dims || z.key in tags) continue; used.push(r); if (z.tag) { tags[z.key] = z.tag.replace('\\theta', 'θ'); said.push(tags[z.key]); } else { dims[z.key] = z.value; said.push(`${z.key} = ${z.value}`); } } const c = card(id); return { patch: { dims: { ...c.dims, ...dims }, tags: { ...untag(c, ...Object.keys(dims)).tags, ...tags } }, used, said }; });
    also(); return id;
  }
  id = newId(); setPage(swapIn(page(), gone, { id, ...flatModel(got) })); commit(before);
  if (still) toast(`${nameOf(card(id))}.`, 6000, true); else select(pick1(id));
  refine(id, labels, of, (read) => {
    const f = flatLabels(got.pts.map(([x, y]) => [x, -y]), got.round, read, size), was = card(id); if (!f.used.length || was.shape !== 'flat') return null;
    const deg = [...Object.keys(f.angle), ...Object.keys(f.tags).filter((k) => k[0] === 'a')].length > 0, show = { ...was.show, ...(deg && { deg: true }) }, done = (patch, clash) => ({ patch: { show, ...patch }, used: f.used, said: f.said, clash });
    if (f.r) return done({ pts: was.pts.map((z) => z.map((t) => (t * f.r) / Math.hypot(...was.pts[0]))), scaled: true });
    const sized = Object.keys(f.side).length > 0; if (!sized && !Object.keys(f.angle).length) return done({ tags: { ...was.tags, ...f.tags } });
    const p = withSizes(was.pts, f.side, f.angle); return p ? done({ pts: likeDrawn(p, was.pts), ...(sized && { scaled: true }), tags: { ...was.tags, ...unwritten(p, f, sized), ...f.tags } }) : done({ tags: { ...was.tags, ...asWritten(f) } }, true);
  });
  also(); return id;
}
/** The clean card for a flat sketch, where it was drawn. */
function flatModel(got) {
  const { span } = centered(got.pts), u = 4 / span, { pts, move } = centered(got.pts, u), l = got.line?.map(move), w = l && wayOf(pts, ...l);
  return fitTo({ type: 'solid', shape: 'flat', dims: {}, pts, round: got.round, rot: FACE, zoom: 1, show: {}, ...(w && { way: w.way, at: +clamp(w.at, 0.05, 0.95).toFixed(3) }) }, boxOf(got.pts.map(([x, y]) => [x, -y])));
}
/** The same for a solid: turned the way it was drawn, with its proportions. free: sizes that were only drawn stay letters. */
function solidModel(shape, dims, pts, box, free) {
  const slice = shape === 'slice', c = { type: 'solid', shape, dims, show: {}, rot: slice ? [-1.25, 0.22] : VIEWS[0], zoom: 1, w: 460, h: 400 }, pose = poseOf({ shape, dims }, pts, { sizes: free }); if (pose) Object.assign(c, { turn: pose.turn, dims: pose.dims });
  if (free) c.tags = Object.fromEntries(Object.keys(SHAPES[shape].dims).filter((k) => k !== 'n').map((k) => [k, k])); return fitTo(c, box);
}
/** Only what was written shows as a number. Other sides keep a letter, so the picture never gives an answer away. */
function unwritten(p, f, sized) {
  const S = sides(p), L = names(p, f.tags).sides, known = Object.keys(f.side).map((i) => S[i]);
  return { ...(sized && Object.fromEntries(S.flatMap((v, i) => (known.some((k) => Math.abs(k - v) < 1e-6 * k) ? [] : [[`s${i}`, L[i]]])))), ...Object.fromEntries(Object.entries(f.angle).map(([i, v]) => [`a${i}`, `${v}°`])) };
}
/**
 * Reads what is written on a sketch and gives it to the clean drawing. Labels that can't be read or used stay as handwriting.
 * use(read): what the labels change, as { patch, used, said, clash }, or null. clash: the numbers can't be true together.
 */
async function refine(id, labels, of, use) {
  if (!id || !labels.length || !labelReader) return; const read = [], home = doc.cur; reading = id; refresh();
  await new Promise((r) => { const t = setTimeout(r, 150); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); r(); })); }); // the clean drawing shows before the reader starts
  for (const l of labels) { let q = null; const { ink: only, degrees } = degreeOf(l); try { q = await labelReader(only); } catch { break; } if (q) { const b = spread(l.flat().map(([x, y]) => [x, y, x, y])); read.push({ ...q, degrees: degrees || q.degrees, at: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], ink: l.map((p) => of.get(p)) }); } if (doc.cur !== home || !card(id)) { if (reading === id) reading = null; refresh(); return; } }
  if (reading === id) reading = null; refresh();
  const got = read.length ? use(read) : null, left = labels.length - (got?.used.length || 0), rest = left ? ` ${left === 1 ? 'One label' : `${left} labels`} could not be used.` : '';
  if (!got?.used.length) { toast('The labels could not be read, so they were left as they are.', 6000); return; }
  const gone = new Set(got.used.flatMap((r) => r.ink)); change(() => { const c = card(id), { dims, pts } = got.patch; setCard(id, dims || pts ? fitTo({ ...c, ...got.patch }, drawnBox(c)) : got.patch); setPage({ strokes: page().strokes.filter((s) => !gone.has(s)) }); }); stripKey = ''; toast(got.clash ? 'These sizes can\'t go together, so the shape stays as drawn.' : `Labels: ${got.said.join(', ')}.${rest}`, 6000, true);
}
/** Cleans up what is selected. Done by the board itself, without the reader. */
function useShape(list = page().strokes.filter((s) => sel.strokes.has(s))) {
  if (convert(list)) return;
  if (list.length === 1) { const s = list[0], p = points(page(), s), a = p[0], b = p[p.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 20 && p.every((q) => Math.abs((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) / l < 0.12 * l)) { const n = { ...s, p: [s.p[0], s.p[s.p.length - 1]] }; change(() => setPage({ strokes: page().strokes.map((q) => (q === s ? n : q)) })); select({ strokes: new Set([n]), cards: new Set() }); return; } } // a single line becomes straight
  tell('No shape was recognized. Join the ends of the lines, and for a solid draw all the edges you can see.');
}

// ---- shapes noticed while drawing
let fresh = [], guess = null, shaping = false, looking = 0, made = null; // fresh: strokes drawn lately, { s, t, shaping }. guess: what the button offers. made: what the shape pen just made, in case more is drawn on it
const guessBox = el('div', { id: 'guess', hidden: true }); app.append(guessBox);
const noGuess = () => { clearTimeout(looking); guess = null; guessBox.hidden = true; };
/** After each stroke: if nothing more is drawn for a moment, see whether the last strokes are a shape. */
function drawn(s) { const now = performance.now(); if (fresh.length && now - fresh[fresh.length - 1].t > 60000) fresh = []; fresh = [...fresh.slice(-39), { s, t: now, shaping }]; clearTimeout(looking); looking = setTimeout(notice, shaping ? 1000 : 700); }
/** Is this stroke on its graph or model, and not only in the empty margin around a model? */
function onDrawing(s) { const c = card(s.k); if (c?.type !== 'solid') return true; const a = drawnBox(c), b = inkBox(points(page(), s), s.w); return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]; }
function notice() {
  if (stroke || held || prefs.tool !== 'pen' || laser || knife) return; const all = new Set(page().strokes), auto = shaping, list = fresh.filter((q) => all.has(q.s) && q.shaping === auto && (auto || !q.s.k || !onDrawing(q.s))).map((q) => q.s); if (!list.length) return;
  if (auto && made && card(made.id) === made.card && more2(list)) return;
  const at = list.map((s) => points(page(), s)), q = pausedSketch(at, ((auto ? 50 : 130) * base()) / S, auto); if (!q) return; const own = new Set([...q.drawing, ...q.labels.flat()]), mine = list.filter((_, i) => own.has(at[i])), name = q.solid ? SHAPES[q.got.shape].name : nameOf({ shape: 'flat', pts: tidyPts(q.got), round: q.got.round }).replace(/^.*triangle$/, 'Triangle');
  if (auto) { const pts = new Map(mine.map((s) => [s, points(page(), s)])), id = convert(mine, { still: true }); if (id) made = { id, card: card(id), solid: q.solid, shape: q.got.shape, list: mine.map((s) => free(s, pts.get(s))) }; fresh = []; return; }
  guess = { list: mine }; guessBox.replaceChildren(btn(name, () => { const g = guess; noGuess(); fresh = []; if (g) convert(g.list, { still: true }); })); placeGuess();
}
const tidyPts = (got) => centered(got.pts, 4 / centered(got.pts).span).pts, free = ({ k: _, ...s }, pts) => ({ ...s, p: pts.map((z) => [...fromPage(null, z), z[2]]) });
/** The shape pen drew more on what it just made: the rest of a solid, or labels. The two sketches are read as one. */
function more2(list) {
  const extra = list.map((s) => free(s, points(page(), s))), old = made.list.filter((s) => !page().strokes.some((q) => q.p === s.p)), whole = [...made.list, ...extra], q = sketchOf(whole.map((s) => s.p)); // labels that were left on the board are not put back twice
  const b = bounds(page(), { strokes: new Set(list), cards: new Set() }), c = core(made.card), m = 60 / S; if (b[0] > c[2] + m || b[2] < c[0] - m || b[1] > c[3] + m || b[3] < c[1] - m) return false;
  if (!q || q.others.length || !extra.some((s) => q.drawing.includes(s.p) || q.labels.some((l) => l.includes(s.p))) || (q.solid && !(made.list.some((s) => q.drawing.includes(s.p)) && extra.some((s) => q.drawing.includes(s.p))))) return false; // a new shape beside the last one is a shape of its own
  if (!(q.solid ? !made.solid || q.got.shape !== made.shape : !made.solid) || (!q.solid && !(q.labels.length && labelReader))) return false;
  const before = doc, out = new Set(list), kept = new Set(made.list.map((s) => s.p)), pg = page(); setPage({ cards: pg.cards.filter((z) => z.id !== made.id), strokes: [...pg.strokes.filter((s) => !out.has(s) && !kept.has(s.p)), ...whole] });
  const id = convert(whole, { still: true, before }); if (!id) { doc = before; return false; } made = { id, card: card(id), solid: q.solid, shape: q.got.shape, list: whole }; fresh = []; refresh(); return true;
}
/** The button sits beside the sketch, near its lower right corner. */
function placeGuess() {
  if (!guess) return; const all = new Set(page().strokes); if (prefs.tool !== 'pen' || big || !guess.list.every((s) => all.has(s))) { noGuess(); return; }
  guessBox.hidden = false; const b = bounds(page(), { strokes: new Set(guess.list), cards: new Set() }), [, y0] = scr(b), [x1, y1] = scr(b.slice(2)), [x0] = scr(b), w = guessBox.offsetWidth, h = guessBox.offsetHeight, W = app.clientWidth, H = app.clientHeight, bars = [$('dial'), $('pagebar')].map((q) => q.getBoundingClientRect());
  const spots = [[x1 + 14, y1 - h], [x1 + 14, y0], [x0 - w - 14, y1 - h], [(x0 + x1 - w) / 2, y1 + 14], [(x0 + x1 - w) / 2, y0 - h - 14]], ok = ([x, y]) => x >= 8 && y >= 8 && x + w <= W - 8 && y + h <= H - 8 && !bars.some((r) => x < r.right + 6 && x + w > r.left - 6 && y < r.bottom + 6 && y + h > r.top - 6), [x, y] = spots.find(ok) || [clamp(x1 + 14, 8, W - w - 8), clamp(y1 - h, 8, H - h - 8)];
  guessBox.style.left = `${x}px`; guessBox.style.top = `${y}px`;
}

// ---- the tools for a selection: a slim bar next to it, or a dial of their own
let stripKey = '', rows = {}, toggles = {}, painting = false, busy = false;
const isPlate = (c) => c?.shape === 'flat' && facing(c);
const DEG = ['tilt', 'side', 'turn', 'angle'];
const recolor = (k) => { change(() => { const strokes = new Set(), list = page().strokes.map((s) => { if (!sel.strokes.has(s)) return s; const n = { ...s, c: k }; strokes.add(n); return n; }); setPage({ strokes: list, cards: page().cards.map((c) => (sel.cards.has(c.id) && c.type === 'text' ? { ...c, c: k } : c)) }); sel = { ...sel, strokes }; }); painting = false; stripKey = ''; refresh(); };
const drop = () => { change(() => setPage(remove(page(), sel))); if (editing && !card(editing)) closeEq(); };
const twin = () => change(() => { const r = copy(page(), sel, newId); setPage(r.page); sel = r.sel; });

function setMode(m) { mode = mode === m && !big ? 'move' : m; stripKey = ''; refresh(); }
/** Switching Angles on again shows all of them, not only the written ones, unless what was written can't be true. */
const trueAngles = (c) => { const A = c.tags && c.pts && angles(c.pts), l = Object.entries(c.tags || {}).filter(([k, v]) => k[0] === 'a' && /^\d/.test(v)); return l.length && l.every(([k, v]) => Math.abs(A[k[1]] - parseFloat(v)) < 0.1) ? { tags: Object.fromEntries(Object.entries(c.tags).filter(([k]) => !l.some(([z]) => z === k))) } : {}; };
/** Two lists: the tools that always show, and the ones behind the three dots. */
function toolsFor(c) {
  const main = [], extra = [], acts = [], id = c?.id, inkOnly = !sel.cards.size, bar = () => main.push(null);
  const M = (m, pic, name, list = main) => list.push(ibtn(pic, name, () => setMode(m), { 'aria-pressed': String(mode === m) }));
  const flip = (k, pic, name, list = main) => { toggles[k] = ibtn(pic, name, () => change(() => setCard(id, { show: { ...card(id).show, [k]: !on(card(id), k) }, ...(k === 'deg' && !on(card(id), k) && trueAngles(card(id))) }))); list.push(toggles[k]); };
  const add = (pic, name, fn, props, list = main) => list.push(ibtn(pic, name, fn, props)), later = (pic, name, fn, props) => add(pic, name, fn, props, extra), act = (pic, name, fn, props) => add(pic, name, fn, props, acts);
  if (inkOnly) {
    if (inkReader) { add('graph', 'Graph', () => useInk('graph')); add('text', 'Text', () => useInk('text')); add('solid', '3D', () => useInk('solid')); }
    add('shape', 'Shape: clean up a sketch', () => useShape()); bar();
  }
  if (c && !bare(c)) {
    if (!big && c.type !== 'solid') M('move', 'move', 'Move'); if (c.type === 'graph') { if (c.rev) M('turn', 'turn', 'Rotate'); M('pan', 'pan', 'Pan the graph'); }
    if (c.type === 'solid') add('act', 'Interact', () => interact(true)); if (c.of !== undefined) add('unlink', 'Unlink', () => unlink(id)); if (c.shape === 'joined' && !big) M('apart', 'apart', 'Pull a piece off'); if (c.type === 'solid' && !big && c.of === undefined && cutDone(c)) add('split', 'Split into two', () => splitUp(id)); if (c.type === 'solid' && !big && (pulling || cutDone(c) || c.out?.length)) add('pullout', 'Drag a piece out', () => { pulling = !pulling; stripKey = ''; refresh(); }, { 'aria-pressed': String(pulling) }); if (c.type === 'solid' && solutions(c).length) add('solve', 'Solve', toggleSolve, { 'aria-pressed': String(solving) }); bar();
  }
  if (c?.type === 'graph' && (c.flat || c.area)) {
    const R = c.rev?.axis, A = (axis, pic, name, lit = R === axis) => add(pic, name, () => spinOn(id, axis), { 'aria-pressed': String(lit) });
    A('x', 'axisx', 'Spin around the x-axis'); A('y', 'axisy', 'Spin around the y-axis'); if (R === 'v') A('h', 'axisl', 'Use a line y = instead', true); else if (R === 'h') A(null, 'axisl', 'Lay it flat', true); else A('v', 'axisl', 'Spin around another line');
    if (c.area) add('slices', 'Slices', () => { change(() => setCard(id, { area: { ...card(id).area, n: card(id).area.n ? 0 : 6 } })); stripKey = ''; refresh(); }, { 'aria-pressed': String(!!c.area.n) }); if (c.flat && !c.rev) flip('corners', 'corners', 'Corner coordinates'); bar();
  }
  if (c?.type === 'graph' && !c.rev) {
    const kinds = solution(c).all.eqs.map((q) => q.kind);
    if (kinds.length) flip('asym', 'asym', 'Asymptotes'); if (kinds.includes('fn')) flip('holes', 'holes', 'Holes'); if (kinds.some((q) => q !== 'fn')) flip('points', 'points', 'Key points'); if (kinds.length) flip('ints', 'ints', 'Intercepts'); bar();
    add('edit', 'Edit the equation', () => edit(id)); if (kinds.length) add('more2', 'Add a curve', () => edit(id, true)); if (c.was && !big) add('separate', 'Separate the graphs', () => separate(id));
    if (c.end || (active(prefs).includes('end') && termOf(c))) add('ends', 'End behavior', () => toggleEnd(id), { 'aria-pressed': String(!!c.end) });
    if (c.area || (active(prefs).includes('region') && areaOf(c))) add('region', 'Region under the curve', () => toggleArea(id), { 'aria-pressed': String(!!c.area) });
    later('win', 'Window', () => windowBox(id)); later('zoomin', 'Zoom in', () => zoom(id, 1.25)); later('zoomout', 'Zoom out', () => zoom(id, 0.8));
  }
  if (c?.type === 'tool') {
    const T = toolOf(c); for (const [k, q] of Object.entries(T.kinds || {})) add(q.icon, q.name, () => { tour = null; const { kind, dims, t, eq: text } = T.start(k); change(() => setCard(id, { kind, dims, t, ...(text && { eq: text }), show: { ...card(id).show, answer: false } })); }, { 'aria-pressed': String(c.kind === k) });
    if (T.cases) { for (const [k, [pic, name]] of Object.entries(T.cases(c))) add(pic, name, () => { tour = null; const now = card(id); change(() => setCard(id, { dims: { ...now.dims, a: T.cases(now)[k][2] }, t: 0, show: { ...now.show, answer: false } })); stripKey = ''; playTool(id); }, { 'aria-pressed': String(T.caseOf(c) === k) }); bar(); }
    if (T.typed) add('edit', 'Type your own', () => edit(id)); if (T.kinds) bar(); for (const [k, [pic, name]] of Object.entries(T.toggles || {})) flip(k, pic, name);
  }
  if (!c && !big && !sel.strokes.size && sel.cards.size > 1 && [...sel.cards].every((q) => plainGraph(card(q)))) { add('combine', 'Combine the graphs', () => { const [a, ...l] = [...sel.cards]; let ok = true; change(() => { for (const q of l) ok = ok && combine(card(a), card(q)); }); if (ok) { select(pick1(a)); reveal(a); } }); bar(); }
  if (c?.type === 'solid') {
    if (c.shape === 'slice') { flip('name', 'name', 'Name the curve'); for (const [name, tilt] of [['Flat', 0], ['Less steep', -1], ['Parallel', 1], ['Steeper', 90]]) act('slice', `Cut: ${name}`, () => change(() => { const D = card(id).dims; setCard(id, { dims: { ...D, d: D.d || 1.2, tilt: tilt === 1 ? D.side : tilt < 0 ? Math.max(5, D.side - 35) : tilt } }); })); } else {
      if (c.pts) { for (const [k, pic, name] of [['flat', 'shape', 'Flat'], ['spin', 'spin', 'Spin'], ['fold', 'fold', 'Fold'], ['pull', 'pull', 'Pull up']]) act(pic, name, () => reshape(id, k), { 'aria-pressed': String(c.shape === k) }); }
      if (isPlate(c)) { act('cut', 'Slice', () => toggleCut(id), { 'aria-pressed': String(!!c.line) }); act('half', 'Cut in half', () => halve(id)); if (cutDone(c)) { act('fill', 'Fill a part', () => { filling = filling === 'part' ? null : 'part'; stripKey = ''; refresh(); }, { 'aria-pressed': String(filling === 'part') }); act('split', 'Split into two', () => splitUp(id)); } if (c.sec || c.face !== undefined || c.round === 'arc') flip('name', 'name', c.face !== undefined ? 'Name the face' : c.sec ? 'Name the cut' : 'Name the shape'); }
      if (c.shape === 'flat') { if (!c.round) { flip('corners', 'corners', 'Corner letters'); flip('sides', 'dims', 'Side lengths'); flip('deg', 'angle', 'Angles'); } else if (c.round === true || (c.round === 'arc' && c.scaled && circleOf(c.pts))) flip('sides', 'dims', 'Radius'); }
      if (c.shape === 'spin' && spinLines(c).length > 1) act('axis', 'Spin around the next line', () => { const q = card(id); change(() => { setCard(id, { axis: ((q.axis || 0) + 1) % spinLines(q).length, ...uncut(q) }); }); start(id); });
      if (c.shape === 'fold') act('axis', 'Fold along the next line', () => change(() => { const q = card(id), W = [0, Math.PI / 4, Math.PI / 2, -Math.PI / 4], i = W.findIndex((v) => Math.abs(v - (q.way || 0)) < 1e-6); setCard(id, { way: W[(i + 1) % 4] }); }));
      if (c.shape === 'net') { act('net', 'Fold it up', () => unfold(id), { 'aria-pressed': 'true' }); act('play', 'Play', () => start(id)); act('view', 'Straighten', () => change(() => setCard(id, turnedFor(card(id))))); }
      if (c.pts && c.shape !== 'flat') act('play', 'Play', () => start(id));
      if (unfolds(c)) act('net', 'Unfold', () => unfold(id));
      if (solutions(c).length) act('solve', 'Solve', toggleSolve, { 'aria-pressed': String(solving) });
      if (standard(c)) { act('cut', 'Slice', () => toggleCut(id), { 'aria-pressed': String(!!c.cut) }); act('half', 'Cut in half', () => halve(id)); if (cutDone(c)) act('split', 'Split into two', () => splitUp(id)); for (const [k, pic, name] of [...(c.cut?.length === 3 ? [['part', 'fill', 'Fill a part']] : []), ...(standard(c).shape === 'sphere' ? [] : [['face', 'face', 'Fill a face']])]) act(pic, name, () => { filling = filling === k ? null : k; marks = []; stripKey = ''; refresh(); }, { 'aria-pressed': String(filling === k) }); }
      if (c.cut?.length === 3) flip('name', 'name', 'Name the cut');
      if ((!c.pts && c.shape !== 'joined' && c.shape !== 'net' && (c.shape !== 'part' || c.of === undefined)) || (c.scaled && ['spin', 'pull'].includes(c.shape))) flip('dims', 'dims', 'Measurements', c.pts ? extra : main);
    }
    if (c.shape !== 'flat' && c.shape !== 'fold' && c.shape !== 'net' && !c.plane) { flip('axes', 'axes3', '3D axes'); if (c.show?.axes) flip('coords', 'coords', 'Coordinates'); }
    if (c.shape !== 'net' && (c.shape !== 'flat' || c.turn || Math.abs(c.rot[0] - FACE[0]) + Math.abs(c.rot[1] - FACE[1]) > 0.01)) act('view', c.shape === 'flat' ? 'Straighten' : 'Next view: angled, front, top', () => change(() => { const q = card(id), V = viewsOf(q), i = q.turn ? -1 : V.findIndex((r) => r.every((x, j) => Math.abs(x - q.rot[j]) < 1e-6)); setCard(id, { rot: V[(i + 1) % 3], turn: undefined }); }));
  }
  if (c?.type === 'text') { // typed math can do what handwriting can. Nothing has to be read
    const [eqs, solid] = mathIn(c.text); if (eqs) add('graph', 'Graph', () => { openEq(eqs, { box: area(c), list: [] }); if (preview()) $('eqform').requestSubmit(); }); if (solid) add('solid', '3D', () => (solid.pts ? addFlat(solid, area(c)) : addShape(solid.shape, solid.dims, { box: area(c) }))); if (eqs || solid) bar();
    const steps = c.text.split('\n').map((l) => l.replace(/\$/g, '').trim()).filter(Boolean); if (steps.length > 1 && steps.filter((l) => /[=^+\-*/()]|\d/.test(l)).length > 1) add('steps', 'Check the steps', () => { const { bad, unsure } = check(steps); toast(bad ? `Line ${bad} doesn't follow from the line above it.` : unsure.length === steps.length - 1 ? 'These lines could not be compared.' : unsure.length ? `No mistake found, but line ${unsure.join(' and ')} could not be compared.` : 'Every line follows from the one above it.', 8000); });
    add('edit', 'Edit', () => editText(id));
  }
  if (c?.type === 'cover') add('cover', c.open ? 'Cover' : 'Show what is under it', () => { change(() => setCard(id, { open: card(id).open ? undefined : true })); stripKey = ''; refresh(); });
  if (inkOnly || c?.type === 'text' || !c) add('color', 'Color', () => { painting = !painting; refresh(); }, { 'aria-expanded': String(painting) });
  if (c && !bare(c)) { bar(); if (big) add('normal', 'Normal size', () => expand(null)); else { add('expand', 'Expand', () => expand(id)); add('mini', 'Minimize', () => { change(() => setCard(id, { mini: true })); select(nothing()); }); } }
  if (!big) add('trash', 'Delete', drop);
  if (!big) M('size', 'size', 'Resize from the center', extra);
  if (!c || c.type === 'text') { if (inkOnly) M('turn', 'turn', 'Rotate', extra); }
  if (!big) later('copy', 'Copy', twin); if (!big && c?.type !== 'cover') later('cover', 'Cover', () => { const b = bounds(page(), sel), n = { id: newId(), type: 'cover', x: b[0] - 10, y: b[1] - 10, w: b[2] - b[0] + 20, h: b[3] - b[1] + 20 }; change(() => setPage({ cards: [...page().cards, n] })); select(pick1(n.id)); toast('Tap the cover to show what is under it.', 5000); }); if (!big) later('photo', 'Save as a picture', () => snapshot());
  if (!prefs.bar.free) later('dial', 'Make this a dial', () => { Object.assign(prefs.bar, { free: true, dock: null, x: 0.5, y: 0.8 }); savePrefs(); more = false; stripKey = ''; refresh(); }); else later('follow', 'Keep next to the selection', () => { prefs.bar.free = false; savePrefs(); more = false; stripKey = ''; refresh(); });
  return [main, extra, acts];
}
/** What a text card can become: [its equations, its solid or flat shape], each null when there is none. */
function mathIn(text) {
  let eqs = equations(text).slice(0, 5).join('; ') || null, solid = null; const plain = text.replace(/\$/g, '').trim();
  if (!plain.includes('\n')) try { solid = readShape(plain); } catch { /* not a solid */ }
  if (!eqs && !solid && !text.includes('$') && plain.includes('=')) eqs = plain.split(/[\n;]/).map((l) => l.trim()).filter((l) => { try { return l && (readCurve(l) || readAll(l)); } catch { return false; } }).slice(0, 5).join('; ') || null;
  if (!eqs && !solid && /^\$[^$\n]+\$$/.test(text.trim())) eqs = plain; if (eqs) try { if (!readCurve(eqs)) readAll(eqs); } catch { eqs = null; }
  return [eqs, solid];
}
// ---- Solve: a list of what can be found. Each answer stays hidden until its name is tapped, and then it is drawn on the shape too
function toggleSolve() { solving = !solving; stripKey = ''; refresh(); }
function fillSolve(c) {
  const box = $('solve'), list = solving && c?.type === 'solid' ? solutions(c) : []; box.hidden = !list.length; if (!list.length) return; const top = box.scrollTop;
  box.replaceChildren(...list.map((q) => { const lit = !!c.solved?.includes(q.k), b = btn(q.name, () => { const was = card(c.id).solved || [], l = lit ? was.filter((k) => k !== q.k) : [...was, q.k]; change(() => setCard(c.id, { solved: l.length ? l : undefined })); }, { 'aria-pressed': String(lit) }); if (lit) { const v = el('span'); v.innerHTML = tex(paint(valueTex(q.v), huesFor(c, theme(), c.shape === 'flat' && !c.round ? names(c.pts, c.tags).sides : []))); b.append(v); } return b; })); box.scrollTop = top; box.of = c;
}
/** Beside the shape, on the side with more room. */
function placeSolve(c) {
  const box = $('solve'); if (box.hidden) return; const b = big ? null : core(face(c.id)), W = app.clientWidth, H = app.clientHeight, w = box.offsetWidth, h = box.offsetHeight, [x0, y0] = b ? scr(b) : [W, 0], [x1, y1] = b ? scr(b.slice(2)) : [W, H], right = W - x1 >= w + 30, left = x0 >= w + 30;
  const x = right ? x1 + 18 : left ? x0 - w - 18 : (W - w) / 2, y = right || left ? (y0 + y1 - h) / 2 : y0 > H - y1 ? 8 : H - h - 120; box.style.left = `${clamp(x, 8, Math.max(8, W - w - 8))}px`; box.style.top = `${clamp(y, 8, Math.max(8, H - h - 8))}px`;
}
const uncut = (q) => (q.cut || q.out ? { cut: undefined, out: undefined, tints: undefined } : {});
const stripTools = dock($('strip'), prefs.bar, { save: savePrefs, moved: () => {} });
function showTools() {
  const strip = $('strip'), c = single(), hide = !some() || prefs.tool !== 'select' || !$('eqbox').hidden;
  if (hide) { placeFrame(); $('say').hidden = true; strip.hidden = true; $('knobs').hidden = true; $('solve').hidden = true; if (!some()) stripKey = ''; return; }
  const inkOnly = !sel.cards.size, key = [c ? c.id + (c.eq || c.shape || c.type) + (c.cut ? c.cut.length : '') + (c.line ? `line${c.line.length}` : '') + (c.of !== undefined ? 'tied' : '') + (c.was ? 'was' : '') + (c.mini || '') + (c.scaled || '') + (c.end ? 'end' : '') + (c.type === 'graph' && `${!!termOf(c)}${!!c.flat}${c.rev?.axis}${!!c.area}${!!c.area?.n}`) + (c.kind || '') + (toolOf(c)?.caseOf ? toolOf(c).caseOf(c) + (c.dims.angle >= 90) : '') + !!c.show?.axes : inkOnly ? 'ink' : [...sel.cards].join(), !!inkReader, painting, active(prefs), mode, more, big, knob, acting, filling, pulling, solving, !!c?.out, marks, c?.shape === 'flat' && [isRegular(c.pts), isPara(c.pts), c.pts.length], c?.type === 'text' && c.text, c?.open, prefs.explain, prefs.bar.free, job ? job.say : heard, !!offer].join('|');
  if (key !== stripKey) {
    stripKey = key; rows = {}; toggles = {};
    let [main, extra, acts = []] = c?.mini ? [[ibtn('normal', 'Normal size', () => { const id = c.id; change(() => { setCard(id, { mini: undefined }); settle(id); }); stripKey = ''; refresh(); }), ibtn('expand', 'Expand', () => expand(c.id)), ibtn('trash', 'Delete', drop)], []] : toolsFor(c);
    if (acting) { main = [ibtn('done', 'Done', () => interact(false), { className: 'main' }), null, ...acts]; extra = []; }
    const dots = extra.length ? ibtn('more', more ? 'Fewer tools' : 'More tools', () => { more = !more; stripKey = ''; refresh(); }, { 'aria-expanded': String(more) }) : null;
    if (prefs.bar.free) stripTools.fill([...(more ? extra : main).filter(Boolean), ...(dots ? [dots] : [])]);
    else { strip.className = 'tools'; strip.replaceChildren(el('div', { className: 'row' }, ...[...main, dots].filter((q, i, a) => q !== null || (i && i < a.length - 1 && a[i - 1] !== null)).map((q) => q || el('hr')))); const row = more ? extra : []; if (row.length) strip.append(el('div', { className: 'row' }, ...row)); }
    const say = $('say'), wait = pulling && !acting ? 'Drag a piece out.' : filling === 'face' ? (standard(c) && cornersOf(standard(c)).length > 2 ? 'Tap the corners of a face.' : 'Tap a face.') : filling ? 'Tap a part.' : acting && c?.cut && c.cut.length < 3 ? `Tap ${['three points', 'two more points', 'one more point'][c.cut.length]}.` : acting && c?.line && c.line.length < 2 ? 'Draw a line across.' : '', line = job ? job.say : heard || wait;
    say.hidden = !line && !painting; say.replaceChildren(...(painting ? INKS.map((k) => { const q = btn('', () => recolor(k), { className: 'swatch', 'aria-label': inkName(k), 'data-tip': inkName(k) }); q.style.setProperty('--c', theme()[k]); return q; }) : []), ...(line ? [job ? el('span', { className: 'dots', role: 'img', 'aria-label': line }, el('i'), el('i'), el('i')) : el('span', {}, line), ...(job ? [ibtn('close', 'Stop reading', () => { stopReading(); refresh(); })] : heard && offer ? [btn(...offer)] : [])] : []));
    buildKnobs(c);
  }
  if (c) for (const [k, q] of Object.entries(toggles)) q.setAttribute('aria-pressed', on(c, k));
  placeFrame(); strip.hidden = false; $('knobs').hidden = !$('knobs').children.length; if (big) { placeStrip(c); placeKnobs(c); } else { placeKnobs(c); placeStrip(c); }
  if ($('solve').of !== c || $('solve').hidden === solving) fillSolve(c); placeSolve(c);
}
let beside = false; // the sliders stand next to the thing, not under it
let others = [], kept = null; // kept: where the bar is, for as long as the same thing stays in the same place
/** The bar goes under the selection when it can, and otherwise wherever it covers the least. */
function placeStrip(c) {
  const strip = $('strip'), say = $('say'), W = app.clientWidth, H = app.clientHeight, knobs = $('knobs');
  if (prefs.bar.free) stripTools.place(); else {
    const second = strip.children[1]; if (second) second.style.maxWidth = `${strip.firstChild.offsetWidth}px`; // the bar never gets wider
    const w = strip.offsetWidth, full = strip.offsetHeight, h = full - (second?.offsetHeight || 0), fc = c && face(c.id), b0 = big ? [cam[0], cam[1], cam[0] + W / S, cam[1] + H / S] : c ? core(fc) : bounds(page(), sel), [x0, y0] = scr(b0), [x1, y1] = scr(b0.slice(2)), extra = (c && !c.mini ? note(c) * S : 0) + (knobs.hidden || beside ? 0 : knobs.offsetHeight + 12);
    const mx = (x0 + x1 - w) / 2, my = (y0 + y1 - h) / 2, spots = big ? [[mx, lowest(mx, w) - h]] : [[mx, y1 + extra + 12], [mx, y0 - h - 14 - (c?.type === 'graph' ? 0 : 6)], [x1 + 14, my], [x0 - w - 14, my], [mx, H - h - 60], [mx, H - h - 10], [mx, 10], [W, my], [10, H - h - 60], [x0, y1 + extra + 12], [x1 - w, y1 + extra + 12]];
    if (!busy) { const p = page(), at = (r) => [...scr(r), ...scr(r.slice(2))]; others = big ? [] : [...p.cards.filter((q) => !sel.cards.has(q.id)).map((q) => at(core(q))), ...p.strokes.filter((q) => !sel.strokes.has(q) && !sel.cards.has(q.k) && !q.k).map((q) => at(inkBox(points(p, q), q.w)))]; }
    const own = [x0 - 6, y0 - 6, x1 + 6, y1 + extra + 6], over = ([x, y], r) => Math.max(0, Math.min(x + w, r[2]) - Math.max(x, r[0])) * Math.max(0, Math.min(y + h, r[3]) - Math.max(y, r[1])), hard = [$('dial'), $('pagebar'), ...($('solve').hidden ? [] : [$('solve')]), ...(beside && !knobs.hidden ? [knobs] : [])].map((q) => q.getBoundingClientRect()).map((q) => [q.left - 4, q.top - 4, q.right + 4, q.bottom + 4]);
    let best = null, cost = Infinity, at = 0; const here = [[...sel.cards].join(), sel.strokes.size, big, W, H, ...own.map(Math.round), w, beside, $('dial').style.left, $('dial').style.top].join();
    if (kept?.here === here) best = kept.best; else spots.map(([x, y]) => [clamp(x, 8, Math.max(8, W - w - 8)), clamp(y, 8, Math.max(8, H - h - 8))]).forEach((q, i) => { const away = Math.hypot(Math.max(own[0] - q[0] - w, 0, q[0] - own[2]), Math.max(own[1] - q[1] - h, 0, q[1] - own[3])), v = i * 300 + away * 120 + (big ? 0 : over(q, own) * 1.4) + others.reduce((t, r) => t + over(q, r), 0) + hard.reduce((t, r) => t + over(q, r) * 9, 0); if (v < cost) { cost = v; best = q; at = i; } });
    if (kept?.here !== here) kept = { here, best, up: best[1] + h <= own[1] + 6 && at !== 0 };
    // the first row stays where it is. More tools open below it, or above it when there is no room
    const up = second && best[1] - full + h >= 8 && (kept.up || big || best[1] + full > H - 8); strip.classList.toggle('above', !!up); strip.style.left = `${best[0]}px`; strip.style.top = `${Math.max(8, up ? best[1] - full + h : best[1])}px`;
  }
  if (!say.hidden) { const r = strip.getBoundingClientRect(), w = say.offsetWidth, h = say.offsetHeight; say.style.left = `${clamp((r.left + r.right - w) / 2, 8, Math.max(8, W - w - 8))}px`; say.style.top = `${r.bottom + h + 8 < H ? r.bottom + 6 : r.top - h - 6}px`; }
}

// Sliders with names that start with @ belong to the region or the line on a graph, not to a letter in its equation.
const valueOf = (c, k) => (k === '@at' ? c.rev?.at ?? 0 : k[0] === '@' ? c.area?.[k[1]] ?? 0 : c[field(c)][k]);
const withValue = (c, k, x) => { if (k === '@at') return { rev: { ...c.rev, at: x } }; if (k[0] === '@') { const A = { ...c.area, [k[1]]: x }; if (k !== '@n' && A.b <= A.a) { if (k === '@a') A.b = +(A.a + 0.1).toFixed(6); else A.a = +(A.b - 0.1).toFixed(6); } return { area: A }; } return { [field(c)]: { ...c[field(c)], [k]: x } }; };
const graphKnobs = (c) => [...(c.rev && 'vh'.includes(c.rev.axis) ? [['@at', [c.rev.axis === 'v' ? 'x' : 'y', 2, -10, 10, 0.5]]] : []), ...(c.area ? [['@a', ['\\text{from}', 0, -10, 10, 0.1]], ['@b', ['\\text{to}', 4, -10, 10, 0.1]], ...(c.area.n ? [['@n', ['\\text{slices}', 6, 1, 60, 1]]] : [])] : [])];
/** A written letter gives way once its line gets a number, and so do numbers that couldn't be true. */
/** Gives one size or letter of a card a value, and lets everything that depends on it follow. */
const setValue = (id, k, x) => { const c = card(id), v = +(+x).toFixed(6), next = { ...c[field(c)], [k]: v }; play = null; setCard(id, { ...withValue(c, k, v), ...untag(c, k), ...(c.type === 'solid' && (c.cut || c.out) && stretch(c, next)) }); if (c.shape === 'net') setCard(id, turnedFor(card(id))); if (c.end) { const n = card(id); setCard(id, far.again(n, termOf(n))); } else if (c.rev) fitSpin(id); else if (c.auto) { const n = card(id); setCard(id, { view: holdBoth(n.view, fitAll(solution(n).sols, n.w, n.h), n.w, n.h) }); } if (toolOf(c)?.follow) setCard(id, { dims: toolOf(c).follow(c.dims, card(id).dims, k) }); if (toolOf(c)?.fix) setCard(id, { dims: toolOf(c).fix(card(id), k) }); };
const untag = (c, ...keys) => (c.tags ? { tags: Object.fromEntries(Object.entries(c.tags).filter(([k, v]) => !keys.includes(k) && !/^\d/.test(v))) } : {});
// ---- sliders, just under the bottom corner of the graph or model
function slider(id, k, [name, , lo, hi, st]) {
  const said = k[0] === '@' ? name.replace(/\\text\{|\}/g, '') : k;
  const r = el('input', { type: 'range', min: lo, max: hi, step: st, 'aria-label': said }), n = el('input', { type: 'text', inputMode: 'decimal', className: 'num', 'aria-label': `${said} value` });
  const solid = card(id).type !== 'graph', strict = card(id).type === 'tool' || k === '@n' || k === 'n' || k === 'at' || k === 'open' || DEG.includes(k) || (k === 'd' && solid);
  let base = null;
  const put = (x) => setValue(id, k, x);
  r.addEventListener('input', () => { base ||= doc; const T = toolOf(card(id)); put(T?.catches ? T.catches(card(id), k, +r.value) : r.value); refresh(); });
  r.addEventListener('change', () => { const b = base; base = null; if (b) commit(b); });
  n.addEventListener('change', () => {
    let x = Number(n.value.replace('−', '-').replace('°', ''));
    if (n.value.trim() === '' || !Number.isFinite(x) || Math.abs(x) > 1e6 || (solid && !strict && !(x > 0 && x <= 1000))) { toast(solid ? 'Type a number greater than 0.' : 'Type a number.'); refresh(); return; }
    if (strict) { x = clamp(x, lo, hi); if (k === 'n' || k === '@n') x = Math.round(x); }
    if (x === valueOf(card(id), k)) { refresh(); return; }
    change(() => put(x)); refresh();
  });
  n.addEventListener('keydown', (e) => e.key === 'Enter' && n.blur());
  n.addEventListener('input', () => { n.typed = true; }); n.addEventListener('blur', () => { numPad(null); if (n.typed) { n.typed = false; n.dispatchEvent(new Event('change')); } }); penOpens(n, () => numPad(n));
  const keys = ibtn('keys', 'Keypad', () => numPad(n), { className: 'kb' }); keys.addEventListener('pointerdown', (e) => e.preventDefault()); // shows while the number is being typed
  const label = el('span', { className: 'name' }); label.innerHTML = tex(name); { const q = card(id), c = q.type !== 'tool' && k[0] !== '@' && huesFor(q, theme())[q.type === 'solid' ? letterOf(q, k) : k]; if (c) { label.style.color = r.style.accentColor = c; if (q.type === 'solid') label.innerHTML = tex(letterOf(q, k)); } }
  rows[k] = { r, n, lo, hi, strict };
  return el('div', { className: 'slide' }, label, r, n, keys);
}
/** The number keys, next to the number they type. */
let numbers = null;
function numPad(n) {
  const p = $('numpad'); numbers = n; p.hidden = !n; if (!n) return;
  if (!p.firstChild) p.append(keypad('num', () => numbers, () => numbers?.blur()));
  if (document.activeElement !== n) setTimeout(() => { if (numbers === n) { n.focus(); n.select(); } });
  const r = n.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight, W = app.clientWidth, H = app.clientHeight, k = $('knobs').getBoundingClientRect();
  p.style.left = `${k.right + 8 + w < W ? k.right + 8 : clamp(r.right - w, 8, W - w - 8)}px`; p.style.top = `${k.right + 8 + w < W ? clamp(r.top - h / 2, 8, H - h - 8) : r.top - h - 8 > 8 ? r.top - h - 8 : Math.min(H - h - 8, r.bottom + 8)}px`;
}
/** Play and pause, a slider for the moment, and the button that shows the answer. */
function player(id) {
  const T = toolOf(card(id)), r = el('input', { type: 'range', min: 0, max: 1, step: 0.001, 'aria-label': T.slide }), go = ibtn('play', 'Play', () => playTool(id), { className: 'go' }), tell = btn('', () => { change(() => setCard(id, { show: { ...card(id).show, answer: !on(card(id), 'answer') } })); });
  let base = null, was = null; r.addEventListener('input', () => { tour = null; base ||= doc; setMoment(id, +r.value); refresh(); }); r.addEventListener('change', () => { const b = base; base = null; if (b) commit(b); });
  rows.player = { sync() { const c = card(id), s = tour?.id === id, a = on(c, 'answer'); r.value = T.at(c); if (was !== s) { was = s; go.innerHTML = icon(s ? 'pause' : 'play'); go.setAttribute('aria-label', s ? 'Pause' : 'Play'); go.dataset.tip = s ? 'Pause' : 'Play'; } tell.textContent = a ? 'Hide the answer' : 'Show the answer'; tell.setAttribute('aria-pressed', String(a)); } };
  return [el('div', { className: 'slide player' }, go, r, el('small', {}, T.slide)), ...(T.quiet || !prefs.explain ? [] : [0]).map(() => el('div', { className: 'slide tell' }, tell))];
}

/** One side of a flat shape. The other sides stay as they are, and the angles follow. */
function sideSlider(id, i) {
  const c = card(id), L = c.round ? 'r' : names(c.pts, c.tags).sides[i], [lo, hi] = c.round ? [0.5, 10] : sideRange(c.pts, i), now = () => { const q = card(id); return q.round ? radiusOf(q) : sides(q.pts)[i]; }, size = (q) => Math.max(...q.map((z) => Math.hypot(...z)));
  const put = (v) => { const q = card(id), pts = q.round ? q.pts.map((z) => z.map((t) => (t * v) / now())) : setSide(q.pts, i, v); setCard(id, { ...untag(q, q.round ? 'r' : `s${i}`), ...newPts(q, pts), scaled: true, span: Math.max(q.span || size(q.pts) * 1.15, size(pts)) }); };
  const whole = (k0) => (k) => { const q = card(id); setCard(id, { ...untag(q), ...newPts(q, k0.map((z) => z.map((t) => t * k))), scaled: true, span: Math.max(q.span || 0, size(k0) * k) }); };
  const row = range(L, now(), Math.min(Math.ceil(lo * 10) / 10, now()), c.pts.length === 3 && !c.round ? Math.floor(hi * 10) / 10 : Math.max(10, Math.ceil(now() * 2)), 0.1, put, () => +now().toFixed(1)); let start = c.pts;
  rows.side = { sync: row.sync }; const scale = range('\\text{scale}', 1, 0.25, 3, 0.05, (k) => whole(start)(k), null, () => { start = card(id).pts; });
  return c.round ? [row.el] : [row.el, scale.el];
}
/** The sizes of a part that stands on its own. */
function partRows(id) {
  const now = (k) => measures(standard(card(id)))[k]; return Object.keys(now2(id)).filter((k) => acting || k === knob).map((k) => { const row = range(k, now(k), Math.min(0.5, now(k)), Math.max(10, Math.ceil(now(k) * 1.5)), 0.1, (v) => { const c = card(id), like = standard(c), q = growth(like, k, v), n = grown(like, q); setCard(id, { like: n.like, by: n.by, ...untag(c, k), ...(c.cut && { cut: stretched(c.cut, q) }) }); }, () => now(k)); rows[k] = { sync: row.sync }; if (k === knob) row.el.classList.add('lit'); return row.el; });
}
const now2 = (id) => measures(standard(card(id)));
const radiusOf = (q) => (q.round === 'arc' ? circleOf(q.pts)?.r : Math.hypot(...q.pts[0]));
/** New corners for a flat shape. A cut across it moves along, or goes away when it no longer fits. */
function newPts(q, pts) { if (!q.line) return { pts }; const wide = (l, i) => Math.max(...l.map((z) => z[i])) - Math.min(...l.map((z) => z[i])), line = q.line.map((z) => z.map((v, i) => (v * wide(pts, i)) / wide(q.pts, i))); return !q.line.length || cutFlat({ ...q, pts }, line) ? { pts, line } : { pts, line: undefined, out: undefined, tints: undefined }; }
/** Everything about a flat shape that can change, for Interact: sides, an angle, the number of sides, or the radii. */
function flatRows(id) {
  const c = card(id), size = (q) => Math.max(...q.map((z) => Math.hypot(...z))), put = (pts, ...keys) => { const q = card(id); setCard(id, { ...untag(q, ...keys), ...newPts(q, pts), scaled: true, span: Math.max(q.span || size(q.pts) * 1.15, size(pts)) }); };
  const row = (key, name, lo, hi, set, get, step = 0.1) => { const r = range(name, get(), Math.min(lo, get()), Math.max(hi, get()), step, set, get); rows[key] = { sync: r.sync }; return r.el; };
  if (c.round === true) return [row('r', 'r', 0.5, 10, (v) => put(card(id).pts.map((z) => z.map((t) => (t * v) / Math.hypot(...card(id).pts[0]))), 'r'), () => Math.hypot(...card(id).pts[0]))];
  if (c.round === 'arc' && circleOf(c.pts)) return [row('r', 'r', 0.5, 10, (v) => put(card(id).pts.map((z) => z.map((t) => (t * v) / radiusOf(card(id)))), 'r'), () => radiusOf(card(id)))];
  if (c.round === 'oval') { const { e } = radii(c.pts); return [0, 1].map((i) => row(`r${i}`, 'ab'[i], 0.5, 10, (v) => put(setRadius(card(id).pts, e, i, v)), () => radii(card(id).pts, e).r[i])); }
  const n = c.pts.length, reg = isRegular(c.pts), para = isPara(c.pts), L = names(c.pts, c.tags).corners, len = (i) => sides(card(id).pts)[i], one2 = c.round ? [] : reg && n > 4 ? [0] : n === 3 ? [0, 1, 2] : para ? [0, 1] : [];
  const out = one2.map((i) => { const [lo, hi] = sideRange(c.pts, i); return row(`s${i}`, one2.length > 1 ? L[i] + L[(i + 1) % n] : 's', n === 3 ? 0.5 : lo, n === 3 ? 10 : 10, (v) => put(setSide(card(id).pts, i, v), `s${i}`), () => len(i)); });
  if (para) out.push(row('angle', '\\text{angle}', 20, 160, (v) => put(leanTo(card(id).pts, v)), () => angles(card(id).pts)[0], 1));
  if (reg && !c.round) { const step = (d) => btn(d < 0 ? '−' : '+', () => change(() => { const q = card(id), m = clamp(q.pts.length + d, 3, 8); if (m !== q.pts.length) put(centered(FLATS.polygon[2](m, sides(q.pts)[0])).pts); setCard(id, { tags: undefined }); }), { 'aria-label': d < 0 ? 'One side fewer' : 'One side more', disabled: d < 0 ? n <= 3 : n >= 8 }), name = el('span', { className: 'name' }); name.innerHTML = tex('n'); out.push(el('div', { className: 'slide' }, name, step(-1), el('output', {}, String(n)), step(1))); }
  if (!one2.length) { let start = c.pts; const r = range('\\text{scale}', 1, 0.25, 3, 0.05, (k) => put(start.map((z) => z.map((t) => t * k))), null, () => { start = card(id).pts; }); out.push(r.el); }
  return out;
}
/** A small slider that isn't tied to a stored value. */
function range(name, value, lo, hi, step, put, read, done) {
  const r = el('input', { type: 'range', min: lo, max: hi, step, value, 'aria-label': name.replace(/\\text\{|\}/g, '') }), out = el('output', {}, one(value)), label = el('span', { className: 'name' }); label.innerHTML = tex(name); let before = null;
  r.addEventListener('input', () => { before ||= doc; put(+r.value); out.textContent = read ? one(read()) : `×${one(r.value)}`; refresh(); });
  r.addEventListener('change', () => { const b = before; before = null; if (b) commit(b); done?.(); if (!read) { r.value = 1; out.textContent = '×1'; } });
  if (!read) out.textContent = '×1';
  return { el: el('label', { className: 'slide' }, label, r, out), sync: () => { if (read && document.activeElement !== r) { r.value = read(); } if (read) out.textContent = one(read()); } };
}
function buildKnobs(c) {
  numPad(null); const k = $('knobs'), list = !c || c.mini || bare(c) ? [] : c.type === 'tool' ? Object.entries(toolOf(c).dims(c)) : c.type === 'graph' ? [...solution(c).params.map((q) => [q, [q, 1, -5, 5, 0.1]]), ...graphKnobs(c)] : Object.entries(SHAPES[c.shape].dims).filter(([q]) => acting || q === knob); // a solid's sliders wait behind Interact, or a tap on its number
  const side = !acting && c?.shape === 'flat' && /^side:/.test(knob || '') && +knob.slice(5) < c.pts.length ? sideSlider(c.id, +knob.slice(5)) : [];
  k.replaceChildren(...(acting && c?.shape === 'flat' && c.of === undefined ? flatRows(c.id) : []), ...(c?.shape === 'part' && c.of === undefined && !c.mini ? partRows(c.id) : []), ...(toolOf(c) && !c.mini ? player(c.id) : []), ...list.map(([q, d]) => { const s = slider(c.id, q, d); if (q === knob) s.classList.add('lit'); return s; }), ...side); k.hidden = !k.children.length;
}
/** While something fills the screen: how low a box from x to x + w can reach without touching the tools at the bottom. */
const lowest = (x, w, ...more) => { const H = app.clientHeight; return Math.min(H - 8, ...[$('dial'), $('pagebar'), ...more].map((q) => q.getBoundingClientRect()).filter((r) => r.top > H / 2 && x < r.right + 8 && x + w > r.left - 8).map((r) => r.top - 8)); };
function placeKnobs(c) {
  const k = $('knobs'); if (k.hidden || !c) return;
  for (const [q, s] of Object.entries(rows)) { if (s.sync) { s.sync(); continue; } const x = valueOf(c, q); if (!s.strict) { s.r.min = Math.min(s.lo, Math.floor(x)); s.r.max = Math.max(s.hi, Math.ceil(x)); } s.r.value = x; if (document.activeElement !== s.n || s.n.value === '') s.n.value = String(+x.toFixed(card(c.id).type === 'tool' ? 3 : 6)).replace('-', '−') + (DEG.includes(q) && c.type !== 'graph' ? '°' : ''); }
  const f = face(c.id), b = big ? null : core(f), W = app.clientWidth, H = app.clientHeight, [x, y] = big ? [16, lowest(16, k.offsetWidth, $('strip')) - k.offsetHeight] : scr([b[0], b[3] + note(c)]);
  beside = false;
  if (!big && y + 12 + k.offsetHeight > H - 8) { // no room below: stand next to the thing instead of on top of it
    const w = k.offsetWidth, h = k.offsetHeight, [x1, y1] = scr(b.slice(2)), d = $('dial').getBoundingClientRect(), top = clamp(y1 - h, 8, H - h - 60), free = (l) => l >= 8 && l + w <= W - 8 && !(l < d.right + 8 && l + w > d.left - 8 && top < d.bottom + 8 && top + h > d.top - 8), spot2 = [x1 + 18, x - w - 18].find(free);
    if (spot2 !== undefined) { beside = true; k.style.left = `${spot2}px`; k.style.top = `${top}px`; return; }
  }
  k.style.left = `${clamp(x, 8, Math.max(8, W - k.offsetWidth - 8))}px`; k.style.top = `${clamp(y + (big ? 0 : 12), 8, Math.max(8, H - k.offsetHeight - 8))}px`;
}
function editText(id) {
  const c = card(id), d = $('win'), box = el('textarea', { value: c.text, rows: Math.min(8, c.text.split('\n').length + 1), 'aria-label': 'Text' }), [kb, keys] = keysFor('text', [box]);
  const form = el('form', { method: 'dialog' }, el('h2', {}, 'Edit text'), el('p', {}, 'Put math between $ signs, as in $y = x^2 - 4$.'), box, keys, el('div', { className: 'row end' }, kb, btn('Cancel', () => d.close()), el('button', { type: 'submit', className: 'main' }, 'Done')));
  form.addEventListener('submit', (e) => { e.preventDefault(); const text = box.value.trim(); if (text && text !== c.text) { const [w, h] = measure(text, c.size); change(() => setCard(id, { text, w, h })); } d.close(); });
  d.replaceChildren(form); d.showModal(); box.focus();
}

// ---- the pointer. Mouse, finger and pen all arrive as pointer events.
let stroke = null, held = null, penSeen = -1e9, pinch = null;
const PALM = 70, fingers = new Map();
const palm = (e) => e.pointerType === 'touch' && (performance.now() - penSeen < 1500 || Math.max(e.width, e.height) > PALM);
const press = (e) => (e.pointerType === 'pen' && e.pressure > 0 ? 0.45 + 1.1 * Math.min(1, e.pressure) : 1);
function addPoint(e) {
  const [x, y] = spot(e), L = stroke.pts, z = L[L.length - 1];
  if (z && Math.hypot(x - z[0], y - z[1]) < (1.2 * base()) / S) return;
  const f = z ? z[2] * 0.6 + press(e) * 0.4 : press(e); // smooth the pressure
  L.push([x, y, Math.round(f * 100) / 100]);
}
const erasing = (e) => prefs.tool === 'erase' || (e.pointerType === 'pen' && (e.buttons & 32 || e.button === 5));
function abandon() { if (!stroke) return; const s = stroke; stroke = null; if (s.erase) { doc = s.before; refresh(); } clearLive(); }
const clearLive = () => { const g = live.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, live.width, live.height); };
const penW = () => (prefs.width * base()) / S; // the line looks equally thick at any zoom

const loopLine = () => { const g = live.getContext('2d'), L = stroke.pts; clearLive(); onBoard(g, S * dpr); g.beginPath(); L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.setLineDash([9 / S, 7 / S]); g.lineWidth = 2 / S; g.strokeStyle = theme().axis; g.stroke(); g.setLineDash([]); };
/** While resizing: a dotted line from the pointer to the center of the thing. */
function guideLine(o, z) { const g = live.getContext('2d'), c = theme().axis, m = 7 / S; clearLive(); onBoard(g, S * dpr); g.lineCap = 'round'; g.strokeStyle = c; g.lineWidth = 3 / S; g.setLineDash([0.01, 8 / S]); g.beginPath(); g.moveTo(...o); g.lineTo(...z); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(o[0] - m, o[1]); g.lineTo(o[0] + m, o[1]); g.moveTo(o[0], o[1] - m); g.lineTo(o[0], o[1] + m); g.stroke(); }
const pair = () => { const [a, b] = [...fingers.values()], r = board.getBoundingClientRect(); return { x: (a[0] + b[0]) / 2 - r.left, y: (a[1] + b[1]) / 2 - r.top, d: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])) }; };
/** Two fingers move and zoom the board, or the selected graph or model under them. */
function pinchTo(q) {
  const c = single(), f = c && face(c.id), k = q.d / pinch.d;
  if (pinch.id && f) { const u = [pinch.x / S + cam[0] - f.x, pinch.y / S + cam[1] - f.y - HEAD]; if (c.type === 'graph') { const n = f.view; setCard(c.id, { auto: undefined, view: { ...c.view, cx: n.cx - (q.x - pinch.x) / S / n.sx, cy: n.cy + (q.y - pinch.y) / S / n.sy } }); } zoom(c.id, k, u, false); refresh(); } else { const s = clamp(S * k, base() * 0.12, base() * 8), x = pinch.x / S + cam[0], y = pinch.y / S + cam[1]; look2(x - q.x / s, y - q.y / s, s); }
  Object.assign(pinch, q);
}
const drop1 = () => { if (held) { const h = held; held = null; busy = false; h.go?.end?.(); if (h.go?.guide) clearLive(); plop = null; if (h.far) commit(h.before); } };
/** Two quick taps in one empty place undo, and three redo, with any tool. Not with the shape pen, which waits for more of a drawing, and not on a shape with Select, where two taps open Interact. */
let taps = null, tapWait = 0, tapFrom = null; const snap0 = () => ({ doc, undo: [...undo], redo: [...redo] });
function tapped2(e, base) {
  const now = performance.now(), [x, y] = [e.clientX, e.clientY], far = e.pointerType === 'touch' ? 26 : 13, again = taps && now - taps.t < 340 && Math.hypot(x - taps.x, y - taps.y) < far; clearTimeout(tapWait);
  if (!again) { taps = { n: 1, t: now, x, y, base }; return; } taps = { ...taps, n: taps.n + 1, t: now }; const b = taps.base; doc = b.doc; undo = [...b.undo]; redo = [...b.redo]; noGuess(); fresh = []; clearLive(); refresh(true); autosave();
  if (taps.n > 2) { taps = null; step(false); return; } tapWait = setTimeout(() => { taps = null; step(true); }, 300);
}
live.addEventListener('pointerdown', (e) => {
  tapFrom = { x: e.clientX, y: e.clientY, t: performance.now(), base: snap0(), on: !!cardAt(shown().cards, spot(e)) };
  e.preventDefault(); closePops(); showFan(false); endWheel();
  if (document.activeElement?.blur) document.activeElement.blur();
  if (e.pointerType === 'pen') penSeen = performance.now();
  if (palm(e)) return; // a resting hand
  const touch = e.pointerType === 'touch';
  if (touch) fingers.set(e.pointerId, [e.clientX, e.clientY]);
  try { live.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
  if (touch && fingers.size === 2 && !(stroke && !stroke.touch)) {
    if (stroke) abandon(); drop1(); const q = pair(), c = single(), f = c && face(c.id), at = [q.x / S + cam[0], q.y / S + cam[1]];
    pinch = { ...q, before: doc, id: big || (c && !c.mini && c.type !== 'text' && prefs.tool === 'select' && holds(plot(f), at)) ? c?.id : null }; return;
  }
  if (pinch || held) return;
  if (stroke) { const palmFirst = stroke.touch && (e.pointerType === 'pen' || (e.width < stroke.size * 0.7 && stroke.pts.length < 4)); if (!palmFirst) return; abandon(); }
  if (prefs.tool === 'hand' || (e.pointerType === 'mouse' && e.button === 1)) { if (big) return; const c0 = cam, x = e.clientX, y = e.clientY; held = { id: e.pointerId, x, y, before: doc, hand: true, go: { move(m) { look2(c0[0] - (m.clientX - x) / S, c0[1] - (m.clientY - y) / S, S); } } }; return; }
  if (e.pointerType === 'mouse' && e.button) return;
  beams = []; clearTimeout(pause); noGuess(); quiet();
  stroke = { id: e.pointerId, laser: laser && prefs.tool === 'pen', cut: knife && !laser && prefs.tool === 'pen' && !big, touch, size: Math.max(e.width, e.height), erase: prefs.tool !== 'select' && erasing(e), before: doc, pts: [] };
  if (stroke.erase) { select(nothing()); wipe(e); } else if (prefs.tool === 'select') { stroke = null; held = { id: e.pointerId, x: e.clientX, y: e.clientY, at: spot(e), e, before: doc, far: false, touch, size: Math.max(e.width, e.height) }; } else { addPoint(e); const g = live.getContext('2d'); clearLive(); onBoard(g, S * dpr); ready(g, stroke.laser ? LASER : theme()[prefs.color]); strokePath(g, stroke.pts, penW()); }
});
function wipe(e) {
  const [x, y] = spot(e), r = (20 * base()) / S, z = stroke.at || [x, y], n = Math.max(1, Math.ceil(Math.hypot(x - z[0], y - z[1]) / (r * 0.7)));
  const p = shown(); let s = p.strokes;
  for (let i = 1; i <= n; i++) s = rub(s, p.cards.filter((q) => !q.rev), z[0] + ((x - z[0]) * i) / n, z[1] + ((y - z[1]) * i) / n, r);
  stroke.at = [x, y];
  if (s !== p.strokes) { setPage({ strokes: big ? [...page().strokes.filter((q) => q.k !== big), ...s] : s }); queueInk(); }
  const g = live.getContext('2d'); clearLive(); onBoard(g, S * dpr); g.beginPath(); g.arc(x, y, r, 0, 7); g.lineWidth = 2 / S; g.strokeStyle = theme().axis; g.stroke();
}

live.addEventListener('pointermove', (e) => {
  if (!held && !stroke && !pinch && e.pointerType === 'mouse') { const k = prefs.tool === 'select' ? cornerAt(spot(e)) : -1; live.style.cursor = k < 0 ? '' : k % 2 ? 'nesw-resize' : 'nwse-resize'; }
  if (e.pointerType === 'pen') penSeen = performance.now();
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch) { if (fingers.size > 1 && fingers.has(e.pointerId)) pinchTo(pair()); return; }
  if (held && e.pointerId === held.id) {
    if (!held.far && Math.hypot(e.clientX - held.x, e.clientY - held.y) < (held.hand ? 1 : 6)) return;
    if (!held.far) { held.far = true; if (!held.go) { held.go = grab(held.e); if (!held.go) { const h = held; held = null; stroke = { id: h.id, touch: h.touch, size: h.size, before: h.before, pts: [[...h.at, 1]], loop: true, box: prefs.pick === 'box' && h.at }; } else busy = true; } }
    if (held) { const z = held.hand ? null : spot(e); held.go.move(e, z ? z[0] - held.at[0] : 0, z ? z[1] - held.at[1] : 0); if (held.go.guide) guideLine(held.go.guide, z); refresh(); return; }
  }
  if (!stroke || e.pointerId !== stroke.id) return;
  if (stroke.touch && Math.max(e.width, e.height) > PALM) { abandon(); return; }
  const all = e.getCoalescedEvents?.() || [], list = all.length ? all : [e];
  if (stroke.erase) { list.forEach(wipe); return; }
  if (stroke.cut) { slashing(e); return; }
  if (stroke.straight) { const [x, y] = spot(e), a = stroke.pts[0]; stroke.pts = [a, [x, y, a[2]]]; const g = live.getContext('2d'); clearLive(); onBoard(g, S * dpr); ready(g, theme()[prefs.color]); strokePath(g, stroke.pts, penW()); return; }
  if (stroke.box) { const [a, b] = stroke.box, [x, y] = spot(e); stroke.pts = [[a, b, 1], [x, b, 1], [x, y, 1], [a, y, 1]]; loopLine(); return; }
  const n = stroke.pts.length; list.forEach(addPoint);
  if (!stroke.loop && !stroke.laser && stroke.pts.length > n) { clearTimeout(pause); pause = setTimeout(straighten, 650); }
  if (stroke.loop) { loopLine(); return; }
  const g = live.getContext('2d');
  for (let i = Math.max(1, n); i < stroke.pts.length; i++) segment(g, stroke.pts, i, penW());
});
// ---- small helps while drawing
const LASER = '#ff2d2d'; let laser = false, beams = [], pause = 0;
/** Holding still at the end of a nearly straight line makes it straight. It can then still be aimed. */
function straighten() {
  const s = stroke; if (!s || s.erase || s.loop || s.laser || s.cut || s.straight) return; const p = s.pts, a = p[0], b = p[p.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l * S < 50 || p.some((q) => Math.abs((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) / l > 0.08 * l)) return;
  s.straight = true; const w = p.reduce((t, q) => t + q[2], 0) / p.length; s.pts = [[a[0], a[1], w], [b[0], b[1], w]]; const g = live.getContext('2d'); clearLive(); onBoard(g, S * dpr); ready(g, theme()[prefs.color]); strokePath(g, s.pts, penW());
}
/** The laser pointer leaves a line that fades by itself. Nothing is kept. */
function fade() {
  if (stroke || !beams.length) return; const now = performance.now(); beams = beams.filter((b) => now - b.t < 1300); const g = live.getContext('2d'); clearLive(); onBoard(g, S * dpr); ready(g, LASER);
  for (const b of beams) { g.globalAlpha = Math.min(1, (1300 - now + b.t) / 700); strokePath(g, b.pts, penW()); } g.globalAlpha = 1; if (beams.length) requestAnimationFrame(fade);
}
const finish = (e) => {
  clearTimeout(pause);
  fingers.delete(e.pointerId);
  if (pinch) { if (fingers.size < 2 && pinch.before) { const b = pinch.before; pinch.before = null; commit(b); } if (!fingers.size) pinch = null; return; }
  if (held && e.pointerId === held.id) { const h = held; drop1(); if (!h.far && !h.hand && e.type === 'pointerup') tapAt(e); refresh(); return; }
  if (!stroke || e.pointerId !== stroke.id) return;
  const s = stroke;
  if (e.type === 'pointercancel') { abandon(); return; }
  if (!s.erase && !s.straight && !s.box) addPoint(e);
  stroke = null; if (s.laser) { beams.push({ pts: s.pts, t: performance.now() }); fade(); return; }
  if (s.cut) { slashed(s); return; }
  if (s.erase) { clearLive(); commit(s.before); return; }
  if (s.loop) { clearLive(); loopAt(s.pts); return; }
  const c = owner(shown().cards, s.pts); if (big && !c) { clearLive(); toast('Write on the graph or model itself while it is expanded.'); return; }
  setPage({ strokes: [...page().strokes, { c: prefs.color, w: penW() / (c?.grow || 1), p: s.pts.map((q) => [...fromPage(c, q), q[2]]), ...(c && { k: c.id }) }] });
  commit(s.before); clearLive(); drawn(page().strokes[page().strokes.length - 1]);
};
live.addEventListener('pointerup', (e) => {
  const f = tapFrom, one = f && fingers.size < 2 && !pinch && performance.now() - f.t < 260 && Math.hypot(e.clientX - f.x, e.clientY - f.y) < 6; finish(e); tapFrom = null; if (!one || big || acting || filling || laser || (prefs.tool === 'pen' && shaping) || ((prefs.tool === 'select' || (prefs.tool === 'pen' && knife)) && f.on)) { taps = null; return; } tapped2(e, f.base);
}); live.addEventListener('pointercancel', finish);
board.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
let wheelBase = null, wheelTimer = 0;
board.addEventListener('wheel', (e) => {
  e.preventDefault(); if (stroke || held) return;
  const at = spot(e), solo = single(), f = solo && face(solo.id), unit = e.deltaMode === 1 ? 18 : 1, r = board.getBoundingClientRect();
  if (big || (e.ctrlKey && f && f.type !== 'text' && !f.mini && holds(plot(f), at)) || (mode === 'pan' && f && holds(plot(f), at))) { if (!f) return; wheelBase ||= doc; zoom(solo.id, Math.exp(-(e.ctrlKey ? clamp(e.deltaY * unit, -22, 22) * 0.01 : clamp(e.deltaY * unit, -120, 120) * 0.0018)), [at[0] - f.x, at[1] - f.y - HEAD], false); refresh(); clearTimeout(wheelTimer); wheelTimer = setTimeout(endWheel, 350); return; }
  if (e.ctrlKey || e.metaKey) zoomBoard(Math.exp(-clamp(e.deltaY * unit, -22, 22) * 0.01), [e.clientX - r.left, e.clientY - r.top]);
  else look2(cam[0] + ((e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * unit) / S, cam[1] + ((e.shiftKey && !e.deltaX ? 0 : e.deltaY) * unit) / S, S);
}, { passive: false });
const endWheel = () => { clearTimeout(wheelTimer); const b = wheelBase; wheelBase = null; if (b) commit(b); };
/** Zoom inside a graph around a point of its picture, or make a model look nearer. */
function zoom(id, k, at = null, before = true) {
  if (!big && tied(card(id))) return;
  const f = () => {
    const c = card(id), n = face(id); if (c.type === 'solid') { setCard(id, { zoom: clamp((c.zoom || 1) * k, 0.2, 6) }); return; } if (c.type !== 'graph') return;
    const v = c.view, [px, py] = at || [n.w / 2, n.h / 2], u = n.view.cx + (px - n.w / 2) / n.view.sx, w = n.view.cy - (py - n.h / 2) / n.view.sy;
    if (v.sx * k < 1e-9 || v.sx * k > 1e6 || v.sy * k < 1e-9 || v.sy * k > 1e6) return;
    setCard(id, { auto: undefined, view: { sx: v.sx * k, sy: v.sy * k, cx: u + (v.cx - u) / k, cy: w + (v.cy - w) / k } });
  };
  if (before) change(f); else f();
}
/** The + and - buttons in the corner: the board, or the inside of a graph or solid while Pan, Rotate or Expand is on. */
function zoomNow(k) { const c = single(), inside = c && !c.mini && prefs.tool === 'select' && (big || (mode === 'pan' || (mode === 'turn' && c.type !== 'text' && c.type !== 'tool'))); if (inside) zoom(c.id, k); else if (!big) zoomBoard(k, [board.clientWidth / 2, board.clientHeight / 2]); }

// ---- reading handwriting, on this computer only
const local = window.offlineReader || null;
let inkReader = local && { name: 'offline reader', offline: true }, job = null, heard = '';
const inside1 = () => !!local && true; // is it read on this computer?
/** Stops waiting. A request that was already sent still counts, so its answer is remembered for the next press. */
function stopReading() { job = null; heard = ''; offer = null; painting = false; if (from) closeEq(); }
const tell = (s, button = null) => { heard = s; offer = button; refresh(); };
async function offline(list) { say('Reading offline…'); return local.read(list.map((s) => points(page(), s))); }
const say = (s) => { if (job) { job.say = s; refresh(); } };
let firstRead = true;
async function send(list) {
  if (firstRead) toast('Getting the handwriting reader ready. The first time, this downloads about 36 MB.', 9000);
  try { const r = await offline(list); firstRead = false; return r; } catch { throw new Error('The handwriting reader could not start. Check the internet connection and try again, or type with the ƒ button.'); }
}
options.push({ key: 'check', name: 'Check readings first', hint: 'See what was read, and fix it, before it is graphed or built', when: () => !!inkReader });
if (local) labelReader = (strokes) => local.label(strokes);
const read = makeReader(), picked = () => page().strokes.filter((s) => sel.strokes.has(s));
/** Known ink is used at once. New ink, or a press of Read again, is sent. */
async function useInk(want, again = false) {
  if (job) { job.want = want; return; }
  const list = picked(), book = doc.readings; heard = ''; offer = null;
  if (!list.length || (want === 'solid' && !again && convert(list, { want: 'solid' }))) return; // the board knows most sketches of solids by itself
  const pts = list.map((s) => points(page(), s)); let got = read(book, pts, () => send(list, again), again);
  if (got.r?.said.offline && got.r.said.kind === 'equation' && !got.r.said.graph && inside1() && local.lines(pts) > 1) got = read(book, pts, () => send(list, false), true); // read as one line by an older version
  if (got.r?.said.offline && got.r.said.by !== 2 && !got.r.said.graph && !got.r.said.solid && inside1()) got = read(book, pts, () => send(list, false), true); // the offline reader has become better since then
  if (got.r) { act(want, got.r); return; }
  const me = { want, say: inside1() && (!again || inkReader.offline) ? 'Reading offline…' : `Reading with ${inkReader.name}…` }; job = me; refresh();
  let r;
  try { r = await got.wait; } catch (e) { if (job === me) { job = null; tell(e.message, !again && inside1() && !inkReader.offline ? [`Try ${inkReader.name}`, () => useInk(want, true)] : null); } return; }
  if (book === doc.readings) autosave();
  if (job === me) { job = null; act(me.want, r); }
}
function act(want, r) {
  const list = picked(), o = r.said, box = bounds(page(), { strokes: new Set(list), cards: new Set() }), guess = `${o.practice ? 'Practice answer, not a real reading. ' : o.offline ? 'Read offline. ' : ''}${o.sure ? 'Check this against your writing.' : 'Part of this is a guess, so check it carefully.'}`;
  const label = !o.offline ? 'Read again' : inkReader.offline ? null : `Try ${inkReader.name}`; // reading offline twice gives the same answer
  const retry = label && [label, () => { if (from) closeEq(); useInk(want, true); }], no = (s) => tell(s, retry);
  const again = () => { $('toast').className = ''; step(true); select({ strokes: new Set(list), cards: new Set() }); useInk(want, true); }; // the board goes back to how it was first
  const open = (typed, note, swap = false) => {
    const mine = o[want] === typed; openEq(typed, { box, list, swap, r, typed }, mine ? 'You corrected this earlier.' : note); if (label) $('note').append(' ', btn(...retry));
    if (prefs.check || !preview()) return; // without the check, it is used at once. Anything that can't be used stays open to be fixed
    $('eqform').requestSubmit(); toast(`${o.practice ? 'Practice answer: ' : mine || o.sure ? '' : 'Check this: '}${typed}`, 5000, true); if (label) $('toast').append(btn(label, again));
  };
  if (want !== 'text' && o[want]) { open(o[want], guess, want === 'solid' && o.kind === 'solid' && o.sketch); return; }
  if (o.kind === 'none' && o.offline && want === 'solid') { no('No solid was recognized. Join the ends of the lines and draw all the edges you can see, or use the 3D button on the dial.'); return; }
  if (o.kind === 'none') { no('That could not be read. Write it more clearly, or type it with the ƒ button.'); return; }
  if (o.kind === 'flat' && want !== 'text') { if (want === 'solid') useShape(list); else no('That looks like a flat shape, not an equation. Try Shape.'); return; }
  if (want === 'graph') {
    const e = o.kind === 'equation' ? o.equation : o.kind === 'text' ? equations(o.text).slice(0, 5).join('; ') : null;
    if (!e) { no(o.kind === 'solid' ? 'That looks like a solid. Try 3D.' : 'No equation was found here.'); return; }
    open(e, guess); const lost = o.offline ? o.text.split('\n').filter((l) => l === '?').length : 0; if (lost && !$('eqbox').hidden) $('note').prepend('One line could not be read. '); else if (lost) $('toast').firstChild.textContent += '. One line could not be read';
  } else if (want === 'text') {
    if (!o.text) { no('There are no words or math to type here.'); return; }
    const [w, h] = measure(o.text, 40), W = box[2] - box[0], H = box[3] - box[1], z = Math.round(clamp(40 * Math.min(W / w, (H * 1.15) / h), 20, 160)), [tw, th] = measure(o.text, z);
    const c = { id: newId(), type: 'text', text: o.text, c: list[0].c, size: z, w: tw, h: th, x: box[0], y: Math.max(0, (box[1] + box[3] - th) / 2) };
    change(() => { const gone = new Set(list); setPage({ strokes: page().strokes.filter((s) => !gone.has(s)), cards: [...page().cards, c] }); }); select(pick1(c.id));
    toast(o.sure && !o.practice && !o.offline ? 'Changed to text.' : guess, 5000, true);
    if (label) $('toast').append(btn(label, again));
  } else {
    let q = o.kind === 'solid' || o.practice ? fromSketch(o.shape, o.sizes) : null, drawn = o.sketch;
    if (!q && o.kind === 'equation') try { const s = readShape(o.graph || o.equation); if (s && s.shape !== 'flat') { q = { ...s, missing: [] }; drawn = false; } } catch { /* not a solid */ }
    if (!q && o.offline) { no('No solid was recognized. Join the ends of the lines and draw all the edges you can see, or use the 3D button on the dial.'); return; }
    if (!q) { no(o.kind === 'solid' ? 'That isn\'t a solid the board can build. The 3D button on the dial lists them.' : 'That doesn\'t look like a solid. Try Graph or Text.'); return; }
    const none = q.missing.length ? ` No ${q.missing.join(' or ')} was written, so a standard size is used.` : '';
    open(callText(q.shape, q.dims), guess + none, drawn);
  }
}
/** When the typed line was changed before it was used, the change is what this ink says from now on. */
function learn() {
  const typed = eq.value.trim(), r = from?.r; if (!r || r.said.practice || typed === from.typed) return;
  const q = preview(); if (q) { correct(r, q.solid ? 'solid' : 'graph', typed); autosave(); }
}
$('eqform').addEventListener('submit', learn); $('into').addEventListener('click', learn); // these run before the box closes

// ---- the typing box: equations and solids
let from = null; // the handwriting that filled the box: { box, list, swap }
function preview() {
  const box = $('preview'), s = eq.value; $('draw').textContent = editing ? 'Update' : 'Graph'; $('into').hidden = true;
  if (!s.trim()) { box.className = ''; box.textContent = ''; return null; }
  try {
    const old = editing && card(editing), curve = (!old || old.type === 'tool') && readCurve(s);
    if (curve) { box.className = 'ok'; box.innerHTML = `${tex(curve.tex)}${curve.letters.length ? `<small>Sliders: ${curve.letters.join(', ')}</small>` : ''}`; return { curve: curve.card }; }
    if (old?.type === 'tool') throw new MathError(old.tool === 'polar' ? 'Type a polar equation, such as r = 2cos(3θ).' : 'Type both parts, such as x = 3cos(t), y = 2sin(t).');
    const solid = !editing && readShape(s);
    if (solid) { $('draw').textContent = 'Build'; box.className = 'ok'; box.innerHTML = `${solid.pts ? nameOf(solid) : SHAPES[solid.shape].name}<small>${Object.entries(solid.dims).map(([k, v]) => tex(`${k} = ${v}`)).join(', ')}</small>`; return { solid }; }
    const q = readAll(s); $('into').hidden = !!editing || !target(); box.className = 'ok'; box.innerHTML = `${q.eqs.map((z) => tex(paint(z.tex, huesOf(q.params, theme())))).join('<b>;</b>')}${q.params.length ? `<small>Sliders: ${q.params.map((k) => tex(paint(k, huesOf(q.params, theme())))).join(', ')}</small>` : ''}`; return q;
  } catch (e) {
    if (!(e instanceof MathError)) throw e;
    box.className = 'bad'; box.textContent = e.message; return null;
  }
}
eq.addEventListener('input', preview);
/** The graph a new equation could join: the selected one, or the newest. */
const target = () => { const c = single(), all = page().cards.filter((q) => q.type === 'graph'); return c?.type === 'graph' ? c : all[all.length - 1]; };
$('into').addEventListener('click', () => {
  const q = preview(), c = target(); if (!q || q.solid || q.curve || !c) return;
  const text = c.eq ? `${c.eq}; ${eq.value.trim()}` : eq.value.trim(); let all;
  try { all = readAll(text); } catch (e) { toast(e.message); return; }
  closeEq(); regraph(c, text, all); select({ strokes: new Set(), cards: new Set([c.id]) }); if (prefs.tool !== 'select') setTool('select');
});
function regraph(c, text, all) {
  const params = Object.fromEntries(all.params.map((k) => [k, c.params?.[k] ?? 1])), sols = solveAll(all, params);
  const l = c.was, more = l && text.startsWith(`${c.eq}; `) ? text.slice(c.eq.length + 2) : null, was = more ? l.map((q, i) => (i === l.length - 1 ? { ...q, eq: [q.eq, more].filter(Boolean).join('; '), params: { ...q.params, ...Object.fromEntries(readAll(more).params.map((k) => [k, params[k]])) } } : q)) : text === c.eq ? l : undefined;
  change(() => setCard(c.id, { eq: text, params, was, view: fitAll(sols, c.w, c.h), pi: sols.every((s) => s.piScale), end: undefined, rev: undefined, auto: true, ...(c.area && { area: areaOf({ ...c, eq: text, params }) || undefined }) }));
}
function openEq(text = '', source = null, note = '') {
  closePops(); $('fan').hidden = true; from = source; editing = null; eq.value = text; $('note').textContent = note; $('note').hidden = !note; $('eqbox').hidden = false; $('eqform').hidden = false; preview();
  const box = $('eqbox'), H = $('app').clientHeight, h = box.offsetHeight;
  const [, top] = source ? scr(source.box) : [], [, low] = source ? scr(source.box.slice(2)) : [], below = source ? low + 18 : 0, high = source && top < h + 24;
  box.style.top = `${high ? clamp(below, 12, H - h - 8) : 12}px`;
  $('dial-eq').setAttribute('aria-expanded', 'true');
  if (!source) { if (penLast) pad(true); eq.focus(); } refresh();
}
function closeEq() { from = null; editing = null; eq.value = ''; $('eqbox').hidden = true; pad(false); $('dial-eq')?.setAttribute('aria-expanded', 'false'); refresh(); }
$('cancel').addEventListener('click', closeEq);

/** Open space for something new inside the view, as close as possible to `near`. When the view is full, it looks further out. */
function freeSpot(w, h, near = null, graph = true) {
  const p = page(), v = seen(), top = graph ? HEAD - 36 : HEAD, ink = p.strokes.filter((s) => !s.k).map((s) => inkBox(points(p, s), s.w)), full = p.cards.map((c) => { const b = core(c); return [b[0], b[1], b[2], b[3] + (c.mini ? 0 : note(c))]; }), H = h + (graph ? 36 : 0) + 34;
  const r = $('dial').getBoundingClientRect(), tool = [r.left / S + cam[0], r.top / S + cam[1], r.right / S + cam[0], r.bottom / S + cam[1]], clear = (x, y, b, m = 14) => x + w + m < b[0] || x > b[2] + m || y + H < b[1] || y > b[3] + m;
  for (const grow of [0, 0.5, 1.2, 2.5, 5]) {
    const W = v[2] - v[0], V = v[3] - v[1], step = Math.max(24, Math.min(W, V) / 22) * (1 + grow); let best = null, cost = Infinity;
    for (let y = v[1] + 12 - V * grow * 0.5; y + H <= v[3] + V * grow; y += step) for (let x = v[0] + 20 - W * grow * 0.5; x + w <= v[2] - 10 + W * grow; x += step) {
      const d = (near ? Math.hypot(Math.max(near[0] - x - w, 0, x - near[2]), Math.max(near[1] - y - H, 0, y - near[3])) + 0.05 * Math.hypot(x - near[0], y - near[1]) : (y - v[1]) * 3 + Math.abs(x - v[0])) + (clear(x, y, tool, 0) ? 0 : 1500);
      if (d < cost && full.every((b) => clear(x, y, b)) && ink.every((b) => clear(x, y, b))) { best = { x: Math.round(x), y: Math.round(y - top) }; cost = d; }
    }
    if (best) return best;
  }
  const e = extent(p); return { x: Math.round(e[0] + 20), y: Math.round(e[3]) };
}
function addCard(c, near = null) {
  const id = newId(); if (big) expand(null);
  change(() => { setPage({ cards: [...page().cards, { id, show: {}, ...(c.x === undefined && freeSpot(c.w, c.h, near, c.type === 'graph')), ...c }] }); if (c.x !== undefined) settle(id); });
  if (prefs.tool !== 'select') setTool('select'); select(pick1(id)); reveal(id);
}
function addShape(shape, dims = defaults(shape), source = null) {
  const slice = shape === 'slice', c = { type: 'solid', shape, dims, rot: slice ? [-1.25, 0.22] : VIEWS[0], zoom: 1, w: slice ? 640 : 460, h: 400 };
  if (!source?.swap) { addCard(c, source?.box); return; }
  // a sketch gives way to its model, in the same place
  const before = source.before || doc, id = newId(); setPage(swapIn(page(), source.list, { id, ...solidModel(shape, dims, source.list.map((s) => points(page(), s)), source.box, !!source.free) })); commit(before); if (source.still) return id; if (prefs.tool !== 'select') setTool('select'); select(pick1(id)); return id;
}
$('eqform').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = preview(), source = from;
  if (!q) { if (!eq.value.trim()) toast('Type an equation or a solid first.'); eq.focus(); return; }
  const old = editing && card(editing), text = eq.value.trim(); eq.blur();
  if (q.curve) { closeEq(); if (old) { tour = null; const { tool, kind, eq: text2, dims, w, h } = q.curve; change(() => setCard(old.id, { tool, kind, eq: text2, dims: { ...dims, ...Object.fromEntries(Object.entries(old.dims).filter(([k]) => k in dims)) }, t: 0, w: old.w, h: (old.w * h) / w })); } else addCard({ ...q.curve, t: 1 }, source?.box); return; }
  if (q.solid) { closeEq(); if (q.solid.pts) addFlat(q.solid, source?.box); else addShape(q.solid.shape, q.solid.dims, source); return; }
  if (old) { closeEq(); regraph(old, text, q); return; }
  const w = 600, h = 420, params = Object.fromEntries(q.params.map((k) => [k, 1])), sols = solveAll(q, params);
  closeEq(); addCard({ type: 'graph', auto: true, eq: text, params, view: fitAll(sols, w, h), pi: sols.every((s) => s.piScale), w, h }, source?.box);
});
function edit(id, more = false) { openEq(card(id).eq + (more ? '; ' : '')); editing = id; preview(); if (more) eq.setSelectionRange(eq.value.length, eq.value.length); else eq.select(); }
const addFlat = (q, near = null) => addCard({ type: 'solid', shape: 'flat', dims: {}, pts: q.pts, round: q.round, scaled: true, rot: FACE, zoom: 1, w: 400, h: 360 }, near);

const pad = (show) => { $('pad').hidden = !show; $('keys').setAttribute('aria-expanded', String(show)); eq.inputMode = show ? 'none' : 'text'; };
$('keys').innerHTML = icon('keys'); $('cancel').innerHTML = icon('close');
$('keys').addEventListener('click', () => { pad($('pad').hidden); eq.focus(); });
penOpens(eq, () => pad(true));
let penLast = false; // was the last press made with a pen?
document.addEventListener('pointerdown', (e) => { penLast = e.pointerType === 'pen'; }, true);
/** Keys inside a window, for the box that was used last. A pen opens them; with a mouse there is a button. */
function keysFor(kind, boxes) {
  let now = boxes[0]; const keys = keypad(kind, () => now, () => { keys.hidden = true; now.blur(); }), b = ibtn('keys', 'Keypad', () => { keys.hidden = !keys.hidden; now.focus(); }); keys.hidden = true;
  for (const q of boxes) { q.addEventListener('focus', () => { now = q; }); penOpens(q, () => { now = q; keys.hidden = false; }); }
  return [b, keys];
}
const KEYS = [['x', 'y', '=', '(', ')', '7', '8', '9', '÷:/'], ['x²:^2', 'xⁿ:^', '√:sqrt(', 'π', 'e', '4', '5', '6', '×:*'], ['sin:sin(', 'cos:cos(', 'tan:tan(', 'ln:ln(', 'log:log(', '1', '2', '3', '−:-'], ['csc:csc(', 'sec:sec(', 'cot:cot(', '|x|:|', 'a', '0', '.', '⌫:back', '+'], ['b', 'c', 'd', 'h', 'k', '◀:left', '▶:right', ',', 'Clear:clear'], ['r', 'θ', 't', 'n', ';'], ['{', '|:|', '}', '∈', '∉', '<', '>', '≤', '≥', '∞', '∪', '∩', '[', ']', 'ε'], ['ℝ', 'ℚ', 'ℤ', '𝕎', 'ℕ', '∅', '⊂', '≠']];
for (const k of KEYS.flat()) {
  const [label, code = label] = k.split(/:(.+)/), b = el('button', { type: 'button' }, label);
  if (code === 'back') b.setAttribute('aria-label', 'Backspace');
  b.addEventListener('pointerdown', (e) => e.preventDefault()); // keep the cursor in the equation
  b.addEventListener('click', () => {
    let [a, z] = [eq.selectionStart ?? eq.value.length, eq.selectionEnd ?? eq.value.length];
    if (code === 'left' || code === 'right') { a = clamp(a + (code === 'left' ? -1 : 1), 0, eq.value.length); eq.focus(); eq.setSelectionRange(a, a); return; }
    if (code === 'clear') eq.value = '';
    else if (code === 'back') { if (a === z) a = Math.max(0, a - (/(sin|cos|tan|csc|sec|cot|log|sqrt|ln)\($/.exec(eq.value.slice(0, a))?.[0].length || 1)); eq.setRangeText('', a, z, 'end'); } else eq.setRangeText(code, a, z, 'end');
    eq.focus(); preview();
  });
  $('pad').append(b);
}

// ---- window settings, like the WINDOW screen on a calculator
function windowBox(id) {
  const c = card(id), b = windowOf(c.view, c.w, c.h), d = $('win'), names = ['x min', 'x max', 'y min', 'y max'], show = (v, i) => { const p = v / Math.PI; return c.pi && i < 2 && Math.abs(p * 12 - Math.round(p * 12)) < 1e-9 && p ? `${+p.toFixed(6)}π` : String(+v.toPrecision(5)); };
  const f = names.map((n, i) => el('input', { type: 'text', value: show(b[i], i), 'aria-label': n })), pi = el('input', { type: 'checkbox', checked: c.pi }), err = el('p', { className: 'err' }), [kb, keys] = keysFor('math', f);
  const form = el('form', { method: 'dialog' }, el('h2', {}, 'Window'), ...names.map((n, i) => el('label', {}, el('span', {}, n), f[i])), el('label', { className: 'check' }, pi, el('span', {}, 'Number the x-axis in multiples of π')), err, keys, el('div', { className: 'row end' }, kb, btn('Fit to graph', () => { change(() => setCard(id, { view: fitAll(solution(c).sols, c.w, c.h), end: undefined, auto: true })); d.close(); }), btn('Cancel', () => d.close()), el('button', { type: 'submit', className: 'main' }, 'Set window')));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let v;
    try { v = f.map((q) => { const t = parseExpr(q.value); if (letters(t).size) throw new MathError(''); return compile(t)(0, 0); }); } catch { v = [NaN]; }
    if (!v.every((q) => Number.isFinite(q) && Math.abs(q) <= 1e9) || v[1] - v[0] < 1e-3 || v[3] - v[2] < 1e-3) { err.textContent = 'Type four numbers, with each max larger than its min.'; return; }
    const kept = v.every((q, i) => Math.abs(q - b[i]) < 1e-4 * (b[i | 1] - b[i & 2]));
    change(() => setCard(id, { pi: pi.checked, ...(!kept && { end: undefined, auto: undefined, view: { cx: (v[0] + v[1]) / 2, cy: (v[2] + v[3]) / 2, sx: c.w / (v[1] - v[0]), sy: c.h / (v[3] - v[2]) } }) }));
    d.close();
  });
  d.replaceChildren(form); d.showModal();
}

// ---- the tools: a round dial that floats, and becomes a bar at an edge
const dial = $('dial'), fan = $('fan'), inkName = (k) => ({ ink: prefs.dark ? 'White' : 'Black', blue: 'Blue', red: 'Red', green: 'Green' }[k]);
const TOOLS = [...['select', 'pen'].map((k) => [k, k, k === 'pen' ? 'Pen' : 'Select', () => { const open = prefs.tool === k && (fan.hidden || fan.dataset.kind !== k); setTool(k); showFan(open && k); }]), ['erase', 'erase', 'Eraser', () => setTool('erase')], ['hand', 'hand', 'Move the board', () => setTool('hand')], ['eq', 'eq', 'Equation', () => ($('eqbox').hidden ? openEq() : closeEq())], ['shapes', 'solid', '3D and flat shapes', () => pop('shapelist', $('dial-shapes'))], ['undo', 'undo', 'Undo', () => step(true)], ['redo', 'redo', 'Redo', () => step(false)]];
const dialTools = dock(dial, prefs.dial, { save: savePrefs, moved: () => { closePops(); if (!fan.hidden) placeFan(); if (some()) refresh(); } });
/** One more button appears when any topic is switched on. */
function fillDial() { const list = [...TOOLS]; if (active(prefs).length) list.splice(6, 0, ['tools', 'teach', 'Teaching tools', () => pop('toollist', $('dial-tools'), listTools)]); dialTools.fill(list.map(([id, pic, name, fn]) => ibtn(pic, name, fn, { id: id === 'undo' || id === 'redo' ? id : `dial-${id}` }))); }
const listTools = () => $('toollist').replaceChildren(el('div', { className: 'cols' }, ...topicsOn(prefs).map((t) => el('div', {}, el('small', {}, t.name), ...t.tools.map((k) => { const b = btn('', () => { closePops(); useTool(k); }); b.innerHTML = icon(TEACH[k].icon); b.append(TEACH[k].name); return b; })))));
fillDial();
/** Pressing the hand and dragging moves the board at once, and the tool in use stays. A plain tap switches to it. */
{ let pan = null; const isHand = (e) => e.target.closest?.('#dial-hand');
  dial.addEventListener('pointerdown', (e) => { const b = isHand(e); if (!b || big || e.button) return; pan = { id: e.pointerId, x: e.clientX, y: e.clientY, cam, far: false }; try { b.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } });
  dial.addEventListener('pointermove', (e) => { if (!pan || e.pointerId !== pan.id) return; const dx = e.clientX - pan.x, dy = e.clientY - pan.y; if (!pan.far && Math.hypot(dx, dy) < 7) return; pan.far = true; $('tip').hidden = true; look2(pan.cam[0] - dx / S, pan.cam[1] - dy / S, S); });
  const stop = (e) => { if (!pan || e.pointerId !== pan.id) return; const far = pan.far; pan = null; if (far) { const no = (q) => { q.stopPropagation(); q.preventDefault(); }; dial.addEventListener('click', no, { capture: true, once: true }); setTimeout(() => dial.removeEventListener('click', no, true), 60); } }; dial.addEventListener('pointerup', stop); dial.addEventListener('pointercancel', stop); }
fan.append(...INKS.map((k) => btn('', () => { laser = shaping = knife = false; prefs.color = k; setTool('pen'); }, { id: `c-${k}`, className: 'swatch' })), ...[[3, 'Thin'], [5, 'Medium'], [10, 'Thick']].map(([w, n]) => { const b = btn('', () => { prefs.width = w; setTool('pen'); }, { id: `w-${w}`, className: 'wide', 'aria-label': `${n} line`, 'data-tip': n }); b.append(el('i')); b.style.setProperty('--w', `${w + 1}px`); return b; }), ibtn('laser', 'Laser pointer', () => { laser = !laser; shaping = knife = false; setTool('pen'); }, { id: 'laser', className: 'wide' }), ibtn('shapen', 'Shape pen', () => { shaping = !shaping; laser = knife = false; made = null; setTool('pen'); }, { id: 'shapen', className: 'wide' }), ibtn('knife', 'Knife', () => { knife = !knife; laser = shaping = false; setTool('pen'); if (knife) toast('Draw a line across a solid or shape. Then tap it to separate the pieces.', 5000); }, { id: 'knife', className: 'wide' }));
for (const b of fan.children) b.dataset.kind = 'pen';
fan.append(...[['loop', 'loop', 'Loop'], ['box', 'box', 'Rectangle']].map(([k, pic, name]) => { const b = ibtn(pic, name, () => { prefs.pick = k; setTool('select'); showFan(false); }, { id: `pick-${k}`, className: 'wide' }); b.dataset.kind = 'select'; return b; }));
fan.insertAdjacentHTML('afterbegin', '<svg viewBox="-84 -84 168 168" aria-hidden="true"><circle r="70" pathLength="360"/></svg>');
/** Keep the tools off the page buttons in the corner. */
function placeTools() { const r = $('pagebar').getBoundingClientRect(); for (const t of [dialTools, stripTools]) t.avoid = [r.left - 8, r.top - 8, r.right + 8, r.bottom + 8]; dialTools.place(); if (!fan.hidden) placeFan(); }
/** Colors and thicknesses, or the ways to select: a ring around the dial, or a second bar beside it. */
function placeFan() {
  const W = $('app').clientWidth, H = $('app').clientHeight, r = dial.getBoundingClientRect(), kind = fan.dataset.kind || 'pen', fans = [...fan.querySelectorAll('button')].filter((b) => { b.hidden = b.dataset.kind !== kind; return !b.hidden; }), n = fans.length, turn = (n - 1) * 25; { const q = fan.querySelector('circle'); q.setAttribute('stroke-dasharray', `${turn} ${360 - turn}`); q.setAttribute('transform', `rotate(${-turn / 2})`); }
  fan.className = prefs.dial.dock ? `bar ${dial.classList.contains('up') ? 'up' : 'across'}` : 'ring';
  if (!prefs.dial.dock) {
    const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2, want = Math.hypot(W / 2 - cx, H / 2 - cy) < 40 ? -90 : (Math.atan2(H / 2 - cy, W / 2 - cx) * 180) / Math.PI, R = (parseFloat(getComputedStyle(fan).fontSize) || 16) * (prefs.names ? 13 : 7.3);
    const out = (m) => fans.reduce((t, _, i) => { const a = ((m + (i - (n - 1) / 2) * 25) * Math.PI) / 180, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a); return t + Math.max(0, 24 - x, x - W + 24, 24 - y, y - H + 24); }, 0), mid = want + [0, 10, -10, 20, -20, 30, -30, 45, -45, 60, -60, 80, -80].reduce((b, d) => (out(want + d) < out(want + b) - 0.5 ? d : b), 0); // turned so that every button is on the screen
    fan.style.left = `${cx}px`; fan.style.top = `${cy}px`; fan.style.setProperty('--mid', `${mid}deg`);
    fans.forEach((b, i) => b.style.setProperty('--a', `${mid + (i - (n - 1) / 2) * 25}deg`));
    return;
  }
  const w = fan.offsetWidth, h = fan.offsetHeight, p = $(`dial-${kind}`).getBoundingClientRect(), gap = 8;
  fan.style.left = `${clamp(prefs.dial.dock === 'left' ? r.right + gap : prefs.dial.dock === 'right' ? r.left - w - gap : (p.left + p.right - w) / 2, 8, W - w - 8)}px`;
  fan.style.top = `${clamp(prefs.dial.dock === 'top' ? r.bottom + gap : prefs.dial.dock === 'bottom' ? r.top - h - gap : (p.top + p.bottom - h) / 2, 8, H - h - 8)}px`;
}
function showFan(show) { fan.hidden = !show; if (show) { fan.dataset.kind = show; fan.setAttribute('aria-label', show === 'pen' ? 'Pen color and thickness' : 'How to select'); } for (const k of ['pen', 'select']) $(`dial-${k}`).setAttribute('aria-expanded', String(show === k)); if (show) { closePops(); placeFan(); } }

new ResizeObserver(layout).observe(board);

function setTool(t) { prefs.tool = t; savePrefs(); if (t !== 'select') select(big ? pick1(big) : nothing()); if (t !== 'pen') { showFan(false); noGuess(); } look(); }
function step(back) { endWheel(); if (stroke || held) return; const [a, b] = back ? [undo, redo] : [redo, undo], s = a.pop(); if (!s) return; b.push(s); doc = s[back ? 0 : 1]; if (editing && !card(editing)) closeEq(); hideUndo(); autosave(); refresh(true); if (!$('pages').hidden) thumbs(); }

// ---- pages
function leave() { arrow = plop = reading = null; marks = []; endWheel(); closeEq(); noGuess(); fresh = []; made = null; sel = nothing(); big = null; mode = 'move'; acting = solving = false; filling = null; pulling = false; stopReading(); }
function go(i) { if (stroke) return; leave(); doc = { ...doc, cur: clamp(i, 0, doc.pages.length - 1) }; autosave(); refresh(true); home(); }
function newPage() { if (stroke) return; leave(); change(() => { const at = doc.cur + 1; doc = { ...doc, cur: at, pages: [...doc.pages.slice(0, at), emptyPage(), ...doc.pages.slice(at)] }; }); home(); }
function clearPage() { leave(); change(() => setPage(emptyPage())); toast('Page cleared.', 7000, true); home(); }
function deletePage(i) {
  leave();
  change(() => { const pages = doc.pages.filter((_, j) => j !== i); doc = { ...doc, pages: pages.length ? pages : [emptyPage()], cur: clamp(doc.cur > i ? doc.cur - 1 : doc.cur, 0, Math.max(0, pages.length - 1)) }; });
  toast(`Page ${i + 1} deleted.`, 7000, true); home(); thumbs();
}
/** A still copy of a page, for the page list and for printing. */
function still(p, out, T, k, res) {
  const [x0, y0, x1, y1] = extent(p), w = x1 - x0, h = y1 - y0, inner = el('div', { className: 'inner' }), moved = el('div', { className: 'moved' });
  out.style.cssText = `width:${w * k}px;height:${h * k}px`; inner.style.cssText = `width:${w}px;height:${h}px;transform:scale(${k})`; moved.style.cssText = `left:${-x0}px;top:${-y0}px`; inner.append(moved); out.append(inner);
  for (const c of p.cards) {
    const root = el('div', { className: 'block' }); root.style.cssText = `left:${c.x}px;top:${c.y}px;width:${c.w}px`; moved.append(root);
    if (c.type === 'cover') continue;
    if (c.type === 'text') { root.append(words(c, T)); continue; }
    if (c.mini) { const a = area(c), chip = el('div', { className: 'chip' }); chip.innerHTML = chipIcon(c); chip.style.cssText = `display:grid;left:${a[0] - c.x}px;top:${a[1] - c.y}px`; root.append(chip); continue; }
    const box = el('div', { className: 'plot' }), cv = el('canvas'), labels = el('div', { className: 'labels' }), title = el('div', { className: 'title' }), notes = el('div', { className: 'notes' });
    box.style.height = `${c.h}px`; if (c.type === 'graph') title.innerHTML = titleOf(c); box.append(cv, labels); root.append(title, box, notes);
    notes.innerHTML = paintCard(c, cv, labels, T, res).map((s) => `<p>${prose(s)}</p>`).join('');
  }
  const cv = el('canvas', { width: Math.round(w * res), height: Math.round(h * res), className: 'pink' }); inner.append(cv); paintInk(cv, p, T, res, [x0, y0], false);
}
function thumbs() {
  const list = $('pages'); list.replaceChildren();
  doc.pages.forEach((p, i) => {
    const pic = el('div', { className: 'sheet' }), open = btn('', () => { closePops(); go(i); }, { className: 'thumb', 'aria-label': `Page ${i + 1}`, 'aria-current': String(i === doc.cur) });
    open.append(pic, el('span', {}, String(i + 1))); list.append(el('div', { className: 'leaf' }, open, ibtn('trash', `Delete page ${i + 1}`, () => deletePage(i), { className: 'kill' })));
    const [a, b, c, d] = extent(p), k = Math.min(200 / (c - a), 113 / (d - b)); still(p, pic, theme(), k, Math.min(1, k * 2 * dpr));
  });
  list.append(ibtn('add', 'Add a page', () => { closePops(); newPage(); }, { className: 'leaf plus' }));
}
$('pagebar').append(
  ibtn('out', 'Zoom out', () => zoomNow(0.8), { id: 'zoomout' }), ibtn('add', 'Zoom in', () => zoomNow(1.25), { id: 'zoomin' }), ibtn('home', 'Show everything', home, { id: 'home' }), el('hr'),
  ibtn('prev', 'Page before', () => go(doc.cur - 1), { id: 'prev' }), btn('', () => { if (pop('pages', $('count'), thumbs)) $('pages').querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest' }); }, { id: 'count', 'aria-label': 'All pages', 'data-tip': 'All pages' }), ibtn('next', 'Next page', () => go(doc.cur + 1), { id: 'next' }), ibtn('newpage', 'Add a page', newPage),
  el('hr'), ibtn('trash', 'Clear this page', () => (doc.pages.length > 1 ? deletePage(doc.cur) : clearPage()), { id: 'clear' }), ibtn('more', 'More', () => pop('menu', $('more')), { id: 'more' }),
);

// ---- pop-ups
const POPS = ['shapelist', 'toollist', 'pages', 'menu'];
function closePops() { for (const p of POPS) $(p).hidden = true; $('tip').hidden = true; }
/** Open a pop-up beside the button that owns it, always inside the screen. */
function pop(id, by, fill) {
  const p = $(id), show = p.hidden; closePops(); showFan(false);
  if (!show) return false;
  p.hidden = false; fill?.();
  const W = $('app').clientWidth, H = $('app').clientHeight, r = (dial.contains(by) ? dial : $('pagebar')).getBoundingClientRect(), b = by.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight, side = dial.contains(by) && prefs.dial.dock !== 'top' && prefs.dial.dock !== 'bottom';
  p.style.left = `${clamp(side ? (r.left > W / 2 ? r.left - w - 10 : r.right + 10) : (b.left + b.right - w) / 2, 8, Math.max(8, W - w - 8))}px`;
  p.style.top = `${clamp(side ? (r.top + r.bottom - h) / 2 : r.top > H / 2 ? r.top - h - 10 : r.bottom + 10, 8, Math.max(8, H - h - 8))}px`;
  return true;
}
for (const [k, s] of Object.entries(SHAPES)) if (!s.form) $('shapelist').append(btn(s.name, () => { closePops(); closeEq(); addShape(k); }));
$('shapelist').append(el('hr'), btn('Axes', () => { closePops(); closeEq(); addCard({ type: 'graph', eq: '', params: {}, pi: false, view: fitAll([], 600, 420), w: 600, h: 420 }); }), el('hr'));
for (const [n, t] of [['Triangle', 'triangle(3,4,5)'], ['Rectangle', 'rectangle(3,4)'], ['Hexagon', 'polygon(6,2)'], ['Circle', 'circle(2)']]) $('shapelist').append(btn(n, () => { closePops(); closeEq(); addFlat(readShape(t)); }));
const item = (id, label, fn) => $('menu').append(btn(label, () => { closePops(); fn(); }, { id }));
item('m-site', 'Back to Math, derived', () => { location.href = '../'; });
item('m-source', 'Reader license and source', () => { open('https://github.com/PokeJinWWI/math-derived', '_blank', 'noopener'); });
item('m-dark', '', () => { prefs.dark = !prefs.dark; savePrefs(); look(); });
item('m-names', '', () => { prefs.names = !prefs.names; savePrefs(); look(); dialTools.place(); placeTools(); });
item('m-set', 'Settings', settingsBox);
item('m-full', 'Full screen', () => { const q = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); if (q) q.catch(() => toast('This browser doesn\'t allow full screen here.')); else if (!document.fullscreenEnabled) toast('This browser doesn\'t allow full screen here.'); });
item('m-save', 'Save to a file', saveFile);
item('m-open', 'Open a file', () => $('file').click());
item('m-photo', 'Save the page as a picture', () => snapshot(true));
item('m-paper', 'Paper: plain', () => { const l = [undefined, ...PAPERS], paper = l[(l.indexOf(doc.paper) + 1) % l.length]; change(() => { doc = { ...doc, paper }; }); look(); refresh(true); });
item('m-print', 'Print or save as PDF', printAll);
item('m-boards', 'My boards', boardsBox);
item('m-new', 'Start a new board', () => { if (newBoard()) toast('New board started. The one before is in My boards.', 6000); });
item('m-help', 'Help', () => $('help').showModal());
function look() {
  document.documentElement.dataset.theme = prefs.dark ? 'dark' : 'light'; board.dataset.tool = prefs.tool;
  for (const k of ['select', 'pen', 'erase', 'hand']) $(`dial-${k}`).setAttribute('aria-pressed', prefs.tool === k);
  $('dial-pen').style.setProperty('--c', theme()[prefs.color]);
  for (const k of INKS) { const b = $(`c-${k}`); b.setAttribute('aria-pressed', prefs.color === k && !laser && !shaping && !knife); b.setAttribute('aria-label', `${inkName(k)} pen`); b.dataset.tip = inkName(k); b.style.setProperty('--c', theme()[k]); }
  $('laser').setAttribute('aria-pressed', laser); $('shapen').setAttribute('aria-pressed', shaping); $('knife').setAttribute('aria-pressed', knife); for (const k of ['loop', 'box']) $(`pick-${k}`).setAttribute('aria-pressed', (prefs.pick === 'box') === (k === 'box')); if ($('m-paper')) $('m-paper').textContent = `Paper: ${{ grid: 'grid', lines: 'lines' }[doc.paper] || 'plain'}`;
  for (const w of [3, 5, 10]) $(`w-${w}`).setAttribute('aria-pressed', prefs.width === w);
  $('m-dark').textContent = prefs.dark ? 'White board' : 'Dark board'; $('m-names').textContent = prefs.names ? 'Hide names' : 'Show names'; app.classList.toggle('names', !!prefs.names); stripKey = '';
  refresh();
}

// ---- settings: a course, and the topics in it that are switched on
function settingsBox() {
  const d = $('win'), fill = () => {
    const all = Object.entries(COURSES), course = COURSES[prefs.course], pick = (k) => btn(k ? COURSES[k].name : 'None', () => { prefs.course = k; changed(); }, { 'aria-pressed': String((prefs.course || null) === k) });
    const row = ([k, t]) => { const q = el('input', { type: 'checkbox', checked: prefs.topics.includes(k) }); q.addEventListener('change', () => { prefs.topics = q.checked ? [...prefs.topics, k] : prefs.topics.filter((z) => z !== k); changed(); }); return el('label', { className: 'topic' }, q, el('span', {}, t.name, el('small', {}, t.tools.map((z) => TEACH[z].name).join(', ')))); };
    d.replaceChildren(el('h2', {}, 'Settings'), el('p', {}, 'Course'), el('div', { className: 'choices' }, pick(null), ...all.map(([k]) => pick(k))), ...options.filter((o) => !o.when || o.when()).map((o) => { const q = el('input', { type: 'checkbox', checked: !!prefs[o.key] }); q.addEventListener('change', () => { prefs[o.key] = q.checked; for (const v of views.values()) v.drawn = null; stripKey = ''; changed(); refresh(); }); return el('label', { className: 'topic' }, q, el('span', {}, o.name, el('small', {}, o.hint))); }), ...(course ? [el('p', {}, 'Topics'), el('div', { className: 'topics' }, ...Object.entries(course.topics).map(row))] : []), el('div', { className: 'row end' }, btn('Done', () => d.close(), { className: 'main' })));
  }, changed = () => { savePrefs(); fillDial(); look(); fill(); };
  fill(); d.showModal();
}

// ---- names of icons: hover with a mouse, or press and hold
{
  const tip = $('tip'); let timer = 0, held2 = false;
  const show = (b) => { tip.textContent = b.dataset.tip; tip.hidden = false; const r = b.getBoundingClientRect(), W = $('app').clientWidth; tip.style.left = `${clamp((r.left + r.right - tip.offsetWidth) / 2, 6, W - tip.offsetWidth - 6)}px`; tip.style.top = `${r.top > tip.offsetHeight + 12 ? r.top - tip.offsetHeight - 6 : r.bottom + 6}px`; };
  const hide = () => { clearTimeout(timer); tip.hidden = true; };
  document.addEventListener('pointerover', (e) => { const b = e.target.closest?.('[data-tip]'); if (e.pointerType !== 'mouse') return; hide(); if (b && !b.querySelector('small')) timer = setTimeout(() => show(b), 450); });
  document.addEventListener('pointerdown', (e) => { hide(); held2 = false; const b = e.target.closest?.('button[data-tip]'); if (b && e.pointerType !== 'mouse') timer = setTimeout(() => { show(b); held2 = true; }, 500); }, true);
  document.addEventListener('pointerup', () => { clearTimeout(timer); if (held2) setTimeout(hide, 700); }, true);
  document.addEventListener('click', (e) => { if (held2) { held2 = false; e.stopPropagation(); e.preventDefault(); } }, true); // holding shows the name without pressing the button
}

// ---- files and printing
function saveFile() {
  const d = new Date(), name = `math-board-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
  const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(doc)], { type: 'application/json' })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  toast(`Saving ${name}`);
}
$('file').addEventListener('change', async () => {
  const f = $('file').files[0]; $('file').value = '';
  if (!f) return;
  try { const { doc: d, lost } = clean(JSON.parse(await f.text())); leave(); change(() => { doc = d; }); home(); toast(lost ? `Opened, but ${lost} graph or shape could not be read.` : 'Board opened.', 7000, true); } catch { toast('That file isn\'t a Math Board file, so nothing changed.'); }
});
// Several boards. The open one is under KEY, and each of the others has a place of its own in this browser.
const SHELF = 'mathboard-boards', slot = (id) => `mathboard-b-${id}`, nameLike = () => new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric' });
const shelf = (() => { const o = load(SHELF), list = (Array.isArray(o.list) ? o.list : []).filter((b) => typeof b?.id === 'string' && typeof b.name === 'string'), now = typeof o.now?.id === 'string' && typeof o.now.name === 'string' ? o.now : { id: newId(), name: `Board, ${nameLike()}` }; return { now, list: list.filter((b) => b.id !== now.id) }; })();
const saveShelf = () => localStorage.setItem(SHELF, JSON.stringify(shelf)), blank = () => doc.pages.every((p) => !p.cards.length && !p.strokes.length);
/** Puts the open board away and opens another. next: { id, name, doc }. Returns false, with nothing changed, when the browser has no room. */
function swapTo(next, keep = true) {
  const was = shelf.now, put = keep && !blank();
  try { if (put) { localStorage.setItem(slot(was.id), JSON.stringify(doc)); } } catch { localStorage.removeItem(slot(was.id)); toast('This browser has no room for another board. Use More, then Save to a file, and delete one in My boards.', 9000); return false; }
  leave(); shelf.list = [...(put ? [was] : []), ...shelf.list.filter((b) => b.id !== next.id)]; shelf.now = { id: next.id, name: next.name }; doc = next.doc; undo = []; redo = []; saveNow(); try { saveShelf(); localStorage.removeItem(slot(next.id)); } catch { /* told by saveNow */ } look(); home(); refresh(true); return true;
}
const newBoard = () => swapTo({ id: newId(), name: `Board, ${nameLike()}`, doc: emptyDoc() });
function openBoard(b) { let d; try { d = clean(JSON.parse(localStorage.getItem(slot(b.id)))).doc; } catch { toast('That board could not be read.'); return false; } return swapTo({ ...b, doc: d }); }
function boardsBox() {
  const d = $('win'), fill = () => {
    const row = (b, open) => {
      const name = el('input', { type: 'text', value: b.name, 'aria-label': 'Name of the board' }); name.addEventListener('change', () => { b.name = name.value.trim().slice(0, 60) || b.name; name.value = b.name; try { saveShelf(); } catch { /* no room */ } }); let sure = false;
      const kill = ibtn('trash', `Delete ${b.name}`, () => { if (!sure) { sure = true; kill.textContent = 'Delete?'; return; } if (open) { const next = shelf.list[0]; let old = null; if (next) try { old = clean(JSON.parse(localStorage.getItem(slot(next.id)))).doc; } catch { /* it can't be read */ } swapTo(old ? { ...next, doc: old } : { id: newId(), name: `Board, ${nameLike()}`, doc: emptyDoc() }, false); } else { localStorage.removeItem(slot(b.id)); shelf.list = shelf.list.filter((q) => q !== b); saveShelf(); } fill(); });
      return el('div', { className: 'shelf' }, name, open ? el('small', {}, 'Open now') : btn('Open', () => { if (openBoard(b)) d.close(); }), kill);
    };
    d.replaceChildren(el('h2', {}, 'My boards'), row(shelf.now, true), ...shelf.list.map((b) => row(b, false)), el('p', {}, 'Boards are kept in this browser. To keep one for good, open it and use Save to a file.'), el('div', { className: 'row end' }, btn('New board', () => { if (newBoard()) d.close(); }), btn('Done', () => d.close(), { className: 'main' })));
  };
  fill(); d.showModal();
}
/** A picture of what is selected, or of the whole page. */
async function snapshot(whole = false) {
  const own = !whole && some(), s = sel, p0 = page(), p = own ? { cards: p0.cards.filter((c) => s.cards.has(c.id)), strokes: p0.strokes.filter((q) => s.strokes.has(q) || s.cards.has(q.k)) } : p0, T = THEMES.light, out = $('print'), sheet = el('div', { className: 'sheet' }), full = extent(p), b = own ? bounds(p0, s) : full, pad = own ? 16 : 0, tall = own ? Math.max(0, ...p.cards.map((c) => (c.mini ? 0 : note(c)))) : 0, W = Math.ceil(b[2] - b[0] + 2 * pad), H = Math.ceil(b[3] - b[1] + 2 * pad + tall), k = Math.min(2, 4000 / Math.max(W, H));
  document.body.classList.add('printing'); out.replaceChildren(sheet); still(p, sheet, T, 1, k);
  try {
    const flat = sheet.cloneNode(true), from = sheet.querySelectorAll('canvas'); flat.querySelectorAll('canvas').forEach((c, i) => { const m = el('img', { src: from[i].toDataURL() }); m.className = c.className; m.style.cssText = `${c.style.cssText};width:100%;height:100%;display:block`; c.replaceWith(m); });
    const css = [...document.querySelectorAll('style')].map((q) => q.textContent).join('\n'), hold = document.createElement('div'); hold.className = 'printing'; const inner = document.createElement('div'); inner.id = 'print'; inner.style.cssText = `position:absolute;display:block;left:${full[0] - b[0] + pad}px;top:${full[1] - b[1] + pad}px;font-family:inherit`; inner.append(flat); hold.append(inner);
    const style = document.createElement('style'); style.textContent = css; hold.prepend(style); hold.style.cssText = `position:relative;width:${W}px;height:${H}px;overflow:hidden;background:#fff;font-family:${getComputedStyle(document.body).fontFamily.replace(/"/g, "'")}`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject width="100%" height="100%">${new XMLSerializer().serializeToString(hold)}</foreignObject></svg>`, pic = new Image(); pic.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; await pic.decode(); await new Promise((r) => setTimeout(r, 120)); // the fonts inside need a moment
    const cv = el('canvas', { width: Math.round(W * k), height: Math.round(H * k) }), g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(pic, 0, 0, cv.width, cv.height);
    const blob = await new Promise((r) => cv.toBlob(r, 'image/png')), a = el('a', { href: URL.createObjectURL(blob), download: 'math-board.png' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); toast(own ? 'Saved a picture of the selection.' : 'Saved a picture of this page.');
  } catch { toast('This browser can\'t make the picture. Print or save as PDF works instead.', 7000); } finally { document.body.classList.remove('printing'); out.replaceChildren(); }
}
function printAll() {
  const out = $('print'), T = THEMES.light; out.replaceChildren(); document.body.classList.add('printing');
  for (const p of doc.pages) { const [a, b, c, d] = extent(p), sheet = el('div', { className: 'sheet' }); out.append(sheet); still(p, sheet, T, Math.min(960 / (c - a), 690 / (d - b)), 1.6); }
  setTimeout(() => print(), 60);
}
addEventListener('afterprint', () => { document.body.classList.remove('printing'); $('print').replaceChildren(); });

// ---- first screen, help, keys
const tries = ['y = (x^2 - 1)/(x - 2)', 'y = a sin(b x) + d', 'x^2/25 + y^2/9 = 1'];
$('hello').append(el('p', {}, 'Pick up a pen and write, or try an example.'), el('div', {}, ...tries.map((t) => { const b = btn('', () => { openEq(t); $('eqform').requestSubmit(); }); b.innerHTML = tex(readAll(t).eqs[0].tex); return b; }), btn('cuboid(3, 4, 5)', () => addShape('box', { l: 3, w: 4, h: 5 })), btn('Sliced cone', () => addShape('slice'))));
const rowsHelp = [['x^2, x^(1/3)', 'Powers and roots'], ['(x+1)/(x-2)', 'Fractions. Put parentheses around the top and the bottom.'], ['sqrt(x), cbrt(x), |x|', 'Square root, cube root, absolute value'], ['sin(x), sin^2(x), arcsin(x)', 'Trig in radians. For the inverse, type arcsin or sin^-1.'], ['e^x, ln(x), log(x), log_2(x)', 'Exponentials and logarithms. log means base 10.'], ['y = a(x-h)^2 + k', 'Other letters become sliders.'], ['cuboid(3,4,5), cube(3)', 'Length, width, height. A cube needs one side.'], ['prism(6,2,4), pyramid(4,3,5)', 'Number of sides, side length, height'], ['cylinder(2,4), cone(2,4), sphere(2)', 'Radius, then height'], ['triangle(3,4,5), rectangle(3,4), polygon(6,2), circle(2)', 'Flat shapes to spin, fold or pull up'], ['y = x^2 - 3; y = A sin(x) + B', 'Several graphs on one set of axes'], ['y = x^2, x > 0', 'A graph that is only drawn where the condition is true'], ['{x | x > 2}, [0, 5), x < 3', 'A set on a number line. Type in for ∈, inf for ∞ and union for ∪.'], ['{x in Z | x > 2}', 'Number sets: R real, Q rational, Z integers, W whole numbers from 0, N natural numbers from 1'], ['r = 1 + 2cos(θ)', 'A polar curve. Type theta or use the θ key.'], ['x = 3cos(t), y = 2sin(t)', 'A parametric curve']];
$('help').append(el('h2', {}, 'Help'), el('ul', {}, ...['Select: tap something, or draw a loop around it. Its tools appear below it. Tap Select again to drag a rectangle instead of a loop.', 'Drag anything to move it, and drag a corner dot to resize it. To slide a graph\'s axes, pick Pan in its tools first.', 'Interact, on a solid or flat shape, is for turning and changing it: slice, fill, spin, fold, sizes, pull up and its sliders. Drag it to turn it, and drag beside it to move the board. Done goes back to moving it.', 'Scroll with two fingers or the wheel to move around the board, and pinch to zoom. The hand tool does it with one finger, or press the hand and drag to move the board without leaving your tool. Show everything brings it all back.', 'Expand fills the screen with one graph or solid. Minimize turns it into a small icon. Tap the icon to bring it back.', 'Tap the letter or number on a side, a radius or a height to get its slider.', 'Draw a shape or solid and rest the pen for a moment. A button with its name turns it into a clean one. To keep the drawing, just carry on.', 'Pen, then Shape pen: everything you draw becomes a clean shape by itself.', 'Shape cleans up a sketch of a flat shape or a solid. For a flat shape, Spin, Fold or Pull up then makes it a solid. A line drawn across it becomes the fold line.', 'Drop a flat shape on a graph and it lies down on the grid. Then spin it around an axis or another line. Axes, in the shapes list, is an empty graph for this.', '3D axes, in a solid\'s extra tools, puts it at real coordinates.', 'Tap a solid or shape twice to open Interact.', 'Tap an empty place twice to undo, and three times to redo. This works with every tool except the shape pen.', 'Pen, then Knife: draw a line across a solid or shape to cut it straight in, the way you see it. It catches on level, upright and halfway cuts. Then tap it to separate the pieces.', 'Slice: tap three points on a solid, or draw a line across a flat shape. Drag a point to change the cut. After Done, press Drag a piece out, then drag the cut out of the solid to see it flat. That button stays on until you press it again.', 'Cut in half makes an exact half. Press it again for another way. Split then makes two separate pieces.', 'Fill a part: tap it. Fill a face: tap its corners, or its middle. After Done, press Drag a piece out, then drag it. An arrow shows where it came from.', 'Unfold, behind Interact, opens a solid into its net. Press it again to fold it up.', 'A piece with an arrow follows what it came from. Tap the arrow, then Unlink, to change the piece by itself.', 'Solve lists what can be found about a solid or shape. Tap a name to see its value, and tap it again to hide it. Sizes without a number stay letters.', 'Drag two solids together where their faces match, or two flat shapes where their sides match, and they snap. When they make a shape with a name, such as two halves of a sphere, they become that shape. Otherwise, Pull a piece off takes them apart.', 'Hold one graph over another for a moment, then let go, to put both on one set of axes. Separate the graphs undoes it.', 'Shape also makes a single line straight. So does holding still at the end of a line while drawing it.', 'Pen, then Laser pointer, draws lines that fade by themselves.', 'Cover, in a selection\'s extra tools, hides it until you tap it.', 'Check the steps, on typed lines of algebra, says which line doesn\'t follow from the one above.', 'More, then My boards, keeps several boards with names.', 'The trash button deletes this page. Tap the page number to see and delete the others.', 'Tap Pen again for colors, thickness and the shape pen.', 'Drag the center of the dial to move it. At an edge it becomes a bar.', 'More, then Show names, labels every icon. Holding or hovering over one also shows its name.', 'The − and + buttons in the corner zoom the board. While Pan, Rotate or Expand is on, they zoom inside the graph or solid.', 'More, then Settings, has teaching tools for each topic. They all start off.'].map((s) => el('li', {}, s))), el('h2', {}, 'How to type math'), el('p', {}, 'The line under the box shows how the app read your typing. As on a calculator, 1/2x means one half times x.'), el('table', {}, ...rowsHelp.map(([a, b]) => el('tr', {}, el('td', {}, el('code', {}, a)), el('td', {}, b)))), el('div', { className: 'row end' }, btn('Close', () => $('help').close(), { className: 'main' })));
addEventListener('keydown', (e) => {
  if (e.target.matches('input,textarea')) { if (e.key === 'Escape' && e.target === eq) closeEq(); return; }
  if ($('win').open || $('help').open) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'y')) { e.preventDefault(); step(k === 'z' && !e.shiftKey); }
  if ((k === 'delete' || k === 'backspace') && some()) { e.preventDefault(); drop(); }
  if (e.key === 'Escape') { closePops(); showFan(false); if (big) expand(null); else if (acting) interact(false); else if (mode !== 'move') setMode(mode); else select(nothing()); }
});
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.pop,#pagebar,#dial-shapes,#dial-tools,#toast')) closePops(); });

try { const s = localStorage.getItem(KEY); if (s) doc = clean(JSON.parse(s)).doc; } catch { toast('The last board could not be read, so this is a new one.'); }
look(); layout(); home();

