// The Pen is an immediate-mode drawing surface. A formula's draw(g, p) runs from scratch every time
// the step, a slider or a dragged point changes. That is what makes every animation scrubbable
// backwards and every picture live at every step.
import { ShapeUtils, Vector2, Color } from 'three';
import { C, partName, clamp, smooth, lerp, range, TAU } from './kit.js';

class Batch {
  constructor() { this.n = 0; this.grow(6000); }
  grow(size) {
    const p = new Float32Array(size * 3), c = new Float32Array(size * 4);
    if (this.pos) { p.set(this.pos); c.set(this.col); }
    this.pos = p; this.col = c; this.size = size;
  }
  v(p, c, a) {
    if (this.n >= this.size) this.grow(this.size * 2);
    const i = this.n++;
    this.pos[i * 3] = p[0]; this.pos[i * 3 + 1] = p[1]; this.pos[i * 3 + 2] = p[2] || 0;
    this.col[i * 4] = c[0]; this.col[i * 4 + 1] = c[1]; this.col[i * 4 + 2] = c[2]; this.col[i * 4 + 3] = a;
  }
}

const colorCache = new Map();
const rgb = (hex) => {
  if (!colorCache.has(hex)) { const c = new Color(hex); colorCache.set(hex, [c.r, c.g, c.b]); }
  return colorCache.get(hex);
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };

export class Pen {
  constructor() { this.solid = new Batch(); this.glass = new Batch(); }

  begin(scene, p, t, w, h, orbit = [0, 0]) {
    this.solid.n = this.glass.n = 0;
    this.labels = []; this.handles = [];
    this.used = new Set(); this.names = new Set(); this.tag = null; // what this frame drew, so a clicked keyword can find it
    this.t = t; this.w = w; this.h = h;
    const on = (k) => this.on(k);
    // A scene is flat or 3D. If its three(p, on) returns nothing, that moment is drawn flat, using view.
    const cam = typeof scene.three === 'function' ? scene.three(p, on) : scene.three;
    this.three = !!cam;
    if (this.three) {
      const v = { theta: -0.9, phi: 0.45, dist: 12, at: [0, 0, 0], turn: 1, ...cam }; // turn: how much of the viewer's own rotation to keep
      const th = v.theta + orbit[0] * v.turn, ph = clamp(v.phi + orbit[1] * v.turn, -1.55, 1.55);
      const dist = v.dist * Math.max(1, 1.25 / (w / h));
      this.back = [Math.cos(ph) * Math.cos(th), Math.cos(ph) * Math.sin(th), Math.sin(ph)];
      this.right = [-Math.sin(th), Math.cos(th), 0];
      this.up = cross(this.back, this.right);
      this.cam = v.at.map((a, i) => a + dist * this.back[i]);
      this.at = v.at; this.fov = 32;
      this.focal = h / 2 / Math.tan((this.fov * Math.PI) / 360);
    } else {
      let [x0, x1, y0, y1] = typeof scene.view === 'function' ? scene.view(p, on) : scene.view;
      if (scene.pad) { // margins in pixels: left, right, bottom, top
        const [l, r, b, t] = scene.pad, ux = (x1 - x0) / Math.max(20, w - l - r), uy = (y1 - y0) / Math.max(20, h - b - t);
        x0 -= l * ux; x1 += r * ux; y0 -= b * uy; y1 += t * uy;
      } else {
        const px = (x1 - x0) * 0.06, py = (y1 - y0) * 0.06;
        x0 -= px; x1 += px; y0 -= py; y1 += py;
      }
      let sx = w / (x1 - x0), sy = h / (y1 - y0);
      if (!scene.stretch) sx = sy = Math.min(sx, sy);
      this.sx = sx; this.sy = sy;
      this.ox = w / 2 - (sx * (x0 + x1)) / 2; this.oy = h / 2 - (sy * (y0 + y1)) / 2;
      this.bounds = [-this.ox / sx, (w - this.ox) / sx, -this.oy / sy, (h - this.oy) / sy];
    }
  }

