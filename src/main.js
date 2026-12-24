import 'katex/dist/katex.min.css';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import './style.css';
import { units, all, bySlug } from './content/index.js';
import { Stage } from './stage.js';
import howTo from './content/howto.js';
import todo from './content/todo.js';
import graphs, { graphScene } from './content/graphs.js';
import { tex, prose, linked } from './tex.js';
import { hero } from './hero.js';
import { linksFor } from './content/connections.js';
import { groups, tipsFor } from './content/calculator.js';
import { groups as mistakeGroups, mistakesFor, graded, direction, turnIn, codes } from './content/mistakes.js';
import { types, typeBySlug, typesFor, chapters, chapterTag, chapterList } from './content/problems/index.js';
import { clamp, relate, f as num, C, partName } from './kit.js';

const app = document.getElementById('app');
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('pd.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('pd.' + k, JSON.stringify(v)); } catch { /* private window: the URL still holds the place */ } },
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let mode = store.get('mode', 'study');
let page = null; // the mounted page: { key, destroy, key handler, go }

const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const find = (slug) => bySlug.get(slug) || typeBySlug.get(slug); // a formula or a problem type
const link = (slug, step) => `#/${mode}/${slug}${step ? '/' + step : ''}`;
const defaults = (s) => Object.fromEntries(Object.entries(s.params || {}).map(([k, v]) => [k, v[0]]));

/** Shrink a formula until it fits its box, so nothing is cut off on phones or projectors. */
function fit(el) {
  el.style.fontSize = '';
  const k = el.firstElementChild;
  if (!k) return;
  const need = Math.max(el.scrollWidth, k.scrollWidth), have = el.clientWidth;
  if (have > 0 && need > have + 1) el.style.fontSize = `${Math.max(0.36, (have / need) * 0.985) * parseFloat(getComputedStyle(el).fontSize)}px`;
}
const fitAll = (root) => root.querySelectorAll('.math').forEach(fit);

function header(crumb = '') {
  return `<header class="top">
    <a class="brand" href="#/">Math, derived</a>
    <nav class="crumb" aria-label="Location">${crumb}</nav>
    <div class="top-right">
      <a class="quiet wide-only" href="#/guide">How to use</a><a class="quiet wide-only" href="#/problems">Problem types</a><a class="quiet wide-only" href="#/mistakes">Mistakes</a><a class="quiet" href="#/calculator">TI-84</a><a class="quiet" href="#/cards">Flashcards</a><a class="quiet wide-only" href="./board/">Math Board</a>
      <div class="modes" role="group" aria-label="Mode">
        <button data-mode="study" aria-pressed="${mode === 'study'}">Study</button>
        <button data-mode="present" aria-pressed="${mode === 'present'}">Present</button>
      </div>
    </div>
  </header>`;
}

const TABS = { approach: 'Approach', memory: 'Memory aid', links: 'Connections', calc: 'TI-84', watch: 'Watch for' };
/** Calculator text: `KEY` becomes a key cap, $...$ becomes math. */
const keys = (t) => t.split('`').map((x, i) => (i % 2 ? `<kbd>${x}</kbd>` : prose(x))).join('');
const tipCard = (t, where) => `<article class="tip"><h3>${t.t}</h3><p>${keys(t.why)}</p>${t.do ? `<ol>${t.do.map((d) => `<li>${keys(d)}</li>`).join('')}</ol>` : `<dl><dt>Not this</dt><dd class="bad">${keys(t.bad)}</dd><dt>Write this</dt><dd class="good">${keys(t.good)}</dd></dl>`}${t.note ? `<p class="caution">${keys(t.note)}</p>` : ''}${where && t.slugs ? `<p class="used">Use it with ${t.slugs.map((s) => `<a href="${link(s)}">${bySlug.get(s).name}</a>`).join(', ')}</p>` : ''}</article>`;

// ------------------------------------------------------------------ home: the formula sheet
function home(anchor) {
  const last = store.get('place', null);
  const f = last && find(last.slug);
  document.title = 'Math, derived';
  app.innerHTML = `${header()}
  <main class="home">
    <section class="hero">
      <div class="hero-copy">
        <h1>Math, derived</h1>
        <p>Pick any formula to see where it comes from, one step at a time.</p>
        ${f ? `<a class="continue" href="${last.hash}"><span>Continue where you left off</span><strong>${f.name}</strong><small>${TABS[last.tab] || (last.memory ? 'Memory aid' : `Step ${last.step} of ${f.steps.length}`)}</small></a>` : `<a class="continue" href="${link('quadratic-formula', 1)}"><span>A good place to start</span><strong>The quadratic formula</strong><small>${bySlug.get('quadratic-formula').steps.length} steps</small></a>`}
      </div>
      <div class="hero-stage"></div>
    </section>
    <p class="also"><a class="quiet" href="#/guide">How to use this website</a><a class="quiet" href="#/problems">Problem types</a><a class="quiet" href="#/mistakes">Common mistakes</a><a class="quiet" href="#/calculator">TI-84 skills</a><a class="quiet" href="#/cards">Flashcards</a><a class="quiet" href="./board/">Math Board</a><a class="quiet" href="#/todo">To-do list</a></p>
    <nav class="unit-nav" aria-label="Units">${units.map((u) => `<a href="#/unit/${u.n}">${u.n}<span>${u.short || u.name}</span></a>`).join('')}</nav>
    ${units.map((u) => `<section class="unit" id="unit-${u.n}" aria-labelledby="uh-${u.n}">
      <div class="unit-head"><h2 id="uh-${u.n}">${u.name}</h2><p>${u.blurb}</p><a class="quiet" href="#/cards/${u.n}">Unit ${u.n} flashcards</a></div>
      <div class="sheet">${u.formulas.map((x) => `<a class="entry" href="${link(x.slug)}"><span>${x.name}</span><div class="math">${tex(x.tex, true)}</div></a>`).join('')}</div>
    </section>`).join('')}
  </main>`;
  const s = new Stage(app.querySelector('.hero-stage'));
  s.show(hero, defaults(hero), 0);
  const refit = () => fitAll(app);
  refit(); document.fonts.ready.then(refit); addEventListener('resize', refit);
  if (anchor) document.getElementById(`unit-${anchor}`)?.scrollIntoView();
  else scrollTo(0, 0);
  return { destroy() { s.destroy(); removeEventListener('resize', refit); } };
}

// ------------------------------------------------------------------ formula page
function formula(F, start) {
  const T = F.problem, n = F.steps.length, U = F.unit, root = F.parent || F, list = T ? types : all, idx = list.indexOf(root), tips = tipsFor(root.slug), watch = T ? F.watch : mistakesFor(root.slug);
  const G = T ? null : graphs[F.slug];
  const web = T ? { from: F.formulas, to: [] } : linksFor(root.slug), uses = typesFor(root.slug), last = T ? 'watch' : 'memory'; // last: the tab after the final step
  const prevF = list[idx - 1], nextF = list[idx + 1];
  let step = -1, tab = 'proof', memory = false, timer = 0, playing = false;
  const values = { proof: defaults(F), memory: F.memory?.scene ? defaults(F.memory.scene) : {} };
  document.title = `${F.name} · Math, derived`;
  app.innerHTML = `${header(T ? '<a href="#/problems">Problem types</a>' : `<a href="#/unit/${U.n}">Unit ${U.n}: ${U.name}</a>`)}
  <main class="work">
    <section class="board" aria-label="Animation">
      <div class="views">
        <div class="view"></div>
        ${G ? `<figure class="graph" hidden><figcaption><div class="math">${tex(G.tex, false)}</div><p>${linked(G.note)}</p></figcaption><div class="graph-view"></div></figure>` : ''}
      </div>
      <div class="sliders"></div>
      <div class="transport">
        <button class="ico" data-do="restart" aria-label="Start over" title="Start over"><svg viewBox="0 0 24 24"><path d="M6 5v14M19 5l-9 7 9 7z"/></svg></button>
        <button data-do="back">Back</button>
        <button class="ico" data-do="play" aria-label="Play all steps" title="Play all steps (Space)"><svg viewBox="0 0 24 24"><path class="p1" d="M8 5l11 7-11 7z"/><path class="p2" d="M8 5v14M16 5v14"/></svg></button>
        <button class="primary" data-do="next">Next step</button>
        <input class="scrub" type="range" min="0" max="${n - 1}" step="0.01" aria-label="Position in the proof" />
        <output class="count"></output>
        <div class="panes" role="group" aria-label="Show or hide">
          <button data-pane="model">${G ? 'Model' : 'Picture'}</button>${G ? '<button data-pane="graph">Graph</button>' : ''}<button data-pane="algebra">${T ? 'Solution' : 'Algebra'}</button>
        </div>
      </div>
    </section>
    <section class="panel">
      <div class="lead">
        <h1>${F.name}</h1>
        ${T ? `<p class="tag">${chapterTag(F)}</p>` : `<div class="math target">${tex(F.tex, true)}</div>`}
        ${F.assume ? `<p class="assume">${prose(F.assume)}</p>` : ''}
        ${F.live ? `<div class="live"><span>${F.liveLabel || 'With your numbers'}</span><div class="math"></div></div>` : ''}
        ${F.methods ? `<nav class="methods" aria-label="Method">${F.methods.map(([sl, name]) => `<a href="${link(sl, 1)}" ${sl === F.slug ? 'aria-current="true"' : ''}>${name}</a>`).join('')}</nav>` : ''}
      </div>
      <div class="tabs" role="tablist">
        ${T ? `<button role="tab" data-tab="approach">${TABS.approach}</button>` : ''}
        <button role="tab" data-tab="proof">${T ? 'Worked example' : F.kind === 'definition' ? 'Why it is defined this way' : 'Derivation'}</button>
        ${T ? '' : '<button role="tab" data-tab="memory">Memory aid</button>'}
        ${!T && web.from.length + web.to.length ? '<button role="tab" data-tab="links">Connections</button>' : ''}
        ${tips.length ? '<button role="tab" data-tab="calc">TI-84</button>' : ''}
        ${watch.length ? '<button role="tab" data-tab="watch">Watch for</button>' : ''}
        ${T ? '<button role="tab" data-tab="links">Formulas</button>' : ''}
      </div>
      ${T ? `<div class="approach" hidden><h2>How to recognize it</h2><ul>${F.spot.map((x) => `<li>${prose(x)}</li>`).join('')}</ul><h2>The idea</h2><p>${prose(F.idea)}</p><h2>The plan</h2><ol>${F.plan.map(([a, b]) => `<li><strong>${prose(a)}</strong><span>${prose(b)}</span></li>`).join('')}</ol><p><a class="quiet" href="#/problems">All problem types</a></p></div>
      <p class="ask" hidden>${prose(F.ask)}</p>` : ''}
      <ol class="steps">${F.steps.map(([t, why], i) => `<li data-i="${i}" tabindex="-1"><button class="step-hit" aria-label="Go to step ${i + 1}"></button><div class="math">${tex(t, true)}</div><p>${linked(why)}</p></li>`).join('')}</ol>
      <div class="memory" hidden>${T ? '' : `
        <p class="tag">${F.memory.made ? 'Made for this app' : 'Classic'}</p>
        <h2>${F.memory.title}</h2>
        <p>${prose(F.memory.text)}</p>
        ${F.memory.tex ? `<div class="math">${tex(F.memory.tex, true)}</div>` : ''}
        ${F.memory.scene?.hint ? `<p class="hint">${F.memory.scene.hint}</p>` : ''}`}
      </div>
 <div class="links" hidden>${[[T ? 'Formulas it uses' : 'Builds on', web.from], ['Leads to', web.to], ['Problem types that use it', uses.map(([x, w]) => [x.slug, w])]].filter(([, l]) => l.length).map(([t, l]) => `<h2>${t}</h2><ul>${l.map(([sl, w]) => `<li><a href="${link(sl)}"><strong>${find(sl).name}</strong><span>${prose(w)}</span></a></li>`).join('')}</ul>`).join('')}</div>
      <div class="calc" hidden>${tips.map((t) => tipCard(t)).join('')}<p><a class="quiet" href="#/calculator">All calculator skills</a></p></div>
      <div class="calc watch" hidden>${watch.map((t) => tipCard(t)).join('')}<p><a class="quiet" href="#/mistakes">All common mistakes</a></p></div>
      <nav class="siblings" aria-label="${T ? 'Other problem types' : 'Other formulas'}">
        ${prevF ? `<a href="${link(prevF.slug)}"><span>Previous</span>${prevF.name}</a>` : '<i></i>'}
        ${nextF ? `<a href="${link(nextF.slug)}"><span>${T ? 'Next type' : 'Next formula'}</span>${nextF.name}</a>` : '<i></i>'}
      </nav>
    </section>
  </main>`;
  const $ = (q) => app.querySelector(q);
  const items = [...app.querySelectorAll('.steps li')], scrub = $('.scrub'), liveEl = $('.live .math');
  const stage = new Stage($('.view'), { onChange: () => { syncSliders(); live(); plot?.wake(); }, onPick: (q) => light(q) });
  // The linked graph: a second stage with the same sliders and the same step
  const plotScene = G && graphScene(G, F);
  // The three windows. Each can be hidden, but never all of them at once.
  const saw = store.get('panes', { model: true, graph: innerWidth >= 900, algebra: true });
  let plot = null;
  function layout(at, instant) {
    const fits = !!G && stage.sc === F && (!G.when || G.when(step)), graph = fits && saw.graph, algebra = saw.algebra || tab !== 'proof';
    const model = saw.model || (!graph && (!algebra || (!!G && saw.graph))); // on a step whose picture is already the graph, that picture stands in for it
    const work = $('.work'), before = work.className;
    work.classList.toggle('no-algebra', !algebra); work.classList.toggle('no-board', !model && !graph);
    $('.view').hidden = !model;
    app.querySelectorAll('.panes button').forEach((b) => b.setAttribute('aria-pressed', String(!!saw[b.dataset.pane])));
    if (G) {
      const b = $('[data-pane=graph]'); b.disabled = !fits; b.title = fits ? 'Show or hide the graph (G)' : 'The picture for this step is already a graph';
      $('.graph').hidden = !graph; $('.views').classList.toggle('split', graph && model);
      if (graph) {
        plot ||= new Stage($('.graph-view'), { onChange: () => { syncSliders(); live(); stage.wake(); }, onPick: (q) => light(q) });
        fit($('.graph .math'));
        if (plot.sc !== plotScene) plot.show(plotScene, values.proof, at); else plot.go(at, instant);
      }
    }
    if (before !== work.className) fitAll(app);
  }
  /** Highlight one part everywhere it appears: the words, the algebra, the model and the graph. */
  let lightTimer = 0;
  function light({ names, color }, from) {
    const zone = [...app.querySelectorAll('.steps li:not([hidden]), .graph figcaption, .target')], found = new Set(), byColor = !names.length, tints = new Map(names.map((n) => [n, color])); // each name keeps its own color: rx is blue, sx is yellow
    for (const line of zone.flatMap((z) => [...z.querySelectorAll('.katex-html')])) {
      const L = leaves(line), text = L.map((s) => partName(s.textContent)), all = text.join('');
      let n = 0;
      const starts = text.map((t) => (n += t.length) - t.length);
      for (const name of names) for (let k = all.indexOf(name); k >= 0; k = all.indexOf(name, k + name.length)) {
        const hit = L.filter((s, i) => starts[i] < k + name.length && starts[i] + text[i].length > k), hues = new Set(hit.map(hue)), own = hues.size === 1 ? [...hues][0] : null;
        if (name.length < 4 && L.some((x, i) => hit.includes(x) && (starts[i] < k || starts[i] + text[i].length > k + name.length))) continue; // the r in the word "or" is not the variable r
        if (tints.get(name) && own && own !== tints.get(name)) continue; // the same letters in another color are another term
        hit.forEach((s) => found.add(s)); if (own) tints.set(name, own); color ||= own; // its color in the algebra finds shapes that have no name
      }
      if (byColor) L.forEach((s) => { if (hue(s) === color) found.add(s); });
    }
    for (const b of zone.flatMap((z) => [...z.querySelectorAll('.ref')])) { const q = asked(b); if (q.names.some((x) => names.includes(x)) || (byColor && !q.names.length && q.color === color)) found.add(b); }
    if (from) found.add(from);
    app.querySelectorAll('.lit').forEach((s) => s.classList.remove('lit'));
    void app.offsetWidth; // so that a second click starts the pulse again
    found.forEach((s) => { s.classList.add('lit'); s.getAnimations?.().forEach((a) => { if (a.animationName === 'lit') a.currentTime = 0; }); });
    clearTimeout(lightTimer); lightTimer = setTimeout(() => found.forEach((s) => s.classList.remove('lit')), 1750);
    plot?.flash({ names, color }, stage.flash({ names, color }) === 'name');
  }
  // A quick second click would select the letter as text, and the selection box would cover the highlight. Dragging still selects.
  $('.work').addEventListener('mousedown', (e) => { if (e.detail > 1 && e.target.closest('.ref, .katex-html')) { e.preventDefault(); getSelection()?.removeAllRanges(); } });
  $('.work').addEventListener('click', (e) => {
    const b = e.target.closest('.ref'), line = e.target.closest('.katex-html');
    if (b) { light(asked(b), b); return; }
    if (!line || !e.target.closest('.steps li.now, .graph figcaption, .target')) return;
    const L = leaves(line), at = L.findIndex((s) => e.target.contains(s)), color = (at >= 0 && hue(L[at])) || null, whole = partName(line.textContent), own = partName(e.target.textContent);
    // a colored term is every neighbor of the same color
    let a = at, b2 = at;
    if (color) { while (hue(L[a - 1]) === color) a--; while (hue(L[b2 + 1]) === color) b2++; }
    // otherwise: a short formula inside a sentence, or the single letter that was clicked
    const name = color ? partName(L.slice(a, b2 + 1).map((s) => s.textContent).join('')) : !line.closest('.katex-display') && whole.length <= 14 ? whole : !e.target.children.length && /^[a-z0-9\u0370-\u03ff]+$/i.test(own) ? own : '';
    if (name) light({ names: [name], color });
  });
  $('.work').addEventListener('keydown', (e) => { if (e.target.matches('.ref') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); light(asked(e.target), e.target); } });
  function togglePane(k) {
    const b = $(`[data-pane=${k}]`);
    if (!b || b.disabled) return;
    const next = { ...saw, [k]: !saw[k] };
    if (!next.model && !next.algebra && !(G && next.graph)) return; // keep at least one window
    Object.assign(saw, next); store.set('panes', saw); layout(step);
  }
  const params = () => (memory && F.memory.scene ? values.memory : values.proof);

  function live() { if (liveEl) { liveEl.innerHTML = tex(relate(F.live(values.proof), true), true); fit(liveEl); } }
  function buildSliders() {
    const S = memory && F.memory.scene ? F.memory.scene : F, P = params();
    $('.sliders').innerHTML = Object.entries(S.params || {}).map(([k, [, lo, hi, st, name = k, c]]) => `<label style="--c:var(--${c || 'gy'})"><span>${tex(name, false)}</span><input type="range" data-k="${k}" min="${lo}" max="${hi}" step="${st}" value="${P[k]}"/><output></output></label>`).join('');
    syncSliders();
  }
  function syncSliders() {
    const P = params();
    app.querySelectorAll('.sliders input').forEach((el) => { el.value = P[el.dataset.k]; el.nextElementSibling.textContent = +(+P[el.dataset.k]).toFixed(2); });
  }
  const save = () => {
    const where = tab === 'proof' ? step + 1 : tab, hash = `#/${mode}/${F.slug}/${where}`;
    try { if (location.hash !== hash) history.replaceState(null, '', hash); } catch { /* Safari limits how often this may run */ } // Back leaves the proof, not one step
    store.set('place', { slug: F.slug, step: step + 1, tab, hash });
    const seen = store.get('steps', {}); seen[F.slug] = step + 1; store.set('steps', seen);
  };

  function go(i, to = 'proof', { quiet = false, keepT = false } = {}) {
    const from = step, wasMemory = memory, wasProof = tab === 'proof';
    step = clamp(i, 0, n - 1); tab = $(`[data-tab=${to}]`) ? to : 'proof'; memory = tab === 'memory';
    items.forEach((li, k) => { li.hidden = k > step; li.classList.toggle('now', k === step); li.classList.toggle('before', k === step - 1); if (k === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    $('.steps').hidden = tab !== 'proof'; $('.memory').hidden = !memory; $('.links').hidden = tab !== 'links'; if (T) { $('.approach').hidden = tab !== 'approach'; $('.ask').hidden = tab !== 'proof'; } $('.calc:not(.watch)').hidden = tab !== 'calc'; $('.watch').hidden = tab !== 'watch'; if (tab !== 'proof') $('.panel').scrollTop = 0;
    app.querySelectorAll('.tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    $('.count').textContent = tab !== 'proof' ? TABS[tab] : `${step + 1} / ${n}`;
    $('[data-do=back]').disabled = T ? tab === 'approach' : step === 0 && tab === 'proof';
    $('[data-do=next]').textContent = tab === last ? (nextF ? (T ? 'Next type' : 'Next formula') : T ? 'All types' : 'All units') : tab !== 'proof' ? (T ? 'Example' : 'Derivation') : step === n - 1 ? TABS[last] : 'Next step';
    if (!keepT) scrub.value = step;
    if (wasMemory !== memory || from < 0) buildSliders();
    const S = memory && F.memory.scene ? F.memory.scene : F;
    const at = S === F && tab !== 'approach' ? step : 0; // the approach never shows the finished picture
    if (!keepT) { if (stage.sc !== S) stage.show(S, params(), at); else stage.go(at); }
    layout(keepT ? +scrub.value : at, keepT);
    if (tab !== 'proof') fitAll($('.panel')); else {
      items.forEach((li) => { if (!li.hidden) fit(li.querySelector('.math')); });
      if (!quiet && step === from + 1 && wasProof) morph(items[from], items[step]);
      const panel = $('.panel');
      if (mode === 'study' && !quiet && panel.scrollHeight > panel.clientHeight + 4) {
        const li = items[step], b = li.getBoundingClientRect(), pb = panel.getBoundingClientRect();
        if (b.bottom > pb.bottom - 20 || b.top < pb.top) panel.scrollBy({ top: b.bottom - pb.bottom + 90, behavior: reduced.matches ? 'auto' : 'smooth' });
      } else if (mode === 'study' && !quiet && innerWidth < 900) items[step].scrollIntoView({ block: 'end', behavior: reduced.matches ? 'auto' : 'smooth' });
    }
    save();
  }
  function next() {
    if (tab === last) { location.hash = nextF ? link(nextF.slug, T ? '' : 1) : T ? '#/problems' : '#/'; return; }
    if (tab !== 'proof') go(step); else if (step === n - 1) go(step, last); else go(step + 1);
  }
  const back = () => (tab === last ? go(n - 1) : tab === 'approach' ? 0 : tab !== 'proof' ? go(step) : T && step === 0 ? go(0, 'approach') : go(step - 1));
  function play(on) {
    playing = on; clearTimeout(timer);
    const b = $('[data-do=play]'); b.classList.toggle('on', on); b.setAttribute('aria-label', on ? 'Pause' : 'Play all steps');
    if (!on) return;
    if (tab !== 'proof' || step === n - 1) go(0);
    const tick = () => {
      const words = F.steps[step][1].split(' ').length;
      timer = setTimeout(() => { if (step >= n - 1) return play(false); go(step + 1); tick(); }, 2400 + words * 170);
    };
    tick();
  }

  app.querySelector('.work').addEventListener('click', (e) => {
    const d = e.target.closest('[data-do]')?.dataset.do, to = e.target.closest('[data-tab]')?.dataset.tab, li = e.target.closest('.step-hit')?.parentElement;
    const pane = e.target.closest('[data-pane]')?.dataset.pane;
    if (pane) { togglePane(pane); return; }
    if (d !== 'play' && (d || to || li)) play(false);
    if (d === 'next') next(); else if (d === 'back') back(); else if (d === 'restart') go(0); else if (d === 'play') play(!playing);
    else if (to) go(step, to); else if (li) go(+li.dataset.i);
  });
  scrub.addEventListener('input', () => {
    play(false);
    const t = +scrub.value;
    if (tab !== 'proof') { go(Math.round(t)); return; }
    const near = Math.round(t);
    if (near !== step) go(near, 'proof', { quiet: true, keepT: true });
    stage.go(t, true); plot?.go(t, true);
  });
  scrub.addEventListener('change', () => { scrub.value = step; stage.go(step); plot?.go(step); });
  $('.sliders').addEventListener('input', (e) => { const S = memory && F.memory.scene ? F.memory.scene : F; params()[e.target.dataset.k] = +e.target.value; S.limit?.(params()); syncSliders(); live(); stage.wake(); plot?.wake(); });

  const refit = () => { fitAll(app); };
  const saved = store.get('steps', {})[F.slug];
  const first = start === 'memory' ? n - 1 : TABS[start] ? Math.max(0, (saved || 1) - 1) : Number.isInteger(+start) && +start > 0 ? +start - 1 : saved > 1 && saved < n ? saved - 1 : 0;
  live(); go(first, TABS[start] ? start : T && !(+start > 0) ? 'approach' : 'proof', { quiet: true }); refit();
  document.fonts.ready.then(refit); addEventListener('resize', refit);
  scrollTo(0, 0);
  // On a phone the algebra sits under the picture: bring the saved step into view.
  if (innerWidth < 900 && mode === 'study' && first > 0 && tab === 'proof') document.fonts.ready.then(() => requestAnimationFrame(() => items[step].scrollIntoView({ block: 'end' })));
  return {
    slug: F.slug, stage,
    jump(s) { if (TABS[s]) go(step, s); else if (+s > 0) go(+s - 1); },
    remode() { save(); refit(); },
    key(e) {
      const typing = e.target.matches('input');
      if (['ArrowRight', 'PageDown'].includes(e.key) && !(typing && e.key === 'ArrowRight')) { play(false); next(); }
      else if (['ArrowLeft', 'PageUp'].includes(e.key) && !(typing && e.key === 'ArrowLeft')) { play(false); back(); }
      else if (e.key === ' ' && !e.target.matches('button, a, input')) play(!playing);
      else if (e.key.toLowerCase() === 'm' && !T) { play(false); go(step, memory ? 'proof' : 'memory'); }
      else if (e.key.toLowerCase() === 'g') togglePane('graph');
      else if (e.key.toLowerCase() === 'f') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); }
      else return;
      e.preventDefault();
    },
    destroy() { clearTimeout(timer); clearTimeout(lightTimer); stage.destroy(); plot?.destroy(); removeEventListener('resize', refit); },
  };
}

const leaves = (el) => [...el.querySelectorAll('span')].filter((s) => !s.children.length && s.textContent.trim() && s.textContent !== '\u200b');
/** Browser color strings, such as rgb(88, 196, 221), back to the palette. */
const HEX = new Map(Object.values(C).map((c) => { const n = parseInt(c.slice(1), 16); return [`rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`, c]; }));
const hue = (leaf) => HEX.get(leaf?.closest('[style*=color]')?.style.color) || null;
/** What a keyword asks for: names of parts, and a color if one of them is a color code such as te. */
const asked = (b) => { const l = b.dataset.names.split(','); return { names: l.filter((n) => !(n in C)).map(partName), color: C[l.find((n) => n in C)] || null }; };

/** Carry matching symbols from one line of algebra to the next, as if the equation rearranged itself. */
function morph(a, b) {
  if (reduced.matches || !a || a.hidden || document.hidden) return;
  const A = leaves(a.querySelector('.math .katex-html')), B = leaves(b.querySelector('.math .katex-html')), target = b.querySelector('.math');
  if (!A.length || !B.length) return;
  const box = document.createElement('div'); box.className = 'flight katex'; document.body.append(box);
  const used = new Set(), ms = 850, ease = 'cubic-bezier(.45,.05,.25,1)';
  for (const s of B) {
    const i = A.findIndex((q, k) => !used.has(k) && q.textContent === s.textContent && q.className === s.className);
    if (i < 0) continue;
    used.add(i);
    const p = A[i].getBoundingClientRect(), q = s.getBoundingClientRect(), cs = getComputedStyle(s), ps = getComputedStyle(A[i]);
    const c = document.createElement('span'); c.textContent = s.textContent;
    c.style.cssText = `left:${q.left}px;top:${q.top}px;font:${cs.font};line-height:${q.height}px;color:${cs.color}`;
    box.append(c);
    const k = parseFloat(ps.fontSize) / parseFloat(cs.fontSize);
    c.animate([{ transform: `translate(${p.left - q.left}px,${p.top - q.top}px) scale(${k})`, opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: ms, easing: ease, fill: 'both' });
  }
  target.animate([{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], { duration: ms * 1.15 });
  setTimeout(() => box.remove(), ms * 1.12);
}

// ------------------------------------------------------------------ flashcards
function cards(which) {
  const U = units.find((u) => u.n === +which);
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pool = U ? U.formulas : all, sameDeck = store.get('deck', null);
  let deck = sameDeck?.which === (U?.n || 0) ? sameDeck.slugs.map((s) => bySlug.get(s)).filter(Boolean) : [], i = sameDeck?.i || 0, flipped = false;
  if (!deck.length || i >= deck.length) { deck = shuffle(pool); i = 0; }
  document.title = 'Flashcards · Math, derived';
  app.innerHTML = `${header(U ? `<a href="#/unit/${U.n}">Unit ${U.n}: ${U.name}</a>` : '')}
  <main class="cards">
    <div class="deckbar"><label>Deck <select>${[`<option value="">All units (${all.length})</option>`, ...units.map((u) => `<option value="${u.n}" ${u === U ? 'selected' : ''}>${u.n}. ${u.name} (${u.formulas.length})</option>`)].join('')}</select></label><button data-do="shuffle">Shuffle again</button><output></output></div>
    <div class="card" aria-live="polite"></div>
    <div class="cardnav"><button data-do="back">Back</button><button class="primary" data-do="flip"></button><button data-do="next">Next card</button></div>
  </main>`;
  const card = app.querySelector('.card');
  const draw = () => {
    const F = deck[i];
    card.classList.toggle('flipped', flipped);
    card.innerHTML = flipped
      ? `<p class="where">${F.name}</p><div class="math">${tex(F.tex, true)}</div><div class="recall"><p class="tag">${F.memory.made ? 'Made for this app' : 'Classic'}</p><h2>${F.memory.title}</h2><p>${prose(F.memory.text)}</p>${F.memory.tex ? `<div class="math small">${tex(F.memory.tex, true)}</div>` : ''}</div><a class="quiet" href="${link(F.slug, 1)}">See where it comes from</a>`
      : `<p class="where">Unit ${F.unit.n}: ${F.unit.name}</p><h1>${F.name}</h1><p>Say it or write it down, then flip.</p>`;
    app.querySelector('.deckbar output').textContent = `${i + 1} / ${deck.length}`;
    app.querySelector('[data-do=flip]').textContent = flipped ? 'Hide answer' : 'Show answer';
    app.querySelector('.cardnav [data-do=back]').disabled = i === 0;
    app.querySelector('[data-do=next]').textContent = i === deck.length - 1 ? 'Finish and reshuffle' : 'Next card';
    fitAll(card);
    store.set('deck', { which: U?.n || 0, slugs: deck.map((x) => x.slug), i });
  };
  const act = (d) => {
    if (d === 'flip') { flipped = !flipped; draw(); if (!reduced.matches) card.animate([{ transform: 'perspective(1400px) rotateX(-70deg)', opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)' }); return; }
    if (d === 'next') { if (i === deck.length - 1) { deck = shuffle(pool); i = 0; } else i++; }
    else if (d === 'back') i = Math.max(0, i - 1);
    else if (d === 'shuffle') { deck = shuffle(pool); i = 0; } else return;
    flipped = false; draw();
  };
  app.querySelector('.cards').addEventListener('click', (e) => { if (e.target.closest('.card') && !e.target.closest('a')) act('flip'); else act(e.target.closest('[data-do]')?.dataset.do); });
  app.querySelector('select').addEventListener('change', (e) => { location.hash = `#/cards${e.target.value ? '/' + e.target.value : ''}`; });
  const refit = () => fitAll(card);
  draw(); scrollTo(0, 0); document.fonts.ready.then(refit); addEventListener('resize', refit);
  return {
    key(e) {
      if (e.target.matches('select')) return;
      const d = { ArrowRight: 'next', PageDown: 'next', ArrowLeft: 'back', PageUp: 'back' }[e.key] || (e.key === ' ' && !e.target.matches('button, a') ? 'flip' : '');
      if (d) { e.preventDefault(); act(d); }
    },
    destroy() { removeEventListener('resize', refit); },
  };
}

// ------------------------------------------------------------------ calculator skills
function calculator(anchor) {
  document.title = 'TI-84 skills · Math, derived';
  app.innerHTML = `${header()}
  <main class="calculator">
    <h1>TI-84 skills</h1>
    <p class="intro">The keys that save the most time and prevent the most mistakes. Written for the TI-84 Plus family with MathPrint. The calculator checks your work. It does not replace the steps, and calculator notation does not belong in a written solution.</p>
    <nav class="jump" aria-label="Topics">${groups.map((g) => `<a href="#/calculator/${g.id}">${g.name}</a>`).join('')}</nav>
    ${groups.map((g) => `<section id="calc-${g.id}"><h2>${g.name}</h2><p class="intro">${g.intro}</p><div class="tips">${g.tips.map((t) => tipCard(t, true)).join('')}</div></section>`).join('')}
  </main>`;
  const to = anchor && document.getElementById(`calc-${anchor}`);
  if (to) to.scrollIntoView(); else scrollTo(0, 0);
  return {};
}

// ------------------------------------------------------------------ problem types
function problems() {
  document.title = 'Problem types · Math, derived';
  app.innerHTML = `${header()}
  <main class="calculator">
    <h1>Problem types</h1>
    <p class="intro">How to recognize a problem, what to do first, and why it works. Each type has one full example. The chapters match the 13-chapter CPM Precalculus, Third Edition. The examples were written for this app and are not from the book.</p>
    <nav class="jump" aria-label="Chapters">${[...new Set(types.map((x) => x.ch[0]))].map((c) => `<button class="plain" data-ch="${c}">Chapter ${c}</button>`).join('')}</nav>
    ${Object.entries(chapters).map(([c, name]) => [c, name, types.filter((x) => x.ch[0] === +c)]).filter(([, , l]) => l.length).map(([c, name, l]) => `<section id="ch-${c}"><h2 tabindex="-1">Chapter ${c}: ${name}</h2><div class="links kinds"><ul>${l.map((x) => `<li><a href="${link(x.slug)}"><strong>${x.name}</strong><span>${prose(x.spot[0])}</span>${x.ch.length > 1 ? `<small>Also in ${chapterList(x.ch.slice(1))}</small>` : ''}</a></li>`).join('')}</ul></div></section>`).join('')}
  </main>`;
  app.querySelector('.jump').addEventListener('click', (e) => { const c = e.target.dataset.ch; if (!c) return; const s = document.getElementById(`ch-${c}`); s.scrollIntoView(); s.querySelector('h2').focus({ preventScroll: true }); });
  scrollTo(0, 0);
  return {};
}

// ------------------------------------------------------------------ common mistakes
function mistakes() {
  document.title = 'Common mistakes · Math, derived';
  const lab = (id, h2, text) => `<section class="lab" data-lab="${id}"><div><h2>${h2}</h2><p class="intro">${text}</p><div class="toggles"></div><p class="status" aria-live="polite"></p></div><div class="lab-view"></div></section>`;
  app.innerHTML = `${header()}
  <main class="calculator">
    <h1>Common mistakes</h1>
    <p class="intro">Where points get lost on homework and tests, even when the math is right. How much each one costs depends on the grader, so write for the strict one.</p>
    ${lab('graded', 'Grade this graph', 'The curve is correct, but it would still lose points. Add what is missing.')}
    ${lab('direction', 'What the axis letters mean', 'The letter goes at the positive end of the axis. Move a letter and see what happens to the point $(3,2)$.'.replace('$(3,2)$', '(3, 2)'))}
    ${mistakeGroups.map((g) => `<section><h2>${g.name}</h2><p class="intro">${g.intro}</p><div class="tips">${g.tips.map((t) => tipCard(t, true)).join('')}</div></section>`).join('')}
    <section><h2>Before you turn it in</h2><p class="intro">At least two problems on each assignment are checked closely, and you will not know which. A 5 out of 5 has no grading codes on it.</p>
      <div class="turnin"><ul>${turnIn.map((x) => `<li>${x}</li>`).join('')}</ul>
      <table><caption>What the grading codes mean</caption><tbody>${codes.map(([c, m, fix]) => `<tr><th scope="row">${c}</th><td><strong>${m}</strong><span>${fix}</span></td></tr>`).join('')}</tbody></table></div></section>
  </main>`;
  const stages = [['graded', graded], ['direction', direction]].map(([id, sc]) => {
    const el = app.querySelector(`[data-lab=${id}]`), st = new Stage(el.querySelector('.lab-view')), p = defaults(sc), box = el.querySelector('.toggles');
    const paint = () => { box.innerHTML = sc.buttons.map(([k, name]) => `<button data-k="${k}" aria-pressed="${!!p[k]}">${name}</button>`).join(''); el.querySelector('.status').textContent = sc.status(p); st.wake(); };
    st.show(sc, p, 0); paint();
    box.addEventListener('click', (e) => { const k = e.target.dataset.k; if (!k) return; p[k] = p[k] ? 0 : 1; paint(); box.querySelector(`[data-k=${k}]`).focus(); });
    return st;
  });
  scrollTo(0, 0);
  return { destroy() { stages.forEach((x) => x.destroy()); } };
}

// ------------------------------------------------------------------ how to use this website
function guide() {
  document.title = 'How to use this website · Math, derived';
  const F = bySlug.get('vieta-areas'), p = defaults(F);
  app.innerHTML = `${header()}
  <main class="calculator guide">
    <h1>How to use this website</h1>
    <p class="intro">${howTo.intro}</p>
    <section><h2>One idea, three ways to see it</h2><p class="intro">${prose(howTo.demo)}</p>
      <div class="demo"><figure><figcaption>Model</figcaption><div class="demo-view"></div></figure><figure><figcaption>Graph</figcaption><div class="demo-graph"></div></figure>
        <div class="demo-side"><p class="demo-name">Algebra</p><div class="math"></div><label><span>${tex('x', false)}</span><input type="range" min="0" max="6" step="0.1" aria-label="x"/><output></output></label></div></div></section>
    ${howTo.sections.map((s) => `<section><h2>${s.name}</h2>${s.intro ? `<p class="intro">${prose(s.intro)}</p>` : ''}<dl class="how">${s.items.map(([a, b]) => `<dt>${a}</dt><dd>${keys(b)}</dd>`).join('')}</dl></section>`).join('')}
    <section><h2>What the colors mean on a graph</h2><p class="intro">These colors mean the same thing on every linked graph.</p><dl class="how key">${howTo.colors.map(([c, a, b]) => `<dt style="--c:var(--${c})"><i></i>${a}</dt><dd>${b}</dd>`).join('')}</dl></section>
    <p class="start"><a class="continue" href="${link('quadratic-formula', 1)}"><span>Ready?</span><strong>Start with the quadratic formula</strong></a></p>
  </main>`;
  const $ = (q) => app.querySelector(q), slider = $('.demo input');
  const paint = () => {
    const area = (p.x - p.r) * (p.x - p.s);
    slider.value = p.x; $('.demo output').textContent = +p.x.toFixed(2);
    $('.demo .math').innerHTML = tex(relate(`\\begin{aligned}(x-r)(x-s)&=(${num(p.x)}-${num(p.r)})(${num(p.x)}-${num(p.s)})\\\\&=\\${area < -1e-9 ? 're' : 'te'}{${num(area)}}\\end{aligned}`), true); fit($('.demo .math'));
  };
  const model = new Stage($('.demo-view')), plot = new Stage($('.demo-graph'), { onChange: () => { paint(); model.wake(); } });
  model.show(F, p, 2); model.go(2, true); plot.show(graphScene(graphs['vieta-areas'], F), p, 2); plot.go(2, true); paint();
  slider.addEventListener('input', () => { p.x = +slider.value; paint(); model.wake(); plot.wake(); });
  const refit = () => fitAll(app);
  addEventListener('resize', refit); document.fonts.ready.then(refit); scrollTo(0, 0);
  return { destroy() { model.destroy(); plot.destroy(); removeEventListener('resize', refit); } };
}

// ------------------------------------------------------------------ to-do list
function todoPage() {
  document.title = 'To-do list · Math, derived';
  const part = (name, state) => { const l = todo.filter((x) => x[2] === state); return l.length ? `<section><h2>${name}</h2><ul class="todo ${state}">${l.map(([a, b]) => `<li><strong>${prose(a)}</strong><span>${prose(b)}</span></li>`).join('')}</ul></section>` : ''; };
  app.innerHTML = `${header()}
  <main class="calculator">
    <h1>To-do list</h1>
    <p class="intro">What is still being worked on. These are about how things look, not about the math.</p>
    ${part('Still to do', 'open')}${part('Done', 'done')}
  </main>`;
  scrollTo(0, 0);
  return {};
}

// ------------------------------------------------------------------ routing
function setMode(m) { mode = m; store.set('mode', m); document.body.dataset.mode = m; app.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === m))); }
function route() {
  const [a, b, c] = location.hash.replace(/^#\/?/, '').split('/');
  if (a === 'study' || a === 'present') setMode(a); else setMode(mode);
  const F = (a === 'study' || a === 'present') && find(b);
  if (F && page?.slug === F.slug) { page.jump(c); return; }
  page?.destroy?.();
  document.body.dataset.page = F ? 'formula' : ['cards', 'calculator', 'mistakes', 'problems', 'guide', 'todo'].includes(a) ? a : 'home';
  page = F ? formula(F, c) : a === 'cards' ? cards(b) : a === 'calculator' ? calculator(b) : a === 'mistakes' ? mistakes() : a === 'problems' ? problems() : a === 'guide' ? guide() : a === 'todo' ? todoPage() : home(a === 'unit' ? b : 0);
}
document.addEventListener('click', (e) => {
  const m = e.target.closest('button[data-mode]')?.dataset.mode;
  if (!m) return;
  setMode(m);
  if (page?.remode) page.remode();
  else app.querySelectorAll('a.entry').forEach((x) => { x.href = x.getAttribute('href').replace(/#\/(study|present)/, `#/${m}`); });
});
document.addEventListener('keydown', (e) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) page?.key?.(e); });
addEventListener('hashchange', route);
route();
if (import.meta.env.DEV) window.__pd = { get page() { return page; }, all, store };
