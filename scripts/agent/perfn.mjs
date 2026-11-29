// Per-function raw bytes of one LilScript file in .tmp/size-breakdown/lil/dist (built by scripts/infra/size-breakdown.mjs, with map) vs Rolldown upstream build, via source maps. Geometry lane, round 16.
// usage: node scripts/agent/perfn.mjs <lil src rel to src/> <upstream src[,src...] rel to vendor/three/src/>
import { readFileSync } from 'node:fs';
import { SourceMapConsumer } from 'source-map-js';
import { rolldown } from 'rolldown';
const [lilSrc, upArg] = process.argv.slice(2); const ups = upArg.split(',');
function perLine(code, map, pick) {
  const c = new SourceMapConsumer(map); const lines = code.split('\n'); const off = [0]; for (const l of lines) off.push(off.at(-1) + l.length + 1);
  const segs = []; c.eachMapping((m) => segs.push({ g: off[m.generatedLine - 1] + m.generatedColumn, src: m.source, line: m.originalLine }));
  segs.sort((a, b) => a.g - b.g); const by = new Map();
  for (let i = 0; i < segs.length; i++) { const s = segs[i]; const k = s.src && pick(s.src); if (!k) continue; const len = (segs[i + 1]?.g ?? code.length) - s.g; const key = k + ':' + s.line; by.set(key, (by.get(key) || 0) + len); }
  return by;
}
const SKIP = /^(if|for|while|switch|return|catch|function)$/;
function fns(text, re) { const out = []; let cls = ''; text.split('\n').forEach((l, i) => { const c = /^(?:export )?class (\w+)/.exec(l); if (c) cls = c[1]; const m = re.exec(l); if (m) { const n = m.slice(1).find(Boolean); if (n && !SKIP.test(n)) out.push([i + 1, /^\s/.test(l) && cls ? cls + '.' + n : n]); } }); return out; }
function bucket(by, file, list, r) { for (const [key, n] of by) { const j = key.lastIndexOf(':'); if (key.slice(0, j) !== file) continue; const line = +key.slice(j + 1); let name = '(top)'; for (const [l, f] of list) if (l <= line) name = f; r[name] = (r[name] || 0) + n; } return r; }
const lilJs = '.tmp/size-breakdown/lil/dist/three.module.js';
const lb = perLine(readFileSync(lilJs, 'utf8'), JSON.parse(readFileSync(lilJs + '.map', 'utf8')), (s) => s.endsWith(lilSrc) && lilSrc);
const lr = bucket(lb, lilSrc, fns(readFileSync('src/' + lilSrc, 'utf8'), /^\s*(?:export |override |static )*(?:class (\w+)|[\w<>]+ (\w+)\(|(init)\()/), Object.create(null));
const b = await rolldown({ input: process.cwd() + '/.tmp/original-src/converted-entry.js', logLevel: 'silent' });
const { output } = await b.generate({ format: 'es', minify: true, codeSplitting: false, sourcemap: true });
const ub = perLine(output[0].code, output[0].map, (s) => ups.find((u) => s.endsWith(u)));
const ur = Object.create(null); for (const u of ups) bucket(ub, u, fns(readFileSync('vendor/three/src/' + u, 'utf8'), /^\s*(?:export )?(?:function (\w+)\s*\(|class (\w+)|(\w+)\s*\([^;]*\)\s*\{\s*$|(\w+): function)/), ur);
const names = [...new Set([...Object.keys(lr), ...Object.keys(ur)])];
let tl = 0, tu = 0; const rows = names.map((n) => [n, lr[n] || 0, ur[n] || 0]).sort((a, b) => (b[1] - b[2]) - (a[1] - a[2]));
for (const [n, l, u] of rows) { tl += l; tu += u; console.log(n.padEnd(34), String(l).padStart(6), String(u).padStart(6), String(l - u).padStart(6)); }
console.log('total'.padEnd(34), String(tl).padStart(6), String(tu).padStart(6), String(tl - tu).padStart(6));
