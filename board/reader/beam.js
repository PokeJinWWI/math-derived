// The most likely answers of the model, not only its first one. Only symbols the board can type are possible answers.
export const USABLE = new Set([...'0123456789abcdefghiklmnopqrstuvwxyzABCDEFGHKLMNPQRSTUVWXYZ()+-./=<>[]^_{|},', '\\frac', '\\cfrac', '\\left', '\\right', '\\sqrt', '\\sin', '\\cos', '\\tan', '\\sec', '\\csc', '\\cot', '\\ln', '\\log', '\\arcsin', '\\arccos', '\\arctan', '\\exp', '\\pi', '\\theta', '\\cdot', '\\times', '\\div', '\\vert', '\\lvert', '\\rvert', '\\mid', '\\{', '\\}', '\\leq', '\\geq', '\\neq', '\\approx', '\\mathrm', '\\operatorname', '\\in', '\\notin', '\\cup', '\\cap', '\\subset', '\\subseteq', '\\emptyset', '\\varnothing', '\\infty', '\\mathbb', '\\mathbf', '\\Bbbk', '\\epsilon', '\\varepsilon', ':', '\\colon']);
const END = 2;
/**
 * step(id, past): { logits, past } for the next piece. Returns up to `width` answers, best first: { out, score, clear }.
 * score: how likely it is, as a logarithm. clear: the model never wanted a symbol that isn't allowed.
 */
export async function beams(step, vocab, allow, { width = 4, most = 200 } = {}) {
  const n = vocab.length, ids = [...Array(n).keys()].filter((i) => i > END && allow.has(vocab[i])); ids.push(END);
  let live = [{ out: [], id: 0, past: null, score: 0, clear: true }]; const done = [];
  for (let turn = 0; turn < most && live.length; turn++) {
    const next = [];
    for (const b of live) {
      const { logits: L, past } = await step(b.id, b.past), s = L.length - n; let top = -Infinity, all = -Infinity; for (const i of ids) top = Math.max(top, L[s + i]); for (let i = 1; i < n; i++) all = Math.max(all, L[s + i]);
      let sum = 0; for (const i of ids) sum += Math.exp(L[s + i] - top);
      for (const i of ids) { const p = L[s + i] - top - Math.log(sum); if (p > -5) next.push({ out: i === END ? b.out : [...b.out, vocab[i]], id: i, past, score: b.score + p, clear: b.clear && all - top < 0.7 }); }
    }
    next.sort((a, b) => b.score - a.score); live = [];
    for (const q of next.slice(0, width)) if (q.id === END) done.push(q); else live.push(q);
    done.sort((a, b) => b.score - a.score); if (done.length >= width || (done.length && live.every((q) => q.score < done[0].score - 5))) break; // nothing left can catch up
  }
  return done.slice(0, width).map(({ out, score, clear }) => ({ out, score, clear }));
}
