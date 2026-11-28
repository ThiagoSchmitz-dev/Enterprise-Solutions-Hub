import { solutionScripts } from '../public-scripts.mjs';
import { explorer } from './explorer.mjs';
import { results } from './search-results.mjs';
import { about, areaCard } from './presentation.mjs';
import { topics, queryLimit } from '../js/features/area-search.mjs';

const routes = [
  ['index.html', 'Início'],
  ['solucoes.html', 'Soluções'],
  ['areas.html', 'Nossas Áreas'],
  ['index.html#sobre', 'Sobre'],
];

function controls(areas, isAreas) {
  const hint = isAreas
    ? 'Descreva a área que deseja explorar... Ex.: inteligência artificial, segurança, dados'
    : 'Descreva o problema que deseja resolver... Ex.: automatizar processos, analisar dados';
  const action = isAreas ? 'areas.html' : 'solucoes.html';
  return `<form class="filters" role="search" method="get" action="${action}" aria-label="Pesquisar áreas públicas">
  <div class="query"><button type="submit" class="query-submit" aria-label="Executar busca"><i class="glass" aria-hidden="true"></i></button>
  <input id="busca" type="search" name="q" maxlength="${queryLimit}" aria-label="${isAreas ? 'Descreva a área que deseja explorar' : 'Descreva o problema que deseja resolver'}" aria-describedby="busca-ajuda" placeholder="${hint}"><span id="busca-ajuda" class="sr-only">O texto enviado fica no endereço da página.</span></div>
  <label class="scope"><span aria-hidden="true">⊞</span><select name="area" aria-label="Limitar a busca a uma área"><option value="">Todas as Áreas</option>${areas.map((a) => '<option value="' + a.id + '">' + a.name + '</option>').join('')}</select><i class="chevron" aria-hidden="true"></i></label>
  <details class="topic-filter"><summary><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 3h20l-8 10v7l-4 2v-9z"/></svg> Filtros<span class="topic-count"></span><i class="chevron" aria-hidden="true"></i></summary>
  <fieldset class="topic-panel"><legend>Temas tecnológicos</legend>${topics.map((t) => '<label><input type="checkbox" name="tema" value="' + t.id + '">' + t.label + '</label>').join('')}<button type="button" class="clear-topics">Limpar temas</button></fieldset></details>
  <button type="submit" class="submit">Buscar ${isAreas ? 'Áreas' : 'Soluções'} <span aria-hidden="true">→</span></button></form>`;
}

function landing(areas, isAreas) {
  const noun = isAreas ? 'Nossas Áreas de Solução' : 'Soluções em Destaque';
  const copy = isAreas
    ? 'Explore as áreas de solução tecnológica da ESH e descubra como cada campo pode resolver problemas do mundo real.'
    : 'Explore nosso catálogo de soluções tecnológicas e encontre a ferramenta ideal para o seu negócio.';
  const entries = isAreas ? areas : areas.slice(0, 8);
  return `<div class="landing"><section class="hero"><p class="eyebrow">${isAreas ? noun : 'Soluções ESH'}</p><h1>${isAreas ? 'Explore as áreas de <em>tecnologia.</em>' : 'Transforme desafios<br>em soluções <em>reais.</em>'}</h1><p>${copy}</p></section>
  ${controls(areas, isAreas)}<section class="gallery"><div class="section-title"><div><h2>${noun}</h2>${isAreas ? '' : '<p class="editorial-note">Exemplos de aplicação. Cada cartão abre uma área do catálogo.</p>'}</div>${isAreas ? '' : '<a href="solucoes.html">Ver todas as soluções <b>→</b></a>'}</div>${isAreas ? results('areas.html') : ''}
  <div class="grid">${entries.map((area) => areaCard(area, !isAreas)).join('')}</div></section></div>`;
}

