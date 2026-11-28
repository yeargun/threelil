// Comparison data for the site and lilscript.eddocu.com (site/comparison.json, schemaVersion 4, the schema every
// *lil port publishes and ~/lilscript/web/scripts/refresh-library-data.mjs reads).
//
//   node scripts/infra/build-comparison.mjs            measure: original lanes on the converted boundary, one fresh
//                                                      LilScript compile per objective (raw, gzip, brotli), upstream
//                                                      unit tests against every artifact, then write site data
//   node scripts/infra/build-comparison.mjs --verify   check committed artifacts and config hashes (CI, build-site)
//
// Boundary: the part of `three` the port has converted (PORT_STATUS.md converted/verified files). Both sides are
// measured on exactly that export list; the row grows as lanes land, and becomes the full `three` entry at the end
// of phase 1.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, existsSync } from 'node:fs';
import { resolve, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync, execFileSync } from 'node:child_process';
import { gzipSync, brotliCompressSync, constants } from 'node:zlib';
import { homedir, cpus, totalmem, platform, release, arch } from 'node:os';
import { withCompilerLock } from './compiler-lock.mjs';

const hash = (value) => createHash('sha256').update(value).digest('hex');
const OBJECTIVES = ['raw', 'gzip', 'brotli'];
const METRIC = { raw: 'raw', gzip: 'gzip9', brotli: 'brotli11' };

export function verifyComparison(root) {
  const data = JSON.parse(readFileSync(join(root, 'site/comparison.json'), 'utf8'));
  if (data.schemaVersion !== 4 || data.objectives.length !== 3) throw Error('Expected three objective builds');
  const seen = new Set();
  for (const row of data.objectives) {
    if (seen.has(row.objective)) throw Error('Duplicate objective'); seen.add(row.objective);
    for (const artifact of [row.lilscript, row.original]) {
      const bytes = readFileSync(join(root, 'site', artifact.artifact));
      if (hash(bytes) !== artifact.sha256 || bytes.length !== artifact.sizes.raw) throw Error(`Artifact changed: ${artifact.artifact}`);
    }
    const config = readFileSync(join(root, 'site', row.lilscript.config), 'utf8');
    if (hash(config) !== row.lilscript.configSha256 || !config.includes(`codecs = "${row.objective}"`)) throw Error('Objective/config mismatch');
  }
  for (const row of data.variations?.native?.objectives ?? []) {
    const bytes = readFileSync(join(root, 'site', row.lilscript.artifact));
    if (hash(bytes) !== row.lilscript.sha256 || bytes.length !== row.lilscript.sizes.raw) throw Error(`Artifact changed: ${row.lilscript.artifact}`);
    const config = readFileSync(join(root, 'site', row.lilscript.config), 'utf8');
    if (hash(config) !== row.lilscript.configSha256 || !config.includes(`codecs = "${row.objective}"`)) throw Error('Native objective/config mismatch');
  }
  for (const row of data.minifiers) if (hash(readFileSync(join(root, 'site', row.artifact))) !== row.sha256) throw Error('Upstream artifact changed');
  return data;
}

const sizes = (b) => ({ raw: b.length, gzip9: gzipSync(b, { level: 9 }).length,
  brotli11: brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_LGWIN]: 22,
    [constants.BROTLI_PARAM_SIZE_HINT]: b.length } }).length });

