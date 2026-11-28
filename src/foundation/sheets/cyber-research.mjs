// Fichas autorizadas para o build público. Os registros privados não são importados.
export const cyberResearch = [
  {
    id: 'p-2-1',
    title: '2.1 · Senhas roubadas abrem contas de empresas',
    context:
      'Uma senha válida permite que uma tentativa indevida pareça um acesso rotineiro. Isso afeta tanto funcionários quanto os clientes cujos dados estão na conta.',
    cause:
      'Credenciais expostas ou reutilizadas continuam válidas. Quando o acesso exige apenas a senha, a empresa tem pouca evidência de quem a apresentou.',
    impact:
      'Uma conta comprometida pode expor registros de clientes, interromper o trabalho e exigir investigação e recuperação.',
    evidence:
      'Em 2024, incidentes em ambientes de clientes da Snowflake foram associados ao uso de credenciais comprometidas. A pesquisa cita Ticketmaster, AT&T e Advance Auto Parts e aponta a ausência de MFA em contas afetadas. O relato diz respeito a contas de clientes e não estabelece uma causa única para todos os incidentes.',
    source: 'NPR · reportagem indicada na pesquisa (2024)',
    url: 'https://www.npr.org/2024/10/30/1211165444/ticketmaster-snowflake-data-breach-hack',
    related: 'Gestão de identidades e acessos, autenticação multifator e monitoramento de contas.',
  },
  {
    id: 'p-2-2',
    title: '2.2 · Um fornecedor comprometido para a operação inteira',
    context:
      'Um fornecedor pode processar solicitações de várias empresas. Se ficar indisponível, os processos que dependem dele podem parar ao mesmo tempo.',
    cause:
      'A dependência se torna crítica quando não há rota alternativa compatível ou procedimento para preservar solicitações durante uma interrupção.',
    impact:
      'Pedidos e pagamentos podem acumular, atendimentos podem atrasar e equipes precisam reconciliar o trabalho pendente.',
    evidence:
      'Em fevereiro de 2024, a interrupção da Change Healthcare prejudicou o processamento de receitas médicas e pagamentos nos Estados Unidos, afetando farmácias e outros prestadores. A pesquisa também menciona relatos sobre um portal remoto sem MFA.',
    source: 'Microsoft Digital Defense Report · página de referência indicada na pesquisa',
    url: 'https://www.microsoft.com/en-us/corporate-responsibility/topics/cybersecurity/reports/microsoft-digital-defense-report/',
    video: 'https://www.youtube.com/watch?v=I6i508pPU-M',
    time: '02:14',
    segment:
      'A pesquisa indica 02:14 para a identificação do incidente e 05:02 como trecho complementar sobre a interrupção.',
    related:
      'Gestão de fornecedores, arquitetura de sistemas, continuidade operacional e conciliação de solicitações.',
  },
  {
    id: 'p-2-3',
    title: '2.3 · Golpes com rostos e vozes falsas de chefes',
    context:
      'Uma solicitação de pagamento parece vir da direção da empresa. Se a equipe tratar voz ou aparência como autorização, pode aceitar uma ordem fraudulenta.',
    cause:
      'Urgência e mudanças de destinatário dificultam a conferência quando o processo depende de um único contato.',
    impact:
      'Uma falsa autorização pode provocar perda financeira e expor informações comerciais. Financeiro e compras precisam conseguir verificar o pedido por outra via.',
    evidence:
      'Segundo a cobertura da CNN indicada na pesquisa, a Arup confirmou em 2024 um caso de fraude em Hong Kong envolvendo uma videochamada com representações falsas, inclusive a de um diretor financeiro. O relato cita 15 transferências que somaram cerca de HK$ 200 milhões, aproximadamente US$ 25,6 milhões.',
    source: 'CNN · reportagem sobre a Arup em Hong Kong (2024)',
    url: 'https://edition.cnn.com/2024/05/16/tech/arup-deepfake-scam-loss-hong-kong-intl-hnk/',
    video: 'https://www.youtube.com/watch?v=f1GSY5Tg10A',
    segment:
      'Vídeo indicado sobre fraudes com falsa identidade de executivos. A pesquisa não confirmou um minuto específico.',
    related:
      'Prevenção a fraude, segregação de responsabilidades e controles de autorização de pagamentos.',
  },
];

