import { topics, tokens } from '../js/features/area-search.mjs';

// Textos e motivos editoriais do mockup público Nossas Áreas.
// Identidade, nomes e ordem das áreas vêm da projeção pública.
const motifs = {
  'area-ai': [
    'Sistemas inteligentes, automação de decisões e aplicações de IA.',
    ['IA Generativa', 'ML', 'Agentes'],
    'M12 5c-2-5-7-3-7 1-4 1-4 6-2 8-2 4 1 7 4 7 1 3 5 2 5-1V5Zm0 0c2-5 7-3 7 1 4 1 4 6 2 8 2 4-1 7-4 7-1 3-5 2-5-1M8 6v4H5m3 7v-3H5m11-8v4h3m-3 7v-3h3',
  ],
  'area-cyber': [
    'Proteção de dados, identidade digital e construção de confiança em sistemas.',
    ['Segurança', 'IAM', 'Zero Trust'],
    'M12 2 21 5v7c0 5-5 9-9 11-4-2-9-6-9-11V5Zm-3 9h6v6H9Zm1 0V9a2 2 0 0 1 4 0v2',
  ],
  'area-data': [
    'Coleta, tratamento, processamento e análise de dados em escala.',
    ['ETL', 'DataOps', 'Analytics'],
    'M3 5a9 3 0 1 0 18 0 9 3 0 1 0-18 0Zm0 0v14c0 4 18 4 18 0V5M3 12c0 4 18 4 18 0',
  ],
  'area-cloud': [
    'Infraestrutura em nuvem, escalabilidade e modernização de plataformas.',
    ['Cloud', 'Containers', 'DevOps'],
    'M8 18H6a5 5 0 0 1-1-10 7 7 0 0 1 13-1 6 6 0 0 1 0 12h-2m-4 1V9m-4 4 4-4 4 4',
  ],
  'area-software': [
    'Desenvolvimento, modernização e evolução de sistemas.',
    ['Arquitetura', 'APIs', 'Modernização'],
    'M7 6 1 12l6 6m10-12 6 6-6 6M15 3 9 21',
  ],
  'area-integration': [
    'Integração de sistemas, processos e automações empresariais.',
    ['APIs', 'Workflows'],
    'M2 9h6v6H2Zm14-7h6v6h-6Zm0 14h6v6h-6ZM8 12h4m0 0V5h4m-4 7v7h4',
  ],
  'area-industrial': [
    'Automação industrial, robótica e otimização de processos produtivos.',
    ['PLC', 'SCADA', 'Indústria 4.0'],
    'M3 21h15v2H3Zm3 0v-5l8-8 4 3-8 7v3M13 7l3-4 5 3-2 5Zm6-3 2-2 2 2-2 2M3 6l3-3 3 3-3 3Z',
  ],
  'area-iot': [
    'Dispositivos conectados, coleta de dados e sistemas embarcados.',
    ['IoT', 'Embarcados', 'Edge'],
    'M5 22 12 7l7 15M9 15h6M12 6v1M7 4a8 8 0 0 0-2 8m12-8a8 8 0 0 1 2 8M4 2a12 12 0 0 0-3 12M20 2a12 12 0 0 1 3 12',
  ],
  'area-quality': [
    'Qualidade de software, testes automatizados e garantia de confiabilidade.',
    ['Testes', 'Automação', 'QA'],
    'M12 2 21 6v6c0 5-5 9-9 11-4-2-9-6-9-11V6Zm-5 10 3 3 7-7',
  ],
  'area-network': [
    'Projeto, operação e segurança de redes e conectividade.',
    ['Redes', 'SD-WAN', 'Observabilidade'],
    'M5 11l12-7M5 13l12 7M19 7v10M1 12a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0Zm15-8a3 3 0 1 0 6 0 3 3 0 1 0-6 0Zm0 16a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z',
  ],
  'area-business-systems': [
    'Soluções corporativas para gestão, operação e tomada de decisão.',
    ['ERP', 'CRM', 'BI'],
    'M1 7 12 1l11 6-11 6ZM1 12l11 6 11-6M1 17l11 6 11-6',
  ],
  'area-web-mobile': [
    'Aplicações web e mobile com foco em experiência, desempenho e escala.',
    ['Web', 'Mobile', 'PWA'],
    'M12 17H2V3h16v5M8 17v3m-5 1h9m3-11h8v13h-8Z',
  ],
  'area-governance': [
    'Governança de TI, gestão de riscos, conformidade e uso responsável da tecnologia.',
    ['Governança', 'Riscos', 'Compliance'],
    'M12 2 21 6v6c0 5-5 9-9 11-4-2-9-6-9-11V6Zm0 6v9m-4-5h8',
  ],
};

function drawing(path) {
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    path +
    '"/></svg>'
  );
}
export function areaIcon(id) {
  return drawing(motifs[id][2]);
}

