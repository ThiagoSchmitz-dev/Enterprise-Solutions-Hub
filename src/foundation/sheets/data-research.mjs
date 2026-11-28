const pipelineVideo = 'https://www.youtube.com/watch?v=-8kgmGFBlhM';
const metricsVideo = 'https://www.youtube.com/watch?v=nCxcbQ0Pyjc';

export const dataResearch = [
  {
    id: 'p-3-1',
    title: '3.1 · Pipeline falha, mas o painel parece certo',
    context:
      'Uma carga de vendas termina e o dashboard abre normalmente. Se parte dos pedidos não chegou, tanto o volume quanto a receita exibida representam apenas uma fração do negócio.',
    cause:
      'O monitoramento técnico pode registrar o fim da execução sem conferir os registros esperados na origem com os recebidos no destino.',
    impact:
      'A equipe pode ajustar compras ou metas com um total parcial. Identificar quais relatórios foram afetados exige rastrear as etapas da carga.',
    evidence:
      'Segundo o estudo de caso da Monte Carlo, a Yotpo enfrentava períodos de indisponibilidade ou baixa confiabilidade dos dados e passou a acompanhar frescor, volume, schema e linhagem. O lote de vendas da demonstração é fictício.',
    source: 'Monte Carlo · estudo de caso da Yotpo',
    url: 'https://montecarlo.ai/blog-data-observability-how-yotpo-fixes-data-quality-at-scale-with-monte-carlo',
    video: pipelineVideo,
    time: '00:56',
    segment:
      'Trecho complementar indicado pela pesquisa sobre um painel afetado por uma alteração de tabela.',
    related: 'Observabilidade de dados, confiabilidade e testes de integração.',
  },
  {
    id: 'p-3-2',
    title: '3.2 · Mudança nos dados de origem quebra relatórios',
    context:
      'Um relatório depende dos campos enviados por outro sistema. A origem pode mudar o formato enquanto o consumidor ainda espera a versão anterior.',
    cause:
      'Sem um contrato explícito entre produtor e consumidor, uma mudança de nome, tipo ou significado pode chegar ao processamento sem aviso.',
    impact:
      'O relatório pode ficar vazio ou manter números antigos, e os consumidores precisam identificar a última carga confiável.',
    evidence:
      'Na apresentação da Datadog indicada na pesquisa, uma atualização em produção sem a alteração correspondente do carimbo de modificação afetou registros e deixou um dashboard vazio. A troca de nome do campo usada abaixo é um exercício fictício.',
    source: 'Datadog · apresentação citada na pesquisa',
    url: pipelineVideo,
    video: pipelineVideo,
    time: '01:06',
    segment:
      'A pesquisa aponta este trecho para a explicação do histórico incorreto na tabela de dimensão.',
    related: 'Contratos de dados, versionamento, integração e testes de schema.',
  },
  {
    id: 'p-3-3',
    title: '3.3 · Cada área calcula a mesma métrica de um jeito',
    context:
      'Ao discutir clientes ativos, uma equipe pode medir acesso à plataforma e outra medir compras. A base pode estar íntegra e, ainda assim, as contagens divergem.',
    cause:
      'A definição do indicador precisa explicitar o evento, o período e as condições de inclusão de um cliente.',
    impact:
      'Divergências dificultam a comparação entre departamentos e atrasam decisões sobre retenção e receita.',
    evidence:
      'Na palestra da Great Expectations indicada na pesquisa, Susan Jensen descreve dados de aplicativos e de um fornecedor de atribuição que chegaram em formato inesperado, com dificuldade para localizar a origem do erro. O exemplo de cliente ativo é uma simulação editorial separada desse relato.',
    source: 'Great Expectations · palestra de Susan Jensen, DRE Con',
    url: metricsVideo,
    video: metricsVideo,
    time: '07:47',
    segment:
      'Início do relato indicado na pesquisa sobre consistência dos dados e responsabilidade entre equipes.',
    related: 'Governança de métricas, BI, modelagem e catálogos de dados.',
  },
  {
    id: 'p-3-4',
    title: '3.4 · IA recebe dados ruins e reproduz o erro em escala',
    context:
      'Uma previsão de demanda depende da qualidade do histórico de vendas. Duplicidades, lacunas e quantidades inconsistentes alteram o peso dos exemplos no ajuste.',
    cause:
      'Quando o treino recebe dados sem validação, o ajuste estatístico incorpora também os erros presentes na amostra.',
    impact:
      'Previsões enviesadas podem levar a compras excessivas ou falta de estoque. É preciso medir o erro em períodos separados do treino.',
    evidence:
      'No estudo Data Modernization and AI (HFS Research, 2026, edição disponibilizada pela IBM), 29 clientes consultados puderam indicar até três barreiras para ampliar o uso de IA. Entre eles, 48% citaram falta de arquitetura preparada, 45% apontaram lacunas de capacitação e 38% indicaram governança e segurança de dados. Os resultados do simulador vêm de um histórico fictício.',
    source: 'IBM e HFS · Data Modernization and AI (PDF)',
    url: 'https://www-api.ibm.com/adobe/assets/urn:aaid:aem:79f5183c-07b8-41c0-b4cb-6587a074005c/original/as/ibm-hz-data-modernization-ai.pdf',
    video: 'https://www.youtube.com/watch?v=2X_lU_7hefQ',
    time: '11:17',
    segment:
      'A pesquisa indica uma demonstração de monitoramento de problemas de qualidade em métricas e dashboards.',
    related: 'Qualidade de dados, aprendizado de máquina, MLOps e governança de IA.',
  },
];

