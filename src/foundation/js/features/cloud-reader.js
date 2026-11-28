// Script clássico para que as fichas também funcionem ao abrir o HTML local.
(() => {
  const drawer = document.querySelector('.area-drawer');
  const choices = [...drawer.querySelectorAll('[data-reading]')];
  const sections = [...document.querySelectorAll('.tabs [data-section]')];
  const articles = [...document.querySelectorAll('[data-sheet]')];
  const empty = document.querySelector('.empty-region');
  let selected = null;

  function setupAvailability(panel) {
    let redundant = false;
    let phase = 'normal';
    const button = (action) => panel.querySelector('[data-action="' + action + '"]');
    function render() {
      const failed = phase !== 'normal';
      const recovered = phase === 'recovered';
      panel.querySelector('[data-primary]').textContent = failed
        ? 'Fora do ar. Aplicação web, API e banco indisponíveis nesta região.'
        : 'Operacional. Aplicação web, API e banco primário em produção.';
      panel.querySelector('[data-secondary]').textContent = !redundant
        ? 'Operacional, sem instâncias de aplicação ou cópia dos dados.'
        : recovered
          ? 'Ativa. Banco promovido e liberado para escrita. API e aplicação atendendo.'
          : 'Em espera. Aplicação e API prontas, com réplica assíncrona do banco.';
      const traffic = recovered ? 'Região B' : failed ? 'sem destino saudável' : 'Região A';
      panel.querySelector('[data-traffic]').textContent = 'Rota de tráfego · ' + traffic;
      let impact =
        'Loja disponível na região A. Uma falha regional interromperia todos os pedidos.';
      if (redundant)
        impact = 'Loja disponível na região A, com monitoramento e rota de recuperação preparados.';
      if (failed && !redundant)
        impact =
          'Pedidos interrompidos. A região B está disponível, mas faltam aplicação, dados e rota de recuperação.';
      if (phase === 'recovering')
        impact =
          'Pedidos temporariamente interrompidos. API e loja aguardam a promoção do banco e a troca de rota. Selecione “Concluir recuperação” para avançar o tempo simulado.';
      if (recovered)
        impact =
          'Pedidos retomados pela região B após a interrupção. Com replicação assíncrona, as gravações mais recentes podem ainda não ter sido copiadas.';
      panel.querySelector('[data-business]').textContent = impact;
      button('fail').disabled = failed;
      button('protect').disabled = redundant;
      button('route').disabled = phase !== 'recovering';
    }
    panel.addEventListener('click', (event) => {
      const action = event.target.closest('button')?.dataset.action;
      if (!action) return;
      if (action === 'reset' || action === 'protect') {
        redundant = action === 'protect';
        phase = 'normal';
      } else if (action === 'fail' && phase === 'normal') {
        phase = redundant ? 'recovering' : 'down';
      } else if (action === 'route' && phase === 'recovering') {
        phase = 'recovered';
      }
      render();
    });
    render();
  }

  function setupCosts(panel) {
    const cards = [...panel.querySelectorAll('[data-resource]')];
    const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
    const analyze = panel.querySelector('[data-analyze]');
    function render() {
      let before = 0,
        after = 0,
        provisioned = 0,
        originalCapacity = 0;
      const overloaded = [];
      for (const card of cards) {
        const { baseline, demand, rate } = card.dataset;
        const select = card.querySelector('select');
        if (select.selectedIndex < 0) select.value = baseline;
        const capacity = Number(select.value);
        const usage = capacity ? Math.round((Number(demand) / capacity) * 100) : 0;
        const current = capacity * Number(rate);
        before += Number(baseline) * Number(rate);
        after += current;
        provisioned += capacity;
        originalCapacity += Number(baseline);
        const insufficient = capacity < Number(demand);
        let state = usage < 50 ? 'Subutilizado' : 'Dimensionado para a demanda';
        if (!Number(demand)) state = capacity ? 'Ocioso' : 'Desligado';
        if (insufficient) {
          overloaded.push(card.querySelector('legend').textContent);
          state = 'Capacidade insuficiente';
        }
        card.dataset.state = insufficient ? 'warning' : 'normal';
        card.querySelector('[data-usage]').textContent =
          state +
          ' · ' +
          usage +
          '% de demanda sobre a capacidade · ' +
          money.format(current) +
          '/mês';
        card.querySelector('[data-advice]').hidden = !analyze.disabled;
      }
      const saved = before - after;
      const reduction = before
        ? ((100 * saved) / before).toLocaleString('pt-BR', { maximumFractionDigits: 1 })
        : '0';
      panel.querySelector('[data-bill]').textContent =
        'Original ' +
        money.format(before) +
        ' → atual ' +
        money.format(after) +
        ' por mês. Economia estimada de ' +
        money.format(saved) +
        ' (' +
        reduction +
        '%).';
      panel.querySelector('[data-capacity]').textContent =
        'Capacidade total de ' +
        originalCapacity +
        ' → ' +
        provisioned +
        ' vCPU. ' +
        (overloaded.length
          ? 'Demanda não atendida em ' +
            overloaded.join(', ') +
            '. Restaure a capacidade deste recurso.'
          : 'Cada recurso atende à sua demanda simulada.');
    }
    panel.addEventListener('change', render);
    analyze.addEventListener('click', () => {
      analyze.disabled = true;
      render();
    });
    panel.querySelector('[data-reset-cost]').addEventListener('click', () => {
      for (const card of cards) card.querySelector('select').value = card.dataset.baseline;
      analyze.disabled = false;
      render();
    });
    render();
  }

  setupAvailability(document.querySelector('[data-region]'));
  setupCosts(document.querySelector('[data-cost]'));

  function show(id, section = 'problem') {
    selected = id;
    document.querySelector('.return-area').hidden = !id;
    empty.hidden = Boolean(id);
    for (const choice of choices)
      choice.setAttribute('aria-pressed', String(choice.dataset.reading === id));
    for (const button of sections) {
      button.disabled = !id;
      button.setAttribute(
        'aria-pressed',
        String(Boolean(id) && button.dataset.section === section),
      );
    }
    for (const article of articles) {
      article.hidden = article.dataset.sheet !== id;
      for (const part of article.querySelectorAll('[data-part]'))
        part.hidden = part.dataset.part !== section;
      const slot = article.querySelector('[data-player-slot]');
      if (!slot) continue;
      if (article.hidden || section !== 'problem') {
        slot.replaceChildren();
      } else if (!slot.firstElementChild) {
        slot.append(article.querySelector('[data-player]').content.cloneNode(true));
      }
      article.scrollTop = 0;
    }
  }
  const rows = [...drawer.querySelectorAll('.area-row')];
  function record(fragment) {
    if (location.hash !== fragment)
      history.pushState(null, '', location.pathname + location.search + fragment);
  }
  function restore() {
    const [id, tab] = location.hash.slice(1).split('/');
    const choice = choices.find((button) => button.dataset.reading === id);
    const row =
      choice?.closest('.area-row') ||
      rows.find((el) => el.querySelector('summary').getAttribute('aria-controls') === id);
    for (const el of rows) el.open = el === row && !el.hidden;
    if (row && !row.hidden) drawer.open = true;
    show(choice && row.open ? id : null, tab === 'solucao' ? 'solution' : 'problem');
  }
  for (const row of rows) {
    const summary = row.querySelector('summary');
    summary.addEventListener('click', (event) => {
      event.preventDefault();
      const open = !row.open;
      for (const other of rows) other.open = open && other === row;
      show(null);
      record(open ? '#' + summary.getAttribute('aria-controls') : '');
    });
  }
  for (const choice of choices)
    choice.addEventListener('click', () => {
      show(choice.dataset.reading);
      record('#' + selected);
      if (matchMedia('(max-width:820px)').matches) sections[0].focus();
    });
  for (const tab of sections)
    tab.addEventListener('click', () => {
      if (!selected) return;
      show(selected, tab.dataset.section);
      record('#' + selected + (tab.dataset.section === 'solution' ? '/solucao' : ''));
    });
  document.querySelector('.return-area').addEventListener('click', () => {
    choices.find((b) => b.dataset.reading === selected)?.focus();
  });
  drawer.addEventListener('toggle', (event) => {
    if (event.target === drawer && !drawer.open) {
      for (const row of rows) row.open = false;
      show(null);
      record('');
    }
  });
  document.addEventListener('esh:restore-sheet', restore);
  window.addEventListener('popstate', restore);
  window.addEventListener('hashchange', restore);
  restore();
})();
