// Geometry lane round 18: the generated text mapped to one LilScript file in .tmp/size-breakdown/lil/dist (runs > 200 B). usage: node scripts/agent/range.mjs <file-suffix> > out.js
import { readFileSync } from 'node:fs';
import { SourceMapConsumer } from 'source-map-js';
const d = '.tmp/size-breakdown/lil/dist/three.module.js';
const code = readFileSync(d, 'utf8'); const map = JSON.parse(readFileSync(d + '.map', 'utf8'));
const c = new SourceMapConsumer(map); const lines = code.split('\n'); const off = [0]; for (const l of lines) off.push(off.at(-1) + l.length + 1);
const segs = []; c.eachMapping((m) => segs.push({ g: off[m.generatedLine - 1] + m.generatedColumn, src: m.source }));
segs.sort((a, b) => a.g - b.g);
const hit = segs.filter((s, i) => s.src && s.src.endsWith(process.argv[2]));
// contiguous runs
let runs = []; for (let i = 0; i < segs.length; i++) { const s = segs[i]; if (!(s.src && s.src.endsWith(process.argv[2]))) continue; const e = segs[i + 1]?.g ?? code.length; if (runs.length && runs.at(-1)[1] >= s.g - 40) runs.at(-1)[1] = e; else runs.push([s.g, e]); }
runs = runs.filter(r => r[1] - r[0] > 200);
for (const r of runs) console.error(r[0], r[1], r[1] - r[0]);
process.stdout.write(runs.map(r => code.slice(r[0], r[1])).join('\n'));
