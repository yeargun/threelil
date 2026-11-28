// Assembles the GitHub Pages site in _site/ from site/ after checking every committed artifact hash.
import { cp, mkdir, rm, writeFile, copyFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyComparison } from './build-comparison.mjs';
const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
verifyComparison(root);
const output = join(root, '_site');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(join(root, 'site'), output, { recursive: true });
await copyFile(join(root, 'reports/original-lanes.json'), join(output, 'original-lanes.json'));
await writeFile(join(output, '.nojekyll'), '');
console.log(`Built current objective comparisons at ${output}`);
