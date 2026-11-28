import { actionGroups } from '../templates/action-groups.mjs';
import model from '../js/simulations/industrial-simulations.js';

const epson =
  'https://press.epson.eu/en_EU/news/integration-challenges-limit-adoption-of-industrial-robots-new-epson-europe-research-finds/';
export const industrialResearch = [
  {
    id: 'p-7-1',
    title: '7.1 · Falta de técnicos para robôs',
    context:
      'Uma fábrica pode ter orçamento para robótica e ainda assim aguardar pessoas com as competências necessárias para integrar e acompanhar seus equipamentos.',
    cause:
      'A adoção de robôs exige conhecimento de várias disciplinas. Empresas menores podem depender de poucos especialistas, com horas já comprometidas.',
    impact:
      'Demandas ficam sem responsável, projetos atrasam e a capacidade comprada pode demorar a entrar em uso.',
    evidence:
      'No levantamento de mercado da Epson Europe de novembro de 2026 citado na pesquisa, 43% dos fabricantes consultados relataram dificuldade para contratar especialistas em engenharia ou automação. Para 22%, a escassez de pessoal qualificado atrasava projetos.',
    source: 'Epson Europe · levantamento sobre adoção de robótica',
    url: epson,
    video: 'https://www.youtube.com/watch?v=Z7hGRrMJ4r0',
    time: '05:52',
    segment: 'O trecho indicado aborda a dificuldade de encontrar operadores e programadores.',
    related: 'Capacitação técnica, planejamento de equipes e simulação digital.',
  },
  {
    id: 'p-7-2',
    title: '7.2 · Robô para e produção espera',
    context:
      'Quando a embalagem depende de uma estação robotizada, uma indisponibilidade nessa estação interrompe a saída de produtos da linha.',
    cause:
      'Sem registros do momento da parada, a equipe de suporte pode ter pouca informação para distinguir a estação afetada das etapas que apenas aguardam.',
    impact:
      'A fábrica acumula tempo parado e pode atrasar pedidos. O histórico de estados ajuda a equipe habilitada a priorizar o atendimento.',
    evidence:
      'Em um caso publicado pela Plant Engineering em 2025, a Pearson Packaging Systems utilizou registros e imagens remotas para diagnosticar a parada de um robô de embalagem de um cliente.',
    source: 'Plant Engineering · caso Pearson Packaging Systems',
    url: 'https://www.plantengineering.com/case-study-how-to-slash-downtime-and-empower-automation-with-remote-robotics/',
    video: 'https://www.youtube.com/watch?v=QWn6qAFSwtA',
    time: '37:15',
    segment:
      'O vídeo complementar indicado na pesquisa discute o tempo de produção perdido por paradas não planejadas.',
    related: 'Observabilidade industrial, suporte técnico e planejamento de continuidade.',
  },
  {
    id: 'p-7-3',
    title: '7.3 · Robô não se encaixa na fábrica antiga',
    context:
      'Uma nova estação precisa receber ordens que o sistema legado consiga fornecer e que o destino consiga interpretar.',
    cause:
      'Sistemas adquiridos em épocas diferentes podem representar a mesma ordem com identificadores, tipos e regras de validação diferentes. A implantação também depende do espaço e da infraestrutura existentes.',
    impact:
      'Incompatibilidades podem atrasar o projeto e exigir adaptações antes que a estação possa integrar a linha.',
    evidence:
      'No levantamento da Epson Europe citado na pesquisa, 21% dos fabricantes apontaram a integração com a produção existente como uma das maiores barreiras à adoção de robôs.',
    source: 'Epson Europe · barreiras de integração',
    url: epson,
    video: 'https://www.youtube.com/watch?v=RBuKtWdA3JY',
    time: '01:15',
    segment:
      'O trecho indicado do caso Inland Packaging apresenta a restrição de tempo de parada durante a implantação.',
    related: 'Contratos de dados, integração de sistemas e planejamento industrial.',
  },
  {
    id: 'p-7-4',
    title: '7.4 · Investimento em robô não mostra retorno claro',
    context:
      'Antes de aprovar a automação, uma indústria precisa estimar se a demanda e os benefícios previstos sustentam o investimento.',
    cause:
      'Utilização, treinamento, manutenção e custos operacionais variam. Uma estimativa baseada apenas na aquisição deixa de fora parte do desembolso.',
    impact:
      'A empresa pode adiar o projeto ou comprometer recursos em uma aplicação cujo benefício fica aquém do esperado.',
    evidence:
      'O relatório preliminar de robótica da Special Competitive Studies Project citado na pesquisa de 2026 aponta restrições de capital, lacunas de conhecimento técnico e incerteza sobre o retorno, especialmente entre fabricantes pequenos e médios.',
    source: 'SCSP · relatório preliminar de robótica',
    url: 'https://www.scsp.ai/robotics-preliminary-report/',
    related: 'Análise de custos, planejamento de capacidade e previsão de demanda.',
  },
];

