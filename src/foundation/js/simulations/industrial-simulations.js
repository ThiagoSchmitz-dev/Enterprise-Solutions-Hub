(() => {
  'use strict';
  const tasks = [
    { id: 'D1', name: 'Analisar registros', skill: 'Diagnóstico', hours: 4, priority: 'Alta' },
    {
      id: 'D2',
      name: 'Validar documentação de interface',
      skill: 'Integração',
      hours: 4,
      priority: 'Alta',
    },
    { id: 'D3', name: 'Planejar manutenção', skill: 'Planejamento', hours: 4, priority: 'Média' },
    { id: 'D4', name: 'Revisar documentação', skill: 'Documentação', hours: 3, priority: 'Média' },
    { id: 'D5', name: 'Conferir indicadores', skill: 'Diagnóstico', hours: 3, priority: 'Baixa' },
  ];
  const staff = [
    { id: 'T1', skills: ['Diagnóstico'], hours: 7 },
    { id: 'T2', skills: ['Integração'], hours: 6 },
    { id: 'T3', skills: ['Planejamento'], hours: 6 },
    { id: 'T4', skills: ['Documentação'], hours: 8 },
  ];
  const skills = [...new Set(tasks.map((t) => t.skill))];
  const list = (items) => items.join('\n');
  const initialOwners = { D1: 'T1', D2: 'T2' };
  function team() {
    return {
      people: staff.map((p) => ({
        ...p,
        skills: [...p.skills],
        used: 0,
        course: null,
        short: false,
      })),
      owners: { ...initialOwners },
      message: 'Duas demandas já têm responsável.',
    };
  }
  function balance(s, p) {
    return (
      p.hours - p.used - tasks.reduce((sum, t) => sum + (s.owners[t.id] === p.id ? t.hours : 0), 0)
    );
  }
  function assign(s, who, id) {
    const p = s.people.find((p) => p.id === who),
      t = tasks.find((t) => t.id === id);
    if (!p || !t) return 'Seleção inválida.';
    if (s.owners[id] === who) return 'Demanda já atribuída a ' + who + '.';
    if (!p.skills.includes(t.skill)) return 'Conflito de competência: falta ' + t.skill + '.';
    if (balance(s, p) < t.hours) return 'Horas insuficientes para ' + t.id + '.';
    s.owners[id] = who;
    return t.id + ' atribuída a ' + who + '.';
  }
  function teamAction(s, action, { person, task, skill }) {
    const p = s.people.find((p) => p.id === person);
    if (!p) return;
    if (action === 'assign') s.message = assign(s, person, task);
    if (action === 'release' && Object.hasOwn(s.owners, task)) {
      delete s.owners[task];
      s.message = task + ' disponível para redistribuição.';
    }
    if (action === 'short' && !p.short) {
      // A redução afeta só as horas ainda não consumidas pela formação.
      p.hours = p.used + Math.floor((p.hours - p.used) / 2);
      p.short = true;
      for (const t of [...tasks].reverse()) {
        if (balance(s, p) >= 0) break;
        if (s.owners[t.id] === p.id) delete s.owners[t.id];
      }
      s.message =
        'Capacidade reduzida para ' +
        p.hours +
        ' h. Demandas de menor prioridade são liberadas primeiro.';
    }
    if (action === 'plan') {
      if (p.course || !skills.includes(skill) || p.skills.includes(skill)) {
        s.message = 'Escolha uma competência nova e conclua a formação pendente.';
        return;
      }
      if (balance(s, p) < 2) {
        s.message = 'A formação requer duas horas livres.';
        return;
      }
      p.used += 2;
      p.course = skill;
      s.message = 'Duas horas reservadas. A competência será registrada após a conclusão simulada.';
    }
    if (action === 'finish' && p.course) {
      p.skills.push(p.course);
      p.course = null;
      s.message = 'Formação simulada concluída. A competência já pode ser usada na distribuição.';
    }
  }
  function teamView(s, ui) {
    const selected = s.people.find((p) => p.id === ui.value('person'));
    ui.enable('short', !selected.short);
    ui.enable('finish', Boolean(selected.course));
    ui.enable('release', Object.hasOwn(s.owners, ui.value('task')));
    const covered = tasks.filter((t) => s.owners[t.id]);
    const total = (fn) => s.people.reduce((n, p) => n + fn(p), 0);
    ui.out(
      'summary',
      covered.length +
        '/' +
        tasks.length +
        ' demandas cobertas · ' +
        (tasks.length - covered.length) +
        ' pendentes. ' +
        tasks.reduce((n, t) => n + t.hours, 0) +
        ' h demandadas · ' +
        covered.reduce((n, t) => n + t.hours, 0) +
        ' h atribuídas · ' +
        total((p) => p.used) +
        ' h de formação · ' +
        total(balance.bind(null, s)) +
        ' h livres de ' +
        total((p) => p.hours) +
        ' h no período. Cobertura inicial: ' +
        Object.keys(initialOwners).length +
        '/' +
        tasks.length +
        '.',
    );
    ui.out(
      'people',
      list(
        s.people.map(
          (p) =>
            p.id +
            ' · ' +
            p.skills.join(', ') +
            ' · ' +
            balance(s, p) +
            ' h livres de ' +
            p.hours +
            ' h' +
            (p.course ? ' · formação pendente: ' + p.course : ''),
        ),
      ),
    );
    ui.out(
      'tasks',
      list(
        tasks.map((t) => {
          const eligible = s.people.filter((p) => p.skills.includes(t.skill));
          const can = eligible.filter((p) => balance(s, p) >= t.hours);
          const status =
            s.owners[t.id] ||
            (can.length
              ? 'disponível para ' + can.map((p) => p.id).join(', ')
              : eligible.length
                ? 'replanejar horas ou capacitar outro integrante'
                : 'requer capacitação');
          return (
            t.id +
            ' · ' +
            t.name +
            ' · ' +
            t.priority +
            ' · ' +
            t.skill +
            ' · ' +
            t.hours +
            ' h · ' +
            status
          );
        }),
      ),
    );
  }

  const cycleMinutes = 10,
    unitsPerMinute = 3;
  function line() {
    return {
      cycles: 0,
      stoppedCycles: 0,
      down: false,
      monitor: false,
      investigate: false,
      ticket: false,
      events: [],
      message: 'Linha disponível.',
    };
  }
  function record(s, from, to) {
    s.events.push({ time: s.cycles * cycleMinutes, from, to, detected: s.monitor });
  }
  function lineAction(s, action) {
    if (action === 'cycle') {
      s.cycles++;
      if (s.down) s.stoppedCycles++;
      s.message =
        'Ciclo ' +
        s.cycles +
        ' encerrado · ' +
        (s.down ? 0 : cycleMinutes * unitsPerMinute) +
        ' unidades concluídas.';
    } else if (action === 'stop' && !s.down) {
      s.down = true;
      record(s, 'disponível', 'indisponível');
      s.message = 'Parada registrada neste instante lógico. Execute um ciclo para medir o impacto.';
    } else if (action === 'inspect') {
      s.investigate = true;
      s.message = 'Registros de transição consultados.';
    } else if (action === 'monitor' && !s.monitor) {
      s.monitor = true;
      if (s.down) s.events.at(-1).detected = true;
      s.message = 'Monitoramento ativo. O painel acompanha a condição atual.';
    } else if (action === 'triage' && s.down && !s.ticket) {
      s.ticket = true;
      s.message =
        'Ocorrência da estação robotizada encaminhada à equipe habilitada. Produção aguarda recuperação.';
    } else if (action === 'recover' && s.down && s.ticket) {
      s.down = false;
      s.ticket = false;
      record(s, 'indisponível', 'disponível');
      s.message =
        'Conclusão do atendimento externo registrada no modelo. A produção volta no próximo ciclo.';
    }
  }
  function lineView(s, ui) {
    const plan = s.cycles * cycleMinutes * unitsPerMinute,
      lost = s.stoppedCycles * cycleMinutes * unitsPerMinute;
    ui.out(
      'stations',
      s.down
        ? 'Alimentação · aguarda estação seguinte\nEstação robotizada · indisponível\nEmbalagem · aguarda peças'
        : 'Alimentação → estação robotizada → embalagem · todas disponíveis',
    );
    ui.out(
      'summary',
      'Planejada: ' +
        plan +
        ' · concluída: ' +
        (plan - lost) +
        ' · não realizada: ' +
        lost +
        ' unidades. Parada acumulada: ' +
        s.stoppedCycles * cycleMinutes +
        ' min.',
    );
    ui.out(
      'alerts',
      (s.monitor
        ? s.down
          ? 'Alerta ativo · estação robotizada indisponível'
          : 'Monitoramento ativo · linha disponível'
        : 'Monitoramento desativado') +
        ' · ' +
        s.events.filter((e) => e.detected).length +
        ' transições observadas.' +
        (s.ticket ? ' Triagem registrada.' : ''),
    );
    ui.out(
      'events',
      s.investigate
        ? list(
            s.events.map(
              (e) =>
                e.time + ' min · estação robotizada · disponibilidade · ' + e.from + ' → ' + e.to,
            ),
          ) || 'Nenhuma transição.'
        : 'Consulte os registros da linha.',
    );
    ui.enable('stop', !s.down);
    ui.enable('monitor', !s.monitor);
    ui.enable('triage', s.down && !s.ticket);
    ui.enable('recover', s.down && s.ticket);
  }

  const fields = [
    { source: 'order_code', dest: 'order_id', type: 'texto', meaning: 'ordem única' },
    { source: 'product_code', dest: 'item_id', type: 'texto', meaning: 'item do catálogo' },
    { source: 'quantity', dest: 'units', type: 'inteiro', meaning: 'quantidade positiva' },
  ];
  const records = [
    { order_code: 'OP-01', product_code: 'A', quantity: 4 },
    { order_code: 'OP-02', product_code: 'B', quantity: '6' },
    { order_code: 'OP-03', product_code: 'A', quantity: 'x' },
    { order_code: 'OP-01', product_code: 'A', quantity: 1 },
    { order_code: 'OP-05', quantity: 3 },
  ];
  function contract() {
    return {
      mapped: new Set(),
      convert: false,
      checked: false,
      results: null,
      message: 'A gestão de ordens recebeu o lote legado. Teste o contrato original.',
    };
  }
  function checkRecord(row, s, seen) {
    const errors = [],
      output = {};
    for (const field of fields) {
      const key = s.mapped.has(field.dest) ? field.source : field.dest;
      let value = row[key];
      if (value === undefined) {
        errors.push(field.dest + ' obrigatório ausente');
        continue;
      }
      if (field.dest === 'units') {
        if (s.convert && typeof value === 'string' && /^[1-9]\d*$/.test(value))
          value = Number(value);
        if (!Number.isSafeInteger(value) || value <= 0) errors.push('units exige inteiro positivo');
      } else if (typeof value !== 'string' || !value.trim())
        errors.push(field.dest + ' exige texto preenchido');
      else if (field.dest === 'item_id' && !['A', 'B'].includes(value))
        errors.push('item fora do catálogo');
      output[field.dest] = value;
    }
    if (seen.has(output.order_id)) errors.push('ID de ordem duplicado');
    if (!errors.length) seen.add(output.order_id);
    return { output, errors };
  }
  function contractAction(s, action, values) {
    if (action === 'analyze') {
      s.checked = true;
      s.message = 'Requisitos comparados com o formato selecionado.';
    }
    if (action === 'mapping') {
      if (!fields.some((f) => f.dest === values.field)) return;
      if (s.mapped.has(values.field)) s.mapped.delete(values.field);
      else s.mapped.add(values.field);
      s.results = null;
      s.message = 'Mapeamento alterado. Execute o teste desta configuração.';
    }
    if (action === 'convert') {
      s.convert = !s.convert;
      s.results = null;
      s.message = 'Regra de conversão alterada. Execute o teste novamente.';
    }
    if (action === 'test') {
      const seen = new Set();
      s.results = records.map((row) => checkRecord(row, s, seen));
      s.message =
        'Lote de ' +
        records.length +
        ' registros avaliado do início. Cada ordem aceita aparece uma vez.';
    }
  }
  function contractView(s, ui) {
    ui.out(
      'contract',
      list(
        fields.map(
          (f) =>
            f.source +
            ' → ' +
            f.dest +
            ' · ' +
            f.type +
            ' obrigatório · ' +
            f.meaning +
            ' · ' +
            (s.mapped.has(f.dest) ? 'mapeado' : 'sem mapeamento'),
        ),
      ) +
        '\nConversão explícita de texto numérico em inteiro positivo: ' +
        (s.convert ? 'ativa' : 'inativa') +
        '.',
    );
    ui.out(
      'checks',
      s.checked
        ? list(
            fields.map((f) => {
              const issues = records
                .map((row) =>
                  checkRecord(row, s, new Set()).errors.filter((e) => e.startsWith(f.dest)),
                )
                .flat();
              return (
                f.dest +
                ' · ' +
                (records.length - issues.length) +
                '/' +
                records.length +
                ' registros compatíveis quanto a presença e tipo' +
                (issues.length ? ' · ' + [...new Set(issues)].join(', ') : '')
              );
            }),
          )
        : 'Use Verificar compatibilidade para avaliar os campos.',
    );
    ui.out(
      'records',
      list(
        records.map(
          (r, i) =>
            'Registro ' +
            (i + 1) +
            ' · ' +
            Object.values(r).join(' / ') +
            ' · ' +
            (s.results ? s.results[i].errors.join(', ') || 'aceito' : 'aguarda teste'),
        ),
      ),
    );
    const accepted = s.results?.filter((r) => !r.errors.length).length;
    ui.out(
      'summary',
      'Recebidos: ' +
        records.length +
        ' · campos mapeados: ' +
        s.mapped.size +
        '/' +
        fields.length +
        '. ' +
        (s.results
          ? 'Validados e aceitos: ' +
            accepted +
            ' · rejeitados: ' +
            (records.length - accepted) +
            '.'
          : 'Lote atual ainda não testado.') +
        ' Sem adaptação, ' +
        records.filter((r) => !checkRecord(r, contract(), new Set()).errors.length).length +
        ' registros atendem ao contrato.',
    );
  }

  const assumptions = {
    investimentoInicial: ['Aquisição e implantação (R$)', 1, 10000000],
    capacitacao: ['Capacitação inicial (R$)', 0, 10000000],
    custoOperacionalAnual: ['Operação anual (R$)', 0, 10000000],
    custoManutencaoAnual: ['Manutenção anual (R$)', 0, 10000000],
    beneficioBrutoAnual: ['Benefício bruto anual (R$)', 0, 10000000],
    horizonteAnos: ['Horizonte (anos)', 1, 30],
  };
  const presets = {
    Conservador: [110000, 10000, 35000, 15000, 48000, 4],
    Base: [90000, 10000, 20000, 10000, 60000, 5],
    Otimista: [90000, 8000, 18000, 8000, 76000, 5],
  };
  function preset(name) {
    return Object.fromEntries(Object.keys(assumptions).map((k, i) => [k, presets[name][i]]));
  }
  function finance(a) {
    for (const [key, [label, min, max]] of Object.entries(assumptions)) {
      if (!Number.isSafeInteger(a[key]) || a[key] < min || a[key] > max)
        return { error: label + ' exige um inteiro de ' + min + ' a ' + max + '.' };
    }
    const investment = a.investimentoInicial + a.capacitacao;
    const annualCosts = a.custoOperacionalAnual + a.custoManutencaoAnual;
    const net = a.beneficioBrutoAnual - annualCosts;
    const result = net * a.horizonteAnos - investment;
    return {
      investment,
      net,
      annualCosts,
      costs: investment + annualCosts * a.horizonteAnos,
      gross: a.beneficioBrutoAnual * a.horizonteAnos,
      result,
      roi: (100 * result) / investment,
      payback: net > 0 ? investment / net : null,
      cash: Array.from({ length: a.horizonteAnos + 1 }, (_, y) => ({
        year: y,
        flow: y ? net : -investment,
        balance: y * net - investment,
      })),
    };
  }
  const money = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const decimal = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const financeState = () => ({
    name: 'Base',
    inputs: preset('Base'),
    message: 'Cenário base carregado.',
  });
  function financeView(s, ui) {
    const m = finance(s.inputs);
    if (m.error) {
      ui.out('summary', m.error);
      ui.out('cash', 'Fluxo indisponível até corrigir a entrada.');
      ui.out('comparison', 'Comparação suspensa.');
      ui.out('risk', 'Revise as premissas.');
      return;
    }
    const payback = (r) =>
      r.payback === null ? 'sem payback simples' : decimal(r.payback) + ' anos de payback simples';
    const report = (r) =>
      'aporte ' +
      money(r.investment) +
      ' · custos totais ' +
      money(r.costs) +
      ' · benefício bruto acumulado ' +
      money(r.gross) +
      ' · resultado ' +
      money(r.result) +
      ' · ROI ' +
      decimal(r.roi) +
      '% · ' +
      payback(r);
    ui.out(
      'summary',
      s.name +
        ' · benefício bruto anual previsto ' +
        money(s.inputs.beneficioBrutoAnual) +
        ' · benefício líquido anual ' +
        money(m.net) +
        ' · ' +
        report(m) +
        '.',
    );
    ui.out(
      'cash',
      list(
        m.cash.map(
          (y) => 'Ano ' + y.year + ' · fluxo ' + money(y.flow) + ' · saldo ' + money(y.balance),
        ),
      ),
    );
    ui.out(
      'comparison',
      list(
        Object.keys(presets).map((name) => {
          const a = preset(name);
          return (
            name +
            ' (' +
            a.horizonteAnos +
            ' anos): aquisição ' +
            money(a.investimentoInicial) +
            ', formação ' +
            money(a.capacitacao) +
            ', operação anual ' +
            money(a.custoOperacionalAnual) +
            ', manutenção anual ' +
            money(a.custoManutencaoAnual) +
            ', benefício anual ' +
            money(a.beneficioBrutoAnual) +
            '. ' +
            report(finance(a)) +
            '.'
          );
        }),
      ),
    );
    const risk =
      m.net <= 0
        ? 'Custos anuais consomem ou superam o benefício bruto.'
        : m.payback > s.inputs.horizonteAnos
          ? 'O payback ultrapassa o horizonte selecionado.'
          : 'O aporte é recuperado dentro do horizonte simulado.';
    ui.out(
      'risk',
      risk +
        ' Se o benefício bruto cair 10%, o resultado do período muda para ' +
        money(m.result - m.gross * 0.1) +
        '. Valores constantes, sem desconto financeiro, tributos ou valor residual.',
    );
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      tasks,
      staff,
      skills,
      team,
      assign,
      balance,
      teamAction,
      line,
      lineAction,
      lineView,
      contract,
      contractAction,
      checkRecord,
      fields,
      records,
      presets,
      preset,
      assumptions,
      finance,
    };
    return;
  }

  const labs = {
    team: [team, teamAction, teamView],
    line: [line, lineAction, lineView],
    contract: [contract, contractAction, contractView],
    finance: [financeState, null, financeView],
  };
  for (const panel of document.querySelectorAll('[data-industrial]')) {
    const [initial, act, view] = labs[panel.dataset.industrial];
    let state = initial();
    const controls = [...panel.querySelectorAll('[data-field]')];
    const ui = {
      value(key) {
        return panel.querySelector('[data-field="' + key + '"]').value;
      },
      out(key, value) {
        panel.querySelector('[data-result="' + key + '"]').textContent = value;
      },
      enable(key, on) {
        panel.querySelector('[data-command="' + key + '"]').disabled = !on;
      },
    };
    function render() {
      view(state, ui);
      if (panel.dataset.industrial === 'contract') {
        const mapped = state.mapped.has(ui.value('field'));
        panel.querySelector('[data-command="mapping"]').textContent = mapped
          ? 'Campo mapeado · remover mapeamento'
          : 'Campo sem mapeamento · aplicar mapeamento';
      }
      ui.out('status', state.message);
    }
    function loadInputs() {
      for (const el of controls) {
        if (el.tagName === 'SELECT') el.selectedIndex = 0;
        else if (state.inputs) el.value = state.inputs[el.dataset.field];
      }
    }
    panel.addEventListener('change', (event) => {
      if (event.target.tagName === 'SELECT') render();
    });
    panel.addEventListener('input', (event) => {
      const el = event.target;
      if (!state.inputs || !Object.hasOwn(assumptions, el.dataset.field)) return;
      state.inputs[el.dataset.field] = el.valueAsNumber;
      state.name = 'Personalizado';
      state.message =
        finance(state.inputs).error ||
        'Premissas atualizadas. Consulte o resultado e o fluxo anual.';
      render();
    });
    panel.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-command]');
      if (!btn || btn.disabled) return;
      const action = btn.dataset.command;
      if (action === 'reset') {
        state = initial();
        loadInputs();
      } else if (state.inputs && Object.hasOwn(presets, action)) {
        state.name = action;
        state.inputs = preset(action);
        state.message = 'Premissas do cenário ' + action + ' carregadas.';
        loadInputs();
      } else if (act)
        act(state, action, Object.fromEntries(controls.map((el) => [el.dataset.field, el.value])));
      render();
    });
    loadInputs();
    render();
  }
})();