  // ---- timing: on(k) goes 0 to 1 while step k arrives, and stays 1 afterwards.
  on(k) { return smooth(this.t - k + 1); }
  /** Visible from step a through step b. */
  during(a, b) { return this.on(a) * (1 - this.on(b + 1)); }
  /** A bump that peaks mid-transition into step k: for "look here" emphasis. */
  pulse(k) { const x = clamp(this.t - k + 1); return Math.sin(Math.PI * x); }

  // ---- coordinates
  px(p) {
    if (!this.three) return [p[0] * this.sx + this.ox, p[1] * this.sy + this.oy, 0];
    const d = sub(p, this.cam), z = -dot(d, this.back);
    return [this.w / 2 + (this.focal * dot(d, this.right)) / z, this.h / 2 + (this.focal * dot(d, this.up)) / z, z];
  }
  unpx(x, y) { return [(x - this.ox) / this.sx, (y - this.oy) / this.sy]; }
  /** World length of n pixels (2D, horizontal). */
  u(n) { return n / this.sx; }

  /** Draw a part that has a name, such as 'rs' or 'rs,rx'. Clicking that name in the text lights it up. */
  as(names, fn) {
    const old = this.tag;
    this.tag = names.split(',').map(partName); this.tag.forEach((n) => this.names.add(n));
    fn(); this.tag = old;
  }
  /** The color to draw with. During a highlight the chosen part gets brighter and everything else gets darker. */
  tone(hex) {
    this.used.add(hex);
    const k = rgb(hex), f = this.flash;
    if (!f || hex === C.bg) return k;
    const hot = f.byName ? !!this.tag?.some((n) => f.names.includes(n)) : f.color === hex, to = rgb(hot ? C.wh : C.bg), s = f.amt * (hot ? 0.6 : 0.55);
    return k.map((v, i) => lerp(v, to[i], s));
  }

  batch(a) { return this.three && a > 0.98 ? this.solid : this.glass; }
  tri(a, b, c, col, al) { const B = this.batch(al), k = this.tone(col); B.v(a, k, al); B.v(b, k, al); B.v(c, k, al); }

