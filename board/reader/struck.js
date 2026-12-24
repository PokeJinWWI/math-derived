// The number sets ℤ, ℕ, 𝕎, ℚ and ℝ. Their doubled lines confuse the model: ℤ comes out as 2, 7 or l. A set always follows the sign for "is in",
// so what stands there can only be one of the five, and the directions of its lines say which.
const LOOKS = { 'ℤ': '27zZlLI1', 'ℕ': 'NnMH', '𝕎': 'WwmvVu', 'ℚ': 'QDOoa09qG', 'ℝ': 'RrPBkK' };
/** Which of the sets these strokes look like, or null when it isn't clear. */
export function struck(strokes) {
  const P = strokes.flat(), x = P.map((q) => q[0]), y = P.map((q) => q[1]), w = Math.max(...x) - Math.min(...x) || 1, h = Math.max(...y) - Math.min(...y) || 1, step = Math.hypot(w, h) / 14, part = { flat: 0, up: 0, rise: 0, fall: 0 }; let all = 0, round = false;
  for (const s of strokes) {
    let a = s[0], long = 0, turn = 0, was = null; for (const b of s.slice(1)) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < step) continue; const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.atan2(Math.abs(dy), Math.abs(dx)); part[t < 0.36 ? 'flat' : t > 1.25 ? 'up' : dx * dy < 0 ? 'rise' : 'fall'] += l; all += l; long += l; const way = Math.atan2(dy, dx); if (was !== null) { let d = way - was; d -= 2 * Math.PI * Math.round(d / 2 / Math.PI); if (Math.abs(d) < 1.1) turn += d; } was = way; a = b; }
    if (Math.abs(turn) > 4.6 && Math.hypot(s[0][0] - s[s.length - 1][0], s[0][1] - s[s.length - 1][1]) < 0.35 * long) round = true;
  }
  if (!all) return null; const { flat, up, rise, fall } = Object.fromEntries(Object.entries(part).map(([k, v]) => [k, v / all])); if (round) return 'ℚ';
  if (flat > 0.24 && rise > 0.26 && fall < 0.14 && up < 0.2) return 'ℤ'; if (flat < 0.09 && up > 0.3 && fall > 0.14 && rise < 0.12 && w < 1.15 * h) return 'ℕ'; if (up > 0.24 && flat > 0.09 && fall > 0.08 && rise < 0.25) return 'ℝ'; return null;
}
/** Strokes that overlap from left to right are one sign. */
function signs(strokes) { const l = strokes.map((s) => ({ s: [s], a: Math.min(...s.map((q) => q[0])), b: Math.max(...s.map((q) => q[0])) })).sort((p, q) => p.a - q.a), out = []; for (const q of l) { const o = out[out.length - 1]; if (o && q.a < o.b - 0.12 * Math.min(o.b - o.a, q.b - q.a) - 1e-9) { o.s.push(...q.s); o.b = Math.max(o.b, q.b); } else out.push(q); } return out.map((q) => q.s); }
/** Puts the right set after each "is in". Returns { text, sure }: sure is false when the lines don't settle it. */
export function mendSets(text, strokes) {
  let sure = true; const all = signs(strokes), out = text.replace(/([∈∉]\s*)(ℝ|[A-Za-z0-9])(?=\s*(?:[|},]|$))/g, (m, sign, c, at) => {
    const before = [...text.slice(0, at + sign.length).replace(/\s/g, '')].length, own = all[before], seen = own && struck(own), read = c === 'ℝ' ? c : Object.keys(LOOKS).find((k) => LOOKS[k].includes(c)); if (!read && !seen) return m; if (!read && /[A-Z]/.test(c)) return m; if (seen !== read) sure = false; return sign + (seen || read);
  });
  return { text: out, sure };
}
