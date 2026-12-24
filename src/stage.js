// Puts the Pen's triangles on screen with three.js, places KaTeX labels over them, and runs the step tween.
import * as THREE from 'three';
import { Pen } from './pen.js';
import { tex } from './tex.js';
import { C, clamp, partName, relate } from './kit.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export class Stage {
  constructor(el, { onChange = () => {}, onPick = null } = {}) {
    this.el = el; this.onChange = onChange; this.onPick = onPick;
    el.classList.add('stage');
    this.pen = new Pen(); this.t = 0; this.goal = 0; this.orbit = [0, 0]; this.pool = [];
    this.labelBox = document.createElement('div'); this.labelBox.className = 'labels'; this.labelBox.setAttribute('aria-hidden', 'true');
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      el.innerHTML = '<p class="nogl">The animation needs WebGL, which this browser has turned off. The written proof still works.</p>';
      return;
    }
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    this.renderer.setClearColor(new THREE.Color(C.bg));
    el.append(this.renderer.domElement, this.labelBox);
    this.scene = new THREE.Scene();
    this.ortho = new THREE.OrthographicCamera(0, 1, 1, 0, -10, 10);
    this.persp = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
    const mesh = (glass) => {
      const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: glass, depthWrite: !glass }));
      m.frustumCulled = false; m.renderOrder = glass ? 1 : 0; this.scene.add(m); return m;
    };
    this.solid = mesh(false); this.glass = mesh(true);
    this.ro = new ResizeObserver(() => { this.size(); this.frame(); }); this.ro.observe(el);
    this.size(); this.pointer();
    this.loop = this.loop.bind(this);
  }
  size() {
    this.w = this.el.clientWidth || 10; this.h = this.el.clientHeight || 10;
    this.renderer.setSize(this.w, this.h);
  }
  show(scene, params, t) {
    if (!this.renderer) return;
    if (this.sc !== scene) { this.orbit = [0, 0]; this.sc = scene; this.t = reduced.matches ? t : t - 1; }
    this.params = params;
    this.el.style.cursor = scene.three ? 'grab' : '';
    this.go(t);
  }
  /** Animate to step t. Long jumps are not slower than single steps. */
  go(t, instant = false) {
    if (!this.renderer) return;
    this.goal = t;
    if (instant || reduced.matches) this.t = t;
    else if (Math.abs(t - this.t) > 1) this.t = t - Math.sign(t - this.t);
    this.wake();
  }
  wake() { if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(this.loop); } }
  loop(now) {
    this.raf = 0;
    const dt = Math.min(0.2, Math.max(0, (now - this.last) / 1000)); this.last = now;
    const gap = this.goal - this.t, move = dt / 1.15;
    this.t = Math.abs(gap) <= move ? this.goal : this.t + Math.sign(gap) * move;
    this.frame();
    if (this.t !== this.goal || this.fx) this.raf = requestAnimationFrame(this.loop);
  }
  /** Light up a part: by its name if the picture has it, or else by its color. Returns what it matched, or false. */
  flash({ names, color }, strict = false) {
    if (!this.renderer || !this.sc || !this.pen.names || !this.el.clientWidth) return false; // no names yet: nothing has been drawn
    const g = this.pen, byName = names.some((n) => g.names.has(n));
    const labels = this.pool.filter((s) => s.style.display !== 'none' && this.same(s, names, color));
    let c = null;
    if (!byName && !(strict && names.length)) c = color && g.used.has(color) ? color : color === C.te && names.length && g.used.has(C.re) ? C.re : null; // a negative value is red
    if (!byName && !c && !color && labels.length) { const own = labels[0].tint; if (own !== C.wh && own !== C.gy && g.used.has(own)) c = own; }
    const found = byName || !!c || labels.length > 0;
    this.fx = found ? { names, want: color, color: c, byName, shapes: byName || !!c, from: performance.now() } : null;
    this.wake();
    return byName ? 'name' : found;
  }
  /** The same words in another color are another part: sin²θ is not sin 2θ. */
  same(s, names, color) { return names.includes(s.word) && (!color || s.tint === color || s.tint === C.wh || s.tint === C.gy); }
  /** Three soft pulses, or one steady highlight for people who ask for less motion. */
  pulse() {
    const x = (performance.now() - this.fx.from) / 1700;
    if (x >= 1) { this.fx = null; return 0; }
    return reduced.matches ? 0.8 : Math.sin(3 * Math.PI * x) ** 2;
  }
  frame() {
    if (!this.sc || !this.renderer) return;
    const g = this.pen, amt = this.fx ? this.pulse() : 0;
    g.flash = this.fx?.shapes ? { ...this.fx, amt } : null; this.amt = amt;
    g.begin(this.sc, this.params, this.t, this.w, this.h, this.orbit);
    this.sc.draw(g, this.params);
    this.upload(this.solid, g.solid); this.upload(this.glass, g.glass);
    this.glass.material.depthTest = g.three;
    let cam = this.ortho;
    if (g.three) {
      cam = this.persp; cam.aspect = this.w / this.h; cam.fov = g.fov;
      cam.position.set(...g.cam); cam.up.set(...g.up); cam.lookAt(...g.at);
    } else { cam.right = this.w; cam.top = this.h; }
    cam.updateProjectionMatrix();
    this.renderer.render(this.scene, cam);
    this.place(g.labels);
  }
  upload(m, b) {
    const geo = m.geometry;
    if (geo.attributes.position?.array !== b.pos) {
      geo.dispose();
      const G = (m.geometry = new THREE.BufferGeometry());
      G.setAttribute('position', new THREE.BufferAttribute(b.pos, 3).setUsage(THREE.DynamicDrawUsage));
      G.setAttribute('color', new THREE.BufferAttribute(b.col, 4).setUsage(THREE.DynamicDrawUsage));
    }
    const { position, color } = m.geometry.attributes;
    for (const [at, k] of [[position, 3], [color, 4]]) { at.clearUpdateRanges(); at.addUpdateRange(0, b.n * k); at.needsUpdate = true; }
    m.geometry.setDrawRange(0, b.n); m.visible = b.n > 0;
  }
  place(all) {
    // a scale number gives way when a named label needs the same spot
    const wide = (L) => (L.tex.replace(/\\(t?frac|text|sqrt|left|right)/g, '').replace(/\\[a-z]+/gi, 'x').replace(/[{}^_\s]/g, '').length * 4.6 + 6) * L.size;
    const mid = (L) => L.x + (L.at === 'w' ? wide(L) : L.at === 'e' ? -wide(L) : 0);
    const named = all.filter((L) => !L.tick && L.a > 0.3), labels = all.filter((L) => !L.tick || !named.some((N) => Math.abs(N.y - L.y) < 15 && Math.abs(mid(N) - mid(L)) < wide(N) + wide(L)));
    while (this.pool.length < labels.length) { const s = document.createElement('span'); this.labelBox.append(s); this.pool.push(s); }
    this.pool.forEach((s, i) => {
      const L = labels[i];
      if (!L) { s.style.display = 'none'; return; }
      const key = (L.text ? 'T' : 'M') + L.tex;
      if (s.key !== key) { if (L.text) s.textContent = relate(L.tex).replaceAll('\\approx ', '≈'); else s.innerHTML = tex(L.tex, false, false); s.key = key; s.className = L.text ? 'plain' : ''; s.word = partName((s.querySelector('.katex-html') || s).textContent); }
      const f = this.fx, hot = f && (this.same({ word: s.word, tint: L.c }, f.names, f.want) || (!f.byName && f.color && L.c === f.color)), grow = hot ? 1 + 0.4 * this.amt : 1, dim = f && !hot ? 1 - 0.5 * this.amt : 1;
      s.tint = L.c;
      const ax = { w: '0%', e: '-100%' }[L.at] || '-50%', ay = { n: '0%', s: '-100%' }[L.at] || '-50%';
      s.style.cssText = `display:block;opacity:${(L.a * dim).toFixed(3)};color:${L.c};font-size:${L.size}em;transform:translate(${L.x.toFixed(1)}px,${L.y.toFixed(1)}px) translate(${ax},${ay}) scale(${grow.toFixed(3)})`;
    });
  }
  pointer() {
    const el = this.renderer.domElement;
    const pos = (e) => { const b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const hit = ([x, y]) => {
      let best = null, bd = 1e9;
      for (const h of this.pen.handles || []) { const d = Math.hypot(h.x - x, h.y - y); if (d < h.r && d < bd) { best = h; bd = d; } }
      return best;
    };
    let index = -1, orbiting = null, down = null;
    el.addEventListener('pointerdown', (e) => {
      const q = pos(e), h = hit(q);
      down = h ? null : q;
      if (h && !h.drag) { h.fn(); this.onChange(); this.wake(); return; }
      if (h) index = this.pen.handles.indexOf(h);
      else if (this.pen.three) { orbiting = [e.clientX, e.clientY, ...this.orbit]; el.style.cursor = 'grabbing'; } else return;
      el.setPointerCapture(e.pointerId); e.preventDefault();
    });
    el.addEventListener('pointermove', (e) => {
      const q = pos(e);
      if (index >= 0) {
        const h = this.pen.handles[index];
        if (h) { h.fn(...this.pen.unpx(q[0], this.h - q[1])); this.fit(); this.onChange(); this.wake(); }
      } else if (orbiting) {
        this.orbit = [orbiting[2] - (e.clientX - orbiting[0]) * 0.008, clamp(orbiting[3] + (e.clientY - orbiting[1]) * 0.006, -2, 2)];
        this.wake();
      } else { const h = hit(q); el.style.cursor = h ? (h.drag ? 'grab' : 'pointer') : this.pen.three ? 'grab' : ''; }
    });
    // a click on a label (not a drag) picks that part
    el.addEventListener('click', (e) => {
      const q = pos(e);
      if (!this.onPick || !down || Math.hypot(q[0] - down[0], q[1] - down[1]) > 5) return;
      const s = this.pool.find((x) => { if (x.style.display === 'none' || +x.style.opacity < 0.5) return false; const b = x.getBoundingClientRect(); return e.clientX > b.left - 6 && e.clientX < b.right + 6 && e.clientY > b.top - 6 && e.clientY < b.bottom + 6; });
      if (s) this.onPick({ names: [s.word.replace(/^\+/, '')], color: s.tint === C.wh || s.tint === C.gy ? null : s.tint });
    });
    const up = () => { index = -1; orbiting = null; el.style.cursor = ''; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  /** Keep dragged values inside their slider range and on its step. */
  fit() {
    for (const [k, s] of Object.entries(this.sc.params || {})) {
      const [, lo, hi, step] = s;
      this.params[k] = +clamp(lo + Math.round((clamp(this.params[k], lo, hi) - lo) / step) * step, lo, hi).toFixed(6);
    }
    this.sc.limit?.(this.params); // a scene may tie its values together
  }
  destroy() { cancelAnimationFrame(this.raf); this.ro?.disconnect(); this.renderer?.dispose(); this.renderer?.forceContextLoss(); this.el.replaceChildren(); this.renderer = null; }
}
