import { actionGroups } from '../templates/action-groups.mjs';
export const integrationResearch = [
  {
    id: 'p-6-1',
    title: '6.1 · Troca de ERP deixa a operação no escuro',
    context:
      'Um pedido registrado na loja precisa chegar ao estoque, ao faturamento e à expedição. Durante a troca do ERP, uma diferença de cadastro ou saldo entre sistemas pode interromper esse percurso.',
    cause:
      'Testes isolados de cada sistema podem deixar passar referências ausentes, saldos divergentes e regras usadas apenas no fluxo completo.',
    impact:
      'A operação perde visibilidade dos pedidos. Entregas atrasam e as equipes precisam conciliar registros para retomar o atendimento.',
    evidence:
      'Segundo a pesquisa, a Tennant Company migrou suas operações da América do Norte para um novo ERP em novembro de 2025. A empresa estimou um impacto de aproximadamente US$ 30 milhões nas vendas líquidas do quarto trimestre. O valor pertence ao relato empresarial.',
    source: 'Refact · análise do caso Tennant',
    url: 'https://refact.co/insights/digital-product/enterprise-system-integration',
    video: 'https://www.youtube.com/watch?v=FaMtWyn3Y8E',
    time: '03:15',
    segment: 'O trecho indicado na pesquisa aborda o impacto nas vendas informado pela empresa.',
    related: 'Engenharia de dados, testes de integração, observabilidade e gestão de mudanças.',
  },
  {
    id: 'p-6-2',
    title: '6.2 · Automação que falha sem avisar',
    context:
      'O sistema de vendas registra o envio de uma cobrança. Se o financeiro não concluir o lançamento, a automação pode continuar aparecendo como ativa enquanto os pedidos acumulam pendências.',
    cause:
      'Mudanças em campos, credenciais expiradas ou falhas no destino podem interromper o processamento depois que a origem registra o envio.',
    impact:
      'Cobranças podem ficar em aberto por dias. Sem rastreamento por pedido, o reenvio manual também pode gerar cobranças duplicadas.',
    evidence:
      'A análise da OneIO citada na pesquisa de 2025 informa que 54% das empresas do levantamento enfrentavam falhas silenciosas de integração. Trata-se de um dado setorial. O lote de pedidos da demonstração é fictício.',
    source: 'OneIO · análise do estado das integrações',
    url: 'https://www.oneio.cloud/blog/state-of-integration-solutions',
    related: 'Observabilidade, filas de mensagens, reconciliação e confiabilidade.',
  },
  {
    id: 'p-6-3',
    title: '6.3 · IA e automação presas em processos antigos',
    context:
      'Um assistente pode preencher um formulário em segundos e ainda deixar o reembolso parado nas mesmas filas de conferência e aprovação.',
    cause:
      'Automatizar uma tarefa isolada mantém transferências manuais, registros desatualizados e aprovações repetidas nas etapas seguintes.',
    impact:
      'O ganho de tempo em uma etapa pode ter pouco efeito sobre a conclusão do processo. Exceções continuam exigindo um responsável e uma decisão rastreável.',
    evidence:
      'No relatório de março de 2026 citado na pesquisa, a Deloitte informa que apenas 25% das organizações levaram 40% ou mais dos experimentos de IA à produção. O estudo contextualiza o desafio de escala. Os reembolsos e tempos da demonstração foram criados para o exercício.',
    source: 'Deloitte · Why enterprises fail to scale AI',
    url: 'https://www.deloitte.com/content/dam/assets-zone3/us/en/docs/services/consulting/2026/why-enterprises-fail-to-scale-ai.pdf',
    related: 'Design de processos, governança de dados, automação e gestão de identidade.',
  },
];

function panel(id, title, intro, actions, sections) {
  const controls = [...actions, ['reset', 'Reiniciar cenário']]
    .map(
      ([key, label]) => '<button type="button" data-command="' + key + '">' + label + '</button>',
    )
    .join('\n');
  const outputs = sections
    .map(
      ([key, label]) =>
        '<section class="sim-card"><h5>' +
        label +
        '</h5><p data-result="' +
        key +
        '"></p></section>',
    )
    .join('\n');
  const buttonPanel =
    id === 'events'
      ? actionGroups([...actions, ['reset', 'Reiniciar cenário']], 'command', [
          ['Comece pelo primeiro lote', ['send', 'fail', 'batch']],
          ['Diagnóstico após a falha', ['monitor', 'inspect']],
          ['Recuperação', ['retry', 'reset']],
        ])
      : '<div class="sim-actions">' + controls + '</div>';
  return (
    '<section class="cloud-sim" data-integration="' +
    id +
    '"><h4>' +
    title +
    '</h4>' +
    '<p>Simulação local com dados fictícios. ' +
    intro +
    '</p>' +
    buttonPanel +
    '' +
    '<p class="sim-result" role="status" data-result="status"></p><div class="sim-grid">' +
    outputs +
    '</div>' +
    '<details><summary>Histórico da simulação</summary><p data-result="history"></p></details></section>'
  );
}

export function migrationLab() {
  return panel(
    'erp',
    'Migração e integração de ERP',
    'Acompanhe o fluxo do ERP legado ao novo ERP e ao processamento dos pedidos. Confira os saldos de abertura antes de liberar o lote.',
    [
      ['migrate', 'Migrar sem validação'],
      ['process', 'Processar ou reprocessar pedidos'],
      ['audit', 'Conferir migração'],
      ['repair', 'Corrigir inconsistências'],
    ],
    [
      ['origin', 'ERP legado · referência'],
      ['target', 'ERP novo · cadastro e estoque'],
      ['orders', 'Processamento de pedidos'],
      ['audit', 'Reconciliação por ID'],
    ],
  );
}

export function eventsLab() {
  return panel(
    'events',
    'Observabilidade de uma integração',
    'Acompanhe cada pedido do sistema de vendas até o lançamento no financeiro. Depois do primeiro lote, simule uma falha e envie um novo lote.',
    [
      ['send', 'Executar integração'],
      ['fail', 'Simular falha de integração'],
      ['batch', 'Executar novo lote'],
      ['monitor', 'Monitorar integração'],
      ['inspect', 'Investigar eventos'],
      ['retry', 'Restaurar serviço e reprocessar pendências'],
    ],
    [
      ['pipeline', 'Vendas → integração → financeiro'],
      ['monitor', 'Monitoramento de consistência'],
      ['investigation', 'Investigação'],
      ['trace', 'Rastreamento por evento'],
    ],
  );
}

export function reimbursementLab() {
  return panel(
    'process',
    'Redesenho de um processo de reembolso',
    'Compare as mesmas solicitações em três fluxos. A automação aplica regras locais determinísticas. Os tempos representam minutos de trabalho por etapa.',
    [
      ['current', 'Executar processo atual'],
      ['form', 'Automatizar preenchimento'],
      ['analyze', 'Analisar processo'],
      ['design', 'Redesenhar fluxo'],
      ['run', 'Executar processo redesenhado'],
    ],
    [
      ['policy', 'Política e parâmetros'],
      ['flow', 'Percurso das solicitações'],
      ['bottleneck', 'Etapas de maior esforço'],
      ['comparison', 'Comparação de cenários'],
    ],
  );
}
