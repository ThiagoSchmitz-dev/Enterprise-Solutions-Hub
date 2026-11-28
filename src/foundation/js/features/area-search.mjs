// Vocabulário editorial público. As associações por área ficam no gerador do índice.
export const topics = [
  { id: 'ia', label: 'Inteligência Artificial' },
  { id: 'automacao', label: 'Automação' },
  { id: 'apis', label: 'APIs e Integrações' },
  { id: 'cloud', label: 'Cloud' },
  { id: 'ciberseguranca', label: 'Cibersegurança' },
  { id: 'dados', label: 'Dados' },
];

export const queryLimit = 160;

const synonyms = [
  ['automacao', 'automacoes', 'automatizar', 'automatize', 'automatizados', 'automatizacao'],
  ['integracao', 'integracoes', 'integrar', 'integre', 'api', 'apis'],
  ['nuvem', 'cloud'],
  ['ciberseguranca', 'cybersecurity'],
  ['processo', 'processos'],
  ['dados', 'dado'],
  ['analise', 'analises', 'analisar'],
  ['rede', 'redes'],
  ['sistema', 'sistemas'],
  ['teste', 'testes'],
];
const equivalent = new Map(synonyms.flatMap((group) => group.map((word) => [word, group[0]])));
const stopWords = new Set('a as o os e de da das do dos em com por para um uma'.split(' '));

export function tokens(text) {
  const normalized = text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/(\d),(?=\d)/g, '$1.');
  const words = normalized.match(/[\p{L}\p{N}]+(?:\.\d+)*/gu) ?? [];
  return [
    ...new Set(
      words.filter((word) => !stopWords.has(word)).map((word) => equivalent.get(word) ?? word),
    ),
  ];
}

export function readCriteria(params, areas) {
  const raw = params.get('q') ?? '';
  const query = Array.from(raw.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim())
    .slice(0, queryLimit)
    .join('')
    .trim();
  const area = params.get('area') ?? '';
  const requested = new Set(params.getAll('tema'));
  return {
    query,
    area: areas.some((entry) => entry.id === area) ? area : '',
    topics: topics.filter((topic) => requested.has(topic.id)).map((topic) => topic.id),
  };
}

export function searchPath(page, criteria) {
  const params = new URLSearchParams();
  if (criteria.query) params.set('q', criteria.query);
  if (criteria.area) params.set('area', criteria.area);
  for (const id of criteria.topics) params.append('tema', id);
  const query = params.toString();
  return page + (query ? '?' + query : '');
}

export function matchingAreas(areas, criteria) {
  const words = tokens(criteria.query);
  return areas.filter(
    (area) =>
      (!criteria.area || area.id === criteria.area) &&
      (!criteria.topics.length || criteria.topics.some((id) => area.topics.includes(id))) &&
      (!criteria.query || (words.length > 0 && words.every((word) => area.words.includes(word)))),
  );
}
