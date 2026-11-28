import test from 'node:test';
import assert from 'node:assert/strict';
import sims from '../src/foundation/js/simulations/software-simulations.js';
const {
  architecture,
  modernize,
  contract,
  impact,
  debt,
  develop,
  review,
  inspect,
  verdict,
  strategies,
} = sims;

test('Migração conserva as cinco arestas e recalcula alcance, tipo e resultados', () => {
  const s = architecture();
  assert.deepEqual(impact(s), [
    ['Estoque', 1],
    ['Faturamento', 1],
    ['Relatórios', 2],
  ]);
  modernize(s, 'migrate');
  assert.equal(s.history.length, 0);
  modernize(s, 'prepare');
  modernize(s, 'migrate');
  assert.deepEqual(impact(s), [
    ['Faturamento', 1],
    ['Relatórios', 2],
  ]);
  modernize(s, 'version');
  modernize(s, 'check');
  assert.deepEqual(
    s.tests.filter((t) => !t.pass).map((t) => t.target),
    ['Estoque'],
  );
  assert.equal(contract(s, 1).actual, 'objeto');
  modernize(s, 'version');
  assert.equal(s.tests, null);
  modernize(s, 'migrate');
  modernize(s, 'migrate');
  assert.equal(s.migrated.size, 2);
  assert.deepEqual(impact(s), []);
  modernize(s, 'check');
  assert.equal(s.tests.length, 5);
  assert.ok(s.tests.every((t) => t.pass));
  s.provider = 'Relatórios';
  modernize(s, 'prepare');
  assert.equal(s.versions[s.provider], undefined);
});

test('Equipes independentes, custo por atividade, dependências e entregas únicas', () => {
  const s = debt();
  assert.deepEqual(s.teams[0], s.teams[1]);
  s.feature = 'F2';
  develop(s, 'deliver');
  assert.equal(s.teams[0].effort, 0);
  for (const [i, strategy] of strategies.entries()) {
    s.strategy = strategy;
    s.feature = 'F1';
    develop(s, 'deliver');
    develop(s, 'deliver');
    assert.equal(s.teams[i].effort, [5, 7][i]);
    s.feature = 'F2';
    develop(s, 'deliver');
    assert.equal(s.teams[i].effort, [13, 10][i]);
    assert.deepEqual(s.teams[i].done, ['F1', 'F2']);
  }
  s.strategy = strategies[0];
  develop(s, 'test');
  develop(s, 'test');
  assert.equal(s.teams[0].maintenance, 2);
  develop(s, 'resolve');
  develop(s, 'refactor');
  assert.equal(s.teams[0].maintenance, 5);
  s.component = 'Faturamento';
  develop(s, 'refactor');
  assert.equal(s.teams[0].maintenance, 8);
  s.feature = 'desconhecida';
  develop(s, 'deliver');
  assert.equal(s.teams[0].done.length, 2);
});

for (const [index, e] of sims.examples.entries()) {
  test('Revisão, correção e aprovação vinculadas à versão · ' + e.label, () => {
    const s = review(String(index));
    inspect(s, 'correct');
    assert.equal(s.version, 'original');
    inspect(s, 'run');
    assert.equal(s.results[0].pass, true);
    assert.ok(s.results.slice(1).every((t) => !t.pass));
    inspect(s, 'analyze');
    assert.equal(s.finding, false);
    inspect(s, 'correct');
    assert.equal(s.results, null);
    assert.equal(s.finding, null);
    inspect(s, 'run');
    assert.ok(s.results.every((t) => t.pass));
    assert.match(verdict(s), /pendente/);
    inspect(s, 'analyze');
    assert.match(verdict(s), /^Aprovada/);
    assert.deepEqual(review(String(index)).history, []);
  });
}
