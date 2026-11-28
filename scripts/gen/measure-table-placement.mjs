// Shaders lane, compiler issue 7 (docs/compiler-issues/shaders.md): measures what the position of the pooled
// ShaderChunk table costs per codec. It moves the key and value literals of the table out of the code stream into
// a `var $K=…,$T=…;` declaration at the start or the end of the file and re-measures. This is measurement only:
// the moved file is never shipped. The "start" variant is still a valid module (var hoisting), and the script
// checks that its ShaderChunk matches upstream's.
//   node scripts/gen/measure-table-placement.mjs [file.js ...]   (default: dist/three.module.js)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';
import zlib from 'node:zlib';

const root = resolve(new URL('../..', import.meta.url).pathname);
const gz = (s) => zlib.gzipSync(Buffer.from(s), { level: 9 }).length;
const br = (s) => zlib.brotliCompressSync(Buffer.from(s), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_LGWIN]: 24 } }).length;
const size = (s) => [s.length, gz(s), br(s)];
const fmt = (a) => a.map((n) => n.toLocaleString('en-US')).join(' / ');
const files = process.argv.slice(2).length ? process.argv.slice(2) : [join(root, 'dist/three.module.js')];
const ref = (await import(join(root, 'vendor/three/build/three.module.js'))).ShaderChunk;
mkdirSync(join(root, '.tmp'), { recursive: true });
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  const i = s.indexOf('"alphahash_fragment|'), j = s.indexOf('#ifdef USE_ALPHAHASH') - 1;
  if (i < 0 || j < i) throw new Error(`${f}: no pooled ShaderChunk table`);
  let k = j + 1;
  for (const q = s[j]; s[k] !== q; k++) if (s[k] === '\\') k++;
  const keys = s.slice(i, j - 1), table = s.slice(j, k + 1);
  const body = s.slice(0, i) + '$K,$T' + s.slice(k + 1), decl = `var $K=${keys},$T=${table};`;
  const base = size(s);
  console.log(`${basename(f)}: ${s.length} B, table at ${i}..${k + 1} (${(k + 1 - i).toLocaleString('en-US')} B, ${s[j] === '`' ? 'template' : 'quoted'})`);
  for (const [name, text] of [['as built', s], ['table at start', decl + body], ['table at end', body + decl]]) {
    const z = size(text);
    console.log(`  ${name.padEnd(15)} ${fmt(z)}  (${z.map((x, n) => (x - base[n] >= 0 ? '+' : '') + (x - base[n])).join(' / ')})`);
  }
  const moved = join(root, '.tmp', `placement-${basename(f, '.js')}.mjs`);
  writeFileSync(moved, decl + body);
  const { ShaderChunk } = await import(moved);
  if (Object.keys(ref).some((key) => ShaderChunk[key] !== ref[key])) throw new Error(`${moved}: chunks differ`);
}
