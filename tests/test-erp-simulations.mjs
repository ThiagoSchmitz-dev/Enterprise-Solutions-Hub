import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import erp from '../src/foundation/js/simulations/erp-simulations.js';

const [operation, acceptance, master] = erp.labs;
const stock = (s) => s.stock.reduce((n, lot) => n + lot.qty, 0);
const billed = (s) => s.orders.reduce((n, o) => n + o.invoice, 0);

test('Turno em operação e reprocessamento idempotente', () => {
  const s = operation.initial();
  operation.act(s, 'process');
  assert.deepEqual(
    s.products.map((p) => p.stock),
    [9, 6, 4],
  );
  assert.equal(billed(s), 6000);
  const closed = structuredClone(s);
  operation.act(s, 'process');
  assert.deepEqual(s, closed);
  assert.match(operation.act(s, 'activate'), /Turno concluído/);
  assert.deepEqual(s, closed);
});

test('Implantação provisória, reserva, correções individuais e liberação', () => {
  const s = operation.initial();
  operation.act(s, 'activate');
  operation.act(s, 'process');
  assert.deepEqual(
    s.orders.map((o) => o.reason),
    [
      'Faturamento inativo',
      'Saldo diverge da contagem física',
      'Produto ausente do cadastro ativo',
    ],
  );
  assert.deepEqual(
    s.orders.map((o) => o.reserved),
    [3, 0, 0],
  );
  const blocked = structuredClone(s);
  operation.act(s, 'process');
  assert.deepEqual(s, blocked);
  assert.equal(billed(s), 0);
  const probe = erp.readiness(s);
  assert.equal(Object.values(probe).filter(Boolean).length, 1);
  assert.deepEqual(s, blocked);
  for (const action of ['catalog', 'balance']) {
    operation.act(s, action);
    assert.match(operation.act(s, 'release'), /bloqueada/);
  }
  operation.act(s, 'billing');
  assert.ok(Object.values(erp.readiness(s)).every(Boolean));
  operation.act(s, 'release');
  assert.ok(s.released);
  operation.act(s, 'process');
  operation.act(s, 'process');
  assert.equal(billed(s), 6000);
  assert.deepEqual(
    s.orders.map((o) => o.reserved),
    [0, 0, 0],
  );
  assert.deepEqual(
    s.products.map((p) => p.stock),
    [9, 6, 4],
  );
});

test('Pedido sem saldo não reserva, fatura ou reduz estoque', () => {
  const s = operation.initial();
  s.orders[0].qty = 13;
  operation.act(s, 'process');
  assert.equal(s.orders[0].reserved, 0);
  assert.equal(s.orders[0].invoice, 0);
  assert.equal(s.products[0].stock, 12);
  assert.equal(s.orders[0].reason, 'Estoque livre insuficiente');
});

test('Aceite exige cinco evidências da revisão atual e responsáveis', () => {
  const s = acceptance.initial(),
    status = () => s.requirements.map((r, i) => erp.judgment(s, i));
  assert.match(acceptance.act(s, 'approve'), /bloqueado/);
  acceptance.act(s, 'test');
  assert.deepEqual(status(), ['Aprovado', 'Reprovado', 'Reprovado', 'Pendente', 'Aprovado']);
  for (const id of ['REQ-02', 'REQ-03', 'REQ-04']) {
    acceptance.act(s, 'fix', { requirement: id });
    assert.equal(s.requirements.find((r) => r.id === id).evidence, null);
    assert.match(acceptance.act(s, 'approve'), /bloqueado/);
  }
  acceptance.act(s, 'test');
  assert.deepEqual(status(), Array(5).fill('Aprovado'));
  s.requirements[0].evidence.id = 'REQ-05';
  assert.match(acceptance.act(s, 'approve'), /REQ-01/);
  acceptance.act(s, 'test');
  acceptance.act(s, 'approve');
  assert.ok(s.approved);
  assert.deepEqual(
    s.requirements.map((r) => r.evidence.revision),
    [1, 2, 2, 2, 1],
  );
});

test('Catálogo protege conflitos e identidade, inclusive diante de seleção inválida', () => {
  const s = master.initial();
  for (const [source, reason] of [
    ['M15', 'identidade'],
    ['M07', 'preço'],
    ['M01', 'diferentes'],
    ['inexistente', 'diferentes'],
  ]) {
    const before = structuredClone(s);
    assert.match(
      master.act(s, 'merge', { canonical: 'M01', source, price: false }),
      new RegExp(reason),
    );
    assert.deepEqual(s, before);
  }
  s.products[1].unit = 'cx.';
  assert.match(
    master.act(s, 'merge', { canonical: 'M01', source: 'M07', price: true }),
    /incompatível/,
  );
});

test('Consolidação preserva preços de origem, lotes e aliases após mudar o canônico', () => {
  const s = master.initial();
  const original = structuredClone(s.products);
  const lotQuantities = s.stock.map((l) => [l.lot, l.qty]);
  const first = { canonical: 'M01', source: 'M07', price: true };
  master.act(s, 'merge', first);
  assert.deepEqual(s.aliases, { M07: 'M01' });
  assert.match(master.act(s, 'merge', first), /bloqueada/);
  master.act(s, 'merge', { canonical: 'M12', source: 'M01', price: false });
  assert.deepEqual(s.aliases, { M07: 'M12', M01: 'M12' });
  assert.deepEqual(s.products, original);
  assert.deepEqual(
    s.stock.map((l) => [l.lot, l.qty]),
    lotQuantities,
  );
  assert.deepEqual(
    s.stock.map((l) => l.product),
    ['M12', 'M12', 'M12', 'M15', 'K02'],
  );
  assert.equal(stock(s), 20);
  assert.match(master.summary(s), /ativos: 3/);
});

test('Saída pública vincula cada ficha ao simulador e ao vídeo autorizado', async () => {
  const html = await readFile(new URL('../dist/solucoes.html', import.meta.url), 'utf8');
  const ids = ['p-11-1', 'p-11-2', 'p-11-3'];
  const area = html
    .split('class="area-content" id="area-business-systems">')[1]
    .split('</details>')[0];
  assert.deepEqual(
    [...area.matchAll(/data-reading="([^"]+)"/g)].map((m) => m[1]),
    ids,
  );
  const videos = [
    ['u0nxHml2M0k', 199],
    ['A000vUHaD50', 35],
  ];
  for (const [i, id] of ids.entries()) {
    const article = html.split('data-sheet="' + id + '"')[1].split('</article>')[0];
    assert.ok(article.includes('data-erp="' + i + '"'));
    assert.match(article, /role="status"/);
    if (!videos[i]) {
      assert.doesNotMatch(article, /<iframe/);
      continue;
    }
    const [video, start] = videos[i];
    assert.match(article, /<template data-player><iframe/);
    assert.ok(article.includes('youtube-nocookie.com/embed/' + video + '?start=' + start));
    assert.ok(article.includes('watch?v=' + video + '&amp;t=' + start + 's'));
    assert.match(article, /loading="lazy" allowfullscreen/);
    assert.doesNotMatch(article, /autoplay/);
  }
});
