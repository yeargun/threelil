import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { withCompilerLock } from './compiler-lock.mjs';

const rustTool = (name) => {
  const installed = join(homedir(), '.cargo', 'bin', name);
  return existsSync(installed) ? installed : name;
};

export function prepareMangledBuild(root) {
  const revision = readFileSync(join(root, 'LILSCRIPT_REVISION'), 'utf8').trim();
  const checkout = process.env.LILSCRIPT_SOURCE ?? join(homedir(), 'lilscript');
  const worktrees = execFileSync('git', ['-C', checkout, 'worktree', 'list', '--porcelain'], { encoding: 'utf8' });
  const source = worktrees.split('\n\n').find((tree) => tree.split('\n').includes(`HEAD ${revision}`))
    ?.split('\n')[0].slice('worktree '.length);
  if (!source) throw Error(`Check out LilScript ${revision} and set LILSCRIPT_SOURCE to its repository path`);
  const changes = execFileSync('git', ['-C', source, 'status', '--porcelain', '--', 'src', 'Cargo.toml', 'Cargo.lock', 'vendor'], { encoding: 'utf8' });
  if (changes) throw Error(`LilScript compiler sources at ${source} have local changes`);

  const driver = join(root, 'scripts/infra/mangled-build.rs');
  const directory = join(root, '.tmp/mangled-build', revision);
  const binary = join(directory, 'mangled-build');
  mkdirSync(directory, { recursive: true });
  withCompilerLock(() => {
    if (existsSync(binary) && statSync(binary).mtimeMs >= statSync(driver).mtimeMs) return;
    const output = execFileSync(rustTool('cargo'), ['build', '--locked', '--release', '--lib', '--message-format=json'], { cwd: source, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
    const library = output.trim().split('\n').map((line) => JSON.parse(line))
      .find((message) => message.reason === 'compiler-artifact' && message.target.name === 'lilscript' && message.target.kind.includes('lib'))
      ?.filenames.find((file) => file.endsWith('.rlib'));
    if (!library) throw Error('Cargo did not report the LilScript library');
    execFileSync(rustTool('rustc'), ['--edition=2021', '-C', 'opt-level=2', driver, '--extern', `lilscript=${library}`,
      '-L', `dependency=${join(dirname(library), 'deps')}`, '-o', binary], { stdio: 'inherit' });
  });
  return { binary, revision };
}

export function compileMangled(root, compiler, { entry, config, directory, filename, objective = 'brotli' }) {
  const command = [compiler, entry, config, directory, filename, objective];
  const timing = withCompilerLock((waited) => {
    const start = performance.now();
    execFileSync(compiler, command.slice(1), { cwd: root, stdio: 'inherit' });
    return { seconds: (performance.now() - start) / 1000, waited };
  });
  const manifestPath = resolve(directory, 'lilscript.manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const propertyMangling = manifest.propertyMangling;
  if (propertyMangling?.applied !== true || typeof propertyMangling.renamed !== 'boolean') {
    throw Error(`${entry} compiled without verified property mangling`);
  }
  const artifact = join(directory, manifest.outputs[0].entries[0].file);
  return { ...timing, artifact, command, propertyMangling };
}
