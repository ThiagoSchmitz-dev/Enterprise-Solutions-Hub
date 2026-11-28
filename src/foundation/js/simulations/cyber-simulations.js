// Exercícios locais e determinísticos. O histórico existe somente no painel aberto nesta página.
(() => {
  function setup(panel) {
    const find = (selector) => panel.querySelector(selector);
    const step = (name) => find('[data-step="' + name + '"]');
    const enabled = (name) => find('[data-option="' + name + '"]').checked;
    const say = (message) => {
      find('[data-feedback]').textContent = message;
    };
    function record(message) {
      const item = document.createElement('li');
      item.textContent = message;
      find('[data-events]').append(item);
      find('[data-empty-history]').hidden = true;
      say(message);
    }
    return { panel, find, step, enabled, say, record };
  }

  function access({ find, enabled, say, record }) {
    function configure() {
      const controls = ['Senha reconhecida'];
      if (enabled('mfa')) controls.push('segundo fator obrigatório');
      if (enabled('device')) controls.push('dispositivo cadastrado obrigatório');
      find('[data-protection]').textContent = controls.join(' · ') + '.';
      say('Aguardando tentativa. Nenhuma sessão aberta.');
    }
    function attempt() {
      const missing = [];
      if (enabled('mfa')) missing.push('segundo fator ausente');
      if (enabled('device')) missing.push('dispositivo sem cadastro');
      record(
        missing.length
          ? 'Acesso negado. Senha reconhecida, mas ' + missing.join(' e ') + '.'
          : 'Acesso autorizado no exercício. A senha comprometida foi reconhecida e nenhum controle adicional foi exigido.',
      );
    }
    return { reset: configure, change: configure, attempt };
  }

  const processes = [
    { label: 'Pedidos', dependency: 'recepção de solicitações', fallback: 'queue' },
    { label: 'Cobranças', dependency: 'validação remota' },
    { label: 'Avisos de entrega', dependency: 'transmissão ao parceiro', fallback: 'alternate' },
    { label: 'Consulta ao catálogo local', dependency: null },
  ];

  function supplier({ find, step, enabled, say, record }) {
    let online, plan, interruption, pending, completed;
    function render() {
      find('[data-supplier-state]').textContent = online ? 'Operacional.' : 'Indisponível.';
      find('[data-counts]').textContent =
        'Pedidos pendentes: ' + pending.size + '. Processados após restauração: ' + completed + '.';
      const list = find('[data-processes]');
      list.replaceChildren();
      for (const process of processes) {
        let state = 'Disponível';
        if (!online && process.dependency) {
          state = 'Indisponível';
          if (process.fallback === 'queue' && plan.queue)
            state = 'Degradado · recepção local; processamento pendente';
          if (process.fallback === 'alternate' && plan.alternate)
            state = 'Disponível pelo canal alternativo';
        }
        const row = document.createElement('li');
        const route = process.dependency
          ? 'Ponte / ' + process.dependency
          : 'sistema interno independente';
        row.textContent = process.label + ' — ' + route + ' — ' + state + '.';
        list.append(row);
      }
      step('interrupt').disabled = !online;
      step('restore').disabled = online;
    }
    function reset() {
      online = true;
      plan = {};
      interruption = 0;
      pending = new Set();
      completed = 0;
      render();
      say('Fornecedor operacional. Plano de continuidade desativado.');
    }
    function interrupt() {
      if (!online) return;
      online = false;
      plan = { queue: enabled('queue'), alternate: enabled('alternate') };
      const id = 'P-' + ++interruption;
      if (plan.queue) pending.add(id);
      render();
      const disposition = plan.queue
        ? id + ' recebido na fila, aguardando processamento.'
        : id + ' não recebido; seria necessário reapresentá-lo.';
      record(
        'Interrupção ' +
          interruption +
          '. ' +
          disposition +
          ' ' +
          (plan.alternate ? 'Avisos seguem pelo canal alternativo.' : 'Avisos interrompidos.') +
          ' Cobranças aguardam o fornecedor.',
      );
    }
    function restore() {
      if (online) return;
      online = true;
      const ids = [...pending];
      completed += ids.length;
      pending.clear();
      render();
      record(
        'Fornecedor restaurado. ' +
          (ids.length
            ? 'Pedidos processados uma vez: ' + ids.join(', ') + '.'
            : 'Nenhum pedido em fila para processar.'),
      );
    }
    return {
      reset,
      interrupt,
      restore,
      change: () =>
        say(
          'Configuração preparada para a próxima interrupção. O painel de dependências mostra o cenário atual.',
        ),
    };
  }

  const request = {
    sender: 'Diretoria financeira da Linha Clara',
    recipient: 'Oficina do Vale',
    amount: 18000,
    urgent: true,
    channel: 'mensagem avulsa',
    expectedChannel: 'fluxo de compras',
    recipientChanged: true,
    directoryConfirmed: false,
    ledgerApproved: false,
  };
  const threshold = 10000;
  function payment({ find, step, enabled, say, record }) {
    let verified, reviewed, inspected;
    const dualRequired = () => enabled('dual') && request.amount >= threshold;
    function render() {
      find('[data-request]').textContent =
        'Remetente declarado: ' +
        request.sender +
        '. Destinatário: ' +
        request.recipient +
        '. Valor fictício: ' +
        request.amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) +
        '. Prioridade: ' +
        (request.urgent ? 'urgente' : 'normal') +
        '. Canal: ' +
        request.channel +
        '.';
      const origin = verified
        ? 'Diretoria consultada pelo cadastro: pedido não reconhecido.'
        : 'Identidade declarada ainda não confirmada.';
      const second = reviewed
        ? 'Controladoria consultada: autorização recusada.'
        : dualRequired()
          ? 'Segunda aprovação pendente.'
          : 'Segunda aprovação não exigida.';
      find('[data-approval]').textContent = origin + ' ' + second;
      step('verify').disabled = verified;
      step('review').disabled = !dualRequired() || reviewed;
      step('inspect').disabled = inspected;
    }
    function reset() {
      verified = false;
      reviewed = false;
      inspected = false;
      find('[data-signals]').textContent = '';
      render();
      say('Solicitação recebida para análise. Nenhuma movimentação financeira.');
    }
    function inspect() {
      if (inspected) return;
      const signs = [];
      if (request.urgent) signs.push('urgência incomum');
      if (request.channel !== request.expectedChannel)
        signs.push('pedido fora do fluxo de compras');
      if (request.recipientChanged) signs.push('dados do destinatário alterados sem confirmação');
      signs.push(
        verified ? 'diretoria não reconhece a ordem' : 'identidade sem confirmação independente',
      );
      inspected = true;
      find('[data-signals]').textContent = 'Sinais na análise: ' + signs.join(', ') + '.';
      render();
      record('Análise registrada. ' + signs.join(' · ') + '.');
    }
    function verify() {
      if (verified) return;
      verified = true;
      render();
      record(
        'Bloqueada. No canal previamente cadastrado, a diretoria informa que não autorizou este pedido.',
      );
    }
    function review() {
      if (!dualRequired() || reviewed) return;
      reviewed = true;
      render();
      record(
        'Bloqueada pela controladoria. O segundo responsável consultou o registro interno e recusou a solicitação sem ordem válida.',
      );
    }
    function evaluate() {
      if ((verified && !request.directoryConfirmed) || (reviewed && !request.ledgerApproved)) {
        record('Bloqueada. A recusa independente permanece válida para esta solicitação.');
      } else if (dualRequired()) {
        record('Retida. O valor exige confirmações independentes da diretoria e da controladoria.');
      } else {
        record(
          'Exposição a fraude. O fluxo sem conferência aceitaria a declaração do solicitante. Nenhum pagamento foi realizado.',
        );
      }
    }
    return {
      reset,
      inspect,
      verify,
      review,
      evaluate,
      change: () => {
        render();
        say('Política atualizada. Avalie novamente a mesma solicitação.');
      },
    };
  }

  const exercises = { access, supplier, payment };
  for (const panel of document.querySelectorAll('[data-cyber]')) {
    const ui = setup(panel);
    const actions = exercises[panel.dataset.cyber](ui);
    function reset() {
      for (const field of panel.querySelectorAll('[data-option]'))
        field.checked = field.defaultChecked;
      ui.find('[data-events]').replaceChildren();
      ui.find('[data-empty-history]').hidden = false;
      actions.reset();
    }
    panel.addEventListener('click', (event) => {
      const control = event.target.closest('button[data-step]');
      if (!control || control.disabled) return;
      if (control.dataset.step === 'reset') reset();
      else actions[control.dataset.step]();
    });
    panel.addEventListener('change', actions.change);
    reset();
  }
})();
