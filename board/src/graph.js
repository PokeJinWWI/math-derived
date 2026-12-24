// Draws a graph card the way the class expects it: axis names at the positive ends, an even number scale,
// dashed asymptotes with their equations. Returns the labels and the notes shown under the graph.
import { members, crossings, famTex } from './analyze.js';
import { snap, K, ktex, kpi, R, kzero, eqTex, lineTex, ptTex } from './num.js';
import { clamp } from './theme.js';
import { holds, wholes } from './sets.js';
import { outlines, curveOf } from './tools/revolve.js';
import { lead, leadAt, leadTex, conclusion } from './tools/endBehavior.js';

const nice = (unit, least) => { for (let e = 1e-6; e < 1e15; e *= 10) for (const m of [1, 2, 5]) if (m * e * unit >= least) return m * e; return 1; };
const PI_STEPS = [[1, 12], [1, 6], [1, 4], [1, 2], [1, 1], [2, 1], [5, 1], [10, 1], [20, 1], [50, 1], [100, 1]];
const tick = (v, step) => { const d = Math.max(0, -Math.floor(Math.log10(step) + 1e-9)); return v.toFixed(Math.min(8, d)).replace('-', '−'); };

/** A number on an axis. Millions and more are written with a power of 10, so they fit. */
const scale = (v, step) => { if (Math.abs(v) < 1e6) return { text: tick(v, step) }; const e = Math.floor(Math.log10(Math.abs(v)) + 1e-9); return { tex: `${+(v / 10 ** e).toPrecision(4)} \\times 10^{${e}}` }; };

export const bounds = (v, w, h) => [v.cx - w / 2 / v.sx, v.cx + w / 2 / v.sx, v.cy - h / 2 / v.sy, v.cy + h / 2 / v.sy];

/** Turning points of a curve that isn't a polynomial or rational, found by looking along it, closely near 0 and more loosely far out. */
function turning(f) {
  const xs = []; for (let i = -240; i <= 240; i++) xs.push(Math.sign(i) * (10 ** (Math.abs(i) / 80) - 1)); // out to 999
  const ys = xs.map(f), out = []; for (let i = 1; i < xs.length - 1; i++) { const [a, b, c] = [ys[i - 1], ys[i], ys[i + 1]]; if ([a, b, c].every(Number.isFinite) && (b - a) * (c - b) < 0 && Math.abs(b) < 1e6 && Math.max(Math.abs(b - a), Math.abs(c - b)) < 1 + Math.abs(b)) out.push([xs[i], b]); }
  return out.length > 8 ? out.filter(([x]) => Math.abs(x) < 10) : out; // one that never stops waving can't be shown whole
}

