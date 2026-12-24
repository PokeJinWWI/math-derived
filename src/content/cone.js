import { C, r, range, lerp, TAU } from '../kit.js';
// A plane z = k + m·x slicing the double cone x² + y² = z². On the cone the height is ρ, so
// ρ = k + mρcosθ, or ρ = k/(1 − m cosθ): the tilt m is exactly the eccentricity.
export const cone = (tilt) => ({
  hint: 'Tilt the knife with the slider. Drag the picture to look around.',
  params: { m: [tilt, 0, 1.8, 0.05, r`\text{tilt}`, 'or'] },
  three: { theta: -0.95, phi: 0.36, dist: 13.5, at: [0, 0, 0] },
  draw(g, p) {
    const H = 2.6, k = 0.95, m = p.m;
    for (const s of [1, -1]) {
      g.surface((t, v) => [v * Math.cos(t), v * Math.sin(t), s * v], [0, TAU], [0, H], { c: C.bl, a: 0.22, nu: 48, nv: 6 });
      g.path(range(65, (i) => [H * Math.cos((TAU * i) / 64), H * Math.sin((TAU * i) / 64), s * H]), { c: C.bl, w: 2.5, a: 0.9 });
      for (let i = 0; i < 12; i++) g.seg([0, 0, 0], [H * Math.cos((TAU * i) / 12), H * Math.sin((TAU * i) / 12), s * H], { c: C.bl, w: 1, a: 0.3 });
    }
    const X = 3, x0 = m > 0.01 ? Math.max(-X, (-2.9 - k) / m) : -X, x1 = m > 0.01 ? Math.min(X, (2.9 - k) / m) : X;
    g.poly([[x0, -2.6, k + m * x0], [x1, -2.6, k + m * x1], [x1, 2.6, k + m * x1], [x0, 2.6, k + m * x0]], { c: C.or, fill: 0.2, w: 2 });
    let run = [];
    const flush = () => { if (run.length > 1) g.path(run, { c: C.ye, w: 7 }); run = []; };
    for (let i = 0; i <= 720; i++) { const t = (TAU * i) / 720, d = 1 - m * Math.cos(t), q = k / d; if (Math.abs(d) < 1e-6 || Math.abs(q) > H) { flush(); continue; } run.push([q * Math.cos(t), q * Math.sin(t), q]); }
    flush();
    const name = m < 0.001 ? 'circle' : m < 0.999 ? 'ellipse' : m < 1.001 ? 'parabola' : 'hyperbola', why = m < 0.001 ? 'flat cut' : m < 0.999 ? 'less steep than the cone' : m < 1.001 ? 'exactly as steep as the cone' : 'steeper than the cone, so it cuts both halves';
    g.text([0, 0, 3.15], `${name}: ${why}`, { c: C.ye, size: 1.15 });
  },
});
