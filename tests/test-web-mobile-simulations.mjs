import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import lab from '../src/foundation/js/simulations/web-mobile-simulations.js';
import { webMobileResearch } from '../src/foundation/sheets/web-mobile-research.mjs';

test('Dependências compartilhadas e funções públicas independentes', () => {
  const services = lab.healthy();
  assert.deepEqual(lab.totals(lab.assess(services, false)), [6, 0, 0]);
  services.Identidade = false;
  const down = lab.assess(services, false);
  assert.deepEqual(lab.totals(down), [1, 0, 5]);
  assert.deepEqual(
    down.map((r) => r.status),
    ['degradada', 'indisponível', 'indisponível'],
  );
  const limited = lab.assess(services, true);
  assert.deepEqual(lab.totals(limited), [1, 2, 3]);
  assert.equal(limited[1].features[1].status, 'indisponível');
  services['Cópia pública'] = false;
  assert.deepEqual(lab.totals(lab.assess(services, true)), [1, 1, 4]);
  services.Identidade = true;
  assert.deepEqual(lab.totals(lab.assess(services, true)), [6, 0, 0]);
});

test('Prazo do checkout, consultas paralelas e resposta percebida', () => {
  const cart = lab.checkoutInitial(),
    t = lab.timing(cart);
  assert.equal(t.parallel, 1800);
  assert.equal(t.work, 5050);
  assert.equal(t.perceived, 4120);
  assert.equal(t.outcome, 'Tempo esgotado');
  lab.checkoutAction(cart, 'start');
  lab.checkoutAction(cart, 'cpu');
  assert.equal(cart.cpu, false);
  lab.checkoutAction(cart, 'finish');
  assert.equal(cart.confirmed.size, 0);
  lab.checkoutAction(cart, 'cpu');
  lab.checkoutAction(cart, 'reuse');
  const fast = lab.timing(cart);
  assert.ok(fast.processing < t.processing);
  assert.equal(fast.duplicate, 0);
  assert.equal(fast.perceived, 2770);
  for (let i = 0; i < 2; i++) {
    lab.checkoutAction(cart, 'start');
    lab.checkoutAction(cart, 'finish');
  }
  assert.equal(cart.confirmed.size, 1);
  lab.checkoutAction(cart, 'outage');
  lab.checkoutAction(cart, 'start');
  lab.checkoutAction(cart, 'finish');
  assert.equal(cart.last.outcome, 'Confirmação indisponível');
  assert.equal(cart.confirmed.size, 1);
});

test('Carrinho vazio e tentativas fora de ordem', () => {
  const cart = lab.checkoutInitial();
  cart.notebook = 0;
  lab.checkoutAction(cart, 'start');
  lab.checkoutAction(cart, 'finish');
  assert.equal(cart.pending, null);
  assert.equal(cart.last, null);
  for (const count of [0, 1, 2, 3]) {
    const t = lab.timing({ ...cart, case: count });
    assert.ok(t.processing >= 0 && t.projected > 0 && t.perceived <= t.projected);
  }
});

test('Validações aceitam apenas seleções preenchidas e endereço com formato válido', () => {
  for (const key of ['name', 'email', 'type']) assert.ok(lab.fieldError(key, ''));
  for (const mail of ['lua', 'lua@', 'lua @example.invalid'])
    assert.ok(lab.fieldError('email', mail));
  assert.equal(lab.fieldError('email', 'lua@example.invalid'), '');
});

test('Três fichas associadas à área correta, players sob demanda e exemplo inerte', async () => {
  const html = await readFile(new URL('../dist/solucoes.html', import.meta.url), 'utf8');
  const row = html.split('class="area-content" id="area-web-mobile">')[1].split('</details>')[0];
  assert.deepEqual(
    [...row.matchAll(/data-reading="([^"]+)"/g)].map((m) => m[1]),
    webMobileResearch.map((p) => p.id),
  );
  const videos = ['HlJh37zmCGo?start=10', '2lz26DqDiUw?start=170'];
  for (const [i, p] of webMobileResearch.entries()) {
    const article = html.split('data-sheet="' + p.id + '"')[1].split('</article>')[0];
    if (i < 2) {
      assert.ok(article.includes('<template data-player><iframe'));
      assert.ok(article.includes('https://www.youtube-nocookie.com/embed/' + videos[i]));
      assert.match(article, /loading="lazy" allowfullscreen/);
      assert.doesNotMatch(article, /autoplay/i);
    } else {
      assert.doesNotMatch(article, /<iframe/);
      assert.match(article, /<template data-example><form novalidate/);
    }
  }
});
