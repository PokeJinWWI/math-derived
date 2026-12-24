// A set of tools that floats as a round dial and becomes a slim bar at an edge of the screen.
// The handle is always in the middle, and stays under the finger that drags it.
import { icon } from './icons.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), M = 8;
/** Which edge the tools belong to when the handle is at (x, y). Leaving an edge takes a longer pull than reaching it. */
export function edgeAt(x, y, W, H, now) {
  const gap = { left: x, right: W - x, top: y, bottom: H - y }, near = Object.keys(gap).reduce((a, b) => (gap[b] < gap[a] ? b : a));
  if (now && gap[now] < 100) return now;
  return gap[near] < 46 ? near : null;
}
/** st: { dock, x, y }, where (x, y) is the middle as a fraction of the screen. */
export function dock(el, st, { save, moved }) {
  const hold = document.createElement('i'); hold.className = 'hold'; hold.dataset.tip = 'Drag to move'; hold.innerHTML = icon('grip');
  const me = { avoid: null, fill(list) {
    const half = Math.ceil(list.length / 2), r = Math.max(3.1, (list.length * 2.85) / (2 * Math.PI)); el.replaceChildren(...list.slice(0, half), hold, ...list.slice(half));
    list.forEach((b, i) => b.style.setProperty('--a', `${(i * 360) / list.length - 180 / list.length}deg`)); el.style.setProperty('--r', `${r}em`); me.place();
  }, place() {
    const W = el.parentElement.clientWidth, H = el.parentElement.clientHeight, side = st.dock;
    el.className = `tools ${side ? `bar ${side === 'left' || side === 'right' ? 'up' : 'across'} ${side}` : 'round'}`;
    const w = el.offsetWidth, h = el.offsetHeight; let x = st.x * W - w / 2, y = st.y * H - h / 2;
    if (side === 'left') x = M; if (side === 'right') x = W - w - M; if (side === 'top') y = M; if (side === 'bottom') y = H - h - M;
    x = clamp(x, M, Math.max(M, W - w - M)); y = clamp(y, M, Math.max(M, H - h - M));
    const a = me.avoid; if (a && x + w > a[0] && x < a[2] && y + h > a[1] && y < a[3]) { if (side === 'bottom' && a[0] - w >= M) x = a[0] - w; else y = Math.max(M, a[1] - h); }
    el.style.left = `${x}px`; el.style.top = `${y}px`; return [x + w / 2, y + h / 2];
  } };
  hold.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    e.preventDefault(); e.stopPropagation(); hold.setPointerCapture(e.pointerId); el.classList.add('moving');
    const r = hold.getBoundingClientRect(), box = el.parentElement.getBoundingClientRect(), off = [(r.left + r.right) / 2 - e.clientX - box.left, (r.top + r.bottom) / 2 - e.clientY - box.top]; let far = false;
    const go = (q) => {
      if (q.pointerId !== e.pointerId || (!far && Math.hypot(q.clientX - e.clientX, q.clientY - e.clientY) < 5)) return;
      far = true; const W = box.width, H = box.height, x = q.clientX + off[0], y = q.clientY + off[1];
      st.dock = edgeAt(q.clientX - box.left, q.clientY - box.top, W, H, st.dock); st.x = clamp(x / W, 0, 1); st.y = clamp(y / H, 0, 1); me.place(); el.classList.add('moving'); moved();
    };
    const end = (q) => {
      if (q.pointerId !== e.pointerId) return;
      hold.removeEventListener('pointermove', go); hold.removeEventListener('pointerup', end); hold.removeEventListener('pointercancel', end);
      if (far) { const [x, y] = me.place(); st.x = x / box.width; st.y = y / box.height; } // remember where it really is, so the next drag starts there
      el.classList.remove('moving'); save(); moved();
    };
    hold.addEventListener('pointermove', go); hold.addEventListener('pointerup', end); hold.addEventListener('pointercancel', end);
  });
  return me;
}
