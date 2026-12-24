// On-screen keys for the small typing boxes, so a pen is enough. The equation box has its own, larger set.
const NUM = [['7', '8', '9', '⌫:back'], ['4', '5', '6', '◀:left'], ['1', '2', '3', '▶:right'], ['−:-', '0', '.', 'Done:done']];
const SETS = { num: NUM, math: [['π', '÷:/', '(', ')'], ...NUM], text: ['1234567890', 'qwertyuiop', 'asdfghjkl\'', 'zxcvbnm,.?', '$^+-=/()|:'].map((r) => [...r]).concat([['Aa:shift', 'Space: ', 'Enter:\n', '◀:left', '▶:right', '⌫:back']]) };
/** target(): the box being typed in. done(): what the Done key does. */
export function keypad(kind, target, done = () => {}) {
  const el = document.createElement('div'), all = []; let caps = false; el.className = `keys for-${kind}`;
  for (const row of SETS[kind]) {
    const line = document.createElement('div'); el.append(line);
    for (const k of row) {
      const [label, code = label] = k.length > 1 ? k.split(/:([^]+)/) : [k], b = document.createElement('button'); b.type = 'button'; b.textContent = label; line.append(b); all.push([b, code]);
      if (code === 'back') b.setAttribute('aria-label', 'Backspace'); if (code === 'left' || code === 'right') b.setAttribute('aria-label', `Move ${code}`);
      b.addEventListener('pointerdown', (e) => e.preventDefault()); // the box keeps its cursor
      b.addEventListener('click', () => {
        const box = target(); if (!box) return;
        if (code === 'done') { done(); return; }
        if (code === 'shift') { caps = !caps; b.setAttribute('aria-pressed', String(caps)); for (const [q, c] of all) if (/^[a-z]$/.test(c)) q.textContent = caps ? c.toUpperCase() : c; return; }
        let a = box.selectionStart, z = box.selectionEnd;
        if (code === 'left' || code === 'right') { a = Math.max(0, Math.min(box.value.length, a + (code === 'left' ? -1 : 1))); box.focus(); box.setSelectionRange(a, a); return; }
        if (code === 'back') { if (a === z) a = Math.max(0, a - 1); box.setRangeText('', a, z, 'end'); } else box.setRangeText(caps && /^[a-z]$/.test(code) ? code.toUpperCase() : code, a, z, 'end');
        box.focus(); box.dispatchEvent(new Event('input', { bubbles: true }));
      });
    }
  }
  return el;
}
/** Run open() when a pen taps the box. The system keyboard stays away. */
export function penOpens(box, open) { box.addEventListener('pointerdown', (e) => { if (e.pointerType === 'pen') { box.inputMode = 'none'; open(); } }); }
