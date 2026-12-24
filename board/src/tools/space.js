// The small amount of 3D that graphs need when something on them spins. Everything is in pixels, measured from the
// middle of the card: x to the right, y up, z toward the viewer. That way a graph with uneven units still spins true.
import { glassLayer } from '../glass.js';
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** look: how far the viewer has walked around, and climbed, in radians. [0, 0] is the flat graph. */
export function camera([yaw, pitch], w, h) {
  const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), right = [a, 0, -b], back = [b * c, d, a * c], up = [-b * d, c, -a * d];
  return { right, up, back, P: (p) => [w / 2 + dot(p, right), h / 2 - dot(p, up)] };
}
let pad = null;
/** Paints faces ({ p, n, ns }) as clear glass on a card, with or without WebGL. */
export function glass(g, faces, cam, rgb, alpha, w, h, px) {
  if (!faces.length) return;
  const { back, right, up, P } = cam, light = [-0.42, 0.75, 0.51], W = Math.ceil(w * px), H = Math.ceil(h * px), pic = glassLayer(faces, { rgb, alpha, back, right, up, light, k: 1, w, h, W, H });
  if (pic) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(pic, 0, 0, W, H, 0, 0, W, H); g.restore(); return; }
  pad ||= document.createElement('canvas'); if (pad.width !== W || pad.height !== H) { pad.width = W; pad.height = H; }
  const q = pad.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, W, H); q.setTransform(px, 0, 0, px, 0, 0); q.lineWidth = 1;
  for (const { p, n } of faces) { const lit = 0.62 + 0.38 * Math.abs(dot(n, light)), c = `rgb(${rgb.map((v) => Math.round(v * lit)).join()})`; q.beginPath(); p.forEach((s, i) => (i ? q.lineTo(...P(s)) : q.moveTo(...P(s)))); q.closePath(); q.fillStyle = q.strokeStyle = c; q.fill(); q.stroke(); }
  g.save(); g.globalAlpha = alpha; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(pad, 0, 0); g.restore();
}
