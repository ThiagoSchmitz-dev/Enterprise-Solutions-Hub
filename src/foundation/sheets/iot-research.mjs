import model from '../js/simulations/iot-simulations.js';

const videos = ['3xIUupIMzvA', '8bK1UCO21Fo', 'HfzlzFQr2aI'];
export const iotResearch = [
  {
    title: '8.1 · Dispositivo “inofensivo” vira porta de entrada',
    context:
      'Um sensor ambiental conectado à rede da empresa pode ficar fora do inventário mesmo quando compartilha comunicação com sistemas essenciais.',
    cause:
      'Cadastros incompletos e permissões amplas dificultam saber quais funções dependem de cada conexão.',
    impact:
      'Uma ocorrência envolvendo um sensor pode expor sistemas além da sua função. A equipe precisa identificar que comunicações preservar durante o isolamento.',
    evidence:
      'Em 2017, a Darktrace relatou um incidente envolvendo um termômetro conectado em um aquário de um cassino norte-americano. A pesquisa informa que a organização afetada não foi identificada publicamente.',
    source: 'Vídeo da pesquisa · relato associado à Darktrace',
    time: '02:30',
    segment:
      'O trecho indicado aborda a ausência do equipamento no inventário de ativos protegidos.',
    related: 'Inventário de ativos, segmentação de redes e resposta a incidentes.',
  },
  {
    title: '8.2 · Uma única conta expõe milhares de câmeras',
    context:
      'Uma conta de suporte com acesso a várias unidades amplia o conjunto de câmeras potencialmente expostas em um incidente.',
    cause:
      'Permissões diretas podem se acumular com as concedidas por papel e ultrapassar a necessidade de trabalho do usuário.',
    impact:
      'A exposição de imagens pode atingir várias organizações e pessoas ao mesmo tempo, com consequências para privacidade e confiança.',
    evidence:
      'Em março de 2021, a Bloomberg noticiou que invasores afirmaram ter obtido acesso a sistemas de câmeras da Verkada em várias organizações por meio de uma conta altamente privilegiada.',
    source: 'Bloomberg · reportagem em vídeo sobre a Verkada',
    time: '00:43',
    segment: 'O trecho indicado descreve o alcance de uma conta de superadministrador.',
    related: 'Gestão de identidades, privacidade e auditoria de acessos.',
  },
  {
    title: '8.3 · Senha padrão transforma aparelhos em instrumentos de ataques',
    context:
      'Dispositivos instalados com configurações de fábrica podem permanecer em operação durante anos sem uma revisão das credenciais ou das atualizações.',
    cause:
      'Compras e instalações em lote podem deixar a individualização das credenciais e o acompanhamento de versões sem um responsável.',
    impact:
      'Aparelhos comprometidos podem afetar a disponibilidade de serviços de terceiros, com custos de resposta e danos à reputação do fabricante.',
    evidence:
      'A pesquisa relaciona o caso Mirai, em 2016, ao uso indevido de dispositivos IoT com configurações de acesso inseguras e a interrupções associadas à infraestrutura da Dyn.',
    source: 'Vídeo da pesquisa · contexto histórico de Mirai e Dyn',
    time: '01:23',
    segment:
      'O trecho indicado contextualiza o risco das credenciais de fábrica em dispositivos conectados.',
    related: 'Gestão de dispositivos, provisionamento seguro e atualização de firmware.',
  },
].map((item, i) => {
  const url = 'https://www.youtube.com/watch?v=' + videos[i];
  return { ...item, id: 'p-8-' + (i + 1), url, video: url };
});

function select(key, name, options) {
  return (
    '<label class="sim-card">' +
    name +
    '<select data-field="' +
    key +
    '">' +
    options.map(([v, t]) => '<option value="' + v + '">' + t + '</option>').join('') +
    '</select></label>'
  );
}
function panel(kind, title, intro, inputs, actions, sections) {
  const buttons = [...actions, ['reset', 'Reiniciar cenário']].map(
    ([k, t]) => '<button type="button" data-command="' + k + '">' + t + '</button>',
  );
  const cards = sections.map(
    ([k, t]) =>
      '<section class="sim-card"><h5>' + t + '</h5><p data-result="' + k + '"></p></section>',
  );
  return (
    '<section class="cloud-sim" data-iot="' +
    kind +
    '"><h4>' +
    title +
    '</h4><p>Ambiente local com dispositivos, contas e dados fictícios. ' +
    intro +
    '</p>' +
    (inputs ? '<div class="sim-grid">' + inputs + '</div>' : '') +
    '<div class="sim-actions">' +
    buttons.join('') +
    '</div>' +
    '<p class="sim-result" role="status" data-result="status"></p><div class="sim-grid">' +
    cards.join('') +
    '</div>' +
    '<details><summary>Histórico de decisões</summary><p data-result="history"></p></details></section>'
  );
}
export function networkLab() {
  return panel(
    'network',
    'Inventário e segmentação de dispositivos',
    'Compare as autorizações antes e depois de separar os segmentos. As setas indicam a direção permitida pela política fictícia.',
    '',
    [
      ['inventory', 'Analisar dispositivos'],
      ['register', 'Registrar ativos pendentes'],
      ['incident', 'Marcar incidente hipotético no sensor'],
      ['segment', 'Isolar dispositivos IoT'],
      ['review', 'Reavaliar exposição'],
      ['monitor', 'Ativar monitoramento'],
    ],
    [
      ['summary', 'Inventário e cobertura'],
      ['inventory', 'Dispositivos por função'],
      ['rules', 'Topologia autorizada'],
      ['exposure', 'Exposição potencial'],
      ['alerts', 'Alertas'],
    ],
  );
}
export function accessLab() {
  return panel(
    'access',
    'Controle de acesso por unidade',
    'Cada papel define as operações necessárias. Compare essas autorizações com as exceções diretas de uma conta.',
    select(
      'account',
      'Conta fictícia',
      model.accounts().map((u) => [u.id, u.id + ' · ' + u.role]),
    ),
    [
      ['review', 'Analisar ou reavaliar acessos'],
      ['evaluate', 'Avaliar exposição da conta'],
      ['least', 'Aplicar menor privilégio'],
    ],
    [
      ['summary', 'Ambiente'],
      ['matrix', 'Matriz por papel e unidade'],
      ['scope', 'Conta selecionada'],
      ['impact', 'Comparação e cobertura operacional'],
    ],
  );
}
export function fleetLab() {
  return panel(
    'fleet',
    'Configuração segura de dispositivos',
    'A política exige provisionamento registrado, padrão desativado, credencial individualizada e atualização registrada. Aplique os controles ao dispositivo selecionado.',
    select('device', 'Dispositivo', []) +
      select(
        'profile',
        'Perfil de novo dispositivo',
        ['De fábrica', 'Parcial', 'Gerenciado'].map((v) => [v, v]),
      ),
    [
      ['audit', 'Executar auditoria'],
      ['secure', 'Aplicar configuração segura'],
      ['update', 'Registrar atualização'],
      ['policy', 'Alternar política para novos dispositivos'],
      ['add', 'Adicionar dispositivo'],
    ],
    [
      ['summary', 'Auditoria comparativa'],
      ['controls', 'Controles e pendências'],
      ['entry', 'Política de entrada'],
      ['inventory', 'Inventário da frota'],
    ],
  );
}
