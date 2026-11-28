// Modelos educativos em memória. O mesmo código alimenta a página e os testes.
(() => {
  const sum = (values) => values.reduce((total, value) => total + value, 0);
  const clone = (value) => structuredClone(value);

  const instances = ['pico', 'normal', 'pico', 'normal'];
  // Cada posição representa pedidos destinados a uma das quatro instâncias.
  const services = [
    { name: 'Portal empresarial', requests: [20, 20, 10, 10] },
    { name: 'API de atendimento', requests: [30, 0, 20, 0] },
    { name: 'Plataforma de documentos', requests: [0, 15, 0, 15] },
  ];
  const gatewayInitial = () => ({
    versions: instances.map(() => 1),
    phase: 'Inicial',
    check: 'Pendente',
  });
  function gatewayMetrics(versions) {
    const affected = instances.map((profile, i) => versions[i] === 2 && profile === 'pico');
    const rows = services.map(({ name, requests }) => {
      const total = sum(requests);
      const failed = sum(requests.filter((_, i) => affected[i]));
      const status = failed === total ? 'indisponível' : failed ? 'degradado' : 'operacional';
      return { name, requests, total, failed, status };
    });
    const failed = sum(rows.map((r) => r.failed));
    return {
      rows,
      failed,
      served: sum(rows.map((r) => r.total)) - failed,
      affected: affected.filter(Boolean).length,
      impacted: rows.filter((r) => r.failed).length,
      coverage: (versions.filter((v) => v === 2).length * 100) / versions.length,
    };
  }
  function gatewayAction(s, action) {
    if (action === 'inspect')
      return 'Serviços inspecionados. Os pedidos de cada serviço estão distribuídos pelas instâncias indicadas abaixo.';
    if (action === 'rollback' && s.versions.includes(2) && s.phase !== 'Em reversão') {
      s.phase = 'Em reversão';
      return 'Reversão iniciada. O efeito anterior persiste até concluir a recuperação simulada.';
    }
    if (action === 'recover' && s.phase === 'Em reversão') {
      Object.assign(s, gatewayInitial(), {
        phase: 'Recuperado',
        check: 'Versão estável restaurada',
      });
      return 'Versão v1 restaurada. A reversão do gateway não recupera dados perdidos.';
    }
    if (s.phase === 'Em reversão') return 'Conclua a recuperação antes de iniciar outra mudança.';
    if ((action === 'global' || action === 'pilot') && !s.versions.includes(2)) {
      s.versions = instances.map((_, i) => (action === 'global' || i === 0 ? 2 : 1));
      s.phase = action === 'global' ? 'Global' : 'Piloto';
      s.check = 'Pendente';
      return 'Implantação ' + s.phase.toLowerCase() + ' aplicada.';
    }
    if (action === 'check' && s.versions.includes(2)) {
      s.check = gatewayMetrics(s.versions).failed ? 'Falhas detectadas' : 'Aprovada';
      return s.check + '. A verificação mede o impacto e preserva as versões ativas.';
    }
    if (action === 'expand' && s.phase === 'Piloto') {
      if (s.check !== 'Aprovada')
        return 'Expansão bloqueada. O grupo piloto precisa passar na verificação.';
      s.versions.fill(2);
      s.phase = 'Global';
      s.check = 'Pendente';
      return 'Versão candidata expandida.';
    }
    return 'Ação indisponível para a etapa atual.';
  }
  function gatewayView(s) {
    const m = gatewayMetrics(s.versions);
    const status =
      m.failed === 0
        ? 'Gateway operacional'
        : m.served
          ? 'Gateway degradado'
          : 'Gateway indisponível';
    const summary =
      status +
      ' · ' +
      m.served +
      ' pedidos atendidos · ' +
      m.failed +
      ' com falha · ' +
      m.impacted +
      ' serviços afetados';
    function strategy(label, versions) {
      const x = gatewayMetrics(versions);
      return (
        label +
        ' · cobertura ' +
        x.coverage +
        '% · ' +
        x.affected +
        ' instâncias afetadas · ' +
        x.impacted +
        ' serviços impactados · ' +
        x.served +
        ' atendidos / ' +
        x.failed +
        ' com falha.'
      );
    }
    return {
      summary,
      details:
        'Gateway · ' +
        s.phase +
        ' · cobertura ' +
        m.coverage +
        '% · verificação: ' +
        s.check +
        '\n' +
        s.versions.map((v, i) => 'G' + (i + 1) + ' v' + v + ' (' + instances[i] + ')').join(' · ') +
        '\n' +
        m.rows
          .map(
            (r) =>
              r.name +
              ' · ' +
              r.status +
              ' · ' +
              (r.total - r.failed) +
              '/' +
              r.total +
              ' atendidos · ' +
              r.requests
                .map((n, i) => (n ? 'G' + (i + 1) + ' × ' + n : ''))
                .filter(Boolean)
                .join(', '),
          )
          .join('\n'),
      comparison: [
        strategy(
          'Base',
          instances.map(() => 1),
        ),
        strategy(
          'Global',
          instances.map(() => 2),
        ),
        strategy(
          'Piloto',
          instances.map((_, i) => (i === 0 ? 2 : 1)),
        ),
        strategy('Atual', s.versions),
      ].join('\n'),
      disabled: {
        global: s.versions.includes(2),
        pilot: s.versions.includes(2),
        check: !s.versions.includes(2) || s.phase === 'Em reversão',
        expand: s.phase !== 'Piloto',
        rollback: !s.versions.includes(2) || s.phase === 'Em reversão',
        recover: s.phase !== 'Em reversão',
      },
    };
  }

  const records = [
    { id: 'L1', version: 3, value: 'Separado', intact: true },
    { id: 'L2', version: 2, value: 'Conferido', intact: true },
    { id: 'L3', version: 1, value: 'Expedido', intact: true },
  ];
  function compare(primary, replica) {
    return primary.map((p) => {
      const copies = replica.filter((r) => r.id === p.id);
      const r = copies[0];
      let result = 'íntegro';
      if (!r) result = 'ausente';
      else if (copies.length !== 1) result = 'ID repetido';
      else if (r.version !== p.version) result = 'versão incompatível';
      else if (!r.intact || r.value !== p.value) result = 'conteúdo divergente';
      return { primary: p, replica: r, result };
    });
  }
  function validCopy(primary, replica) {
    return (
      primary.length === replica.length &&
      compare(primary, replica).every((r) => r.result === 'íntegro')
    );
  }
  function syncInitial() {
    return {
      primary: clone(records),
      replica: clone(records),
      backup: clone(records),
      guard: false,
      rejected: 0,
      previous: null,
    };
  }
  function syncAction(s, action) {
    if (action === 'guard') {
      s.guard = true;
      return 'Validação antecipada ativa para as próximas sincronizações.';
    }
    if (action === 'inspect') return 'Comparação concluída por ID, versão, integridade e conteúdo.';
    if (action === 'restore' && !validCopy(s.primary, s.backup))
      return 'Restauração bloqueada. A cópia preservada falhou na verificação.';
    if (!['sync', 'fault', 'restore'].includes(action)) return 'Ação indisponível.';
    if (
      action === 'sync' &&
      s.replica.some((r) => s.primary.some((p) => p.id === r.id && r.version > p.version))
    ) {
      s.rejected++;
      return 'Sincronização bloqueada. A réplica contém uma versão mais recente. Compare as bases antes de restaurar.';
    }
    const proposed = clone(action === 'restore' ? s.backup : s.primary);
    if (action === 'fault') {
      proposed.pop();
      proposed[1].version--;
      proposed[1].value = 'Em separação';
      proposed[1].intact = false;
    }
    if (s.guard && !validCopy(s.primary, proposed)) {
      s.rejected++;
      return 'Sincronização rejeitada antes da gravação. A réplica conserva seu estado anterior.';
    }
    const before = compare(s.primary, s.replica);
    s.previous = syncCounts(before);
    s.replica = proposed;
    if (action === 'restore') {
      const restored = before.filter((r) => r.result !== 'íntegro').map((r) => r.primary.id);
      return (
        'Cópia verificada restaurada. Registros recuperados: ' +
        (restored.join(', ') || 'nenhuma divergência anterior') +
        '.'
      );
    }
    return action === 'fault'
      ? 'Lote defeituoso aplicado à réplica. A cópia preservada continua disponível.'
      : 'Sincronização concluída a partir das versões do principal.';
  }
  function syncCounts(rows) {
    const ok = rows.filter((r) => r.result === 'íntegro').length;
    const missing = rows.filter((r) => r.result === 'ausente').length;
    return (
      'Íntegros: ' +
      ok +
      ' · divergentes: ' +
      (rows.length - ok - missing) +
      ' · ausentes: ' +
      missing
    );
  }
  function syncView(s) {
    const rows = compare(s.primary, s.replica),
      valid = validCopy(s.primary, s.replica);
    const describe = (r) =>
      'v' +
      r.version +
      ' ' +
      r.value +
      ' (' +
      (r.intact ? 'íntegro' : 'integridade comprometida') +
      ')';
    return {
      summary:
        (valid
          ? 'Réplica consistente. Expedição disponível. '
          : 'Réplica inconsistente. Expedição suspensa. ') + syncCounts(rows),
      details:
        rows
          .map(
            ({ primary: p, replica: r, result }) =>
              p.id +
              ' · principal ' +
              describe(p) +
              ' · réplica ' +
              (r ? describe(r) : 'ausente') +
              ' · ' +
              result,
          )
          .join('\n') +
        '\nCópia preservada · ' +
        s.backup.map((r) => r.id + ' v' + r.version).join(', '),
      comparison:
        'Antes da última gravação · ' +
        (s.previous || syncCounts(compare(s.primary, s.backup))) +
        '\nAtual · ' +
        syncCounts(rows) +
        '\nValidação antecipada ' +
        (s.guard ? 'ativa' : 'desativada') +
        ' · operações rejeitadas: ' +
        s.rejected,
      disabled: { guard: s.guard },
    };
  }

  const destinations = { pedidos: 'A', cadastros: 'B', documentos: 'C' };
  const configs = {
    inicial: { pedidos: 'A', cadastros: 'B', documentos: 'C' },
    defeituosa: { pedidos: 'A', cadastros: 'A', documentos: 'C' },
    revisada: { pedidos: 'A', cadastros: 'B-reserva', documentos: 'C' },
  };
  const endpoints = { A: 'A', B: 'B', 'B-reserva': 'B', C: 'C' };
  function routeTests(config) {
    return Object.entries(destinations).map(([key, expected]) => ({
      key,
      expected,
      via: configs[config][key],
      pass: endpoints[configs[config][key]] === expected,
    }));
  }
  const passCount = (config) => routeTests(config).filter((r) => r.pass).length;
  const routesInitial = () => ({
    active: 'inicial',
    candidate: 'defeituosa',
    rollback: null,
    previous: 'inicial',
    guard: false,
    check: 'Pendente',
  });
  function routesAction(s, action) {
    if (action === 'guard') {
      s.guard = true;
      return 'Verificação pré-implantação ativa.';
    }
    if (action === 'inspect') {
      s.check = passCount(s.active) + ' de 3 testes aprovados na configuração ' + s.active;
      return s.check + '.';
    }
    if (action === 'rollback') {
      if (!s.rollback || passCount(s.rollback) !== 3)
        return 'Nenhuma mudança com versão válida disponível para reversão.';
      s.previous = s.active;
      s.active = s.rollback;
      s.rollback = null;
      s.check = 'Configuração restaurada e verificada';
      return 'Reversão concluída para a versão ' + s.active + '.';
    }
    if (!['good', 'bad'].includes(action)) return 'Ação indisponível.';
    s.candidate = action === 'good' ? 'revisada' : 'defeituosa';
    const passed = passCount(s.candidate);
    if (s.guard || action === 'good') {
      s.check = 'Candidata ' + s.candidate + ' · ' + passed + '/3 testes aprovados';
      if (passed !== 3) return 'Candidata rejeitada. A configuração ativa foi preservada.';
    } else s.check = 'Publicação sem verificação antecipada';
    if (s.active === s.candidate) return 'Essa versão já está ativa.';
    if (passCount(s.active) === 3) s.rollback = s.active;
    s.previous = s.active;
    s.active = s.candidate;
    return 'Configuração ' + s.active + ' publicada.';
  }
  function routesView(s) {
    const rows = routeTests(s.active),
      passed = passCount(s.active);
    return {
      summary: passed + ' de 3 serviços alcançáveis · ' + (3 - passed) + ' indisponíveis.',
      details:
        'Clientes → gateway → destino lógico → serviço\n' +
        rows
          .map(
            (r) =>
              r.key +
              ' · esperado ' +
              r.expected +
              ' · regra ativa ' +
              r.via +
              ' · candidata ' +
              configs[s.candidate][r.key] +
              ' · ' +
              (r.pass ? 'alcançável' : 'destino incorreto'),
          )
          .join('\n'),
      comparison:
        'Anterior · ' +
        s.previous +
        ' (' +
        passCount(s.previous) +
        '/3)\nAtiva · ' +
        s.active +
        ' (' +
        passed +
        '/3)\nCandidata · ' +
        s.candidate +
        '\nRegras alteradas desde a versão anterior · ' +
        (rows
          .filter((r) => configs[s.previous][r.key] !== r.via)
          .map((r) => r.key)
          .join(', ') || 'nenhuma') +
        '\nVerificação prévia ' +
        (s.guard ? 'ativa' : 'desativada') +
        ' · ' +
        s.check,
      disabled: { guard: s.guard, rollback: !s.rollback },
    };
  }

  const profiles = {
    recepcao: { name: 'Recepção', capacity: 32, zones: ['entrada', 'foyer'] },
    auditorio: { name: 'Auditório', capacity: 32, zones: ['sala', 'foyer'] },
    foyer: { name: 'Foyer', capacity: 28, zones: ['foyer'] },
  };
  const wifiInitial = () => ({
    points: ['recepcao', 'auditorio'],
    groups: [
      { zone: 'entrada', count: 8, point: 'recepcao' },
      { zone: 'sala', count: 6, point: 'auditorio' },
      { zone: 'foyer', count: 4, point: 'recepcao' },
    ],
    previous: null,
  });
  function wifiMetrics(s) {
    const rows = s.points.map((id) => {
      const clients = sum(s.groups.filter((g) => g.point === id).map((g) => g.count));
      const demand = 2 * clients;
      const overlap = s.points.includes('foyer') && id !== 'auditorio' ? 4 : 0;
      const capacity = Math.max(0, profiles[id].capacity - overlap);
      const used = Math.min(demand, capacity);
      return {
        id,
        clients,
        demand,
        capacity,
        used,
        missing: demand - used,
        partial: demand > capacity ? clients : 0,
        perClient: clients ? used / clients : 0,
      };
    });
    const total = (key) => sum(rows.map((r) => r[key]));
    return {
      rows,
      clients: total('clients'),
      demand: total('demand'),
      capacity: total('capacity'),
      missing: total('missing'),
      partial: total('partial'),
      saturated: rows.filter((r) => r.missing > 0).length,
    };
  }
  function wifiSummary(m) {
    return (
      m.clients -
      m.partial +
      ' plenamente atendidos · ' +
      m.partial +
      ' parcialmente atendidos · demanda ' +
      m.demand +
      ' / capacidade ' +
      m.capacity +
      ' · déficit ' +
      m.missing +
      ' · pontos saturados: ' +
      m.saturated
    );
  }
  function wifiAction(s, action, dest) {
    const group = s.groups.find((g) => g.zone === 'foyer');
    if (action === 'inspect')
      return 'Carga calculada por ponto, conforme as associações dos participantes.';
    if (action === 'add' && group.count >= 84)
      return 'O foyer atingiu o limite fictício de 84 participantes.';
    if (
      action === 'move' &&
      (!s.points.includes(dest) || !profiles[dest].zones.includes(group.zone))
    )
      return 'Destino indisponível para a cobertura do grupo.';
    if (action === 'move' && group.point === dest) return 'O grupo já está associado a esse ponto.';
    if (action === 'extend' && s.points.includes('foyer'))
      return 'O ponto adicional já está instalado.';
    if (!['add', 'move', 'extend'].includes(action)) return 'Ação indisponível.';
    s.previous = wifiSummary(wifiMetrics(s));
    if (action === 'add') {
      group.count += 8;
      return 'Oito participantes adicionados ao grupo do foyer.';
    }
    if (action === 'move') {
      group.point = dest;
      return 'Grupo do foyer transferido para ' + profiles[dest].name + '.';
    }
    s.points.push('foyer');
    return 'Novo ponto instalado. A sobreposição com a recepção reduz em 4 unidades a capacidade útil de cada um. A associação dos clientes permanece igual.';
  }
  function wifiView(s) {
    const m = wifiMetrics(s);
    const summary = wifiSummary(m);
    return {
      summary,
      details:
        m.rows
          .map(
            (r) =>
              profiles[r.id].name +
              ' · cobertura ' +
              profiles[r.id].zones.join(' / ') +
              ' · ' +
              r.clients +
              ' clientes · demanda ' +
              r.demand +
              ' / capacidade ' +
              r.capacity +
              ' · utilização ' +
              Math.round((100 * r.used) / r.capacity) +
              '% · déficit ' +
              r.missing +
              ' · ' +
              r.perClient.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) +
              ' unidades por cliente',
          )
          .join('\n') +
        '\nCapacidades fictícias. Interferência, cobertura física e overhead de protocolo são simplificados.',
      comparison: 'Antes · ' + (s.previous || summary) + '\nAtual · ' + summary,
      disabled: {
        extend: s.points.includes('foyer'),
        add: s.groups.find((g) => g.zone === 'foyer').count >= 84,
      },
    };
  }

  const models = [
    { initial: gatewayInitial, act: gatewayAction, view: gatewayView },
    { initial: syncInitial, act: syncAction, view: syncView },
    { initial: routesInitial, act: routesAction, view: routesView },
    { initial: wifiInitial, act: wifiAction, view: wifiView },
  ];
  function bind(panel) {
    const model = models[panel.dataset.network];
    let state = model.initial(),
      events = [];
    const field = (name) => panel.querySelector('[data-result="' + name + '"]');
    function render(message) {
      const view = model.view(state);
      field('status').textContent = message + ' ' + view.summary;
      field('details').textContent = view.details;
      field('comparison').textContent = view.comparison;
      field('history').textContent = events.join('\n') || 'Nenhuma ação registrada.';
      for (const button of panel.querySelectorAll('[data-step]'))
        button.disabled = Boolean(view.disabled[button.dataset.step]);
    }
    panel.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-step]');
      if (!button || button.disabled) return;
      const action = button.dataset.step;
      const dest = panel.querySelector('[name="destination"]');
      if (action === 'reset') {
        state = model.initial();
        events = [];
        if (dest) dest.value = 'auditorio';
        render('Cenário reiniciado.');
        return;
      }
      const message = model.act(state, action, dest?.value);
      events = [...events, message + ' ' + model.view(state).summary].slice(-6);
      render(message);
    });
    render('Cenário inicial.');
  }
  if (typeof module !== 'undefined' && module.exports)
    module.exports = { models, gatewayMetrics, compare, validCopy, routeTests, wifiMetrics, bind };
  if (typeof document !== 'undefined') document.querySelectorAll('[data-network]').forEach(bind);
})();