// Lista editorial pública transcrita de Início Definitivo - 1, independente dos projetos.
const featuredCopy = {
  'area-ai': [
    'IA & Sistemas Inteligentes',
    'Assistente Inteligente Corporativo',
    'Automatize atendimentos e tarefas com IA conversacional.',
    ['Next.js', 'OpenAI', 'Python'],
  ],
  'area-cyber': [
    'Cibersegurança',
    'Monitor de Segurança Avançado',
    'Detecte e previna ameaças em tempo real.',
    ['SIEM', 'Cybersecurity', 'AWS'],
  ],
  'area-data': [
    'Engenharia de Dados',
    'Pipeline de Dados Inteligente',
    'Integre, trate e analise seus dados com eficiência.',
    ['Python', 'Spark', 'BigQuery'],
  ],
  'area-cloud': [
    'Cloud & Infraestrutura',
    'Infraestrutura Escalável',
    'Implante e gerencie sua infraestrutura com flexibilidade.',
    ['AWS', 'Docker', 'Kubernetes'],
  ],
  'area-software': [
    'Desenvolvimento de Software',
    'Plataforma Web Moderna',
    'Desenvolva aplicações robustas e escaláveis.',
    ['React', 'Node.js', 'TypeScript'],
  ],
  'area-integration': [
    'Integração Empresarial',
    'Conecte Seus Sistemas',
    'Integre plataformas e automatize processos empresariais.',
    ['APIs', 'n8n', 'Java'],
  ],
  'area-industrial': [
    'Tecnologia Industrial',
    'Automação Industrial',
    'Otimize processos com robótica e automação inteligente.',
    ['ROS', 'PLC', 'IoT'],
  ],
  'area-iot': [
    'IoT & Sistemas Embarcados',
    'Soluções Conectadas',
    'Dispositivos inteligentes para um mundo mais integrado.',
    ['ESP32', 'MQTT', 'IoT'],
  ],
};

// Apenas relações explícitas nos nomes, descrições e etiquetas públicos.
const topicAreas = {
  ia: ['area-ai'],
  automacao: ['area-ai', 'area-integration', 'area-industrial', 'area-quality'],
  apis: ['area-software', 'area-integration'],
  cloud: ['area-cloud'],
  ciberseguranca: ['area-cyber', 'area-network'],
  dados: ['area-data', 'area-cyber', 'area-iot'],
};

export function buildAreaIndex(publicAreas) {
  const ids = new Set(publicAreas.map((area) => area.id));
  for (const id of [
    ...Object.keys(motifs),
    ...Object.keys(featuredCopy),
    ...Object.values(topicAreas).flat(),
  ]) {
    if (!ids.has(id)) throw Error('Área editorial fora da projeção pública: ' + id);
  }
  return publicAreas.map(({ id, name }) => {
    const [description, tags] = motifs[id];
    const labels = topics.filter((topic) => topicAreas[topic.id].includes(id));
    const words = tokens(
      [
        name,
        description,
        ...tags,
        ...(featuredCopy[id] ?? []).flat(),
        ...labels.map((t) => t.label),
      ].join(' '),
    );
    if (words.includes('iot')) {
      for (const alias of tokens('internet das coisas'))
        if (!words.includes(alias)) words.push(alias);
    }
    return { id, name, topics: labels.map((t) => t.id), words };
  });
}

export function areaCard(area, featured) {
  const [category, title, description, tags] = featured
    ? featuredCopy[area.id]
    : ['', area.name, ...motifs[area.id]];
  const action = `<a class="card-link" href="solucoes.html#${area.id}" aria-label="Explorar ${area.name}"><span aria-hidden="true">${featured ? 'Explorar ' + area.name + ' →' : '→'}</span></a>`;
  const motif = '<span class="motif" aria-hidden="true"></span>';
  return `<article class="card ${featured ? 'featured ' : ''}${area.id}" data-area="${area.id}">${motif}
    <span class="badge">${areaIcon(area.id)}</span><div class="card-text">
    <div class="card-heading">${category ? '<p class="category">' + category + '</p>' : ''}<h3>${title}</h3></div><p>${description}</p></div>
    <ul class="tags">${tags.map((tag) => '<li>' + tag + '</li>').join('')}</ul>${action}</article>`;
}

export const about = `<section id="sobre" tabindex="-1" aria-labelledby="sobre-titulo"><div class="story"><p class="eyebrow">Sobre a ESH</p><h1 id="sobre-titulo">Sobre a <em>ESH.</em></h1>
<p>Explore uma ficha para conhecer o problema empresarial, consultar a pesquisa e experimentar uma solução com dados fictícios. As demonstrações permitem comparar o resultado antes e depois de uma decisão.</p>
<p>A ideia surgiu enquanto eu assistia ao primeiro filme do Homem de Ferro. Como estudante de programação interessado em inteligência artificial, me chamou a atenção a maneira como o protagonista usava a tecnologia para resolver problemas.</p>
<p>Quis criar um espaço em que outras pessoas também pudessem investigar um desafio e testar uma solução. Foi assim que comecei a Enterprise Solutions Hub, um projeto independente que desenvolvo gradualmente.</p>
<p>Hoje as fichas reúnem pesquisas e demonstrações interativas. Quero ampliar o catálogo conforme novas pesquisas e projetos estiverem prontos.</p></div></section>`;
