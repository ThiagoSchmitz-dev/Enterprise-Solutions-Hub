import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import qa from '../src/foundation/js/simulations/quality-simulations.js';

test('As quatro estratégias repetem os mesmos tempos e a espera é limitada', () => {
  const s = qa.flaky();
  for (const [stable, wait, passes] of [
    [false, false, 2],
    [true, false, 2],
    [false, true, 2],
    [true, true, 4],
  ]) {
    Object.assign(s, { stable, wait });
    qa.runFlaky(s, true);
    const runs = s.history.slice(-4);
    assert.deepEqual(
      runs.map((r) => r.times),
      qa.sequence,
    );
    assert.equal(runs.filter((r) => r.pass).length, passes);
  }
  assert.deepEqual(
    s.history.slice(0, 4).map((r) => r.found),
    ['P1', 'P2', undefined, 'P1'],
  );
  assert.equal(qa.attempt([8, 1], true, true).pass, false);
  assert.equal(qa.attempt([8, 1], true, true).instant, 6);
  const next = qa.flaky();
  for (let i = 0; i < 5; i++) qa.runFlaky(next, false);
  assert.deepEqual(next.history[0], next.history[4]);
});

for (const scenario of Object.keys(qa.scenarios)) {
  test('Lote determinístico, proteção e revalidação · ' + scenario, () => {
    const s = qa.dataLab(scenario);
    qa.dataAction(s, 'error');
    assert.equal(s.report, null);
    qa.dataAction(s, 'generate');
    assert.deepEqual(s.rows, qa.fixtures(scenario));
    const before = structuredClone(s.rows);
    qa.dataAction(s, 'validate');
    assert.ok(s.report.every((e) => !e.length));
    qa.dataAction(s, 'mask');
    assert.deepEqual(s.rows, before);
    qa.dataAction(s, 'replace');
    assert.equal(s.report, null);
    s.rows.forEach((r, i) => {
      for (const field of qa.sensitive) assert.notEqual(r[field], before[i][field]);
      assert.equal(r.customer_id, before[i].customer_id);
      assert.equal(r.order_customer_id, before[i].order_customer_id);
    });
    qa.dataAction(s, 'validate');
    qa.dataAction(s, 'error');
    qa.dataAction(s, 'error');
    assert.equal(s.report, null);
    assert.ok(s.previous.every((e) => !e.length));
    qa.dataAction(s, 'validate');
    assert.deepEqual(
      s.report.map((e) => e.length),
      [1, 0, 0],
    );
    qa.dataAction(s, 'generate');
    assert.deepEqual(s.rows, before);
    assert.equal(s.mask, false);
  });
}
test('O validador rejeita duplicação, campos obrigatórios, tipos, vínculo e cenários incompatíveis', () => {
  const rows = qa.fixtures('many');
  rows[0].customer_id = rows[1].customer_id;
  rows[0].email = '';
  rows[2].order_count = '12';
  rows[2].order_total = NaN;
  const errors = qa.validate(rows, 'many');
  assert.ok(errors[0].length >= 3);
  assert.deepEqual(errors[1], ['ID duplicado']);
  assert.ok(errors[2].includes('quantidade ou total inválido'));
  assert.ok(
    qa
      .validate(qa.fixtures('new'), 'refused')
      .every((e) => e.includes('requisitos do cenário não atendidos')),
  );
});

test('HTML público, controles locais, troca de estratégia e reset de cada painel', async () => {
  const html = await readFile(new URL('../dist/solucoes.html', import.meta.url), 'utf8');
  const js = await readFile(new URL('../dist/quality-simulations.js', import.meta.url), 'utf8');
  assert.doesNotMatch(
    js,
    /\b(fetch|XMLHttpRequest|WebSocket|eval|Function|localStorage|sessionStorage)\s*[.(]/,
  );
  function panel(kind, i) {
    const fragment = html.split('data-sheet="p-9-' + (i + 1) + '"')[1].split('</article>')[0];
    if (i === 0) {
      assert.match(fragment, /youtube-nocookie\.com\/embed\/fKZOay13KQY\?start=46/);
      assert.match(fragment, /fKZOay13KQY&amp;t=46s/);
    } else assert.doesNotMatch(fragment, /<iframe/);
    const elements = new Map(),
      buttons = [],
      handlers = {};
    const data = (k, v) => '[data-' + k + '="' + v + '"]';
    for (const [, k] of fragment.matchAll(/data-result="([^"]+)"/g))
      elements.set(data('result', k), {});
    for (const [, k] of fragment.matchAll(/data-step="([^"]+)"/g)) {
      const btn = { dataset: { step: k }, closest: () => btn };
      buttons.push(btn);
      elements.set(data('step', k), btn);
    }
    if (kind === 'checkout') {
      assert.match(fragment, /data-testid="confirm-order"/);
      const btn = {
        dataset: { testid: 'confirm-order' },
        closest: () => btn,
        click: () => handlers.click({ target: btn }),
      };
      elements.set(data('testid', 'confirm-order'), btn);
      elements.set('[data-checkout]', {
        querySelector: (k) => elements.get(k),
        querySelectorAll: () => [btn],
      });
    }
    const tbody = {
      rows: [],
      replaceChildren() {
        this.rows = [];
      },
      insertRow() {
        const cells = [];
        this.rows.push(cells);
        return {
          insertCell() {
            const cell = {};
            cells.push(cell);
            return cell;
          },
        };
      },
    };
    elements.set('tbody', tbody);
    return {
      dataset: { quality: kind },
      querySelector: (k) => elements.get(k),
      querySelectorAll: (k) => (k === '[data-step]' ? buttons : []),
      addEventListener(k, f) {
        assert.equal(handlers[k], undefined);
        handlers[k] = f;
      },
      press(k) {
        handlers.click({ target: elements.get(data('step', k)) });
      },
      change(target) {
        handlers.change({ target });
      },
      out: (k) => elements.get(data('result', k)).textContent,
      tbody,
    };
  }
  const panels = ['flaky', 'data', 'checkout'].map(panel);
  runInNewContext(js, { document: { querySelectorAll: () => panels } });
  const [f, d, c] = panels,
    before = panels.map((p) => p.out('summary'));
  f.press('batch');
  assert.match(f.out('summary'), /2 aprovações/);
  f.change({ name: 'stable', checked: true });
  f.change({ name: 'wait', checked: true });
  f.press('batch');
  assert.match(f.out('compare'), /4 aprovações em 4/);
  d.change({ value: 'refused' });
  d.press('generate');
  d.press('validate');
  assert.match(d.out('summary'), /Válidos: 3/);
  d.press('mask');
  assert.equal(d.tbody.rows[0][1].textContent, 'Oculto');
  d.press('error');
  assert.match(d.out('summary'), /Validação pendente/);
  d.press('validate');
  assert.match(d.out('summary'), /Válidos: 2/);
  for (const k of ['test', 'layout', 'test', 'strategy', 'test', 'defect', 'test']) c.press(k);
  assert.equal(
    c.out('summary'),
    'aprovado: 2\nfalha de localização: 1\nfalha de comportamento: 1\nAlterações na automação: 1.',
  );
  for (const p of panels) {
    p.press('reset');
    p.press('reset');
  }
  assert.deepEqual(
    panels.map((p) => p.out('summary')),
    before,
  );
});
