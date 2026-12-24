// What the teaching tools share: panes with axes, a pen that draws in each pane's own units, and the plumbing for
// playing and dragging. A tool only has to say what to draw at moment t (0 to 1).
import { drawGraph } from '../graph.js';
import { ktex, kpi, R, near, rnum } from '../num.js';
export const TAU = 2 * Math.PI;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
/** Part i of n equal parts of the motion: 0 before it, 1 after it. */
export const phase = (t, i, n) => ease(t * n - i);
// ---- numbers in LaTeX
export const n2 = (v) => String(+(+v).toFixed(2) + 0);
export const isNice = (v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-7;
/** "= 2.5" when two decimals say it exactly, otherwise "\approx 2.449". */
export const eq = (v) => (isNice(v) ? `= ${n2(v)}` : `\\approx ${v.toFixed(3).replace(/^-(?=0\.000$)/, '')}`);
export const signed = (v) => `${v < 0 ? '-' : '+'} ${n2(Math.abs(v))}`;
/** An angle in radians as a multiple of pi, or null when it isn't a simple one. */
export const piTex = (a, most = 24) => { const r = near(a / Math.PI, most); return r && Math.abs(rnum(r) * Math.PI - a) < 1e-9 ? ktex(kpi(R(r.n, r.d))).t : null; };
export const angTex = (a) => { const s = Math.abs(a) < 1e-12 ? '0' : piTex(a); return s ? `= ${s}` : `\\approx ${a.toFixed(3)}`; };
/** A coefficient in front of something: 1 disappears and -1 is only a sign. */
export const co = (v) => (v === 1 ? '' : v === -1 ? '-' : n2(v));

/** spec: { x: [lo, hi], y: [lo, hi], at: [left, top, width, height] as parts of the card, free: uneven units allowed }. */
export function pane(s, w, h, head = 0) {
  h -= head; const [l, t, pw, ph] = s.at || [0, 0, 1, 1], W = w * pw, H = h * ph, X = w * l, Y = head + h * t, cx = (s.x[0] + s.x[1]) / 2, cy = (s.y[0] + s.y[1]) / 2;
  let sx = W / (s.x[1] - s.x[0]), sy = H / (s.y[1] - s.y[0]); if (!s.free) sx = sy = Math.min(sx, sy);
  return { ...s, X, Y, W, H, view: { cx, cy, sx, sy }, P: ([x, y]) => [X + W / 2 + (x - cx) * sx, Y + H / 2 - (y - cy) * sy], inv: ([x, y]) => [cx + (x - X - W / 2) / sx, cy - (y - Y - H / 2) / sy] };
}
/** Everything a tool draws with. Lengths of lines are in pixels, positions in the pane's units. */
function pens(g, T, p, out) {
  const { P } = p, clipped = (f) => { g.save(); g.beginPath(); g.rect(p.X, p.Y, p.W, p.H); g.clip(); f(); g.restore(); };
  const path = (pts) => { g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(...P(q)) : g.moveTo(...P(q)))); };
  const Q = { ...p,
    line(pts, c, lw = 4, { dash = [], a = 1 } = {}) { if (pts.length < 2) return; clipped(() => { path(pts); g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = lw; g.setLineDash(dash); g.lineCap = g.lineJoin = 'round'; g.stroke(); }); },
    fill(pts, c, a = 0.2) { clipped(() => { path(pts); g.closePath(); g.globalAlpha = a; g.fillStyle = c; g.fill(); }); },
    /** A curve point by point. f(u) gives [x, y]; it lifts where that isn't a number or leaps off the pane. */
    curve(f, a, b, c, lw = 4, o = {}, N = 260) { let run = []; const tall = (p.H * 3) / p.view.sy, flush = () => { if (run.length > 1) Q.line(run, c, lw, o); run = []; }; for (let i = 0; i <= N; i++) { const q = f(a + ((b - a) * i) / N), z = run[run.length - 1]; if (!q.every(Number.isFinite) || Math.abs(q[1] - p.view.cy) > tall * 3) { flush(); continue; } if (z && Math.abs(q[1] - z[1]) > tall / 2) flush(); run.push(q); } flush(); },
    fn(f, c, lw, o) { const e = p.W / 2 / p.view.sx; Q.curve((x) => [x, f(x)], p.view.cx - e, p.view.cx + e, c, lw, o); },
    arrow(a, b, c, lw = 4.5, o = {}) { const [p0, p1] = [P(a), P(b)], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); if (l < 3) return; const u = [(p1[0] - p0[0]) / l, (p1[1] - p0[1]) / l], s = Math.min(16, l * 0.6); g.save(); g.globalAlpha = o.a ?? 1; g.strokeStyle = g.fillStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.setLineDash(o.dash || []); g.beginPath(); g.moveTo(...p0); g.lineTo(p1[0] - u[0] * s * 0.7, p1[1] - u[1] * s * 0.7); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(...p1); g.lineTo(p1[0] - u[0] * s - u[1] * s * 0.45, p1[1] - u[1] * s + u[0] * s * 0.45); g.lineTo(p1[0] - u[0] * s + u[1] * s * 0.45, p1[1] - u[1] * s - u[0] * s * 0.45); g.fill(); g.restore(); },
    dot(q, c, r = 6.5, open = false) { const z = P(q); if (!z.every(Number.isFinite) || z[0] < p.X - 12 || z[0] > p.X + p.W + 12 || z[1] < p.Y - 12 || z[1] > p.Y + p.H + 12) return; g.beginPath(); g.arc(...z, r, 0, 7); g.fillStyle = open ? T.bg : c; g.fill(); if (open) { g.strokeStyle = c; g.lineWidth = 3.5; g.stroke(); } out.avoid.push(z); },
    /** Something to grab. */
    grip(q, c) { Q.dot(q, c, 10, true); },
    /** An arc of r pixels around a point, from one angle to another. */
    arc(q, r, a, b, c, lw = 2.6) { g.beginPath(); g.arc(...P(q), r, -a, -b, b > a); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); },
    square(q, a, c, s = 12) { const [x, y] = P(q), u = [Math.cos(a) * s, -Math.sin(a) * s], v = [u[1], -u[0]]; g.beginPath(); g.moveTo(x + u[0], y + u[1]); g.lineTo(x + u[0] + v[0], y + u[1] + v[1]); g.lineTo(x + v[0], y + v[1]); g.strokeStyle = c; g.lineWidth = 1.8; g.stroke(); },
    /** A label near a point. way: the direction to try first, in radians. */
    tag(tex, q, c, { way = 0.8, r = 13, small, drop } = {}) { const z = P(q); if (!z.every(Number.isFinite)) return; out.labels.push({ tex, c, small, drop, at: [0, 0.8, -0.8, 1.6, -1.6, Math.PI].flatMap((d) => { const u = Math.cos(way + d), v = -Math.sin(way + d); return [[z[0] + r * u, z[1] + r * v, 0.5 - 0.5 * u, 0.5 - 0.5 * v]]; }) }); },
    beside(tex, a, b, c, from, small) { out.labels.push({ tex, c, small, line: [P(a), P(b)], out: P(from) }); },
    mid(tex, q, c, small) { out.labels.push({ tex, c, small, at: [[...P(q), 0.5, 0.5]] }); },
  };
  return Q;
}
/**
 * Turns a short description into a tool.
 * head: height kept for the values above the picture. dims(c), kinds, toggles: { key: [icon, name, on at first] }, panes(c), paint(K, c, T), say(c): the answer,
 * hold(c): points to grab in the first pane, drag(c, point, which, reach): what dragging one changes.
 */