  // ---- strokes
  path(pts, o = {}) {
    const { c = C.wh, w = 3, a = 1, d = 1, dash = 0, closed = false } = o;
    if (a < 0.004 || d < 0.002 || pts.length < 2) return;
    if (closed) pts = [...pts, pts[0]];
    let q = pts.map((p) => this.px(p));
    const len = [0];
    for (let i = 1; i < q.length; i++) len.push(len[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    const total = len[len.length - 1] * clamp(d);
    if (!(total > 0.01)) return;
    if (dash) {
      const pieces = Math.min(600, Math.ceil(total / (dash * 1.8)));
      for (let i = 0; i < pieces; i++) this.ribbon(this.cut(pts, len, i * dash * 1.8, Math.min(total, i * dash * 1.8 + dash)), c, w, a, false);
    } else this.ribbon(d >= 1 ? pts : this.cut(pts, len, 0, total), c, w, a, closed && d >= 1);
  }
  cut(pts, len, s0, s1) {
    const out = [];
    const at = (s, i) => { const u = (s - len[i - 1]) / (len[i] - len[i - 1] || 1); return pts[i].map((v, k) => lerp(pts[i - 1][k], v, u)); };
    for (let i = 1; i < pts.length; i++) {
      if (len[i] <= s0) continue;
      if (!out.length) out.push(at(s0, i));
      if (len[i] >= s1) { out.push(at(s1, i)); break; }
      out.push(pts[i]);
    }
    return out;
  }
  ribbon(pts, c, w, a, closed) {
    const n = pts.length;
    if (n < 2) return;
    const L = [], Rr = [];
    if (this.three) {
      for (let i = 0; i < n; i++) {
        const P = [pts[i][0], pts[i][1], pts[i][2] || 0];
        const T = sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]);
        const v = sub(P, this.cam), side = unit(cross(T, v)), hw = ((w / 2) * -dot(v, this.back)) / this.focal;
        L.push(P.map((x, k) => x + side[k] * hw)); Rr.push(P.map((x, k) => x - side[k] * hw));
      }
    } else {
      const q = pts.map((p) => this.px(p));
      const dir = (i, j) => { const x = q[j][0] - q[i][0], y = q[j][1] - q[i][1], l = Math.hypot(x, y); return l > 1e-6 ? [x / l, y / l] : null; };
      for (let i = 0; i < n; i++) {
        let d0 = i > 0 ? dir(i - 1, i) : closed ? dir(n - 2, 0) : null;
        let d1 = i < n - 1 ? dir(i, i + 1) : closed ? dir(0, 1) : null;
        d0 = d0 || d1 || [1, 0]; d1 = d1 || d0;
        let nx = -(d0[1] + d1[1]), ny = d0[0] + d1[0];
        const l = Math.hypot(nx, ny);
        if (l < 1e-3) { nx = -d0[1]; ny = d0[0]; } else { nx /= l; ny /= l; }
        const m = (w / 2) / Math.max(0.45, nx * -d0[1] + ny * d0[0]);
        L.push([q[i][0] + nx * m, q[i][1] + ny * m]); Rr.push([q[i][0] - nx * m, q[i][1] - ny * m]);
      }
    }
    for (let i = 1; i < n; i++) { this.tri(L[i - 1], Rr[i - 1], L[i], c, a); this.tri(L[i], Rr[i - 1], Rr[i], c, a); }
  }
  seg(a, b, o) { this.path([a, b], o); }

  arrow(a, b, o = {}) {
    const { c = C.wh, w = 4, a: al = 1, d = 1, head = 15 } = o;
    if (al < 0.004 || d < 0.02) return;
    const e = a.map((v, i) => lerp(v, b[i], clamp(d)));
    const A = this.px(a), E = this.px(e), l = Math.hypot(E[0] - A[0], E[1] - A[1]);
    if (l < 1) return;
    const hd = Math.min(head, l * 0.55), s = (l - hd * 0.85) / l;
    this.path([a, a.map((v, i) => lerp(v, e[i], s))], { c, w, a: al });
    const base = a.map((v, i) => lerp(v, e[i], (l - hd) / l));
    if (this.three) {
      const v = sub(base, this.cam), side = unit(cross(sub(e, a), v)), hw = (hd * 0.42 * -dot(v, this.back)) / this.focal;
      this.tri(e, base.map((x, k) => x + side[k] * hw), base.map((x, k) => x - side[k] * hw), c, al);
    } else {
      const B = this.px(base), nx = (-(E[1] - A[1]) / l) * hd * 0.42, ny = ((E[0] - A[0]) / l) * hd * 0.42;
      this.tri(E, [B[0] + nx, B[1] + ny], [B[0] - nx, B[1] - ny], c, al);
    }
  }

