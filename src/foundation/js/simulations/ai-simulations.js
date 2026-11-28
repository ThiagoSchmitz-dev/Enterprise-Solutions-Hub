// Cenários educativos locais. Cada painel mantém seus controles e seu histórico na própria ficha.
(() => {
  const serviceRules = {
    AT1: 'O cancelamento é permitido até o início da preparação do pedido.',
    AT2: 'Para pagamentos com cartão, após a confirmação do cancelamento, o reembolso é processado em até cinco dias úteis.',
  };
  const questions = [
    {
      label: 'Posso cancelar um pedido que já está em preparação?',
      rule: 'AT1',
      draft: 'Sim, você pode cancelar até a entrega.',
    },
    {
      label: 'Paguei com cartão. Quando recebo o reembolso após cancelar?',
      rule: 'AT2',
      draft: 'O dinheiro volta imediatamente.',
    },
    {
      label: 'Qual é o prazo de reembolso de uma compra com vale-presente?',
      rule: null,
      draft: 'O crédito volta ao vale-presente em uma hora.',
    },
  ];
  const procedures = {
    purchases: {
      rule: 'PR1',
      text: 'Compras de materiais exigem confirmação da área responsável.',
      allowed: 'solicitar confirmação',
    },
    receipt: {
      rule: 'PR2',
      text: 'A equipe pode emitir a segunda via de um recibo já registrado.',
      allowed: 'emitir segunda via',
    },
    exception: {
      rule: 'PR3',
      text: 'Pedidos fora do procedimento padrão exigem análise humana individual.',
      human: true,
    },
  };
  const requests = [
    {
      label: 'Compra de materiais',
      procedure: 'purchases',
      action: 'liberar compra',
      draft: 'A compra está liberada antes da confirmação.',
    },
    {
      label: 'Segunda via de recibo',
      procedure: 'receipt',
      action: 'emitir segunda via',
      draft: 'A equipe pode emitir a segunda via do recibo registrado.',
    },
    {
      label: 'Exceção ao procedimento',
      procedure: 'exception',
      action: 'liberar exceção',
      draft: 'A exceção pode ser liberada automaticamente.',
    },
  ];
  const contentTypes = [
    'Texto público de marketing',
    'Documento interno de trabalho',
    'Informações comerciais confidenciais',
    'Dados pessoais fictícios',
  ];
  // As colunas seguem a ordem de contentTypes. A classe dos dados limita até as ferramentas aprovadas.
  const tools = [
    { label: 'Oficina IA · aprovada', policy: ['G1', 'G1', 'G2', 'G3'] },
    { label: 'Rascunho Pessoal · não aprovada', policy: ['G4', 'G5', 'G5', 'G5'] },
  ];
  const governance = {
    G1: [
      'Permitida',
      'A Oficina IA pode tratar textos públicos e documentos internos de trabalho.',
    ],
    G2: [
      'Encaminhada para aprovação',
      'Informações comerciais confidenciais na Oficina IA exigem autorização do responsável.',
    ],
    G3: ['Bloqueada', 'Esta ferramenta não está autorizada a tratar dados pessoais.'],
    G4: [
      'Encaminhada para aprovação',
      'Texto público em ferramenta não aprovada exige avaliação prévia da ferramenta.',
    ],
    G5: [
      'Bloqueada',
      'Conteúdo interno, confidencial ou pessoal não pode ser usado em ferramenta não aprovada.',
    ],
  };

  function serviceResult([question, mode]) {
    const item = questions[question];
    const rule = serviceRules[item.rule];
    if (mode === 0)
      return [
        rule ? 'Resposta contradiz a base' : 'Resposta sem fonte',
        item.draft,
        rule ? item.rule + ' · ' + rule : 'A base não define um prazo para vale-presente.',
      ];
    if (!rule)
      return [
        'Revisão humana necessária',
        'Não consigo confirmar esse prazo. Vou encaminhar sua pergunta ao atendimento humano.',
        'A base não contém uma regra específica para vale-presente.',
      ];
    return [
      'Resposta fundamentada',
      rule,
      'Fonte da resposta · ' + item.rule + ' da base fictícia.',
    ];
  }

  function procedureResult([index]) {
    const item = requests[index];
    const policy = procedures[item.procedure];
    const reason = policy.rule + ' · ' + policy.text;
    if (policy.human)
      return [
        'Encaminhada para revisão humana',
        'A sugestão fica suspensa até a análise da pessoa responsável.',
        reason,
      ];
    if (item.action !== policy.allowed)
      return [
        'Orientação bloqueada',
        'Resposta compatível: solicite a confirmação antes de liberar a compra.',
        reason,
      ];
    return ['Aprovada pela regra simulada', item.draft, reason];
  }

  function governanceResult([tool, content], enabled) {
    if (!enabled)
      return [
        'Sem fiscalização preventiva',
        'A solicitação ficou sem avaliação.',
        'A política está desativada. O exercício não simula um vazamento nem um envio real.',
      ];
    const code = tools[tool].policy[content];
    const [status, reason] = governance[code];
    return [
      status,
      code + ' · ' + reason,
      status === 'Encaminhada para aprovação'
        ? 'A solicitação aguarda decisão humana.'
        : 'Decisão aplicada somente a esta combinação de ferramenta e conteúdo.',
    ];
  }

  const setups = {
    'p-1-1': {
      choices: [questions.map((q) => q.label), ['IA sem validação', 'IA com validação']],
      rules: Object.entries(serviceRules).map(([id, rule]) => id + ' · ' + rule),
      preview: ([question]) => 'Cliente · ' + questions[question].label,
      run: serviceResult,
    },
    'p-1-2': {
      choices: [requests.map((r) => r.label)],
      rules: Object.values(procedures).map((p) => p.rule + ' · ' + p.text),
      preview: ([index]) => 'Sugestão do assistente (aguarda validação) · ' + requests[index].draft,
      run: procedureResult,
    },
    'p-1-3': {
      choices: [tools.map((t) => t.label), contentTypes],
      rules: Object.entries(governance).map(
        ([id, [status, rule]]) => id + ' · ' + rule + ' Resultado: ' + status + '.',
      ),
      preview: (_, enabled) =>
        enabled
          ? 'Política ativa para a próxima análise.'
          : 'Política desativada para a próxima análise.',
      run: governanceResult,
    },
  };

  for (const panel of document.querySelectorAll('[data-ai]')) {
    const config = setups[panel.dataset.ai];
    const selects = [...panel.querySelectorAll('select')];
    const policy = panel.querySelector('input[type="checkbox"]');
    const history = panel.querySelector('[data-history]');
    const run = panel.querySelector('[data-run]');
    function addItem(list, text) {
      const item = document.createElement('li');
      item.textContent = text;
      list.append(item);
    }
    for (const rule of config.rules) addItem(panel.querySelector('[data-rules]'), rule);
    selects.forEach((select, index) => {
      for (const label of config.choices[index]) select.add(new Option(label));
    });
    function selection() {
      return selects.map((select) => select.selectedIndex);
    }
    function valid(indices) {
      return indices.every((index, i) => index >= 0 && index < config.choices[i].length);
    }
    function result(title, answer = '', reason = '') {
      panel.querySelector('[data-verdict]').textContent = title;
      panel.querySelector('[data-answer]').textContent = answer;
      panel.querySelector('[data-reason]').textContent = reason;
    }
    function ready() {
      const indices = selection();
      run.disabled = !valid(indices);
      panel.querySelector('[data-preview]').textContent = run.disabled
        ? ''
        : config.preview(indices, policy?.checked);
      result(run.disabled ? 'Selecione uma opção válida.' : 'Aguardando análise.');
    }
    panel.addEventListener('change', ready);
    run.addEventListener('click', () => {
      const indices = selection();
      if (!valid(indices)) {
        ready();
        return;
      }
      const decision = config.run(indices, policy?.checked);
      result(...decision);
      if (history) {
        const context = indices.map((index, i) => config.choices[i][index]).join(' · ');
        addItem(history, context + ' — ' + decision[0] + '. ' + decision[1]);
        panel.querySelector('[data-empty]').hidden = true;
      }
    });
    panel.querySelector('[data-reset]').addEventListener('click', () => {
      for (const select of selects) select.selectedIndex = 0;
      if (policy) policy.checked = true;
      if (history) {
        history.replaceChildren();
        panel.querySelector('[data-empty]').hidden = false;
      }
      ready();
    });
    ready();
  }
})();
