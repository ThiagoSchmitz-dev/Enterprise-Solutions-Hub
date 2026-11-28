import { governanceResearch, governanceLab } from '../sheets/governance-research.mjs';
import {
  webMobileResearch,
  dependencyLab,
  checkoutLab,
  accessibilityLab,
} from '../sheets/web-mobile-research.mjs';
import { erpResearch, erpDemo } from '../sheets/erp-research.mjs';
import { networkResearch, networkDemo } from '../sheets/network-research.mjs';
import {
  qualityResearch,
  stabilityDemo,
  fixturesDemo,
  checkoutDemo,
} from '../sheets/quality-research.mjs';
import { iotResearch, networkLab, accessLab, fleetLab } from '../sheets/iot-research.mjs';
import {
  industrialResearch,
  teamLab,
  lineLab,
  contractLab,
  financeLab,
} from '../sheets/industrial-research.mjs';
import {
  integrationResearch,
  migrationLab,
  eventsLab,
  reimbursementLab,
} from '../sheets/integration-research.mjs';
import { softwareResearch, legacyLab, debtLab, reviewLab } from '../sheets/software-research.mjs';
import {
  dataResearch,
  pipelineLab,
  schemaLab,
  metricsLab,
  predictionLab,
} from '../sheets/data-research.mjs';
import { cyberResearch, accessDemo, supplierDemo, paymentDemo } from '../sheets/cyber-research.mjs';
import { aiResearch, aiSimulation } from '../sheets/ai-research.mjs';
import { cloudResearch } from '../sheets/cloud-research.mjs';
import { costSimulation, regionSimulation } from '../sheets/cloud-simulations.mjs';
import { resolveSolutionsPanel, transitionSolutions } from '../../data/buildSolutionsViewModel.mjs';
import { areaIcon } from './presentation.mjs';
import { results } from './search-results.mjs';
const messages = {
  empty: 'Ainda não há projetos publicados.',
  empty_area: 'Ainda não há projetos publicados nesta área.',
};

const readings = {
  'area-ai': aiResearch,
  'area-cyber': cyberResearch,
  'area-data': dataResearch,
  'area-cloud': cloudResearch,
  'area-software': softwareResearch,
  'area-integration': integrationResearch,
  'area-industrial': industrialResearch,
  'area-iot': iotResearch,
  'area-quality': qualityResearch,
  'area-network': networkResearch,
  'area-business-systems': erpResearch,
  'area-web-mobile': webMobileResearch,
  'area-governance': governanceResearch,
};
const simulations = {
  ...Object.fromEntries(
    governanceResearch.map((item, index) => [item.id, () => governanceLab(index)]),
  ),
  'p-12-1': dependencyLab,
  'p-12-2': checkoutLab,
  'p-12-3': accessibilityLab,
  'p-2-1': accessDemo,
  'p-2-2': supplierDemo,
  'p-2-3': paymentDemo,
  'p-3-1': pipelineLab,
  'p-3-2': schemaLab,
  'p-3-3': metricsLab,
  'p-3-4': predictionLab,
  'p-4-1': regionSimulation,
  'p-4-2': costSimulation,
  'p-5-1': legacyLab,
  'p-5-2': debtLab,
  'p-5-3': reviewLab,
  'p-6-1': migrationLab,
  'p-6-2': eventsLab,
  'p-6-3': reimbursementLab,
  'p-7-1': teamLab,
  'p-7-2': lineLab,
  'p-7-3': contractLab,
  'p-7-4': financeLab,
  'p-8-1': networkLab,
  'p-8-2': accessLab,
  'p-8-3': fleetLab,
  'p-9-1': stabilityDemo,
  'p-9-2': fixturesDemo,
  'p-9-3': checkoutDemo,
  ...Object.fromEntries(erpResearch.map((item, index) => [item.id, () => erpDemo(index)])),
  ...Object.fromEntries(networkResearch.map((item, index) => [item.id, () => networkDemo(index)])),
};

function researchVideo(item) {
  if (!item.video)
    return '<h4>Vídeo da pesquisa</h4><p>A pesquisa não identificou um vídeo confirmado para esta ficha.</p>';
  const videoId = new URL(item.video).searchParams.get('v');
  const start = item.time
    ? item.time.split(':').reduce((total, part) => total * 60 + Number(part), 0)
    : null;
  const timeLabel = item.time ? ' · ' + item.time : '';
  const embed =
    'https://www.youtube-nocookie.com/embed/' + videoId + (start === null ? '' : '?start=' + start);
  const fallback = item.video + (start === null ? '' : '&amp;t=' + start + 's');
  return `<h4>Vídeo da pesquisa${timeLabel}</h4><p>${item.segment}</p>
    <template data-player><iframe class="cloud-video" src="${embed}"
      title="Vídeo em inglês · ${item.title}${timeLabel}" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></template>
    <div data-player-slot></div>
    <p class="video-help"><a href="${fallback}" target="_blank" rel="noopener noreferrer">Assistir no YouTube${item.time ? ' a partir de ' + item.time : ''}</a>.</p>`;
}

