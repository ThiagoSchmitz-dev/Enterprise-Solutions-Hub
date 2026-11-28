import { readdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const testDirectory = new URL('tests/', root);
const browserTests = new Set(['test-search-browser.mjs', 'test-refinement-browser.mjs']);
const catalogTests = new Set(['test-foundation.mjs', 'test-solutions-view-model.mjs']);
const hasCatalog = existsSync(new URL('esh-catalog.v0.2.json', root));
for (const name of readdirSync(testDirectory)
  .filter((name) => name.startsWith('test-') && name.endsWith('.mjs'))
  .sort()) {
  if (browserTests.has(name)) continue;
  if (!hasCatalog && (catalogTests.has(name) || name === 'test-research-review.mjs')) {
    console.log('Teste privado indisponível neste checkout: ' + name);
    continue;
  }
  const result = spawnSync(process.execPath, [fileURLToPath(new URL(name, testDirectory))], {
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
