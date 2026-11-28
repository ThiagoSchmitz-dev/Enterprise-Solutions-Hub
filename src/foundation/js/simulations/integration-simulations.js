(() => {
  'use strict';

  const origin = {
    clients: { C1: { name: 'Loja Norte' }, C2: { name: 'Loja Sul' } },
    products: {
      P1: { name: 'Caderno', stock: 12, price: 1400 },
      P2: { name: 'Pasta', stock: 9, price: 850 },
    },
    orders: {
      V1: { client: 'C1', product: 'P1', qty: 2 },
      V2: { client: 'C2', product: 'P1', qty: 5 },
      V3: { client: 'C1', product: 'P2', qty: 4 },
    },
  };
  for (const table of Object.values(origin)) {
    Object.values(table).forEach(Object.freeze);
    Object.freeze(table);
  }
  Object.freeze(origin);
  const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const lines = (items) => items.join('\n');
  function migration() {
    return {
      target: { clients: {}, products: {}, orders: {} },
      migrated: false,
      checked: false,
      done: new Set(),
      reasons: {},
      history: [],
      before: null,
    };
  }
  function invalidOrder(target, order) {
    if (!target.clients[order.client]) return 'cliente ausente: ' + order.client;
    if (!target.products[order.product]) return 'produto ausente: ' + order.product;
    if (!Number.isSafeInteger(order.qty) || order.qty <= 0) return 'quantidade inválida';
    const product = target.products[order.product];
    if (
      !Number.isSafeInteger(product.stock) ||
      product.stock < 0 ||
      !Number.isSafeInteger(product.price) ||
      product.price < 0
    )
      return 'cadastro de produto inválido';
    return '';
  }
  function reconcile(target) {
    const rows = [];
    for (const [table, records] of Object.entries(origin)) {
      for (const [id, source] of Object.entries(records)) {
        const received = target[table][id],
          errors = [];
        if (!received) errors.push('registro ausente');
        else {
          for (const key of Object.keys(source)) {
            if (source[key] !== received[key])
              errors.push(
                (key === 'stock' ? 'estoque de abertura' : key) +
                  ' ' +
                  received[key] +
                  ' (origem ' +
                  source[key] +
                  ')',
              );
          }
          if (table === 'orders') {
            const reason = invalidOrder(target, received);
            if (reason) errors.push(reason);
          }
        }
        rows.push({ table, id, errors });
      }
    }
    return rows;
  }
  // O saldo migrado é a abertura. Baixas são movimentos separados, um por pedido.
  function available(s, product) {
    let remaining = s.target.products[product]?.stock ?? 0;
    for (const id of s.done) {
      const order = s.target.orders[id];
      if (order.product === product) remaining -= order.qty;
    }
    return remaining;
  }
  function erpAction(s, action) {
    if (action === 'migrate' && !s.migrated) {
      s.target = structuredClone(origin);
      delete s.target.products.P2;
      s.target.products.P1.stock = 3;
      s.migrated = true;
      s.history.push('Lote importado sem validação.');
    } else if (action === 'process' && s.migrated) {
      for (const [id, order] of Object.entries(s.target.orders)) {
        if (s.done.has(id)) continue;
        const reason =
          invalidOrder(s.target, order) ||
          (available(s, order.product) < order.qty ? 'estoque insuficiente' : '');
        if (reason) s.reasons[id] = reason;
        else {
          s.done.add(id);
          delete s.reasons[id];
        }
      }
      s.history.push(
        'Processamento concluído · ' +
          s.done.size +
          ' atendidos, ' +
          Object.keys(s.reasons).length +
          ' bloqueados.',
      );
    } else if (action === 'audit' && s.migrated) {
      s.checked = true;
      s.history.push('Conferência executada por ID e por referência.');
    } else if (action === 'repair' && s.checked) {
      const diff = reconcile(s.target).filter((r) => r.errors.length);
      if (!diff.length) return;
      s.before = { divergent: diff.length, done: s.done.size };
      for (const { table, id } of diff) {
        const source = origin[table][id],
          dest = s.target[table][id];
        if (!dest) s.target[table][id] = { ...source };
        else
          for (const key of Object.keys(source)) {
            if (dest[key] !== source[key]) dest[key] = source[key];
          }
      }
      for (const id of Object.keys(s.reasons)) s.reasons[id] = 'aguarda reprocessamento';
      s.history.push('Cadastros corrigidos e conferidos novamente. Baixas anteriores preservadas.');
    }
  }
  function erpView(s, ui) {
    const rows = s.checked ? reconcile(s.target) : [];
    const diff = rows.filter((r) => r.errors.length);
    const orders = Object.entries(s.target.orders);
    ui.enable('migrate', !s.migrated);
    ui.enable('process', s.migrated && s.done.size < orders.length);
    ui.enable('audit', s.migrated);
    ui.enable('repair', diff.length > 0);
    const catalog = (t) => [
      ...Object.entries(t.clients).map(([id, c]) => id + ' · ' + c.name),
      ...Object.entries(t.products).map(
        ([id, p]) =>
          id +
          ' · ' +
          p.name +
          ' · ' +
          money.format(p.price / 100) +
          ' · abertura ' +
          p.stock +
          (t === s.target ? ' · disponível ' + available(s, id) : ''),
      ),
    ];
    const orderLine = ([id, o]) => id + ' · ' + o.client + ' · ' + o.qty + ' × ' + o.product;
    ui.out('origin', lines([...catalog(origin), ...Object.entries(origin.orders).map(orderLine)]));
    ui.out('target', s.migrated ? lines(catalog(s.target)) : 'Aguardando migração.');
    ui.out(
      'orders',
      s.migrated
        ? lines(
            orders.map(
              (entry) =>
                orderLine(entry) +
                ' · ' +
                (s.done.has(entry[0])
                  ? 'processado'
                  : s.reasons[entry[0]] || 'aguarda processamento'),
            ),
          ) +
            '\nProcessados: ' +
            s.done.size +
            ' · pendentes: ' +
            (orders.length - s.done.size)
        : 'Nenhum pedido recebido.',
    );
    const before = s.before
      ? 'Antes da correção: ' +
        s.before.divergent +
        ' divergentes e ' +
        s.before.done +
        ' atendidos.\n'
      : '';
    ui.out(
      'audit',
      s.checked
        ? before +
            (rows.length - diff.length) +
            ' registros corretos de ' +
            rows.length +
            ' · ' +
            diff.length +
            ' divergentes.\n' +
            lines(diff.map((r) => r.id + ' · ' + r.errors.join(', ')))
        : 'Conferência ainda não executada.',
    );
  }

  function batch(number) {
    return Array.from({ length: 10 }, (_, index) => ({
      id: 'E' + number + '-' + String(index + 1).padStart(2, '0'),
      order: 'V' + ((number - 1) * 10 + index + 1),
      slot: index + 1,
      sent: false,
      received: false,
      failed: false,
      recovered: false,
      history: ['Gerado em vendas'],
    }));
  }
  function events() {
    return {
      items: batch(1),
      batches: 1,
      fault: false,
      monitor: false,
      investigated: false,
      ledger: new Set(),
      history: [],
      lastRecovered: 0,
    };
  }
  function deliver(s, e) {
    if (s.ledger.has(e.id)) return;
    e.sent = true;
    e.history.push('Enviado');
    if (s.fault && e.slot === 3) return;
    e.received = true;
    e.history.push('Recebido');
    if (s.fault && e.slot === 6) {
      e.failed = true;
      e.history.push('Erro no destino');
      return;
    }
    if (s.fault && e.slot === 9) {
      e.history.push('Aguarda processamento');
      return;
    }
    s.ledger.add(e.id);
    e.failed = false;
    e.history.push('Lançamento concluído');
  }
  function outstanding(s) {
    return s.items.filter((e) => e.sent && !s.ledger.has(e.id));
  }
  function eventStage(s, e) {
    if (s.ledger.has(e.id)) return 'processado';
    if (e.failed) return 'falhou no financeiro';
    if (e.received) return 'recebido · pendente no financeiro';
    return e.sent ? 'enviado · recebimento ausente' : 'aguarda envio';
  }
  function eventAction(s, action) {
    if (action === 'send' && s.items.some((e) => !e.sent)) {
      s.items.filter((e) => !e.sent).forEach((e) => deliver(s, e));
      s.history.push('Primeiro lote enviado.');
    } else if (action === 'fail' && !s.fault && s.items.every((e) => e.sent)) {
      s.fault = true;
      s.history.push(
        'Falha configurada para os próximos envios. A origem continua aceitando pedidos.',
      );
    } else if (action === 'batch' && s.items.every((e) => e.sent)) {
      const next = batch(++s.batches);
      s.items.push(...next);
      next.forEach((e) => deliver(s, e));
      s.history.push('Lote ' + s.batches + ' enviado.');
    } else if (action === 'monitor' && !s.monitor) {
      s.monitor = true;
      s.history.push(
        'Monitoramento ativado. Cada atualização confere os envios contra os lançamentos por ID.',
      );
    } else if (action === 'inspect' && s.monitor) {
      s.investigated = true;
      s.history.push(
        'Investigação · ' +
          (outstanding(s)
            .map((e) => e.id + ' (' + eventStage(s, e) + ')')
            .join(', ') || 'nenhuma divergência') +
          '.',
      );
    } else if (action === 'retry' && s.monitor && outstanding(s).length) {
      const queue = outstanding(s);
      s.fault = false;
      for (const e of queue) {
        e.history.push('Reprocessamento');
        deliver(s, e);
        e.recovered = s.ledger.has(e.id);
      }
      s.lastRecovered = queue.filter((e) => e.recovered).length;
      s.history.push('Serviço restaurado · ' + s.lastRecovered + ' lançamentos recuperados.');
    }
  }
  function eventsView(s, ui) {
    const sent = s.items.filter((e) => e.sent).length;
    const pending = outstanding(s);
    ui.enable('send', sent === 0);
    ui.enable('batch', sent > 0);
    ui.enable('fail', sent > 0 && !s.fault);
    ui.enable('monitor', !s.monitor);
    ui.enable('inspect', s.monitor);
    ui.enable('retry', s.monitor && pending.length > 0);
    ui.out(
      'pipeline',
      lines([
        'Gerados em vendas: ' + s.items.length,
        'Enviados: ' + sent,
        'Recebidos no financeiro: ' + s.items.filter((e) => e.received).length,
        'Processados: ' + s.ledger.size,
        'Em fila no destino: ' +
          s.items.filter((e) => e.received && !e.failed && !s.ledger.has(e.id)).length,
        'Falhas registradas pelo financeiro: ' + s.items.filter((e) => e.failed).length,
        'Recuperados: ' + s.items.filter((e) => e.recovered).length,
      ]),
    );
    ui.out(
      'monitor',
      s.monitor
        ? 'Ativo · ' + pending.length + ' envios sem lançamento após conferência por ID.'
        : 'Desativado · os contadores locais ainda não foram conciliados.',
    );
    ui.out(
      'investigation',
      s.investigated
        ? lines(pending.map((e) => e.id + ' · ' + eventStage(s, e))) ||
            'Todos os envios possuem lançamento.'
        : 'Ative o monitoramento e investigue os eventos.',
    );
    ui.out(
      'trace',
      lines(s.items.map((e) => e.order + ' / ' + e.id + ' · ' + e.history.join(' → '))),
    );
  }

  const requests = [
    { id: 'R1', amount: 80, receipt: true, eligible: true, approval: null },
    { id: 'R2', amount: 720, receipt: true, eligible: true, approval: 'aprovado' },
    { id: 'R3', amount: 140, receipt: false, eligible: true, approval: null },
    { id: 'R4', amount: 95, receipt: true, eligible: false, approval: null },
    { id: 'R5', amount: 630, receipt: true, eligible: true, approval: null },
  ];
  const stages = {
    register: ['Registro', 2, true],
    manager: ['Análise do gestor', 5, true],
    admin: ['Conferência administrativa', 4, true],
    manual: ['Transferência manual', 4, true],
    form: ['Preenchimento automático', 1, false],
    finance: ['Validação financeira', 6, true],
    policy: ['Validação de campos e política', 1, false],
    escalate: ['Análise de exceção pelo gestor', 8, true],
    authorize: ['Autorização registrada', 1, false],
  };
  const modes = { current: 'Tradicional', form: 'Preenchimento automático', run: 'Redesenhado' };
  function workflow() {
    return { runs: {}, active: null, designed: false, analyzed: false, history: [] };
  }
  function route(request, mode) {
    const path =
      mode === 'run'
        ? ['register', 'policy']
        : ['register', 'manager', 'admin', mode === 'current' ? 'manual' : 'form', 'finance'];
    let status = 'aprovada',
      reason = 'dentro da política';
    let approvals = mode === 'run' ? 0 : 1;
    if (!request.receipt) {
      status = 'pendente';
      reason = 'comprovante ausente';
    } else if (!request.eligible) {
      status = 'rejeitada';
      reason = 'categoria fora da política';
    } else if (request.amount > 500) {
      path.push('escalate');
      if (request.approval === 'aprovado') {
        approvals++;
        reason = 'parecer humano registrado';
      } else {
        status = 'pendente';
        reason = 'aguarda parecer humano';
      }
    }
    if (status === 'aprovada') path.push('authorize');
    return {
      request,
      path,
      status,
      reason,
      approvals,
      exception: status !== 'aprovada' || request.amount > 500,
    };
  }
  function summarize(results) {
    const minutes = {},
      summary = {
        minutes,
        total: 0,
        steps: 0,
        human: 0,
        manual: 0,
        approvals: 0,
        approved: 0,
        rejected: 0,
        pending: 0,
        exceptions: 0,
      };
    for (const row of results) {
      for (const key of row.path) {
        const [, time, human] = stages[key];
        minutes[key] = (minutes[key] || 0) + time;
        summary.total += time;
        summary.steps++;
        if (human) summary.human++;
        if (key === 'manual') summary.manual++;
      }
      summary.approvals += row.approvals;
      if (row.status === 'aprovada') summary.approved++;
      else if (row.status === 'rejeitada') summary.rejected++;
      else summary.pending++;
      if (row.exception) summary.exceptions++;
    }
    return summary;
  }
  function processAction(s, action) {
    if (action === 'design' && !s.designed) {
      s.designed = true;
      s.history.push(
        'Novo fluxo preparado. A política dispensa a primeira análise para despesas regulares. Acima de R$ 500, o parecer humano continua obrigatório.',
      );
    } else if (action === 'analyze' && s.active) {
      s.analyzed = true;
      s.history.push('Esforço somado por etapa no cenário ' + modes[s.active] + '.');
    } else if (Object.hasOwn(modes, action) && (action !== 'run' || s.designed)) {
      // Um resultado por solicitação e cenário. Alternar reabre a mesma execução.
      s.runs[action] ??= requests.map((r) => route(r, action));
      s.active = action;
      s.analyzed = false;
      s.history.push('Cenário selecionado · ' + modes[action] + '.');
    }
  }
  function processView(s, ui) {
    ui.enable('design', !s.designed);
    ui.enable('run', s.designed && s.active !== 'run');
    ui.enable('current', s.active !== 'current');
    ui.enable('form', s.active !== 'form');
    ui.enable('analyze', Boolean(s.active) && !s.analyzed);
    ui.out(
      'policy',
      'Exige comprovante e categoria elegível. Acima de R$ 500, exige parecer humano registrado. No fluxo tradicional, o gestor também faz a triagem inicial. Minutos de esforço por ocorrência:\n' +
        lines(Object.values(stages).map(([name, time]) => name + ' · ' + time + ' min')),
    );
    const results = s.runs[s.active];
    ui.out(
      'flow',
      results
        ? lines(
            results.map(
              (row) =>
                row.request.id +
                ' · ' +
                money.format(row.request.amount) +
                ' · ' +
                row.status +
                ' (' +
                row.reason +
                ')\n' +
                row.path.map((k) => stages[k][0]).join(' → '),
            ),
          )
        : 'Cinco solicitações aguardam a primeira execução.',
    );
    const sorted = s.analyzed
      ? Object.entries(summarize(results).minutes).sort((a, b) => b[1] - a[1])
      : [];
    ui.out(
      'bottleneck',
      s.analyzed
        ? lines(sorted.map(([key, time]) => stages[key][0] + ' · ' + time + ' min no lote'))
        : 'Execute um cenário e analise o tempo por etapa.',
    );
    ui.out(
      'comparison',
      lines(
        Object.entries(s.runs).map(([mode, rows]) => {
          const m = summarize(rows);
          return (
            modes[mode] +
            ' · ' +
            m.total +
            ' min · média ' +
            (m.total / rows.length).toLocaleString('pt-BR') +
            ' min/solicitação · ' +
            m.steps +
            ' etapas · ' +
            m.human +
            ' intervenções humanas · ' +
            m.manual +
            ' transferências manuais · ' +
            m.approvals +
            ' aprovações humanas registradas · ' +
            (m.approved + m.rejected) +
            ' concluídas (' +
            m.approved +
            ' aprovadas, ' +
            m.rejected +
            ' rejeitadas) · ' +
            m.pending +
            ' pendentes · ' +
            m.exceptions +
            ' exceções.'
          );
        }),
      ) || 'Execute os cenários para comparar o mesmo lote.',
    );
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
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
      requests,
    };
    return;
  }
  const labs = {
    erp: [migration, erpAction, erpView],
    events: [events, eventAction, eventsView],
    process: [workflow, processAction, processView],
  };
  for (const panel of document.querySelectorAll('[data-integration]')) {
    const [initial, act, view] = labs[panel.dataset.integration];
    let state = initial();
    const ui = {
      enable(key, on) {
        panel.querySelector('[data-command="' + key + '"]').disabled = !on;
      },
      out(key, text) {
        panel.querySelector('[data-result="' + key + '"]').textContent = text;
      },
    };
    function render() {
      view(state, ui);
      ui.out('status', state.history.at(-1) || 'Cenário inicial. Escolha uma ação.');
      ui.out('history', lines(state.history) || 'Nenhuma ação registrada.');
    }
    panel.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-command]');
      if (!button || button.disabled) return;
      if (button.dataset.command === 'reset') state = initial();
      else act(state, button.dataset.command);
      render();
    });
    render();
  }
})();
