// Example apps (examples/<id>/): each written once in LilScript against threelil (threelil/main.lil, compiled closed
// world with examples/lilscript.toml) and once in JavaScript against `three` (three/main.js, bundled by Vite with tree
// shaking and the Oxc minifier). Classes not converted yet enter the LilScript app through `import extern` from
// upstream `three` (and examples/jsm addons always do), so three sizes are measured per app:
//
//   threelil   the LilScript app as compiled; its `import extern` specifiers stay external
//   boundary   the JS twin bundled with exactly the LilScript app's `import extern` names external: same boundary
//   full       the JS twin bundled whole by Vite: the page the site runs and bench:gpu measures
//
// Output (committed, the Pages workflow has no compiler): site/examples/<id>/{three.js (twin, Vite bundle),threelil.js,*.html},
// site/examples/vendor/ (upstream `three` + addons for the LilScript pages' import map), site/examples/models/,
// reports/examples.json.
//
//   node scripts/infra/build-examples.mjs [--only id,id] [--dev] [--no-lil]
//   node scripts/infra/build-examples.mjs --maps [--only id,id]   -> reports/examples-breakdown.json only (site and
//     reports/examples.json untouched): both sides rebuilt with source maps (threelil: examples/lilscript.toml plus
//     source_maps = "external"; twin: the same-boundary Vite build with sourcemap), every byte attributed to its lane
//     (scripts/infra/sourcemap-attr.mjs) or to the app's own source "(app)".
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { resolve, dirname, join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync, brotliCompressSync, constants } from 'node:zlib';
import { spawnSync, execFileSync } from 'node:child_process';
import { withCompilerLock } from './compiler-lock.mjs';
import { compileMangled, prepareMangledBuild } from './mangled-build.mjs';
import { laneOf, attribute, place, size, lilClassifier } from './sourcemap-attr.mjs';

const root = resolve(new URL('../..', import.meta.url).pathname);
const vendor = join(root, 'vendor/three');
const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const dev = args.includes('--dev');
const noLil = args.includes('--no-lil');
const maps = args.includes('--maps');
const apps = JSON.parse(readFileSync(join(root, 'examples/apps.json'), 'utf8'));
const only = opt('--only')?.split(',');
const selected = only ? apps.filter((a) => only.includes(a.id)) : apps;
const compiler = process.env.LILSCRIPT_COMPILER ?? join(process.env.HOME, 'lilscript/target/release/lilscript');
const mangledCompiler = dev || noLil ? null : prepareMangledBuild(root);
const pkg = (p) => JSON.parse(readFileSync(join(root, 'node_modules', p, 'package.json'), 'utf8')).version;
const TARGET = 'es2022';
const siteDir = join(root, 'site/examples');
const tmp = join(root, '.tmp/examples');
mkdirSync(tmp, { recursive: true });

const brotli = (b) => brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: b.length } }).length;
const measure = (b) => ({ raw: b.length, gzip9: gzipSync(b, { level: 9 }).length, brotli11: brotli(b), sha256: createHash('sha256').update(b).digest('hex') });

