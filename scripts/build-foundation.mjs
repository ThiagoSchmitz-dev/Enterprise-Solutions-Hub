import { readStyles } from './read-styles.mjs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { buildSolutionsViewModel } from '../src/data/buildSolutionsViewModel.mjs';
import { page } from '../src/foundation/templates/shell.mjs';
import { buildAreaIndex } from '../src/foundation/templates/presentation.mjs';
import { dist, pages, media, browserModules, checkDirectory } from './foundation-files.mjs';

// O checkout público contém apenas a projeção de áreas autorizada.
const publicAreas = JSON.parse(
  await readFile(new URL('../src/foundation/data/public-areas.json', import.meta.url), 'utf8'),
);
let view;
try {
  const catalog = JSON.parse(
    await readFile(new URL('../esh-catalog.v0.2.json', import.meta.url), 'utf8'),
  );
  view = buildSolutionsViewModel(catalog, 'public');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  view = {
    mode: 'public',
    areas: publicAreas.map((a) => ({ ...a, projects: [] })),
    projectCount: 0,
    contentByProjectId: {},
  };
}
const areas = view.areas.map(({ id, order, name }) => ({ id, order, name }));
if (view.projectCount !== 0)
  throw Error('Revisar a exportação pública antes de incluir projetos publicados.');
const output = new Map(pages.map((name) => [name, page(name, view)]));
output.set('areas.json', JSON.stringify(areas, null, 2));
output.set('area-index.mjs', 'export default ' + JSON.stringify(buildAreaIndex(areas)) + ';\n');
output.set('esh.css', await readStyles());
for (const name of [...media, ...browserModules]) {
  const folder = media.includes(name)
    ? 'media'
    : name.endsWith('-simulations.js')
      ? 'js/simulations'
      : 'js/features';
  const relative = folder + '/' + name;
  output.set(name, await readFile(new URL('../src/foundation/' + relative, import.meta.url)));
}
await mkdir(dist, { recursive: true });
await checkDirectory(false);
for (const [name, data] of output) {
  const temp = new URL(randomUUID() + '.tmp', dist);
  try {
    await writeFile(temp, data, { flag: 'wx' });
    await rename(temp, new URL(name, dist));
  } finally {
    await rm(temp, { force: true });
  }
}
await checkDirectory(true);
console.log(
  'dist: ' + output.size + ' arquivos públicos, ' + areas.length + ' áreas, zero projetos.',
);
