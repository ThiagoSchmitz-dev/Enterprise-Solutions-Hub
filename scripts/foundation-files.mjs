import { solutionScripts } from '../src/foundation/public-scripts.mjs';
import { lstat, readdir } from 'node:fs/promises';

export const dist = new URL('../dist/', import.meta.url);
export const pages = ['index.html', 'solucoes.html', 'areas.html'];
export const media = [
  'marca.png',
  'capa.png',
  'sobre.png',
  'motivos.png',
  'destaques.png',
  'onda.png',
];
export const browserModules = ['area-search.mjs', 'search-ui.mjs', ...solutionScripts];
export const files = [
  ...pages,
  ...media,
  ...browserModules,
  'area-index.mjs',
  'esh.css',
  'areas.json',
];

export async function checkDirectory(complete) {
  // Sem a barra final, lstat também identifica links no próprio diretório.
  const info = await lstat(new URL('../dist', import.meta.url));
  if (!info.isDirectory()) throw Error('dist deve ser um diretório local.');
  const entries = await readdir(dist, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || !files.includes(entry.name))
      throw Error('Arquivo inesperado em dist: ' + entry.name);
  }
  if (complete && entries.length !== files.length)
    throw Error('Saída incompleta. Execute o build.');
}
