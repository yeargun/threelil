import { build } from 'vite';
import { readFileSync } from 'node:fs';
import { gzipSync, brotliCompressSync, constants } from 'node:zlib';
const [root, input, outDir] = process.argv.slice(2);
await build({ configFile: false, logLevel: 'silent', root, publicDir: false,
  build: { outDir, emptyOutDir: true, target: 'es2022', minify: 'oxc', modulePreload: false, reportCompressedSize: false,
    rolldownOptions: { input, output: { format: 'es', entryFileNames: 'out.js', codeSplitting: false } } } });
const b = readFileSync(outDir + '/out.js');
console.log(b.length, gzipSync(b, { level: 9 }).length, brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length);
