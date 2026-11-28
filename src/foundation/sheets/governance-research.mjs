import { actionGroups } from '../templates/action-groups.mjs';
const video = (id) => 'https://www.youtube.com/watch?v=' + id;
export const governanceResearch = [
  {
    id: 'p-13-1',
    title: '13.1 · Funcionários usam IA sem controle',
    context:
      'Uma equipe usa ferramentas de IA antes da avaliação corporativa. Documentos internos podem passar por contas pessoais, sem registro de finalidade ou responsável.',
    cause:
      'O trabalho demanda respostas rápidas. Quando a alternativa aprovada demora a chegar, departamentos podem adotar ferramentas por conta própria.',
    impact:
      'A organização perde visibilidade sobre quem compartilha informações, quais controles se aplicam e quando revisar cada autorização.',
    evidence:
      'Segundo a pesquisa fornecida, a OneTrust consultou 1.200 líderes em 2026. O levantamento relata que 33% das organizações observaram uso de IA não aprovada por demora na disponibilidade das ferramentas ou dos processos autorizados. O dado é setorial.',
    source: 'OneTrust · AI-Ready Governance Report 2026',
    url: 'https://www.onetrust.com/resources/onetrust-2026-ai-ready-governance-report/',
    video: video('OHhqbHGQPMk'),
    time: '13:19',
    segment:
      'A pesquisa indica o trecho sobre as implicações do uso de IA fora da governança corporativa.',
    related: 'Governança de IA, privacidade, segurança de fornecedores e gestão de acessos.',
  },
  {
    id: 'p-13-2',
    title: '13.2 · Um fornecedor compromete muitos clientes',
    context:
      'Um serviço pode depender de uma empresa contratada por seu fornecedor. Sem conhecer essa relação, a equipe tem dificuldade para determinar o alcance de um comunicado de incidente.',
    cause:
      'O cadastro inicial do contrato pode omitir subfornecedores, categorias de dados e responsabilidades pela notificação.',
    impact:
      'A organização demora a identificar serviços potencialmente afetados, pedir evidências e informar os responsáveis.',
    evidence:
      'A pesquisa cita o incidente de 2023 envolvendo o MOVEit. Organizações que dependiam da ferramenta por meio de terceiros também foram afetadas. O vídeo indicado apresenta uma análise retrospectiva do caso.',
    source: 'Análise do caso MOVEit · vídeo da pesquisa',
    url: video('1hFYNa3nJbc'),
    video: video('1hFYNa3nJbc'),
    time: '06:22',
    segment: 'O trecho indicado aborda o alcance do incidente na cadeia de fornecedores.',
    related: 'Risco de terceiros, continuidade e governança de dados.',
  },
  {
    id: 'p-13-3',
    title: '13.3 · Pessoas e sistemas têm acesso demais',
    context:
      'Mudanças de função, saídas de funcionários e novas integrações podem deixar permissões antigas vinculadas a pessoas e contas de serviço.',
    cause:
      'Concessões diretas e papéis herdados se acumulam. Sem revisão periódica, a empresa perde o vínculo entre necessidade, justificativa e acesso.',
    impact:
      'Uma conta pode alcançar sistemas além de sua atribuição. A auditoria encontra dificuldade para reconstruir quem autorizou o acesso e por quê.',
    evidence:
      'A pesquisa cita um levantamento global da Okta em 2026 com 306 líderes de segurança sobre identidade e agentes de IA. Os 31% mencionados referem-se ao alinhamento pleno com a diretoria sobre o risco de IA aceitável. O levantamento é setorial.',
    source: 'Okta · Global CISO Insights 2026',
    url: 'https://www.okta.com/newsroom/articles/global-ciso-insights-2026/',
    video: video('k7InSskWKSw'),
    time: '02:00',
    segment:
      'O entrevistado discute como descobrir quem tem acesso e se a permissão continua adequada.',
    related: 'Gestão de identidades, auditoria, RH e gestão de privilégios.',
  },
];

