// Conteúdo editorial autorizado para a página Soluções.
export const cloudResearch = [
  {
    id: 'p-4-1',
    title: '4.1 · Indisponibilidade da nuvem',
    context:
      'Quando loja, pagamentos, estoque e atendimento dependem da mesma região de nuvem, uma falha regional pode interromper vários serviços ao mesmo tempo. A dependência aumenta quando esses serviços também compartilham componentes centrais.',
    impact:
      'Clientes podem ficar sem acesso ao site ou aplicativo. Empresas que vendem, atendem ou processam pagamentos pela internet podem perder vendas, interromper o atendimento e sofrer danos à reputação.',
    evidence:
      'Segundo a Ookla, a falha de 20 de outubro de 2025 na região us-east-1 da AWS afetou mais de 3.500 empresas em mais de 60 países. O Downdetector registrou mais de 17 milhões de relatos de usuários. Snapchat, Ring, Robinhood, McDonald’s e Fortnite estão entre os serviços citados.',
    source: 'Ookla · análise da interrupção na AWS',
    url: 'https://www.ookla.com/articles/aws-outage-q4-2025',
    video: 'https://www.youtube.com/watch?v=tV_-LJz8quA',
    time: '02:18',
    segment:
      'O vídeo atribui a origem da interrupção a uma falha no DNS do DynamoDB e explica como o problema se propagou a outros serviços.',
    solution:
      'Em um painel fictício de loja, o visitante escolheria onde executar a frente de loja, os pagamentos, o estoque e o atendimento. As opções seriam uma única região, duas regiões do mesmo provedor ou dois provedores. Ao simular uma falha na região principal, o painel indicaria os serviços disponíveis e interrompidos e o tempo estimado de recuperação. Usuários afetados, custos e tempos seriam simulados.',
    related: 'SRE e confiabilidade, DevOps, arquitetura de software, segurança e observabilidade.',
  },
  {
    id: 'p-4-2',
    title: '4.2 · Desperdício de recursos',
    context:
      'Servidores, bancos de dados e armazenamento continuam gerando cobrança mesmo quando são pouco usados. Sem responsável, prazo ou regra de desligamento, recursos criados para testes ou demandas pontuais podem ficar esquecidos.',
    impact:
      'A equipe técnica perde visibilidade do uso, o financeiro recebe uma conta maior que a prevista e a liderança tem menos orçamento para produto, segurança e melhorias.',
    evidence:
      'O State of FinOps 2025 descreve o desafio de controlar gastos crescentes. A pesquisa atribui à Flexera a estimativa de que 27% dos gastos com infraestrutura e plataformas como serviço foram desperdiçados em 2025. Segundo a Capgemini, 76% das organizações pesquisadas ultrapassaram o orçamento de nuvem nos 12 meses anteriores, em média por 10%.',
    source: 'State of FinOps 2025',
    url: 'https://data.finops.org/2025-report/',
    note: 'O material recebido cita Flexera e Capgemini, mas não fornece os links diretos desses dois levantamentos.',
    video: 'https://www.youtube.com/watch?v=IYP-7XebdcE',
    time: '22:54',
    segment:
      'O apresentador aborda ferramentas como o Kubecost para identificar desperdício e oportunidades de redução de custo.',
    solution:
      'Com uma fatura fictícia, o visitante avaliaria uma máquina virtual ligada aos domingos, um banco pouco usado e um armazenamento com arquivos antigos. Poderia manter, desligar, redimensionar ou mudar o plano de um recurso. A tela recalcularia o custo mensal e a economia, com um alerta quando a escolha pudesse afetar a disponibilidade. Os recursos e valores seriam simulados.',
    related:
      'FinOps, engenharia de plataforma, automação e DevOps, governança de TI e análise de dados.',
  },
];
