// Package evidence for the Pages site and ~/lilscript/web/scripts/refresh-library-data.mjs (site/package-build.json).
//   node scripts/infra/package-build.mjs        build dist with lilscript.toml, run npm test against it, pack it,
//                                                snapshot the validated entry files into site/package-artifacts/
//   writePackageDownload(root, output)          (build-site) re-check the snapshot hashes, pack the snapshot into
//                                                _site/downloads/package.tgz, write _site/package-build.json
// The snapshot (not dist/) is what gets published: other lanes change dist on every landing, and the site must only
// serve a package that passed validation. Rerun this script to bring the snapshot up to the current dist.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync, readdirSync, statSync } from 'node:fs';
import { resolve, join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';

const hash = (b) => createHash('sha256').update(b).digest('hex');
const SNAPSHOT = 'site/package-artifacts';
const VALIDATION = 'site/package-validation';

function entryTargets(pkg) {
  const targets = new Set();
  const visit = (v) => { if (typeof v === 'string' && v.startsWith('./') && !v.includes('*')) targets.add(v.slice(2)); else if (v && typeof v === 'object') Object.values(v).forEach(visit); };
  visit(pkg.exports);
  for (const key of ['main', 'module', 'types', 'unpkg', 'jsdelivr']) if (typeof pkg[key] === 'string') targets.add(pkg[key].replace(/^\.\//, ''));
  targets.delete('package.json');
  return [...targets].sort();
}

// Package tree = package.json + README + licenses + entry files, taken from `from` (root or the snapshot).
function stage(root, from, pkg) {
  const dir = join(tmpdir(), `threelil-pack-${process.pid}`);
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const { scripts, devDependencies, ...published } = pkg;
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ ...published, files: entryTargets(pkg) }, null, 2) + '\n');
  for (const f of ['README.md', 'LICENSE', 'LICENSE.three']) if (existsSync(join(root, f))) cpSync(join(root, f), join(dir, f));
  for (const t of entryTargets(pkg)) { mkdirSync(dirname(join(dir, t)), { recursive: true }); cpSync(join(from, t), join(dir, t)); }
  return dir;
}

function walk(dir) {
  return readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
}

export async function writePackageDownload(root, output) {
  const facts = JSON.parse(readFileSync(join(root, 'site/package-build.json'), 'utf8'));
  if (!facts.validation?.ok) throw Error('Package validation must pass before publication');
  if (facts.propertyMangling?.applied !== true || facts.propertyMangling.renamed !== true) throw Error('Package must ship with verified property mangling');
  for (const file of facts.artifacts) {
    const bytes = readFileSync(join(root, SNAPSHOT, file.path));
    if (bytes.length !== file.bytes || hash(bytes) !== file.sha256) throw Error(`Package snapshot changed after validation: ${file.path}`);
  }
  for (const check of facts.validation.checks) if (hash(readFileSync(join(root, 'site', check.log))) !== check.logSha256) throw Error(`Validation log changed: ${check.log}`);
  const pkg = { ...JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')), version: facts.version };
  const dir = stage(root, join(root, SNAPSHOT), pkg);
  const downloads = join(output, 'downloads'); mkdirSync(downloads, { recursive: true });
  const [packed] = JSON.parse(execFileSync('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', downloads], { cwd: dir, encoding: 'utf8' }));
  rmSync(dir, { recursive: true, force: true });
  const files = new Set(packed.files.map((f) => f.path));
  for (const t of entryTargets(pkg)) if (!files.has(t)) throw Error(`Tarball omits advertised entry: ${t}`);
  const destination = join(downloads, 'package.tgz');
  cpSync(join(downloads, packed.filename), destination); rmSync(join(downloads, packed.filename));
  const data = readFileSync(destination);
  writeFileSync(join(output, 'package-build.json'), JSON.stringify({ ...facts, download: './downloads/package.tgz', sha256: hash(data),
    integrity: packed.integrity, files: packed.files.map(({ path, size }) => ({ path, size })),
    scope: 'Checked repository package snapshot. npm publication is independent.' }, null, 2) + '\n');
  console.log(`Checked ${facts.artifacts.length} snapshot entry files; packed ${packed.entryCount} files`);
}

