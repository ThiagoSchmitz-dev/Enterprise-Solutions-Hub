(() => {
  const components = ['Identidade', 'Catálogo', 'Pedidos', 'Ajuda', 'Cópia pública'];
  const apps = [
    {
      name: 'Portal de clientes',
      features: [
        { name: 'Entrar na conta', needs: ['Identidade'] },
        { name: 'Consultar ajuda', needs: ['Ajuda'] },
      ],
    },
    {
      name: 'Loja digital',
      features: [
        {
          name: 'Abrir vitrine personalizada',
          needs: ['Catálogo', 'Identidade'],
          alternative: ['Catálogo'],
          explanation: 'Vitrine pública sem personalização',
        },
        { name: 'Confirmar pedido', needs: ['Identidade', 'Pedidos'] },
      ],
    },
    {
      name: 'Plataforma de atendimento',
      features: [
        { name: 'Abrir chamado', needs: ['Identidade', 'Pedidos'] },
        {
          name: 'Consultar orientações do perfil',
          needs: ['Identidade', 'Ajuda'],
          alternative: ['Cópia pública'],
          explanation: 'Orientações gerais em cópia local anterior, sujeitas a desatualização',
        },
      ],
    },
  ];
  const healthy = () => Object.fromEntries(components.map((key) => [key, true]));
  function assess(services, isolated) {
    return apps.map((app) => {
      const features = app.features.map((f) => {
        const missing = f.needs.filter((key) => !services[key]);
        if (!missing.length)
          return { ...f, status: 'disponível', reason: 'Todos os componentes necessários operam.' };
        const fallback = isolated && f.alternative?.every((key) => services[key]);
        const reason =
          'Indisponível: ' +
          missing.join(', ') +
          '. ' +
          (fallback ? f.explanation + '.' : 'Sem caminho alternativo ativo.');
        return { ...f, status: fallback ? 'degradada' : 'indisponível', reason };
      });
      const status = features.every((f) => f.status === 'disponível')
        ? 'operacional'
        : features.every((f) => f.status === 'indisponível')
          ? 'indisponível'
          : 'degradada';
      return { name: app.name, features, status };
    });
  }
  function totals(rows) {
    const features = rows.flatMap((app) => app.features);
    return ['disponível', 'degradada', 'indisponível'].map(
      (status) => features.filter((f) => f.status === status).length,
    );
  }
  function serviceSummary(rows) {
    const [available, limited, down] = totals(rows);
    return (
      'Disponíveis: ' +
      available +
      ' · degradadas: ' +
      limited +
      ' · indisponíveis: ' +
      down +
      ' · total: ' +
      (available + limited + down) +
      ' · aplicações afetadas: ' +
      rows.filter((app) => app.status !== 'operacional').length
    );
  }
  function listen(panel, handler) {
    panel.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-step]');
      if (button && !button.disabled) handler(button.dataset.step);
    });
  }
  const output = (panel, key, value) => {
    panel.querySelector('[data-out="' + key + '"]').textContent = value;
  };
  const message = (panel, value) => {
    panel.querySelector('[data-message]').textContent = value;
  };
  function bindServices(panel) {
    let services, isolated, inspection, history;
    function reset() {
      services = healthy();
      isolated = false;
      inspection = '';
      history = [];
    }
    function render() {
      const rows = assess(services, isolated);
      output(
        panel,
        'components',
        components
          .map((k) => k + ' · ' + (services[k] ? 'operacional' : 'indisponível'))
          .join('\n') +
          '\nIsolamento ' +
          (isolated ? 'ativo' : 'desativado'),
      );
      output(
        panel,
        'apps',
        rows
          .map(
            (app) =>
              app.name +
              ' · ' +
              app.status +
              '\n' +
              app.features.map((f) => f.name + ' — ' + f.status).join('\n'),
          )
          .join('\n\n'),
      );
      output(
        panel,
        'detail',
        inspection
          ? rows
              .flatMap((app) =>
                app.features.map(
                  (f) =>
                    app.name +
                    ' / ' +
                    f.name +
                    ' · ' +
                    (inspection === 'map'
                      ? f.needs.join(' + ') +
                        (f.alternative ? ' · alternativa: ' + f.alternative.join(' + ') : '')
                      : f.reason),
                ),
              )
              .join('\n')
          : 'Selecione uma análise para inspecionar cada função.',
      );
      const outage = { ...services, Identidade: false };
      output(
        panel,
        'compare',
        'Situação atual · ' +
          serviceSummary(rows) +
          '\nFalha sem isolamento · ' +
          serviceSummary(assess(outage, false)) +
          '\nMesma falha com isolamento · ' +
          serviceSummary(assess(outage, true)),
      );
      output(panel, 'history', history.join('\n') || 'Nenhum evento.');
    }
    reset();
    render();
    listen(panel, (key) => {
      let event;
      switch (key) {
        case 'reset':
          reset();
          event = 'Cenário inicial restaurado.';
          break;
        case 'map':
          inspection = 'map';
          event = 'Mapa de dependências aberto.';
          break;
        case 'impact':
          inspection = 'impact';
          event = 'Impacto recalculado por funcionalidade.';
          break;
        case 'fail':
          services.Identidade = false;
          event = 'Falha simulada na identidade.';
          break;
        case 'isolate':
          isolated = true;
          event = 'Caminhos alternativos habilitados para a vitrine e as orientações públicas.';
          break;
        case 'restore':
          services.Identidade = true;
          event = 'Serviço de identidade restaurado.';
          break;
        default:
          return;
      }
      if (key !== 'reset')
        history = [...history, event + ' ' + serviceSummary(assess(services, isolated))].slice(-6);
      render();
      message(panel, event);
    });
  }

  const checkoutInitial = () => ({
    notebook: 1,
    case: 0,
    cpu: false,
    reuse: false,
    online: true,
    revision: 1,
    confirmed: new Set(),
    pending: null,
    last: null,
    inspect: false,
    history: [],
  });
  function timing(s) {
    // A tela carrega antes do clique. O prazo da solicitação termina na confirmação.
    const count = s.notebook + s.case;
    const load = 450,
      processing = (s.cpu ? 150 : 600) + count * (s.cpu ? 50 : 200);
    const quote = 1800,
      stock = 1100,
      duplicate = s.reuse ? 0 : quote,
      confirmation = s.online ? 650 : 250,
      paint = 120,
      timeout = 4000;
    const parallel = Math.max(quote, stock);
    const work = processing + parallel + duplicate + confirmation;
    const outcome =
      work > timeout ? 'Tempo esgotado' : s.online ? 'Confirmado' : 'Confirmação indisponível';
    return {
      load,
      processing,
      quote,
      stock,
      parallel,
      duplicate,
      confirmation,
      paint,
      timeout,
      work,
      projected: work + paint,
      perceived: Math.min(work, timeout) + paint,
      outcome,
    };
  }
  function checkoutAction(s, key) {
    if (key === 'start') {
      if (!s.notebook && !s.case) return 'Adicione um produto antes de iniciar.';
      if (s.pending) return 'Já existe uma simulação em processamento.';
      s.pending = timing(s);
      s.last = null;
      return 'Processando. Avance o relógio lógico para obter o resultado.';
    }
    if (key === 'finish') {
      if (!s.pending) return 'Nenhuma operação em processamento.';
      const result = s.pending;
      s.pending = null;
      s.last = result;
      if (result.outcome === 'Confirmado') s.confirmed.add(s.revision);
      s.history = [
        ...s.history,
        'Carrinho ' +
          s.revision +
          ' · ' +
          result.outcome +
          ' · resposta percebida ' +
          result.perceived +
          ' ms',
      ].slice(-6);
      return result.outcome + '.';
    }
    if (key === 'inspect') {
      s.inspect = true;
      return 'Etapas e caminho crítico exibidos.';
    }
    if (s.pending) return 'Conclua a operação em andamento.';
    if (key === 'cpu') s.cpu = true;
    else if (key === 'reuse') s.reuse = true;
    else if (key === 'outage') s.online = !s.online;
    else return 'Ação indisponível.';
    s.last = null;
    return 'Modelo atualizado. Execute novamente o checkout.';
  }
  function bindCheckout(panel) {
    let s = checkoutInitial();
    const selects = Array.from(panel.querySelectorAll('select'));
    function render() {
      const now = timing(s),
        base = timing({ ...s, cpu: false, reuse: false });
      const delta = base.projected - now.projected;
      output(
        panel,
        'order',
        'Carrinho ' +
          s.revision +
          ' · ' +
          s.notebook +
          ' caderno(s) e ' +
          s.case +
          ' estojo(s) · R$ ' +
          (12 * s.notebook + 8 * s.case) +
          ',00\nTentativa: ' +
          (s.pending ? 'processando' : s.last?.outcome || 'aguardando execução') +
          ' · pedidos únicos confirmados no exercício: ' +
          s.confirmed.size,
      );
      output(
        panel,
        'timing',
        'Carregamento anterior ao clique: ' +
          now.load +
          ' ms\nProcessamento da aplicação: ' +
          now.processing +
          ' ms\nTrabalho até resposta da dependência final: ' +
          now.work +
          ' ms · prazo: ' +
          now.timeout +
          ' ms\nEspera percebida após clicar, incluindo renderização: ' +
          now.perceived +
          ' ms\nConfirmação essencial ' +
          (s.online ? 'disponível' : 'indisponível'),
      );
      const stages = [
        ['Processamento', now.processing],
        ['Consulta de preço e estoque em paralelo', now.parallel],
        ['Reconsulta de preço', now.duplicate],
        ['Confirmação', now.confirmation],
      ];
      output(
        panel,
        'steps',
        s.inspect
          ? stages.map(([k, v]) => k + ' · ' + v + ' ms').join('\n') +
              '\nPreço ' +
              now.quote +
              ' ms e estoque ' +
              now.stock +
              ' ms começam juntos. O mais lento determina a espera.\nMaior etapa: ' +
              stages
                .filter(([, v]) => v === Math.max(...stages.map(([, ms]) => ms)))
                .map(([k]) => k)
                .join(' / ') +
              '. Renderização final: ' +
              now.paint +
              ' ms.'
          : 'Selecione Analisar desempenho para ver o caminho crítico.',
      );
      output(
        panel,
        'compare',
        'Mesmo carrinho e disponibilidade · duração prevista sem corte pelo prazo, incluindo renderização\nOriginal: ' +
          base.projected +
          ' ms · atual: ' +
          now.projected +
          ' ms · redução: ' +
          delta +
          ' ms (' +
          ((100 * delta) / base.projected).toFixed(1).replace('.', ',') +
          '%).\nProcessamento ' +
          (s.cpu ? 'otimizado' : 'original') +
          ' · consulta repetida ' +
          (s.reuse ? 'eliminada' : 'ativa') +
          '.',
      );
      output(panel, 'history', s.history.join('\n') || 'Nenhuma operação executada.');
      for (const select of selects) {
        select.value = String(s[select.name]);
        select.disabled = Boolean(s.pending);
      }
      for (const button of panel.querySelectorAll('[data-step]')) {
        const key = button.dataset.step;
        button.disabled =
          key === 'finish'
            ? !s.pending
            : Boolean(
                (s.pending && !['reset', 'inspect'].includes(key)) ||
                (key === 'cpu' && s.cpu) ||
                (key === 'reuse' && s.reuse),
              );
      }
    }
    render();
    panel.addEventListener('change', (e) => {
      const input = e.target,
        value = Number(input.value);
      if (
        !selects.includes(input) ||
        s.pending ||
        !Number.isInteger(value) ||
        value < 0 ||
        value > 3 ||
        s[input.name] === value
      )
        return;
      s[input.name] = value;
      s.revision++;
      s.last = null;
      render();
      message(panel, 'Carrinho atualizado.');
    });
    listen(panel, (key) => {
      if (key === 'reset') {
        s = checkoutInitial();
        message(panel, 'Carrinho e parâmetros restaurados.');
      } else message(panel, checkoutAction(s, key));
      render();
    });
  }
  const criteria = {
    labels: [
      'Rótulos associados',
      'Os textos estão ao lado dos campos. Vincule cada label ao ID para que o nome seja identificável por tecnologia assistiva.',
    ],
    button: [
      'Botão nativo com nome',
      'Um span sem texto não comunica uma ação. Use um botão de envio com nome e ativação nativa por teclado.',
    ],
    focus: [
      'Ordem natural do foco',
      'Índices positivos invertem a sequência de leitura. Remova-os e mantenha nome, e-mail, tipo e envio na ordem do documento.',
    ],
    required: [
      'Campos obrigatórios identificados',
      'Um campo pode parecer opcional. Declare required e identifique a obrigatoriedade no texto visível.',
    ],
    errors: [
      'Erros em texto vinculados',
      'Um erro genérico dificulta localizar o campo. Associe uma mensagem própria a cada campo com aria-describedby.',
    ],
    feedback: [
      'Feedback de estado',
      'Uma mudança silenciosa pode passar despercebida. Reserve uma região de status para o resultado do envio.',
    ],
  };
  const fields = (form) => Array.from(form.querySelectorAll('[data-field]'));
  function audit(form) {
    const inputs = fields(form),
      submit = form.querySelector('[data-submit]');
    return {
      labels: inputs.every((f) =>
        Array.from(form.querySelectorAll('label')).some(
          (l) => l.htmlFor === f.id && l.textContent.trim(),
        ),
      ),
      button:
        submit.tagName === 'BUTTON' &&
        submit.type === 'submit' &&
        Boolean(submit.textContent.trim()),
      focus:
        inputs.map((el) => el.dataset.field).join(',') === 'name,email,type' &&
        [...inputs, submit].every((el) => !el.hasAttribute('tabindex')),
      required: inputs.every(
        (f) =>
          f.required &&
          form
            .querySelector('[data-caption="' + f.dataset.field + '"]')
            .textContent.includes('obrigatório'),
      ),
      errors: inputs.every((f) => {
        const error = form.querySelector('[data-error="' + f.dataset.field + '"]');
        return Boolean(error.id && f.getAttribute('aria-describedby') === error.id);
      }),
      feedback: form.querySelector('[data-feedback]').getAttribute('role') === 'status',
    };
  }
  function repair(form, key) {
    const doc = form.ownerDocument;
    if (key === 'button') {
      const button = doc.createElement('button');
      button.type = 'submit';
      button.dataset.submit = '';
      button.textContent = 'Enviar solicitação fictícia';
      form.querySelector('[data-submit]').replaceWith(button);
    } else if (key === 'feedback')
      form.querySelector('[data-feedback]').setAttribute('role', 'status');
    else
      for (const f of fields(form)) {
        const caption = form.querySelector('[data-caption="' + f.dataset.field + '"]');
        if (key === 'labels') {
          const label = doc.createElement('label');
          label.dataset.caption = f.dataset.field;
          label.htmlFor = f.id;
          label.textContent = caption.textContent;
          caption.replaceWith(label);
        } else if (key === 'focus') f.removeAttribute('tabindex');
        else if (key === 'required') {
          f.required = true;
          caption.append(' (obrigatório)');
        } else if (key === 'errors') {
          const error = form.querySelector('[data-error="' + f.dataset.field + '"]');
          error.id = f.id + '-erro';
          f.setAttribute('aria-describedby', error.id);
        }
      }
  }
  function fieldError(key, value) {
    if (!value) return 'Selecione uma opção para este campo obrigatório.';
    if (key === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
      return 'Selecione o e-mail fictício completo.';
    return '';
  }
  function bindAccessibility(panel) {
    const template = panel.querySelector('[data-example]'),
      practice = panel.querySelector('[data-practice]'),
      select = panel.querySelector('[name="criterion"]');
    let form, initial, inspected;
    function render() {
      const results = audit(form),
        key = select.value;
      const passed = Object.values(results).filter(Boolean).length,
        total = Object.keys(results).length;
      output(
        panel,
        'criteria',
        passed +
          ' de ' +
          total +
          ' critérios atendidos para liberar o formulário.\n' +
          Object.entries(results)
            .map(([id, ok]) => criteria[id][0] + ' · ' + (ok ? 'atendido' : 'pendente'))
            .join('\n'),
      );
      const elements = { labels: 'name', focus: 'name', required: 'email', errors: 'email' };
      const selector =
        key === 'button'
          ? '[data-submit]'
          : key === 'feedback'
            ? '[data-feedback]'
            : '[data-field="' + elements[key] + '"]';
      const element = form.querySelector(selector);
      const sample = element.cloneNode(element.tagName === 'BUTTON').outerHTML;
      output(
        panel,
        'inspection',
        inspected
          ? criteria[key][0] + ' · ' + criteria[key][1] + '\nElemento na versão atual: ' + sample
          : 'Selecione um critério e inspecione o elemento correspondente.',
      );
      output(
        panel,
        'compare',
        'Inicial: ' +
          initial +
          '/' +
          total +
          ' critérios atendidos · atual: ' +
          passed +
          '/' +
          total +
          ' · pendentes: ' +
          (total - passed) +
          '. Estes testes cobrem apenas as propriedades demonstradas.',
      );
      panel.querySelector('[data-step="fix"]').disabled = results[key];
      if (passed === total && !practice.contains(form)) {
        practice.replaceChildren(form);
        return true;
      }
      return false;
    }
    function reset() {
      practice.replaceChildren();
      form = template.content.querySelector('form').cloneNode(true);
      initial = Object.values(audit(form)).filter(Boolean).length;
      select.selectedIndex = 0;
      inspected = false;
      render();
    }
    reset();
    select.addEventListener('change', () => {
      inspected = true;
      render();
    });
    listen(panel, (key) => {
      if (key === 'reset') {
        reset();
        message(panel, 'Prévia protegida restaurada.');
        return;
      }
      inspected = true;
      if (key === 'fix') repair(form, select.value);
      const ready = render();
      message(
        panel,
        ready
          ? 'Formulário corrigido disponível abaixo. Use Tab para percorrer os campos.'
          : key === 'fix'
            ? 'Correção aplicada ao HTML do exemplo.'
            : key === 'audit'
              ? 'Critérios avaliados no HTML da versão atual.'
              : 'Elemento inspecionado.',
      );
    });
    practice.addEventListener('change', (e) => {
      if (!e.target.matches('[data-field]')) return;
      e.target.removeAttribute('aria-invalid');
      form.querySelector('[data-error="' + e.target.dataset.field + '"]').textContent = '';
      form.querySelector('[data-feedback]').textContent = 'Seleção alterada. Envie para validar.';
    });
    practice.addEventListener('submit', (e) => {
      e.preventDefault();
      let first = null;
      for (const f of fields(form)) {
        const error = fieldError(f.dataset.field, f.value);
        form.querySelector('[data-error="' + f.dataset.field + '"]').textContent = error;
        if (error) {
          f.setAttribute('aria-invalid', 'true');
          first ??= f;
        } else f.removeAttribute('aria-invalid');
      }
      form.querySelector('[data-feedback]').textContent = first
        ? 'Revise os campos indicados.'
        : 'Solicitação fictícia concluída localmente.';
      first?.focus();
    });
  }
  if (typeof module !== 'undefined' && module.exports)
    module.exports = {
      healthy,
      assess,
      totals,
      timing,
      checkoutInitial,
      checkoutAction,
      audit,
      repair,
      fieldError,
    };
  if (typeof document !== 'undefined') {
    for (const panel of document.querySelectorAll('[data-web-lab]')) {
      ({ services: bindServices, checkout: bindCheckout, access: bindAccessibility })[
        panel.dataset.webLab
      ](panel);
    }
  }
})();