  // ---- areas
  /** Filled polygon with an outline. fill is the fill opacity; w: 0 removes the outline. */
  poly(pts, o = {}) {
    const { c = C.bl, a = 1, fill = 0.28, w = 2.5 } = o;
    if (a < 0.004) return;
    if (fill * a > 0.004) {
      if (this.three) for (let i = 1; i < pts.length - 1; i++) this.tri(pts[0], pts[i], pts[i + 1], c, fill * a);
      else {
        const q = pts.map((p) => this.px(p));
        let area = 0;
        q.forEach((p, i) => { const n = q[(i + 1) % q.length]; area += p[0] * n[1] - n[0] * p[1]; });
        if (Math.abs(area) > 0.5) for (const [i, j, k] of ShapeUtils.triangulateShape(q.map((p) => new Vector2(p[0], p[1])), [])) this.tri(q[i], q[j], q[k], c, fill * a);
      }
    }
    if (w) this.path(pts, { c, w, a, closed: true });
  }
  rect(x, y, w, h, o) { if (Math.abs(w) > 1e-6 && Math.abs(h) > 1e-6) this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], o); }
  arcPts(c, rad, a0, a1) {
    const n = Math.max(3, Math.ceil((Math.abs(a1 - a0) / TAU) * 96));
    return range(n + 1, (i) => { const t = lerp(a0, a1, i / n); return [c[0] + rad * Math.cos(t), c[1] + rad * Math.sin(t), ...(c.length > 2 ? [c[2]] : [])]; });
  }
  arc(c, rad, a0, a1, o) { this.path(this.arcPts(c, rad, a0, a1), o); }
  circle(c, rad, o = {}) {
    if (o.fill) this.poly(this.arcPts(c, rad, 0, TAU).slice(0, -1), { w: 0, ...o });
    if (o.w !== 0) this.path(this.arcPts(c, rad, 0, TAU), o);
  }
  sector(c, rad, a0, a1, o) { if (Math.abs(a1 - a0) > 1e-4) this.poly([c, ...this.arcPts(c, rad, a0, a1)], o); }
  /** Dot with a radius in pixels. */
  dot(p, o = {}) {
    const { c = C.wh, r: rad = 6, a = 1 } = o;
    if (a < 0.004) return;
    const n = 20;
    if (this.three) {
      const z = this.px(p)[2], k = rad / this.focal * z, P = [p[0], p[1], p[2] || 0];
      const pt = (i) => P.map((v, j) => v + k * (Math.cos((TAU * i) / n) * this.right[j] + Math.sin((TAU * i) / n) * this.up[j]) + 0.02 * this.back[j]);
      for (let i = 0; i < n; i++) this.tri(P.map((v, j) => v + 0.02 * this.back[j]), pt(i), pt(i + 1), c, a);
    } else {
      const q = this.px(p), pt = (i) => [q[0] + rad * Math.cos((TAU * i) / n), q[1] + rad * Math.sin((TAU * i) / n)];
      for (let i = 0; i < n; i++) this.tri(q, pt(i), pt(i + 1), c, a);
    }
  }
  /** Angle marker with an optional label at its middle. */
  angle(c, a0, a1, o = {}) {
    const R0 = o.r ?? this.u(34);
    this.sector(c, R0, a0, a1, { c: C.ye, fill: 0.22, w: 0, ...o });
    this.arc(c, R0, a0, a1, { c: C.ye, w: 2.5, ...o });
    if (o.label) { const m = (a0 + a1) / 2, d = R0 + this.u(o.gap ?? 17); this.label([c[0] + d * Math.cos(m), c[1] + d * Math.sin(m)], o.label, { c: o.c || C.ye, a: o.a, size: o.size }); }
  }
  /** Right-angle mark at p, between directions toward q and s. */
  square(p, q, s, o = {}) {
    const k = this.u(o.size || 13), un = (v) => { const l = Math.hypot(v[0] - p[0], v[1] - p[1]) || 1; return [((v[0] - p[0]) / l) * k, ((v[1] - p[1]) / l) * k]; };
    const A = un(q), B = un(s);
    this.path([[p[0] + A[0], p[1] + A[1]], [p[0] + A[0] + B[0], p[1] + A[1] + B[1]], [p[0] + B[0], p[1] + B[1]]], { c: C.gy, w: 2, ...o });
  }

  // ---- graphs
  plot(fn, x0, x1, o = {}) {
    const [, , y0, y1] = this.bounds, H = (y1 - y0) * 2, n = o.n || 220;
    let run = [];
    const flush = () => { if (run.length > 1) this.path(run, { c: C.bl, w: 4, ...o, d: 1 }); run = []; };
    const end = lerp(x0, x1, clamp(o.d ?? 1));
    for (let i = 0; i <= n; i++) {
      const x = lerp(x0, end, i / n), y = fn(x);
      if (!Number.isFinite(y) || y > y1 + H || y < y0 - H) { flush(); continue; }
      if (run.length && Math.abs(y - run[run.length - 1][1]) > (y1 - y0) * 0.9) flush();
      run.push([x, y]);
    }
    flush();
  }
  /** Shaded region between fn and the x-axis (or another function, o.to). */
  area(fn, x0, x1, o = {}) {
    if (Math.abs(x1 - x0) < 1e-6) return;
    const n = 60, to = o.to || (() => 0);
    this.poly([...range(n + 1, (i) => { const x = lerp(x0, x1, i / n); return [x, fn(x)]; }), ...range(n + 1, (i) => { const x = lerp(x1, x0, i / n); return [x, to(x)]; })], { w: 0, ...o });
  }
  /** Axes a grader would accept: arrows and names at the positive ends, a number scale, an even grid. */
  axes(o = {}) {
    // mulY: true y-value of one world unit, for pictures drawn at a reduced height
    const { a = 1, step = 1, x = 'x', y = 'y', nums = true, grid = true, mulY = 1, head = 11, xTicks } = o; // xTicks: [value, name] pairs in place of a number scale
    if (a < 0.01) return;
    const [x0, x1, y0, y1] = this.bounds, one = this.px([1, 1]), z = this.px([0, 0]), ux = one[0] - z[0], uy = one[1] - z[1];
    const nice = (px, least) => { for (let e = 0.01; e < 1e6; e *= 10) for (const m of [1, 2, 5]) if (m * e * px >= 34 && m * e >= least - 1e-9) return m * e; return least; };
    const stepY = mulY === 1 ? o.stepY || step : nice(uy / mulY, 0) / mulY, nx = nice(ux, step), ny = mulY === 1 ? nice(uy, stepY) : stepY;
    if (grid) {
      if (xTicks) for (const [v] of xTicks) this.seg([v, y0], [v, y1], { c: C.dk, w: 1, a: 0.45 * a });
      else for (let i = Math.ceil(x0 / step); i * step <= x1; i++) this.seg([i * step, y0], [i * step, y1], { c: C.dk, w: 1, a: 0.45 * a });
      for (let i = Math.ceil(y0 / stepY); i * stepY <= y1; i++) this.seg([x0, i * stepY], [x1, i * stepY], { c: C.dk, w: 1, a: 0.45 * a });
    }
    const line = (p, q) => (head ? this.arrow(p, q, { c: C.gy, w: 2, a: 0.9 * a, head }) : this.seg(p, q, { c: C.gy, w: 2, a: 0.8 * a }));
    line([x0, 0], [x1 - 3 / ux, 0]); line([0, y0], [0, y1 - 3 / uy]);
    if (x) this.label([x1, 0], x, { c: C.gy, a, dx: -16, dy: 18, size: 0.9 });
    if (y) this.label([0, y1], y, { c: C.gy, a, dx: 18, dy: -16, size: 0.9 });
    if (nums) {
      const T = 4 / uy, S = 4 / ux, edge = 24;
      if (xTicks) for (const [v, name] of xTicks) { if ((x1 - v) * ux > edge) { this.seg([v, -T], [v, T], { c: C.gy, w: 1.5, a }); this.label([v, 0], name, { c: C.gy, a, dy: -15, size: 0.72, tick: true }); } }
      else for (let i = Math.ceil(x0 / nx); i * nx <= x1; i++) { const v = i * nx; if (i && (v - x0) * ux > edge && (x1 - v) * ux > edge + 8) { this.seg([v, -T], [v, T], { c: C.gy, w: 1.5, a }); this.label([v, 0], `${+v.toFixed(3)}`, { c: C.gy, a, dy: -14, size: 0.66, tick: true }); } }
      for (let i = Math.ceil(y0 / ny); i * ny <= y1; i++) { const v = i * ny; if (i && (v - y0) * uy > edge && (y1 - v) * uy > edge + 8) { this.seg([-S, v], [S, v], { c: C.gy, w: 1.5, a }); this.label([0, v], `${+(v * mulY).toFixed(3)}`, { c: C.gy, a, at: 'e', dx: -8, size: 0.66, tick: true }); } }
    }
  }

  // ---- 3D solids
  axes3(L = 3, o = {}) {
    const names = o.names || ['x', 'y', 'z'];
    [[L, 0, 0], [0, L, 0], [0, 0, L]].forEach((e, i) => {
      if (!names[i]) return;
      this.arrow(o.neg === false ? [0, 0, 0] : e.map((v) => -v), e, { c: C.gy, w: 2, head: 10, a: o.a ?? 1 });
      this.label(e.map((v) => v * 1.08), names[i], { c: C.gy, size: 0.85, a: o.a });
    });
  }
  surface(fn, [u0, u1], [v0, v1], o = {}) {
    const { c = C.bl, a = 0.3, nu = 40, nv = 24, color } = o;
    if (a < 0.004) return;
    const P = range(nu + 1, (i) => range(nv + 1, (j) => fn(lerp(u0, u1, i / nu), lerp(v0, v1, j / nv))));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const [p, q, s, t] = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]];
      const n = unit(cross(sub(q, p), sub(t, p))), lit = 0.55 + 0.45 * Math.abs(dot(n, unit([0.5, -0.4, 0.75])));
      const k = (color ? color(p) : this.tone(c)).map((v) => v * lit), B = this.batch(a);
      for (const v of [p, q, s, p, s, t]) B.v(v, k, a);
    }
  }
  box([x, y, z], [dx, dy, dz], o = {}) {
    const { c = C.bl, a = 1, edge = C.bg } = o;
    if (a < 0.004) return;
    const v = (i, j, k) => [x + i * dx, y + j * dy, z + k * dz];
    const faces = [[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1], 1], [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], 0.5], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1], 0.72], [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1], 0.72], [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1], 0.55], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1], 0.55]];
    const base = this.tone(c), B = this.batch(a);
    for (const [A, Bb, Cc, D, lit] of faces) {
      const k = base.map((q) => q * lit), pts = [A, Bb, Cc, D].map((q) => v(...q));
      for (const q of [0, 1, 2, 0, 2, 3]) B.v(pts[q], k, a);
      if (edge) this.path(pts.map((q) => q.map((s, i) => s + 0.004 * this.back[i])), { c: edge, w: 1.6, a, closed: true });
    }
  }

  // ---- text and interaction
  label(p, tex, o = {}) {
    const a = o.a ?? 1;
    if (a < 0.02 || !tex) return;
    const q = this.px(p);
    if (this.three && q[2] <= 0) return;
    const x = q[0] + (o.dx || 0), y = q[1] + (o.dy || 0);
    if (!(x > -30 && x < this.w + 30 && y > -30 && y < this.h + 30)) return;
    this.labels.push({ x, y: this.h - y, tex, a, c: o.c || C.wh, size: o.size || 1, at: o.at || 'c', text: !!o.text, tick: !!o.tick });
  }
  text(p, s, o = {}) { this.label(p, s, { ...o, text: true }); }
  /** Draggable point. fn receives world x, y. Only offered on flat scenes. */
  handle(p, fn, o = {}) {
    const a = o.a ?? 1;
    if (a < 0.5) return;
    this.dot(p, { c: o.c || C.ye, r: 17, a: 0.2 * a }); this.dot(p, { c: o.c || C.ye, r: 8, a });
    this.handles.push({ x: this.px(p)[0], y: this.h - this.px(p)[1], r: 30, fn, drag: true });
  }
  /** Clickable region, radius in pixels. */
  button(p, rad, fn) { const q = this.px(p); this.handles.push({ x: q[0], y: this.h - q[1], r: rad, fn, drag: false }); }
}
