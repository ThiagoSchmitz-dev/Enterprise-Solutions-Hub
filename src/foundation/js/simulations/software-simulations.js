// Regras locais compartilhadas pela interface e pelos testes.
(() => {
  'use strict';
  const schemas = {
    Clientes: { clienteId: 'texto' },
    Pedidos: { quantidade: 'inteiro', total: 'decimal' },
    Estoque: { saldo: 'inteiro' },
    Faturamento: { receita: 'decimal' },
    Relatórios: { resumo: 'texto' },
  };
  // Cada aresta identifica o fornecedor, o consumidor e o campo que consome.
  const links = [
    ['Clientes', 'Pedidos', 'clienteId'],
    ['Pedidos', 'Estoque', 'quantidade'],
    ['Pedidos', 'Faturamento', 'total'],
    ['Estoque', 'Relatórios', 'saldo'],
    ['Faturamento', 'Relatórios', 'receita'],
  ];
  function architecture() {
    return {
      provider: 'Pedidos',
      versions: {},
      migrated: new Set(),
      changed: false,
      tests: null,
      history: [],
    };
  }
  function impact(state) {
    const distance = new Map([['Pedidos', 0]]);
    for (const [provider, depth] of distance) {
      links.forEach(([source, target], i) => {
        if (source === provider && !state.migrated.has(i) && !distance.has(target)) {
          distance.set(target, depth + 1);
        }
      });
    }
    return [...distance].slice(1);
  }
  function contract(state, i) {
    const [source, target, field] = links[i];
    const migrated = state.migrated.has(i);
    const version = migrated ? state.versions[source] : 0;
    const expected = schemas[source][field];
    // A v2 troca o tipo do primeiro campo publicado pelo fornecedor.
    const incompatible = version === 2 && Object.keys(schemas[source])[0] === field;
    const actual = incompatible ? 'objeto' : expected;
    return { source, target, field, expected, actual, version, pass: actual === expected };
  }
  function modernize(state, action) {
    const source = state.provider;
    const edges = links.map(([name], i) => (name === source ? i : -1)).filter((i) => i >= 0);
    let message;
    if (action === 'impact') {
      state.changed = true;
      message =
        'Alteração interna em Pedidos simulada. Confira os caminhos expostos e valide os contratos das interfaces.';
    } else if (action === 'prepare' && edges.length && !state.versions[source]) {
      state.versions[source] = 1;
      message =
        'Interface v1 preparada para ' + source + '. Os consumidores ainda precisam migrar.';
    } else if (action === 'migrate' && state.versions[source] === 1) {
      const i = edges.find((i) => !state.migrated.has(i));
      if (i === undefined) return;
      state.migrated.add(i);
      message = links[i][1] + ' passou a consumir a interface v1 de ' + source + '.';
    } else if (action === 'version' && state.versions[source]) {
      state.versions[source] = state.versions[source] === 1 ? 2 : 1;
      message =
        source +
        ' agora publica a interface v' +
        state.versions[source] +
        '. Execute os testes novamente.';
    } else if (action === 'check') {
      state.tests = links.map((_, i) => contract(state, i));
      message =
        state.tests.filter((t) => t.pass).length +
        ' de ' +
        links.length +
        ' contratos compatíveis.';
    } else return;
    if (['prepare', 'migrate', 'version'].includes(action)) state.tests = null;
    state.history.push(message);
  }
  function renderLegacy(ui, s) {
    ui.choices('provider', Object.keys(schemas), s.provider);
    const edges = links.map((_, i) => contract(s, i));
    const consumers = edges.filter((e) => e.source === s.provider);
    ui.enable('prepare', consumers.length > 0 && !s.versions[s.provider]);
    ui.enable('migrate', s.versions[s.provider] === 1 && consumers.some((e) => !e.version));
    ui.enable('version', Boolean(s.versions[s.provider]));
    ui.out(
      'graph',
      edges
        .map(
          (e) =>
            e.source +
            ' → ' +
            e.target +
            ' · ' +
            (e.version ? 'interface v' + e.version : 'legado') +
            ' · ' +
            e.field +
            ' (esperado ' +
            e.expected +
            ', recebido ' +
            e.actual +
            ')',
        )
        .join('\n'),
    );
    ui.out(
      'summary',
      'Antes: ' +
        links.length +
        ' ligações legadas. Agora: ' +
        s.migrated.size +
        ' migradas e ' +
        (links.length - s.migrated.size) +
        ' legadas. Interfaces preparadas: ' +
        (Object.keys(s.versions).join(', ') || 'nenhuma') +
        '. ' +
        (!consumers.length
          ? 'Este módulo é consumidor final. Para migrar suas entradas, selecione um dos fornecedores.'
          : ''),
    );
    const affected = impact(s);
    ui.out(
      'impact',
      s.changed
        ? 'Para uma mudança interna em Pedidos que preserve a interface: diretos — ' +
            (affected
              .filter(([, d]) => d === 1)
              .map(([n]) => n)
              .join(', ') || 'nenhum') +
            '; indiretos — ' +
            (affected
              .filter(([, d]) => d > 1)
              .map(([n]) => n)
              .join(', ') || 'nenhum') +
            '. Antes da migração: Estoque e Faturamento diretamente, Relatórios indiretamente. Revise os módulos expostos e teste os contratos publicados. Estes caminhos indicam impacto potencial.'
        : 'Simule a mudança em Pedidos para calcular o alcance.',
    );
    ui.out(
      'tests',
      s.tests
        ? s.tests
            .map(
              (t) =>
                (t.pass ? 'Aprovado' : 'Reprovado') +
                ' · ' +
                t.source +
                ' → ' +
                t.target +
                ' · ' +
                t.field +
                ' (' +
                t.expected +
                ' / ' +
                t.actual +
                ')',
            )
            .join('\n')
        : 'Compatibilidade da configuração atual ainda não testada.',
    );
  }

  const features = [
    {
      id: 'F1',
      label: 'Calcular subtotal',
      component: 'Pedidos',
      base: 2,
      needs: [],
      accept: 'Somar os itens do pedido.',
    },
    {
      id: 'F2',
      label: 'Aplicar desconto',
      component: 'Pedidos',
      base: 3,
      needs: ['F1'],
      accept: 'Aplicar o desconto uma única vez.',
    },
    {
      id: 'F3',
      label: 'Emitir recibo',
      component: 'Faturamento',
      base: 2,
      needs: ['F1'],
      accept: 'Exibir o total aprovado do pedido.',
    },
    {
      id: 'F4',
      label: 'Estornar cobrança',
      component: 'Faturamento',
      base: 3,
      needs: ['F3'],
      accept: 'Registrar um estorno por recibo.',
    },
  ];
  const issues = [
    { name: 'Regra de desconto duplicada', component: 'Pedidos', cost: 3 },
    { name: 'Regressão sem teste', component: 'Pedidos', cost: 2 },
    { name: 'Acoplamento com pedidos', component: 'Faturamento', cost: 3 },
    { name: 'Cálculo e apresentação misturados', component: 'Faturamento', cost: 2 },
  ];
  const regression = { Pedidos: 'Total de um pedido', Faturamento: 'Emissão de recibo' };
  const strategies = ['Priorizar entrega', 'Investir em qualidade'];
  function team() {
    return {
      done: [],
      open: issues.map((i) => i.name),
      tests: [],
      effort: 0,
      maintenance: 0,
      history: [],
    };
  }
  function debt() {
    return {
      teams: [team(), team()],
      strategy: strategies[0],
      feature: 'F1',
      component: 'Pedidos',
      issue: issues[0].name,
    };
  }
  function repair(t, issue) {
    if (!issue || !t.open.includes(issue.name)) return false;
    t.open = t.open.filter((name) => name !== issue.name);
    t.effort += issue.cost;
    t.maintenance += issue.cost;
    if (issue.name === 'Regressão sem teste') t.tests.push(issue.component);
    t.history.push(issue.name + ' resolvida · ' + issue.cost + ' pontos.');
    return true;
  }
  function addTest(t, component) {
    if (t.tests.includes(component)) return;
    if (component === 'Pedidos') {
      repair(t, issues[1]);
      return;
    }
    t.tests.push(component);
    t.effort += 2;
    t.maintenance += 2;
    t.history.push('Teste de regressão adicionado: ' + regression[component] + ' · 2 pontos.');
  }
  function develop(s, action) {
    const t = s.teams[strategies.indexOf(s.strategy)];
    if (!t || !Object.hasOwn(regression, s.component)) return;
    const pending = (c) => issues.filter((i) => i.component === c && t.open.includes(i.name));
    if (action === 'test') return addTest(t, s.component);
    if (action === 'refactor')
      return repair(
        t,
        pending(s.component).find((i) => i !== issues[1]),
      );
    if (action === 'resolve')
      return repair(
        t,
        pending(s.component).find((i) => i.name === s.issue),
      );
    const f = features.find((f) => f.id === s.feature);
    if (
      action !== 'deliver' ||
      !f ||
      t.done.includes(f.id) ||
      !f.needs.every((id) => t.done.includes(id))
    )
      return;
    if (s.strategy === strategies[1]) {
      addTest(t, f.component);
      repair(t, pending(f.component)[0]);
    }
    const earlier = t.done.filter(
      (id) => features.find((f) => f.id === id).component === f.component,
    ).length;
    const overhead = pending(f.component).length * (1 + earlier);
    const manual = t.tests.includes(f.component) ? 0 : 1;
    t.effort += f.base + overhead + manual;
    t.done.push(f.id);
    t.history.push(
      f.id +
        ' entregue · ' +
        f.component +
        ' · base ' +
        f.base +
        ' + adaptação ' +
        overhead +
        ' + verificação manual ' +
        manual +
        ' pontos.',
    );
  }
  function renderDebt(ui, s) {
    const t = s.teams[strategies.indexOf(s.strategy)];
    ui.choices('strategy', strategies, s.strategy);
    ui.choices(
      'feature',
      features.map((f) => [f.id, f.id + ' · ' + f.label]),
      s.feature,
    );
    ui.choices('component', Object.keys(regression), s.component);
    const pending = issues.filter((i) => i.component === s.component && t.open.includes(i.name));
    if (!pending.some((i) => i.name === s.issue)) s.issue = pending[0]?.name || '';
    ui.choices(
      'issue',
      pending.map((i) => i.name),
      s.issue,
    );
    const f = features.find((f) => f.id === s.feature);
    ui.enable('deliver', !t.done.includes(f.id) && f.needs.every((id) => t.done.includes(id)));
    ui.enable('test', !t.tests.includes(s.component));
    ui.enable('resolve', Boolean(s.issue));
    ui.enable(
      'refactor',
      pending.some((i) => i !== issues[1]),
    );
    ui.out(
      'backlog',
      features
        .map(
          (f) =>
            f.id +
            ' · ' +
            f.label +
            ' · ' +
            (t.done.includes(f.id)
              ? 'entregue'
              : f.needs.every((id) => t.done.includes(id))
                ? 'disponível'
                : 'aguarda ' + f.needs.join(', ')),
        )
        .join('\n') +
        '\nSelecionada: ' +
        f.component +
        ' · complexidade ' +
        f.base +
        ' · depende de ' +
        (f.needs.join(', ') || 'nenhuma entrega') +
        '. Aceite: ' +
        f.accept +
        ' Teste associado: ' +
        regression[f.component] +
        ' (' +
        (t.tests.includes(f.component) ? 'disponível' : 'ausente') +
        ').',
    );
    ui.out(
      'detail',
      'Teste: 2 pontos. Refatorar resolve a primeira pendência estrutural do componente. Pendências abertas: ' +
        (pending.map((i) => i.name + ' (' + i.cost + ' pontos)').join(', ') || 'nenhuma') +
        '. Na entrega, cada pendência relacionada custa 1 ponto mais 1 por entrega anterior no componente. Sem teste, a conferência manual custa 1 ponto. A estratégia de qualidade prepara o teste e resolve uma pendência antes da entrega, cobrando cada atividade.',
    );
    ui.out(
      'comparison',
      s.teams
        .map(
          (t, i) =>
            strategies[i] +
            ' · ' +
            t.done.length +
            '/' +
            features.length +
            ' entregas · ' +
            t.open.length +
            ' pendências · ' +
            t.tests.length +
            '/2 cenários cobertos · ' +
            t.effort +
            ' pontos totais (' +
            t.maintenance +
            ' em manutenção planejada).',
        )
        .join('\n'),
    );
  }

  // O simulador mostra o código destas funções com toString().
  // prettier-ignore
  const examples=[
    { label:'Validar quantidade', goal:'Dobrar uma quantidade inteira não negativa. Retornar null para entradas inválidas.',kind:'Falha funcional',criterion:'Rejeitar valores ausentes e tipos incorretos.',risk:'O total apresentado pode ficar incorreto.',fix:'Validar tipo e faixa antes do cálculo.',
      original:function duplicar(qtd) { return qtd * 2; },
      fixed:function duplicar(qtd) { return Number.isSafeInteger(qtd) && qtd >= 0 && Number.isSafeInteger(qtd*2) ? qtd*2 : null; },
      cases:[['Quantidade válida',3,6],['Texto','3',null],['Ausente',undefined,null],['Negativa',-1,null]] },
    { label:'Tratar catálogo vazio', goal:'Exibir o nome do primeiro item ou uma mensagem quando não houver item.',kind:'Tratamento de erro',criterion:'Responder de forma definida quando a consulta estiver vazia.',risk:'A tela pode interromper a leitura de um catálogo vazio.',fix:'Tratar o resultado ausente antes de acessar o nome.',
      original:function primeiro(itens) { return itens[0].nome; },
      fixed:function primeiro(itens) { return itens?.[0]?.nome ?? 'Sem item'; },
      cases:[['Item presente',[{nome:'Amostra'}],'Amostra'],['Lista vazia',[],'Sem item'],['Ausente',undefined,'Sem item']] },
    { label:'Limitar dados do cartão',goal:'Exibir somente o nome público do produto em um cartão.',kind:'Risco de divulgação desnecessária',criterion:'Retornar somente o campo nome.',risk:'Campos de uso interno podem aparecer na resposta.',fix:'Construir a saída apenas com os campos públicos.',
      original:function cartao(produto) { return {...produto}; },
      fixed:function cartao(produto) { return {nome:produto.nome}; },
      cases:[['Produto básico',{nome:'Caneta'},{nome:'Caneta'}],['Registro com anotação fictícia',{nome:'Lápis',loteInterno:'Lote A'},{nome:'Lápis'}]] }
  ];
  function evaluate(example, version) {
    return example.cases.map(([label, input, expected]) => {
      let actual;
      try {
        actual = example[version](input);
      } catch {
        return { label, pass: false, detail: 'fluxo interrompido' };
      }
      return {
        label,
        pass:
          Object.is(actual, expected) ||
          (expected !== null &&
            typeof expected === 'object' &&
            JSON.stringify(actual) === JSON.stringify(expected)),
        detail:
          'esperado ' +
          JSON.stringify(expected) +
          ' · obtido ' +
          (Number.isNaN(actual) ? 'NaN' : JSON.stringify(actual)),
      };
    });
  }
  function review(index = '0') {
    return { scenario: index, version: 'original', finding: null, results: null, history: [] };
  }
  function inspect(s, action) {
    const e = examples[s.scenario];
    if (!e) return;
    if (action === 'analyze') {
      // Os casos selecionados exercitam especificamente o critério declarado em cada cenário.
      s.finding = evaluate(e, s.version)
        .slice(1)
        .every((t) => t.pass);
      s.history.push(
        (s.version === 'fixed' ? 'Revisão proposta' : 'Original') +
          ' · ' +
          (s.finding ? 'critério atendido' : e.kind + ' identificada') +
          '.',
      );
    } else if (action === 'correct' && s.finding === false && s.version === 'original') {
      s.version = 'fixed';
      s.finding = null;
      s.results = null;
      s.history.push('Correção aplicada. Repita a análise e os testes nesta versão.');
    } else if (action === 'run') {
      s.results = evaluate(e, s.version);
      s.history.push(
        (s.version === 'fixed' ? 'Revisão proposta' : 'Original') +
          ' · ' +
          s.results.filter((t) => t.pass).length +
          '/' +
          s.results.length +
          ' testes aprovados.',
      );
    }
  }
  function verdict(s) {
    if (s.finding === false || s.results?.some((t) => !t.pass))
      return 'Reprovada nos critérios demonstrados.';
    if (s.finding && s.results?.every((t) => t.pass))
      return 'Aprovada nos critérios demonstrados. Outros riscos exigem revisão adicional.';
    return 'Aprovação pendente de análise e testes da versão atual.';
  }
  function renderReview(ui, s) {
    const e = examples[s.scenario];
    ui.choices(
      'scenario',
      examples.map((e, i) => [String(i), e.label]),
      s.scenario,
    );
    ui.out('criteria', e.goal + ' Critério: ' + e.criterion + ' Impacto potencial: ' + e.risk);
    for (const [key, fn] of [
      ['current', e[s.version]],
      ['original', e.original],
      ['fixed', e.fixed],
    ])
      ui.code(key, fn.toString());
    ui.enable('correct', s.finding === false && s.version === 'original');
    ui.out(
      'findings',
      (s.version === 'fixed' ? 'Versão revisada' : 'Versão original') +
        ' · ' +
        (s.finding === null
          ? 'Análise pendente.'
          : s.finding
            ? 'Critério atendido: ' + e.criterion
            : e.kind + ' · ' + e.risk + ' Correção: ' + e.fix),
    );
    ui.out(
      'results',
      (s.results
        ? s.results
            .map((t) => (t.pass ? 'Aprovado' : 'Reprovado') + ' · ' + t.label + ' · ' + t.detail)
            .join('\n')
        : 'Testes pendentes.') +
        '\n' +
        verdict(s),
    );
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      architecture,
      modernize,
      contract,
      impact,
      debt,
      develop,
      review,
      inspect,
      verdict,
      features,
      strategies,
      examples,
    };
    return;
  }
  const labs = {
    legacy: { initial: architecture, step: modernize, render: renderLegacy },
    debt: { initial: debt, step: develop, render: renderDebt },
    review: { initial: review, step: inspect, render: renderReview },
  };
  for (const panel of document.querySelectorAll('[data-software]')) {
    const name = panel.dataset.software;
    const lab = labs[name];
    let state = lab.initial();
    const find = (attr, key) => panel.querySelector('[data-' + attr + '="' + key + '"]');
    const ui = {
      choices(key, items, value) {
        const el = find('choice', key);
        const pairs = items.map((i) => (Array.isArray(i) ? i : [i, i]));
        if (
          pairs.length !== el.options.length ||
          pairs.some(([v], i) => el.options[i].value !== v)
        ) {
          el.replaceChildren(...pairs.map(([v, label]) => new Option(label, v)));
        }
        el.value = value;
        el.disabled = pairs.length === 0;
      },
      out(key, text) {
        find('output', key).textContent = text;
      },
      code(key, text) {
        find('code', key).textContent = text;
      },
      enable(key, enabled) {
        find('step', key).disabled = !enabled;
      },
    };
    function draw() {
      lab.render(ui, state);
      if (name === 'legacy') {
        const version = state.versions[state.provider];
        find('step', 'version').textContent = !version
          ? 'Prepare a interface para alterar o contrato'
          : version === 1
            ? 'Contrato v1 · testar versão v2 incompatível'
            : 'Contrato v2 · voltar à versão v1';
      }
      const log =
        name === 'debt' ? state.teams[strategies.indexOf(state.strategy)].history : state.history;
      ui.out('status', log.at(-1) || 'Cenário inicial. Escolha uma ação.');
      ui.out('history', log.join('\n') || 'Nenhuma decisão registrada.');
    }
    panel.addEventListener('change', ({ target }) => {
      if (!target.matches('select[data-choice]') || target.selectedIndex < 0) return;
      const key = target.dataset.choice;
      if (key === 'scenario') state = review(target.value);
      else state[key] = target.value;
      draw();
    });
    panel.addEventListener('click', ({ target }) => {
      const btn = target.closest('button[data-step]');
      if (!btn || btn.disabled) return;
      if (btn.dataset.step === 'reset') state = lab.initial();
      else lab.step(state, btn.dataset.step);
      draw();
    });
    draw();
  }
})();
