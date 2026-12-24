// Ink to the picture the model expects: cropped to the ink, fitted into 384 by 384, black around it. These are the steps PaddleOCR uses for this family.
export const SIZE = 384;
const MEAN = 0.7931, STD = 0.1738;
/** strokes: [[[x, y, pressure]]]. thick: how thick the line is next to the size of a letter, so the pen and the zoom don't matter. */
/** room: how much empty space is left around the ink. 1 is none. A lone digit is read better with some. */
export function picture(strokes, thick, room = 1) {
  let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity];
  const tall = strokes.map((p) => { let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, y] of p) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } a = Math.min(a, x0); b = Math.min(b, y0); c = Math.max(c, x1); d = Math.max(d, y1); return Math.max(x1 - x0, y1 - y0); }).sort((p, q) => p - q);
  const w = Math.max(tall[tall.length >> 1], Math.max(c - a, d - b) / 40, 0.01) * thick; a -= w / 2; b -= w / 2; c += w / 2; d += w / 2;
  if (room > 1) { const m = (Math.max(c - a, d - b) * (room - 1)) / 2; a -= m; b -= m; c += m; d += m; }
  const k = SIZE / Math.max(c - a, d - b), W = Math.max(1, Math.round((c - a) * k)), H = Math.max(1, Math.round((d - b) * k)), X = (SIZE - W) >> 1, Y = (SIZE - H) >> 1, cv = document.createElement('canvas'); cv.width = cv.height = SIZE;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, SIZE, SIZE); g.fillStyle = '#fff'; g.fillRect(X, Y, W, H);
  g.beginPath(); g.rect(X, Y, W, H); g.clip(); g.translate(X, Y); g.scale(k, k); g.translate(-a, -b); g.fillStyle = g.strokeStyle = '#000'; g.lineCap = g.lineJoin = 'round';
  for (const p of strokes) {
    if (p.length === 1) { g.beginPath(); g.arc(p[0][0], p[0][1], (w * p[0][2]) / 2, 0, 7); g.fill(); continue; }
    for (let i = 1; i < p.length; i++) { const s = p[i - 1], e = p[i], z = p[i - 2], f = z ? [(z[0] + s[0]) / 2, (z[1] + s[1]) / 2] : s; g.lineWidth = w * ((s[2] + e[2]) / 2); g.beginPath(); g.moveTo(f[0], f[1]); g.quadraticCurveTo(s[0], s[1], (s[0] + e[0]) / 2, (s[1] + e[1]) / 2); g.stroke(); }
    const [s, e] = p.slice(-2); g.lineWidth = w * e[2]; g.beginPath(); g.moveTo((s[0] + e[0]) / 2, (s[1] + e[1]) / 2); g.lineTo(e[0], e[1]); g.stroke();
  }
  const q = g.getImageData(0, 0, SIZE, SIZE).data, out = new Float32Array(SIZE * SIZE); for (let i = 0; i < out.length; i++) out[i] = (q[4 * i] / 255 - MEAN) / STD;
  return out;
}
