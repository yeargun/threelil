// One command for every benchmark (`npm run bench`): each Node suite (benchmarks/*.workloads.mjs, upstream shipped
// build vs threelil build, or mixed mode where the suite needs unconverted classes) and the browser renderer suite.
// Writes reports/bench.json (published on the site). Other lanes: `npm run bench -- --only <suite>` for one suite,
// or `node benchmarks/run.mjs <suite>` directly.
//
//   node benchmarks/all.mjs [--only suite[,suite]] [--runs N] [--no-browser] [--browser-only] [--reuse-node]
// --reuse-node takes the Node suites from test-output/bench/<suite>.json of an earlier run (still a full report).
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const runs = opt('runs', '5');
const only = opt('only')?.split(',');
const browserOnly = args.includes('--browser-only');
const tmp = join(root, 'test-output/bench'); mkdirSync(tmp, { recursive: true });
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
const distHash = (await import('node:crypto')).createHash('sha256').update(readFileSync(join(root, 'dist/three.module.js'))).digest('hex');

const suites = [];
if (!browserOnly) {
  for (const f of readdirSync(join(root, 'benchmarks')).filter((f) => f.endsWith('.workloads.mjs')).sort()) {
    const suite = f.replace('.workloads.mjs', ''); if (only && !only.includes(suite)) continue;
    console.log(`\n== ${suite}`);
    const json = join(tmp, `${suite}.json`);
    if (!args.includes('--reuse-node')) execFileSync(process.execPath, [join(root, 'benchmarks/run.mjs'), suite, '--runs', runs, '--json', json], { stdio: 'inherit', cwd: root });
    suites.push(JSON.parse(readFileSync(json, 'utf8')));
  }
}
let browser = null;
if (!args.includes('--no-browser') && (!only || only.includes('browser'))) {
  console.log('\n== browser');
  const json = join(tmp, 'browser.json');
  execFileSync(process.execPath, [join(root, 'benchmarks/browser/run.mjs'), '--runs', runs, '--json', json], { stdio: 'inherit', cwd: root });
  browser = JSON.parse(readFileSync(json, 'utf8'));
}
const rows = suites.flatMap((s) => s.rows);
const geo = (a) => Math.exp(a.reduce((s, x) => s + Math.log(x), 0) / a.length);
const summary = {
  nodeWorkloads: rows.length,
  nodeWins: rows.filter((r) => r.ratio < 1).length,
  nodeGeomeanRatio: rows.length ? +geo(rows.map((r) => r.ratio)).toFixed(3) : null,
  checksumsEqual: rows.every((r) => r.sameChecksum),
  browserScenes: browser?.rows.length ?? 0,
  browserWins: browser?.rows.filter((r) => r.frameRatio < 1).length ?? 0,
  browserGeomeanFrameRatio: browser?.rows.length ? +geo(browser.rows.map((r) => r.frameRatio)).toFixed(3) : null,
};
const report = {
  generatedAt: new Date().toISOString(), commit: git('rev-parse', 'HEAD'), distSha256: distHash, node: process.version,
  machine: `${(await import('node:os')).cpus()[0].model}, ${(await import('node:os')).cpus().length} cores`,
  world: 'open (threelil public build used from JavaScript); closed world joins with the examples/ apps',
  summary, suites, browser,
};
const out = join(root, only || browserOnly || args.includes('--no-browser') ? 'test-output/bench-partial.json' : 'reports/bench.json');
writeFileSync(out, JSON.stringify(report, null, 1) + '\n');
console.log(`\n${JSON.stringify(summary)}\nwrote ${out}`);