/** A window that shows the interesting points, with equal units on both axes when that is possible. */
export function fitView(sol, w, h) {
  if (sol.kind === 'conic') {
    const [cx, cy] = sol.center || [0, 0], r = sol.reach || 5;
    const need = [Math.abs(cx) + r * 1.35, Math.abs(cy) + r * 1.35]; // keep the origin in sight
    const far = Math.max(Math.abs(cx), Math.abs(cy)) > 8 * r;
    const s = far ? Math.min(w, h) / 2 / (r * 1.6) : Math.min(w / 2 / Math.max(need[0], 5), h / 2 / Math.max(need[1], 5));
    return far ? { cx, cy, sx: s, sy: s } : { cx: 0, cy: 0, sx: s, sy: s };
  }
  if (sol.trig) {
    const B = Math.abs(sol.trig.v), X = (2 * Math.PI) / B * 1.08, sx = w / 2 / X;
    let top = 0;
    if (!sol.fams.length) for (let i = 0; i <= 200; i++) { const y = sol.f(-X + (i / 100) * X); if (Number.isFinite(y)) top = Math.max(top, Math.abs(y)); }
    const need = Math.max(sol.fams.length ? 5 : 1.5, top * 1.25);
    return { cx: 0, cy: 0, sx, sy: Math.min(sx, h / 2 / need) >= sx * 0.999 ? sx : h / 2 / need };
  }
  const xs = [], ys = [];
  [...sol.va, ...sol.xint].forEach((k) => xs.push(k.v)); sol.holes.forEach((p) => { xs.push(p.x.v); ys.push(p.y.v); }); sol.ha.forEach((k) => ys.push(k.v));
  if (sol.yint) ys.push(sol.yint.v);
  for (const [x, y] of sol.turns || turning(sol.f)) if (Math.abs(x) < 1e5 && Math.abs(y) < 1e6) { xs.push(x); ys.push(y); }
  const m = (a, least) => Math.max(least, ...a.filter((v) => Math.abs(v) < 1e6).map((v) => Math.abs(v) * 1.25));
  const X = m(xs, 10);
  // every branch should come into view, so note how close each one gets to the x-axis
  const cuts = [-X, ...sol.va.map((k) => k.v).filter((v) => Math.abs(v) < X).sort((a, b) => a - b), X];
  if (cuts.length > 2) for (let i = 1; i < cuts.length; i++) { let low = Infinity; for (let j = 1; j < 100; j++) { const y = sol.f(cuts[i - 1] + ((cuts[i] - cuts[i - 1]) * j) / 100); if (Math.abs(y) < low) low = Math.abs(y); } if (low < 1e6) ys.push(low * 1.3); }
  let Y = m(ys, (10 * h) / w);
  // a curve that hardly touches this window, such as y = ln(x) + 100: make it tall enough to reach
  const raw = Array.from({ length: 101 }, (_, i) => sol.f(((i - 50) / 50) * X)).filter((y) => Math.abs(y) < 1e6), at = raw.map(Math.abs).sort((a, b) => a - b), half = (at[Math.floor(at.length / 2)] || 0) * 1.25, usual = (10 * h) / w;
  if (at.length && at[Math.floor(at.length / 5)] > Y) Y = half; else if (Y > usual * 1.5) Y = Math.max(Y, Math.min(half, 3 * Y));
  // a tall window for a curve that stays on one side of the x-axis: don't spend half of it on the empty side
  if (Y > usual * 1.5 && raw.length && !sol.va.length) { const one = raw.every((y) => y >= 0) ? 1 : raw.every((y) => y <= 0) ? -1 : 0; if (one) { const sy = h / (1.18 * Y), sx = w / 2 / X, s = Math.min(sx, sy), even = Math.max(sx, sy) / s < 5; return { cx: 0, cy: one * 0.41 * h / 1.18 / (even ? s : sy), sx: even ? s : sx, sy: even ? s : sy }; } }
  const s = Math.min(w / 2 / X, h / 2 / Y);
  return w / 2 / X / s < 5 && h / 2 / Y / s < 5 ? { cx: 0, cy: 0, sx: s, sy: s } : { cx: 0, cy: 0, sx: w / 2 / X, sy: h / 2 / Y };
}

/** The smallest window that holds both. Used to zoom out, never in. Returns v itself when it already holds the other. */
export function holdBoth(v, u, w, h) {
  const a = bounds(v, w, h), b = bounds(u, w, h), eps = [0.03 * (a[1] - a[0]), 0.03 * (a[3] - a[2])]; if (b.every((q, i) => (i % 2 ? q <= a[i] + eps[i >> 1] : q >= a[i] - eps[i >> 1]))) return v;
  const c = a.map((q, i) => (i % 2 ? Math.max : Math.min)(q, b[i])); let sx = w / (c[1] - c[0]), sy = h / (c[3] - c[2]);
  if (Math.abs(v.sx / v.sy - 1) < 1e-6 && Math.max(sx / sy, sy / sx) < 5) sx = sy = Math.min(sx, sy); // keep equal units
  return { cx: (c[0] + c[1]) / 2, cy: (c[2] + c[3]) / 2, sx, sy };
}
/** One window for several curves: just large enough for each one's own window. */
export function fitAll(sols, w, h) {
  if (!sols.length) return { cx: 0, cy: 0, sx: w / 20, sy: w / 20 };
  if (sols.length === 1) return fitView(sols[0], w, h);
  const b = sols.map((s) => bounds(fitView(s, w, h), w, h)), box = [0, 1, 2, 3].map((i) => (i % 2 ? Math.max : Math.min)(...b.map((q) => q[i])));
  const sx = w / (box[1] - box[0]), sy = h / (box[3] - box[2]), s = Math.min(sx, sy), even = sols.some((q) => q.kind === 'conic') || Math.max(sx, sy) / s < 3;
  return { cx: (box[0] + box[1]) / 2, cy: (box[2] + box[3]) / 2, sx: even ? s : sx, sy: even ? s : sy };
}

