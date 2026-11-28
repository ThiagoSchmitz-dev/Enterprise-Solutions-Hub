import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { checkDirectory, dist } from '../scripts/foundation-files.mjs';

test('a distribuição expõe somente as áreas públicas e as fichas autorizadas', async () => {
  await checkDirectory(true);
  const read = (name) => readFile(new URL(name, dist), 'utf8');
  const areas = JSON.parse(await read('areas.json'));
  assert.equal(areas.length, 13);
  for (const area of areas) assert.deepEqual(Object.keys(area).sort(), ['id', 'name', 'order']);
  const html = await read('solucoes.html');
  const ids = Array.from(html.matchAll(/data-sheet="([^"]+)"/g), (match) => match[1]);
  assert.equal(ids.length, 41);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(
    ids,
    Array.from(html.matchAll(/data-reading="([^"]+)"/g), (match) => match[1]),
  );
});