const button = (id, label) => '<button type="button" data-do="' + id + '">' + label + '</button>';
const check = (id, label) =>
  '<label><input type="checkbox" data-flag="' + id + '"> ' + label + '</label>';
const card = (title, body) =>
  '<section class="sim-card"><h5>' + title + '</h5>' + body + '</section>';
const slot = (id) => '<div data-view="' + id + '"></div>';
const departments = ['Marketing', 'Comercial', 'Financeiro'];
const select = (id, label, options) =>
  '<label>' +
  label +
  '<select data-select="' +
  id +
  '">' +
  options.map((o) => '<option>' + o + '</option>').join('') +
  '</select></label>';

function lab(id, title, intro, controls, actions, details) {
  return `<section class="cloud-sim" data-lab="${id}"><h4>${title}</h4><p>${intro}</p>
    ${controls}<div class="sim-actions">${actions}${button('reset', 'Reiniciar cenário')}</div>
    <div class="sim-result" role="status" aria-atomic="true"><h5>Resultado do cenário</h5><p data-status></p></div>
    ${details}</section>`;
}

export function pipelineLab() {
  return lab(
    'pipeline',
    'Observabilidade de pipelines',
    'Concilie um lote fictício de vendas. A execução é encerrada às 10h na origem e no destino, inclusive quando a carga fica incompleta.',
    card('Monitoramento', check('monitor', 'Ativar observabilidade de volume e integridade')),
    button('fail', 'Simular falha no pipeline') +
      button('inspect', 'Investigar pipeline') +
      button('repair', 'Corrigir e reprocessar'),
    '<div class="sim-grid">' +
      card('Linhagem do lote', slot('stages')) +
      card('Dashboard de vendas', slot('sales')) +
      '</div>' +
      card('Histórico de eventos', '<ol data-events></ol>'),
  );
}

export function schemaLab() {
  return lab(
    'schema',
    'Contratos e validação de dados',
    'Processe os pedidos fictícios, altere a origem e acompanhe a última versão válida do relatório.',
    card(
      'Regras de entrada',
      check('early', 'Validar contrato na entrada') +
        select('defect', 'Condição do primeiro registro', [
          'Valores válidos',
          'Quantia enviada como texto',
          'Data inexistente',
        ]),
    ),
    button('process', 'Processar lote') +
      button('rename', 'Alterar estrutura da origem') +
      button('map', 'Recuperar o valor do pedido no relatório (total_amount → amount)'),
    '<div class="sim-grid">' +
      card('Contrato esperado', slot('contract')) +
      card('Estrutura recebida', slot('fields')) +
      '</div>' +
      slot('orders') +
      card('Relatório de receita', slot('report')),
  );
}

export function metricsLab() {
  return lab(
    'metrics',
    'Governança de indicadores empresariais',
    'Base fictícia em 31/03/2025. As janelas terminam nessa data e incluem os dois limites: 02/03 a 31/03 (30 dias) e 01/01 a 31/03 (90 dias).',
    '<div class="sim-grid">' +
      card('Investigar definição', select('inspect', 'Departamento', departments)) +
      card('Definição corporativa', select('common', 'Usar a regra de', departments)) +
      '</div>',
    button('compare', 'Comparar métricas') + button('standard', 'Aplicar definição corporativa'),
    slot('totals') + slot('members'),
  );
}

export function predictionLab() {
  return lab(
    'prediction',
    'Qualidade de dados para IA',
    'Estime a demanda semanal de um produto fictício. Uma regressão linear por mínimos quadrados ajusta a reta quantidade = intercepto + inclinação × semana. Somente o histórico de treino entra no ajuste.',
    '<div class="sim-grid">' +
      card(
        'Alterar o treino',
        check('wrong', 'Introduzir quantidade negativa') +
          check('missing', 'Omitir uma semana') +
          check('duplicate', 'Duplicar um registro') +
          check('extreme', 'Introduzir quantidade extrema'),
      ) +
      card(
        'Controles de qualidade',
        check('clean', 'Aplicar controles ao treino') +
          '<p>Semanas inteiras positivas, quantidades numéricas de 0 a 80 unidades (limite fictício do produto) e um registro por semana. Lacunas ficam sem imputação.</p>',
      ) +
      '</div>',
    button('train', 'Treinar modelo'),
    slot('training') +
      slot('quality') +
      slot('fit') +
      slot('validation') +
      '<p>O MAE é a média das diferenças absolutas entre previsão e venda observada. Excluir dados legítimos com limites inadequados também pode piorar a previsão.</p>',
  );
}