/** Samples y = f(x) into pixel polylines. It refines steep parts and lifts the pen at every break. */
export function trace(f, x0, x1, breaks, X, Y, w, h) {
  const runs = [];
  let run = [];
  const lift = () => { if (run.length > 1) runs.push(run); run = []; };
  const at = (x) => { const y = f(x); return Number.isFinite(y) ? [x, clamp(Y(y), -4 * h, 5 * h)] : [x, null]; };
  const put = (p) => run.push([X(p[0]), p[1]]);
  const join = (p, q, depth) => {
    if (p[1] === null && q[1] === null) return;
    if (p[1] === null || q[1] === null) { // edge of the domain
      let a = p, b = q;
      for (let i = 0; i < 60; i++) { const m = at((a[0] + b[0]) / 2); if (m[0] === a[0] || m[0] === b[0]) break; if ((m[1] === null) === (a[1] === null)) a = m; else b = m; }
      if (p[1] === null) { lift(); put(b); join2(b, q, depth); } else { join2(p, a, depth); lift(); }
      return;
    }
    join2(p, q, depth);
  };
  const join2 = (p, q, depth) => {
    const same = (p[1] < 0 && q[1] < 0) || (p[1] > h && q[1] > h);
    if (!same && Math.abs(p[1] - q[1]) > 3) {
      if (depth < 15) { const m = at((p[0] + q[0]) / 2); if (m[0] !== p[0] && m[0] !== q[0]) { if (m[1] === null) { join(p, m, depth + 1); join(m, q, depth + 1); } else { join2(p, m, depth + 1); join2(m, q, depth + 1); } return; } }
      if (Math.abs(p[1] - q[1]) > 6) { lift(); put(q); return; }
    }
    put(q);
  };
  const cuts = [x0, ...breaks.filter((b) => b > x0 && b < x1).sort((a, b) => a - b), x1], real = new Set(breaks);
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i], step = Math.min((x1 - x0) / (w / 1.5), (b - a) / 8), xs = [];
    if (!(step > 0)) continue;
    const n = Math.max(8, Math.round((b - a) / step));
    if (real.has(a)) for (let k = 26; k >= 1; k--) xs.push(a + step / 2 ** k); else xs.push(a);
    for (let k = 1; k < n; k++) xs.push(a + ((b - a) * k) / n);
    if (real.has(b)) for (let k = 1; k <= 26; k++) xs.push(b - step / 2 ** k); else xs.push(b);
    let p = at(xs[0]);
    if (p[1] !== null) put(p);
    for (let k = 1; k < xs.length; k++) { const q = at(xs[k]); join(p, q, 0); p = q; }
    lift();
  }
  return runs;
}

