const resources = [
  {
    name: 'Aplicação web',
    type: 'Máquina virtual',
    capacity: 8,
    demand: 3,
    rate: 45,
    tip: 'Reduzir para 4 vCPU preserva a demanda deste cenário.',
  },
  {
    name: 'Banco de pedidos',
    type: 'Banco de dados',
    capacity: 4,
    demand: 3,
    rate: 80,
    tip: 'Manter 4 vCPU. Com 2 vCPU, a capacidade fica abaixo da demanda.',
  },
  {
    name: 'Homologação encerrada',
    type: 'Máquina virtual',
    capacity: 2,
    demand: 0,
    rate: 35,
    tip: 'Ambiente desativado pelo responsável do projeto, sem usuários ou dependências. Pode ser desligado.',
  },
];

function resourceCard(r) {
  return `<fieldset class="sim-card" data-resource data-demand="${r.demand}" data-rate="${r.rate}" data-baseline="${r.capacity}">
    <legend>${r.name}</legend>
    <p>${r.type} · ${r.rate} R$/vCPU por mês</p>
    <p>Demanda fixa de ${r.demand} vCPU · referência de ${r.capacity * r.rate} R$/mês</p>
    <label>Capacidade provisionada
      <select><option value="${r.capacity}">${r.capacity} vCPU · original</option>
      <option value="${r.capacity / 2}">${r.capacity / 2} vCPU · redimensionar</option>
      ${r.demand === 0 ? '<option value="0">Desligar</option>' : ''}</select>
    </label>
    <p data-usage></p><p data-advice hidden>${r.tip}</p></fieldset>`;
}

export function costSimulation() {
  return `<section class="cloud-sim" data-cost><h4>Otimização de custos</h4>
    <p>Dados e preços simulados. Compare a capacidade com a demanda antes de reduzir a fatura.</p>
    <div class="sim-actions"><button type="button" data-analyze>Analisar infraestrutura</button>
    <button type="button" data-reset-cost>Reiniciar cenário</button></div>
    <div class="sim-grid">${resources.map(resourceCard).join('')}</div>
    <div class="sim-result" role="status" aria-live="polite"><p data-bill></p><p data-capacity></p></div></section>`;
}

export function regionSimulation() {
  return `<section class="cloud-sim" data-region><h4>Disponibilidade regional</h4>
    <p>Infraestrutura e resultados simulados. A loja depende da aplicação web, da API, do banco de pedidos e de uma rota ativa de tráfego.</p>
    <div class="sim-grid">
      <section class="sim-card"><h5>Região A · principal</h5><p data-primary></p></section>
      <section class="sim-card"><h5>Região B · recuperação</h5><p data-secondary></p></section>
    </div>
    <div class="sim-actions"><button type="button" data-action="fail">Simular falha na região A</button>
    <button type="button" data-action="protect">Preparar cenário redundante</button>
    <button type="button" data-action="route">Concluir recuperação</button>
    <button type="button" data-action="reset">Reiniciar cenário</button></div>
    <div class="sim-result" role="status"><p data-traffic></p><p data-business></p></div></section>`;
}
