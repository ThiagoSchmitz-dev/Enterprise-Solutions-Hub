const metaVideo = 'https://www.youtube.com/watch?v=HlJh37zmCGo';
const performanceVideo = 'https://www.youtube.com/watch?v=2lz26DqDiUw';

export const webMobileResearch = [
  {
    id: 'p-12-1',
    title: '12.1 · Um serviço compartilhado derruba vários aplicativos',
    context:
      'Quando vários aplicativos usam o mesmo componente, uma falha pode impedir tarefas diferentes, como entrar no portal, comprar ou abrir um chamado.',
    cause:
      'O impacto depende do caminho de cada funcionalidade. A inicialização de uma tela pública também pode ficar presa a uma consulta opcional de perfil.',
    impact:
      'Clientes perdem acesso a tarefas importantes e procuram o suporte. Identificar quais funções ainda operam ajuda a manter o atendimento.',
    evidence:
      'A pesquisa cita relatos de indisponibilidade do Facebook e do Instagram em 19 de julho de 2026, enquanto o WhatsApp continuava disponível. O autor do vídeo levanta a hipótese de uma dependência compartilhada. A causa técnica permanece sem confirmação oficial nesta ficha.',
    url: metaVideo,
    source: 'Vídeo da pesquisa · indisponibilidade relatada em julho de 2026',
    video: metaVideo,
    time: '00:10',
    segment:
      'A pesquisa indica os relatos em 00:10 e a interpretação arquitetural do autor em 00:46.',
    related: 'Arquitetura de aplicações, confiabilidade e observabilidade.',
  },
  {
    id: 'p-12-2',
    title: '12.2 · Aplicativo ou site lento faz o cliente desistir',
    context:
      'Quando o carrinho demora a responder, o cliente pode interpretar a espera como uma falha e interromper a compra.',
    cause:
      'Carregamento, processamento, consultas a dependências e renderização contribuem para o tempo que o visitante percebe.',
    impact:
      'Uma experiência lenta pode gerar desistências e chamados de suporte. A pesquisa não quantifica a conversão desse caso.',
    evidence:
      'Na apresentação indicada, Eder Bastos, identificado na pesquisa como engenheiro Android da Peloton, relata um produto de e-commerce em que usuários diziam que o carrinho não funcionava. Ele descreve um tempo limite de aproximadamente 30 segundos. A pesquisa não identifica o produto como sendo da Peloton.',
    url: performanceVideo,
    source: 'Eder Bastos · Performance Monitoring',
    video: performanceVideo,
    time: '02:50',
    segment:
      'A pesquisa indica a reclamação sobre o carrinho em 02:50 e a observação sobre o tempo limite em 02:55.',
    related: 'Engenharia de desempenho, desenvolvimento mobile e monitoramento da experiência.',
  },
  {
    id: 'p-12-3',
    title: '12.3 · Site ou aplicativo inacessível exclui clientes e gera processos',
    context:
      'Em um fluxo de atendimento, um campo sem rótulo ou um controle que só responde ao mouse pode impedir que uma pessoa conclua sua solicitação.',
    cause:
      'Ausência de semântica, ordem de foco inesperada e mensagens de erro sem vínculo com os campos dificultam a navegação por teclado ou tecnologia assistiva.',
    impact:
      'Clientes podem perder acesso a serviços. A empresa pode enfrentar retrabalho, reclamações e disputas judiciais.',
    evidence:
      'A pesquisa menciona uma ação coletiva nos EUA envolvendo alegações sobre o acesso ao site da Fashion Nova por pessoas cegas e a discussão de um acordo proposto. A referência contextualiza as alegações. A ficha não presume homologação ou condenação.',
    source: 'Referência da pesquisa · levantamento sobre ações de acessibilidade digital',
    url: 'https://accessibility.build/research/accessibility-lawsuits',
    related: 'Design de interface, desenvolvimento front-end e testes com tecnologias assistivas.',
  },
];

