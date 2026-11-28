export function actionGroups(actions, attribute, groups) {
  const labels = Object.fromEntries(actions);
  return groups
    .map(([title, keys]) => {
      const buttons = keys
        .map((key) => {
          if (!Object.hasOwn(labels, key)) throw Error('Ação desconhecida: ' + key);
          return (
            '<button type="button" data-' +
            attribute +
            '="' +
            key +
            '">' +
            labels[key] +
            '</button>'
          );
        })
        .join('');
      return (
        '<fieldset class="action-group" data-group="' +
        keys[0] +
        '"><legend>' +
        title +
        '</legend><div class="sim-actions">' +
        buttons +
        '</div></fieldset>'
      );
    })
    .join('');
}
