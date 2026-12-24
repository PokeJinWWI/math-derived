import test from 'node:test';
import assert from 'node:assert/strict';
import { choose, mend } from './choose.js';
import { beams, USABLE } from './beam.js';
const L = (...l) => l.map(([s, score, clear = true]) => ({ out: s.split(' '), score, clear })), read = (...lists) => choose(lists)?.text.replace(/\s+/g, '');

test('names read letter by letter are put together again', () => {
  const say = (s) => mend(s.split(' ')).join(' ');
  assert.equal(say('y = A s i n x + B'), 'y = A \\sin x + B'); assert.equal(say('y = A 5 i n ( x ) + B'), 'y = A \\sin ( x ) + B'); assert.equal(say('y = A s / m x + B'), 'y = A \\sin x + B'); assert.equal(say('y = A S \\sin x'), 'y = A \\sin x');
  for (const same of ['y = 2 x + 5', 'y = 5 m x + b', 'y = a x ^ { 2 }', 'y = m ( x - h ) + k', 'y = \\ln ( x )']) assert.equal(say(same), same);
});
test('the likeliest reading that the board can draw wins', () => {
  assert.equal(read(L(['y = A s / m x + B', -0.8], ['y = A S / m x + B', -2]), L(['y = A s / m x + B', -1])), 'y=Asinx+B');
  assert.equal(read(L(['y = A S \\sin x + B', -0.5]), L(['y = A S \\sin x + B', -0.5])), 'y=Asinx+B');
  assert.equal(read(L(['y = A \\sin x', -0.1]), L(['y = A \\sin x', -0.1])), 'y=Asinx'); assert.equal(read(L(['y = A \\sin ( B x ) + C', -0.1]), L(['y = A \\sin ( B x + C ) + D', -4])), 'y=Asin(Bx)+C');
  assert.equal(read(L(['y = c \\cos x + d', -0.2]), L(['y = c \\cos x + d', -0.2])), 'y=ccosx+d'); // a real c stays
  const sure = (...l) => choose(l).sure; assert.equal(sure(L(['y = x', -0.1]), L(['y = x', -0.1])), true); assert.equal(sure(L(['y = x', -0.1]), L(['y = z', -0.1])), false); assert.equal(sure(L(['y = x', -0.1, false]), L(['y = x', -0.1])), false); assert.equal(sure(L(['y = 5 i n x', -0.1]), L(['y = 5 i n x', -0.1])), false);
  assert.equal(choose([[], []]), null); assert.equal(choose([L(['x ^', -1]), []]), null);
});
test('the search keeps to symbols the board can type, and always finishes', async () => {
  const vocab = ['<s>', '<pad>', '</s>', 'y', '=', '\\beta', 'B', 'x'], want = [3, 4, 5]; // it would like to say y = beta
  const [a] = await beams(async (id, past) => { const at = past ?? 0; return { past: at + 1, logits: vocab.map((_, i) => (at < 3 ? (i === want[at] ? 9 : i === 6 && at === 2 ? 7 : 0) : i === 2 ? 9 : 0)) }; }, vocab, USABLE); assert.deepEqual(a.out, ['y', '=', 'B']); assert.equal(a.clear, false);
  let steps = 0; await beams(async () => { steps++; return { past: 0, logits: vocab.map((_, i) => (i === 7 ? 9 : 0)) }; }, vocab, USABLE, { most: 60 }); assert.ok(steps <= 60 * 4);
});
