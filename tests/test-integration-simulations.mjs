import test from 'node:test';
import assert from 'node:assert/strict';
import models from '../src/foundation/js/simulations/integration-simulations.js';
const {
  origin,
  migration,
  erpAction,
  reconcile,
  available,
  events,
  eventAction,
  outstanding,
  workflow,
  processAction,
  summarize,
} = models;

test('A reconciliação compara a abertura e preserva baixas já lançadas', () => {
  const s = migration();
  for (const action of ['repair', 'process', 'audit']) erpAction(s, action);
  assert.deepEqual(s, migration());
  erpAction(s, 'migrate');
  erpAction(s, 'process');
  erpAction(s, 'process');
  assert.deepEqual([...s.done], ['V1']);
  assert.match(s.reasons.V2, /estoque/);
  assert.match(s.reasons.V3, /produto ausente/);
  assert.equal(available(s, 'P1'), 1);
  assert.deepEqual(
    reconcile(s.target)
      .filter((r) => r.errors.length)
      .map((r) => r.id),
    ['P1', 'P2', 'V3'],
  );
  erpAction(s, 'audit');
  erpAction(s, 'repair');
  erpAction(s, 'repair');
  assert.equal(available(s, 'P1'), 10);
  assert.equal(s.target.products.P1.stock, 12);
  assert.ok(reconcile(s.target).every((r) => !r.errors.length));
  erpAction(s, 'process');
  erpAction(s, 'process');
  erpAction(s, 'migrate');
  assert.equal(s.done.size, 3);
  assert.equal(available(s, 'P1'), 5);
  assert.equal(available(s, 'P2'), 5);
  assert.deepEqual(s.target, origin);
});
test('Pedido inválido permanece bloqueado sem baixar o estoque', () => {
  for (const invalid of [{ client: 'ausente' }, { qty: -1 }, { qty: NaN }]) {
    const s = migration();
    erpAction(s, 'migrate');
    Object.assign(s.target.orders.V1, invalid);
    erpAction(s, 'process');
    assert.equal(s.done.has('V1'), false);
    assert.equal(available(s, 'P1'), 3);
  }
});
test('Falhas em três estágios, histórico por ID e reprocessamento idempotente', () => {
  const s = events();
  for (const action of ['batch', 'fail', 'retry', 'inspect']) eventAction(s, action);
  assert.deepEqual(s, events());
  eventAction(s, 'send');
  eventAction(s, 'send');
  assert.equal(s.ledger.size, 10);
  eventAction(s, 'fail');
  eventAction(s, 'batch');
  eventAction(s, 'batch');
  assert.equal(new Set(s.items.map((e) => e.id)).size, 30);
  assert.equal(s.ledger.size, 24);
  assert.equal(s.items.filter((e) => e.received).length, 28);
  assert.equal(s.items.filter((e) => e.failed).length, 2);
  assert.equal(s.monitor, false);
  eventAction(s, 'inspect');
  assert.equal(s.investigated, false);
  eventAction(s, 'monitor');
  eventAction(s, 'inspect');
  assert.equal(outstanding(s).length, 6);
  const history = s.items[0].history.slice();
  eventAction(s, 'retry');
  eventAction(s, 'retry');
  assert.equal(s.ledger.size, 30);
  assert.equal(s.lastRecovered, 6);
  assert.deepEqual(s.items[0].history, history);
  assert.equal(s.items.filter((e) => e.recovered).length, 6);
  eventAction(s, 'batch');
  assert.equal(s.ledger.size, 40);
  assert.equal(outstanding(s).length, 0);
});
test('Os mesmos reembolsos preservam controles e somam o trabalho realmente executado', () => {
  const s = workflow();
  processAction(s, 'run');
  processAction(s, 'analyze');
  assert.deepEqual(s, workflow());
  for (const action of ['current', 'form', 'analyze', 'design', 'run', 'run'])
    processAction(s, action);
  const { current, form, run } = s.runs;
  assert.deepEqual(
    current.map((r) => r.request.id),
    run.map((r) => r.request.id),
  );
  for (const rows of [current, form, run]) {
    assert.deepEqual(
      rows.map((r) => r.status),
      ['aprovada', 'aprovada', 'pendente', 'rejeitada', 'pendente'],
    );
    assert.ok(rows[4].path.includes('escalate') && !rows[4].path.includes('authorize'));
    assert.ok(!rows[2].path.includes('authorize') && !rows[3].path.includes('authorize'));
  }
  assert.deepEqual(
    current.map((r) => r.path.map((k) => (k === 'manual' ? 'form' : k))),
    form.map((r) => r.path),
  );
  assert.deepEqual(
    [current, form, run].map((r) => summarize(r).total),
    [123, 108, 33],
  );
  assert.deepEqual(
    [current, form, run].map((r) => summarize(r).human),
    [27, 22, 7],
  );
  assert.equal(summarize(run).exceptions, 4);
  assert.equal(summarize(current).minutes.finance, 30);
});

