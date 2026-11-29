// Geometry lane round 18: Oxc-minify one upstream source file (toplevel mangle). usage: node scripts/agent/upmin.mjs <file> > out.js
import { minifySync } from 'oxc-minify';
import { readFileSync } from 'node:fs';
const src = readFileSync(process.argv[2], 'utf8');
const r = minifySync('x.js', src, { mangle: { toplevel: true }, compress: {} });
process.stdout.write(r.code);
