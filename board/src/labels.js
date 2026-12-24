// KaTeX labels over a canvas. Each label offers a few spots and takes the clearest one.
import katex from 'katex';
const cache = new Map();
export function tex(s, display = false) {
  const k = (display ? 'D' : '') + s;
  if (!cache.has(k)) { if (cache.size > 3000) cache.clear(); cache.set(k, katex.renderToString(s, { displayMode: display, throwOnError: false, output: 'htmlAndMathml' })); }
  return cache.get(k);
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const prose = (s) => s.split('$').map((x, i) => (i % 2 ? tex(x) : esc(x))).join('');

const hit = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
/**
 * labels: { tex | text, c, small, at: [[x, y, ax, ay], ...], drop }
 * (ax, ay) is the anchor inside the label, 0 to 1. drop: leave it out rather than overlap.
 * past: how far labels may reach past the edge of the card.
 * line: [p, q], a line on the card. The label sits beside it and turns with it, always readable from below. out: the side to prefer is the one away from this point.
 * dot: the point it names; L.rect is set to where the label went, so a leader line can be drawn.
 */
export function place(box, labels, w, h, avoid = [], past = 0) {
  const room = [2 - past, 2 - past, w - 2 + past, h - 2 + past];
  box.pool ||= []; box.sizes ||= new Map();
  while (box.pool.length < labels.length) { const s = document.createElement('span'); box.append(s); box.pool.push(s); }
  box.pool.forEach((s, i) => {
    const L = labels[i];
    s.style.display = L ? '' : 'none';
    if (!L) return;
    const key = L.tex ? `$${L.tex}` : L.text, cls = L.small ? 'small' : L.tiny ? 'tiny' : '';
    if (s.key !== key) { if (L.tex) s.innerHTML = tex(L.tex); else s.textContent = L.text; s.key = key; }
    if (s.className !== cls) s.className = cls;
    s.style.color = L.c;
  });
  const ready = !document.fonts || document.fonts.status === 'loaded';
  labels.forEach((L, i) => {
    const key = (L.small ? 's' : L.tiny ? 't' : '') + (L.tex ? `$${L.tex}` : L.text);
    let z = box.sizes.get(key);
    if (!z) { z = [box.pool[i].offsetWidth, box.pool[i].offsetHeight]; if (ready && z[0]) box.sizes.set(key, z); }
    L.size = z;
  });
  const used = [], own = labels.filter((L) => L.dot).map((L) => L.dot), off = ([x, y], r) => Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3]));
  labels.forEach((L, i) => {
    let best = null, cost = Infinity, turn = 0;
    if (L.line) {
      const [p, q] = L.line, len = Math.hypot(q[0] - p[0], q[1] - p[1]), [bw, bh] = L.size; let a = Math.atan2(q[1] - p[1], q[0] - p[0]);
      if (a > Math.PI / 2 - 0.02) a -= Math.PI; if (a <= -Math.PI / 2 - 0.02) a += Math.PI; // never upside down
      if (len < 26) a = 0; // the line points at the viewer
      const n = [-Math.sin(a), Math.cos(a)], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], pref = L.out && (m[0] - L.out[0]) * n[0] + (m[1] - L.out[1]) * n[1] < 0 ? -1 : 1, W = Math.abs(bw * Math.cos(a)) + Math.abs(bh * Math.sin(a)), H = Math.abs(bw * Math.sin(a)) + Math.abs(bh * Math.cos(a));
      turn = a;
      [[0.5, 1], [0.5, -1], [0.34, 1], [0.66, 1], [0.34, -1], [0.66, -1]].forEach(([t, s], j) => {
        const d = s * pref * (bh * 0.5 + 3), x = p[0] + (q[0] - p[0]) * t + n[0] * d, y = p[1] + (q[1] - p[1]) * t + n[1] * d, r = [x - W / 2, y - H / 2, x + W / 2, y + H / 2];
        const c = j * 6 + (W * H - hit(r, room)) * 4 + used.reduce((k, u) => k + hit(r, u) * 3, 0);
        if (c < cost) { cost = c; best = r; }
      });
    } else
    for (const [j, [x, y, ax = 0.5, ay = 0.5]] of L.at.entries()) {
      const [bw, bh] = L.size, l = x - bw * ax, t = y - bh * ay, r = [l, t, l + bw, t + bh];
      const out = bw * bh - hit(r, room);
      let c = j * 0.5 + out * 4 + used.reduce((s, u) => s + hit(r, u) * 6, 0);
      if (!L.drop) for (const [px, py] of avoid) if (px > r[0] && px < r[2] && py > r[1] && py < r[3]) c += 40;
      if (L.dot) { const d = off(L.dot, r); if (own.some((q) => q !== L.dot && off(q, r) < d)) c += 250; }
      if (c < cost) { cost = c; best = r; }
    }
    const s = box.pool[i];
    if (!best || (L.drop && cost > 30) || (L.shy && cost > 1500)) { s.style.display = 'none'; return; }
    used.push([best[0] - 2, best[1] - 1, best[2] + 2, best[3] + 1]);
    L.rect = best;
    const x = turn ? (best[0] + best[2] - L.size[0]) / 2 : best[0], y = turn ? (best[1] + best[3] - L.size[1]) / 2 : best[1];
    s.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${turn ? ` rotate(${turn.toFixed(4)}rad)` : ''}`;
  });
}