test('Controles gerados, indicadores, isolamento e reinício das três fichas', async () => {
  const { readFile } = await import('node:fs/promises');
  const { runInNewContext } = await import('node:vm');
  const source = await readFile(
    new URL('../dist/integration-simulations.js', import.meta.url),
    'utf8',
  );
  const html = await readFile(new URL('../dist/solucoes.html', import.meta.url), 'utf8');
  // Adaptador mínimo do painel: verifica o contrato entre marcação e script, sem medir layout.
  function panel(kind) {
    const start = html.indexOf('data-integration="' + kind + '"');
    assert.ok(start >= 0);
    const fragment = html.slice(start, html.indexOf('</article>', start));
    const controls = new Map();
    for (const [, attr, key] of fragment.matchAll(/data-(result|command)="([^"]+)"/g)) {
      controls.set('[data-' + attr + '="' + key + '"]', {
        dataset: { command: key },
        disabled: false,
        textContent: '',
      });
    }
    let click;
    return {
      dataset: { integration: kind },
      querySelector: (selector) => controls.get(selector),
      addEventListener(type, handler) {
        assert.equal(type, 'click');
        assert.equal(click, undefined);
        click = handler;
      },
      press(key) {
        const btn = controls.get('[data-command="' + key + '"]');
        click({ target: { closest: () => btn } });
      },
      result(key) {
        return controls.get('[data-result="' + key + '"]').textContent;
      },
    };
  }
  const panels = ['erp', 'events', 'process'].map(panel);
  runInNewContext(source, { document: { querySelectorAll: () => panels }, structuredClone });
  const [erp, ev, flow] = panels;
  erp.press('repair');
  assert.match(erp.result('history'), /Nenhuma ação/);
  for (const cmd of ['migrate', 'process', 'audit', 'repair', 'process']) erp.press(cmd);
  assert.match(erp.result('orders'), /Processados: 3 · pendentes: 0/);
  assert.match(ev.result('pipeline'), /Enviados: 0/);
  for (const cmd of ['send', 'fail', 'batch', 'monitor', 'inspect', 'retry', 'retry'])
    ev.press(cmd);
  assert.match(ev.result('pipeline'), /Processados: 20/);
  assert.match(ev.result('pipeline'), /Recuperados: 3/);
  for (const cmd of ['current', 'form', 'analyze', 'design', 'run']) flow.press(cmd);
  assert.match(flow.result('comparison'), /Redesenhado · 33 min/);
  for (const p of panels) {
    p.press('reset');
    p.press('reset');
    assert.match(p.result('history'), /Nenhuma ação/);
  }
  assert.equal(erp.result('target'), 'Aguardando migração.');
  assert.match(ev.result('pipeline'), /Enviados: 0/);
  assert.match(flow.result('comparison'), /Execute os cenários/);
});
