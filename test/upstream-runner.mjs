// Runs vendor/three/test/unit (QUnit, unchanged) in Node and prints one JSON result.
// argv: list of test files relative to vendor/three/test/unit. Redirection is done by the loader.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const QUnit = require('qunit');
globalThis.QUnit = QUnit;
QUnit.config.autostart = false;
QUnit.config.testTimeout = 20000;

const base = resolve(new URL('..', import.meta.url).pathname, 'vendor/three/test/unit');
const files = process.argv.slice(2);
const loadErrors = {};
await import(pathToFileURL(resolve(base, 'utils/console-wrapper.js')).href);
await import(pathToFileURL(resolve(base, 'utils/qunit-utils.js')).href);
console.level = 0; // CONSOLE_LEVEL.OFF, as the upstream page does
const results = [];
QUnit.on('testEnd', (t) => {
  results.push({ name: t.fullName.join(' > '), status: t.status,
    errors: t.errors.slice(0, 3).map((e) => String(e.message ?? '') + (e.actual !== undefined ? ` actual=${String(e.actual).slice(0, 80)}` : '')) });
});
for (const f of files) {
  try { await import(pathToFileURL(resolve(base, f)).href); }
  catch (e) { loadErrors[f] = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
}
QUnit.on('runEnd', () => {
  writeFileSync(process.env.THREELIL_RESULTS, JSON.stringify({ results, loadErrors }));
  process.exit(0);
});
QUnit.start();
