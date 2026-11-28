import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import model from '../src/foundation/js/simulations/industrial-simulations.js';
const {
  team,
  teamAction,
  assign,
  balance,
  line,
  lineAction,
  lineView,
  contract,
  contractAction,
  checkRecord,
  preset,
  finance,
} = model;

test('Equipe preserva competência, capacidade, prioridade e titular único', () => {
  const s = team(),
    before = team();
  assert.equal(new Set(s.people.map((p) => p.id)).size, 4);
  assert.match(assign(s, 'T4', 'D1'), /Conflito/);
  assert.equal(s.owners.D1, 'T1');
  assign(s, 'T1', 'D5');
  assign(s, 'T1', 'D5');
  assert.equal(balance(s, s.people[0]), 0);
  teamAction(s, 'short', { person: 'T1' });
  assert.deepEqual(s.owners, { D2: 'T2' });
  assert.equal(s.people[0].hours, 3);
  assert.match(assign(s, 'T1', 'D1'), /insuficientes/);
  const choices = { person: 'T4', task: 'D1', skill: 'Diagnóstico' };
  teamAction(s, 'plan', choices);
  teamAction(s, 'plan', choices);
  assert.equal(balance(s, s.people[3]), 6);
  assert.match(assign(s, 'T4', 'D1'), /Conflito/);
  teamAction(s, 'finish', choices);
  teamAction(s, 'finish', choices);
  teamAction(s, 'assign', choices);
  assert.equal(s.owners.D1, 'T4');
  assert.equal(balance(s, s.people[3]), 2);
  assert.deepEqual(team(), before);
});

test('Linha usa tempo lógico e não produz quando uma dependência está indisponível', () => {
  const s = line(),
    output = {};
  const ui = { out: (k, v) => (output[k] = v), enable() {} };
  for (const action of [
    'recover',
    'cycle',
    'stop',
    'stop',
    'recover',
    'cycle',
    'monitor',
    'inspect',
    'triage',
    'triage',
    'cycle',
  ])
    lineAction(s, action);
  lineView(s, ui);
  assert.match(output.summary, /Planejada: 90 · concluída: 30 · não realizada: 60/);
  assert.match(output.summary, /20 min/);
  assert.equal(s.events.length, 1);
  assert.ok(s.down && s.ticket);
  lineAction(s, 'recover');
  lineAction(s, 'recover');
  lineAction(s, 'cycle');
  lineView(s, ui);
  assert.equal(s.events.length, 2);
  assert.match(output.summary, /Planejada: 120 · concluída: 60/);
  assert.match(output.events, /30 min/);
  assert.ok(!s.down && !s.ticket);
});

test('Contrato exige campos, tipos, catálogo e identificador único', () => {
  const s = contract();
  contractAction(s, 'test', {});
  assert.ok(s.results.every((r) => r.errors.length === 3));
  for (const { dest } of model.fields) contractAction(s, 'mapping', { field: dest });
  assert.equal(s.results, null);
  contractAction(s, 'test', {});
  assert.equal(s.results.filter((r) => !r.errors.length).length, 1);
  contractAction(s, 'convert', {});
  contractAction(s, 'test', {});
  assert.deepEqual(
    s.results.map((r) => r.errors.length === 0),
    [true, true, false, false, false],
  );
  assert.deepEqual(s.results[1].output, { order_id: 'OP-02', item_id: 'B', units: 6 });
  assert.match(s.results[3].errors.join(''), /duplicado/);
  assert.match(s.results[4].errors.join(''), /obrigatório/);
  for (const q of [0, -1, 2.5, Infinity, '1e2', '-4', false]) {
    assert.ok(
      checkRecord({ order_code: 'OP', product_code: 'A', quantity: q }, s, new Set()).errors.length,
    );
  }
  contractAction(s, 'test', {});
  assert.equal(s.results.filter((r) => !r.errors.length).length, 2);
});
const base = preset('Base');
test('ROI positivo, custos e fluxo de caixa anual', () => {
  const m = finance(base);
  assert.deepEqual(
    [m.investment, m.annualCosts, m.net, m.gross, m.costs, m.result, m.roi],
    [100000, 30000, 30000, 300000, 250000, 50000, 50],
  );
  assert.equal(m.payback, 10 / 3);
  assert.equal(
    m.cash.reduce((n, r) => n + r.flow, 0),
    m.cash.at(-1).balance,
  );
  assert.equal(m.cash.at(-1).balance, m.result);
});
test('Prejuízo com payback posterior ao horizonte e cenário no ponto de equilíbrio', () => {
  const m = finance({ ...base, horizonteAnos: 2 });
  assert.equal(m.roi, -40);
  assert.ok(m.payback > 2);
  assert.equal(finance({ ...base, beneficioBrutoAnual: 50000 }).roi, 0);
});
for (const [beneficioBrutoAnual, net, roi] of [
  [30000, 0, -100],
  [25000, -5000, -125],
]) {
  test('Sem payback com líquido anual de ' + net, () => {
    const m = finance({ ...base, beneficioBrutoAnual });
    assert.equal(m.net, net);
    assert.equal(m.roi, roi);
    assert.equal(m.payback, null);
  });
}
test('Premissas inválidas não produzem ROI nem divisão por zero', () => {
  for (const changes of [
    { investimentoInicial: 0 },
    { investimentoInicial: -1 },
    { beneficioBrutoAnual: Infinity },
    { custoManutencaoAnual: NaN },
    { custoOperacionalAnual: '300' },
    { horizonteAnos: 0 },
    { horizonteAnos: 1.5 },
    { horizonteAnos: 31 },
    { capacitacao: -2 },
  ]) {
    const m = finance({ ...base, ...changes });
    assert.ok(m.error);
    assert.equal(m.roi, undefined);
  }
});

