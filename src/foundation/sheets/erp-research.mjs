import { actionGroups } from '../templates/action-groups.mjs';
export const erpResearch = [
  {
    id: 'p-11-1',
    title: '11.1 · Troca de ERP trava vendas e estoque',
    context:
      'Na entrada de um novo ERP, vendedores, estoque e faturamento precisam conseguir atender o mesmo pedido de ponta a ponta.',
    cause:
      'Cadastros incompletos, saldos sem conferência ou fluxos ainda inativos podem impedir a reserva e a expedição.',
    impact:
      'Pedidos atrasam, clientes deixam de receber mercadorias e vendas previstas deixam de se realizar.',
    evidence:
      'A Lamb Weston estimou que a transição do ERP reduziu as vendas líquidas em aproximadamente US$ 135 milhões no terceiro trimestre fiscal de 2024. A empresa relatou menor atendimento dos pedidos e perda temporária de visibilidade dos estoques nos centros de distribuição.',
    source: 'Lamb Weston · resultados do terceiro trimestre fiscal de 2024',
    url: 'https://investors.lambweston.com/static-files/5639241b-ac57-4c22-adf4-590233d41a47',
    video: 'https://www.youtube.com/watch?v=u0nxHml2M0k',
    time: '03:19',
    segment:
      'A pesquisa indica 03:19. O título exibido pelo player menciona 2023. A associação desse trecho ao caso de 2024 permanece pendente. O valor reportado consta no documento da companhia acima.',
    related: 'Operações, gestão de mudanças e testes de processos empresariais.',
  },
  {
    id: 'p-11-2',
    title: '11.2 · Consultoria entrega ERP mal implementado',
    context:
      'O aceite de um ERP exige acordo sobre quais operações precisam funcionar e quem responde por cada entrega.',
    cause:
      'Escopo ambíguo, responsabilidades em aberto e ausência de testes de ponta a ponta dificultam a identificação de falhas antes do aceite.',
    impact:
      'A empresa pode enfrentar atrasos, retrabalho, custos adicionais e disputas sobre o que foi entregue.',
    evidence:
      'Segundo a pesquisa fornecida, a Zimmer Biomet iniciou em setembro de 2025 uma disputa judicial com a Deloitte e pediu ao menos US$ 172 milhões. A empresa alegou dificuldades para enviar e receber produtos, emitir faturas e obter relatórios. O valor corresponde ao pedido da autora.',
    note: 'A referência da MassDevice permanece pendente de conferência independente. A ficha descreve as alegações apresentadas na disputa.',
    source: 'MassDevice · relato sobre o pedido da Zimmer Biomet',
    url: 'https://www.massdevice.com/zimmer-biomet-sues-deloitte-for-172-million',
    video: 'https://www.youtube.com/watch?v=A000vUHaD50',
    time: '00:35',
    segment:
      'A pesquisa indica 00:35. Durante a conferência, o YouTube informou que este vídeo é privado. O acesso depende da autorização do proprietário.',
    related: 'Gestão de projetos, testes de aceitação e governança de TI.',
  },
  {
    id: 'p-11-3',
    title: '11.3 · Dados duplicados e inconsistentes atrapalham decisões',
    context:
      'O mesmo produto pode aparecer sob vários códigos locais. Equipes de vendas e compras passam a consultar saldos fragmentados.',
    cause:
      'Variações de descrição, idioma ou classificação e a falta de uma identidade de produto compartilhada dificultam a comparação entre registros.',
    impact:
      'Relatórios de estoque perdem confiabilidade. Orçamentos e decisões de reposição exigem conferência manual.',
    evidence:
      'O material da Constellation Research de 2025 identifica Elisabetta Venezia como diretora de ERP e gestão de dados da GMM Pfaudler. O relato descreve descrições inconsistentes em vários idiomas, registros duplicados e erros em produção e orçamentos.',
    source: 'Constellation Research · Elisabetta Venezia, GMM Pfaudler',
    url: 'https://www.constellationr.com/case-study/2025/elisabetta-venezia',
    related: 'Gestão de dados mestres, qualidade de dados e controle de estoque.',
  },
];

