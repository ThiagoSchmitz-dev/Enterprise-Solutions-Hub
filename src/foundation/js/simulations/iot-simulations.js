(() => {
  'use strict';
  // Identificadores abstratos. As arestas representam autorizações dirigidas.
  const assets = [
    ['S', 'Sensor ambiental', 'Medição', 'IoT', false, 'elevado'],
    ['C', 'Câmera', 'Monitoramento', 'IoT', true, 'moderado'],
    ['L', 'Iluminação', 'Controle local', 'IoT', false, 'moderado'],
    ['A', 'Servidor de aplicações', 'Aplicação', 'Serviços', true, 'moderado'],
    ['B', 'Banco empresarial', 'Dados', 'Dados', true, 'elevado'],
    ['T', 'Terminal administrativo', 'Gestão', 'Gestão', true, 'moderado'],
  ];
  const edges = [
    ['S', 'L', 'Ajuste ambiental'],
    ['T', 'C', 'Supervisão de câmeras'],
    ['T', 'A', 'Gestão de aplicações'],
    ['A', 'B', 'Consulta empresarial'],
    ['S', 'A', null],
    ['L', 'T', null],
    ['C', 'A', null],
  ];
  const network = () => ({
    known: new Set(assets.filter((a) => a[4]).map((a) => a[0])),
    segmented: false,
    incident: false,
    monitor: false,
    alerts: [],
    history: [],
  });
  function allowed(s) {
    return edges.filter((e) => !s.segmented || e[2]);
  }
  function paths(links) {
    const routes = new Map([['S', ['S']]]);
    for (const [id, path] of routes) {
      for (const [from, to] of links)
        if (from === id && !routes.has(to)) routes.set(to, [...path, to]);
    }
    routes.delete('S');
    return routes;
  }
  function networkAction(s, action) {
    let event;
    if (action === 'inventory') event = 'Inventário conferido.';
    if (action === 'register') {
      if (s.known.size === assets.length) return;
      assets.forEach((a) => s.known.add(a[0]));
      event = 'Cadastros pendentes registrados.';
    }
    if (action === 'incident' && !s.incident) {
      s.incident = true;
      event = 'Sensor marcado como comprometido no cenário.';
    }
    if (action === 'segment' && !s.segmented) {
      s.segmented = true;
      event = 'Comunicações excedentes entre segmentos removidas.';
    }
    if (action === 'review') event = 'Exposição recalculada pelas autorizações atuais.';
    if (action === 'monitor' && !s.monitor) {
      s.monitor = true;
      event = 'Monitoramento ativado.';
      if (s.incident) s.alerts.push('Condição presente na ativação: sensor em incidente.');
    }
    if (!event) return;
    if (s.monitor && ['incident', 'segment'].includes(action)) s.alerts.push(event);
    s.history.push(event);
  }
  function networkView(s, ui) {
    const links = allowed(s),
      current = paths(links),
      initial = paths(edges);
    const systems = (routes) =>
      assets.filter((a) => a[3] !== 'IoT' && routes.has(a[0])).map((a) => a[1]);
    ui.out(
      'inventory',
      assets
        .map(
          ([id, name, category, segment, , risk]) =>
            id +
            ' · ' +
            name +
            ' · ' +
            category +
            ' · ' +
            segment +
            ' · risco ' +
            risk +
            ' · ' +
            (s.known.has(id) ? 'inventariado' : 'cadastro pendente'),
        )
        .join('\n'),
    );
    ui.out(
      'rules',
      links
        .map(([from, to, job]) => from + ' → ' + to + ' · ' + (job || 'permissão excedente'))
        .join('\n'),
    );
    ui.out(
      'summary',
      assets.length +
        ' dispositivos · ' +
        s.known.size +
        ' inventariados · ' +
        (assets.length - s.known.size) +
        ' pendentes · ' +
        new Set(assets.map((a) => a[3])).size +
        ' segmentos · ' +
        assets.filter((a) => a[5] === 'elevado').length +
        ' de risco elevado. Regras: ' +
        edges.length +
        ' → ' +
        links.length +
        '. Funções essenciais preservadas: ' +
        links.filter((e) => e[2]).length +
        '/' +
        edges.filter((e) => e[2]).length +
        '.',
    );
    ui.out(
      'exposure',
      s.incident
        ? 'Origem marcada: sensor S. Sistemas empresariais potencialmente expostos: ' +
            systems(initial).length +
            ' na topologia inicial → ' +
            systems(current).length +
            ' agora. Segmentos alcançáveis: ' +
            [...new Set(assets.filter((a) => current.has(a[0])).map((a) => a[3]))].join(', ') +
            '. Caminhos autorizados: ' +
            [...current.values()].map((p) => p.join(' → ')).join('; ') +
            '. Apenas S está marcado como comprometido.'
        : 'Marque a condição hipotética do sensor para avaliar o alcance lógico.',
    );
    ui.out(
      'alerts',
      s.monitor
        ? s.alerts.join('\n') || 'Ativo · sem alertas registrados.'
        : 'Monitoramento desativado.',
    );
  }

  const units = ['A', 'B', 'C'];
  const cameras = units.flatMap((u) => [u + '1', u + '2']);
  const roles = {
    Operador: [['A', 'consulta']],
    Supervisor: [
      ['A', 'consulta'],
      ['B', 'consulta'],
    ],
    Administrador: units.map((u) => [u, 'gestão']),
    Auditor: units.map((u) => [u, 'auditoria']),
  };
  function accounts() {
    return Object.keys(roles).map((role, i) => ({
      id: 'U' + (i + 1),
      role,
      direct:
        i === 0
          ? units.flatMap((u) => [
              [u, 'consulta'],
              [u, 'gestão'],
            ])
          : [],
    }));
  }
  const access = () => ({ users: accounts(), marked: new Set(), history: [] });
  function grants(rules) {
    return new Set(
      rules.flatMap(([unit, action]) =>
        cameras.filter((c) => c.startsWith(unit)).map((c) => c + ' · ' + action),
      ),
    );
  }
  function rights(user) {
    const inherited = grants(roles[user.role]),
      direct = grants(user.direct);
    const actual = new Set([...inherited, ...direct]);
    const resources = new Set([...actual].map((key) => key.split(' · ')[0]));
    return {
      inherited,
      direct,
      actual,
      resources,
      extra: [...actual].filter((k) => !inherited.has(k)),
      missing: [...inherited].filter((k) => !actual.has(k)),
    };
  }
  function accessAction(s, action, id) {
    const u = s.users.find((u) => u.id === id);
    if (!u) return;
    if (action === 'evaluate') {
      if (s.marked.has(id)) return;
      s.marked.add(id);
      s.history.push('Exposição hipotética avaliada para ' + id + '.');
    }
    if (action === 'least' && u.direct.length) {
      u.direct = [];
      s.history.push(
        'Exceções diretas removidas de ' + id + '. O papel mantém as operações previstas.',
      );
    }
    if (action === 'review') {
      const extra = rights(u).extra.length;
      const previous = u.lastReview;
      s.history.push(
        id +
          ' · ' +
          u.role +
          ' · ' +
          extra +
          ' permissões excedentes. ' +
          (previous === undefined
            ? 'Primeira inspeção.'
            : extra === previous
              ? 'Sem alteração desde a inspeção anterior.'
              : 'Excedentes na inspeção anterior: ' + previous + '.'),
      );
      u.lastReview = extra;
    }
  }
  function accessView(s, ui, id) {
    const user = s.users.find((u) => u.id === id);
    if (!user) return;
    const r = rights(user),
      base = rights(accounts().find((u) => u.id === id));
    ui.out(
      'matrix',
      s.users
        .map(
          (u) =>
            u.id +
            ' · ' +
            u.role +
            ' · por papel: ' +
            roles[u.role].map((p) => p.join('/')).join(', ') +
            ' · diretas: ' +
            (u.direct.map((p) => p.join('/')).join(', ') || 'nenhuma'),
        )
        .join('\n'),
    );
    ui.out(
      'summary',
      s.users.length +
        ' usuários · ' +
        cameras.length +
        ' câmeras fictícias · ' +
        s.users.reduce((n, u) => n + rights(u).actual.size, 0) +
        ' permissões efetivas · ' +
        s.users.reduce((n, u) => n + rights(u).extra.length, 0) +
        ' excedentes.',
    );
    ui.out(
      'scope',
      user.id +
        ' · ' +
        user.role +
        '. Operações necessárias por unidade e função: ' +
        roles[user.role].map((p) => p.join('/')).join(', ') +
        '. Autorizações efetivas:\n' +
        [...r.actual].join('\n'),
    );
    ui.out(
      'impact',
      'Permissões: ' +
        base.actual.size +
        ' → ' +
        r.actual.size +
        ' · recursos acessíveis: ' +
        base.resources.size +
        ' → ' +
        r.resources.size +
        '. ' +
        (s.marked.has(id)
          ? 'Recursos potencialmente expostos na avaliação: ' + [...r.resources].join(', ') + '.'
          : 'Conta ainda não avaliada.') +
        ' Operações previstas atendidas: ' +
        (r.inherited.size - r.missing.length) +
        '/' +
        r.inherited.size +
        ' · faltantes: ' +
        r.missing.length +
        '.',
    );
  }

  function device(i, profile) {
    const ready = profile === 'Gerenciado';
    return {
      id: 'D' + String(i).padStart(2, '0'),
      type: ['Sensor', 'Câmera', 'Controlador'][(i - 1) % 3],
      group: units[(i - 1) % 3],
      provisioned: ready,
      standard: profile === 'De fábrica',
      individual: ready,
      updated: ready,
    };
  }
  function fleet() {
    return {
      devices: Array.from({ length: 12 }, (_, i) =>
        device(i + 1, ['De fábrica', 'Gerenciado', 'Parcial'][i % 3]),
      ),
      enforce: false,
      history: [],
    };
  }
  function gaps(d) {
    return [
      !d.provisioned && 'registrar provisionamento',
      d.standard && 'desativar configuração padrão',
      !d.individual && 'individualizar credencial',
      !d.updated && 'registrar atualização',
    ].filter(Boolean);
  }
  function audit(devices) {
    return {
      total: devices.length,
      standard: devices.filter((d) => d.standard).length,
      individual: devices.filter((d) => d.individual).length,
      pending: devices.filter((d) => !d.updated).length,
      ok: devices.filter((d) => !gaps(d).length).length,
    };
  }
  function provision(d) {
    Object.assign(d, { provisioned: true, standard: false, individual: true });
  }
  function fleetAction(s, action, id, profile) {
    const d = s.devices.find((d) => d.id === id);
    if (!d) return;
    if (action === 'audit')
      s.history.push(
        'Auditoria executada · ' + audit(s.devices).ok + ' conformes de ' + s.devices.length + '.',
      );
    if (action === 'secure' && (!d.provisioned || d.standard || !d.individual)) {
      provision(d);
      s.history.push(
        d.id + ' · política de provisionamento aplicada. Estado de atualização preservado.',
      );
    }
    if (action === 'update' && !d.updated) {
      d.updated = true;
      s.history.push(d.id + ' · atualização registrada.');
    }
    if (action === 'policy') {
      s.enforce = !s.enforce;
      s.history.push(
        'Política de entrada ' +
          (s.enforce ? 'ativada' : 'desativada') +
          '. Equipamentos existentes preservados.',
      );
    }
    if (
      action === 'add' &&
      s.devices.length < 16 &&
      ['De fábrica', 'Gerenciado', 'Parcial'].includes(profile)
    ) {
      const next = device(s.devices.length + 1, profile);
      if (s.enforce) provision(next);
      s.devices.push(next);
      s.history.push(
        next.id +
          ' · perfil ' +
          profile +
          ' adicionado ' +
          (s.enforce ? 'com provisionamento automático.' : 'com a configuração do perfil.'),
      );
    }
  }
  function fleetView(s, ui, id) {
    const d = s.devices.find((d) => d.id === id);
    const indicators = (a) =>
      a.total +
      ' dispositivos · ' +
      a.standard +
      ' com padrão ativo · ' +
      a.individual +
      ' individualizados · ' +
      a.pending +
      ' atualizações pendentes · ' +
      a.ok +
      ' conformes · ' +
      (a.total - a.ok) +
      ' exigem atenção.';
    ui.out(
      'summary',
      'Inicial: ' + indicators(audit(fleet().devices)) + '\nAtual: ' + indicators(audit(s.devices)),
    );
    ui.out(
      'inventory',
      s.devices
        .map(
          (d) =>
            d.id +
            ' · ' +
            d.type +
            ' · unidade ' +
            d.group +
            ' · ' +
            (gaps(d).length ? 'exige atenção' : 'conforme'),
        )
        .join('\n'),
    );
    ui.out(
      'controls',
      d.id +
        ' · ' +
        (d.provisioned ? 'provisionado' : 'provisionamento pendente') +
        ' · padrão ' +
        (d.standard ? 'ativo' : 'inativo') +
        ' · credencial ' +
        (d.individual ? 'individualizada' : 'sem individualização') +
        ' · atualização ' +
        (d.updated ? 'registrada' : 'pendente') +
        '.\n' +
        (gaps(d).join(' · ') || 'Todos os controles do exercício atendidos.'),
    );
    ui.out(
      'entry',
      'Política de provisionamento para novos registros: ' +
        (s.enforce ? 'ativa' : 'inativa') +
        '. Capacidade restante: ' +
        (16 - s.devices.length) +
        '. A situação de atualização vem do perfil escolhido.',
    );
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      assets,
      edges,
      network,
      allowed,
      paths,
      networkAction,
      accounts,
      access,
      rights,
      accessAction,
      fleet,
      gaps,
      audit,
      fleetAction,
    };
    return;
  }
  for (const panel of document.querySelectorAll('[data-iot]')) {
    const kind = panel.dataset.iot;
    const initial = { network, access, fleet }[kind];
    let state = initial();
    const select = (key) => panel.querySelector('[data-field="' + key + '"]');
    const ui = {
      out(key, value) {
        panel.querySelector('[data-result="' + key + '"]').textContent = value;
      },
    };
    function render() {
      if (kind === 'network') networkView(state, ui);
      if (kind === 'access') accessView(state, ui, select('account').value);
      if (kind === 'fleet') {
        const el = select('device');
        if (el.options.length !== state.devices.length) {
          const previous = el.value;
          el.replaceChildren(...state.devices.map((d) => new Option(d.id + ' · ' + d.type, d.id)));
          el.value = state.devices.some((d) => d.id === previous) ? previous : state.devices[0].id;
        }
        fleetView(state, ui, el.value);
      }
      const enabled = {
        register: kind === 'network' && state.known.size < assets.length,
        incident: !state.incident,
        segment: !state.segmented,
        monitor: !state.monitor,
        add: kind === 'fleet' && state.devices.length < 16,
      };
      if (kind === 'access') {
        const id = select('account').value;
        enabled.evaluate = !state.marked.has(id);
        enabled.least = state.users.find((u) => u.id === id).direct.length > 0;
      }
      if (kind === 'fleet') {
        const d = state.devices.find((d) => d.id === select('device').value);
        enabled.secure = !d.provisioned || d.standard || !d.individual;
        enabled.update = !d.updated;
      }
      for (const btn of panel.querySelectorAll('button[data-command]'))
        btn.disabled = enabled[btn.dataset.command] === false;
      ui.out('history', state.history.join('\n') || 'Nenhuma decisão registrada.');
      ui.out('status', state.history.at(-1) || 'Cenário inicial.');
    }
    panel.addEventListener('change', render);
    panel.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-command]');
      if (!btn || btn.disabled) return;
      const action = btn.dataset.command;
      if (action === 'reset') {
        state = initial();
        for (const el of panel.querySelectorAll('select')) el.selectedIndex = 0;
      } else if (kind === 'network') networkAction(state, action);
      else if (kind === 'access') accessAction(state, action, select('account').value);
      else fleetAction(state, action, select('device').value, select('profile').value);
      render();
    });
    render();
  }
})();
