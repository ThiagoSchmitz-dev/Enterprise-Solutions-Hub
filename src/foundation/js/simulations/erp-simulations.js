(() => {
  const money = (cents) =>
    (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const sum = (values) => values.reduce((total, value) => total + value, 0);
  const clone = (value) => structuredClone(value);
  const lines = (entries) => entries.join('\n');

  // physical is the warehouse count. stock is the balance recorded in the active ERP.
  function operationInitial() {
    return {
      system: 'Atual',
      released: false,
      billing: true,
      checked: false,
      clients: { C1: 'Loja Norte', C2: 'Loja Sul' },
      products: [
        { id: 'CX', name: 'Caixa', physical: 12, stock: 12, listed: true, price: 1000 },
        { id: 'RL', name: 'Rolo', physical: 10, stock: 10, listed: true, price: 500 },
        { id: 'ET', name: 'Etiqueta', physical: 9, stock: 9, listed: true, price: 200 },
      ],
      orders: [
        { id: 'PV1', client: 'C1', product: 'CX', qty: 3 },
        { id: 'PV2', client: 'C2', product: 'RL', qty: 4 },
        { id: 'PV3', client: 'C1', product: 'ET', qty: 5 },
      ].map((o) => ({ ...o, status: 'Pendente', reason: '', reserved: 0, invoice: 0 })),
    };
  }
  const reserved = (s, id) => sum(s.orders.filter((o) => o.product === id).map((o) => o.reserved));
  function processOrder(s, o) {
    if (o.status === 'Concluído') return;
    const p = s.products.find((p) => p.id === o.product);
    let reason = '';
    if (!s.clients[o.client]) reason = 'Cliente ausente';
    else if (!p?.listed) reason = 'Produto ausente do cadastro ativo';
    else if (p.stock !== p.physical) reason = 'Saldo diverge da contagem física';
    else if (p.stock - reserved(s, p.id) + o.reserved < o.qty)
      reason = 'Estoque livre insuficiente';
    else {
      o.reserved = o.qty;
      if (!s.billing) reason = 'Faturamento inativo';
    }
    o.reason = reason;
    if (reason) {
      o.status = 'Bloqueado';
      return;
    }
    p.stock -= o.qty;
    p.physical -= o.qty;
    o.reserved = 0;
    o.invoice = o.qty * p.price;
    o.status = 'Concluído';
  }
  function readiness(s) {
    // Dry run on an isolated copy with one unit per SKU. Production reservations survive the probe.
    const trial = clone(s);
    const probes = trial.products.map((p) => ({
      client: 'C1',
      product: p.id,
      qty: 1,
      status: 'Pendente',
      reserved: 0,
      invoice: 0,
    }));
    trial.orders.push(...probes);
    for (const o of probes) processOrder(trial, o);
    return {
      'Catálogo ativo completo': s.products.every((p) => p.listed),
      'Saldos iguais à contagem física': s.products.every((p) => p.stock === p.physical),
      'Faturamento habilitado': s.billing,
      'Reservas dentro do saldo':
        s.products.every((p) => reserved(s, p.id) <= p.stock) &&
        s.orders.every(
          (o) => o.reserved === 0 || (o.reserved === o.qty && o.status === 'Bloqueado'),
        ),
      'Pedidos de teste faturados em cópia isolada': probes.every((o) => o.status === 'Concluído'),
    };
  }
  function operationSummary(s) {
    const count = (status) => s.orders.filter((o) => o.status === status).length;
    const held = sum(s.orders.map((o) => o.reserved));
    return (
      'Concluídos: ' +
      count('Concluído') +
      ' · bloqueados: ' +
      count('Bloqueado') +
      ' · pendentes: ' +
      count('Pendente') +
      ' · faturado: ' +
      money(sum(s.orders.map((o) => o.invoice))) +
      ' · livres: ' +
      (sum(s.products.map((p) => p.stock)) - held) +
      ' · reservadas: ' +
      held
    );
  }
  function operationAct(s, action) {
    if (action === 'activate') {
      if (s.system === 'Novo') return 'O novo ERP já está ativo.';
      if (s.orders.every((o) => o.status === 'Concluído'))
        return 'Turno concluído. Reinicie o cenário para comparar a implantação com os mesmos pedidos.';
      s.system = 'Novo';
      s.billing = false;
      s.products[1].stock = 0;
      s.products[2].listed = false;
      s.checked = false;
      return 'Novo ERP ativo em caráter provisório. A liberação operacional está pendente.';
    }
    if (action === 'process') {
      for (const o of s.orders) processOrder(s, o);
      return 'Ciclo de atendimento executado. Consulte o motivo em cada pedido.';
    }
    if (action === 'check' || action === 'release') {
      s.checked = true;
      const failed = Object.entries(readiness(s))
        .filter(([, v]) => !v)
        .map(([k]) => k);
      if (action === 'check')
        return 'Checklist executado. Critérios pendentes: ' + failed.length + '.';
      if (s.system !== 'Novo') return 'Ative o novo ERP antes de solicitar sua liberação.';
      if (failed.length) return 'Liberação bloqueada. ' + failed.join(' · ') + '.';
      s.released = true;
      return 'Entrada em operação validada. Execute a operação para atender os pedidos restantes.';
    }
    if (s.system !== 'Novo') return 'A correção se aplica ao novo ERP.';
    if (s.released)
      return 'O novo ERP já foi liberado. Reinicie o turno para comparar outro cenário.';
    if (action === 'catalog') s.products[2].listed = true;
    else if (action === 'balance') s.products[1].stock = s.products[1].physical;
    else if (action === 'billing') s.billing = true;
    else return 'Ação desconhecida.';
    s.checked = false;
    return 'Correção aplicada. Reavalie a prontidão e reprocesse os pedidos bloqueados.';
  }
  function operationView(s) {
    return [
      lines(
        s.orders.map(
          (o) =>
            o.id +
            ' · ' +
            s.clients[o.client] +
            ' · ' +
            o.qty +
            ' × ' +
            o.product +
            ' · ' +
            o.status +
            (o.reason ? ' (' + o.reason + ' na última tentativa)' : '') +
            ' · reserva ' +
            o.reserved +
            ' · fatura ' +
            money(o.invoice),
        ),
      ),
      lines(
        s.products.map(
          (p) =>
            p.id +
            ' ' +
            p.name +
            ' · ' +
            money(p.price) +
            '/un. · ' +
            (p.listed ? 'cadastrado' : 'cadastro ausente') +
            ' · físico ' +
            p.physical +
            ' · saldo ERP ' +
            p.stock +
            ' · reservado ' +
            reserved(s, p.id) +
            ' · livre no ERP ' +
            (p.stock - reserved(s, p.id)),
        ),
      ),
      'ERP ' +
        s.system +
        ' · ' +
        (s.system === 'Atual' ? 'em operação' : s.released ? 'liberado' : 'provisório') +
        ' · faturamento ' +
        (s.billing ? 'ativo' : 'inativo') +
        '\n' +
        (s.checked
          ? lines(
              Object.entries(readiness(s)).map(
                ([k, v]) => k + ' · ' + (v ? 'aprovado' : 'pendente'),
              ),
            )
          : 'Execute o checklist para conferir a prontidão.'),
    ];
  }

  const specs = [
    {
      id: 'REQ-01',
      name: 'Cadastro de clientes',
      criterion: 'Recusar cadastro sem nome',
      owner: 'Atendimento',
      expected: false,
      observe: (d) => Boolean(d.customer.name?.trim()),
    },
    {
      id: 'REQ-02',
      name: 'Gestão de estoque',
      criterion: 'Saldo do relatório igual às 8 unidades contadas',
      owner: 'Estoque',
      expected: 8,
      observe: (d) => d.balance,
      fix: (d) => {
        d.balance = d.received - d.shipped;
      },
    },
    {
      id: 'REQ-03',
      name: 'Pedidos',
      criterion: 'Bloquear pedido de 10 unidades quando só há 8 disponíveis',
      owner: 'Vendas',
      expected: false,
      observe: (d) => !d.checkStock || d.requested <= d.received - d.shipped,
      fix: (d) => {
        d.checkStock = true;
      },
    },
    {
      id: 'REQ-04',
      name: 'Relatórios',
      criterion: 'Somar somente pedidos concluídos (30 unidades de valor)',
      owner: 'Controladoria',
      expected: 30,
      observe: (d) => sum(d.entries.filter((e) => e.done).map((e) => e.amount)),
    },
    {
      id: 'REQ-05',
      name: 'Permissões',
      criterion: 'Perfil de consulta sem permissão de escrita',
      owner: 'TI',
      expected: false,
      observe: (d) => d.readerRights.includes('escrever'),
    },
  ];
  function acceptanceInitial() {
    return {
      data: {
        customer: { name: '' },
        balance: 10,
        received: 12,
        shipped: 4,
        requested: 10,
        checkStock: false,
        entries: [
          { done: true, amount: 30 },
          { done: false, amount: 15 },
        ],
        readerRights: ['ler'],
      },
      requirements: specs.map((spec) => ({
        id: spec.id,
        owner: spec.id === 'REQ-04' ? '' : spec.owner,
        revision: 1,
        evidence: null,
      })),
      approved: false,
      inspected: false,
    };
  }
  function judgment(s, index) {
    const r = s.requirements[index],
      spec = specs[index],
      e = r.evidence;
    if (!e || e.id !== r.id || e.revision !== r.revision || e.actual !== spec.observe(s.data))
      return 'Pendente';
    if (e.actual !== spec.expected) return 'Reprovado';
    return r.owner ? 'Aprovado' : 'Pendente';
  }
  function acceptanceSummary(s) {
    const statuses = specs.map((_, i) => judgment(s, i));
    return (
      ['Aprovado', 'Reprovado', 'Pendente']
        .map((k) => k + ': ' + statuses.filter((v) => v === k).length)
        .join(' · ') +
      ' · evidências: ' +
      s.requirements.filter((r) => r.evidence).length +
      ' · entrega ' +
      (s.approved ? 'aceita' : 'em análise')
    );
  }
  function acceptanceAct(s, action, choice) {
    if (action === 'inspect') {
      s.inspected = true;
      return 'Requisitos, responsáveis e critérios de aceite examinados.';
    }
    if (action === 'test') {
      s.requirements.forEach((r, i) => {
        r.evidence = { id: r.id, revision: r.revision, actual: specs[i].observe(s.data) };
      });
      return 'Validação executada. Cada evidência registra requisito, revisão e valor observado.';
    }
    if (action === 'approve') {
      const issues = s.requirements.filter((_, i) => judgment(s, i) !== 'Aprovado');
      if (issues.length)
        return 'Aceite bloqueado. Revise ' + issues.map((r) => r.id).join(', ') + '.';
      s.approved = true;
      return 'Aceite registrado para a entrega fictícia.';
    }
    const i = s.requirements.findIndex((r) => r.id === choice.requirement);
    if (action !== 'fix' || i < 0) return 'Selecione um requisito válido.';
    const spec = specs[i],
      r = s.requirements[i];
    if (!r.owner) r.owner = spec.owner;
    else if (spec.observe(s.data) !== spec.expected && spec.fix) spec.fix(s.data);
    else return 'O requisito já está configurado. Execute a validação para coletar evidência.';
    r.revision++;
    r.evidence = null;
    s.approved = false;
    return r.id + ' corrigido. Execute novamente o teste desta revisão.';
  }
  const formatValue = (v) => (typeof v === 'boolean' ? (v ? 'sim' : 'não') : String(v));
  function acceptanceView(s) {
    return [
      lines(
        specs.map(
          (spec, i) =>
            spec.id +
            ' · ' +
            spec.name +
            ' · ' +
            spec.criterion +
            ' · responsável: ' +
            (s.requirements[i].owner || 'a definir') +
            ' · revisão ' +
            s.requirements[i].revision,
        ),
      ),
      lines(
        s.requirements.map(
          (r, i) =>
            r.id +
            ' · ' +
            judgment(s, i) +
            ' · ' +
            (r.evidence
              ? 'teste v' +
                r.evidence.revision +
                ' · esperado ' +
                formatValue(specs[i].expected) +
                ' / observado ' +
                formatValue(r.evidence.actual)
              : 'sem evidência desta revisão'),
        ),
      ),
      (s.inspected ? 'Entrega examinada. ' : '') +
        'Os cinco requisitos foram declarados entregues. O aceite depende dos resultados observados e de responsáveis definidos.',
    ];
  }

  const items = [
    {
      id: 'M01',
      code: 'MON-24',
      external: 'FAB-A24',
      name: 'Monitor 24 polegadas',
      category: 'Tela',
      unit: 'un.',
      price: 72000,
    },
    {
      id: 'M07',
      code: 'TEL-24',
      external: 'FAB-A24',
      name: 'Monitor 24 pol.',
      category: 'Tela',
      unit: 'un.',
      price: 75000,
    },
    {
      id: 'M12',
      code: 'VIS-24',
      external: 'FAB-A24',
      name: 'Monitor 24"',
      category: 'Tela',
      unit: 'un.',
      price: 72000,
    },
    {
      id: 'M15',
      code: 'MON-B24',
      external: 'FAB-B24',
      name: 'Monitor 24 polegadas',
      category: 'Tela',
      unit: 'un.',
      price: 89000,
    },
    {
      id: 'K02',
      code: 'TEC-2',
      external: 'FAB-K2',
      name: 'Teclado compacto',
      category: 'Periférico',
      unit: 'un.',
      price: 9400,
    },
  ];
  function masterInitial() {
    return {
      products: clone(items),
      stock: items.map((p, i) => ({
        lot: 'LT' + (i + 1),
        originalProduct: p.id,
        product: p.id,
        qty: [5, 3, 4, 2, 6][i],
      })),
      aliases: {},
      audited: false,
      matched: false,
    };
  }
  const active = (s) => s.products.filter((p) => !s.aliases[p.id]);
  const normalized = (name) =>
    name
      .toLowerCase()
      .replace(/polegadas|pol\.|"/g, '')
      .trim();
  function pair(a, b) {
    if (a.external && a.external === b.external) return 'identidade coincidente';
    if (normalized(a.name) === normalized(b.name)) return 'apenas nome semelhante';
    return 'sem correspondência';
  }
  function candidates(s) {
    const products = active(s),
      pairs = [];
    products.forEach((a, i) =>
      products.slice(i + 1).forEach((b) => {
        const kind = pair(a, b);
        if (kind !== 'sem correspondência') pairs.push({ a, b, kind });
      }),
    );
    return pairs;
  }
  function inspectPair(s, choice) {
    const products = active(s),
      a = products.find((p) => p.id === choice.canonical),
      b = products.find((p) => p.id === choice.source);
    if (!a || !b || a.id === b.id) return { reason: 'Selecione dois registros ativos diferentes.' };
    const kind = pair(a, b);
    const conflicts = ['category', 'unit', 'price'].filter((k) => a[k] !== b[k]);
    let reason = '';
    if (kind !== 'identidade coincidente') reason = 'A identidade do fabricante precisa coincidir.';
    else if (conflicts.includes('category') || conflicts.includes('unit'))
      reason = 'Categoria ou unidade incompatível.';
    else if (conflicts.includes('price') && !choice.price)
      reason = 'Confirme a adoção do preço canônico.';
    return { a, b, kind, reason };
  }
  function masterSummary(s) {
    const products = active(s),
      pairs = candidates(s);
    return (
      'Originais: ' +
      s.products.length +
      ' · ativos: ' +
      products.length +
      ' · identidades de fabricante: ' +
      new Set(products.map((p) => p.external)).size +
      ' · incorporados: ' +
      Object.keys(s.aliases).length +
      ' · pares com identidade coincidente: ' +
      pairs.filter((p) => p.kind === 'identidade coincidente').length +
      ' · lotes redirecionados: ' +
      s.stock.filter((lot) => lot.product !== lot.originalProduct).length +
      ' · unidades em estoque: ' +
      sum(s.stock.map((l) => l.qty))
    );
  }
  function masterAct(s, action, choice) {
    if (action === 'audit') {
      s.audited = true;
      return 'Auditoria executada sobre os cadastros ativos.';
    }
    if (action === 'match') {
      s.matched = true;
      return 'Correspondências recalculadas por identidade e descrição normalizada.';
    }
    const { a, b, kind, reason } = inspectPair(s, choice);
    if (action === 'inspect')
      return a ? 'Comparação entre ' + a.id + ' e ' + b.id + ' · ' + kind + '.' : reason;
    if (reason) return 'Consolidação bloqueada. ' + reason;
    if (action === 'check') return 'Consolidação permitida. ' + a.id + ' será o cadastro canônico.';
    if (action !== 'merge') return 'Ação desconhecida.';
    for (const lot of s.stock) if (lot.product === b.id) lot.product = a.id;
    for (const id of Object.keys(s.aliases)) if (s.aliases[id] === b.id) s.aliases[id] = a.id;
    s.aliases[b.id] = a.id;
    return (
      b.id +
      ' incorporado a ' +
      a.id +
      '. Preço canônico ' +
      money(a.price) +
      '. Cadastro de origem preservado no histórico.'
    );
  }
  function masterView(s, choice) {
    const lots = (id) =>
      s.stock
        .filter((l) => l.product === id)
        .map((l) => l.lot + ' × ' + l.qty)
        .join(', ') || 'nenhum';
    const pairs = candidates(s),
      review = new Set(pairs.flatMap(({ a, b }) => [a.id, b.id]));
    const { a, b, reason, kind } = inspectPair(s, choice);
    const fields = [
      ['code', 'Código'],
      ['external', 'Fabricante / modelo'],
      ['name', 'Descrição'],
      ['category', 'Categoria'],
      ['unit', 'Unidade'],
      ['price', 'Preço'],
    ];
    const detail = a
      ? lines(
          fields.map(([k, label]) => {
            const value = (p) => (k === 'price' ? money(p.price) : p[k]);
            return (
              label +
              ' · ' +
              value(a) +
              ' / ' +
              value(b) +
              ' · ' +
              (a[k] === b[k] ? 'coincide' : 'diverge')
            );
          }),
        )
      : reason;
    return [
      lines(
        s.products.map(
          (p) =>
            p.id +
            ' · ' +
            p.name +
            ' · ' +
            p.code +
            ' · ' +
            p.external +
            ' · ' +
            p.category +
            ' · ' +
            money(p.price) +
            '/' +
            p.unit +
            ' · ' +
            (s.aliases[p.id] ? 'incorporado a ' + s.aliases[p.id] : 'ativo') +
            ' · lotes: ' +
            lots(p.id),
        ),
      ),
      (s.audited
        ? 'Revisar ' +
          review.size +
          ' registros · sem indício de duplicidade: ' +
          (active(s).length - review.size) +
          ' · pares com divergência de preço e mesma identidade: ' +
          pairs.filter(({ a, b, kind }) => kind === 'identidade coincidente' && a.price !== b.price)
            .length
        : 'Execute a auditoria para conferir as pendências.') +
        (s.matched
          ? '\n' +
            (lines(pairs.map(({ a, b, kind }) => a.id + ' / ' + b.id + ' · ' + kind)) ||
              'Nenhum par candidato.')
          : ''),
      detail +
        (a
          ? '\n' +
            kind +
            ' · ' +
            (reason || 'consolidação permitida') +
            '\nLotes ' +
            a.id +
            ': ' +
            lots(a.id) +
            ' / ' +
            b.id +
            ': ' +
            lots(b.id)
          : ''),
    ];
  }

  const labs = [
    {
      initial: operationInitial,
      act: operationAct,
      summary: operationSummary,
      view: operationView,
    },
    {
      initial: acceptanceInitial,
      act: acceptanceAct,
      summary: acceptanceSummary,
      view: acceptanceView,
    },
    { initial: masterInitial, act: masterAct, summary: masterSummary, view: masterView },
  ];
  function bind(panel) {
    const index = Number(panel.dataset.erp),
      lab = labs[index],
      status = panel.querySelector('[role="status"]');
    let state, baseline, history;
    function options(name, records, preferred) {
      const select = panel.querySelector('[name="' + name + '"]');
      const value = preferred || select.value;
      select.replaceChildren(...records.map((r) => new Option(r.id + ' · ' + r.name, r.id)));
      if (records.some((r) => r.id === value)) select.value = value;
    }
    function refreshProducts(reset = false) {
      const products = active(state);
      options('canonical', products, reset ? products[0].id : undefined);
      options('source', products, reset ? products[1]?.id : undefined);
      const canonical = panel.querySelector('[name="canonical"]'),
        source = panel.querySelector('[name="source"]');
      if (source.value === canonical.value)
        source.value = products.find((p) => p.id !== canonical.value)?.id || '';
      panel.querySelector('[name="price"]').checked = false;
    }
    function choice() {
      return Object.fromEntries(
        Array.from(panel.querySelectorAll('select,input'), (el) => [
          el.name,
          el.type === 'checkbox' ? el.checked : el.value,
        ]),
      );
    }
    function render(message) {
      status.textContent = message;
      const texts = [
        ...lab.view(state, choice()),
        'Inicial · ' + baseline + '\nAtual · ' + lab.summary(state),
        history.join('\n') || 'Nenhuma ação registrada.',
      ];
      for (const output of panel.querySelectorAll('[data-output]'))
        output.textContent = texts[Number(output.dataset.output)];
    }
    function reset() {
      state = lab.initial();
      baseline = lab.summary(state);
      history = [];
      if (index === 1) options('requirement', specs, specs[0].id);
      if (index === 2) refreshProducts(true);
      render('Cenário inicial.');
    }
    panel.addEventListener('change', (e) => {
      if (index === 2 && e.target.tagName === 'SELECT')
        panel.querySelector('[name="price"]').checked = false;
      render('Seleção atualizada.');
    });
    panel.addEventListener('click', (e) => {
      const action = e.target.closest('button[data-step]')?.dataset.step;
      if (!action) return;
      if (action === 'reset') {
        reset();
        return;
      }
      const count = index === 2 ? active(state).length : 0;
      const message = lab.act(state, action, choice());
      if (index === 2 && active(state).length !== count) refreshProducts();
      history.push(message);
      render(message);
    });
    reset();
  }
  if (typeof module !== 'undefined' && module.exports)
    module.exports = { labs, readiness, processOrder, inspectPair, judgment };
  if (typeof document !== 'undefined') document.querySelectorAll('[data-erp]').forEach(bind);
})();
