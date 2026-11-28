// Demonstrações educativas com a mesma lógica de cálculo no navegador e nos testes Node.
(() => {
  const total = (rows, key) => rows.reduce((sum, row) => sum + row[key], 0);
  const sales = Array.from({ length: 100 }, (_, i) => ({
    id: i + 1,
    cents: 1000 + 25 * i,
    minute: 540 + Math.floor(i / 2),
  }));
  function reconcile(destination, source) {
    for (const row of source) destination.set(row.id, row);
  }
  function coverage(destination) {
    const missing = sales.filter((row) => !destination.has(row.id));
    return {
      missing,
      percent: (100 * (sales.length - missing.length)) / sales.length,
      cents: total([...destination.values()], 'cents'),
    };
  }

  const schema = {
    order_id: 'identificador',
    customer_id: 'identificador',
    amount: 'número',
    created_at: 'data ISO',
  };
  const originalOrders = [
    { order_id: 'P1', customer_id: 'C1', amount: 42, created_at: '2025-03-08' },
    { order_id: 'P2', customer_id: 'C2', amount: 58, created_at: '2025-03-09' },
  ];
  function validateOrders(rows) {
    const issues = [];
    for (const [i, row] of rows.entries()) {
      for (const [field, kind] of Object.entries(schema)) {
        const value = row[field];
        let issue;
        if (!Object.hasOwn(row, field)) issue = 'Schema: campo obrigatório ausente';
        else if (typeof value !== (kind === 'número' ? 'number' : 'string'))
          issue = 'Schema: tipo incompatível';
        else if (kind === 'identificador' && !value.trim()) issue = 'Valor: identificador vazio';
        else if (kind === 'número' && (!Number.isFinite(value) || value < 0))
          issue = 'Valor: quantia inválida';
        else if (kind === 'data ISO') {
          const date = new Date(value + 'T00:00:00Z');
          if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value)
            issue = 'Valor: data inválida';
        }
        if (issue) issues.push('Registro ' + (i + 1) + ' · ' + field + ' · ' + issue + '.');
      }
    }
    return issues;
  }

  const referenceDay = Date.parse('2025-03-31T00:00:00Z');
  function recent(date, days) {
    if (!date) return false;
    const age = (referenceDay - Date.parse(date + 'T00:00:00Z')) / 86400000;
    return age >= 0 && age < days;
  }
  // Cada cliente possui até uma compra no histórico deste exercício.
  const customers = [
    ['A', '2025-03-31', '2025-03-02', true, 90],
    ['B', '2025-03-02', null, true, 0],
    ['C', null, '2025-03-01', true, 65],
    ['D', '2025-03-20', '2025-03-25', false, 80],
    ['E', '2025-03-01', '2025-01-01', true, 50],
    ['F', '2025-03-18', '2024-12-31', true, 20],
    ['G', '2025-03-22', null, false, 0],
    ['H', null, '2025-03-31', true, 45],
  ].map(([id, login, purchase, active, value]) => ({ id, login, purchase, active, value }));
  const rules = {
    Marketing: {
      label: 'Acessou a plataforma nos últimos 30 dias',
      matches: (c) => recent(c.login, 30),
    },
    Comercial: {
      label: 'Fez ao menos uma compra nos últimos 30 dias',
      matches: (c) => recent(c.purchase, 30),
    },
    Financeiro: {
      label: 'Cadastro ativo e compras de valor positivo nos últimos 90 dias',
      matches: (c) => c.active && c.value > 0 && recent(c.purchase, 90),
    },
  };
  function exclusion(name, c) {
    if (name === 'Marketing') return c.login ? 'Acesso anterior à janela' : 'Sem acesso';
    if (name === 'Comercial') return c.purchase ? 'Compra anterior à janela' : 'Sem compra';
    return [
      !c.active && 'Cadastro inativo',
      !recent(c.purchase, 90) && 'Sem compra na janela',
      c.value <= 0 && 'Sem valor positivo',
    ]
      .filter(Boolean)
      .join(' / ');
  }
  const members = (name) => customers.filter(rules[name].matches);

  const weeks = (values) => values.map((units, index) => ({ week: index + 1, units }));
  const cleanTrain = weeks([12, 17, 15, 22, 20, 27]);
  const holdout = [
    { week: 7, units: 28 },
    { week: 8, units: 33 },
  ];
  function trainingRows(flags) {
    const rows = cleanTrain
      .map((row) => ({ ...row }))
      .filter((row) => !(flags.missing && row.week === 3));
    for (const row of rows) {
      if (flags.wrong && row.week === 2) row.units = -8;
      if (flags.extreme && row.week === 6) row.units = 160;
    }
    if (flags.duplicate) rows.push({ ...rows.find((row) => row.week === 4) });
    return rows;
  }
  function inspectTraining(rows) {
    const accepted = [],
      issues = [],
      seen = new Set();
    for (const row of rows) {
      let reason;
      if (!Number.isInteger(row.week) || row.week < 1 || !Number.isFinite(row.units))
        reason = 'tipo ou identificador inválido';
      else if (row.units < 0 || row.units > 80)
        reason = 'fora da faixa fictícia de 0 a 80 unidades';
      else if (seen.has(row.week)) reason = 'semana duplicada';
      if (reason) issues.push('Semana ' + row.week + ' · ' + reason);
      else {
        accepted.push(row);
        seen.add(row.week);
      }
    }
    for (const row of cleanTrain) {
      if (!rows.some((r) => r.week === row.week))
        issues.push('Semana ' + row.week + ' · ausente na origem');
    }
    return { accepted, issues };
  }
  function fit(rows) {
    if (
      rows.length < 2 ||
      rows.some((row) => !Number.isFinite(row.week) || !Number.isFinite(row.units))
    )
      return null;
    const mx = total(rows, 'week') / rows.length,
      my = total(rows, 'units') / rows.length;
    const variance = rows.reduce((s, row) => s + (row.week - mx) ** 2, 0);
    if (!variance) return null;
    const slope = rows.reduce((s, row) => s + (row.week - mx) * (row.units - my), 0) / variance;
    const intercept = my - slope * mx;
    return Number.isFinite(slope) && Number.isFinite(intercept) ? { slope, intercept } : null;
  }
  function evaluate(model, validation) {
    if (!model || !validation.length) return null;
    const predictions = validation.map((row) => model.intercept + model.slope * row.week);
    const mae =
      validation.reduce((sum, row, i) => sum + Math.abs(row.units - predictions[i]), 0) /
      validation.length;
    return Number.isFinite(mae) ? { predictions, mae } : null;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      sales,
      reconcile,
      coverage,
      validateOrders,
      originalOrders,
      recent,
      customers,
      members,
      trainingRows,
      inspectTraining,
      fit,
      evaluate,
      cleanTrain,
      holdout,
    };
    return;
  }

  const number = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const money = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  function table(container, caption, headers, rows) {
    const wrap = document.createElement('div');
    wrap.className = 'lab-table';
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', caption);
    const grid = document.createElement('table');
    grid.createCaption().textContent = caption;
    const heading = grid.createTHead().insertRow();
    for (const label of headers) {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = label;
      heading.append(th);
    }
    const body = grid.createTBody();
    for (const values of rows) {
      const row = body.insertRow();
      for (const value of values) row.insertCell().textContent = value;
    }
    wrap.append(grid);
    container.replaceChildren(wrap);
  }
  function interfaceFor(panel) {
    const field = (attr, key) => panel.querySelector('[data-' + attr + '="' + key + '"]');
    return {
      view: (key) => field('view', key),
      action: (key) => field('do', key),
      flag: (key) => field('flag', key).checked,
      choice: (key) => field('select', key).value,
      status: (text) => {
        panel.querySelector('[data-status]').textContent = text;
      },
    };
  }
  function pipeline(ui, panel) {
    const received = new Map(),
      history = panel.querySelector('[data-events]');
    let investigated;
    function event(message) {
      const li = document.createElement('li');
      li.textContent = message;
      history.append(li);
      ui.status(message);
    }
    function render() {
      const { missing, percent, cents } = coverage(received);
      const monitored = ui.flag('monitor');
      const latest = Math.max(...[...received.values()].map((s) => s.minute));
      const freshness = 600 - latest;
      ui.view('sales').textContent =
        'Volume recebido: ' +
        received.size +
        '. Receita sobre os registros recebidos: ' +
        money(cents / 100) +
        '. Última venda recebida há ' +
        freshness +
        ' minutos no relógio simulado.' +
        (missing.length ? ' Total parcial: inadequado para fechar o período.' : ' Lote completo.');
      ui.view('stages').textContent =
        'Origem (' +
        sales.length +
        ') → transformação → armazenamento (' +
        received.size +
        ') → dashboard. Execução encerrada sem erro técnico. ' +
        (monitored
          ? (missing.length ? 'Alerta de integridade. ' : 'Lote conciliado. ') +
            missing.length +
            ' ausentes. Completude: ' +
            number(percent) +
            '%.'
          : 'Monitoramento de integridade desligado.');
      ui.action('fail').disabled = missing.length > 0;
      ui.action('inspect').disabled = !monitored || !missing.length || investigated;
      ui.action('repair').disabled = !missing.length;
    }
    return {
      reset() {
        received.clear();
        reconcile(received, sales);
        investigated = false;
        history.replaceChildren();
        render();
        event('Lote original carregado.');
      },
      fail() {
        received.clear();
        reconcile(received, sales.slice(0, 70));
        investigated = false;
        render();
        event('Carga encerrada. O painel recalculou o total sobre os registros recebidos.');
      },
      change() {
        render();
        event(ui.view('stages').textContent);
      },
      inspect() {
        const { missing } = coverage(received);
        investigated = true;
        render();
        event(
          'A transformação omitiu as vendas ' +
            missing[0].id +
            ' a ' +
            missing.at(-1).id +
            '. O armazenamento alimentou o painel com um lote parcial. Contagem e receita ficaram subestimadas, embora a execução tenha terminado.',
        );
      },
      repair() {
        const { missing } = coverage(received);
        reconcile(received, missing);
        render();
        event(
          'Transformação corrigida. ' +
            missing.length +
            ' registros reintegrados por ID. Receita e volume recalculados.',
        );
      },
    };
  }

  function contracts(ui) {
    let renamed, mapped, revision, report;
    function source() {
      return originalOrders.map((original, i) => {
        const row = { ...original };
        if (i === 0 && ui.choice('defect') === 'Quantia enviada como texto')
          row.amount = String(row.amount);
        if (i === 0 && ui.choice('defect') === 'Data inexistente') row.created_at = '2025-02-30';
        if (renamed) {
          row.total_amount = row.amount;
          delete row.amount;
        }
        return row;
      });
    }
    function prepared() {
      return source().map((row) => {
        if (!mapped) return row;
        const { total_amount, ...rest } = row;
        return { ...rest, amount: total_amount };
      });
    }
    function render() {
      const raw = source(),
        keys = Object.keys(raw[0]);
      ui.view('contract').textContent = Object.entries(schema)
        .map(([key, type]) => key + ' · ' + type)
        .join(' / ');
      ui.view('fields').textContent =
        keys
          .map((key) => key + ' · ' + (typeof raw[0][key] === 'number' ? 'número' : 'texto'))
          .join(' / ') + (mapped ? ' · Mapeamento explícito ativo.' : '');
      table(
        ui.view('orders'),
        'Prévia da origem · revisão ' + revision,
        keys,
        raw.map((row) => keys.map((k) => JSON.stringify(row[k]))),
      );
      ui.view('report').textContent = report
        ? 'Último relatório válido · revisão ' +
          report.revision +
          ' · ' +
          money(report.amount) +
          ' · ' +
          (report.revision === revision ? 'atual.' : 'desatualizado.')
        : 'Nenhum relatório válido gerado.';
      ui.action('rename').disabled = renamed;
      ui.action('map').disabled = !renamed || mapped;
    }
    function check(message) {
      const errors = validateOrders(prepared());
      if (ui.flag('early') && errors.length)
        ui.status('Entrada bloqueada antes do processamento. ' + errors.join(' '));
      else ui.status(message + (ui.flag('early') ? ' Contrato de entrada válido.' : ''));
      render();
    }
    return {
      reset() {
        renamed = false;
        mapped = false;
        revision = 1;
        report = null;
        check('Lote inicial disponível para processamento.');
      },
      change(control) {
        if (control.dataset.select === 'defect') revision++;
        check('Configuração atualizada.');
      },
      rename() {
        renamed = true;
        revision++;
        check('A origem passou a enviar total_amount.');
      },
      map() {
        mapped = true;
        check(
          'Mapeamento total_amount → amount aplicado. ' +
            (validateOrders(prepared()).length
              ? 'Persistem divergências.'
              : 'Campos e valores compatíveis. Processe o lote.'),
        );
      },
      process() {
        const rows = prepared(),
          errors = validateOrders(rows);
        if (errors.length)
          ui.status(
            (ui.flag('early')
              ? 'Entrada bloqueada antes do processamento. '
              : 'Processamento interrompido. ') + errors.join(' '),
          );
        else {
          report = { revision, amount: total(rows, 'amount') };
          ui.status('Validação concluída. Relatório atualizado com ' + rows.length + ' pedidos.');
        }
        render();
      },
    };
  }

  function metrics(ui) {
    let compared, common;
    function render() {
      const inspected = ui.choice('inspect');
      const chosen = members(inspected);
      const names = Object.keys(rules);
      table(
        ui.view('totals'),
        'Comparação de indicadores',
        [
          'Departamento',
          'Regra original',
          'Original',
          'Corporativa' + (common ? ' · ' + common : ''),
          'Diferença',
        ],
        names.map((name) => {
          const original = members(name).length;
          const standardized = common ? members(common).length : null;
          return [
            name,
            rules[name].label,
            compared ? original : '—',
            standardized ?? '—',
            common ? standardized - original : '—',
          ];
        }),
      );
      table(
        ui.view('members'),
        'Base compartilhada · ' + inspected,
        ['Cliente', 'Último acesso', 'Última compra', 'Cadastro', 'Valor da compra', 'Critério'],
        customers.map((c) => [
          c.id,
          c.login ?? 'Sem acesso',
          c.purchase ?? 'Sem compra',
          c.active ? 'Ativo' : 'Inativo',
          money(c.value),
          compared
            ? chosen.includes(c)
              ? 'Incluído'
              : 'Excluído · ' + exclusion(inspected, c)
            : 'Aguardando comparação',
        ]),
      );
      ui.action('standard').disabled = !compared;
      ui.status(
        compared
          ? inspected +
              ' · ' +
              rules[inspected].label +
              '. Incluídos: ' +
              chosen.length +
              ' de ' +
              customers.length +
              '. ' +
              (common
                ? 'Indicador corporativo em todas as áreas: ' +
                  members(common).length +
                  ' pela regra de ' +
                  common +
                  '.'
                : 'Selecione outra área para investigar a divergência.')
          : 'Base disponível. Compare as métricas para aplicar as três definições.',
      );
    }
    return {
      reset() {
        compared = false;
        common = null;
        render();
      },
      compare() {
        compared = true;
        render();
      },
      standard() {
        common = ui.choice('common');
        render();
      },
      change: render,
    };
  }

  function prediction(ui) {
    function render(trained) {
      const flags = Object.fromEntries(
        ['wrong', 'missing', 'duplicate', 'extreme'].map((key) => [key, ui.flag(key)]),
      );
      const rows = trainingRows(flags),
        audit = inspectTraining(rows),
        clean = ui.flag('clean');
      const selected = clean ? audit.accepted : rows;
      table(
        ui.view('training'),
        'Treino recebido',
        ['Semana', 'Unidades', 'Uso no próximo ajuste'],
        rows.map((row) => [row.week, row.units, selected.includes(row) ? 'Usar' : 'Rejeitar']),
      );
      ui.view('quality').textContent =
        (clean ? 'Controles ativos. ' : 'Diagnóstico sem exclusão. ') +
        (audit.issues.join(' / ') || 'Nenhuma divergência encontrada.');
      const scenarios = trained
        ? [
            ['Limpo de referência', cleanTrain],
            ['Recebido sem controles', rows],
            ['Seleção atual', selected],
          ].map(([label, data]) => {
            const model = fit(data);
            return { label, count: data.length, model, score: evaluate(model, holdout) };
          })
        : [];
      if (trained)
        table(
          ui.view('fit'),
          'Ajustes sobre o treino',
          ['Cenário', 'Registros', 'Intercepto', 'Inclinação', 'MAE (unidades)'],
          scenarios.map((s) => [
            s.label,
            s.count,
            s.model ? number(s.model.intercept) : '—',
            s.model ? number(s.model.slope) : '—',
            s.score ? number(s.score.mae) : '—',
          ]),
        );
      else ui.view('fit').replaceChildren();
      table(
        ui.view('validation'),
        'Validação fixa · semanas posteriores',
        ['Semana', 'Demanda observada', ...scenarios.map((s) => s.label)],
        holdout.map((row, i) => [
          row.week,
          row.units,
          ...scenarios.map((s) => (s.score ? number(s.score.predictions[i]) : '—')),
        ]),
      );
      const current = scenarios.at(-1);
      if (!trained)
        ui.status('Pronto para treinar. ' + selected.length + ' registros selecionados.');
      else if (!current.score)
        ui.status(
          'Ajuste indisponível. São necessárias duas semanas distintas com valores numéricos finitos.',
        );
      else
        ui.status(
          'Treino concluído com ' +
            current.count +
            ' registros. MAE na validação fixa: ' +
            number(current.score.mae) +
            ' unidades.',
        );
    }
    return {
      reset() {
        render(false);
      },
      change() {
        render(false);
      },
      train() {
        render(true);
      },
    };
  }

  const labs = { pipeline, schema: contracts, metrics, prediction };
  for (const panel of document.querySelectorAll('[data-lab]')) {
    const controller = labs[panel.dataset.lab](interfaceFor(panel), panel);
    function reset() {
      for (const input of panel.querySelectorAll('input')) input.checked = input.defaultChecked;
      for (const select of panel.querySelectorAll('select')) select.selectedIndex = 0;
      controller.reset();
    }
    panel.addEventListener('click', (event) => {
      const button = event.target.closest('[data-do]');
      if (!button || button.disabled) return;
      if (button.dataset.do === 'reset') reset();
      else controller[button.dataset.do]();
    });
    panel.addEventListener('change', (event) => controller.change(event.target));
    reset();
  }
})();
