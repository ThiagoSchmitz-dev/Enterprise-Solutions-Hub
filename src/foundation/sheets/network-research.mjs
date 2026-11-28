import { actionGroups } from '../templates/action-groups.mjs';
export const networkResearch = [
  {
    id: 'p-10-1',
    title: '10.1 · Atualização escondida derruba serviços globais',
    context:
      'E-mail, atendimento e documentos podem depender do mesmo gateway. Uma mudança nesse componente pode interromper várias atividades de uma vez.',
    cause:
      'Um defeito latente pode aparecer apenas quando a distribuição do tráfego ou a capacidade disponível muda.',
    impact:
      'Equipes perdem acesso a ferramentas de trabalho e precisam identificar quais serviços ainda atendem clientes.',
    evidence:
      'Segundo a reportagem da TechTarget, a interrupção do Microsoft 365 iniciada em 12 de novembro de 2026 foi associada, em uma análise preliminar, a um defeito introduzido em julho, mudanças no tráfego e menor capacidade dos gateways.',
    source: 'TechTarget · relato da interrupção',
    url: 'https://www.techtarget.com/news/everything-is-down-what-a-week-of-outages-exposed/875381/',
    video: 'https://www.youtube.com/watch?v=b3kU9-VypV8',
    time: '02:52',
    segment:
      'O trecho indicado na pesquisa discute o comportamento do gateway durante a interrupção.',
    related: 'Observabilidade, gestão de capacidade e testes de implantação.',
  },
  {
    id: 'p-10-2',
    title: '10.2 · Erro humano em sincronização para o sistema',
    context:
      'Quando um serviço depende de uma cópia atualizada de seus registros, uma sincronização incorreta pode tornar essa cópia incompleta.',
    cause:
      'Uma alteração sem conferência de conteúdo e versão pode propagar dados ausentes ou inconsistentes.',
    impact: 'A operação pode precisar suspender atividades até identificar uma versão confiável.',
    evidence:
      'Em janeiro de 2023, após a interrupção do NOTAM nos Estados Unidos, a FAA informou que sua análise preliminar identificou exclusão acidental de arquivos durante um trabalho de sincronização. As decolagens foram retomadas gradualmente.',
    source: 'FAA · comunicado de janeiro de 2023',
    url: 'https://www.faa.gov/newsroom/faa-notam-statement',
    related: 'Recuperação de desastres, bancos de dados e controle de mudanças.',
  },
  {
    id: 'p-10-3',
    title: '10.3 · Mudança de configuração derruba a internet',
    context:
      'Clientes de uma plataforma de rede podem perder acesso aos seus serviços quando uma alteração compartilhada afeta o processamento de solicitações.',
    cause:
      'Uma regra publicada sem verificar todos os destinos pode tornar parte de uma aplicação inacessível.',
    impact:
      'Sites e aplicativos dependentes ficam indisponíveis. O operador precisa identificar a mudança e recuperar uma configuração válida.',
    evidence:
      'A pesquisa cita a interrupção da Cloudflare de 18 de novembro de 2025 e relaciona o incidente a um arquivo de configuração gerado que cresceu além do esperado. O exercício usa uma tabela inventada para demonstrar a validação de mudanças.',
    source: 'Vídeo de referência da pesquisa · interrupção da Cloudflare',
    url: 'https://www.youtube.com/watch?v=tF_4baiIUiQ',
    video: 'https://www.youtube.com/watch?v=tF_4baiIUiQ',
    time: '01:55',
    segment:
      'O trecho indicado na pesquisa apresenta a relação entre a mudança de configuração e a interrupção.',
    related: 'Infraestrutura como código, testes de configuração e observabilidade.',
  },
  {
    id: 'p-10-4',
    title: '10.4 · Wi-Fi lotado deixa dispositivos lentos',
    context:
      'Em locais de grande circulação, vários dispositivos podem disputar a capacidade de um mesmo ponto de acesso.',
    cause:
      'A concentração de participantes em uma sala pode saturar aquele ponto mesmo quando há capacidade livre em outro local.',
    impact:
      'Aplicações passam a responder mais devagar e equipes têm dificuldade para localizar áreas congestionadas.',
    evidence:
      'No estudo da Extreme Networks sobre o Sammy Ofer Stadium, em Haifa, o responsável por TI relata que o monitoramento passou a permitir identificar conexões, congestionamentos e interrupções do Wi-Fi.',
    note: 'A pesquisa também menciona um relatório da Cisco de 2026. A referência específica permanece pendente.',
    source: 'Extreme Networks · estudo do Sammy Ofer Stadium',
    url: 'https://www.extremenetworks.com/resources/case-study/sammy-ofer-stadium',
    related: 'Planejamento de capacidade, monitoramento de redes e IoT.',
  },
];

