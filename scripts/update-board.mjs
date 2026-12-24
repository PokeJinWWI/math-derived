// Copies the Math Board app into board/ for students. Handwriting is read on the student's own computer by the offline reader.
// Everything that talks to an AI service is taken out: there is no key, and nothing a student writes is sent anywhere.
// Run `npm run board:update` after changing Math Board. Don't edit board/ by hand: this replaces it.
import { cpSync, existsSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = resolve(process.argv[2] || join(site, '../blackboard_mathtool'));
const out = join(site, 'board'), tmp = join(site, '.board-new');
if (!existsSync(join(from, 'src/main.js'))) throw new Error(`Math Board was not found in ${from}`);

/** Every cut must match exactly once. If Math Board changed too much, stop and leave board/ as it was. */
function cut(text, what, pattern, to) {
  const n = [...text.matchAll(new RegExp(pattern, pattern.flags.replace('g', '') + 'g'))].length;
  if (n !== 1) throw new Error(`Could not take out "${what}" (found ${n} times). Update scripts/update-board.mjs.`);
  return text.replace(pattern, () => to);
}

rmSync(tmp, { recursive: true, force: true });
try {
  const skip = /\.DS_Store$|reader\.test\.js$/;
  for (const d of ['src', 'test']) cpSync(join(from, d), join(tmp, d), { recursive: true, filter: (f) => !skip.test(f) });

  let js = readFileSync(join(tmp, 'src/main.js'), 'utf8');
  // the AI Blackboard talks to an AI service, so no part of it is copied
  js = cut(js, 'the AI Blackboard', /^\/\/ ---- the AI Blackboard\.[\s\S]*?^\/\/ ---- end of the AI Blackboard\n+/m, '');
  js = cut(js, 'the AI Blackboard\'s code', /^import \{ makeWindow, makePlayer \} from '\.\.\/ai\/blackboard\.js';\n/m, '');
  js = cut(js, 'the AI Blackboard\'s button', /^ *if \(helper\?\.plans[^\n]*\n/m, '');
  const look = join(tmp, 'src/style.css'); writeFileSync(look, cut(readFileSync(look, 'utf8'), 'the AI Blackboard\'s look', /^#aiwin \{[\s\S]*?^\.inside [^\n]*\n/m, ''));
  // only the offline reader stays: no pictures of the ink, no requests, no choice between two readers
  js = `// The handwriting reader comes first. It gets its files the first time something is read.\nimport '../reader/page.js';\n${js}`;
  js = cut(js, 'the picture that was sent', /^\/\*\* Only the selected ink, black on white\. \*\/\nfunction picture\(list\) \{\n[\s\S]*?\n\}\n/m, '');
  js = cut(js, 'the requests', /^\/\*\* ask: go to the other reader[^\n]*\nasync function send\(list, ask\) \{\n[\s\S]*?\n\}\n/m, `let firstRead = true;
async function send(list) {
  if (firstRead) toast('Getting the handwriting reader ready. The first time, this downloads about 36 MB.', 9000);
  try { const r = await offline(list); firstRead = false; return r; } catch { throw new Error('The handwriting reader could not start. Check the internet connection and try again, or type with the ƒ button.'); }
}
`);
  js = cut(js, 'the choice of reader', /^if \(local\) queueMicrotask\(\(\) => \{[\s\S]*?\n\}\);\n/m, '');
  js = cut(js, 'the search for the other reader', /^if \(location\.protocol !== 'file:'\) fetch\([^\n]*\n/m, '');
  js = cut(js, 'which reader is first', /\(helper\.offline \|\| !prefs\.online\)/, 'true');
  js = cut(js, 'the note about the reader', /^\/\/ ---- reading handwriting\.[^\n]*\n\/\/ [^\n]*\n/m, '// ---- reading handwriting, on this computer only\n');
  js = js.replace(/\bhelper\b/g, 'inkReader');
  js = cut(js, 'the menu', /^(?=item\('m-dark')/m, "item('m-site', 'Back to Math, derived', () => { location.href = '../'; });\nitem('m-source', 'Reader license and source', () => { open('https://github.com/PokeJinWWI/math-derived', '_blank', 'noopener'); });\n");
  writeFileSync(join(tmp, 'src/main.js'), js);

  // the reader: its code, its engine and its model. In the one-file app these are packed into the page, and here they are files of the site
  const kit = join(tmp, 'reader');
  cpSync(join(from, 'offline'), kit, { recursive: true, filter: (f) => !/\.DS_Store$|build\.mjs$/.test(f) });
  let page = readFileSync(join(kit, 'page.js'), 'utf8');
  page = cut(page, 'the packed worker', /const url = URL\.createObjectURL\([\s\S]*?worker = new Worker\(url\);/, "worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });");
  page = cut(page, 'the packed files', /await ask\(\{ start: [^\n]*\n[^\n]*\n/, 'await ask({ start: true });\n');
  page = cut(page, 'the list of packed files', /const PARTS = \[[^\]]*\], NORMAL/, 'const NORMAL');
  writeFileSync(join(kit, 'page.js'), page);
  let work = readFileSync(join(kit, 'worker.js'), 'utf8');
  work = cut(work, 'the unpacking', /async function bytes\([\s\S]*?\n\}\n/, `import engineFile from './engine/ort-wasm-simd-threaded.wasm?url';
import encoderFile from './model/encoder.onnx?url';
import decoderFile from './model/decoder.onnx?url';
/** One of the reader's own files, from this site. Nothing is ever sent. */
async function bytes(file) { const r = await fetch(new URL(file, import.meta.url)); if (!r.ok) throw new Error('no file'); return new Uint8Array(await r.arrayBuffer()); }
`);
  for (const k of ['engine', 'encoder', 'decoder']) work = cut(work, `the packed ${k}`, new RegExp(`bytes\\(start\\.${k}, true\\)`), `bytes(${k}File)`);
  writeFileSync(join(kit, 'worker.js'), work);

  let html = readFileSync(join(from, 'index.html'), 'utf8');
  html = cut(html, 'the script address', /src="\/src\/main\.js"/, 'src="./src/main.js"');
  html = cut(html, 'the title', /<title>Math Board<\/title>/, '<title>Math Board · Math, derived</title>\n<link rel="icon" type="image/svg+xml" href="/favicon.svg">');
  writeFileSync(join(tmp, 'index.html'), html);

  // the last check: no other place to send anything to, anywhere in the copy. Only the reader may fetch, once, its own files
  const own = 'fetch(new URL(file, import.meta.url))';
  for (const f of readdirSync(tmp, { recursive: true }).filter((x) => /\.(js|html|css)$/.test(x) && !/\.test\.js$/.test(x))) {
    const text = readFileSync(join(tmp, f), 'utf8'), bad = (f === join('reader', 'worker.js') ? text.replace(own, '') : text).match(/\bhelper\b|\/api\/|\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|groq|openrouter|gemini|aiBoard|aiwin|AI Blackboard/i);
    if (bad) throw new Error(`${f} still has "${bad[0]}" in it, so nothing was changed.`);
  }
  rmSync(out, { recursive: true, force: true });
  renameSync(tmp, out);
  console.log('board/ is up to date. It reads handwriting offline, and has nothing that talks to an AI service.');
} catch (e) { rmSync(tmp, { recursive: true, force: true }); console.error(e.message); process.exit(1); }