async function main() {
  const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  rmSync(join(root, VALIDATION), { recursive: true, force: true }); mkdirSync(join(root, VALIDATION), { recursive: true });

  // 1. Build with the repository's lilscript.toml (scripts/build.mjs takes the shared compiler lock).
  const t0 = performance.now();
  const build = spawnSync(process.execPath, ['scripts/build.mjs'], { cwd: root, encoding: 'utf8' });
  const buildLog = (build.stdout ?? '') + (build.stderr ?? '');
  if (build.status !== 0) { process.stderr.write(buildLog); throw Error('package build failed'); }
  const waited = Number(/waited ([\d.]+) s/.exec(buildLog)?.[1] ?? 0);
  const packageBuildSeconds = Number(((performance.now() - t0) / 1000 - waited).toFixed(3));
  const reported = Number(/in ([\d.]+) s/.exec(buildLog)?.[1] ?? packageBuildSeconds);
  const { propertyMangling } = JSON.parse(readFileSync(join(root, 'dist/lilscript.manifest.json'), 'utf8'));
  if (propertyMangling?.applied !== true || propertyMangling.renamed !== true) throw Error('Package emitted without verified property renames');
  const revision = readFileSync(join(root, 'LILSCRIPT_REVISION'), 'utf8').trim();

  // 2. Checks: the full test suite against the built dist, and a pack of exactly what is published.
  const checks = [];
  const run = (suite, command, cwd) => {
    const r = spawnSync(command[0], command.slice(1), { cwd, encoding: 'utf8', maxBuffer: 1 << 28 });
    const log = `$ ${command.join(' ')}\n${r.stdout ?? ''}${r.stderr ?? ''}`;
    const path = `package-validation/${suite}.log`;
    writeFileSync(join(root, 'site', path), log);
    checks.push({ suite, command, returncode: r.status, log: `./${path}`, logSha256: hash(log) });
    console.log(`${suite}: exit ${r.status}`);
  };
  run('test', ['npm', 'test'], root);
  const dir = stage(root, root, pkg);
  run('pack', ['npm', 'pack', '--dry-run', '--json'], dir);
  rmSync(dir, { recursive: true, force: true });

  // 3. Snapshot the validated entry files.
  rmSync(join(root, SNAPSHOT), { recursive: true, force: true });
  const artifacts = entryTargets(pkg).map((t) => {
    const bytes = readFileSync(join(root, t));
    mkdirSync(dirname(join(root, SNAPSHOT, t)), { recursive: true }); writeFileSync(join(root, SNAPSHOT, t), bytes);
    return { path: t, bytes: bytes.length, sha256: hash(bytes) };
  });
  const sources = ['lilscript.toml', ...walk(join(root, 'src')).map((p) => relative(root, p))].sort()
    .map((path) => ({ path, sha256: hash(readFileSync(join(root, path))) }));
  const report = { builtAt: new Date().toISOString(), command: ['node', 'scripts/build.mjs'], config: 'lilscript.toml',
    compilerReportedSeconds: reported, lockWaitSeconds: waited, log: buildLog };
  writeFileSync(join(root, VALIDATION, 'build-report.json'), JSON.stringify(report, null, 2) + '\n');
  const commit = execFileSync('git', ['log', '-1', '--format=%H', '--', 'src', 'lilscript.toml'], { cwd: root, encoding: 'utf8' }).trim(); // last commit touching the sources
  const facts = { schemaVersion: 1, package: pkg.name, version: pkg.version, checkedAt: report.builtAt, sourceCommit: commit,
    compilerRevision: revision, compilerSha256: hash(readFileSync(join(root, '.tmp/mangled-build', revision, 'mangled-build'))), propertyMangling,
    buildReport: './package-validation/build-report.json', packageBuildSeconds,
    validation: { ok: checks.every((c) => c.returncode === 0), checks }, sources, artifacts,
    scope: 'Checked repository package snapshot compiled with lilscript.toml and required private-field mangling. Main-entry objective comparisons have separate artifacts and timings.' };
  writeFileSync(join(root, 'site/package-build.json'), JSON.stringify(facts, null, 2) + '\n');
  console.log(`package ${facts.validation.ok ? 'validated' : 'FAILED'}: ${artifacts.map((a) => `${a.path} ${a.bytes} B`).join(', ')}; build ${packageBuildSeconds} s`);
  if (!facts.validation.ok) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
