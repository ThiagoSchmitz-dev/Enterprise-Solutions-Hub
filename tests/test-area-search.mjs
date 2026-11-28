import assert from 'node:assert/strict';
import test from 'node:test';
import index from '../dist/area-index.mjs';
import {
  matchingAreas,
  queryLimit,
  readCriteria,
  searchPath,
  tokens,
} from '../src/foundation/js/features/area-search.mjs';
import { buildAreaIndex } from '../src/foundation/templates/presentation.mjs';

const ids = (query = '', area = '', topics = []) =>
  matchingAreas(index, { query, area, topics }).map((a) => a.id);
const criteria = (params) => readCriteria(new URLSearchParams(params), index);

test('áreas em ordem canônica e índice construído exclusivamente com a projeção pública', () => {
  assert.equal(index.length, 13);
  assert.deepEqual(
    ids(),
    index.map((a) => a.id),
  );
  assert.deepEqual(buildAreaIndex(index.map(({ id, name }) => ({ id, name }))), index);
  assert.throws(() => buildAreaIndex(index.slice(1)), /fora da projeção/);
});
test('caixa, acentos, espaços, ordem e siglas como palavras inteiras', () => {
  for (const term of [
    'Inteligência Artificial',
    'INTELIGENCIA ARTIFICIAL',
    ' artificial,   inteligência! ',
    'IA',
  ])
    assert.deepEqual(ids(term), ['area-ai']);
  assert.ok(!tokens('tecnologia').includes('ia'));
  assert.deepEqual(ids('eguran'), []);
});
test('números, separadores decimais e termos técnicos mantêm significado', () => {
  assert.deepEqual(tokens('3D • 4,0/4.0'), ['3d', '4.0']);
  assert.deepEqual(ids('Indústria 4,0'), ['area-industrial']);
  assert.deepEqual(ids('3D'), []);
  assert.deepEqual(ids('IoT'), ids('internet das coisas'));
  assert.ok(ids('IoT').includes('area-iot'));
});
test('equivalências documentadas e conjunção dos termos', () => {
  assert.deepEqual(ids('automatizar processos'), ['area-integration', 'area-industrial']);
  assert.deepEqual(ids('analisar dados'), ['area-data']);
  assert.deepEqual(ids('APIs'), ids('integrações'));
  assert.deepEqual(ids('cybersecurity'), ids('cibersegurança'));
  assert.deepEqual(ids('cloud'), ids('nuvem'));
  assert.deepEqual(ids('segurança de dados'), ['area-cyber']);
  assert.deepEqual(ids('VPN-indisponível'), []);
  assert.deepEqual(ids('...'), []);
});
test('escopo único, união de temas, interseção entre dimensões e remoção de filtros', () => {
  assert.deepEqual(ids('', 'area-ai'), ['area-ai']);
  assert.deepEqual(ids('', '', ['cloud']), ['area-cloud']);
  assert.deepEqual(ids('', '', ['cloud', 'ia']), ['area-ai', 'area-cloud']);
  assert.deepEqual(ids('docker', 'area-cloud', ['ia', 'cloud']), ['area-cloud']);
  assert.deepEqual(ids('docker', 'area-cloud', ['ia']), []);
  assert.deepEqual(ids('docker', 'area-cyber', ['cloud']), []);
  assert.equal(ids().length, 13);
});
test('URL com IDs desconhecidos, repetidos, campos inesperados e entradas longas', () => {
  assert.deepEqual(
    criteria(
      'area=invalida&area=area-ai&tema=z&tema=cloud&tema=ia&tema=cloud&q=IA&q=outro&extra=1',
    ),
    { query: 'IA', area: '', topics: ['ia', 'cloud'] },
  );
  assert.equal(Array.from(criteria('q=' + 'é'.repeat(320)).query).length, queryLimit);
  assert.equal(criteria('q=++Nuvem%09++IoT++').query, 'Nuvem IoT');
  assert.deepEqual(ids(criteria('q=%E0%A4%A').query), []);
});
test('endereço canônico codifica e recupera caracteres literais sem criar parâmetros', () => {
  const input = { query: '<b> & ?q=# /', area: 'area-ai', topics: ['ia', 'cloud'] };
  const path = searchPath('solucoes.html', input);
  assert.ok(!/[<>#]/.test(path));
  assert.deepEqual(criteria(path.split('?')[1]), input);
  assert.equal(searchPath('solucoes.html', criteria('')), 'solucoes.html');
});