function actions(items) {
  return (
    '<div class="sim-actions">' +
    Object.entries(items)
      .map(([key, label]) => '<button type="button" data-step="' + key + '">' + label + '</button>')
      .join('') +
    '</div>'
  );
}
function panel(id, title, intro, controls, sections) {
  return (
    '<section class="cloud-sim" data-web-lab="' +
    id +
    '"><h4>' +
    title +
    '</h4><p>Simulação local com dados fictícios. ' +
    intro +
    '</p>' +
    controls +
    '<p class="sim-result" role="status" data-message></p><div class="sim-grid">' +
    sections
      .map(
        ([key, label]) =>
          '<section class="sim-card"><h5>' +
          label +
          '</h5><p data-out="' +
          key +
          '"></p></section>',
      )
      .join('') +
    '</div></section>'
  );
}
export function dependencyLab() {
  return panel(
    'services',
    'Resiliência de aplicações web',
    'Três aplicativos de uma empresa fictícia compartilham a identidade. O mapa abaixo descreve as dependências deste exercício.',
    actions({
      map: 'Analisar arquitetura',
      fail: 'Simular falha da identidade',
      impact: 'Analisar impacto',
      isolate: 'Habilitar isolamento',
      restore: 'Restaurar identidade',
      reset: 'Reiniciar cenário',
    }),
    [
      ['components', 'Componentes'],
      ['apps', 'Estado das aplicações'],
      ['detail', 'Inspeção por funcionalidade'],
      ['compare', 'Comparação de cenários'],
      ['history', 'Histórico de eventos'],
    ],
  );
}
export function checkoutLab() {
  const quantity = (name, label, initial) =>
    '<label>' +
    label +
    ' <select name="' +
    name +
    '">' +
    [0, 1, 2, 3]
      .map((n) => '<option' + (n === initial ? ' selected' : '') + '>' + n + '</option>')
      .join('') +
    '</select></label>';
  return panel(
    'checkout',
    'Desempenho do checkout',
    'Escolha as quantidades. Ao simular, avance o relógio lógico para ver o desfecho sem esperar o tempo indicado.',
    '<fieldset class="sim-card"><legend>Produtos e quantidades</legend>' +
      quantity('notebook', 'Caderno · R$ 12', 1) +
      quantity('case', 'Estojo · R$ 8', 0) +
      '</fieldset>' +
      actions({
        start: 'Simular checkout',
        finish: 'Concluir a espera do cliente no checkout',
        inspect: 'Analisar desempenho',
        cpu: 'Otimizar processamento',
        reuse: 'Eliminar consulta repetida',
        outage: 'Alternar disponibilidade da confirmação',
        reset: 'Reiniciar cenário',
      }),
    [
      ['order', 'Carrinho e solicitação'],
      ['timing', 'Tempos lógicos'],
      ['steps', 'Etapas e gargalo'],
      ['compare', 'Comparação para este carrinho'],
      ['history', 'Histórico de operações'],
    ],
  );
}
export const auditTopics = [
  ['labels', 'Rótulos dos campos'],
  ['button', 'Botão e nome acessível'],
  ['focus', 'Ordem de foco'],
  ['required', 'Identificação dos obrigatórios'],
  ['errors', 'Erros vinculados aos campos'],
  ['feedback', 'Feedback de estado'],
];
export function accessibilityLab() {
  // This inert template can be inspected without putting a broken form in the tab order.
  const template =
    '<template data-example><form novalidate autocomplete="off"><fieldset><legend>Solicitação fictícia</legend>' +
    [
      [
        'name',
        'Nome fictício',
        [
          ['', 'Selecione'],
          ['Lua', 'Lua (exemplo)'],
        ],
      ],
      [
        'email',
        'E-mail fictício',
        [
          ['', 'Selecione'],
          ['lua', 'lua (incompleto)'],
          ['lua@example.invalid', 'lua@example.invalid'],
        ],
      ],
      [
        'type',
        'Tipo de solicitação',
        [
          ['', 'Selecione'],
          ['troca', 'Troca de produto'],
          ['entrega', 'Entrega'],
        ],
      ],
    ]
      .map(
        ([key, label, opts], i) =>
          '<div><span data-caption="' +
          key +
          '">' +
          label +
          '</span> <select id="wm-' +
          key +
          '" data-field="' +
          key +
          '" tabindex="' +
          (3 - i) +
          '">' +
          opts.map(([val, text]) => '<option value="' + val + '">' + text + '</option>').join('') +
          '</select><small data-error="' +
          key +
          '"></small></div>',
      )
      .join('') +
    '<span data-submit></span><p data-feedback></p></fieldset></form></template>';
  return panel(
    'access',
    'Acessibilidade de um formulário de atendimento',
    'O formulário inicial tem barreiras nos rótulos, no botão, no foco e nas mensagens de validação. Inspecione o exemplo protegido e aplique uma correção por vez. Quando os seis critérios forem atendidos, use o formulário com Tab, Shift+Tab, Enter e Espaço. Os campos oferecem apenas exemplos fictícios.',
    '<label>Critério para inspeção <select name="criterion">' +
      auditTopics
        .map(([key, label]) => '<option value="' + key + '">' + label + '</option>')
        .join('') +
      '</select></label>' +
      actions({
        audit: 'Executar análise de acessibilidade',
        inspect: 'Inspecionar critério',
        fix: 'Aplicar correção selecionada',
        reset: 'Reiniciar cenário',
      }) +
      template +
      '<div data-practice></div>',
    [
      ['criteria', 'Critérios verificados'],
      ['inspection', 'Elemento, impacto e correção'],
      ['compare', 'Comparação das versões'],
    ],
  );
}