const toggle = (key, label) =>
  '<label><input type="checkbox" data-option="' + key + '"> ' + label + '</label>';
const button = (key, label) =>
  '<button type="button" data-step="' + key + '">' + label + '</button>';

function exercise(name, title, intro, body, actions) {
  return `<section class="cloud-sim" data-cyber="${name}"><h4>${title}</h4><p>${intro}</p>
    ${body}
    <div class="sim-actions">${actions}${button('reset', 'Reiniciar cenário')}</div>
    <div class="sim-result" role="status" aria-atomic="true"><h5>Resultado da simulação</h5><p data-feedback></p></div>
    <h5>Histórico do exercício</h5><p data-empty-history>Nenhum evento registrado.</p><ol data-events></ol></section>`;
}

export function accessDemo() {
  return exercise(
    'access',
    'Proteção de acesso corporativo',
    'Teste os controles da mesma conta fictícia. A senha já está comprometida e o dispositivo não está cadastrado. Nenhuma credencial precisa ser digitada.',
    `<div class="sim-grid"><fieldset class="sim-card"><legend>Conta de suporte · controles</legend>
      ${toggle('mfa', 'Exigir segundo fator (MFA)')}${toggle('device', 'Exigir dispositivo cadastrado')}
      <p data-protection></p></fieldset><section class="sim-card"><h5>Comparação para esta tentativa</h5>
      <p>Somente senha: a credencial reconhecida permite o acesso. Com MFA: falta o segundo fator.</p>
      <p>Métodos de MFA oferecem diferentes níveis de resistência. Ainda é necessário monitorar e proteger a conta.</p></section></div>`,
    button('attempt', 'Avaliar tentativa fictícia'),
  );
}

export function supplierDemo() {
  return exercise(
    'supplier',
    'Dependências e continuidade operacional',
    'Na empresa fictícia Linha Clara, o fornecedor Ponte processa pedidos e valida cobranças. Cada interrupção traz um novo pedido simulado.',
    `<div class="sim-grid"><fieldset class="sim-card"><legend>Plano para a próxima interrupção</legend>
      ${toggle('queue', 'Guardar o novo pedido em fila local')}${toggle('alternate', 'Habilitar canal alternativo para avisos de entrega')}
      </fieldset><section class="sim-card"><h5>Fornecedor Ponte</h5><p data-supplier-state></p><p data-counts></p></section></div>
      <section class="sim-card"><h5>Dependências e processos</h5><ul data-processes></ul></section>`,
    button('interrupt', 'Simular interrupção') + button('restore', 'Restaurar fornecedor'),
  );
}

export function paymentDemo() {
  return exercise(
    'payment',
    'Verificação de solicitações corporativas',
    'Treinamento com uma solicitação textual fictícia. Compare a decisão baseada na aparência com a consulta ao cadastro interno e a revisão da controladoria.',
    `<div class="sim-grid"><section class="sim-card"><h5>Solicitação recebida</h5><p data-request></p><p data-signals></p></section>
      <fieldset class="sim-card"><legend>Controle de autorização</legend>
      ${toggle('dual', 'Exigir dupla aprovação a partir de R$ 10 mil')}
      <p>Diretoria confirma a origem pelo diretório interno. Controladoria, com responsável distinto, confere a ordem registrada.</p>
      <p data-approval></p></fieldset></div>`,
    button('inspect', 'Iniciar triagem da solicitação') +
      button('verify', 'Verificar identidade e autorização') +
      button('review', 'Consultar segundo aprovador') +
      button('evaluate', 'Concluir avaliação da liberação'),
  );
}
