// Projeção editorial autorizada das três fichas públicas de IA.
export const aiResearch = [
  {
    id: 'p-1-1',
    title: '1.1 · Chatbot fornece informações incorretas ao cliente',
    context:
      'Um cliente pergunta se pode pedir um reembolso. A resposta do chatbot parece definitiva e influencia a compra, mesmo quando contradiz a política da empresa.',
    cause:
      'Sem consultar uma política vigente, o assistente pode misturar regras antigas, interpretar mal a pergunta ou inventar uma exceção.',
    impact:
      'O cliente pode perder dinheiro ou um prazo. A empresa precisa corrigir o atendimento e pode responder pelos prejuízos.',
    evidence:
      'Em 2022, Jake Moffatt recebeu do chatbot da Air Canada a informação de que poderia solicitar uma tarifa por luto até 90 dias após a viagem. A empresa recusou o pedido. Em fevereiro de 2024, o tribunal da Colúmbia Britânica determinou um pagamento total de CAD 812,02.',
    source: 'Moffatt v. Air Canada · decisão de 2024 (PDF)',
    url: 'https://s3.amazonaws.com/IGG/AI+Part+1+-+Materials/Moffatt+v.+Air+Canada.pdf',
    video: 'https://www.youtube.com/watch?v=uWp-xU8D7UY',
    time: '00:17',
    segment: 'Trecho indicado na pesquisa sobre a orientação dada ao passageiro.',
    related:
      'Busca em documentos internos, versionamento de políticas, testes de respostas e atendimento humano.',
  },
  {
    id: 'p-1-2',
    title: '1.2 · IA oferece orientações ilegais ou perigosas',
    context:
      'Um assistente institucional responde a dúvidas de pequenas empresas. O visitante pode interpretar a resposta como autorização para agir.',
    cause:
      'A resposta depende de identificar a regra vigente, o contexto e as exceções aplicáveis. Uma resposta convincente pode omitir qualquer uma dessas condições.',
    impact:
      'Uma orientação incorreta pode prejudicar pessoas atendidas, expor a organização a contestações e reduzir a confiança no serviço.',
    evidence:
      'Em 2024, a pesquisa registrou que o MyCity, chatbot da prefeitura de Nova York, deu respostas incompatíveis com regras sobre locação, gorjetas e pagamentos em dinheiro. A reportagem indicada documenta a controvérsia.',
    source: 'Reuters · cobertura do caso MyCity',
    url: 'https://www.reuters.com/technology/new-york-city-defends-ai-chatbot-that-advised-entrepreneurs-break-laws-2024-04-04/',
    video: 'https://www.youtube.com/watch?v=P68iPgpX3EY',
    time: '00:54',
    segment:
      'A pesquisa indica uma pergunta envolvendo um voucher de moradia. Na conferência de reprodução, o YouTube identificou o vídeo como privado. O acesso depende de autorização do proprietário.',
    related: 'Gestão de normas, auditoria de respostas, testes com especialistas e revisão humana.',
  },
  {
    id: 'p-1-3',
    title: '1.3 · Funcionários utilizam IA sem autorização',
    context:
      'Ao resumir documentos ou preparar mensagens em uma ferramenta pessoal de IA, um funcionário pode compartilhar informações fora dos controles da empresa. Esse uso é conhecido como Shadow AI.',
    cause:
      'A adoção pode anteceder a oferta de ferramentas corporativas e a definição de regras para cada classe de informação.',
    impact:
      'A empresa perde visibilidade sobre o destino dos dados. Contratos, informações de clientes e código interno podem ficar expostos.',
    evidence:
      'Em 2026, o Thomson Reuters Institute informou que 34% dos profissionais pesquisados relataram usar ferramentas de IA não autorizadas pela organização. O relatório da Akamai identifica contas pessoais e aplicativos sem aprovação como fatores de risco. São levantamentos setoriais.',
    source: 'Thomson Reuters Institute · pesquisa sobre Shadow AI',
    url: 'https://www.thomsonreuters.com/en/institute/articles/shadow-ai-cycle',
    additionalSource: 'Akamai · Enterprise AI Usage Risk Report 2026 (PDF)',
    additionalUrl:
      'https://www.akamai.com/site/en/documents/state-of-the-internet/2026/enterprise-ai-risk-report.pdf',
    related: 'Classificação de dados, controle de acesso, privacidade e governança de TI.',
  },
];

const demos = {
  'p-1-1': {
    title: 'Confiabilidade do atendimento por IA',
    intro:
      'Faça a mesma pergunta nos dois modos e confira a resposta na base de atendimento. As respostas e as políticas são fictícias e predefinidas.',
    controls: ['Pergunta do cliente', 'Modo do assistente'],
    button: 'Consultar assistente',
    rules: 'Base de atendimento fictícia',
    limit:
      'Consultar fontes e validar a resposta reduz o risco de erro. Casos sem cobertura precisam de atendimento humano.',
  },
  'p-1-2': {
    title: 'Governança de respostas de IA',
    intro:
      'Leia a sugestão do assistente e aplique as regras internas da empresa fictícia. Os cenários são predefinidos.',
    controls: ['Solicitação empresarial'],
    button: 'Validar orientação',
    rules: 'Regras internas fictícias',
    limit:
      'A análise automática verifica somente as regras deste exercício. Uma solicitação encaminhada aguarda uma pessoa responsável. Esta demonstração não avalia legislação.',
  },
  'p-1-3': {
    title: 'Governança de IA corporativa',
    intro:
      'Escolha uma ferramenta e uma classe de informação. Ative ou desative a política para comparar a mesma solicitação. Empresas, ferramentas e dados são fictícios.',
    controls: ['Ferramenta', 'Classe de informação'],
    button: 'Analisar solicitação',
    rules: 'Política corporativa fictícia',
    limit:
      'Só são usados exemplos predefinidos. A simulação não envia conteúdo a ferramentas externas. Uma decisão permitida vale apenas para as condições simuladas.',
  },
};

export function aiSimulation(id) {
  const demo = demos[id];
  const controls = demo.controls
    .map((label) => '<label>' + label + '<select></select></label>')
    .join('');
  return `<section class="cloud-sim" data-ai="${id}"><h4>${demo.title}</h4><p>${demo.intro}</p>
    <div class="sim-grid"><fieldset class="sim-card"><legend>Solicitação</legend>${controls}
    ${id === 'p-1-3' ? '<label><input type="checkbox" checked> Aplicar política corporativa</label>' : ''}
    </fieldset><section class="sim-card"><h5>${demo.rules}</h5><ul data-rules></ul></section></div>
    <p data-preview></p><div class="sim-actions"><button type="button" data-run>${demo.button}</button>
    <button type="button" data-reset>Reiniciar cenário</button></div>
    <div class="sim-result" role="status" aria-live="polite" aria-atomic="true"><h5 data-verdict></h5><p data-answer></p><p data-reason></p></div>
    ${id === 'p-1-1' ? '' : '<section><h5>Histórico de decisões</h5><p data-empty>Sem decisões nesta simulação.</p><ol data-history></ol></section>'}
    <p>${demo.limit}</p></section>`;
}
