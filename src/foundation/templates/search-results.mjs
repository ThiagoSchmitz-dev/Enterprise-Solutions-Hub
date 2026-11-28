export function results(file) {
  const edit =
    file === 'solucoes.html'
      ? '<a class="edit-search" href="index.html#busca">Editar busca</a>'
      : '';
  return `<div class="search-summary" hidden><p class="result-count" role="status" tabindex="-1"></p><div>${edit}<a class="clear-search" href="${file}">Limpar busca</a></div></div>`;
}
