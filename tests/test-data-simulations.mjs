import assert from 'node:assert/strict';
import test from 'node:test';
import model from '../src/foundation/js/simulations/data-simulations.js';

test('Lote reconciliado por ID, receita em centavos e reprocessamento idempotente', () => {
  const { sales, reconcile, coverage } = model;
  assert.equal(sales.length, 100);
  assert.equal(new Set(sales.map((s) => s.id)).size, 100);
  const destination = new Map();
  reconcile(destination, sales.slice(0, 70));
  const partial = coverage(destination);
  assert.equal(partial.percent, 70);
  assert.equal(partial.cents, 130375);
  assert.deepEqual(
    partial.missing.map((s) => s.id),
    Array.from({ length: 30 }, (_, i) => i + 71),
  );
  reconcile(destination, partial.missing);
  reconcile(destination, partial.missing);
  assert.deepEqual(coverage(destination), { percent: 100, missing: [], cents: 223750 });
});

test('Contrato distingue ausência, tipo e valor, inclusive depois de mapear', () => {
  const { validateOrders, originalOrders } = model;
  assert.deepEqual(validateOrders(originalOrders), []);
  const { amount, ...rest } = originalOrders[0];
  assert.match(validateOrders([{ ...rest, total_amount: amount }]).join(), /amount.*ausente/);
  for (const value of ['42', null])
    assert.match(validateOrders([{ ...rest, amount: value }]).join(), /tipo incompatível/);
  for (const value of [NaN, -1, Infinity])
    assert.match(validateOrders([{ ...rest, amount: value }]).join(), /quantia inválida/);
  for (const date of ['2025-02-30', '2025-02-29', '2024-13-01', '']) {
    assert.match(validateOrders([{ ...rest, amount, created_at: date }]).join(), /data inválida/);
  }
  assert.deepEqual(validateOrders([{ ...rest, amount, created_at: '2024-02-29' }]), []);
});

test('Mesma base, clientes únicos e bordas de 30 e 90 dias', () => {
  assert.equal(new Set(model.customers.map((c) => c.id)).size, model.customers.length);
  const expected = {
    Marketing: ['A', 'B', 'D', 'F', 'G'],
    Comercial: ['A', 'D', 'H'],
    Financeiro: ['A', 'C', 'E', 'H'],
  };
  for (const [name, ids] of Object.entries(expected))
    assert.deepEqual(
      model.members(name).map((c) => c.id),
      ids,
    );
  assert.ok(model.recent('2025-03-02', 30));
  assert.ok(!model.recent('2025-03-01', 30));
  assert.ok(model.recent('2025-01-01', 90));
  assert.ok(!model.recent('2024-12-31', 90));
  assert.ok(!model.recent('2025-04-01', 30));
  assert.ok(!model.recent(null, 90));
});

test('Mínimos quadrados e MAE conferidos com resultados calculáveis à mão', () => {
  const rows = [
    { week: 1, units: 2 },
    { week: 2, units: 4 },
    { week: 3, units: 6 },
  ];
  const fitted = model.fit(rows);
  assert.deepEqual(fitted, { slope: 2, intercept: 0 });
  assert.deepEqual(
    model.evaluate(fitted, [
      { week: 4, units: 7 },
      { week: 5, units: 13 },
    ]),
    { predictions: [8, 10], mae: 2 },
  );
  for (const invalid of [
    [],
    rows.slice(0, 1),
    [rows[0], rows[0]],
    [rows[0], { week: 3, units: NaN }],
  ])
    assert.equal(model.fit(invalid), null);
  assert.equal(model.evaluate(fitted, []), null);
});

test('As 16 combinações alteram somente o treino; nenhuma melhoria é imposta', () => {
  const { cleanTrain, holdout, trainingRows, inspectTraining, fit, evaluate } = model;
  const original = structuredClone({ cleanTrain, holdout });
  for (let mask = 0; mask < 16; mask++) {
    const flags = Object.fromEntries(
      ['wrong', 'missing', 'duplicate', 'extreme'].map((k, i) => [k, Boolean(mask & (1 << i))]),
    );
    const raw = trainingRows(flags),
      { accepted, issues } = inspectTraining(raw);
    assert.equal(raw.length, 6 - Number(flags.missing) + Number(flags.duplicate));
    assert.equal(issues.length, Object.values(flags).filter(Boolean).length);
    const valid = cleanTrain.filter(
      (r) =>
        !(
          (flags.wrong && r.week === 2) ||
          (flags.missing && r.week === 3) ||
          (flags.extreme && r.week === 6)
        ),
    );
    assert.deepEqual(accepted, valid);
    assert.ok(Number.isFinite(evaluate(fit(accepted), holdout).mae));
    if (mask === 0 || mask === 2) assert.deepEqual(fit(accepted), fit(raw));
    if (flags.extreme) assert.notDeepEqual(fit(raw), fit(cleanTrain));
  }
  assert.deepEqual(inspectTraining([{ week: 1, units: '12' }]).accepted, []);
  assert.deepEqual({ cleanTrain, holdout }, original);
});
