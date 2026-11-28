// Builds the public package (dist/three.module.js) with the LilScript compiler.
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { homedir } from 'node:os';

const root = resolve(new URL('..', import.meta.url).pathname);
const compiler = process.env.LILSCRIPT_COMPILER ?? resolve(homedir(), 'lilscript/target/release/lilscript');
const t0 = performance.now();
execFileSync(compiler, ['--target', 'js-module', '--out-dir', 'dist'], { cwd: root, stdio: 'inherit' });
console.log(`built dist/three.module.js in ${((performance.now() - t0) / 1000).toFixed(2)} s`);
