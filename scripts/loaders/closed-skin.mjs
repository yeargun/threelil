// Builds test/loaders/closed-skin (closed-world app: skinned + batched scene through ObjectLoader.parse, compiler
// lock) and checks its output against upstream's ObjectLoader on the same JSON (docs/design/loaders.md, round 18).
//   node scripts/loaders/closed-skin.mjs [--no-build]
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
const root = resolve(new URL('../..', import.meta.url).pathname);
const dir = join(root, 'test/loaders/closed-skin');
if (!process.argv.includes('--no-build')) execFileSync('node', [join(root, 'scripts/build.mjs'), '--project', dir], { stdio: 'inherit' });
const got = execFileSync('node', [join(dir, 'dist/app.js')], { encoding: 'utf8' }).trim();
const src = readFileSync(join(dir, 'app.lil'), 'utf8');
const json = JSON.parse(JSON.parse(src.match(/JSON\.parse\(("(?:[^"\\]|\\.)*")\)/)[1]));
const T = await import(join(root, 'vendor/three/src/Three.js'));
const s = new T.ObjectLoader().parse(json), sk = s.getObjectByName('skin'), bm = s.getObjectByName('batch');
const want = [sk.skeleton.bones.length, sk.skeleton.bones[0].name, bm.boundingBox.max.x, bm.boundingSphere.radius,
  bm._geometryInfo[0].boundingBox.min.x].join(' ');
console.log('closed-skin', got === want ? 'equal' : 'DIFFER', '|', got, '|', want);
if (got !== want) process.exit(1);