// Upstream unit tests, unchanged, with every converted upstream file redirected to `artifact`.
function validate(root, artifact) {
  const command = ['node', 'scripts/test-upstream.mjs'];
  const r = spawnSync(process.execPath, command.slice(1), { cwd: root, encoding: 'utf8',
    env: { ...process.env, THREELIL_ARTIFACT: artifact }, maxBuffer: 1 << 26 });
  const summary = JSON.parse((r.stdout.match(/^\{"files".*$/m) ?? ['{}'])[0]);
  const ok = r.status === 0 && /same pass\/fail list as upstream/.test(r.stdout);
  return { suite: 'three r187 test/unit (redirected)', checks: summary.tests ?? 0, passed: summary.passed ?? 0,
    failed: summary.failed ?? 0, command: [`THREELIL_ARTIFACT=${relative(root, artifact)}`, ...command], ok };
}

function measure(root) {
  const compiler = process.env.LILSCRIPT_COMPILER ?? resolve(homedir(), 'lilscript/target/release/lilscript');
  const out = join(root, 'site/comparison-artifacts');
  rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });

  // 1. Original lanes on the current converted boundary.
  execFileSync(process.execPath, ['scripts/infra/build-original.mjs', '--boundary', 'converted'], { cwd: root, stdio: 'inherit' });
  const report = JSON.parse(readFileSync(join(root, 'reports/original-lanes.json'), 'utf8'));
  const boundary = report.boundaries.converted;
  const minifiers = boundary.lanes.filter((l) => l.minified).map((l) => {
    const artifact = `./comparison-artifacts/original-${l.lane}.mjs`;
    copyFileSync(join(root, l.artifacts[0]), join(root, 'site', artifact));
    const b = readFileSync(join(root, 'site', artifact));
    return { tool: l.tool, version: l.version, artifact, sizes: sizes(b), sha256: hash(b), buildSeconds: l.buildSeconds };
  });

  // 2. One fresh LilScript compilation per objective, persistent caches off, one worker.
  const toml = readFileSync(join(root, 'lilscript.toml'), 'utf8');
  if (!/codecs = "\w+"/.test(toml)) throw Error('lilscript.toml has no [objective] codecs line');
  const builds = [];
  for (const objective of OBJECTIVES) {
    const dir = join(root, '.tmp/comparison', objective);
    rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    const config = `./comparison-artifacts/lilscript-${objective}.toml`;
    writeFileSync(join(root, 'site', config), toml.replace(/codecs = "\w+"/, `codecs = "${objective}"`));
    const command = [compiler, '--target', 'js-module', '--objective', objective, '--cache', 'off', '--jobs', '1', '--out-dir', dir];
    const seconds = withCompilerLock(() => {
      const t0 = process.hrtime.bigint();
      const r = spawnSync(command[0], command.slice(1), { cwd: root, stdio: ['ignore', 'inherit', 'inherit'] });
      if (r.status !== 0) throw Error(`LilScript ${objective} build failed`);
      return Number(process.hrtime.bigint() - t0) / 1e9;
    });
    const artifact = `./comparison-artifacts/lilscript-${objective}.mjs`;
    copyFileSync(join(dir, 'three.module.js'), join(root, 'site', artifact));
    const b = readFileSync(join(root, 'site', artifact));
    builds.push({ objective, artifact, sizes: sizes(b), sha256: hash(b), buildSeconds: seconds, config,
      configSha256: hash(readFileSync(join(root, 'site', config))),
      command: ['lilscript', ...command.slice(1, -1), `.tmp/comparison/${objective}`] });
    console.log(`lilscript ${objective}: ${JSON.stringify(builds.at(-1).sizes)} in ${seconds.toFixed(1)} s`);
  }

  // 2a. Export boundary.
  const exportsByFile = JSON.parse(readFileSync(join(root, 'test/upstream-exports.json'), 'utf8'));
  const full = exportsByFile['src/Three.js'];
  const lilNames = (src) => [...src.matchAll(/export\s*\{([^}]*)\}/g)].flatMap((m) => m[1].split(',').map((p) => p.trim().split(/\s+as\s+/).pop()).filter(Boolean));
  const lil = new Set(lilNames(readFileSync(join(root, 'site', builds[0].artifact), 'utf8')));
  const orig = new Set(lilNames(readFileSync(join(root, 'site', minifiers[0].artifact), 'utf8')));
  const sharedExports = [...orig].filter((n) => lil.has(n)).sort();
  const additionalExports = [...lil].filter((n) => !orig.has(n)).sort();
  const missing = [...orig].filter((n) => !lil.has(n));
  if (missing.length) throw Error(`threelil lacks ${missing.length} boundary exports: ${missing.slice(0, 10).join(', ')}`);

  // 2b. LilScript-native variation (the other ports' `variations.native`): one entry that imports every boundary
  // export from src/three.lil and keeps them live in one array, so the JS export names and their facade drop away.
  // Same settings as the public build otherwise, one compile per objective; the artifact must load and yield every value.
  const entry = './comparison-artifacts/lilscript-native-entry.lil';
  writeFileSync(join(root, 'site', entry), `import { ${sharedExports.map((n, i) => `${n} as _e${i}`).join(', ')} } from "../../src/three.lil";\n` +
    `export JsValue _n = JS.array(${sharedExports.map((_, i) => `_e${i}`).join(', ')});\n`);
  const nativeToml = toml.replace(/^select = .*\n/m, '').replace(/^entry_names = .*$/m, 'entry_names = "index.mjs"')
    .replace(/^public = "src\/three\.lil"$/m, 'index = "lilscript-native-entry.lil"');
  if (!nativeToml.includes('index = "lilscript-native-entry.lil"')) throw Error('lilscript.toml [delivery.entries] public line not found');
  const natives = [];
  for (const objective of OBJECTIVES) {
    const dir = join(root, '.tmp/comparison', `native-${objective}`);
    rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    const config = `./comparison-artifacts/lilscript-native-${objective}.toml`;
    writeFileSync(join(root, 'site', config), nativeToml.replace(/codecs = "\w+"/, `codecs = "${objective}"`));
    const command = [compiler, '--config', join('site', config), '--target', 'js-module', '--objective', objective, '--cache', 'off', '--jobs', '1', '--out-dir', dir];
    const seconds = withCompilerLock(() => {
      const t0 = process.hrtime.bigint();
      const r = spawnSync(command[0], command.slice(1), { cwd: root, stdio: ['ignore', 'inherit', 'inherit'] });
      if (r.status !== 0) throw Error(`LilScript native ${objective} build failed`);
      return Number(process.hrtime.bigint() - t0) / 1e9;
    });
    const artifact = `./comparison-artifacts/lilscript-native-${objective}.mjs`;
    copyFileSync(join(dir, 'index.mjs'), join(root, 'site', artifact));
    const b = readFileSync(join(root, 'site', artifact));
    const load = spawnSync(process.execPath, ['--input-type=module', '-e',
      `const m = await import(${JSON.stringify(join(root, 'site', artifact))}); const a = m._n;` +
      `if (!Array.isArray(a) || a.length !== ${sharedExports.length} || a.some((v) => v === undefined)) throw Error('bad export array');` +
      `const v = new a[${sharedExports.indexOf('Vector3')}](1, 2, 3); if (v.length() !== Math.sqrt(14)) throw Error('Vector3');`], { encoding: 'utf8' });
    if (load.status !== 0) throw Error(`native ${objective} artifact does not load: ${load.stderr.slice(0, 500)}`);
    natives.push({ objective, artifact, sizes: sizes(b), sha256: hash(b), buildSeconds: seconds, config,
      configSha256: hash(readFileSync(join(root, 'site', config))),
      command: ['lilscript', ...command.slice(1, -1), `.tmp/comparison/native-${objective}`] });
    console.log(`lilscript native ${objective}: ${JSON.stringify(natives.at(-1).sizes)} in ${seconds.toFixed(1)} s`);
  }

  // 3. Behaviour: upstream unit tests against every artifact, both sides.
  const runs = builds.map((b) => ({ objective: b.objective, ...validate(root, join(root, 'site', b.artifact)) }));
  const originalRuns = minifiers.map((m) => ({ minifier: m.tool, ...validate(root, join(root, 'site', m.artifact)) }));
  for (const r of [...runs, ...originalRuns]) console.log(`validate ${r.objective ?? r.minifier}: ${r.passed}/${r.checks} ${r.ok ? 'ok' : 'DIFFERS'}`);

  const compilerBin = readFileSync(compiler);
  const lilRepo = resolve(compiler, '../../..');
  let baseRevision = readFileSync(join(root, 'LILSCRIPT_REVISION'), 'utf8').trim(), dirty = false;
  try { dirty = execFileSync('git', ['-C', lilRepo, 'status', '--porcelain', 'src'], { encoding: 'utf8' }).trim() !== ''; } catch {}
  const machine = { cpu: cpus()[0].model, logicalCpus: cpus().length, memoryGiB: Math.round(totalmem() / 2 ** 30),
    os: `${platform()}-${release()}-${arch()}`, node: process.version };
  const measuredAt = new Date().toISOString();
  const files = boundary.files.length;
  const scope = `Converted part of three r187: the ${files} upstream files PORT_STATUS.md marks converted (${sharedExports.length} of the ${full.length} exports of the \`three\` entry), both sides measured on that same export list. Not yet the complete three entry; the row grows as the port lands.`;
  const data_best = (o) => Math.min(...minifiers.map((m) => m.sizes[METRIC[o]]));
  const data = {
    schemaVersion: 4, name: 'threelil', package: 'threelil', measuredAt,
    compiler: { baseRevision, binarySha256: hash(compilerBin), hasLocalSourceChanges: dirty },
    upstream: { package: 'three', version: report.upstream.split('@')[1], external: [], sharedExports,
      excludedExports: full.filter((n) => !orig.has(n)).sort(), additionalExports,
      resolution: { platform: 'neutral', conditions: ['import'], mainFields: ['module', 'main'], target: report.target,
        defines: {}, css: 'none; JavaScript only', transforms: report.transforms } },
    scope, machine,
    objectives: builds.map((b) => {
      const best = minifiers.reduce((a, m) => (m.sizes[METRIC[b.objective]] < a.sizes[METRIC[b.objective]] ? m : a));
      return { objective: b.objective, metric: METRIC[b.objective],
        lilscript: { artifact: b.artifact, sizes: b.sizes, sha256: b.sha256, buildSeconds: b.buildSeconds, config: b.config, configSha256: b.configSha256 },
        original: { tool: best.tool, version: best.version, artifact: best.artifact, sizes: best.sizes, sha256: best.sha256, buildSeconds: best.buildSeconds },
        ratio: b.sizes[METRIC[b.objective]] / best.sizes[METRIC[b.objective]] };
    }),
    minifiers,
    validation: { checks: runs.reduce((a, r) => a + r.checks, 0), runs, ok: runs.every((r) => r.ok),
      scope: 'Upstream three r187 unit tests, unchanged, with converted upstream files redirected to each objective artifact; same pass/fail list as upstream required.' },
    originalValidation: { checks: originalRuns.reduce((a, r) => a + r.checks, 0), runs: originalRuns,
      note: 'Mixed-mode harness limit, not a build defect: an upstream file is redirected only when the artifact exports all its names. src/math/ColorManagement.js also exports LinearToSRGB/SRGBToLinear, which `three` does not, so against an original artifact the tests keep upstream ColorManagement (separate state from the artifact Color) and 12 Color tests differ.' },
    variations: { compat: { label: 'Original JS API (drop-in)', description: 'Exact upstream `three` exports, public property names and subclassing.' },
      native: { label: 'LilScript-native (closed-world)', entry,
        description: `LilScript-native closed-world surface: all ${sharedExports.length} boundary exports kept live in one array from src/three.lil, JS named-export facade removed, same compiler settings; the artifact is checked to load and yield every value. Example apps (reports/examples.json) are the closed-world app comparison.`,
        objectives: natives.map((b) => ({ objective: b.objective, metric: METRIC[b.objective],
          lilscript: { artifact: b.artifact, sizes: b.sizes, sha256: b.sha256, buildSeconds: b.buildSeconds, config: b.config, configSha256: b.configSha256 },
          ratio: b.sizes[METRIC[b.objective]] / data_best(b.objective) })) } },
  };
  writeFileSync(join(root, 'site/comparison.json'), JSON.stringify(data, null, 1) + '\n');
  writeFileSync(join(root, 'site/comparison-builds.json'), JSON.stringify({ measuredAt, machine, compiler: data.compiler,
    lilscript: builds.map(({ objective, command, buildSeconds, config }) => ({ objective, command, buildSeconds, config })),
    native: natives.map(({ objective, command, buildSeconds, config }) => ({ objective, command, buildSeconds, config })),
    original: { command: ['node', 'scripts/infra/build-original.mjs', '--boundary', 'converted'], report: boundary },
    validation: data.validation, originalValidation: data.originalValidation }, null, 1) + '\n');
  for (const o of data.variations.native.objectives) console.log(`native ${o.objective}: ${o.lilscript.sizes[o.metric]} (${((o.ratio - 1) * 100).toFixed(1)}%)`);
  for (const o of data.objectives) console.log(`${o.objective}: lilscript ${o.lilscript.sizes[o.metric]} vs ${o.original.tool} ${o.original.sizes[o.metric]} (${((o.ratio - 1) * 100).toFixed(1)}%)`);
  if (!data.validation.ok) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
  if (process.argv.includes('--verify')) { verifyComparison(root); console.log('All objective artifacts and configuration hashes match'); }
  else { measure(root); verifyComparison(root); }
}
