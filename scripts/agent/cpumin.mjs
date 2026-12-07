// Geometry lane round 24: CPU-time minimum of one benchmark workload, upstream build vs dist, alternating fresh
// processes. Under heavy machine load the wall-clock median drifts; process.cpuUsage min is steadier.
// usage: node scripts/agent/cpumin.mjs <suite> "<workload>" [--procs 6] [--batches 15]
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
const root = resolve(new URL('../..', import.meta.url).pathname);
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? Number(args[i + 1]) : d; };
const [suite, name] = args;
if (process.env.CPUMIN_CHILD) {
  const { workloads } = await import(resolve(root, `benchmarks/${suite}.workloads.mjs`));
  const T = await import(process.env.CPUMIN_MODULE);
  const fn = workloads[name](T);
  const check = fn();
  const t0 = performance.now(); let warm = 0;
  while (performance.now() - t0 < 300) { fn(); warm++; }
  const reps = Math.max(1, Math.ceil(10 / (300 / warm)));
  let best = Infinity;
  for (let b = 0; b < opt('batches', 15); b++) {
    const c = process.cpuUsage();
    for (let k = 0; k < reps; k++) fn();
    const d = process.cpuUsage(c);
    best = Math.min(best, (d.user + d.system) / 1000 / reps);
  }
  process.stdout.write(JSON.stringify({ ms: best, check }));
  process.exit(0);
}
const sides = { upstream: resolve(root, 'vendor/three/build/three.module.js'), threelil: resolve(root, process.env.THREELIL_ARTIFACT ?? 'dist/three.module.js') };
const best = { upstream: Infinity, threelil: Infinity }; const checks = {};
for (let p = 0; p < opt('procs', 6); p++) {
  for (const side of p % 2 ? ['threelil', 'upstream'] : ['upstream', 'threelil']) {
    const out = execFileSync(process.execPath, [new URL(import.meta.url).pathname, ...args], { env: { ...process.env, CPUMIN_CHILD: '1', CPUMIN_MODULE: sides[side] } });
    const r = JSON.parse(out); best[side] = Math.min(best[side], r.ms); checks[side] = r.check;
  }
}
console.log(JSON.stringify({ workload: name, upstreamMs: +best.upstream.toFixed(4), threelilMs: +best.threelil.toFixed(4), ratio: +(best.threelil / best.upstream).toFixed(3), sameChecksum: checks.upstream === checks.threelil }));