const panels = [
  [
    'ai',
    'Governança corporativa de IA',
    'Selecione uma solicitação e confronte o uso proposto com o inventário. Registre os controles antes de autorizar.',
    'Solicitação',
    [
      ['audit', 'Auditar ferramentas de IA'],
      ['evaluate', 'Avaliar conformidade'],
      ['control', 'Registrar controle'],
      ['authorize', 'Solicitar autorização'],
      ['exception', 'Registrar exceção de sete dias'],
      ['advance', 'Avançar sete dias'],
      ['review', 'Revisar autorizações'],
    ],
  ],
  [
    'vendors',
    'Governança de fornecedores',
    'Investigue o caminho entre uma empresa e seus prestadores. Um comunicado abre uma investigação sobre serviços e dados potencialmente afetados.',
    'Fornecedor',
    [
      ['audit', 'Analisar cadeia de fornecedores'],
      ['incident', 'Registrar incidente do fornecedor'],
      ['map', 'Mapear impacto potencial'],
      ['control', 'Aplicar medida selecionada'],
      ['evaluate', 'Registrar avaliação'],
      ['review', 'Reavaliar riscos'],
    ],
  ],
  [
    'access',
    'Governança de identidades e acessos',
    'Compare as permissões efetivas com a função atual. Escolha uma permissão para revisar sua origem e registrar a decisão.',
    'Identidade',
    [
      ['audit', 'Analisar acessos'],
      ['hire', 'Registrar admissão de Analista Céu'],
      ['move', 'Alterar departamento'],
      ['inspect', 'Verificar menor privilégio'],
      ['grant', 'Aprovar acesso necessário'],
      ['revoke', 'Revogar acesso excedente'],
      ['justify', 'Solicitar justificativa'],
      ['exception', 'Encaminhar exceção'],
      ['advance', 'Avançar sete dias'],
      ['exit', 'Registrar desligamento'],
      ['deprovision', 'Desprovisionar identidade'],
      ['service', 'Revisar conta de serviço'],
    ],
  ],
];
export function governanceLab(index) {
  const [key, title, intro, selection, actions] = panels[index];
  const button = ([action, label]) =>
    '<button type="button" data-decision="' + action + '">' + label + '</button>';
  const selector = (name, label) =>
    '<label>' + label + ' <select name="' + name + '"></select></label>';
  return (
    '<section class="cloud-sim" data-governance="' +
    key +
    '"><h4>' +
    title +
    '</h4><p>' +
    intro +
    '</p><p>Empresa e dados fictícios. As decisões são locais e seguem as regras deste exercício.</p>' +
    selector('record', selection) +
    (key === 'access' ? '<p data-identity-guide></p>' : '') +
    selector(
      'option',
      ['Controle a registrar', 'Medida de governança', 'Permissão para revisão'][index],
    ) +
    (key === 'access'
      ? actionGroups([...actions, ['reset', 'Reiniciar cenário']], 'decision', [
          ['Admissão e transferência · mudança de área para funcionários ativos', ['hire', 'move']],
          [
            'Revisão de permissões',
            ['audit', 'inspect', 'grant', 'revoke', 'justify', 'exception', 'advance'],
          ],
          ['Desligamento · encerre o vínculo antes de revogar os acessos', ['exit', 'deprovision']],
          ['Revisão exclusiva de conta de serviço', ['service']],
          ['Cenário inicial', ['reset']],
        ])
      : '<div class="sim-actions">' +
        [...actions, ['reset', 'Reiniciar cenário']].map(button).join('') +
        '</div>') +
    '<p class="sim-result" role="status" data-feedback></p>' +
    '<div class="sim-grid">' +
    [
      ['detail', 'Registro selecionado'],
      ['rules', 'Regras e critérios'],
      ['comparison', 'Indicadores · inicial → atual'],
      ['residual', 'Pendências e exposição residual'],
      ['history', 'Histórico de decisões'],
    ]
      .map(
        ([out, label]) =>
          '<section class="sim-card"><h5>' +
          label +
          '</h5><div data-report="' +
          out +
          '"></div></section>',
      )
      .join('') +
    '</div></section>'
  );
}
