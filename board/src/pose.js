// How a sketched solid is turned, and its proportions, found by laying the edges of the clean solid over the drawn lines.
import { basis, defaults } from './solids.js';
import { bodyForm } from './slice.js';
import { clamp } from './theme.js';
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, TAU = 2 * Math.PI;
/** Which sizes may follow the drawing. A cube and a ball have only one shape. */
const FREE = { box: ['l', 'w', 'h'], prism: ['s', 'h'], pyramid: ['s', 'h'], cylinder: ['r', 'h'], cone: ['r', 'h'] };
const half = (v) => clamp(Math.round(v * 2) / 2, 0.5, 12);

/** The edges of a solid as [a, b, the directions of the faces beside it]. Round solids use few sides: only their outline matters here. */
function skeleton(shape, D) {
  if (shape === 'cylinder' || shape === 'cone') {
    const N = 20, z = D.h / 2, at = (i, y, r = D.r) => [r * Math.cos((TAU * i) / N), r * Math.sin((TAU * i) / N), y], up = shape === 'cone' ? D.r / Math.hypot(D.r, D.h) : 0, side = (i) => unit([Math.cos((TAU * (i + 0.5)) / N), Math.sin((TAU * (i + 0.5)) / N), up / Math.sqrt(1 - up * up)]), out = [];
    for (let i = 0; i < N; i++) { const n = side(i), m = side(i - 1); out.push([at(i, -z), at(i + 1, -z), n, [0, 0, -1]]); if (shape === 'cylinder') out.push([at(i, z), at(i + 1, z), n, [0, 0, 1]]); out.push([at(i, -z), shape === 'cone' ? [0, 0, z] : at(i, z), n, m, true]); } return out;
  }
  const { faces, edges } = bodyForm({ shape, dims: D }), n = new Map(faces.map((f) => [f.face, f.n])); return edges.filter((e) => e.of.length > 1).map((e) => [e.a, e.b, n.get(e.of[0]), n.get(e.of[1])]);
}
const DOWN = 1e9;
/** How far the drawing and the solid are apart, for one way of turning it. The solid is moved and sized to fit the drawing's box first. */
function gap(edges, { right, up }, ink, span) {
  const back = cross(right, up), see = [], hid = []; let a = DOWN, b = DOWN, c = -DOWN, d = -DOWN;
  for (const [p, q, n, m, smooth] of edges) {
    const f = dot(n, back) > 1e-6, g = dot(m, back) > 1e-6; if (smooth && f === g) continue; const s = [dot(p, right), dot(p, up), dot(q, right), dot(q, up)]; (f || g ? see : hid).push(s);
    a = Math.min(a, s[0], s[2]); c = Math.max(c, s[0], s[2]); b = Math.min(b, s[1], s[3]); d = Math.max(d, s[1], s[3]);
  }
  const k = span / (Math.hypot(c - a, d - b) || 1), x0 = (a + c) / 2, y0 = (b + d) / 2, place = (s) => { s[0] = (s[0] - x0) * k; s[2] = (s[2] - x0) * k; s[1] = (s[1] - y0) * k; s[3] = (s[3] - y0) * k; }; see.forEach(place); hid.forEach(place);
  const off = (x, y, [p, q, r, s]) => { const u = r - p, v = s - q, l = u * u + v * v, t = l ? Math.min(1, Math.max(0, ((x - p) * u + (y - q) * v) / l)) : 0, m = x - p - t * u, n = y - q - t * v; return m * m + n * n; };
  let sum = 0; for (const [x, y] of ink) { let m = DOWN; for (const s of see) { const t = off(x, y, s); if (t < m) m = t; } let far = Math.sqrt(m); if (far > 0.012 * span) for (const s of hid) { const t = Math.sqrt(off(x, y, s)) + 0.008 * span; if (t < far) far = t; } sum += Math.min(far, 0.2 * span); }
  let miss = 0, all = 0; for (const s of see) { const l = Math.hypot(s[2] - s[0], s[3] - s[1]), n = Math.max(1, Math.round((8 * l) / span)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = s[0] + (s[2] - s[0]) * t, y = s[1] + (s[3] - s[1]) * t; let m = DOWN; for (const [u, v] of ink) { const z = (u - x) ** 2 + (v - y) ** 2; if (z < m) m = z; } miss += Math.min(Math.sqrt(m), 0.2 * span) * (l / n); all += l / n; } }
  return (sum / ink.length + miss / (all || 1)) / span;
}
/** Points at even steps along the drawn lines, centered, y up. */
function sample(strokes, most) {
  const all = strokes.flat(), x = all.map((q) => q[0]), y = all.map((q) => q[1]), box = [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)], c = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], span = Math.hypot(box[2] - box[0], box[3] - box[1]) || 1;
  const long = strokes.reduce((t, s) => t + s.reduce((u, q, i) => (i ? u + Math.hypot(q[0] - s[i - 1][0], q[1] - s[i - 1][1]) : u), 0), 0), step = long / most, out = [];
  for (const s of strokes) { let left = step / 2; for (let i = 1; i < s.length; i++) { const [p, q] = [s[i - 1], s[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); let at = left; for (; at <= l; at += step) out.push([p[0] + ((q[0] - p[0]) * at) / l - c[0], c[1] - p[1] - ((q[1] - p[1]) * at) / l]); left = at - l; } }
  return { ink: out, span };
}
/** One way of turning a solid: which way it faces the viewer (from a point on a ball) and how it is rolled. */
function facing(back, roll) { const e = unit(Math.abs(back[2]) < 0.999 ? cross([0, 0, 1], back) : [1, 0, 0]), f = cross(back, e), c = Math.cos(roll), s = Math.sin(roll); return { right: e.map((v, i) => v * c + f[i] * s), up: f.map((v, i) => v * c - e[i] * s) }; }
function nudge({ right, up }, [a, b, c]) { // small turns around the three directions of the screen
  const back = cross(right, up), r = unit(right.map((v, i) => v + c * up[i] - b * back[i])), u0 = up.map((v, i) => v - c * right[i] + a * back[i]), k = dot(u0, r); return { right: r, up: unit(u0.map((v, i) => v - k * r[i])) };
}
/** People draw things standing up and seen from above. That only decides between ways that fit about equally well. */
function habit(shape, { right, up }) { const back = cross(right, up), solid4 = shape === 'box' || shape === 'cube'; return (solid4 ? 0.03 * (1 - up[2]) + 0.02 * Math.max(0, 0.5 - up[2]) * 10 : 0.004 * (1 - up[2])) + (back[2] < 0 ? 0.006 : 0); }
/**
 * got: what the sketch shows, { shape, dims }. strokes: its lines, y down. Returns { turn, dims } for the clean solid.
 * dims keep their usual overall size, but their proportions follow the drawing.
 */
