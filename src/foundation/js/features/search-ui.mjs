import areas from './area-index.mjs';
import { matchingAreas, readCriteria, searchPath, topics } from './area-search.mjs';

const form = document.querySelector('form.filters');
const disclosure = form?.querySelector('.topic-filter');
const boxes = [...(form?.querySelectorAll('[name="tema"]') ?? [])];
const summary = document.querySelector('.search-summary');
const rows = [...document.querySelectorAll('.area-row')];
const cards = [...document.querySelectorAll('.areas .card')];
const isHome = document.body.classList.contains('home');
const readURL = () => readCriteria(new URLSearchParams(location.search), areas);

function updateTopics() {
  const count = boxes.filter((box) => box.checked).length;
  disclosure.querySelector('.topic-count').textContent = count ? ' (' + count + ')' : '';
}

function closeTopics(restoreFocus = false) {
  if (!disclosure?.open) return;
  disclosure.open = false;
  if (restoreFocus) disclosure.querySelector('summary').focus();
}

function syncForm(criteria) {
  if (!form) return;
  form.elements.q.value = criteria.query;
  form.elements.area.value = criteria.area;
  for (const box of boxes) box.checked = criteria.topics.includes(box.value);
  updateTopics();
}

function applySearch(criteria, focusSummary = false) {
  if (!summary) return;
  const active = Boolean(criteria.query || criteria.area || criteria.topics.length);
  const matches = new Set(matchingAreas(areas, criteria).map((a) => a.id));
  for (const card of cards) card.hidden = !matches.has(card.dataset.area);
  for (const row of rows) {
    row.hidden = !matches.has(row.querySelector('summary').getAttribute('aria-controls'));
    if (row.hidden) row.open = false;
  }
  const drawer = document.querySelector('.area-drawer');
  if (drawer) {
    const available = rows.filter((row) => !row.hidden);
    document.querySelector('.global-msg').textContent = available.length
      ? 'Explore ' +
        available.reduce((n, row) => n + row.querySelectorAll('[data-reading]').length, 0) +
        ' fichas em ' +
        available.length +
        ' ' +
        (available.length === 1 ? 'área' : 'áreas') +
        '. Escolha uma área e selecione uma ficha.'
      : 'Nenhuma área corresponde aos filtros. Edite ou limpe a busca.';
    drawer.hidden = matches.size === 0;
    document.querySelector('.empty-tree-label').hidden = !drawer.hidden;
  }
  summary.hidden = !active;
  if (!active) return;
  const scope = areas.find((a) => a.id === criteria.area);
  const labels = topics.filter((t) => criteria.topics.includes(t.id)).map((t) => t.label);
  const details = [criteria.query && '“' + criteria.query + '”', scope?.name, ...labels].filter(
    Boolean,
  );
  const count =
    matches.size === 0
      ? 'Nenhuma área pública corresponde à busca.'
      : matches.size === 1
        ? '1 área pública encontrada.'
        : matches.size + ' áreas públicas encontradas.';
  const status = summary.querySelector('[role="status"]');
  status.textContent = count + ' ' + details.join(' · ');
  const edit = summary.querySelector('.edit-search');
  if (edit) edit.href = searchPath('index.html', criteria) + '#busca';
  if (focusSummary) status.focus({ preventScroll: true });
}

function followFragment() {
  if (isHome)
    document.title =
      (location.hash === '#sobre' ? 'Sobre' : 'Início') + ' | Enterprise Solutions Hub';
  if (
    /^#p-\d+-\d+(?:\/solucao)?$/.test(location.hash) &&
    document.getElementById(location.hash.slice(1).split('/')[0])
  ) {
    document.dispatchEvent(new Event('esh:restore-sheet'));
    return;
  }
  if (location.hash === '#busca') {
    form?.elements.q.focus();
    return;
  }
  if (!rows.length || !location.hash) return;
  const row = rows.find(
    (r) => '#' + r.querySelector('summary').getAttribute('aria-controls') === location.hash,
  );
  if (row && !row.hidden) {
    document.querySelector('.area-drawer').open = true;
    row.open = true;
    row.querySelector('summary').focus({ preventScroll: true });
  } else if (location.hash !== '#principal') {
    // O navegador também revela details ao rolar até uma âncora. Retirar o destino
    // inelegível antes dessa etapa evita reabrir uma linha já filtrada.
    history.replaceState(null, '', location.pathname + location.search);
    for (const r of rows) r.open = false;
  }
}

function restore(focusSummary = false) {
  const criteria = readURL();
  const sheetId = location.hash.slice(1).split('/')[0];
  const target = rows.find((row) =>
    Array.from(row.querySelectorAll('[data-reading]')).some((b) => b.dataset.reading === sheetId),
  );
  if (target) {
    const area = areas.find(
      (a) => a.id === target.querySelector('summary').getAttribute('aria-controls'),
    );
    if (!matchingAreas([area], criteria).length) {
      if (criteria.area !== area.id) criteria.area = '';
      if (!matchingAreas([area], { ...criteria, area: '', topics: [] }).length) criteria.query = '';
      if (!criteria.topics.some((id) => area.topics.includes(id))) criteria.topics = [];
      history.replaceState(null, '', searchPath('solucoes.html', criteria) + location.hash);
    }
  }
  syncForm(criteria);
  applySearch(criteria, focusSummary && !location.hash);
  document.querySelector('.search').href = searchPath('index.html', criteria) + '#busca';
}

if (form) {
  form.addEventListener('change', updateTopics);
  disclosure.querySelector('.clear-topics').addEventListener('click', () => {
    for (const box of boxes) box.checked = false;
    updateTopics();
  });
  disclosure.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && disclosure.open) {
      event.preventDefault();
      closeTopics(true);
    }
  });
  disclosure.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !disclosure.contains(event.relatedTarget)) closeTopics();
  });
  document.addEventListener('pointerdown', (event) => {
    if (!disclosure.contains(event.target)) closeTopics();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    closeTopics();
    const criteria = readCriteria(new FormData(form), areas);
    const destination = searchPath(form.getAttribute('action'), criteria);
    if (isHome) {
      // O próprio endereço restaura os controles ao voltar, inclusive sem cache de página.
      history.replaceState(null, '', searchPath('index.html', criteria));
      location.assign(destination);
    } else {
      if (location.pathname.split('/').pop() + location.search !== destination)
        history.pushState(null, '', destination);
      restore(true);
      if (summary.hidden) form.elements.q.focus();
    }
  });
}
document.querySelector('.search').addEventListener('click', (event) => {
  if (
    isHome &&
    location.hash !== '#sobre' &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey &&
    !event.altKey
  ) {
    event.preventDefault();
    form.elements.q.focus();
  }
});
window.addEventListener('hashchange', (event) => {
  if (!location.hash && new URL(event.oldURL).hash.startsWith('#area-')) {
    for (const row of rows) row.open = false;
  }
  followFragment();
});
window.addEventListener('popstate', () => {
  restore();
  followFragment();
});
window.addEventListener('pageshow', (event) => {
  if (event.persisted) restore();
  // A rolagem nativa ao fragmento também reposiciona o foco durante a carga.
  if (location.hash) requestAnimationFrame(followFragment);
});
restore(true);
followFragment();