test('Marcação pública, controles, isolamento e reset nas quatro fichas', async () => {
  const html = await readFile(new URL('../dist/solucoes.html', import.meta.url), 'utf8');
  const source = await readFile(
    new URL('../dist/industrial-simulations.js', import.meta.url),
    'utf8',
  );
  assert.doesNotMatch(
    source,
    /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|setInterval|setTimeout)\s*\(/,
  );
  const kinds = ['team', 'line', 'contract', 'finance'];
  const videos = ['Z7hGRrMJ4r0?start=352', 'QWn6qAFSwtA?start=2235', 'RBuKtWdA3JY?start=75'];
  function panel(kind, i) {
    const section = html.split('data-sheet="p-7-' + (i + 1) + '"')[1].split('</article>')[0];
    if (videos[i]) {
      assert.ok(section.includes('<template data-player><iframe'));
      assert.ok(section.includes('src="https://www.youtube-nocookie.com/embed/' + videos[i] + '"'));
      assert.match(section, /loading="lazy" allowfullscreen/);
      assert.doesNotMatch(section, /autoplay/);
      assert.ok(section.includes(videos[i].replace('?start=', '&amp;t=') + 's'));
    } else assert.doesNotMatch(section, /<iframe/);
    const els = new Map(),
      handlers = {};
    for (const [, tag, attr, key] of section.matchAll(
      /<(select|input|p|button)\b[^>]*?data-(field|command|result)="([^"]+)"/g,
    )) {
      const el = {
        tagName: tag.toUpperCase(),
        dataset: { [attr]: key },
        disabled: false,
        textContent: '',
      };
      if (tag === 'select') {
        const first = section
          .split('data-field="' + key + '">')[1]
          .match(/<option value="([^"]+)"/)[1];
        Object.defineProperty(el, 'selectedIndex', {
          set: () => {
            el.value = first;
          },
        });
      }
      els.set('[data-' + attr + '="' + key + '"]', el);
    }
    return {
      dataset: { industrial: kind },
      querySelector: (k) => els.get(k),
      querySelectorAll: () => [...els.values()].filter((e) => e.dataset.field),
      addEventListener: (k, fn) => {
        assert.equal(handlers[k], undefined);
        handlers[k] = fn;
      },
      click(k) {
        const el = els.get('[data-command="' + k + '"]');
        handlers.click({ target: { closest: () => el } });
      },
      edit(k, value) {
        const el = els.get('[data-field="' + k + '"]');
        el.value = value;
        el.valueAsNumber = Number(value);
        handlers.input({ target: el });
      },
      out: (k) => els.get('[data-result="' + k + '"]').textContent,
    };
  }
  const panels = kinds.map(panel);
  runInNewContext(source, { document: { querySelectorAll: () => panels } });
  const before = panels.map((p) => p.out('summary'));
  panels[0].click('short');
  panels[1].click('cycle');
  panels[2].click('test');
  panels[3].click('Conservador');
  assert.match(panels[0].out('summary'), /1\/5/);
  assert.match(panels[1].out('summary'), /concluída: 30/);
  assert.match(panels[2].out('summary'), /rejeitados: 5/);
  assert.match(panels[3].out('summary'), /sem payback/);
  panels[3].edit('investimentoInicial', 0);
  assert.match(panels[3].out('summary'), /exige um inteiro/);
  for (const p of panels) {
    p.click('reset');
    p.click('reset');
  }
  assert.deepEqual(
    panels.map((p) => p.out('summary')),
    before,
  );
});