function select(key, label, options) {
  return (
    '<label class="sim-card">' +
    label +
    '<select data-field="' +
    key +
    '">' +
    options.map(([v, l]) => '<option value="' + v + '">' + l + '</option>').join('') +
    '</select></label>'
  );
}
function panel(key, title, intro, inputs, actions, outputs) {
  const buttons = [...actions, ['reset', 'Reiniciar cenário']].map(
    ([id, text]) => '<button type="button" data-command="' + id + '">' + text + '</button>',
  );
  const financeSummary =
    key === 'finance'
      ? '<section class="sim-card"><h5>Retorno do cenário selecionado</h5><p data-result="summary"></p></section>'
      : '';
  const cards = outputs
    .filter(([id]) => !financeSummary || id !== 'summary')
    .map(
      ([id, label]) =>
        '<section class="sim-card"><h5>' +
        label +
        '</h5><p data-result="' +
        id +
        '"></p></section>',
    );
  const buttonPanel =
    key === 'line'
      ? actionGroups([...actions, ['reset', 'Reiniciar cenário']], 'command', [
          ['Operação e parada', ['cycle', 'stop']],
          ['Diagnóstico após a parada', ['inspect', 'monitor', 'triage']],
          ['Recuperação', ['recover', 'reset']],
        ])
      : '<div class="sim-actions">' + buttons.join('') + '</div>';
  return (
    '<section class="cloud-sim" data-industrial="' +
    key +
    '"><h4>' +
    title +
    '</h4><p>Dados, equipamentos e resultados fictícios. ' +
    intro +
    '</p>' +
    (inputs ? '<div class="sim-grid">' + inputs + '</div>' : '') +
    buttonPanel +
    financeSummary +
    '<p class="sim-result" role="status" data-result="status"></p><div class="sim-grid">' +
    cards.join('') +
    '</div></section>'
  );
}

export function teamLab() {
  const inputs =
    select(
      'person',
      'Profissional',
      model.staff.map((p) => [p.id, p.id]),
    ) +
    select(
      'task',
      'Demanda',
      model.tasks.map((t) => [t.id, t.id + ' · ' + t.name]),
    ) +
    select(
      'skill',
      'Competência de formação',
      model.skills.map((s) => [s, s]),
    );
  return panel(
    'team',
    'Planejamento da equipe de robótica',
    'Analise a cobertura e distribua as demandas. A escassez reduz pela metade as horas ainda não reservadas para formação. Cada curso consome 2 h e registra uma competência apenas para este exercício.',
    inputs,
    [
      ['assign', 'Atribuir ou redistribuir'],
      ['release', 'Liberar demanda'],
      ['short', 'Reduzir disponibilidade'],
      ['plan', 'Planejar capacitação'],
      ['finish', 'Concluir formação simulada'],
    ],
    [
      ['summary', 'Cobertura no período'],
      ['people', 'Equipe e disponibilidade'],
      ['tasks', 'Demandas por prioridade'],
    ],
  );
}
export function lineLab() {
  return panel(
    'line',
    'Monitoramento e diagnóstico da linha',
    'A linha depende das três estações, sem estoque intermediário. Cada ciclo avança 10 minutos lógicos a 3 unidades por minuto quando toda a linha está disponível. A recuperação representa um atendimento externo já encerrado.',
    '',
    [
      ['cycle', 'Executar ciclo'],
      ['stop', 'Simular parada'],
      ['inspect', 'Analisar eventos'],
      ['monitor', 'Ativar monitoramento'],
      ['triage', 'Executar triagem'],
      ['recover', 'Registrar recuperação concluída'],
    ],
    [
      ['stations', 'Fluxo da linha'],
      ['summary', 'Produção no período'],
      ['alerts', 'Monitoramento e suporte'],
      ['events', 'Histórico de transições'],
    ],
  );
}
export function contractLab() {
  return panel(
    'contract',
    'Compatibilidade entre legado e estação',
    'A gestão de ordens recebe cinco registros do legado. Selecione os campos equivalentes para a estação digital e teste o lote novamente. Requisitos mecânicos, elétricos e de segurança exigem validação especializada externa.',
    select(
      'field',
      'Mapeamento de campo',
      model.fields.map((f) => [f.dest, f.source + ' → ' + f.dest]),
    ),
    [
      ['analyze', 'Verificar compatibilidade'],
      ['test', 'Executar teste de integração'],
      ['mapping', 'Aplicar ou remover mapeamento'],
      ['convert', 'Alternar conversão de quantidade'],
    ],
    [
      ['contract', 'Interfaces e regras'],
      ['checks', 'Compatibilidade por campo'],
      ['records', 'Ordens recebidas e resultados'],
      ['summary', 'Resultado do lote'],
    ],
  );
}
export function financeLab() {
  const inputs = Object.entries(model.assumptions)
    .map(
      ([k, [label, min, max]]) =>
        '<label class="sim-card">' +
        label +
        '<input type="number" step="1" min="' +
        min +
        '" max="' +
        max +
        '" data-field="' +
        k +
        '"></label>',
    )
    .join('');
  return panel(
    'finance',
    'Viabilidade econômica em robótica',
    'Use reais inteiros. O aporte inclui aquisição e capacitação uma vez, no ano zero. O benefício líquido anual desconta operação e manutenção. O ROI divide o resultado acumulado pelo aporte, e o payback simples divide o aporte pelo benefício líquido anual positivo.',
    inputs,
    Object.keys(model.presets).map((s) => [s, s]),
    [
      ['summary', 'Resultado das premissas atuais'],
      ['cash', 'Fluxo de caixa anual'],
      ['risk', 'Riscos e sensibilidade'],
      ['comparison', 'Cenários de referência'],
    ],
  );
}
