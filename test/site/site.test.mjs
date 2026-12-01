import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyComparison } from '../../scripts/infra/build-comparison.mjs';
const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
test('three independently targeted builds have current artifact and config hashes', () => {
  const data = verifyComparison(root);
  assert.deepEqual(data.objectives.map((row) => row.objective), ['raw', 'gzip', 'brotli']);
  for (const row of data.objectives) {
    assert.equal(row.metric, { raw: 'raw', gzip: 'gzip9', brotli: 'brotli11' }[row.objective]);
    assert.equal(row.ratio, row.lilscript.sizes[row.metric] / row.original.sizes[row.metric]);
    assert.equal(row.original.sizes[row.metric], Math.min(...data.minifiers.map((m) => m.sizes[row.metric])));
    assert.ok(row.lilscript.buildSeconds > 0); assert.ok(row.original.buildSeconds > 0);
  }
});
test('native variation: three objective builds of the same boundary, in the refresh-library-data shape', () => {
  const data = verifyComparison(root), nat = data.variations.native;
  assert.match(readFileSync(join(root, 'site/index.html'), 'utf8'), /id="native-variation"/);
  assert.deepEqual(nat.objectives.map((row) => row.objective), ['raw', 'gzip', 'brotli']);
  const entry = readFileSync(join(root, 'site', nat.entry), 'utf8');
  for (const name of data.upstream.sharedExports) assert.match(entry, new RegExp(`\\b${name} as _e\\d+\\b`));
  for (const row of nat.objectives) { assert.ok(row.lilscript.sizes[row.metric] > 0); assert.ok(row.lilscript.buildSeconds > 0); }
});
test('comparison data is current, validated and on one export boundary', () => {
  const html = readFileSync(join(root, 'site/index.html'), 'utf8');
  const module = readFileSync(join(root, 'site/objective-comparison.js'), 'utf8');
  assert.match(html, /id="compression-comparison"/); assert.match(html, /id="objective-build-times"/);
  assert.match(module, /separate compilation targeting/); assert.match(module, /upstream’s own sources/);
  assert.doesNotMatch(html, /previous release|previous version|old compiler|earlier compiler|last release/i);
  const data = JSON.parse(readFileSync(join(root, 'site/comparison.json'), 'utf8'));
  assert.equal(data.schemaVersion, 4); assert.ok(data.validation.ok); assert.ok(data.validation.checks > 0);
  assert.ok(data.upstream.sharedExports.length > 0); assert.ok(data.minifiers.length >= 5);
});
test('built Pages artifact contains the current data', () => {
  const data = JSON.parse(readFileSync(join(root, 'site/comparison.json'), 'utf8'));
  assert.equal(readFileSync(join(root, '_site/comparison.json'), 'utf8'), readFileSync(join(root, 'site/comparison.json'), 'utf8'));
  for (const row of data.objectives) for (const item of [row.lilscript, row.original]) assert.ok(existsSync(join(root, '_site', item.artifact)));
  for (const file of ['app.js', 'styles.css', 'objective-comparison.js', 'objective-comparison.css', 'original-lanes.json', '.nojekyll']) assert.ok(existsSync(join(root, '_site', file)), file);
});
test('checked package snapshot is validated, hash-checked and packed into the site', () => {
  const facts = JSON.parse(readFileSync(join(root, 'site/package-build.json'), 'utf8'));
  assert.equal(facts.schemaVersion, 1); assert.ok(facts.validation.ok);
  assert.deepEqual(facts.validation.checks.map((c) => c.suite), ['test', 'pack']);
  assert.ok(facts.artifacts.some((a) => a.path === 'dist/three.module.js'));
  const built = JSON.parse(readFileSync(join(root, '_site/package-build.json'), 'utf8'));
  assert.ok(built.validation.ok); assert.equal(built.download, './downloads/package.tgz');
  assert.ok(built.files.some((f) => f.path === 'dist/three.module.js'));
  assert.ok(existsSync(join(root, '_site/downloads/package.tgz')));
  for (const c of facts.validation.checks) assert.ok(existsSync(join(root, '_site', c.log)), c.log);
  assert.match(readFileSync(join(root, 'site/index.html'), 'utf8'), /id="package-build"/);
});
test('rendering suite report covers at least 25 upstream examples and is in the site', () => {
  const report = JSON.parse(readFileSync(join(root, 'reports/render.json'), 'utf8'));
  assert.equal(report.mode, 'upstream-vs-threelil'); assert.ok(report.totals.examples >= 25);
  assert.ok(report.artifact.redirectedModules > 0);
  for (const r of report.results) assert.ok(r.threelil.artifactLoads > 0, r.name);
  assert.equal(readFileSync(join(root, '_site/render.json'), 'utf8'), readFileSync(join(root, 'reports/render.json'), 'utf8'));
});
test('benchmark report covers Node suites and browser scenes and is in the site', () => {
  const report = JSON.parse(readFileSync(join(root, 'reports/bench.json'), 'utf8'));
  assert.ok(report.summary.nodeWorkloads >= 40); assert.ok(report.summary.checksumsEqual);
  for (const s of report.suites) assert.ok(s.mode === 'build' || s.mode === 'mixed', s.suite);
  assert.ok(report.browser.rows.length >= 6); for (const r of report.browser.rows) assert.ok(r.sameWork && r.isolated, r.scene);
  assert.equal(readFileSync(join(root, '_site/bench.json'), 'utf8'), readFileSync(join(root, 'reports/bench.json'), 'utf8'));
  assert.match(readFileSync(join(root, 'site/index.html'), 'utf8'), /id="bench"/);
});
test('GPU benchmark: runner present, last run (if any) from a visible window on the real GPU, in the site', () => {
  assert.match(readFileSync(join(root, 'package.json'), 'utf8'), /"bench:gpu": "node benchmarks\/browser\/run-gpu.mjs"/);
  assert.match(readFileSync(join(root, 'site/index.html'), 'utf8'), /id="bench-gpu"/);
  const file = join(root, 'reports/bench-gpu.json');
  if (!existsSync(file)) { assert.ok(!existsSync(join(root, '_site/bench-gpu.json'))); return; }
  const report = JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(report.headless, false); assert.doesNotMatch(report.gpu, /SwiftShader/i); assert.ok(report.runs >= 5);
  const scenes = report.rows.filter((r) => r.kind === 'scene'), apps = report.rows.filter((r) => r.kind === 'app');
  for (const s of ['meshes:50000', 'instancing:50000', 'shadows:1000']) assert.ok(scenes.some((r) => r.id === s), s);
  assert.ok(apps.length >= 8);
  for (const r of report.rows) assert.ok(r.upstream.ok > 0, r.id);
  assert.equal(readFileSync(join(root, '_site/bench-gpu.json'), 'utf8'), readFileSync(file, 'utf8'));
});
test('example apps: eight LilScript apps with JS twins, sizes, render check, pages in the site', () => {
  const report = JSON.parse(readFileSync(join(root, 'reports/examples.json'), 'utf8'));
  const render = JSON.parse(readFileSync(join(root, 'reports/examples-render.json'), 'utf8'));
  assert.ok(report.apps.length >= 8);
  for (const app of report.apps) {
    for (const k of ['threelil', 'boundary', 'full']) assert.ok(app[k].raw > 0 && app[k].brotli11 > 0, `${app.id} ${k}`);
    assert.equal(app.threelil.mode, 'production', app.id);
    assert.equal(app.threelil.propertyMangling.applied, true, app.id);
    assert.equal(typeof app.threelil.propertyMangling.renamed, 'boolean', app.id);
    for (const codec of ['raw', 'gzip9', 'brotli11']) {
      assert.equal(app.cold[codec], app.threelil[codec] + Object.values(app.externRuntime).reduce((sum, file) => sum + file[codec], 0), app.id);
    }
    for (const f of ['index.html', 'three.html', 'threelil.html', 'three.js', 'threelil.js']) assert.ok(existsSync(join(root, '_site/examples', app.id, f)), `${app.id}/${f}`);
    const deployed = readFileSync(join(root, '_site/examples', app.id, 'threelil.js'));
    assert.equal(createHash('sha256').update(deployed).digest('hex'), app.threelil.sha256, app.id);
    assert.ok(render.results.some((r) => r.id === app.id), app.id);
  }
  assert.ok(existsSync(join(root, '_site/examples/vendor/three.module.js')));
  assert.equal(readFileSync(join(root, '_site/examples.json'), 'utf8'), readFileSync(join(root, 'reports/examples.json'), 'utf8'));
  assert.match(readFileSync(join(root, 'site/index.html'), 'utf8'), /id="examples"/);
});
test('size breakdown: every lane, raw bytes add up to both builds, in the site', () => {
  const r = JSON.parse(readFileSync(join(root, 'reports/size-breakdown.json'), 'utf8'));
  const sum = (side) => r.files.reduce((s, f) => s + f[side].raw, 0);
  assert.equal(sum('threelil'), r.totals.threelilMapsBuild.raw);
  assert.equal(sum('upstream'), r.totals.upstreamRolldown.raw);
  for (const lane of ['core', 'animation', 'materials', 'geometry', 'shaders', 'webgl', 'loaders']) assert.ok(r.lanes.some((l) => l.lane === lane), lane);
  assert.equal(readFileSync(join(root, '_site/size-breakdown.json'), 'utf8'), readFileSync(join(root, 'reports/size-breakdown.json'), 'utf8'));
  assert.match(readFileSync(join(root, 'site/index.html'), 'utf8'), /id="size-breakdown"/);
});
