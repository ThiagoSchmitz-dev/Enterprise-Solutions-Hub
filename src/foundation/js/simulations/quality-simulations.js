(() => {
  'use strict';
  const products = [
    { id: 'P1', name: 'Caderno azul' },
    { id: 'P2', name: 'Caderno verde' },
  ];
  const sequence = [
    [1, 3],
    [3, 1],
    [5, 4],
    [2, 4],
  ];
  const target = products[0];
  function attempt(times, stable, wait) {
    const instant = wait ? Math.min(6, Math.max(2, times[0])) : 2;
    const ready = products.filter((p, i) => times[i] <= instant);
    // O seletor textual usa a primeira correspondência em ordem de carregamento.
    ready.sort((a, b) => times[products.indexOf(a)] - times[products.indexOf(b)]);
    const found = ready.find((p) => (stable ? p.id === target.id : p.name.includes('Caderno')));
    const reason = !found
      ? 'sincronização: elemento indisponível'
      : found.id !== target.id
        ? 'seleção: produto incorreto'
        : 'produto-alvo confirmado';
    return {
      stable,
      wait,
      times,
      instant,
      found: found?.id,
      ready: ready.map((p) => p.id),
      reason,
      pass: found?.id === target.id,
    };
  }
  const flaky = () => ({ stable: false, wait: false, index: 0, history: [] });
  function runFlaky(s, batch) {
    if (batch) s.index = 0;
    const count = batch ? sequence.length : 1;
    for (let i = 0; i < count; i++) {
      s.history.push(attempt(sequence[s.index], s.stable, s.wait));
      s.index = (s.index + 1) % sequence.length;
    }
  }

  const scenarios = {
    new: 'Novo cliente · nenhum pedido, total zero e pagamento não iniciado.',
    refused: 'Pagamento recusado · um pedido com valor positivo, recusado e sem liquidação.',
    many: 'Cliente com muitos pedidos · dez ou mais pedidos pagos, com valor e liquidação correspondentes.',
  };
  const sensitive = ['name', 'email', 'phone', 'document_id'];
  function fixtures(scenario) {
    if (!Object.hasOwn(scenarios, scenario)) return [];
    return Array.from({ length: 3 }, (_, i) => {
      const id = 'QA-' + scenario + '-' + (i + 1);
      const count = scenario === 'new' ? 0 : scenario === 'refused' ? 1 : 10 + i;
      return {
        customer_id: id,
        name: 'Pessoa sintética ' + (i + 1),
        email: 'qa' + i + '@example.invalid',
        phone: 'TEL-TESTE-' + i,
        document_id: 'DOC-TESTE-' + i,
        payment_status: count === 0 ? 'não iniciado' : scenario === 'refused' ? 'recusado' : 'pago',
        order_count: count,
        order_total: count * 20,
        settled: scenario === 'many',
        order_customer_id: count ? id : null,
      };
    });
  }
  function validate(rows, scenario) {
    const ids = rows.map((r) => r.customer_id);
    return rows.map((r) => {
      const errors = [];
      if (
        ![r.customer_id, ...sensitive.map((k) => r[k])].every(
          (v) => typeof v === 'string' && v.trim(),
        )
      )
        errors.push('campo obrigatório ausente ou de tipo incorreto');
      if (ids.filter((id) => id === r.customer_id).length !== 1) errors.push('ID duplicado');
      if (
        !Number.isSafeInteger(r.order_count) ||
        r.order_count < 0 ||
        !Number.isFinite(r.order_total) ||
        r.order_total < 0
      )
        errors.push('quantidade ou total inválido');
      if (r.order_customer_id !== (r.order_count ? r.customer_id : null))
        errors.push('referência de cliente inconsistente');
      if (r.settled !== (r.payment_status === 'pago'))
        errors.push('liquidação incompatível com pagamento');
      const matches = {
        new: r.order_count === 0 && r.order_total === 0 && r.payment_status === 'não iniciado',
        refused: r.order_count === 1 && r.order_total > 0 && r.payment_status === 'recusado',
        many: r.order_count >= 10 && r.order_total > 0 && r.payment_status === 'pago',
      };
      if (!matches[scenario]) errors.push('requisitos do cenário não atendidos');
      return errors;
    });
  }
  function dataLab(scenario = 'new') {
    return {
      scenario,
      rows: [],
      report: null,
      previous: null,
      mask: false,
      replaced: false,
      broken: false,
    };
  }
  function dataAction(s, action) {
    if (action === 'generate') {
      Object.assign(s, dataLab(s.scenario), { rows: fixtures(s.scenario) });
      return;
    }
    if (!s.rows.length) return;
    if (action === 'validate') {
      s.report = validate(s.rows, s.scenario);
      return;
    }
    if (action === 'mask') {
      s.mask = !s.mask;
      return;
    }
    if (action === 'replace' && !s.replaced) {
      s.rows = s.rows.map((r, i) => ({
        ...r,
        name: 'Alias QA ' + i,
        email: 'alias' + i + '@example.invalid',
        phone: 'TEL-SUB-' + i,
        document_id: 'DOC-SUB-' + i,
      }));
      s.replaced = true;
    } else if (action === 'error' && !s.broken) {
      s.rows[0].settled = !s.rows[0].settled;
      s.broken = true;
    } else return;
    s.previous = s.report ?? s.previous;
    s.report = null;
  }
  const checkout = () => ({
    version: 1,
    stable: false,
    defect: false,
    changes: 0,
    order: 'aberto',
    history: [],
  });
  const captions = ['Finalizar compra', 'Concluir pedido'];
  function submit(s) {
    s.order = s.defect ? 'aberto' : 'concluído';
  }
  function testCheckout(s, button) {
    s.order = 'aberto';
    if (button) button.click();
    const result = !button
      ? 'falha de localização'
      : s.order === 'concluído'
        ? 'aprovado'
        : 'falha de comportamento';
    s.history.push({ version: s.version, stable: s.stable, result });
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      products,
      sequence,
      attempt,
      flaky,
      runFlaky,
      scenarios,
      sensitive,
      fixtures,
      validate,
      dataLab,
      dataAction,
      checkout,
      captions,
      submit,
      testCheckout,
    };
    return;
  }
  const lines = (arr) => arr.join('\n');
  function renderFlaky(s, out) {
    const last = s.history.at(-1);
    for (const [i, p] of products.entries())
      out(
        p.id,
        last
          ? 'Disponível em t=' +
              last.times[i] +
              ' · ' +
              (last.ready.includes(p.id) ? 'carregado' : 'pendente')
          : 'Aguardando execução.',
      );
    const pass = s.history.filter((r) => r.pass).length;
    out(
      'summary',
      s.history.length +
        ' execuções · ' +
        pass +
        ' aprovações · ' +
        (s.history.length - pass) +
        ' reprovações.',
    );
    out(
      'compare',
      lines(
        [false, true].flatMap((stable) =>
          [false, true].map((wait) => {
            const group = s.history.filter((r) => r.stable === stable && r.wait === wait);
            return (
              (stable ? 'ID' : 'Texto') +
              ' / ' +
              (wait ? 'espera limitada' : 'leitura fixa') +
              ' · ' +
              group.filter((r) => r.pass).length +
              ' aprovações em ' +
              group.length +
              ' execuções.'
            );
          }),
        ),
      ),
    );
    out(
      'history',
      lines(
        s.history.map(
          (r, i) =>
            i +
            1 +
            '. ' +
            (r.stable ? 'ID' : 'Texto') +
            ' / ' +
            (r.wait ? 'espera' : 'fixo') +
            ' · P1/P2 em ' +
            r.times.join('/') +
            ' · leitura t=' +
            r.instant +
            ' · encontrado ' +
            (r.found || 'nenhum') +
            ' · ' +
            r.reason,
        ),
      ) || 'Sem execuções.',
    );
  }
  function renderData(panel, s, out) {
    panel.querySelector('[data-step="mask"]').textContent = s.mask
      ? 'Campos ocultos · mostrar valores'
      : 'Campos visíveis · ocultar valores';
    out('rules', scenarios[s.scenario]);
    const body = panel.querySelector('tbody');
    body.replaceChildren();
    for (const [i, r] of s.rows.entries()) {
      const row = body.insertRow();
      for (const value of [
        r.customer_id,
        ...sensitive.map((k) => (s.mask ? 'Oculto' : r[k])),
        r.payment_status,
        r.order_count,
        'R$ ' + r.order_total,
        r.settled ? 'sim' : 'não',
        r.order_customer_id ?? '—',
        s.report ? s.report[i].join(', ') || 'válido' : 'aguarda validação',
      ])
        row.insertCell().textContent = value;
    }
    const passed = (report) => report.filter((errors) => !errors.length).length;
    out(
      'summary',
      s.rows.length +
        ' registros · ' +
        (s.replaced ? s.rows.length * sensitive.length : 0) +
        ' campos substituídos · ' +
        (s.mask ? s.rows.length * sensitive.length : 0) +
        ' ocultos na tela. ' +
        (s.report
          ? 'Válidos: ' +
            passed(s.report) +
            ' · inválidos: ' +
            (s.rows.length - passed(s.report)) +
            '. Cenários com exemplo válido neste lote: ' +
            (passed(s.report) ? 1 : 0) +
            '/3.'
          : 'Validação pendente.') +
        (s.previous
          ? ' Última versão validada antes da alteração: ' +
            passed(s.previous) +
            ' válidos de ' +
            s.previous.length +
            '.'
          : ''),
    );
  }
  function renderCheckout(panel, s, out) {
    panel.querySelector('[data-step="strategy"]').textContent = s.stable
      ? 'Seletor por ID · usar texto do botão'
      : 'Seletor por texto · usar identificador estável';
    const button = panel.querySelector('[data-testid="confirm-order"]');
    button.textContent = captions[s.version - 1];
    out('order', 'Kit de cadernos · 1 unidade · R$ 40 fictícios · pedido ' + s.order + '.');
    out(
      'strategy',
      'Layout v' +
        s.version +
        ' · busca por ' +
        (s.stable ? 'identificador confirm-order' : 'texto “Finalizar compra”') +
        ' · regra de conclusão ' +
        (s.defect ? 'com defeito simulado' : 'funcional') +
        '.',
    );
    out(
      'summary',
      lines(
        ['aprovado', 'falha de localização', 'falha de comportamento'].map(
          (result) => result + ': ' + s.history.filter((r) => r.result === result).length,
        ),
      ) +
        '\nAlterações na automação: ' +
        s.changes +
        '.',
    );
    out(
      'history',
      lines(
        s.history.map(
          (r, i) =>
            i +
            1 +
            '. Layout v' +
            r.version +
            ' · ' +
            (r.stable ? 'ID' : 'texto') +
            ' · ' +
            r.result,
        ),
      ) || 'Sem execuções.',
    );
  }
  for (const panel of document.querySelectorAll('[data-quality]')) {
    const kind = panel.dataset.quality;
    const initial = { flaky, data: dataLab, checkout }[kind];
    let state = initial();
    const out = (key, value) => {
      panel.querySelector('[data-result="' + key + '"]').textContent = value;
    };
    function render() {
      if (kind === 'flaky') renderFlaky(state, out);
      else if (kind === 'data') {
        renderData(panel, state, out);
        for (const btn of panel.querySelectorAll('[data-step]')) {
          const k = btn.dataset.step;
          btn.disabled =
            !['reset', 'generate'].includes(k) &&
            (!state.rows.length ||
              (k === 'error' && state.broken) ||
              (k === 'replace' && state.replaced));
        }
      } else renderCheckout(panel, state, out);
    }
    panel.addEventListener('change', ({ target }) => {
      if (kind === 'flaky') {
        state[target.name] = target.checked;
        state.index = 0;
      }
      if (kind === 'data') state = dataLab(target.value);
      render();
    });
    panel.addEventListener('click', ({ target }) => {
      const button = target.closest('button');
      if (!button || button.disabled) return;
      const action = button.dataset.step;
      if (action === 'reset') {
        state = initial();
        panel.querySelectorAll('input').forEach((el) => {
          el.checked = false;
        });
        panel.querySelectorAll('select').forEach((el) => {
          el.selectedIndex = 0;
        });
      } else if (kind === 'flaky') runFlaky(state, action === 'batch');
      else if (kind === 'data') dataAction(state, action);
      else if (action === 'test') {
        const scope = panel.querySelector('[data-checkout]');
        const match = state.stable
          ? scope.querySelector('[data-testid="confirm-order"]')
          : [...scope.querySelectorAll('button')].find((b) => b.textContent === captions[0]);
        testCheckout(state, match);
      } else if (action === 'layout') state.version = 3 - state.version;
      else if (action === 'strategy') {
        state.stable = !state.stable;
        state.changes++;
      } else if (action === 'defect') state.defect = !state.defect;
      else if (button.dataset.testid === 'confirm-order') submit(state);
      render();
    });
    render();
  }
})();