const labs = [
  {
    title: 'Implantação progressiva no gateway',
    intro:
      'Quatro instâncias atendem três serviços. A versão v2 falha nas instâncias que operam no perfil de pico. Compare a publicação global com uma etapa piloto de uma instância.',
    actions: {
      global: 'Aplicar atualização em todas as instâncias',
      inspect: 'Inspecionar serviços',
      pilot: 'Implantar em etapas',
      check: 'Verificar integridade da implantação',
      expand: 'Expandir implantação',
      rollback: 'Reverter atualização',
      recover: 'Concluir recuperação',
    },
    details: 'Dependências e atendimento por serviço',
  },
  {
    title: 'Integridade de bases sincronizadas',
    intro:
      'A operação de expedição lê a réplica. Compare cada registro com o principal e experimente restaurar a cópia preservada no início do exercício.',
    actions: {
      sync: 'Sincronizar bases',
      fault: 'Simular sincronização incorreta',
      inspect: 'Comparar bases',
      guard: 'Ativar validação antecipada',
      restore: 'Restaurar versão validada',
    },
    details: 'Principal, réplica e versões',
  },
  {
    title: 'Validação de configurações de rede',
    intro:
      'Clientes fictícios usam um gateway para alcançar três serviços. Compare as regras da candidata com as ativas antes de publicar a mudança.',
    actions: {
      bad: 'Aplicar configuração defeituosa',
      inspect: 'Testar serviços',
      guard: 'Ativar verificação pré-implantação',
      good: 'Implantar configuração compatível',
      rollback: 'Reverter configuração',
    },
    details: 'Destinos, regras ativas e candidatas',
  },
  {
    title: 'Capacidade do Wi-Fi no centro de convenções',
    intro:
      'Cada participante demanda 2 unidades. Clientes de um mesmo ponto dividem a capacidade útil igualmente. A recepção e o auditório têm cobertura distinta, com uma faixa comum no foyer.',
    actions: {
      add: 'Adicionar 8 participantes no foyer',
      inspect: 'Analisar carga',
      move: 'Redistribuir grupo do foyer',
      extend: 'Instalar ponto de acesso no foyer',
    },
    controls:
      '<label class="sim-card">Destino do grupo do foyer<select name="destination"><option value="recepcao">Recepção</option><option value="auditorio" selected>Auditório</option><option value="foyer">Foyer</option></select></label>',
    details: 'Distribuição por ponto de acesso',
  },
];

export function networkDemo(index) {
  const lab = labs[index];
  const buttons = Object.entries({ ...lab.actions, reset: 'Reiniciar cenário' })
    .map(([key, label]) => '<button type="button" data-step="' + key + '">' + label + '</button>')
    .join('');
  const buttonPanel =
    index === 0
      ? actionGroups(Object.entries({ ...lab.actions, reset: 'Reiniciar cenário' }), 'step', [
          ['Comece pela atualização', ['global', 'pilot']],
          ['Diagnóstico e validação', ['inspect', 'check', 'expand']],
          ['Recuperação', ['rollback', 'recover', 'reset']],
        ])
      : '<div class="sim-actions">' + buttons + '</div>';
  return (
    '<section class="cloud-sim" data-network="' +
    index +
    '"><h4>' +
    lab.title +
    '</h4><p>Simulação local com dados fictícios. ' +
    lab.intro +
    '</p>' +
    (lab.controls || '') +
    buttonPanel +
    '<p role="status" class="sim-result" data-result="status"></p>' +
    '<div class="sim-grid">' +
    [
      ['details', lab.details],
      ['comparison', 'Comparação de cenários'],
      ['history', 'Histórico de ações'],
    ]
      .map(
        ([key, title]) =>
          '<section class="sim-card"><h5>' +
          title +
          '</h5><p data-result="' +
          key +
          '"></p></section>',
      )
      .join('') +
    '</div></section>'
  );
}
