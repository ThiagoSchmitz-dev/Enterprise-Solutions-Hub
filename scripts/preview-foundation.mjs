import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { dist, files, checkDirectory } from './foundation-files.mjs';

export async function preview(port = 4173) {
  await checkDirectory(true);
  const assets = new Map();
  for (const name of files) assets.set('/' + name, await readFile(new URL(name, dist)));
  const types = {
    html: 'text/html; charset=utf-8',
    css: 'text/css',
    json: 'application/json',
    png: 'image/png',
    js: 'text/javascript; charset=utf-8',
    mjs: 'text/javascript; charset=utf-8',
  };
  const server = createServer((req, res) => {
    const expected = '127.0.0.1:' + server.address().port;
    if (req.headers.host !== expected || !['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(403).end();
      return;
    }
    const path = req.url.split('?')[0];
    const key = path === '/' ? '/index.html' : path;
    if (!assets.has(key)) {
      res.writeHead(404).end();
      return;
    }
    res
      .writeHead(200, {
        'Content-Type': types[key.split('.').at(-1)],
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'Content-Security-Policy':
          "default-src 'none'; img-src 'self'; style-src 'self'; script-src 'self'; connect-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'" +
          (key === '/solucoes.html' ? '; frame-src https://www.youtube-nocookie.com' : ''),
      })
      .end(req.method === 'HEAD' ? undefined : assets.get(key));
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await preview();
  console.log('Prévia pública local: http://127.0.0.1:' + server.address().port);
}
