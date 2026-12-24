// Runs TeXlet beside the page, so the board never freezes. Gets the engine, the model and pictures; sends back LaTeX pieces.
import * as ort from './engine/ort.wasm.bundle.min.mjs';
import { vocab } from './model/tokenizer_meta.json';
import { SIZE } from './picture.js';
import { beams, USABLE } from './beam.js';
let enc, dec;
import engineFile from './engine/ort-wasm-simd-threaded.wasm?url';
import encoderFile from './model/encoder.onnx?url';
import decoderFile from './model/decoder.onnx?url';
/** One of the reader's own files, from this site. Nothing is ever sent. */
async function bytes(file) { const r = await fetch(new URL(file, import.meta.url)); if (!r.ok) throw new Error('no file'); return new Uint8Array(await r.arrayBuffer()); }
const LABEL = new Set(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '=', '^', '{', '}', '\\circ', '\\theta', ...'abcdhklmnpqrstxyzABCDEFGHKLMNPQRSTXYZ']);
/** The likely answers, best first. label: only numbers and short names are possible, and one answer is enough. */
async function read(pixels, label) {
  const e = await enc.run({ pixel_values: new ort.Tensor('float32', pixels, [1, 1, SIZE, SIZE]) }), none = () => new ort.Tensor('float32', new Float32Array(0), [1, 16, 0, 24]), first = { past_k_0: none(), past_v_0: none(), past_k_1: none(), past_v_1: none() };
  const step = async (id, past) => { const r = await dec.run({ input_ids: new ort.Tensor('int64', BigInt64Array.of(BigInt(id)), [1, 1]), ...(past || first), ...e }); return { logits: r.logits.data, past: Object.fromEntries(['k_0', 'v_0', 'k_1', 'v_1'].map((k) => [`past_${k}`, r[`present_${k}`]])) }; };
  return label ? (await beams(step, vocab, LABEL, { width: 1 }))[0]?.out || [] : beams(step, vocab, USABLE);
}
onmessage = async ({ data: { id, start, pixels, label } }) => {
  try {
    if (start) { ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = (await bytes(engineFile)).buffer; const o = { executionProviders: ['wasm'] }; enc = await ort.InferenceSession.create(await bytes(encoderFile), o); dec = await ort.InferenceSession.create(await bytes(decoderFile), o); postMessage({ id, out: true }); return; }
    postMessage({ id, out: await read(pixels, label) });
  } catch (e) { postMessage({ id, bad: String(e?.message || e) }); }
};