function contacts() {
  const profiles = [
    [
      'LinkedIn de Thiago Schmitz',
      'https://www.linkedin.com/in/thiago-schmitz-4526143b2',
      '<path d="M3 8h4v13H3zM5 2a2.35 2.35 0 1 1 0 4.7A2.35 2.35 0 0 1 5 2Zm5 6h4v1.8c1-1.5 2.3-2.1 4-2.1 3.5 0 4.5 2.3 4.5 5.5V21h-4.2v-7.1c0-1.8-.4-2.9-2-2.9-1.6 0-2.2 1.2-2.2 3V21H10z"/>',
    ],
    [
      'GitHub de Thiago Schmitz',
      'https://github.com/ThiagoSchmitz-dev',
      '<path d="M12 1a11 11 0 0 0-3.48 21.43c.55.1.75-.24.75-.53v-2.05c-3.06.67-3.71-1.3-3.71-1.3-.5-1.28-1.22-1.62-1.22-1.62-1-.69.08-.68.08-.68 1.1.08 1.68 1.14 1.68 1.14.98 1.68 2.57 1.2 3.2.91.1-.71.39-1.2.7-1.48-2.44-.28-5.01-1.22-5.01-5.44 0-1.2.43-2.19 1.14-2.96-.12-.28-.5-1.4.1-2.91 0 0 .93-.3 3.03 1.13a10.55 10.55 0 0 1 5.5 0c2.1-1.42 3.02-1.13 3.02-1.13.6 1.52.22 2.64.11 2.91.72.77 1.13 1.76 1.13 2.96 0 4.23-2.57 5.16-5.02 5.43.4.34.75 1.01.75 2.04v3.05c0 .3.2.64.76.53A11 11 0 0 0 12 1Z"/>',
    ],
    [
      'Enviar e-mail a Thiago Schmitz',
      'mailto:thiago.schmitz.60@gmail.com',
      '<g fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"><rect x="2" y="4.5" width="20" height="15" rx="1.5"/><path d="m3 6 9 7 9-7"/></g>',
    ],
  ];
  return (
    '<div class="contacts">' +
    profiles
      .map(([label, href, icon]) => {
        const external = href.startsWith('https:')
          ? ' target="_blank" rel="noopener noreferrer"'
          : '';
        return `<a href="${href}" aria-label="${label}"${external}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${icon}</svg><span>${label.startsWith('Enviar') ? 'E-mail' : label.split(' ')[0]}</span></a>`;
      })
      .join('') +
    '</div>'
  );
}

export function page(file, view) {
  const home = file === 'index.html';
  const solutions = file === 'solucoes.html';
  const title = routes.find(([url]) => url === file)[1];
  const nav = routes
    .map(([url, label]) => {
      const icon =
        label === 'Início'
          ? '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="currentColor" d="M1 11 12 1l11 10h-3v11h-6v-7h-4v7H4V11z"/></svg>'
          : '';
      const link = (attributes) =>
        '<a href="' + url + '"' + attributes + '>' + icon + label + '</a>';
      if (home && (label === 'Início' || label === 'Sobre')) {
        return (
          link(' class="on-landing"' + (label === 'Início' ? ' aria-current="page"' : '')) +
          link(' class="on-story"' + (label === 'Sobre' ? ' aria-current="location"' : ''))
        );
      }
      return link(url === file ? ' aria-current="page"' : '');
    })
    .join('');
  const main = solutions ? explorer(view) : landing(view.areas, !home) + (home ? about : '');
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>${title} | Enterprise Solutions Hub</title><link rel="stylesheet" href="esh.css"><script type="module" src="search-ui.mjs"></script>${solutions ? solutionScripts.map((name) => '<script defer src="' + name + '"></script>').join('') : ''}</head>
<body class="${home ? 'home' : solutions ? 'solutions' : 'areas'}"><a class="skip on-landing" href="#principal">Pular para o conteúdo</a>${home ? '<a class="skip on-story" href="#sobre">Pular para o conteúdo</a>' : ''}
<header><a href="index.html" class="brand"><img src="marca.png" alt=""><span>Enterprise Solutions Hub</span></a><nav aria-label="Principal">${nav}</nav><a class="search" href="index.html#busca" aria-label="Ir à busca de áreas e soluções"><i class="glass" aria-hidden="true"></i><span>Ir à busca</span></a></header>
<main id="principal" tabindex="-1"><noscript>Ative o JavaScript para aplicar a busca e os filtros. As áreas continuam disponíveis para navegação.</noscript>${main}</main><footer><div class="signature"><img src="marca.png" alt=""><span>Enterprise Solutions Hub</span></div><p>Para sugestões de melhoria, problemas ou soluções, contate</p>${contacts()}</footer></body></html>`;
}
