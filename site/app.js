import {renderComparison} from './objective-comparison.js';

const number = new Intl.NumberFormat('en-US');
const f = (v) => number.format(v);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const $ = (id) => document.getElementById(id);
const json = (url) => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
const stamp = (iso) => esc(String(iso ?? '').slice(0, 16).replace('T', ' '));
const pctOff = (ratio) => `${Math.abs((ratio - 1) * 100).toFixed(1)}%`;
const table = (caption, head, rows) => `<div class="table-wrap"><table>${caption ? `<caption>${caption}</caption>` : ''}<thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
// Speed rows within this much of 1.0 are inside the run-to-run spread of the shared machine the tests run on.
const NOISE = 0.05;

const [comparison, lanes, rend, bench, sb, ex, exr, pkg, gpu] = await Promise.all([
  fetch('./comparison.json').then((r) => { if (!r.ok) throw Error('Comparison failed to load'); return r.json(); }),
  json('./original-lanes.json'), json('./render.json'), json('./bench.json'), json('./size-breakdown.json'),
  json('./examples.json'), json('./examples-render.json'), json('./package-build.json'), json('./bench-gpu.json'),
]);

const objective = (name) => comparison.objectives.find((o) => o.objective === name);
const speedRows = bench ? bench.suites.flatMap((su) => su.rows.map((r) => ({...r, suite: su.suite, mixed: su.mode === 'mixed'}))) : [];
const clearlySlower = speedRows.filter((r) => r.ratio > 1 + NOISE).sort((a, b) => b.ratio - a.ratio);
const slightlySlower = speedRows.filter((r) => r.ratio > 1 && r.ratio <= 1 + NOISE);
const clearlyFaster = speedRows.filter((r) => r.ratio < 1 - NOISE);

// ── Size: cards, table and build times (shared with the other ports) ────────────────────────────────────────────
renderComparison(comparison);
for (const [i, card] of [...document.querySelectorAll('.objective-card')].entries()) {
  const row = comparison.objectives[i];
  if (row) card.classList.add(row.ratio <= 1 ? 'win' : 'loss');
}
{
  const smaller = comparison.objectives.filter((o) => o.ratio <= 1).length, all = comparison.objectives.length;
  const verdict = smaller === all ? 'Today threelil is smaller on all three.' : smaller === 0 ? 'Today threelil is larger on all three. That is a loss, and the open work on this port.' : `Today threelil is smaller on ${smaller} of ${all}; the rest are losses still being worked on.`;
  $('size-lede').insertAdjacentHTML('beforeend', ` <strong>${verdict}</strong>`);
}

// ── Hero scoreboard ─────────────────────────────────────────────────────────────────────────────────────────────
{
  const br = objective('brotli'), behind = br.ratio > 1;
  $('hero-bytes').textContent = `${f(br.lilscript.sizes.brotli11)} B against ${f(br.original.sizes.brotli11)} B for the original`;
  $('scoreboard').classList.toggle('behind', behind);
  const flag = $('hero-flag');
  flag.hidden = !behind;
  if (behind) flag.textContent = 'Behind the original. The goal is smaller on every row.';
  if (bench) {
    $('score-speed').textContent = `${f(bench.summary.nodeWins)} / ${f(bench.summary.nodeWorkloads)}`;
    $('score-time').textContent = `${bench.summary.nodeGeomeanRatio.toFixed(2)}×`;
  }
  if (rend) $('score-pixels').textContent = `${f(rend.totals.pixelsEqual ?? rend.totals.equal)} / ${f(rend.totals.examples)}`;
  const shared = comparison.upstream.sharedExports.length;
  $('score-api').textContent = `${f(shared)} / ${f(shared + comparison.upstream.excludedExports.length)}`;
}

// ── The short version ───────────────────────────────────────────────────────────────────────────────────────────
{
  const cards = [];
  if (rend) {
    const pixels = rend.totals.pixelsEqual ?? rend.totals.equal, all = pixels === rend.totals.examples;
    cards.push({q: 'Does it draw the same?', a: all ? 'Yes' : 'Not all', kind: all ? 'win' : 'loss',
      note: `${f(pixels)} of ${f(rend.totals.examples)} official Three.js examples come out identical, pixel for pixel. <a href="#same">See the check ↓</a>`});
  }
  if (bench) {
    const s = bench.summary, all = s.nodeWins === s.nodeWorkloads, typical = s.nodeGeomeanRatio;
    cards.push({q: 'Is it faster?', a: all ? 'Yes' : typical < 1 ? 'Mostly' : 'Not yet', kind: all ? 'win' : typical < 1 ? '' : 'loss',
      note: `${f(s.nodeWins)} of ${f(s.nodeWorkloads)} speed tests are faster, and a typical test takes ${pctOff(typical)} ${typical < 1 ? 'less' : 'more'} time. ${clearlySlower.length ? `${f(clearlySlower.length)} are clearly slower.` : 'None is clearly slower.'} <a href="#speed">See which ↓</a>`});
  }
  {
    const o = comparison.objectives, smaller = o.filter((r) => r.ratio <= 1).length, word = (r) => `${pctOff(r.ratio)} ${r.ratio <= 1 ? 'smaller' : 'larger'}`;
    cards.push({q: 'Is it smaller?', a: smaller === o.length ? 'Yes' : smaller ? 'Partly' : 'Not yet', kind: smaller === o.length ? 'win' : 'loss',
      note: `${word(objective('brotli'))} after Brotli, ${word(objective('gzip'))} after gzip, ${word(objective('raw'))} as a plain file. <a href="#size">See the numbers ↓</a>`});
  }
  {
    const shared = comparison.upstream.sharedExports.length, missing = comparison.upstream.excludedExports, done = !missing.length;
    cards.push({q: 'Is it complete?', a: done ? 'Yes' : 'Almost', kind: done ? 'win' : '',
      note: done ? `All ${f(shared)} names of the Three.js API are converted.` : `${f(shared)} of ${f(shared + missing.length)} names of the API are converted. ${missing.map(esc).join(', ')} still come from the original for now.`});
  }
  $('verdicts').innerHTML = cards.map((c) => `<article class="${c.kind}"><span>${c.q}</span><strong>${c.a}</strong><small>${c.note}</small></article>`).join('');
}

// ── Live demos ──────────────────────────────────────────────────────────────────────────────────────────────────
if (ex) {
  const checks = new Map((exr?.results ?? []).map((r) => [r.id, r]));
  const grid = $('demo-grid');
  grid.innerHTML = ex.apps.map((app, i) => {
    const check = checks.get(app.id);
    const pill = !check ? '' : check.equal ? '<strong class="saving">same frame ✓</strong>' : '<strong class="saving loss">frame differs</strong>';
    return `<article class="demo-card" style="--order:${i}" data-id="${esc(app.id)}" data-side="threelil">
      <header><div><span class="case-number">${String(i + 1).padStart(2, '0')}</span><h3>${esc(app.title)}</h3></div>${pill}</header>
      <div class="demo-frame-wrap"><iframe title="${esc(app.title)} running on threelil" loading="lazy"></iframe><span class="which">threelil</span></div>
      <p class="demo-about">${esc(app.about)}</p>
      <footer>
        <span class="switch" role="group" aria-label="Which library runs this demo"><button type="button" class="active" data-side="threelil">threelil</button><button type="button" data-side="three">original</button></span>
        <div><a href="./examples/${esc(app.id)}/">side by side ↗</a></div>
      </footer>
    </article>`;
  }).join('');
  const src = (card) => `./examples/${card.dataset.id}/${card.dataset.side}.html`;
  // A WebGL page per card is heavy: each one runs only while it is on screen.
  const watch = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const card = entry.target, frame = card.querySelector('iframe');
      card.dataset.live = entry.isIntersecting ? '1' : '';
      if (entry.isIntersecting) { if (!frame.getAttribute('src')) frame.src = src(card); }
      else frame.removeAttribute('src');
    }
  }, {rootMargin: '200px 0px'});
  for (const card of grid.children) watch.observe(card);
  grid.addEventListener('click', (event) => {
    const button = event.target.closest('.switch button');
    if (!button) return;
    const card = button.closest('.demo-card');
    card.dataset.side = button.dataset.side;
    for (const b of card.querySelectorAll('.switch button')) b.classList.toggle('active', b === button);
    card.querySelector('.which').textContent = button.dataset.side === 'three' ? 'original three' : 'threelil';
    if (card.dataset.live) card.querySelector('iframe').src = src(card);
  });
}

// ── Same picture ────────────────────────────────────────────────────────────────────────────────────────────────
if (rend) {
  const t = rend.totals, pixels = t.pixelsEqual ?? t.equal, all = pixels === t.examples, tests = comparison.validation?.runs?.[0];
  $('same-lede').insertAdjacentHTML('beforeend', ` <strong>${all ? `All ${f(t.examples)} match.` : `${f(pixels)} of ${f(t.examples)} match.`}</strong>${t.equal < t.examples ? ` In ${f(t.equal)} of them even the commands sent to the graphics card are the same, one by one; the other ${f(t.examples - t.equal)} reach the same picture with slightly different commands.` : ' Even the commands sent to the graphics card are the same, one by one.'}`);
  $('same-bars').innerHTML = `<div class="bar-original" style="width:100%"><span>Original Three.js</span><strong>${f(t.examples)} examples drawn</strong></div>
    <div class="bar-lil${all ? '' : ' loss'}" style="width:${Math.max(40, (pixels / t.examples) * 100).toFixed(2)}%"><span>threelil</span><strong>${f(pixels)} identical, every pixel</strong></div>
    ${tests ? `<div class="bar-lil" style="width:100%"><span>Three.js’s own unit tests, run on threelil</span><strong>${f(tests.passed)} of ${f(tests.checks)} pass, the same list as the original</strong></div>` : ''}`;
  const same = (b) => (b ? 'same' : 'differs');
  $('render-suite').innerHTML = table(
    `${f(pixels)} of ${f(t.examples)} examples pixel-identical, ${f(t.equal)} identical in every column · ${esc(rend.renderer)} · ${esc(rend.chrome)} · ${esc(rend.viewport)} · ${stamp(rend.generatedAt)} UTC`,
    ['Example', 'Shader programs', 'Calls before the frame', 'Calls in the frame', 'Pixels'],
    rend.results.map((r) => `<tr><th scope="row"><code>${esc(r.name)}</code></th><td class="${r.programsEqual ? '' : 'loss'}">${same(r.programsEqual)} (${r.upstream.programs})</td><td class="${r.setupEqual ? '' : 'loss'}">${same(r.setupEqual)} (${f(r.upstream.setupCalls)})</td><td class="${r.frameEqual ? '' : 'loss'}">${same(r.frameEqual)} (${f(r.upstream.frameCalls)})</td><td class="${r.pixelsEqual ? 'win' : 'loss'}">${r.pixelsEqual ? 'identical' : `${f(r.pixels.different)} differ`}</td></tr>`).join(''),
  ) + `<p class="objective-note">Each page loads twice in headless Chrome with an import map pointing <code>three</code> at upstream r187 or at threelil (mixed mode: ${f(rend.artifact?.redirectedModules ?? 0)} upstream modules served from the threelil build, the rest from upstream source until converted). Time and <code>Math.random</code> are deterministic (upstream’s e2e injection, one animation frame); <code>Math.random</code> restarts from the seed once <code>three</code> has initialised${rend.results[0]?.upstream?.libraryInitRandomCalls != null ? ` (initialisation draws ${f(rend.results[0].upstream.libraryInitRandomCalls)} values upstream, ${f(rend.results[0].threelil.libraryInitRandomCalls)} with threelil: UUIDs of module-level helpers)` : ''}, so the example’s own random stream is the same on both sides. Compared: every <code>shaderSource</code> text, every WebGL call with its arguments before and during the frame, and the screenshot pixel by pixel. Command: <code>npm run test:render</code>.</p>`;
}

// ── Speed ───────────────────────────────────────────────────────────────────────────────────────────────────────
if (bench) {
  const s = bench.summary, total = speedRows.length, same = total - clearlyFaster.length - clearlySlower.length;
  const ms = (v) => (v < 0.01 ? v.toFixed(5) : v < 1 ? v.toFixed(4) : v.toFixed(2));
  const share = (n) => `${((n / total) * 100).toFixed(2)}%`;
  $('speed-lede').insertAdjacentHTML('beforeend', ` <strong>${f(s.nodeWins)} of ${f(s.nodeWorkloads)} are faster with threelil; ${f(s.nodeWorkloads - s.nodeWins)} are slower.</strong>`);
  $('speed-summary').innerHTML = `<div class="split-bar" role="img" aria-label="${f(clearlyFaster.length)} clearly faster, ${f(same)} about the same, ${f(clearlySlower.length)} clearly slower">
      <div class="faster" style="width:${share(clearlyFaster.length)}">${f(clearlyFaster.length)} clearly faster</div>
      <div class="even" style="width:${share(same)}">${f(same)} about the same</div>
      ${clearlySlower.length ? `<div class="slower" style="width:${share(clearlySlower.length)}">${f(clearlySlower.length)}</div>` : ''}
    </div>
    <div class="facts">
      <div><strong>${s.nodeGeomeanRatio.toFixed(2)}×</strong><span>A typical test takes ${pctOff(s.nodeGeomeanRatio)} ${s.nodeGeomeanRatio < 1 ? 'less' : 'more'} time than with the original.</span></div>
      <div><strong>${f(clearlyFaster.length)}</strong><span>tests are more than ${NOISE * 100}% faster. The best: ${(() => { const b = [...speedRows].sort((a, c) => a.ratio - c.ratio)[0]; return `${esc(b.workload)}, ${(1 / b.ratio).toFixed(1)}× as fast`; })()}.</span></div>
      <div><strong class="${clearlySlower.length ? 'loss-text' : ''}">${f(clearlySlower.length)}</strong><span>tests are more than ${NOISE * 100}% slower. They are listed below, worst first.</span></div>
    </div>`;
  const by = (r) => (r >= 2 ? `${r.toFixed(1)}× the time` : `+${((r - 1) * 100).toFixed(1)}%`);
  $('slow-list').innerHTML = clearlySlower.length
    ? `<div class="slow-rows">${clearlySlower.map((r) => `<div class="slow-row"><div><b>${esc(r.workload)}</b><small>${esc(r.suite)} · ${ms(r.upstreamMs)} ms → ${ms(r.threelilMs)} ms</small></div><div class="meter"><i style="width:${Math.min(100, ((r.ratio - 1) / 0.5) * 100).toFixed(1)}%"></i></div><div class="by">${by(r.ratio)}</div></div>`).join('')}</div>`
    : '<p class="none">No test is clearly slower than the original.</p>';
  $('slow-lede').textContent = clearlySlower.length || slightlySlower.length
    ? `Every row here is a loss, and the goal is an empty list. ${f(slightlySlower.length)} more tests are up to ${NOISE * 100}% slower, which is close to how much the same test varies from run to run on this machine; they are in the full table.`
    : 'Nothing here: no test is slower than the original.';
  const cls = (r) => (r < 1 ? 'win' : r > 1 ? 'loss' : '');
  $('bench').innerHTML = table(
    `Node ${esc(bench.node)} · ${esc(bench.machine)} · median ms per batch · ${stamp(bench.generatedAt)} UTC · threelil time ÷ original time, below 1 is faster`,
    ['Test', 'Original', 'threelil', 'Ratio'],
    bench.suites.map((su) => `<tr class="group"><th scope="row" colspan="4">${esc(su.suite)}${su.mode === 'mixed' ? ' (mixed mode)' : ''}</th></tr>` + su.rows.map((r) => `<tr><td>${esc(r.workload)}</td><td>${ms(r.upstreamMs)}</td><td>${ms(r.threelilMs)}</td><td class="${cls(r.ratio)}">${r.ratio.toFixed(3)}${r.sameChecksum ? '' : ' · checksum differs'}</td></tr>`).join('')).join(''),
  ) + `<p class="objective-note">Open world: threelil's public build used from JavaScript, against upstream r187's shipped <code>three.module.js</code>. Mixed-mode suites need classes not converted yet: both sides import upstream source and the threelil side serves every converted module from the threelil build. Each test runs in a fresh process per side, sides alternate, both compute the same checksum. Command: <code>npm run bench</code>.</p>`;
}

// ── Drawing on the graphics card ────────────────────────────────────────────────────────────────────────────────
if (!gpu) $('bench-gpu').innerHTML = `<p>Not measured yet. How fast frames are drawn is only measured on a real graphics card in a visible Chrome window (1280×720 at devicePixelRatio 2, antialias): the renderer scenes, including <code>meshes:50000</code>, <code>instancing:50000</code> and <code>shadows:1000</code>, and the eight demo apps. That run opens a window on the maintainer's screen, so it is started by hand: <code>npm run bench:gpu</code>. Timings from a software renderer are not published as performance.</p>`;
else {
  const ms = (v) => (v == null ? '–' : v.toFixed(2)), ratio = (r) => (r == null ? '<td>–</td>' : `<td class="${r < 1 ? 'win' : r > 1 ? 'loss' : ''}">${r.toFixed(3)}</td>`);
  const side = (x) => (x.ok ? `<td>${ms(x.cpuMs)}</td><td>${ms(x.gpuMs)}</td><td>${x.fps.toFixed(1)}</td><td>${x.p95Ms.toFixed(1)}</td><td>${f(Math.round(x.firstFrameMs))}</td>` : `<td colspan="5" class="loss">fails: ${esc((x.errors[0] ?? '').slice(0, 90))}</td>`);
  const part = (kind, title, caption) => {
    const rows = gpu.rows.filter((r) => r.kind === kind);
    if (!rows.length) return '';
    return `<div class="table-wrap"><table><caption>${caption}</caption><thead><tr><th rowspan="2">${title}</th><th colspan="5">Original</th><th colspan="5">threelil</th><th colspan="2">Ratio</th></tr><tr><th>CPU ms</th><th>GPU ms</th><th>fps</th><th>p95 ms</th><th>first ms</th><th>CPU ms</th><th>GPU ms</th><th>fps</th><th>p95 ms</th><th>first ms</th><th>CPU</th><th>GPU</th></tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r.id)}</th>${side(r.upstream)}${side(r.threelil)}${ratio(r.cpuRatio)}${ratio(r.gpuRatio)}</tr>`).join('')}</tbody></table></div>`;
  };
  const both = gpu.rows.filter((r) => r.cpuRatio != null), geo = (k) => (both.length ? Math.exp(both.reduce((a, r) => a + Math.log(r[k]), 0) / both.length).toFixed(3) : '–');
  $('bench-gpu').innerHTML = `<p>${esc(gpu.gpu)} · ${esc(gpu.chrome)} · visible window, ${esc(gpu.viewport)}, antialias · median of ${gpu.runs} runs per side · ${stamp(gpu.generatedAt)} UTC · commit <code>${esc(gpu.sourceCommit.slice(0, 7))}</code>${gpu.retries.length || gpu.relaunches ? ` · ${gpu.retries.length} retried runs, ${gpu.relaunches} Chrome relaunches` : ''}. ${both.filter((r) => r.cpuRatio < 1).length} of ${both.length} measured rows faster on CPU (geometric mean ${geo('cpuRatio')}), ${both.filter((r) => r.gpuRatio < 1).length} on the GPU-inclusive frame (${geo('gpuRatio')}). Load average ${gpu.machineLoad.start.join(' / ')} at start on ${gpu.machineLoad.cores} cores (shared machine).</p>${part('scene', 'Scene', 'Renderer scenes · upstream r187 shipped build vs threelil public build (mixed mode for unconverted modules)')}${part('app', 'Demo app', 'Demo apps · Vite-built JS twin vs LilScript closed-world build')}<p class="objective-note">CPU ms: the page's <code>requestAnimationFrame</code> callbacks (scene update plus <code>renderer.render</code>). GPU ms: the same plus a 1-pixel <code>readPixels</code>, which waits for the GPU to finish the frame. fps and p95 frame interval come from a run without <code>readPixels</code>; the display's refresh rate caps fps. First ms: navigation start to the first finished frame. Ratio = threelil / original, below 1 is faster. Command: <code>npm run bench:gpu</code>.</p>`;
}

// ── Size details ────────────────────────────────────────────────────────────────────────────────────────────────
const delta = (a, b) => { const d = (a / b - 1) * 100; return `<td class="${d < 0 ? 'win' : d > 0 ? 'loss' : ''}">${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d).toFixed(1)}%</td>`; };
if (ex) {
  const trip = (s) => `${f(s.raw)} / ${f(s.gzip9)} / ${f(s.brotli11)}`, n = ex.apps.length, t = ex.totals, checks = new Map((exr?.results ?? []).map((r) => [r.id, r]));
  const won = (k) => (ex.wins[k] === n ? `smaller in all ${n}` : ex.wins[k] === 0 ? `larger in all ${n}` : `smaller in ${ex.wins[k]} of ${n}`);
  $('apps-lede').insertAdjacentHTML('beforeend', ` <strong>As plain files threelil is ${won('raw')}. After gzip it is ${won('gzip9')}, after Brotli ${won('brotli11')}</strong> (all eight together after Brotli: ${f(t.threelil.brotli11)} B against ${f(t.boundary.brotli11)} B).`);
  const status = (id) => { const r = checks.get(id); if (!r) return '<td>not run</td>'; if (r.equal) return '<td class="win">same frame</td>'; const e = r.threelilErrors[0] ?? r.threeErrors[0]; return `<td class="loss">${e ? `fails: ${esc(e.slice(0, 80))}` : `${f(r.differentPixels)} px differ`}</td>`; };
  $('examples').innerHTML = table(
    `Bytes raw / gzip -9 / Brotli 11 · lilscript ${esc(ex.compiler.revision.slice(0, 8))} · vite ${esc(ex.tools.vite)} · ${stamp(ex.generatedAt)} UTC`,
    ['App', 'threelil', 'Original, same boundary', 'Brotli difference', 'Original, whole library', 'Still taken from the original', 'Picture check'],
    ex.apps.map((a) => `<tr><th scope="row"><a href="./examples/${esc(a.id)}/">${esc(a.title)}</a></th><td>${trip(a.threelil)}</td><td>${trip(a.boundary)}</td>${delta(a.threelil.brotli11, a.boundary.brotli11)}<td>${trip(a.full)}</td><td>${esc(Object.values(a.externs).flat().join(', '))}</td>${status(a.id)}</tr>`).join(''),
  ) + `<p class="objective-note">Each app is written once in LilScript against threelil and once in JavaScript against <code>three</code>. Classes not converted yet (WebGLRenderer, WebGLRenderTarget) and the GLTFLoader addon enter the LilScript app through <code>import extern</code> from upstream <code>three</code>. The JavaScript twin is measured on the same boundary: the same names external, the rest bundled from upstream source by Vite. Picture check: headless Chrome, fixed 1/60 s frame clock, seeded random, ${exr ? f(exr.frames) : '-'} frames, screenshot compared pixel by pixel with the JavaScript twin. Commands: <code>node scripts/infra/build-examples.mjs</code>, <code>node test/examples/run.mjs</code>.</p>`;
}
if (sb) {
  const d = (v) => `<td class="${v < 0 ? 'win' : v > 0 ? 'loss' : ''}">${v > 0 ? '+' : ''}${f(v)}</td>`, r3 = (r) => (r == null ? '' : r.toFixed(3)), T = sb.totals;
  const laneRows = [...sb.lanes].sort((a, b) => (a.lane[0] === '(') - (b.lane[0] === '(')).map((l) => `<tr><th scope="row">${esc(l.lane)}</th><td>${f(l.files)}</td><td>${f(l.threelil.raw)} / ${f(l.threelil.brotli11)}</td><td>${f(l.upstream.raw)} / ${f(l.upstream.brotli11)}</td>${d(l.threelil.raw - l.upstream.raw)}${d(l.threelil.brotli11 - l.upstream.brotli11)}<td>${r3(l.ratio.raw)} / ${r3(l.ratio.gzip9)} / ${r3(l.ratio.brotli11)}</td></tr>`).join('');
  const fileRows = sb.files.filter((x) => !x.outside && x.file[0] !== '(').slice(0, 20).map((x) => `<tr><th scope="row"><code>${esc(x.file)}</code></th><td>${esc(x.lane)}</td><td>${f(x.threelil.raw)}</td><td>${f(x.upstream.raw)}</td>${d(x.threelil.raw - x.upstream.raw)}${d(x.threelil.brotli11 - x.upstream.brotli11)}</tr>`).join('');
  $('size-breakdown').innerHTML = `<p>Every output byte is traced back to the source file it came from, on both sides, so each part of the library can be compared on its own. A plus is bytes threelil has over the original.</p>`
    + table(`Per part of the library · ${stamp(sb.measuredAt)} UTC at <code>${esc(sb.commit)}</code> · compiler ${esc(sb.compiler ?? '')}`, ['Part', 'Files', 'threelil raw / br', 'Original raw / br', 'Δ raw', 'Δ br', 'Ratio raw / gz / br'], laneRows)
    + table('The 20 files with the largest raw loss', ['File', 'Part', 'threelil raw', 'Original raw', 'Δ raw', 'Δ br'], fileRows)
    + `<p class="objective-note">Attribution goes through source maps: threelil's public build (same settings as <code>dist</code>, plus external maps: ${f(T.threelilMapsBuild.raw)} B raw against ${f(T.threelilDist.raw)} B for <code>dist</code>) and upstream's converted boundary minified by Rolldown (${f(T.upstreamRolldown.raw)} B). Code the compiler emits without a source origin is placed by kind: string tables (the ShaderChunk GLSL) go to the file that holds their keys, the export statement to <code>(export facade)</code>, forwarding methods <code>m(a){return f(this,a)}</code> to <code>(method shells)</code>, the rest to the preceding mapped file. Several threelil files merge upstream files (Materials, Curves, Radial…), so the per-part rows are the fair comparison. Raw bytes add up; gzip and Brotli compress each group alone, so they compare the two sides but do not add up. <code>node scripts/infra/size-breakdown.mjs</code>.</p>`;
}
{
  const nat = comparison.variations?.native;
  if (nat) $('native-variation').innerHTML = `<p>The numbers above are for threelil used from JavaScript, as a drop-in for <code>three</code>. When an app is itself written in LilScript the JavaScript-facing export layer is not needed, and the same library comes out like this.</p>`
    + table(esc(nat.label), ['Measure', 'Original (best)', 'Drop-in threelil', 'LilScript-only threelil', 'LilScript-only vs original', 'Build'],
      nat.objectives.map((n) => { const o = objective(n.objective), ob = o.original.sizes[o.metric], cb = o.lilscript.sizes[o.metric], nb = n.lilscript.sizes[n.metric]; return `<tr><th scope="row">${esc(n.objective)}</th><td>${f(ob)} B · ${esc(o.original.tool)}</td><td>${f(cb)} B</td><td><a href="${esc(n.lilscript.artifact)}">${f(nb)} B</a></td>${delta(nb, ob)}<td>${n.lilscript.buildSeconds.toFixed(1)} s</td></tr>`; }).join(''))
    + `<p class="objective-note">${esc(nat.description)} Entry: <a href="${esc(nat.entry)}"><code>${esc(nat.entry.split('/').pop())}</code></a>.</p>`;
}
if (lanes) {
  const full = lanes.boundaries.full, keys = ['raw', 'gzip9', 'brotli11'], best = Object.fromEntries(keys.map((k) => [k, Math.min(...full.lanes.filter((l) => l.minified).map((l) => l.sizes[k]))]));
  $('original-lanes').innerHTML = `<p>The complete original library, all ${f(full.expectedExports)} names, minified with each common tool. The smallest result in each column is what threelil has to beat once the port is complete.</p>`
    + table(`${esc(lanes.upstream)} · ${f(full.expectedExports)} exports of <code>src/Three.js</code>`, ['Tool', 'Version', 'Raw', 'gzip-9', 'Brotli-11', 'Build'],
      full.lanes.map((l) => `<tr><th scope="row">${esc(l.tool)}</th><td>${esc(l.version)}</td>${keys.map((k) => `<td class="${l.minified && l.sizes[k] === best[k] ? 'win' : ''}">${f(l.sizes[k])} B</td>`).join('')}<td>${l.buildSeconds.toFixed(3)} s</td></tr>`).join(''))
    + `<p class="objective-note">Every tool bundles the same tree (upstream <code>src/</code> with upstream’s rollup <code>glsl()</code> transform), target ${esc(lanes.target)}, console calls kept. r187 ships no minified build, so the shipped row is the unminified <code>three.module.js</code> + <code>three.core.js</code> pair, listed for reference.</p>`;
}
if (pkg) $('package-build').innerHTML = table(
  `${esc(pkg.package)} ${esc(pkg.version)} · checked ${stamp(pkg.checkedAt)} UTC at <code>${esc(pkg.sourceCommit.slice(0, 7))}</code>`,
  ['Check', 'Command', 'Result'],
  pkg.validation.checks.map((c) => `<tr><th scope="row">${esc(c.suite)}</th><td><code>${esc(c.command.join(' '))}</code></td><td class="${c.returncode === 0 ? 'win' : 'loss'}">${c.returncode === 0 ? 'passed' : 'failed'} · <a href="${esc(c.log)}">log</a></td></tr>`).join(''),
) + `<p class="objective-note">${pkg.artifacts.map((a) => `<code>${esc(a.path)}</code> ${f(a.bytes)} B`).join(', ')}, built with the repository’s <code>lilscript.toml</code> in ${pkg.packageBuildSeconds.toFixed(1)} s. ${pkg.download ? `<a href="${esc(pkg.download)}">Download the checked package</a> (sha256 <code>${esc(pkg.sha256.slice(0, 12))}</code>…). ` : ''}npm publication is independent.</p>`;

// ── Page chrome ─────────────────────────────────────────────────────────────────────────────────────────────────
{
  const progress = document.querySelector('.progress');
  const update = () => { const room = document.documentElement.scrollHeight - innerHeight; progress.style.transform = `scaleX(${room > 0 ? scrollY / room : 0})`; };
  addEventListener('scroll', update, {passive: true});
  update();
  // A link into a folded section opens it.
  const openTarget = () => { const el = location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null; const fold = el?.closest('details'); if (fold) { fold.open = true; el.scrollIntoView(); } };
  addEventListener('hashchange', openTarget);
  openTarget();
}

// ── Run the math: both libraries, in this browser ───────────────────────────────────────────────────────────────
{
  const form = $('math-form'), output = $('math-output');
  const run = (T, seed) => {
    let s = seed >>> 0;
    const rnd = () => ((s = Math.imul(s ^ s >>> 15, 2246822507) + 1 >>> 0) / 4294967296) * 4 - 2;
    const out = [], m = new T.Matrix4(), p = new T.Vector3(), q = new T.Quaternion(), k = new T.Vector3();
    for (let i = 0; i < 200; i++) {
      p.set(rnd(), rnd(), rnd()); q.set(rnd(), rnd(), rnd(), rnd()).normalize(); k.set(rnd() + 3, rnd() + 3, rnd() + 3);
      m.compose(p, q, k).invert().decompose(p, q, k);
      out.push(...m.elements, p.x, p.y, p.z, q.x, q.y, q.z, q.w, k.x, k.y, k.z);
    }
    return new Float64Array(out);
  };
  let libs;
  const compare = async () => {
    try {
      libs ??= Promise.all([import(objective('brotli').lilscript.artifact), import(comparison.minifiers[0].artifact)]);
      const [lil, orig] = await libs, seed = Number(new FormData(form).get('seed')) || 0;
      const a = run(lil, seed), b = run(orig, seed), ua = new Uint32Array(a.buffer), ub = new Uint32Array(b.buffer);
      let diff = 0;
      for (let i = 0; i < ua.length; i++) if (ua[i] !== ub[i]) diff++;
      output.textContent = diff ? `Different: ${f(diff)} of ${f(ua.length)} machine words do not match` : `Match: all ${f(a.length)} numbers are identical, bit for bit`;
      output.classList.toggle('loss', !!diff);
    } catch (error) {
      output.textContent = `Could not run: ${error.message}`;
      output.classList.add('loss');
    }
  };
  form.addEventListener('submit', (event) => { event.preventDefault(); compare(); });
  compare();
}
