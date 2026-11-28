// Uses an external Playwright installation; the public site has no browser-test dependencies.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { preview } from '../scripts/preview-foundation.mjs';
const { webkit } = await import(process.env.ESH_PLAYWRIGHT_MODULE || 'playwright-core');
const browser = await webkit.launch();
const server = await preview(0);
const base = 'http://127.0.0.1:' + server.address().port + '/';
const errors = [];
async function open(width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: width < 500,
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(6000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  // Keep tests independent of the external media provider.
  await page.route(/youtube-nocookie/, (r) =>
    r.fulfill({ contentType: 'text/html', body: '<html lang="en"></html>' }),
  );
  return page;
}
async function capture(page, name) {
  if (process.env.ESH_CAPTURES)
    await page.screenshot({
      caret: 'initial',
      path: join(process.env.ESH_CAPTURES, name + '.png'),
    });
}
const go = (p, path) => p.goto(base + path, { waitUntil: 'domcontentloaded' });
const sheet = (p, id) => p.locator('#' + id);
async function expectView(p, id, part) {
  await p.locator('#' + id + ' [data-part="' + part + '"]').waitFor({ state: 'visible' });
  assert.equal(await p.locator('[data-reading="' + id + '"]').getAttribute('aria-pressed'), 'true');
}
try {
  const p = await open(1440, 960);
  await go(p, 'solucoes.html');
  assert.match(await p.locator('.global-msg').innerText(), /41 fichas em 13 áreas/);
  await capture(p, 'ESH-entrada');
  await go(p, 'index.html');
  const cards = p.locator('.featured .card-link');
  assert.equal(await cards.count(), 8);
  for (const a of await cards.all())
    assert.equal((await a.innerText()).replace(/ →$/, ''), await a.getAttribute('aria-label'));
  for (let i = 0; i < 8; i++) {
    const card = cards.nth(i);
    const id = (await card.getAttribute('href')).split('#')[1];
    await card.press('Enter');
    await p.waitForURL('**/solucoes.html#' + id);
    assert.ok(await p.locator('#' + id).isVisible());
    await go(p, 'index.html');
  }
  const link = cards.first();
  await link.focus();
  assert.ok(await link.evaluate((el) => el.matches(':focus-visible')));
  await capture(p, 'ESH-destaque');
  await link.press('Enter');
  await p.waitForURL('**/solucoes.html#area-ai');
  const first = p.locator('[data-reading="p-1-1"]');
  await first.focus();
  await first.press('Enter');
  await expectView(p, 'p-1-1', 'problem');
  await p.locator('[data-section="solution"]').press('Enter');
  await expectView(p, 'p-1-1', 'solution');
  const lab = sheet(p, 'p-1-1');
  await lab.locator('[data-part="solution"] button').first().press('Enter');
  const shared = p.url();
  assert.ok(shared.endsWith('#p-1-1/solucao'));
  const fresh = await open(1440, 960);
  await fresh.goto(shared);
  await expectView(fresh, 'p-1-1', 'solution');
  await fresh.close();
  await p.reload();
  await expectView(p, 'p-1-1', 'solution');
  const length = await p.evaluate(() => history.length);
  await p.locator('[data-section="solution"]').press('Enter');
  assert.equal(await p.evaluate(() => history.length), length);
  await p.goBack();
  await expectView(p, 'p-1-1', 'problem');
  await p.goForward();
  await expectView(p, 'p-1-1', 'solution');
  await p.locator('[data-reading="p-1-2"]').press('Enter');
  await expectView(p, 'p-1-2', 'problem');
  const other = p.locator('summary[aria-controls="area-cloud"]');
  await other.press('Enter');
  assert.equal(await p.locator('[data-reading][aria-pressed=true]').count(), 0);
  await other.press('Enter');
  assert.equal(await p.locator('.area-row[open]').count(), 0);
  await go(p, 'solucoes.html?area=area-ai&q=nuvem#p-4-1/solucao');
  await expectView(p, 'p-4-1', 'solution');
  assert.ok(p.url().includes('q=nuvem'));
  assert.ok(!p.url().includes('area=area-ai'));
  await go(p, 'solucoes.html#p-100-99');
  assert.equal(await p.locator('.cloud-sheet:visible').count(), 0);
  await go(p, 'solucoes.html?q=xzxzxzxz');
  assert.match(await p.locator('.result-count').innerText(), /Nenhuma área/);
  await p.locator('.clear-search').click();
  await p.locator('.global-msg').waitFor();
  assert.equal(await p.locator('.area-row:visible').count(), 13);
  await p.locator('header .search').press('Enter');
  await p.waitForFunction(() => document.activeElement.id === 'busca');
  await p.locator('[href="index.html#sobre"]:visible').first().press('Enter');
  await p.waitForFunction(() => document.title.startsWith('Sobre'));
  await p.goBack();
  await p.waitForFunction(() => document.title.startsWith('Início'));
  const medium = await open(900, 900);
  await go(medium, 'areas.html');
  assert.equal(await medium.locator('.card').count(), 13);
  assert.ok(await medium.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(await medium.locator('.contacts a').allInnerTexts(), [
    'LinkedIn',
    'GitHub',
    'E-mail',
  ]);
  await medium.close();
  const m = await open(390, 844);
  await go(m, 'solucoes.html');
  await m.locator('summary[aria-controls="area-governance"]').tap();
  await m.locator('[data-reading="p-13-3"]').tap();
  await expectView(m, 'p-13-3', 'problem');
  assert.ok(
    await m.locator('[data-section="problem"]').evaluate((e) => document.activeElement === e),
  );
  await m.locator('[data-section="solution"]').tap();
  const panel = sheet(m, 'p-13-3');
  const decide = async (key) => panel.locator('[data-decision="' + key + '"]').tap();
  assert.equal(await panel.locator('.action-group').count(), 5);
  await decide('inspect');
  await decide('exit');
  assert.ok(
    await panel
      .locator('[data-report="residual"]')
      .innerText()
      .then((t) => t.includes('Desprovisionamento pendente')),
  );
  await panel.locator('[data-identity-guide]').scrollIntoViewIfNeeded();
  await capture(m, 'ESH-identidade-mobile');
  await decide('deprovision');
  assert.match(await panel.locator('[data-feedback]').innerText(), /removidas: 2/);
  await panel.locator('[name="record"]').selectOption('ID-04');
  await decide('service');
  assert.match(await panel.locator('[data-feedback]').innerText(), /Responsável registrado/);
  await decide('reset');
  assert.equal(await panel.locator('[name="record"]').inputValue(), 'ID-01');
  await m.locator('.return-area').tap();
  assert.ok(
    await m.locator('[data-reading="p-13-3"]').evaluate((e) => document.activeElement === e),
  );
  await m.close();
  async function demo(id) {
    await go(p, 'solucoes.html#' + id + '/solucao');
    await expectView(p, id, 'solution');
    return sheet(p, id);
  }
  const cmd = (panel, key) =>
    panel.locator(
      '[data-command="' + key + '"],[data-step="' + key + '"],[data-action="' + key + '"]',
    );
  for (const [id, key, setup, a, b] of [
    ['p-5-1', 'version', 'prepare', 'v2 incompatível', 'voltar à versão v1'],
    ['p-7-3', 'mapping', null, 'aplicar mapeamento', 'remover mapeamento'],
    ['p-9-2', 'mask', 'generate', 'ocultar valores', 'mostrar valores'],
    ['p-9-3', 'strategy', null, 'usar identificador estável', 'usar texto do botão'],
  ]) {
    const panel = await demo(id);
    if (setup) await cmd(panel, setup).press('Enter');
    const toggle = cmd(panel, key);
    assert.ok((await toggle.innerText()).includes(a));
    await toggle.press('Enter');
    assert.ok((await toggle.innerText()).includes(b));
    await toggle.press('Enter');
    assert.ok((await toggle.innerText()).includes(a));
  }
  const region = await demo('p-4-1');
  for (const k of ['protect', 'fail']) await cmd(region, k).press('Enter');
  assert.match(await region.locator('[data-business]').innerText(), /Concluir recuperação/);
  await cmd(region, 'route').press('Enter');
  assert.match(await region.locator('[data-business]').innerText(), /retomados/);
  const finance = await demo('p-7-4');
  await cmd(finance, 'Conservador').press('Enter');
  assert.match(await finance.locator('[data-result="summary"]').innerText(), /sem payback simples/);
  await finance.locator('[data-field="investimentoInicial"]').fill('0');
  assert.match(await finance.locator('[data-result="summary"]').innerText(), /exige um inteiro/);
  await cmd(finance, 'Otimista').press('Enter');
  assert.match(await finance.locator('[data-result="summary"]').innerText(), /Otimista/);
  const access = await demo('p-8-2');
  for (const k of ['review', 'least', 'review', 'review']) await cmd(access, k).press('Enter');
  assert.match(await access.locator('[data-result="history"]').textContent(), /inspeção anterior/);
  const form = await demo('p-12-3');
  const select = form.locator('select[name="criterion"]');
  for (const value of await select
    .locator('option')
    .evaluateAll((opts) => opts.map((o) => o.value))) {
    await select.selectOption(value);
    await cmd(form, 'fix').press('Enter');
  }
  assert.ok(await form.locator('[data-practice] form').isVisible());
  await cmd(form, 'reset').press('Enter');
  assert.equal(await form.locator('[data-practice] form').count(), 0);
  // WebKit rejects Playwright's temporary inline screenshot styles under the production CSP.
  // Keep capture evidence separate from the normal console audit.
  const screenshotWarning =
    "Refused to apply a stylesheet because its hash, its nonce, or 'unsafe-inline' does not appear in the style-src directive of the Content Security Policy.";
  if (process.env.ESH_CAPTURES)
    console.log('Avisos de captura:', errors.filter((e) => e === screenshotWarning).length);
  assert.deepEqual(
    process.env.ESH_CAPTURES ? errors.filter((e) => e !== screenshotWarning) : errors,
    [],
  );
  console.log(
    'OK · descoberta, compartilhamento, histórico, filtros, três larguras, fluxo de identidades e controles dependentes de estado.',
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