// Upstream source with upstream's rollup glsl() transform (same tree as build-original.mjs), for the boundary builds.
const glsl = (code) => code.replace(/\/\* glsl \*\/`(.*?)`/sg, (m, p1) => JSON.stringify(p1.trim().replace(/\r/g, '')
  .replace(/[ \t]*\/\/.*\n/g, '').replace(/[ \t]*\/\*[\s\S]*?\*\//g, '').replace(/\n{2,}/g, '\n')));
const tree = join(tmp, 'src-tree');
rmSync(tree, { recursive: true, force: true });
(function copy(dir) {
  for (const name of readdirSync(dir)) {
    const f = join(dir, name);
    if (statSync(f).isDirectory()) { copy(f); continue; }
    if (!f.endsWith('.js')) continue;
    const out = join(tree, relative(vendor, f));
    mkdirSync(dirname(out), { recursive: true });
    const src = readFileSync(f, 'utf8');
    writeFileSync(out, /\.glsl\.js$/.test(f) ? glsl(src) : src);
  }
})(join(vendor, 'src'));

// Which upstream file defines each `three` name, and which files are converted.
const exportsByFile = JSON.parse(readFileSync(join(root, 'test/upstream-exports.json'), 'utf8'));
const threeNames = new Set(exportsByFile['src/Three.js']);
const definedIn = new Map();
// A file named after the export wins over barrels such as src/geometries/Geometries.js (todo, re-exports only).
for (const [f, names] of Object.entries(exportsByFile)) for (const n of names) if (threeNames.has(n) && f.endsWith(`/${n}.js`)) definedIn.set(n, f);
for (const [f, names] of Object.entries(exportsByFile)) {
  if (/^src\/Three(\.\w+)?\.js$/.test(f)) continue;
  for (const n of names) if (threeNames.has(n) && !definedIn.has(n)) definedIn.set(n, f);
}
const status = new Map([...readFileSync(join(root, 'PORT_STATUS.md'), 'utf8').matchAll(/^\| `(src\/[^`]+)` \| [\d,]+ \| (\w+) \|/gm)].map((m) => [m[1], m[2]]));

function parseLil(file) {
  const src = readFileSync(file, 'utf8');
  const externs = {};
  for (const m of src.matchAll(/^import extern \{([^}]*)\} from "([^"]+)";/gm)) (externs[m[2]] ??= []).push(...m[1].split(',').map((s) => s.trim()).filter(Boolean));
  const native = [...src.matchAll(/^import \{([^}]*)\} from "[^"]*\/src\/[^"]+\.lil";/gm)].flatMap((m) => m[1].split(',').map((s) => s.trim()).filter(Boolean));
  return { externs, native };
}
function parseJs(file) {
  const src = readFileSync(file, 'utf8');
  const imports = {};
  for (const m of src.matchAll(/^import \{([^}]*)\} from '([^']+)';/gm)) (imports[m[2]] ??= []).push(...m[1].split(',').map((s) => s.trim()).filter(Boolean));
  return imports;
}

const { build } = await import('vite');
async function vite(input, { external = [], plugins = [], treeshake, library = false, sourcemap = false } = {}) {
  const dir = join(tmp, 'vite-out');
  await build({ configFile: false, logLevel: 'silent', root, publicDir: false, plugins,
    build: { outDir: dir, emptyOutDir: true, sourcemap, target: TARGET, minify: 'oxc', modulePreload: false, reportCompressedSize: false,
      rolldownOptions: { input, external, ...(treeshake ? { treeshake } : {}), ...(library ? { preserveEntrySignatures: 'strict' } : {}),
        output: { format: 'es', entryFileNames: 'out.js', codeSplitting: false } } } });
  return sourcemap ? { code: readFileSync(join(dir, 'out.js')), map: JSON.parse(readFileSync(join(dir, 'out.js.map'), 'utf8')), dir }
    : readFileSync(join(dir, 'out.js'));
}
// `three` resolved to a module that re-exports each name from its upstream source file, except the names the
// LilScript app takes from upstream `three` (`import extern`), which come from the external `three`.
function boundaryPlugin(externNames) {
  const id = '\0three-boundary';
  return { name: 'three-boundary', enforce: 'pre',
    resolveId(source, importer) { if (source === 'three' && importer !== id) return id; return null; },
    load(source) {
      if (source !== id) return null;
      const byFile = new Map();
      const ext = [];
      for (const n of threeNames) {
        if (externNames.has(n)) { ext.push(n); continue; }
        const f = definedIn.get(n);
        if (!f) continue;
        byFile.set(f, [...(byFile.get(f) ?? []), n]);
      }
      return [...byFile].map(([f, ns]) => `export { ${ns.join(', ')} } from ${JSON.stringify(join(tree, f))};`).join('\n')
        + (ext.length ? `\nexport { ${ext.join(', ')} } from 'three';\n` : '\n');
    } };
}

function compileLil(app) {
  const entry = join(root, 'examples', app.id, 'threelil/main.lil');
  const out = join(tmp, app.id, maps ? 'threelil-maps.js' : 'threelil.js');
  mkdirSync(dirname(out), { recursive: true });
  let config = join(root, 'examples/lilscript.toml');
  if (maps) {
    const toml = readFileSync(config, 'utf8').replace(/^host_modules = "external"$/m, '$&\nsource_maps = "external"\nsources_content = false');
    if (!toml.includes('source_maps')) throw Error('examples/lilscript.toml shape changed');
    writeFileSync(config = join(tmp, 'lilscript-maps.toml'), toml);
  }
  if (!dev) {
    const { artifact, seconds, propertyMangling } = compileMangled(root, mangledCompiler.binary, {
      entry, config, directory: join(dirname(out), maps ? 'mangled-maps' : 'mangled'), filename: 'main.js',
    });
    console.log(`  lilscript ${seconds.toFixed(1)} s · ${propertyMangling.renamed ? 'private fields renamed' : 'no eligible fields in output'}`);
    return { code: readFileSync(artifact), seconds, propertyMangling, ...(maps ? { map: JSON.parse(readFileSync(artifact + '.map', 'utf8')) } : {}) };
  }
  return withCompilerLock((waited) => {
    const t0 = performance.now();
    const r = spawnSync(compiler, [entry, '--target', 'js-module', '--config', config, '--cache', 'off',
      '--output', out, ...(dev ? ['--mode', 'development'] : [])], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
    const seconds = (performance.now() - t0) / 1000;
    if (r.status !== 0) throw new Error(`${app.id}: lilscript failed\n${(r.stderr || r.stdout).split('\n').filter((l) => !l.startsWith('warning:')).join('\n')}`);
    console.log(`  lilscript ${seconds.toFixed(1)} s (waited ${(waited / 1000).toFixed(1)} s for the compiler lock)`);
    return { code: readFileSync(out), seconds, ...(maps ? { map: JSON.parse(readFileSync(out + '.map', 'utf8')) } : {}) };
  });
}

const page = (title, body, head = '') => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><style>html,body{margin:0;height:100%;overflow:hidden;background:#111}canvas{display:block}</style>${head}</head>
<body>${body}</body></html>
`;
const importMap = `<script type="importmap">{"imports":{"three":"../vendor/three.module.js","three/addons/":"../vendor/addons/"}}</script>`;
const fmt = (s) => `${s.raw.toLocaleString('en-US')} / ${s.gzip9.toLocaleString('en-US')} / ${s.brotli11.toLocaleString('en-US')}`;

const reportFile = join(root, 'reports/examples.json');
const previous = existsSync(reportFile) ? JSON.parse(readFileSync(reportFile, 'utf8')) : { apps: [] };
const results = new Map(previous.apps.map((a) => [a.id, a]));
const addonSpecifiers = new Set();
const breakdown = [];

// Build the real runtime first so the pages can include it in the cold-load size.
const runtime = new Map();
if (!maps) {
  const vendorDir = join(siteDir, 'vendor');
  rmSync(vendorDir, { recursive: true, force: true });
  mkdirSync(join(vendorDir, 'addons'), { recursive: true });
  writeFileSync(join(tmp, 'three-entry.js'), "export * from 'three';\n");
  const threeRuntime = await vite(join(tmp, 'three-entry.js'), { library: true });
  writeFileSync(join(vendorDir, 'three.module.js'), threeRuntime);
  runtime.set('three', measure(threeRuntime));
  for (const app of apps) for (const specifier of Object.keys(parseLil(join(root, 'examples', app.id, 'threelil/main.lil')).externs)) {
    if (specifier.startsWith('three/addons/')) addonSpecifiers.add(specifier);
  }
  for (const specifier of addonSpecifiers) {
    const rest = specifier.slice('three/addons/'.length);
    const to = join(vendorDir, 'addons', rest);
    mkdirSync(dirname(to), { recursive: true });
    const addon = await vite(join(root, 'node_modules/three/examples/jsm', rest), { external: [/^three$/], library: true });
    writeFileSync(to, addon);
    runtime.set(specifier, measure(addon));
  }
  mkdirSync(join(siteDir, 'models'), { recursive: true });
  copyFileSync(join(vendor, 'examples/models/gltf/RobotExpressive/RobotExpressive.glb'), join(siteDir, 'models/RobotExpressive.glb'));
}

// --maps: one app's bytes by lane on both sides. threelil map sources are relative to the compiler's cwd (root); the
// twin's are relative to Vite's output directory (upstream files in the src-tree copy, the virtual boundary module).
async function breakdownApp(app, externThree, jsFile) {
  const twin = await vite(jsFile, { plugins: [boundaryPlugin(externThree)], treeshake: { moduleSideEffects: false }, sourcemap: true,
    external: (id, importer) => (id === 'three' && importer === '\0three-boundary') || id.startsWith('three/addons/') });
  const lil = compileLil(app);
  const group = (abs) => {
    const r = relative(root, abs);
    if (r.startsWith('examples/')) return '(app)';
    if (r.startsWith('src/')) return r.replace(/\.lil$/, '.js');
    const t = relative(tree, abs);
    return t.startsWith('src/') ? t : `(other) ${r}`;
  };
  const lilKinds = {}, twinKinds = {};
  const lilFrags = place(attribute({ code: lil.code.toString().replace(/\n?\/\/# sourceMappingURL=.*\s*$/, ''), map: lil.map, dir: root },
    (p, dir) => group(resolve(dir, p))), lilClassifier(root), lilKinds);
  const twinFrags = place(attribute({ code: twin.code.toString().replace(/\n?\/\/# sourceMappingURL=.*\s*$/, ''), map: twin.map, dir: twin.dir },
    (p, dir) => p.includes('three-boundary') ? '(export facade)' : group(resolve(dir, p))), null, twinKinds);
  const byLane = (frags) => { const m = new Map(); for (const [f, parts] of frags) { const l = f === '(app)' ? f : laneOf(f); m.set(l, [...(m.get(l) ?? []), ...parts]); } return m; };
  const L = byLane(lilFrags), T = byLane(twinFrags);
  const lanes = [...new Set([...L.keys(), ...T.keys()])].map((lane) => ({ lane, threelil: size(L.get(lane) ?? []), twin: size(T.get(lane) ?? []) }))
    .sort((a, b) => (b.threelil.brotli11 - b.twin.brotli11) - (a.threelil.brotli11 - a.twin.brotli11));
  const files = [...new Set([...lilFrags.keys(), ...twinFrags.keys()])].map((file) => ({ file, threelil: size(lilFrags.get(file) ?? []), twin: size(twinFrags.get(file) ?? []) }))
    .sort((a, b) => (b.threelil.brotli11 - b.twin.brotli11) - (a.threelil.brotli11 - a.twin.brotli11));
  const row = { id: app.id, threelil: size([lil.code.toString()]), twin: size([twin.code.toString()]), sourceless: { threelil: lilKinds, twin: twinKinds }, lanes, files };
  console.log(`  whole threelil ${fmt(row.threelil)} · twin ${fmt(row.twin)}  (maps builds; lane rows compress each group alone)`);
  for (const l of lanes) console.log(`  ${l.lane.padEnd(16)} ${fmt(l.threelil).padStart(26)} vs ${fmt(l.twin).padStart(26)}  Δbr ${l.threelil.brotli11 - l.twin.brotli11}`);
  return row;
}

for (const app of selected) {
  console.log(`${app.id}`);
  const lilFile = join(root, 'examples', app.id, 'threelil/main.lil');
  const jsFile = join(root, 'examples', app.id, 'three/main.js');
  const { externs, native } = parseLil(lilFile);
  const twin = parseJs(jsFile);
  const externThree = new Set(externs.three ?? []);
  const twinThree = twin.three ?? [];
  const mismatch = twinThree.filter((n) => !externThree.has(n) && !native.includes(n));
  if (mismatch.length) throw new Error(`${app.id}: the JS twin imports ${mismatch.join(', ')} that the LilScript app neither imports nor externs`);
  const staleExterns = [...externThree].filter((n) => ['converted', 'verified'].includes(status.get(definedIn.get(n))));
  if (staleExterns.length) console.log(`  note: now converted, switch from import extern to the threelil module: ${staleExterns.join(', ')}`);
  if (maps) { breakdown.push(await breakdownApp(app, externThree, jsFile)); continue; }
  const out = join(siteDir, app.id);
  mkdirSync(out, { recursive: true });

  let t0 = performance.now();
  const full = await vite(jsFile);
  const fullSeconds = (performance.now() - t0) / 1000;
  t0 = performance.now();
  const boundary = await vite(jsFile, { plugins: [boundaryPlugin(externThree)], treeshake: { moduleSideEffects: false },
    external: (id, importer) => (id === 'three' && importer === '\0three-boundary') || id.startsWith('three/addons/') });
  const boundarySeconds = (performance.now() - t0) / 1000;
  // The page runs the Vite-built twin (three and addons bundled in), the build the closed-world rows compare.
  writeFileSync(join(out, 'three.js'), full);

  let lil = results.get(app.id)?.threelil ?? null;
  if (!noLil) {
    const { code, seconds, propertyMangling } = compileLil(app);
    writeFileSync(join(out, 'threelil.js'), code);
    lil = { ...measure(code), buildSeconds: +seconds.toFixed(2), mode: dev ? 'development' : 'production', propertyMangling };
  }
  const dependencies = new Set(Object.keys(externs));
  if ([...dependencies].some((specifier) => specifier.startsWith('three/addons/'))) dependencies.add('three');
  const externRuntime = Object.fromEntries([...dependencies].map((specifier) => [specifier, runtime.get(specifier)]));
  const cold = lil && Object.fromEntries(['raw', 'gzip9', 'brotli11'].map((codec) => [codec,
    lil[codec] + Object.values(externRuntime).reduce((bytes, file) => bytes + file[codec], 0),
  ]));
  const row = {
    id: app.id, title: app.title, about: app.about,
    externs, nativeNames: native, staleExterns,
    threelil: lil, cold, externRuntime,
    boundary: { ...measure(boundary), buildSeconds: +boundarySeconds.toFixed(2) },
    full: { ...measure(full), buildSeconds: +fullSeconds.toFixed(2) },
  };
  results.set(app.id, row);
  console.log(`  threelil ${lil ? fmt(lil) : '-'} · JS twin same boundary ${fmt(row.boundary)} · JS twin full ${fmt(row.full)}`);

  writeFileSync(join(out, 'three.html'), page(`${app.title} · three`, '<script type="module" src="./three.js"></script>', importMap));
  writeFileSync(join(out, 'threelil.html'), page(`${app.title} · threelil`, '<script type="module" src="./threelil.js"></script>', importMap));
  writeFileSync(join(out, 'index.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${app.title} · threelil example</title>
<style>body{margin:0;font:13px/1.4 ui-sans-serif,system-ui,sans-serif;background:#0e1014;color:#dfe4ea}header{padding:10px 16px}a{color:#8cc4ff}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:#2a2f38}.pair>div{background:#0e1014;min-width:0}h2{margin:0;padding:8px 12px;font:700 12px/1.2 ui-monospace,monospace}
iframe{width:100%;height:calc(100vh - 110px);border:0;display:block}@media(max-width:700px){.pair{grid-template-columns:1fr}iframe{height:45vh}}</style></head>
<body><header><a href="../../#examples">threelil</a> · <strong>${app.title}</strong> · ${app.about}<br>JavaScript bytes raw / gzip / Brotli. Same-boundary sizes exclude the upstream modules both builds can share. Cold-load sizes include those modules.</header>
<div class="pair"><div><h2>three (JS twin, Vite) · ${fmt(row.full)} B whole · ${fmt(row.boundary)} B same boundary</h2><iframe src="./three.html" title="three"></iframe></div>
<div><h2>threelil (LilScript) · ${lil ? `${fmt(lil)} B app · ${fmt(cold)} B cold load` : '-'}${lil?.propertyMangling?.applied ? ` · ${lil.propertyMangling.renamed ? 'private fields mangled' : 'no eligible private fields in output'}` : ''}</h2><iframe src="./threelil.html" title="threelil"></iframe></div></div></body></html>
`);
}

if (maps) {
  const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
  const file = join(root, 'reports/examples-breakdown.json');
  const prev = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).apps : [];
  const byId = new Map([...prev, ...breakdown].map((r) => [r.id, r]));
  writeFileSync(file, JSON.stringify({ measuredAt: new Date().toISOString(), commit: git('rev-parse', '--short', 'HEAD'),
    method: 'source maps on both sides of each app: threelil with required private-field mangling vs the JS twin on the same boundary; every byte attributed to its source file and lane; per-group gzip/Brotli compress each group alone',
    apps: apps.map((a) => byId.get(a.id)).filter(Boolean) }, null, 2) + '\n');
  process.exit(0);
}

const rows = apps.map((a) => results.get(a.id)).filter(Boolean);
const sum = (k, c) => rows.reduce((s, r) => s + (r[k]?.[c] ?? 0), 0);
const codecs = ['raw', 'gzip9', 'brotli11'];
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
const report = {
  generatedAt: new Date().toISOString(),
  sourceCommit: git('rev-parse', 'HEAD'),
  compiler: noLil ? previous.compiler : { revision: mangledCompiler?.revision ?? execFileSync('git', ['-C', resolve(dirname(compiler), '../..'), 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    binaryModified: statSync(mangledCompiler?.binary ?? compiler).mtime.toISOString() },
  tools: { vite: pkg('vite'), rolldown: pkg('rolldown'), three: pkg('three') },
  settings: {
    threelil: dev ? 'LilScript development build' : 'LilScript with required private-field mangling, Brotli objective, examples/lilscript.toml; import extern specifiers external',
    cold: 'App and its upstream JavaScript dependencies, compressed separately and added',
    boundary: `vite ${pkg('vite')} build, minify oxc, target ${TARGET}, treeshake.moduleSideEffects false; three resolved to upstream src (glsl() transform) name by name, the LilScript app's import extern names and three/addons external`,
    full: `vite ${pkg('vite')} build, minify oxc, target ${TARGET}; three@${pkg('three')} from node_modules, bundled whole`,
  },
  totals: Object.fromEntries(['threelil', 'boundary', 'full', 'cold'].map((k) => [k, Object.fromEntries(codecs.map((c) => [c, sum(k, c)]))])),
  wins: Object.fromEntries(codecs.map((c) => [c, rows.filter((r) => r.threelil && r.threelil[c] < r.boundary[c]).length])),
  apps: rows,
};
writeFileSync(reportFile, JSON.stringify(report, null, 2) + '\n');
console.log(`totals threelil ${fmt(report.totals.threelil)} · same boundary ${fmt(report.totals.boundary)} · full ${fmt(report.totals.full)}; wins raw ${report.wins.raw}, gzip ${report.wins.gzip9}, brotli ${report.wins.brotli11} of ${rows.length}`);