/** card: { view, show, pi }. sols: one for each curve; names: their LaTeX. Draws in logical pixels. */
export function drawGraph(g, card, sols, base, w, h, names = []) {
  let T = base;
  const v = card.view, [x0, x1, y0, y1] = bounds(v, w, h), X = (x) => (x - x0) * v.sx, Y = (y) => (y1 - y) * v.sy;
  const labels = [], named = [], ticks = [], notes = [], avoid = [];
  const stroke = (pts, c, lw, dash = []) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = c; g.lineWidth = lw; g.setLineDash(dash); g.stroke(); g.setLineDash([]); };
  g.fillStyle = T.bg; g.fillRect(0, 0, w, h); g.lineJoin = 'round'; g.lineCap = 'butt';

  // grid and number scale
  const ax = clamp(Y(0), 0, h), ay = clamp(X(0), 0, w), seeX = y0 < 0 && y1 > 0, seeY = x0 < 0 && x1 > 0;
  const steps = [];
  if (card.pi) {
    const [n, d] = PI_STEPS.find(([a, b]) => (a / b) * Math.PI * v.sx >= 58) || [nice(Math.PI * v.sx, 58), 1], s = (n / d) * Math.PI;
    for (let i = Math.ceil(x0 / s); i * s <= x1; i++) steps.push([i * s, { tex: ktex(kpi(R(BigInt(Math.round(n)) * BigInt(i), d))).t }]);
  } else { const s = nice(v.sx, 46); for (let i = Math.ceil(x0 / s); i * s <= x1; i++) steps.push([i * s, scale(i * s, s)]); }
  const sy = nice(v.sy, 40), ys = [];
  for (let i = Math.ceil(y0 / sy); i * sy <= y1; i++) ys.push(i * sy);
  steps.forEach(([x]) => stroke([[X(x), 0], [X(x), h]], T.grid, 1.2)); ys.forEach((y) => stroke([[0, Y(y)], [w, Y(y)]], T.grid, 1.2));
  const arrow = (a, b) => { stroke([a, b], T.axis, 2.2); const t = Math.atan2(b[1] - a[1], b[0] - a[0]); g.beginPath(); g.moveTo(...b); for (const s of [2.7, -2.7]) g.lineTo(b[0] + 14 * Math.cos(t + s), b[1] + 14 * Math.sin(t + s)); g.fillStyle = T.axis; g.fill(); };
  if (seeX) arrow([0, Y(0)], [w - 2, Y(0)]);
  if (seeY) arrow([X(0), h], [X(0), 2]);
  labels.push({ tex: 'x', c: T.axis, at: ax < h - 40 ? [[w - 8, ax + 8, 1, 0]] : [[w - 8, ax - 8, 1, 1]] }, { tex: 'y', c: T.axis, at: ay < w - 40 ? [[ay + 14, 4, 0, 0]] : [[ay - 14, 4, 1, 0]] });
  for (const [x, l] of steps) if (Math.abs(x) * v.sx > 1 && X(x) > 14 && X(x) < w - 34) { if (seeX) stroke([[X(x), ax - 5], [X(x), ax + 5]], T.axis, 2); ticks.push({ ...l, small: true, c: T.axis, drop: true, at: ax < h - 34 ? [[X(x), ax + 7, 0.5, 0]] : [[X(x), ax - 7, 0.5, 1]] }); }
  for (const y of ys) if (Math.abs(y) * v.sy > 1 && Y(y) > 34 && Y(y) < h - 12) { if (seeY) stroke([[ay - 5, Y(y)], [ay + 5, Y(y)]], T.axis, 2); ticks.push({ ...scale(y, sy), small: true, c: T.axis, drop: true, at: ay > 46 ? [[ay - 9, Y(y), 1, 0.5]] : [[ay + 9, Y(y), 0, 0.5]] }); }

  // straight lines across the window: { p, d }
  const inside = ({ p, d }) => { // clip to the window
    let a = -Infinity, b = Infinity;
    for (const [q, s, lo, hi] of [[p[0], d[0], x0, x1], [p[1], d[1], y0, y1]]) {
      if (Math.abs(s) < 1e-15) { if (q < lo || q > hi) return null; continue; }
      const t = [(lo - q) / s, (hi - q) / s].sort((m, n) => m - n); a = Math.max(a, t[0]); b = Math.min(b, t[1]);
    }
    return a < b ? [a, b].map((t) => [X(p[0] + t * d[0]), Y(p[1] + t * d[1])]) : null;
  };
  const dashed = (L, c = T.asym) => {
    const s = inside(L);
    if (!s) return false;
    stroke(s, c, 3, [12, 8]);
    const upright = Math.abs(s[0][0] - s[1][0]) < 1, flat = Math.abs(s[0][1] - s[1][1]) < 1;
    const at = [0.93, 0.07, 0.8, 0.2, 0.68, 0.32].flatMap((t) => {
      const x = s[0][0] + (s[1][0] - s[0][0]) * t, y = s[0][1] + (s[1][1] - s[0][1]) * t;
      return upright ? [[x + 7, y, 0, 0.5], [x - 7, y, 1, 0.5]] : flat ? [[x, y - 5, t > 0.5 ? 1 : 0, 1], [x, y + 5, t > 0.5 ? 1 : 0, 0]] : [[x + 12, y + 8, 0, 0], [x - 12, y - 8, 1, 1], [x + 12, y - 8, 0, 1], [x - 12, y + 8, 1, 0]];
    });
    named.push({ tex: L.tex, c, at, shy: L.shy });
    return true;
  };
  const vert = (k, shy) => ({ p: [k.v, 0], d: [0, 1], tex: eqTex('x', k), shy }), flat = (k) => ({ p: [0, k.v], d: [1, 0], tex: eqTex('y', k) });

  // the curve
  const paint = (pts) => { stroke(pts, T.curve, 4); for (let i = 0, lx = -99, ly = -99; i < pts.length; i++) if (Math.abs(pts[i][0] - lx) + Math.abs(pts[i][1] - ly) > 9) { avoid.push(pts[i]); [lx, ly] = pts[i]; } };
  const show = card.show || {}, dots = [];
  const dot = (x, y, c, open, tag) => {
    const px = X(x.v), py = Y(y.v);
    if (px < 0 || px > w || py < 0 || py > h) return false;
    dots.push([px, py, c, open]);
    named.push({ tex: (tag ? `\\text{${tag} }` : '') + ptTex(x, y), c, dot: [px, py], at: [12, 28, 52, 84].flatMap((r) => [[px + r, py - r, 0, 1], [px - r, py - r, 1, 1], [px + r, py + r, 0, 0], [px - r, py + r, 1, 0], [px, py - r - 4, 0.5, 1], [px, py + r + 4, 0.5, 0], [px + r + 4, py, 0, 0.5], [px - r - 4, py, 1, 0.5]]) });
    return true;
  };
  const count = (list, f, what) => { const hidden = list.filter((q) => !f(q)).length; if (hidden) notes.push(`${hidden === list.length ? (hidden === 1 ? 'The' : 'All') : hidden} ${what} ${hidden === 1 ? 'is' : 'are'} outside this window.`); };

  sols.forEach((sol, which) => {
  const from = notes.length;
  // with several curves, each one's asymptotes and points take its color
  if (sols.length > 1) { const c = base.curves[which % base.curves.length]; T = { ...base, curve: c, asym: c, point: c, hole: c }; }
  if (sol.kind === 'fn') {
    notes.push(...(sol.said || []));
    const far = card.end && which === sols.findIndex((q) => lead(q)) ? lead(sol) : null;
    if (far) { // End behavior: the highest-power term, wide and pale, so the graph can settle onto it
      const runs = trace(leadAt(far), x0, x1, far.p < 0 ? [0] : [], X, Y, w, h); g.globalAlpha = 0.6; runs.forEach((r) => stroke(r, base.hole, 11)); g.globalAlpha = 1;
      const seen = runs.flat().filter(([x, y]) => x > 60 && x < w - 60 && y > 36 && y < h - 40), at = [0.94, 0.06, 0.85, 0.15, 0.75, 0.25].map((t) => seen[Math.floor(t * (seen.length - 1))]).filter(Boolean).flatMap(([x, y]) => [[x + 14, y + 4, 0, 0.5], [x - 14, y + 4, 1, 0.5], [x, y + 14, 0.5, 0], [x, y - 14, 0.5, 1]]);
      if (at.length) named.push({ tex: leadTex(far), c: base.hole, at });
      if (show.answer) notes.push(...conclusion(far));
    }
    const inside2 = (k) => !sol.dom || holds(sol.dom, k.v), fam = sol.fams.flatMap((m) => members(m, x0, x1)).filter(inside2); if (sol.dom && !sol.dom.length) notes.push('No $x$ makes this condition true, so there is no curve.');
    trace(sol.f, x0, x1, [...sol.va, ...fam, ...sol.holes.map((o) => o.x)].map((k) => k.v), X, Y, w, h).forEach(paint);
    if (sol.apart) { const l = wholes(sol.dom, x0, x1); if (l.length > 200) notes.push('Zoom in to see the separate points.'); else for (const n of l) { const y = sol.f(n), px = X(n), py = Y(y); if (Number.isFinite(y) && py >= 0 && py <= h) dots.push([px, py, T.curve]); } } // a graph over the integers is a row of points
    for (const q of sol.ends || []) { const px = X(q.x.v), py = Y(q.y.v); if (px >= 0 && px <= w && py >= 0 && py <= h) dots.push([px, py, T.curve, q.open]); } // where the condition starts and stops
    if (show.asym) {
      const lines = [...sol.va.map((k) => vert(k)), ...sol.ha.map(flat), ...sol.slant.map((s) => ({ p: [0, s.b.v], d: [1, s.m.v], tex: lineTex(s.m, s.b) }))];
      count(lines, dashed, lines.length === 1 ? 'asymptote' : 'asymptotes');
      fam.forEach((k) => dashed(vert(k, fam.length > 7)));
      sol.fams.forEach((m) => notes.push(`Asymptotes: $${famTex(m)}$, where $n$ is any integer.`));
      if (!sol.sure) notes.push(sol.noVA ? 'No vertical asymptotes. The app can\'t be sure about horizontal ones here, so it doesn\'t label any.' : 'The app can\'t be sure about the asymptotes of this equation, so it doesn\'t label any.');
      else if (sol.curved) notes.push(sol.va.length ? 'No horizontal or slant asymptote.' : 'No asymptotes that are lines.');
      else if (!lines.length && !sol.fams.length) notes.push('No asymptotes.');
    }
    if (show.holes) {
      if (sol.holes.length) count(sol.holes, (o) => dot(o.x, o.y, T.hole, true), sol.holes.length === 1 ? 'hole' : 'holes');
      else notes.push(sol.sure || sol.noVA ? 'No holes.' : 'The app can\'t be sure about holes in this equation, so it doesn\'t mark any.');
    }
    if (show.ints) {
      let list = sol.xint;
      if (sol.xfams.length) { list = sol.xfams.flatMap((m) => members(m, x0, x1)).filter(inside2); notes.push(`$x$-intercepts: ${sol.xfams.map((m) => `$${famTex(m)}$`).join(' and ')}, where $n$ is any integer.`); }
      if (!sol.sureX) { list = crossings(sol.f, x0, x1); notes.push('The $x$-intercepts were found by searching this window. There may be others, for example where the curve only touches the axis.'); }
      const zero = K(0); zero.q = [R(0), R(0)];
      if (sol.zero) notes.push('The graph lies on the $x$-axis.');
      else {
        const both = list.some((k) => k.v === 0);
        if (list.length > 12) notes.push('Zoom in to label the $x$-intercepts.'); else count(list, (k) => dot(k, zero, T.point), 'x-intercepts'.replace(/s$/, list.length === 1 ? '' : 's'));
        if (!list.length && sol.sureX && !sol.xfams.length) notes.push('No $x$-intercepts.');
        if (sol.yint) { if (!(both && kzero(sol.yint))) count([sol.yint], (k) => dot(zero, k, T.point), 'y-intercept'); } else notes.push('No $y$-intercept.');
      }
    }
  } else {
    const far = ([a, b]) => Math.max(...[[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([p, q]) => Math.hypot(p - a, q - b)));
    sol.curves.forEach((c) => {
      let r = [];
      for (const [x, y] of c(far)) r.push([clamp(X(x), -20 * w, 20 * w), clamp(Y(y), -20 * h, 20 * h)]);
      paint(r);
    });
    sol.lines.forEach((l) => { const s = inside(l); if (s) paint(s); });
    (sol.dots || []).forEach(([x, y]) => dots.push([X(x), Y(y), T.curve]));
    if (sol.type === 'unsure') notes.push('Rounding makes the shape of this equation uncertain, so the app doesn\'t draw it.');
    const special = ['none', 'point', 'two lines', 'lines'].includes(sol.type);
    if (special) notes.push(...sol.notes);
    if (show.asym) { if (sol.asym.length) count(sol.asym, dashed, 'asymptotes'); else if (sol.type !== 'unsure') notes.push('No asymptotes.'); }
    if (show.points) {
      if (!special) notes.push(...sol.notes);
      const vis = sol.points.length;
      if (vis) count(sol.points, (p) => dot(p.x, p.y, p.n === 'Focus' ? T.hole : T.point, false, p.n), vis === 1 ? 'key point' : 'key points'); else notes.push('No key points to mark.');
      sol.extra.forEach((l) => { if (dashed(l, T.hole)) notes.push(`${l.n}: $${l.tex}$`); });
    }
    if (show.ints) {
      const zero = K(0); zero.q = [R(0), R(0)];
      const xi = sol.xint, yi = sol.yint.filter((k) => !(kzero(k) && xi.some(kzero))), n = xi.length + yi.length;
      if (n) count([...xi.map((k) => [k, zero]), ...yi.map((k) => [zero, k])], ([a, b]) => dot(a, b, T.point), n === 1 ? 'intercept' : 'intercepts'); else notes.push('No intercepts to mark.');
    }
  }
  if (sols.length > 1 && names[which]) for (let i = from; i < notes.length; i++) notes[i] = `$${names[which]}$: ${notes[i]}`;
  });
  // a region under the curve, with a handle at each end
  if (card.area) {
    const cut = outlines(card, curveOf(sols)); g.fillStyle = base.fold;
    for (const { pts } of cut) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.closePath(); g.globalAlpha = 0.32; g.fill(); g.globalAlpha = 1; if (card.area.n) stroke([...pts, pts[0]].map(([x, y]) => [X(x), Y(y)]), base.fold, card.area.n > 24 ? 0.8 : 1.6); }
    if (!cut.length) notes.push('The curve has a break between these two $x$-values. Move one of them.');
    const sol = curveOf(sols); for (const x of [card.area.a, card.area.b]) { const y = sol?.f(x); if (Number.isFinite(y)) stroke([[X(x), Y(0)], [X(x), clamp(Y(y), -9, h + 9)]], base.fold, 3); dots.push([X(x), Y(0), base.fold, true]); named.push({ tex: eqTex('x', snap(x)), c: base.fold, at: [[X(x), Y(0) + 26, 0.5, 0], [X(x), Y(0) - 14, 0.5, 1]] }); }
  }
  // a flat shape lying on the graph
  if (card.flat) {
    const { pts, round } = card.flat, m = [0, 1].map((i) => pts.reduce((s, q) => s + q[i], 0) / pts.length), P = pts.map(([x, y]) => [X(x), Y(y)]);
    g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.globalAlpha = 0.3; g.fillStyle = base.fold; g.fill(); g.globalAlpha = 1; stroke([...P, P[0], P[1]], base.fold, 3.2);
    if (show.corners !== false) (round ? [m] : pts).forEach(([x, y]) => { const px = X(x), py = Y(y); if (px < 0 || px > w || py < 0 || py > h) return; dots.push([px, py, base.fold]); const u = [px - X(m[0]), py - Y(m[1])], l = Math.hypot(...u) || 1, a = l > 1 ? u.map((q) => q / l) : [0.7, -0.7]; named.push({ tex: ptTex(snap(x), snap(y)), c: base.fold, dot: [px, py], at: [14, 30].flatMap((r) => [[px + a[0] * r, py + a[1] * r, 0.5 - 0.5 * a[0], 0.5 - 0.5 * a[1]], [px + r, py - r, 0, 1], [px - r, py - r, 1, 1], [px + r, py + r, 0, 0], [px - r, py + r, 1, 0]]) }); });
  }
  for (const [x, y, c, open] of dots) { g.beginPath(); g.arc(x, y, open ? 8 : 7, 0, 7); g.fillStyle = open ? base.bg : c; g.fill(); g.lineWidth = 3.5; g.strokeStyle = c; if (open) g.stroke(); }
  dots.forEach(([x, y]) => { for (let i = 0; i < 4; i++) avoid.push([x + (i % 2 ? 4 : -4), y + (i > 1 ? 4 : -4)]); });
  return { labels: [...labels, ...named, ...ticks], notes, avoid };
}
