import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import model from '../src/foundation/js/simulations/governance-simulations.js';
const { labs, paths, aiAssessment, aiStatus, accessCheck } = model;
const { ai, vendors, access } = labs;

test('Inventários isolados e restauráveis, IDs únicos e indicadores contábeis', () => {
  for (const lab of Object.values(labs)) {
    const initial = lab.seed(),
      copy = lab.seed();
    assert.deepEqual(initial, copy);
    assert.equal(new Set(initial.rows.map((r) => r.id)).size, initial.rows.length);
    initial.history.push('evento');
    assert.deepEqual(copy.history, []);
    assert.ok(Object.values(lab.metrics(copy)).every((n) => Number.isInteger(n) && n >= 0));
    assert.match(lab.act(copy, copy.rows[0], 'inexistente'), /inválida/);
  }
});
test('Escopo, evidências, aprovação e prazos do programa de IA', () => {
  const s = ai.seed(),
    [r, conf, publicUse, expired, personal, mismatch] = s.rows,
    options = ai.options();
  assert.equal(new Set(s.tools.map((t) => t.id)).size, 3);
  assert.equal(aiStatus(s, expired), 'Prazo vencido');
  assert.equal(aiStatus(s, publicUse), 'Autorização vigente');
  for (const forbidden of [conf, personal, mismatch]) {
    for (const control of options) ai.act(s, forbidden, 'control', control);
    assert.equal(aiAssessment(s, forbidden), 'Não permitido');
    ai.act(s, forbidden, 'authorize');
    ai.act(s, forbidden, 'exception');
    assert.equal(forbidden.until, null);
    assert.equal(forbidden.exception, null);
  }
  ai.act(s, r, 'control', 'inválido');
  assert.deepEqual(r.controls, []);
  ai.act(s, r, 'authorize');
  ai.act(s, r, 'exception');
  assert.equal(r.exception, null);
  assert.equal(r.until, null);
  for (const c of [options[0], options[2]]) ai.act(s, r, 'control', c);
  ai.act(s, r, 'exception');
  assert.equal(aiStatus(s, r), 'Exceção vigente');
  assert.ok(r.exception.reason && r.exception.owner && r.exception.scope && r.exception.control);
  ai.act(s, r, 'advance');
  assert.equal(aiStatus(s, r), 'Prazo vencido');
  for (const c of options) ai.act(s, r, 'control', c);
  assert.equal(r.controls.length, 4);
  ai.act(s, r, 'authorize');
  assert.equal(aiStatus(s, r), 'Autorização vigente');
  assert.equal(r.exception, null);
  ai.act(s, r, 'advance');
  ai.act(s, r, 'advance');
  assert.equal(aiStatus(s, r), 'Prazo vencido');
});
test('Grafo com ciclo, dados por caminho, evidência e risco residual', () => {
  const s = vendors.seed(),
    r = s.rows.find((v) => v.id === 'store');
  s.edges.push({ from: 'store', to: 'doc', data: ['Metadados'], verified: true });
  assert.equal(paths(s, 'atlas', 'store').length, 1);
  assert.equal(paths(s, 'lume', 'desk').length, 0);
  assert.equal(paths(s, 'lume', 'store')[0].verified, false);
  vendors.act(s, r, 'evaluate');
  assert.equal(r.evaluated, false);
  vendors.act(s, r, 'incident');
  vendors.act(s, r, 'incident');
  assert.equal(vendors.metrics(s)['Incidentes acompanhados'], 1);
  assert.equal(vendors.metrics(s)['Empresas com exposição potencial documentada'], 1);
  const notice = r.atNotice.slice();
  for (const c of vendors.options()) {
    vendors.act(s, r, 'control', c);
    vendors.act(s, r, 'control', c);
  }
  vendors.act(s, r, 'evaluate');
  assert.equal(r.evaluated, true);
  assert.equal(r.controls.length, 5);
  assert.deepEqual(r.atNotice, notice);
  assert.ok(notice.some((line) => line.includes('Documentos internos')));
  assert.deepEqual(paths(s, 'atlas', 'store')[0].data, ['Metadados']);
  assert.equal(vendors.metrics(s)['Empresas com exposição potencial documentada'], 2);
  assert.match(vendors.act(s, r, 'map'), /efeito no cliente por confirmar/);
});
test('Papéis sobrepostos, revisão individual, transferência e desligamento', () => {
  const s = access.seed(),
    [regular, moved, departed, service] = s.rows;
  const crm = 'CRM · editar',
    needed = 'Financeiro · aprovar';
  access.act(s, regular, 'hire');
  access.act(s, regular, 'hire');
  assert.deepEqual(
    s.rows.map((row) => row.id),
    ['ID-01', 'ID-02', 'ID-03', 'ID-04', 'ID-05'],
  );
  assert.equal(accessCheck(s, s.rows[4]).effective.length, 0);
  assert.deepEqual(accessCheck(s, regular).excess, []);
  assert.ok(accessCheck(s, moved).excess.includes(crm));
  access.act(s, moved, 'justify', crm);
  access.act(s, moved, 'exception', crm);
  assert.equal(moved.reviews.length, 2);
  assert.ok(accessCheck(s, moved).effective.includes(crm));
  access.act(s, moved, 'grant', crm);
  access.act(s, moved, 'revoke', crm);
  access.act(s, moved, 'revoke', crm);
  assert.equal(moved.revocations, 1);
  assert.ok(!accessCheck(s, moved).effective.includes(crm));
  assert.equal(moved.reviews.length, 0);
  access.act(s, moved, 'grant', needed);
  assert.ok(accessCheck(s, moved).adequate.includes(needed));
  access.act(s, moved, 'advance');
  assert.ok(accessCheck(s, moved).missing.includes(needed));
  const granted = accessCheck(s, regular).effective;
  access.act(s, regular, 'move');
  assert.deepEqual(accessCheck(s, regular).effective, granted);
  assert.ok(accessCheck(s, regular).missing.length);
  access.act(s, regular, 'exit');
  assert.equal(accessCheck(s, regular).needed.length, 0);
  assert.deepEqual(accessCheck(s, regular).excess, granted);
  access.act(s, regular, 'deprovision');
  assert.deepEqual(accessCheck(s, regular).effective, []);
  assert.ok(accessCheck(s, departed).excess.length);
  access.act(s, service, 'exit');
  access.act(s, service, 'move');
  assert.equal(service.active, true);
  assert.equal(service.job, 'Integração');
  access.act(s, service, 'service');
  assert.ok(service.owner);
  assert.ok(accessCheck(s, service).excess.includes('ERP · administrar'));
});
test('Fichas, players e links alternativos ligados aos três registros da Área 13', async () => {
  const html = await readFile(new URL('../dist/solucoes.html', import.meta.url), 'utf8');
  const area = html.split('class="area-content" id="area-governance">')[1].split('</details>')[0];
  assert.deepEqual(
    [...area.matchAll(/data-reading="([^"]+)"/g)].map((m) => m[1]),
    ['p-13-1', 'p-13-2', 'p-13-3'],
  );
  for (const [i, [id, start]] of [
    ['OHhqbHGQPMk', 799],
    ['1hFYNa3nJbc', 382],
    ['k7InSskWKSw', 120],
  ].entries()) {
    const article = html.split('data-sheet="p-13-' + (i + 1) + '"')[1].split('</article>')[0];
    assert.ok(article.includes('https://www.youtube-nocookie.com/embed/' + id + '?start=' + start));
    assert.ok(article.includes('watch?v=' + id + '&amp;t=' + start + 's'));
    assert.match(article, /<template data-player><iframe/);
    assert.match(article, /title="Vídeo em inglês/);
    assert.match(article, /loading="lazy" allowfullscreen/);
    assert.doesNotMatch(article, /autoplay/i);
  }
});
