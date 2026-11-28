// Upstream unit tests, unchanged, in Node.
//   node scripts/test-upstream.mjs --baseline   -> runs against vendor/three/src, writes test/upstream-baseline.json
//   node scripts/test-upstream.mjs              -> runs with converted files redirected to threelil, compares with baseline
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { resolve, relative, join } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const unit = join(root, 'vendor/three/test/unit');
const baselineMode = process.argv.includes('--baseline');
const only = process.argv.filter((a) => !a.startsWith('--')).slice(2);

// Phase 1 scope: everything except WebGPU, nodes, renderers/common, TSL.
const excluded = ['src/renderers/webgpu/', 'src/nodes/', 'src/renderers/common/', 'tsl/'];
function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.tests.js') ? [relative(unit, p)] : [];
  });
}
let files = walk(join(unit, 'src')).filter((f) => !excluded.some((e) => f.startsWith(e))).sort();
if (only.length) files = files.filter((f) => only.some((o) => f.includes(o)));

const args = baselineMode ? ['--no-warnings'] : ['--no-warnings', '--import', join(root, 'test/register-loader.mjs')];
mkdirSync(join(root, 'test-output'), { recursive: true });
const resultsPath = join(root, 'test-output', baselineMode ? 'upstream-baseline-run.json' : `upstream-run-${process.pid}.json`);
execFileSync(process.execPath, [...args, join(root, 'test/upstream-runner.mjs'), ...files],
  { cwd: root, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, THREELIL_RESULTS: resultsPath } });
const run = JSON.parse(readFileSync(resultsPath, 'utf8'));
const count = (s) => run.results.filter((r) => r.status === s).length;
const summary = { files: files.length, tests: run.results.length, passed: count('passed'), failed: count('failed'),
  skipped: count('skipped'), todo: count('todo'), loadErrors: Object.keys(run.loadErrors).length };
console.log(JSON.stringify(summary));

const baselinePath = join(root, 'test/upstream-baseline.json');
if (baselineMode) {
  const map = {};
  for (const r of run.results) map[r.name] = r.status;
  writeFileSync(baselinePath, JSON.stringify({ upstream: 'three@0.187.0 (r187)', runner: 'node + qunit 2.25.0',
    summary, loadErrors: run.loadErrors, tests: map }, null, 1) + '\n');
  console.log('wrote', relative(root, baselinePath));
} else {
  const base = JSON.parse(readFileSync(baselinePath, 'utf8')).tests;
  const diffs = [];
  const seen = new Set();
  for (const r of run.results) {
    seen.add(r.name);
    if (base[r.name] !== r.status) diffs.push({ name: r.name, upstream: base[r.name] ?? 'missing', threelil: r.status, errors: r.errors });
  }
  if (!only.length) for (const n of Object.keys(base)) if (!seen.has(n)) diffs.push({ name: n, upstream: base[n], threelil: 'missing' });
  for (const [f, e] of Object.entries(run.loadErrors)) console.log('load error', f, e);
  for (const d of diffs.slice(0, 50)) console.log(JSON.stringify(d));
  console.log(diffs.length ? `${diffs.length} tests differ from upstream` : 'same pass/fail list as upstream');
  writeFileSync(join(root, only.length ? `test-output/upstream-diff-${process.pid}.json` : 'test-output/upstream-diff.json'), JSON.stringify({ summary, diffs }, null, 1));
  process.exitCode = diffs.length ? 1 : 0;
}
