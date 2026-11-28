import { readFile } from 'node:fs/promises';
// A revisão offline e o site usam a mesma ordem de cascata.
const styles = [
  'base-and-navigation.css',
  'search-and-hero.css',
  'cards-and-pages.css',
  'interaction-and-responsive.css',
  'reader-and-simulations.css',
];
export async function readStyles() {
  const parts = await Promise.all(
    styles.map((name) =>
      readFile(new URL('../src/foundation/css/' + name, import.meta.url), 'utf8'),
    ),
  );
  return parts.join('');
}
