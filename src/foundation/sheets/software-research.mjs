export const softwareResearch = [
  {
    id: 'p-5-1',
    title: '5.1 · Sistemas antigos que ninguém entende',
    context:
      'Uma equipe precisa lançar um produto, mas poucas pessoas conhecem as regras de uma integração antiga da qual ele depende.',
    cause:
      'Regras acumuladas ao longo dos anos e dependências pouco documentadas tornam difícil prever quais consumidores serão afetados por uma mudança.',
    impact:
      'A equipe precisa investigar comportamentos existentes antes de fazer alterações. Isso pode atrasar entregas e aumentar o trabalho de validação.',
    evidence:
      'Na palestra indicada pela pesquisa, Shawna Martell relata como, na Carta, uma integração antiga com fornecedores de RH condicionava os dados disponíveis para um novo produto de compensação salarial.',
    source: 'Shawna Martell · apresentação associada ao InfoQ, 2025',
    time: '08:16',
    segment: 'A palestrante comenta que poucas pessoas conheciam o funcionamento daquele código.',
    related: 'Arquitetura de software, testes de contrato e observabilidade.',
    url: 'https://www.youtube.com/watch?v=AOuQOyDz_dU',
    video: 'https://www.youtube.com/watch?v=AOuQOyDz_dU',
  },
  {
    id: 'p-5-2',
    title: '5.2 · Dívida técnica que trava novas entregas',
    context:
      'Uma equipe adia testes e ajustes de manutenção para entregar funcionalidades. A próxima alteração volta a passar pelos componentes que ficaram pendentes.',
    cause:
      'Regras duplicadas e testes que dependem de detalhes internos aumentam o custo de modificar comportamentos já entregues.',
    impact:
      'O time precisa repetir verificações manuais, investigar falhas de teste e dedicar mais esforço às entregas seguintes.',
    evidence:
      'Na apresentação do JSHeroes indicada pela pesquisa, Emilia Mureșan descreve uma equipe de front-end que priorizou funcionalidades. Conforme o produto cresceu, mudanças quebravam comportamentos e alguns testes falhavam mesmo quando o resultado para o usuário continuava correto.',
    source: 'Emilia Mureșan · JSHeroes, 2025',
    time: '07:00',
    segment: 'Relato sobre a priorização de funcionalidades e o impacto da falta de testes úteis.',
    additionalSource: 'Sonar · levantamento com desenvolvedores citado na pesquisa',
    additionalUrl: 'https://www.sonarsource.com/state-of-code-developer-survey-report.pdf',
    related: 'Qualidade de software, testes automatizados e engenharia de plataforma.',
    url: 'https://www.youtube.com/watch?v=swmAzSUfUS8',
    video: 'https://www.youtube.com/watch?v=swmAzSUfUS8',
  },
  {
    id: 'p-5-3',
    title: '5.3 · Código feito por IA sem validação de segurança',
    context:
      'Código sugerido por uma ferramenta de IA pode atender ao exemplo principal e ainda falhar em casos que envolvem entradas ausentes, erros previstos ou dados que devem permanecer internos.',
    cause:
      'Uma revisão limitada a compilar o código e testar o caminho principal pode deixar de conferir permissões, dependências e o conteúdo da resposta.',
    impact:
      'A aplicação pode interromper um fluxo ou devolver informações além das necessárias. A equipe passa a ter de corrigir o comportamento após a entrega.',
    evidence:
      'O material educativo da IBM Technology citado na pesquisa ilustra como código aparentemente funcional ainda precisa de revisão de segurança. O levantamento divulgado pela DevClass complementa a discussão sobre práticas de revisão.',
    source: 'IBM Technology · material educativo, 2026',
    time: '01:50',
    segment:
      'O apresentador explica por que compilar e passar por testes básicos ainda deixa questões de segurança em aberto.',
    additionalSource: 'DevClass · reportagem sobre pesquisa com desenvolvedores',
    additionalUrl:
      'https://www.devclass.com/security/2026/06/22/devs-know-ai-code-is-riddled-with-holes-but-ship-it-anyway/5259237',
    related: 'DevSecOps, engenharia de testes e governança de IA.',
    url: 'https://www.youtube.com/watch?v=X0UI0O8YzJM',
    video: 'https://www.youtube.com/watch?v=X0UI0O8YzJM',
  },
];

function select(key, label) {
  return `<label class="sim-card">${label} <select data-choice="${key}"></select></label>`;
}

function button(key, label) {
  return `<button type="button" data-step="${key}">${label}</button>`;
}

function output(key) {
  return `<p data-output="${key}"></p>`;
}

function lab(key, title, intro, content) {
  return `
    <section class="cloud-sim" data-software="${key}">
    <h4>${title}</h4>
    <p>Simulação local com dados fictícios. ${intro}</p>
    ${content}
    <div class="sim-actions">${button('reset', 'Reiniciar cenário')}
    </div>
    <p class="sim-result" role="status" data-output="status"></p>
    <details><summary>Histórico de decisões</summary>${output('history')}
    </details>
    </section>`;
}

export function legacyLab() {
  return lab(
    'legacy',
    'Modernização incremental',
    'Altere Pedidos para localizar os consumidores expostos. Depois escolha um fornecedor, prepare uma interface e migre um consumidor por vez.',
    `${select('provider', 'Módulo fornecedor')}
    <div class="sim-actions">${button('impact', 'Modificar módulo de Pedidos')}
    ${button('prepare', 'Preparar interface estável')}
    ${button('migrate', 'Migrar próximo consumidor')}
    ${button('version', 'Alternar contrato v1 / v2 incompatível')}
    ${button('check', 'Validar integração')}
    </div>
    <h4>Dependências e contratos</h4>${output('graph')}
    ${output('summary')}
    <h4>Impacto e testes</h4>${output('impact')}
    ${output('tests')}`,
  );
}

export function debtLab() {
  return lab(
    'debt',
    'Dívida técnica e evolução de software',
    'Compare o mesmo backlog em dois cenários. Cada ponto representa esforço fictício. As duas equipes podem executar as mesmas atividades de manutenção.',
    `${select('strategy', 'Estratégia')}
    ${select('feature', 'Funcionalidade')}
    ${output('backlog')}
    <div class="sim-actions">${button('deliver', 'Implementar funcionalidade')}
    </div>${select('component', 'Componente para manutenção')}
    ${select('issue', 'Pendência técnica')}
    <div class="sim-actions">${button('test', 'Adicionar teste de regressão')}
    ${button('refactor', 'Refatorar componente')}
    ${button('resolve', 'Resolver pendência selecionada')}
    </div>${output('detail')}
    <h4>Comparação das estratégias</h4>${output('comparison')}`,
  );
}

export function reviewLab() {
  return lab(
    'review',
    'Revisão defensiva de código gerado por IA',
    'Analise exemplos predefinidos e execute casos de teste locais. A aprovação cobre apenas os critérios e os exemplos desta ficha.',
    `${select('scenario', 'Solicitação fictícia à IA')}
    ${output('criteria')}
    <h4>Código em revisão</h4><pre data-code="current"></pre><div class="sim-actions">${button('analyze', 'Analisar código')}
    ${button('correct', 'Aplicar correção recomendada')}
    ${button('run', 'Executar testes')}
    </div>${output('findings')}
    ${output('results')}<details><summary>Comparar original e revisão proposta</summary>
    <h4>Original</h4><pre data-code="original"></pre>
    <h4>Revisado</h4><pre data-code="fixed"></pre></details>`,
  );
}