export function make(s) {
  const first = s.kinds && Object.keys(s.kinds)[0], size = s.size || [620, 440], head = s.head ?? 38, dims = (c) => s.dims?.(c) || {};
  return {
    time: 6, slide: 'time', ...s, at: (c) => c.t, move: (c, t) => ({ t }), stops: s.stops || (() => []), dims,
    start(kind = first) { const k = s.kinds?.[kind], c = { type: 'tool', tool: s.id, ...(kind && { kind }), ...(k?.eq && { eq: k.eq }), t: 0, w: size[0], h: size[1] + head }; c.dims = Object.fromEntries(Object.entries(dims(c)).map(([q, d]) => [q, k?.dims?.[q] ?? d[1]])); return c; },
    draw(g, c, T, w, h, px = 1) {
      g.clearRect(0, 0, w, h); const out = { labels: [], avoid: [] }, corner = [];
      const K = { g, w, h, T, t: c.t, d: c.dims, see: (k) => c.show?.[k] ?? s.toggles?.[k]?.[2] ?? true,
        panes: s.panes(c).map((q) => pane(q, w, h, head)),
        /** Axes for pane i. names: what the axes are called. pi: number across in multiples of pi. */
        axes(i, { names = ['x', 'y'], pi = false } = {}) { const p = K.panes[i]; g.save(); g.beginPath(); g.rect(p.X, p.Y, p.W, p.H); g.clip(); g.translate(p.X, p.Y); const o = drawGraph(g, { view: p.view, show: {}, pi, px }, [], T, p.W, p.H); g.restore(); o.labels.forEach((l, j) => { if (j < 2) l.tex = names[j]; l.at = l.at.map(([x, y, a, b]) => [x + p.X, y + p.Y, a, b]); out.late = [...(out.late || []), l]; }); return pens(g, T, p, out); },
        bare: (i) => pens(g, T, K.panes[i], out),
        /** Values above the picture, side by side. row 1 is a second line, for a tool with a taller head. */
        read(tex, c2 = T.line, row = 0) { (corner[row] ||= []).push(`\\textcolor{${c2}}{${tex}}`); },
      };
      s.paint(K, c, T);
      corner.forEach((q, i) => out.labels.unshift({ tex: q.join('\\qquad '), c: T.line, at: [[8, i ? head - 16 : (head - 30 * (corner.length - 1)) / 2, 0, 0.5]] }));
      return { labels: [...out.labels, ...(out.late || [])], notes: c.show?.answer ? s.say(c) : [], avoid: out.avoid };
    },
    tips: s.hold ? (c, w, h) => { const p = pane(s.panes(c)[0], w, h, head); return s.hold(c).map(p.P); } : null,
    swing: s.drag ? (c, at, w, h, catches, i) => { const p = pane(s.panes(c)[0], w, h, head); return s.drag(c, p.inv(at), i, catches / p.view.sx); } : null,
  };
}
/** The nearest of some moments when it is close, otherwise t itself. */
export const settle = (t, spots, e) => spots.reduce((b, s) => (Math.abs(s - t) < Math.abs(b - t) || b === t ? (Math.abs(s - t) < e ? s : b) : b), t);
export const halves = (v) => Math.round(v * 2) / 2;
