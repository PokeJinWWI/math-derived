// Copies the Math Board app into board/ without its AI handwriting reader, for students.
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
  js = cut(js, 'the reader', /\/\/ ---- reading handwriting[\s\S]*?(?=\/\/ ---- the typing box)/, `// ---- messages beside the selection. The handwriting reader is left out of this copy.
let heard = '';
const job = null;
function stopReading() { heard = ''; painting = false; if (from) closeEq(); }
const tell = (s) => { heard = s; refresh(); };

`);
  js = cut(js, 'the reader buttons', /^ *if \(helper\) \{.*\}\n/m, '');
  js = cut(js, 'the reader check', /!!helper, /, '');
  js = cut(js, 'the menu', /^(?=item\('m-dark')/m, "item('m-site', 'Back to Math, derived', () => { location.href = '../'; });\n");
  writeFileSync(join(tmp, 'src/main.js'), js);

  let html = readFileSync(join(from, 'index.html'), 'utf8');
  html = cut(html, 'the script address', /src="\/src\/main\.js"/, 'src="./src/main.js"');
  html = cut(html, 'the title', /<title>Math Board<\/title>/, '<title>Math Board · Math, derived</title>\n<link rel="icon" type="image/svg+xml" href="/favicon.svg">');
  writeFileSync(join(tmp, 'index.html'), html);

  for (const f of readdirSync(join(tmp, 'src'), { recursive: true }).filter((x) => x.endsWith('.js'))) {
    const bad = readFileSync(join(tmp, 'src', f), 'utf8').match(/\bhelper\b|\/api\/|\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon/);
    if (bad) throw new Error(`${f} still has "${bad[0]}" in it, so nothing was changed.`);
  }
  rmSync(out, { recursive: true, force: true });
  renameSync(tmp, out);
  console.log('board/ is up to date, without the AI reader.');
} catch (e) { rmSync(tmp, { recursive: true, force: true }); console.error(e.message); process.exit(1); }