function researchSheet(item) {
  const simulation = simulations[item.id];
  return `<article class="cloud-sheet" data-sheet="${item.id}" id="${item.id}" hidden>
    <h3>${item.title}</h3><div data-part="problem">
    <h4>Contexto</h4><p>${item.context}</p>${item.cause ? '<h4>Causas</h4><p>' + item.cause + '</p>' : ''}<h4>Impacto para a empresa</h4><p>${item.impact}</p>
    <h4>Evidências da pesquisa</h4><p>${item.evidence}</p>
    <p><a href="${item.url}" target="_blank" rel="noopener noreferrer">${item.source}</a></p>
    ${item.additionalUrl ? '<p><a href="' + item.additionalUrl + '" target="_blank" rel="noopener noreferrer">' + item.additionalSource + '</a></p>' : ''}
    ${item.note ? '<p>' + item.note + '</p>' : ''}
    ${researchVideo(item)}</div>
    <div data-part="solution" hidden>${simulation ? simulation() : aiSimulation(item.id)}
    ${item.solution ? '<details><summary>Proposta da pesquisa</summary><p>' + item.solution + '</p></details>' : ''}
    <h4>Áreas relacionadas</h4><p>${item.related}</p></div></article>`;
}

export function explorer(view) {
  const initial = resolveSolutionsPanel(view);
  const rows = view.areas
    .map((area) => {
      const expanded = transitionSolutions(view, initial.state, {
        type: 'toggleArea',
        id: area.id,
      });
      const contents = readings[area.id]
        ? readings[area.id]
            .map(
              (item) =>
                `<button class="reading-option" data-reading="${item.id}" aria-controls="${item.id}" aria-pressed="false">${item.title}</button>`,
            )
            .join('')
        : `<p>${messages[expanded.status]}</p>`;
      return `<details name="areas" class="area-row"><summary aria-controls="${area.id}"><span class="badge">${areaIcon(area.id)}</span><strong>${area.name}</strong><i class="chevron" aria-hidden="true"></i></summary><div class="area-content" id="${area.id}">${contents}</div></details>`;
    })
    .join('');
  return `<section class="intro"><p class="eyebrow">Catálogo ESH</p><h1>Catálogo de Soluções</h1><p>Explore problemas empresariais, consulte as evidências e experimente as soluções.</p></section>
  ${results('solucoes.html')}<div class="explorer"><aside><h2 class="empty-tree-label" hidden>Áreas de solução</h2><details open class="area-drawer"><summary><h2>Áreas de solução</h2><i class="chevron" aria-hidden="true"></i></summary><p class="tree-hint">Role a lista para explorar as áreas.</p><div class="tree">${rows}</div></details></aside>
  <section class="workspace"><h2>Espaço de exploração</h2><div class="panel"><button type="button" class="return-area" hidden>Voltar à área selecionada</button><div class="tabs"><button data-section="problem" disabled>Problema</button><button data-section="solution" disabled>Solução</button></div>
  ${Object.values(readings).flat().map(researchSheet).join('')}<div class="empty-region"><svg class="empty-icon" viewBox="0 0 108 90" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="3" width="91" height="70" rx="11"/><path d="M20 25h21l9 9h28M21 43h39m-39 13h29"/><circle cx="79" cy="61" r="13"/><path d="m89 71 13 13"/></svg>
  <div role="status"><h3 class="global-msg">Explore ${Object.values(readings).flat().length} fichas em ${Object.keys(readings).length} áreas. Escolha uma área e selecione uma ficha.</h3><h3 class="governance-msg">Selecione uma ficha de Governança e Conformidade de TI.</h3><h3 class="mobile-msg">Selecione uma ficha de Soluções Web e Mobile.</h3><h3 class="erp-msg">Selecione uma ficha de Sistemas de Gestão Empresarial.</h3><h3 class="network-msg">Selecione uma ficha de Engenharia de Redes e Conectividade.</h3><h3 class="quality-msg">Selecione uma ficha de Engenharia de Qualidade e Testes.</h3><h3 class="iot-msg">Selecione uma ficha de Internet das Coisas e Sistemas Embarcados.</h3><h3 class="industrial-msg">Selecione uma ficha de Tecnologia Industrial e Robótica.</h3><h3 class="integration-msg">Selecione uma ficha de Integração e Automação Empresarial.</h3><h3 class="software-msg">Selecione uma ficha de Desenvolvimento e Modernização de Software.</h3><h3 class="data-msg">Selecione uma ficha de Engenharia de Dados e Análise de Dados.</h3><h3 class="cyber-msg">Selecione uma ficha de Cibersegurança e Confiança Digital.</h3><h3 class="ai-msg">Selecione uma ficha de IA e Sistemas Inteligentes.</h3><h3 class="cloud-msg">Selecione uma ficha de Nuvem e Infraestrutura.</h3><h3 class="area-msg">${messages.empty_area}</h3></div>
  <p class="trail">Área → Ficha → Problema ou Solução</p></div></div></section></div>`;
}