const labs = [
  {
    title: 'Continuidade operacional em sistemas ERP',
    intro:
      'Acompanhe um turno de expedição. Cada pedido reserva unidades livres. A baixa e a fatura ocorrem juntas quando o faturamento está habilitado. A contagem física permite conferir o saldo antes da reserva.',
    actions: {
      activate: 'Ativar novo ERP sem validação completa',
      process: 'Executar operação',
      check: 'Executar checklist de implantação',
      catalog: 'Corrigir cadastro ausente',
      balance: 'Reconciliar saldo',
      billing: 'Habilitar faturamento',
      release: 'Validar entrada em operação',
    },
    sections: ['Pedidos e faturamento', 'Estoque e reservas', 'Prontidão operacional'],
  },
  {
    title: 'Governança e aceitação de projetos ERP',
    intro:
      'Gerencie o aceite da entrega fictícia. Cada requisito obrigatório precisa de responsável e de evidência produzida por um teste aprovado da revisão atual.',
    fields: '<label>Requisito para correção <select name="requirement"></select></label>',
    actions: {
      inspect: 'Analisar implementação',
      test: 'Executar validação',
      fix: 'Corrigir requisito selecionado',
      approve: 'Aprovar implantação',
    },
    sections: ['Requisitos e critérios', 'Evidências de aceitação', 'Comparação da entrega'],
  },
  {
    title: 'Qualidade e consolidação de cadastros',
    intro:
      'Compare dois registros e escolha qual será mantido. A fusão exige o mesmo identificador de fabricante, categoria e unidade compatíveis. Confirme explicitamente qual preço prevalece quando houver divergência.',
    fields:
      '<label>Cadastro canônico <select name="canonical"></select></label><label>Cadastro a incorporar <select name="source"></select></label><label><input type="checkbox" name="price"> Manter o preço do cadastro canônico em caso de divergência</label>',
    actions: {
      audit: 'Auditar catálogo',
      match: 'Analisar correspondências',
      inspect: 'Comparar registros',
      check: 'Validar consolidação',
      merge: 'Consolidar cadastros',
    },
    sections: [
      'Catálogo e referências de estoque',
      'Correspondências e revisão',
      'Comparação dos registros',
    ],
  },
];

export function erpDemo(i) {
  const lab = labs[i];
  const buttons = Object.entries({ ...lab.actions, reset: 'Reiniciar cenário' })
    .map(([key, label]) => '<button type="button" data-step="' + key + '">' + label + '</button>')
    .join('');
  const sections = [...lab.sections, 'Antes e depois', 'Histórico']
    .map(
      (label, index) =>
        '<section class="sim-card"><h5>' +
        label +
        '</h5><p data-output="' +
        index +
        '"></p></section>',
    )
    .join('');
  const buttonPanel =
    i === 0
      ? actionGroups(Object.entries({ ...lab.actions, reset: 'Reiniciar cenário' }), 'step', [
          ['Entrada em operação', ['activate', 'process']],
          ['Diagnóstico', ['check']],
          ['Correção e validação', ['catalog', 'balance', 'billing', 'release']],
          ['Cenário inicial', ['reset']],
        ])
      : '<div class="sim-actions">' + buttons + '</div>';
  return (
    '<section class="cloud-sim" data-erp="' +
    i +
    '"><h4>' +
    lab.title +
    '</h4><p>Simulação local com dados fictícios. ' +
    lab.intro +
    '</p>' +
    (lab.fields
      ? '<fieldset class="sim-card"><legend>Seleção</legend>' + lab.fields + '</fieldset>'
      : '') +
    '' +
    buttonPanel +
    '<p role="status" class="sim-result"></p><div class="sim-grid">' +
    sections +
    '</div></section>'
  );
}
