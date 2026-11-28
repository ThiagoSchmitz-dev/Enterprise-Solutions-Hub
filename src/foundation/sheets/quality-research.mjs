import model from '../js/simulations/quality-simulations.js';

const video = 'https://www.youtube.com/watch?v=fKZOay13KQY';
export const qualityResearch = [
  {
    id: 'p-9-1',
    title: '9.1 · Testes instáveis quebram a confiança',
    context:
      'Uma equipe executa o mesmo teste sobre a mesma funcionalidade. O resultado muda conforme a ordem em que os cartões de produto ficam disponíveis.',
    cause:
      'Seletores ambíguos, dados compartilhados e esperas fixas tornam o resultado sensível às condições de execução.',
    impact:
      'A equipe repete testes, investiga alarmes falsos e pode deixar passar uma regressão ao ignorar falhas frequentes.',
    evidence:
      'Filip Hric relata experiências em e-commerce, fintech e SaaS na palestra How to (not) write a flaky test, apresentada no Testflix 2024 e publicada em 2025. Ele descreve aumento de trabalho manual, atrasos e perda de confiança na automação.',
    source: 'Filip Hric · Testflix',
    url: video,
    video,
    time: '00:46',
    segment:
      'O trecho indicado na pesquisa trata do impacto da instabilidade sobre a equipe e a cobertura de testes.',
    related: 'Observabilidade, engenharia de plataforma e DevOps.',
  },
  {
    id: 'p-9-2',
    title: '9.2 · Dados de teste difíceis, caros ou inseguros',
    context:
      'Testar cadastro, pagamento e histórico de pedidos exige registros coerentes entre si. Prepará-los para cada cenário custa tempo.',
    cause:
      'Copiar dados operacionais pode expor informações pessoais. Criar registros sintéticos exige conhecer os campos e as relações necessários a cada teste.',
    impact: 'Dados inadequados atrasam testes e podem ocultar falhas até a entrega.',
    evidence:
      'Segundo o World Quality Report 2025–26 da Capgemini, citado na pesquisa, 60% das organizações enfrentam dificuldades com dados de teste seguros e escaláveis. A referência é setorial. A pesquisa não identificou um caso empresarial individual confirmado.',
    source: 'Capgemini · World Quality Report 2025–26',
    url: 'https://www.capgemini.com/insights/research-library/world-quality-report-2025-26/',
    related: 'Engenharia de dados, privacidade e qualidade de software.',
  },
  {
    id: 'p-9-3',
    title: '9.3 · A automação não acompanha as mudanças do produto',
    context:
      'O checkout continua aceitando pedidos após uma alteração de interface, mas o teste procura o texto antigo do botão.',
    cause:
      'Testes que dependem de textos, posições ou detalhes internos precisam de manutenção quando esses detalhes mudam.',
    impact:
      'Falhas de localização podem atrasar entregas e consumir o tempo destinado à investigação de defeitos do produto.',
    evidence:
      'A quarta edição do Software Testing and Quality Report da TestRail, publicada em 2025, reuniu respostas de 2.751 profissionais de QA. Segundo a pesquisa fornecida, 26% apontaram testes instáveis como desafio. O levantamento contextualiza o problema e não identifica uma empresa específica para este caso.',
    source: 'TestRail · Software Testing and Quality Report, 4ª edição',
    url: 'https://content.testrail.com/hubfs/Downloadables/Fourth-Edition-Software-Testing-and-Quality-Report.pdf',
    related: 'Front-end, design systems e integração contínua.',
  },
];
const output = (id, label) =>
  '<section class="sim-card"><h5>' + label + '</h5><p data-result="' + id + '"></p></section>';
function panel(kind, title, intro, body, actions, sections) {
  const buttons = [...actions, ['reset', 'Reiniciar cenário']].map(
    ([id, label]) => '<button type="button" data-step="' + id + '">' + label + '</button>',
  );
  return (
    '<section class="cloud-sim" data-quality="' +
    kind +
    '"><h4>' +
    title +
    '</h4><p>Simulação local com dados fictícios. ' +
    intro +
    '</p>' +
    body +
    '<div class="sim-actions">' +
    buttons.join('') +
    '</div><p role="status" class="sim-result" data-result="summary"></p><div class="sim-grid">' +
    sections.map(([k, t]) => output(k, t)).join('') +
    '</div></section>'
  );
}
export function stabilityDemo() {
  return panel(
    'flaky',
    'Estabilidade de um teste de seleção',
    'O alvo é P1. O seletor textual escolhe o primeiro “Caderno” carregado. A leitura ocorre no instante 2. A espera explícita aguarda P1 até o instante 6. O lote repete os quatro pares de tempos do início.',
    '<div class="sim-grid">' +
      model.products.map((p) => output(p.id, p.name + ' · ' + p.id)).join('') +
      '</div><fieldset class="sim-card"><legend>Estratégia de teste</legend><label><input type="checkbox" name="stable"> Selecionar pelo ID P1</label><label><input type="checkbox" name="wait"> Esperar o produto-alvo</label></fieldset>',
    [
      ['run', 'Executar teste'],
      ['batch', 'Executar sequência completa'],
    ],
    [
      ['compare', 'Comparação por estratégia'],
      ['history', 'Histórico e inspeção das falhas'],
    ],
  );
}
export function fixturesDemo() {
  const names = ['Novo cliente', 'Pagamento recusado', 'Cliente com muitos pedidos'];
  const options = Object.keys(model.scenarios).map(
    (k, i) => '<option value="' + k + '">' + names[i] + '</option>',
  );
  const headers = [
    'Cliente',
    'Nome',
    'E-mail',
    'Telefone',
    'Documento',
    'Pagamento',
    'Pedidos',
    'Total',
    'Liquidado',
    'Vínculo',
    'Validação',
  ];
  return panel(
    'data',
    'Gestão segura de dados de teste',
    'Cada lote substitui o anterior por três registros sintéticos. Ocultar afeta apenas a tela. Substituir troca os quatro campos no lote em memória e preserva os IDs de relacionamento.',
    '<label class="sim-card">Cenário<select>' +
      options.join('') +
      '</select></label><p data-result="rules"></p><div class="qa-table" role="region" aria-label="Lote sintético" tabindex="0"><table><caption>Registros do cenário</caption><thead><tr>' +
      headers.map((t) => '<th scope="col">' + t + '</th>').join('') +
      '</tr></thead><tbody></tbody></table></div>',
    [
      ['generate', 'Gerar dados sintéticos'],
      ['validate', 'Validar dados'],
      ['mask', 'Ocultar ou mostrar campos'],
      ['replace', 'Substituir campos no lote'],
      ['error', 'Introduzir inconsistência de liquidação'],
    ],
    [],
  );
}
export function checkoutDemo() {
  return panel(
    'checkout',
    'Manutenção de um teste de checkout',
    'Cada teste parte de um pedido aberto, procura o botão e verifica o estado após acioná-lo. Compare uma mudança de texto com uma falha na conclusão do pedido.',
    '<section class="sim-card" data-checkout><h5>Checkout demonstrativo</h5><p data-result="order"></p><div class="sim-actions"><button type="button" data-testid="confirm-order">Finalizar compra</button></div></section>',
    [
      ['test', 'Executar teste'],
      ['layout', 'Alternar layout'],
      ['strategy', 'Alternar texto / identificador estável'],
      ['defect', 'Alternar defeito de conclusão'],
    ],
    [
      ['strategy', 'Configuração atual'],
      ['history', 'Histórico de execuções'],
    ],
  );
}
