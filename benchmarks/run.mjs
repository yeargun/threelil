// Runs benchmark workloads against upstream `three` (vendor/three/build/three.module.js, the shipped build)
// and threelil (dist/three.module.js), each workload in a fresh process per side, alternating sides, and
// reports the median time per batch. Usage: node benchmarks/run.mjs [suite=math] [--runs N] [--only text] [--json path]
// A suite that exports `mixed = true` needs classes threelil has not converted yet: both sides then import upstream
// source (vendor/three/src/Three.js), and the threelil side runs with test/register-loader.mjs, which serves every
// converted module from threelil's build (same mixed mode as the upstream tests). Module boundaries are the same on
// both sides, so the difference is the converted code.
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { writeFileSync, mkdirSync } from 'node:fs';

const root = resolve(new URL('..', import.meta.url).pathname);
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const suite = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1]?.startsWith('--') !== true) ?? 'math';
const runs = Number(opt('runs', 7));
const only = opt('only');
const jsonOut = opt('json');
const suiteModule = await import(`./${suite}.workloads.mjs`);
const mixed = suiteModule.mixed === true;
const upstreamSrc = resolve(root, 'vendor/three/src/Three.js');
// A suite may name its own threelil artifact (`export const artifact`, e.g. the webgl lane's internal test build,
// whose adapters the public build does not export) and an async `prepare()` that builds it when stale.
if (!process.env.BENCH_CHILD && suiteModule.prepare) await suiteModule.prepare();
const sides = mixed ? { upstream: upstreamSrc, threelil: upstreamSrc } : { upstream: resolve(root, 'vendor/three/build/three.module.js'), threelil: resolve(root, process.env.THREELIL_ARTIFACT ?? suiteModule.artifact ?? 'dist/three.module.js') };

if (process.env.BENCH_CHILD) {
  const { workloads } = await import(`./${suite}.workloads.mjs`);
  const T = await import(process.env.BENCH_MODULE);
  const make = workloads[process.env.BENCH_CHILD];
  const check = make(T)(); // checksum of one batch on fresh state: both sides must compute the same
  const fn = make(T);
  // Warm up 300 ms, then size samples to >= 5 ms each so timer resolution and GC noise stay small.
  const t0 = performance.now(); let warm = 0;
  while (performance.now() - t0 < 300) { fn(); warm++; }
  const reps = Math.max(1, Math.ceil(5 / (300 / warm)));
  const times = [];
  for (let i = 0; i < 25; i++) { const s = performance.now(); for (let k = 0; k < reps; k++) fn(); times.push((performance.now() - s) / reps); }
  times.sort((a, b) => a - b);
  process.stdout.write(JSON.stringify({ ms: times[times.length >> 1], check }));
  process.exit(0);
}

const { workloads } = suiteModule;
const sideArgs = { upstream: [], threelil: mixed ? ['--no-warnings', '--import', resolve(root, 'test/register-loader.mjs')] : [] };
const rows = [];
for (const name of Object.keys(workloads)) {
  if (only && !name.includes(only)) continue;
  const res = { upstream: [], threelil: [] }; const checks = {};
  for (let r = 0; r < runs; r++) {
    for (const side of r % 2 ? ['threelil', 'upstream'] : ['upstream', 'threelil']) {
      const out = JSON.parse(execFileSync(process.execPath, [...sideArgs[side], new URL(import.meta.url).pathname, suite],
        { env: { ...process.env, BENCH_CHILD: name, BENCH_MODULE: sides[side] }, encoding: 'utf8' }));
      res[side].push(out.ms); checks[side] = out.check;
    }
  }
  const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
  const u = med(res.upstream), l = med(res.threelil);
  const row = { workload: name, upstreamMs: +u.toFixed(4), threelilMs: +l.toFixed(4), ratio: +(l / u).toFixed(3), sameChecksum: Object.is(checks.upstream, checks.threelil) };
  rows.push(row);
  console.log(`${name.padEnd(34)} upstream ${u.toFixed(4)} ms  threelil ${l.toFixed(4)} ms  ratio ${row.ratio}${row.sameChecksum ? '' : '  CHECKSUM DIFFERS'}`);
}
mkdirSync(resolve(root, 'test-output'), { recursive: true });
const report = { suite, mode: mixed ? 'mixed' : 'build', runs, node: process.version, rows };
writeFileSync(resolve(root, jsonOut ?? `test-output/bench-${suite}.json`), JSON.stringify(report, null, 1));