export function poseOf(got, strokes, { sizes = true } = {}) {
  const { shape } = got; if (!['cube', 'box', 'prism', 'pyramid', 'cylinder', 'cone'].includes(shape) || !strokes.flat().length) return null;
  const D0 = { ...defaults(shape), ...got.dims }, keys = sizes ? FREE[shape] || [] : [], few = sample(strokes, 46), more = sample(strokes, 110); if (few.ink.length < 12) return null;
  const mean = keys.length ? Math.exp(keys.reduce((s, k) => s + Math.log(defaults(shape)[k]), 0) / keys.length) : 1, round = shape === 'cylinder' || shape === 'cone';
  const sized = (q) => { const m = q.reduce((s, v) => s + v, 0) / (q.length || 1); return { ...D0, ...Object.fromEntries(keys.map((k, i) => [k, mean * Math.exp(q[i] - m)])) }; };
  const plan = keys.length === 3 ? [[0, 0, 0], [0.7, 0, 0], [0, 0.7, 0], [0, 0, 0.7], [0.6, 0.6, 0], [0.6, 0, 0.6], [0, 0.6, 0.6]] : keys.length === 2 ? [[0, 0], [0, 0.8], [0, 1.5], [0.6, 0]] : [[]];
  const stretch = (q) => (q.length ? 0.004 * (Math.max(...q) - Math.min(...q)) ** 2 : 0);
  const found = [], N = round ? 10 : 90, R = round ? 24 : 18; // turning a round solid around its own axis changes nothing
  for (const q of plan) {
    const E = skeleton(shape, sized(q)); for (let i = 0; i < N; i++) {
      const z = round ? Math.sin(-1.1 + (2.2 * i) / (N - 1)) : 1 - (2 * i + 1) / N, a = round ? 0 : i * 2.399963, back = [Math.sqrt(1 - z * z) * Math.cos(a), Math.sqrt(1 - z * z) * Math.sin(a), z];
      for (let j = 0; j < R; j++) { const v = facing(back, (TAU * j) / R), h = habit(shape, v); if (h > 0.08) continue; found.push({ q, v, cost: gap(E, v, few.ink, few.span) + h + stretch(q) }); }
    }
  }
  found.sort((a, b) => a.cost - b.cost); const starts = []; for (const f of found) { if (starts.length > 15) break; if (!starts.some((s) => s.q === f.q && dot(s.v.right, f.v.right) + dot(s.v.up, f.v.up) > 1.7)) starts.push(f); }
  const settle = (s, ink, free, rounds) => { // small steps downhill, in every direction that may change
    let { q, v } = s, step = 0.16; const cost = (q2, v2) => gap(skeleton(shape, free ? sized(q2) : s.dims), v2, ink.ink, ink.span) + habit(shape, v2) + stretch(q2); let best = cost(q, v);
    for (let n = 0; n < rounds && step > 0.004; n++) {
      let moved = false; for (let i = 0; i < 3 + (free ? q.length : 0); i++) for (const w of [step, -step]) { const v2 = i < 3 ? nudge(v, [0, 1, 2].map((k) => (k === i ? w : 0))) : v, q2 = i < 3 ? q : q.map((x, k) => (k === i - 3 ? clamp(x + 1.5 * w, -2, 2) : x)), c = cost(q2, v2); if (c < best - 1e-7) { best = c; v = v2; q = q2; moved = true; break; } }
      if (!moved) step /= 2;
    }
    return { q, v, cost: best };
  };
  const best = (l, n) => l.sort((a, b) => a.cost - b.cost).slice(0, n), ends = best(best(best(starts.map((s) => settle(s, few, true, 7)), 4).map((s) => settle(s, few, true, 26)), 1).map((s) => settle(s, more, true, 40)), 1); if (!ends.length) return null;
  const top = ends[0], dims = keys.length ? { ...D0, ...Object.fromEntries(Object.entries(sized(top.q)).filter(([k]) => keys.includes(k)).map(([k, v]) => [k, half(v)])) } : D0, { v, cost } = settle({ ...top, dims }, more, false, 24);
  return { turn: [...v.right, ...v.up], dims, off: cost };
}
/** For tests: the visible edges of a solid as strokes, y down. */
export function traced(card, k = 40, at = [0, 0], hidden = false) { const { right, up, back } = basis(card); return skeleton(card.shape, card.dims).filter(([, , n, m, smooth]) => { const f = dot(n, back) > 1e-6, g = dot(m, back) > 1e-6; return smooth ? f !== g : hidden || f || g; }).map(([p, q]) => [p, q].map((z) => [at[0] + k * dot(z, right), at[1] - k * dot(z, up)])); }
