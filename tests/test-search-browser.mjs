// Verificação opcional com o Chrome instalado. Usa somente Node, a prévia local e o protocolo do navegador.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { preview } from '../scripts/preview-foundation.mjs';
import areas from '../dist/area-index.mjs';

const server = await preview(0);
const origin = 'http://127.0.0.1:' + server.address().port;
const captures = await mkdtemp(join(tmpdir(), 'esh-busca-'));
const profile = await mkdtemp(join(tmpdir(), 'esh-chrome-'));
const chrome =
  process.env.CHROME_PATH ||
  (process.platform === 'win32'
    ? join(process.env.ProgramFiles, 'Google', 'Chrome', 'Application', 'chrome.exe')
    : 'google-chrome');
const child = spawn(
  chrome,
  [
    '--headless=new',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-extensions',
    '--disable-sync',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-address=127.0.0.1',
    '--remote-debugging-port=0',
    '--user-data-dir=' + profile,
    'about:blank',
  ],
  { windowsHide: true, stdio: 'ignore' },
);
let launchError;
child.on('error', (err) => {
  launchError = err;
});
const closed = once(child, 'close').catch(() => {});
let socket;
const pending = new Map();
let sequence = 0;
let methodInFlight = '';
async function until(check, label) {
  const limit = Date.now() + 9000;
  do {
    if (launchError) throw launchError;
    if (await check()) return;
    await delay(40);
  } while (Date.now() < limit);
  throw Error('Tempo excedido: ' + label);
}
function send(method, params = {}) {
  const id = ++sequence;
  methodInFlight = method;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      pending.delete(id);
      reject(Error('Chrome: ' + method));
    }, 9000);
    pending.set(id, (msg) => {
      clearTimeout(timeout);
      if (msg.error) reject(Error(method + ': ' + msg.error.message));
      else resolve(msg.result);
    });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function dom(fn, ...args) {
  const expression = '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';
  const result = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails)
    throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
async function arrived(path) {
  await until(async () => {
    // Uma navegação completa pode descartar o contexto entre duas sondagens.
    try {
      return await dom(
        (url) => location.href === url && document.readyState === 'complete',
        origin + '/' + path,
      );
    } catch (error) {
      if (/context/i.test(error.message)) return false;
      throw error;
    }
  }, path);
}
async function go(path) {
  await send('Page.navigate', { url: origin + '/' + path });
  await arrived(path);
}
async function focus(selector) {
  await dom((s) => document.querySelector(s).focus(), selector);
}
async function key(key, code, number, text) {
  const event = { key, code, windowsVirtualKeyCode: number };
  await send('Input.dispatchKeyEvent', { type: 'keyDown', ...event, text });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', ...event });
}
const enter = () => key('Enter', 'Enter', 13, '\r');
const space = () => key(' ', 'Space', 32, ' ');
async function activate(selector, touch = false) {
  const pt = await dom((s) => {
    const el = document.querySelector(s);
    el.scrollIntoView({ block: 'center' });
    const box = el.getBoundingClientRect();
    const x = box.left + box.width / 2,
      y = box.top + box.height / 2;
    if (!el.contains(document.elementFromPoint(x, y))) throw Error('Alvo encoberto: ' + s);
    return { x, y };
  }, selector);
  if (touch) {
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] });
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...pt });
    for (const type of ['mousePressed', 'mouseReleased'])
      await send('Input.dispatchMouseEvent', { type, ...pt, button: 'left', clickCount: 1 });
  }
}
async function size(width, height) {
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    mobile: false,
    deviceScaleFactor: 1,
  });
  await send('Emulation.setTouchEmulationEnabled', { enabled: width <= 768 });
}
async function screenshot(name) {
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(captures, name + '.png'), Buffer.from(data, 'base64'));
}
const visibleRows = () =>
  dom(() =>
    [...document.querySelectorAll('.area-row:not([hidden]) summary')].map((el) =>
      el.getAttribute('aria-controls'),
    ),
  );
const openRows = () =>
  dom(() =>
    [...document.querySelectorAll('.area-row[open] summary')].map((el) =>
      el.getAttribute('aria-controls'),
    ),
  );
const displayed = (s) =>
  dom((selector) => !!document.querySelector(selector)?.getClientRects().length, s);
const topic = '.topic-filter summary';
const cloud = '[name=tema][value=cloud]';
const ai = '[name=tema][value=ia]';
const errors = [];
const paths = ['index.html', 'areas.html', 'solucoes.html', 'index.html#sobre'];

try {
  console.log('Capturas locais: ' + captures);
  let port;
  await until(async () => {
    try {
      port = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split(/\r?\n/)[0];
      return Boolean(port);
    } catch (error) {
      if (!['ENOENT', 'EBUSY'].includes(error.code)) throw error;
      return false;
    }
  }, 'inicialização do Chrome');
  const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  socket = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'Runtime.exceptionThrown')
      errors.push(message.params.exceptionDetails.text);
    pending.get(message.id)?.(message);
    pending.delete(message.id);
  };
  await send('Runtime.enable');
  await send('Page.enable');
  async function checkNetworkReader(width, height) {
    await size(width, height);
    const touch = width < 768;
    const click = (selector) => activate(selector, touch);
    await go('solucoes.html');
    await click('summary[aria-controls="area-network"]');
    await until(async () => (await openRows()).includes('area-network'), 'abrir Área 10');
    await dom(async () => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await Promise.allSettled(
        document
          .querySelector('#area-network')
          .closest('details')
          .getAnimations({ subtree: true })
          .map((a) => a.finished),
      );
    });
    const steps = [
      [
        ['global', '80 com falha'],
        ['inspect', '2 serviços afetados'],
        ['reset', '140 pedidos atendidos'],
        ['pilot', '50 com falha'],
        ['check', 'Falhas detectadas'],
        ['expand', 'bloqueada'],
        ['rollback', 'iniciada'],
        ['recover', '140 pedidos atendidos'],
      ],
      [
        ['sync', 'consistente'],
        ['fault', 'Expedição suspensa'],
        ['inspect', 'ausentes: 1'],
        ['guard', 'ativa'],
        ['fault', 'rejeitada'],
        ['restore', 'L2, L3'],
      ],
      [
        ['bad', '2 de 3'],
        ['inspect', '2 de 3'],
        ['rollback', '3 de 3'],
        ['guard', 'ativa'],
        ['bad', 'rejeitada'],
        ['good', '3 de 3'],
        ['rollback', 'inicial'],
      ],
      [
        ['add', 'déficit 8'],
        ['inspect', 'saturados: 1'],
        ['move', 'déficit 4'],
        ['extend', 'déficit 4'],
      ],
    ];
    for (let i = 0; i < steps.length; i++) {
      const id = 'p-10-' + (i + 1),
        sheet = '#' + id;
      const choice = '[data-reading="' + id + '"]';
      if (touch) await click(choice);
      else {
        await focus(choice);
        await enter();
      }
      await until(() => displayed(sheet + ' [data-part="problem"]'), 'abrir ' + id);
      const frames = await dom(() =>
        [...document.querySelectorAll('iframe')].map((f) => ({
          src: f.src,
          ratio: f.offsetWidth / f.offsetHeight,
        })),
      );
      const video = ['b3kU9-VypV8?start=172', null, 'tF_4baiIUiQ?start=115', null][i];
      assert.deepEqual(
        frames.map((f) => f.src),
        video ? ['https://www.youtube-nocookie.com/embed/' + video] : [],
      );
      if (video) assert.ok(Math.abs(frames[0].ratio - 16 / 9) < 0.03);
      await click('[data-section="solution"]');
      assert.equal(await dom(() => document.querySelectorAll('iframe').length), 0);
      const step = (action) => click(sheet + ' [data-step="' + action + '"]');
      const status = () =>
        dom((s) => document.querySelector(s + ' [data-result="status"]').textContent, sheet);
      for (const [action, expected] of steps[i]) {
        await step(action);
        assert.ok(
          (await status()).includes(expected),
          id + ' ' + action + ' · ' + (await status()),
        );
      }
      if (i === 3) {
        await dom((s) => {
          document.querySelector(s + ' select').value = 'foyer';
        }, sheet);
        await step('move');
        assert.ok((await status()).includes('déficit 0'));
      }
      assert.ok(await dom(() => document.documentElement.scrollWidth <= innerWidth));
      await step('reset');
      assert.equal(
        await dom((s) => document.querySelector(s + ' [data-result="history"]').textContent, sheet),
        'Nenhuma ação registrada.',
      );
    }
    await dom(() => {
      for (const id of ['p-10-2', 'p-10-4', 'p-10-1'])
        document.querySelector('[data-reading="' + id + '"]').click();
    });
    assert.ok(await displayed('#p-10-1 [data-part="problem"]'));
    await click('[aria-controls="area-network"]');
    await until(
      () => dom(() => document.querySelector('.tabs button').disabled),
      'limpar seleção da Área 10',
    );
    await click('[aria-controls="area-governance"]');
    assert.ok(await displayed('.governance-msg'));
    assert.deepEqual(errors, []);
    console.log(
      'OK · Área 10, quatro fichas, navegação, controles e reinício em ' + width + ' px.',
    );
  }
  function auditWebForm() {
    const sheet = document.querySelector('#p-12-3');
    const select = sheet.querySelector('[name="criterion"]');
    const button = (key) => sheet.querySelector('[data-step="' + key + '"]');
    const practice = sheet.querySelector('[data-practice]');
    button('reset').click();
    const counts = [];
    for (const key of ['required', 'errors', 'focus', 'labels', 'button', 'feedback']) {
      select.value = key;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      button('fix').click();
      button('audit').click();
      counts.push(
        sheet
          .querySelector('[data-out="criteria"]')
          .textContent.split('\n')
          .filter((row) => row.endsWith(' · atendido')).length,
      );
      if (counts.length < 6 && practice.children.length)
        throw Error('Formulário liberado com barreiras pendentes.');
    }
    const form = practice.querySelector('form');
    form.requestSubmit();
    const rejected = form.querySelectorAll('[aria-invalid="true"]').length;
    for (const field of form.querySelectorAll('select')) {
      if (!field.labels.length || !field.required || field.hasAttribute('tabindex'))
        throw Error('Campo sem correção: ' + field.id);
      const errorId = field.getAttribute('aria-describedby');
      if (!errorId || !form.querySelector('#' + errorId)?.textContent)
        throw Error('Mensagem de erro sem vínculo.');
      field.selectedIndex = field.options.length - 1;
    }
    form.requestSubmit();
    const accepted = form.querySelector('[role=status]').textContent;
    button('reset').click();
    return { counts, rejected, accepted, reset: !practice.children.length };
  }
  await go('solucoes.html');
  await activate('summary[aria-controls="area-web-mobile"]');
  await activate('[data-reading="p-12-3"]');
  await activate('[data-section="solution"]');
  assert.deepEqual(await dom(auditWebForm), {
    counts: [1, 2, 3, 4, 5, 6],
    rejected: 3,
    accepted: 'Solicitação fictícia concluída localmente.',
    reset: true,
  });
  await checkNetworkReader(1672, 1040);
  await checkNetworkReader(390, 844);
  await size(1672, 941);
  for (const submit of ['Enter', '.query-submit', '.submit']) {
    await go('index.html');
    await activate('.search');
    assert.equal(await dom(() => document.activeElement.id), 'busca');
    await send('Input.insertText', { text: 'Inteligência Artificial' });
    if (submit === 'Enter') await enter();
    else await activate(submit);
    await arrived('solucoes.html?q=Intelig%C3%AAncia+Artificial');
    assert.deepEqual(await visibleRows(), ['area-ai']);
    assert.equal(await displayed('.global-msg'), true);
    assert.match(
      await dom(() => document.querySelector('.result-count').textContent),
      /^1 área pública/,
    );
  }
  await dom(() => history.back());
  await arrived('index.html?q=Intelig%C3%AAncia+Artificial');
  assert.equal(await dom(() => document.querySelector('#busca').value), 'Inteligência Artificial');
  await dom(() => history.forward());
  await arrived('solucoes.html?q=Intelig%C3%AAncia+Artificial');
  await send('Page.reload');
  await arrived('solucoes.html?q=Intelig%C3%AAncia+Artificial');
  assert.deepEqual(await visibleRows(), ['area-ai']);
  await activate('.edit-search');
  await arrived('index.html?q=Intelig%C3%AAncia+Artificial#busca');
  assert.equal(await dom(() => document.activeElement.id), 'busca');
  console.log('OK: Enter, lupa e botão equivalentes; editar, voltar, avançar e recarregar.');

  await go('areas.html');
  await focus(topic);
  await space();
  assert.equal(await displayed('.topic-panel'), true);
  await key('Tab', 'Tab', 9);
  await space();
  assert.equal(await dom(() => document.activeElement.value), 'ia');
  assert.equal(await dom(() => document.activeElement.checked), true);
  await activate(cloud);
  assert.match(await dom(() => document.querySelector('.topic-count').textContent), /2/);
  await key('Escape', 'Escape', 27);
  assert.equal(await dom(() => document.activeElement.matches('.topic-filter summary')), true);
  await activate('.submit');
  await arrived('areas.html?tema=ia&tema=cloud');
  assert.deepEqual(
    await dom(() =>
      [...document.querySelectorAll('.card:not([hidden])')].map((c) => c.dataset.area),
    ),
    ['area-ai', 'area-cloud'],
  );
  await activate(topic);
  await activate(ai);
  await activate('.submit');
  await arrived('areas.html?tema=cloud');
  await dom(() => history.back());
  await arrived('areas.html?tema=ia&tema=cloud');
  assert.equal(await dom(() => document.querySelectorAll('[name=tema]:checked').length), 2);
  await activate(topic);
  await activate('.clear-topics');
  await key('Escape', 'Escape', 27);
  await focus('select');
  await key('Home', 'Home', 36);
  await key('ArrowDown', 'ArrowDown', 40);
  await activate('.submit');
  await arrived('areas.html?area=area-ai');
  assert.equal(await dom(() => document.querySelectorAll('.card:not([hidden])').length), 1);
  await activate('.clear-search');
  await arrived('areas.html');
  assert.equal(await dom(() => document.querySelectorAll('.card:not([hidden])').length), 13);
  await go('index.html?q=Docker&area=area-cloud&tema=ia&tema=cloud');
  await activate('.submit');
  await arrived('solucoes.html?q=Docker&area=area-cloud&tema=ia&tema=cloud');
  assert.deepEqual(await visibleRows(), ['area-cloud']);
  console.log(
    'OK: seleção nativa, teclado, temas múltiplos, remoção, limpeza, escopo e combinação.',
  );

  for (const [page, count] of [
    ['index.html', 8],
    ['areas.html', 13],
  ]) {
    for (const { id } of areas.slice(0, count)) {
      await go(page);
      await activate('[data-area="' + id + '"] .card-link');
      await arrived('solucoes.html#' + id);
      assert.deepEqual(await openRows(), [id]);
      assert.equal(
        await displayed(
          {
            'area-governance': '.governance-msg',
            'area-ai': '.ai-msg',
            'area-cyber': '.cyber-msg',
            'area-software': '.software-msg',
            'area-integration': '.integration-msg',
            'area-industrial': '.industrial-msg',
            'area-iot': '.iot-msg',
            'area-web-mobile': '.mobile-msg',
            'area-business-systems': '.erp-msg',
            'area-network': '.network-msg',
            'area-quality': '.quality-msg',
            'area-data': '.data-msg',
            'area-cloud': '.cloud-msg',
          }[id] ?? '.area-msg',
        ),
        true,
      );
    }
  }
  await go('solucoes.html?q=dados');
  const [first, second] = await visibleRows();
  const control = (id) => '[aria-controls="' + id + '"]';
  async function checkCloudReader(width, height) {
    await size(width, height);
    const touch = width <= 768;
    await go('solucoes.html');
    await activate(control('area-cloud'), touch);
    const pick = async (id) => {
      await dom(async () => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const row = document.getElementById('area-cloud').closest('details');
        await Promise.allSettled(
          row.getAnimations({ subtree: true }).map((animation) => animation.finished),
        );
      });
      await activate('[data-reading="' + id + '"]', touch);
    };
    const part = (id, section) => '#' + id + ' [data-part="' + section + '"]';
    const read = (selector) => dom((s) => document.querySelector(s).textContent, selector);
    const clickDemo = (selector) => activate(selector, touch);
    async function checkPlayer(id, video) {
      const info = await dom(() => {
        const frames = [...document.querySelectorAll('iframe')];
        const f = frames[0],
          rect = f.getBoundingClientRect();
        f.scrollIntoView({ block: 'center' });
        return {
          count: frames.length,
          owner: f.closest('article').id,
          url: f.src,
          title: f.title,
          full: f.allowFullscreen,
          lazy: f.loading,
          ratio: rect.width / rect.height,
          fits: document.documentElement.scrollWidth <= innerWidth,
        };
      });
      assert.equal(info.count, 1);
      assert.equal(info.owner, id);
      assert.equal(info.url, 'https://www.youtube-nocookie.com/embed/' + video);
      assert.ok(info.full && info.title && info.fits && Math.abs(info.ratio - 16 / 9) < 0.02);
      assert.equal(info.lazy, 'lazy');
      await screenshot('player-' + id + '-' + width);
    }
    assert.equal(await dom(() => document.querySelectorAll('iframe').length), 0);
    await pick('p-4-1');
    assert.ok(await displayed(part('p-4-1', 'problem')));
    await checkPlayer('p-4-1', 'tV_-LJz8quA?start=138');
    await dom(() => window.scrollTo(0, 0));
    if (!touch) await screenshot('nuvem-ficha-4-1');
    await activate('[data-section="solution"]', touch);
    assert.ok(await displayed(part('p-4-1', 'solution')));
    assert.equal(await dom(() => document.querySelectorAll('iframe').length), 0);
    const action = (name) => clickDemo('[data-action="' + name + '"]');
    const initialRegion = await read('[data-business]');
    await action('fail');
    assert.match(await read('[data-business]'), /Pedidos interrompidos/);
    assert.ok(await dom(() => document.querySelector('[data-action="fail"]').disabled));
    await action('protect');
    assert.match(await read('[data-secondary]'), /réplica/);
    await action('fail');
    assert.match(await read('[data-business]'), /temporariamente interrompidos/);
    await action('route');
    assert.match(await read('[data-traffic]'), /Região B/);
    assert.match(await read('[data-business]'), /Pedidos retomados/);
    await action('reset');
    assert.equal(await read('[data-business]'), initialRegion);
    await action('fail');
    await action('reset');
    await pick('p-4-2');
    assert.ok(await displayed(part('p-4-2', 'problem')));
    await checkPlayer('p-4-2', 'IYP-7XebdcE?start=1374');
    assert.equal(await displayed('#p-4-1'), false);
    await activate('[data-section="solution"]', touch);
    assert.ok(await displayed(part('p-4-2', 'solution')));
    const originalBill = await read('[data-bill]');
    assert.match(originalBill, /750,00/);
    await clickDemo('[data-analyze]');
    assert.ok(await displayed('[data-advice]'));
    async function capacity(index, value) {
      await dom(
        ([index, value]) => {
          const select = document.querySelectorAll('[data-resource] select')[index];
          select.value = value;
          select.dispatchEvent(new Event('change', { bubbles: true }));
        },
        [index, value],
      );
    }
    await capacity(0, '4');
    await capacity(2, '0');
    assert.match(await read('[data-bill]'), /500,00.*250,00.*33,3%/);
    assert.match(await read('[data-capacity]'), /14 → 8 vCPU.*Cada recurso/);
    await capacity(1, '2');
    assert.match(await read('[data-capacity]'), /Demanda não atendida em Banco de pedidos/);
    assert.match(await read('[data-bill]'), /340,00.*410,00/);
    assert.ok(
      await dom(() =>
        [...document.querySelectorAll('[data-resource]')]
          .filter((c) => Number(c.dataset.demand) > 0)
          .every((c) => !c.querySelector('option[value="0"]')),
      ),
    );
    await capacity(1, '4');
    assert.match(await read('[data-capacity]'), /Cada recurso/);
    await clickDemo('[data-reset-cost]');
    await clickDemo('[data-reset-cost]');
    assert.equal(await read('[data-bill]'), originalBill);
    assert.equal(await displayed('[data-advice]'), false);
    assert.ok(await dom(() => document.documentElement.scrollWidth <= innerWidth));
    await activate(control('area-cloud'), touch);
    await until(() => dom(() => document.querySelector('.tabs button').disabled), 'limpar seleção');
    await activate(control('area-cloud'), touch);
    await pick('p-4-1');
    await activate(control('area-governance'), touch);
    await until(() => dom(() => document.querySelector('.tabs button').disabled), 'trocar área');
    assert.equal(await displayed('#p-4-1'), false);
    assert.ok(await displayed('.governance-msg'));
  }
  async function checkAiReader(width, height) {
    await size(width, height);
    const touch = width < 768;
    const click = (selector) => activate(selector, touch);
    await go('solucoes.html');
    await click(control('area-ai'));
    let panel;
    const field = (attr) => panel + ' [' + attr + ']';
    const text = (selector) => dom((s) => document.querySelector(s).textContent, selector);
    async function choose(index, value) {
      await dom(
        (s, i, v) => {
          const select = document.querySelector(s).querySelectorAll('select')[i];
          select.selectedIndex = v;
          select.dispatchEvent(new Event('change', { bubbles: true }));
        },
        panel,
        index,
        value,
      );
    }
    async function run(expected) {
      await click(field('data-run'));
      assert.equal(await text(field('data-verdict')), expected);
    }
    async function reset() {
      await click(field('data-reset'));
      assert.equal(await text(field('data-verdict')), 'Aguardando análise.');
      assert.ok(
        await dom(
          (s) =>
            [...document.querySelector(s).querySelectorAll('select')].every(
              (el) => el.selectedIndex === 0,
            ),
          panel,
        ),
      );
      assert.equal(
        await dom(
          (s) => document.querySelector(s).querySelectorAll('[data-history] li').length,
          panel,
        ),
        0,
      );
    }
    async function open(id, video) {
      const selector = '[data-reading="' + id + '"]';
      await dom(async () => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const row = document.getElementById('area-ai').closest('details');
        await Promise.allSettled(
          row.getAnimations({ subtree: true }).map((animation) => animation.finished),
        );
      });
      if (touch) await click(selector);
      else {
        await focus(selector);
        await enter();
      }
      panel = '#' + id;
      assert.ok(await displayed(panel + ' [data-part="problem"]'));
      const frames = await dom(() =>
        [...document.querySelectorAll('iframe')].map((f) => ({
          src: f.src,
          full: f.allowFullscreen,
          lazy: f.loading,
          title: f.title,
          owner: f.closest('article').id,
          ratio: f.offsetWidth / f.offsetHeight,
        })),
      );
      assert.equal(frames.length, video ? 1 : 0);
      if (video) {
        const f = frames[0];
        assert.equal(f.src, 'https://www.youtube-nocookie.com/embed/' + video);
        assert.ok(
          f.full &&
            f.title &&
            f.lazy === 'lazy' &&
            Math.abs(f.ratio - 16 / 9) < 0.02 &&
            f.owner === id,
        );
      }
      await click('[data-section="solution"]');
      assert.ok(await displayed(panel + ' [data-part="solution"]'));
      assert.equal(await dom(() => document.querySelectorAll('iframe').length), 0);
      assert.ok(await dom(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await open('p-1-1', 'uWp-xU8D7UY?start=17');
    for (let q = 0; q < 3; q++) {
      await choose(0, q);
      await choose(1, 0);
      await run(q === 2 ? 'Resposta sem fonte' : 'Resposta contradiz a base');
      const draft = await text(field('data-answer'));
      await choose(1, 1);
      await run(q === 2 ? 'Revisão humana necessária' : 'Resposta fundamentada');
      assert.notEqual(await text(field('data-answer')), draft);
      if (q < 2)
        assert.ok((await text(field('data-rules'))).includes(await text(field('data-answer'))));
    }
    await choose(0, -1);
    assert.ok(await dom((s) => document.querySelector(s).disabled, field('data-run')));
    await reset();
    await open('p-1-2', 'P68iPgpX3EY?start=54');
    for (const [i, status] of [
      'Orientação bloqueada',
      'Aprovada pela regra simulada',
      'Encaminhada para revisão humana',
    ].entries()) {
      await choose(0, i);
      await run(status);
      assert.ok((await text(field('data-reason'))).includes('PR' + (i + 1)));
    }
    assert.equal(
      await dom((s) => document.querySelector(s).children.length, field('data-history')),
      3,
    );
    await reset();
    await open('p-1-3', null);
    const expected = [
      ['Permitida', 'Permitida', 'Encaminhada para aprovação', 'Bloqueada'],
      ['Encaminhada para aprovação', 'Bloqueada', 'Bloqueada', 'Bloqueada'],
    ];
    for (let tool = 0; tool < 2; tool++) {
      await choose(0, tool);
      for (let data = 0; data < 4; data++) {
        await choose(1, data);
        await run(expected[tool][data]);
        await click(panel + ' input');
        await run('Sem fiscalização preventiva');
        await click(panel + ' input');
      }
    }
    assert.equal(
      await dom((s) => document.querySelector(s).children.length, field('data-history')),
      16,
    );
    await reset();
    await reset();
    assert.ok(await dom((s) => document.querySelector(s + ' input').checked, panel));
    await click(control('area-cloud'));
    await until(
      () => dom(() => document.querySelector('.tabs button').disabled),
      'limpar seleção da IA',
    );
    await click(control('area-ai'));
    await open('p-1-3', null);
    await click(control('area-ai'));
    await until(
      () => dom(() => !document.querySelector('[data-sheet]:not([hidden])')),
      'fechar área de IA',
    );
    console.log(
      'OK: três fichas de IA, quatro estados de governança, matriz completa, teclado/toque e resets a ' +
        width +
        ' px.',
    );
  }
  async function checkCyberReader(width, height) {
    await size(width, height);
    const touch = width < 768;
    const click = (selector) => activate(selector, touch);
    await go('solucoes.html#area-cyber');
    await until(async () => (await openRows()).includes('area-cyber'), 'abrir Área 2');
    let panel;
    const element = (part) => panel + ' [' + part + ']';
    const step = (name) => click(element('data-step="' + name + '"'));
    const option = (name) => click(element('data-option="' + name + '"'));
    const read = (attr) => dom((s) => document.querySelector(s).textContent, element(attr));
    const disabled = (name) =>
      dom((s) => document.querySelector(s).disabled, element('data-step="' + name + '"'));
    async function open(id, video) {
      panel = '#' + id;
      const selector = '[data-reading="' + id + '"]';
      await dom(async () => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const row = document.querySelector('#area-cyber').closest('details');
        await Promise.allSettled(row.getAnimations({ subtree: true }).map((a) => a.finished));
      });
      if (touch) await click(selector);
      else {
        await focus(selector);
        await enter();
      }
      assert.ok(await displayed(element('data-part="problem"')));
      const frames = await dom(() =>
        [...document.querySelectorAll('iframe')].map((f) => ({
          url: f.src,
          title: f.title,
          ratio: f.offsetWidth / f.offsetHeight,
          owner: f.closest('article').id,
          lazy: f.loading,
          full: f.allowFullscreen,
        })),
      );
      assert.equal(frames.length, video ? 1 : 0);
      if (video) {
        const [frame] = frames;
        assert.equal(frame.url, 'https://www.youtube-nocookie.com/embed/' + video);
        assert.ok(
          frame.full &&
            frame.title &&
            frame.owner === id &&
            frame.lazy === 'lazy' &&
            Math.abs(frame.ratio - 16 / 9) < 0.02,
        );
      }
      await click('[data-section="solution"]');
      assert.ok(await displayed(element('data-part="solution"')));
      assert.equal(await dom(() => document.querySelectorAll('iframe').length), 0);
      assert.ok(await dom(() => document.documentElement.scrollWidth <= innerWidth));
    }
    async function reset() {
      await step('reset');
      assert.equal(await read('data-events'), '');
      assert.ok(await displayed(element('data-empty-history')));
      assert.ok(await dom((s) => !document.querySelector(s + ' input:checked'), panel));
    }
    await open('p-2-1', null);
    await step('attempt');
    assert.match(await read('data-feedback'), /Acesso autorizado/);
    await option('mfa');
    await step('attempt');
    assert.match(await read('data-feedback'), /negado.*segundo fator ausente/);
    await option('device');
    await step('attempt');
    assert.match(await read('data-feedback'), /segundo fator ausente e dispositivo/);
    await option('mfa');
    await step('attempt');
    assert.match(await read('data-feedback'), /negado.*dispositivo/);
    assert.match(await read('data-events'), /autorizado[\s\S]+negado/);
    await reset();
    await open('p-2-2', 'I6i508pPU-M?start=134');
    assert.ok(await disabled('restore'));
    await step('interrupt');
    assert.ok(await disabled('interrupt'));
    assert.match(await read('data-processes'), /Cobranças[^.]+Indisponível/);
    assert.match(await read('data-processes'), /catálogo local[^.]+Disponível/);
    await option('queue');
    await option('alternate');
    assert.match(await read('data-counts'), /pendentes: 0/);
    await step('restore');
    await step('interrupt');
    assert.match(await read('data-processes'), /Pedidos[^.]+Degradado/);
    assert.match(await read('data-processes'), /Avisos[^.]+alternativo/);
    assert.match(await read('data-counts'), /pendentes: 1.*restauração: 0/);
    assert.ok(await dom(() => document.documentElement.scrollWidth <= innerWidth));
    if (!touch) {
      await dom(() => window.scrollTo(0, 0));
      await screenshot('ciberseguranca-continuidade');
    }
    await option('queue');
    await step('restore');
    assert.match(await read('data-counts'), /pendentes: 0.*restauração: 1/);
    assert.ok(await disabled('restore'));
    await step('interrupt');
    await step('restore');
    assert.match(await read('data-counts'), /pendentes: 0.*restauração: 1/);
    await option('queue');
    await step('interrupt');
    await reset();
    assert.match(await read('data-counts'), /pendentes: 0.*restauração: 0/);
    assert.ok(await disabled('restore'));
    await open('p-2-3', 'f1GSY5Tg10A');
    assert.ok(await disabled('review'));
    await step('evaluate');
    assert.match(await read('data-feedback'), /Exposição a fraude/);
    await step('inspect');
    assert.match(await read('data-signals'), /urgência.*destinatário/);
    await option('dual');
    await step('evaluate');
    assert.match(await read('data-feedback'), /Retida/);
    await step('review');
    assert.match(await read('data-feedback'), /Bloqueada pela controladoria/);
    await option('dual');
    await step('evaluate');
    assert.match(await read('data-feedback'), /Bloqueada/);
    await step('verify');
    assert.ok(await disabled('verify'));
    await reset();
    await step('verify');
    await option('dual');
    await step('evaluate');
    assert.match(await read('data-feedback'), /Bloqueada/);
    await reset();
    await reset();
    await click(control('area-cyber'));
    await until(() => dom(() => document.querySelector('.tabs button').disabled), 'fechar Área 2');
    await click(control('area-cyber'));
    await open('p-2-1', null);
    await click(control('area-data'));
    await until(
      () => dom(() => !document.querySelector('[data-sheet]:not([hidden])')),
      'trocar da Área 2',
    );
    console.log(
      'OK: três fichas de cibersegurança, controles de acesso, fila e restauração, aprovações, vídeos, resets e teclado/toque a ' +
        width +
        ' px.',
    );
  }
  async function checkDataReader(width, height) {
    await size(width, height);
    const touch = width < 768;
    const click = (selector) => activate(selector, touch);
    await go('solucoes.html#area-data');
    await until(async () => (await openRows()).includes('area-data'), 'abrir Área 3');
    let panel;
    const field = (attr, key) => panel + ' [data-' + attr + '="' + key + '"]';
    const step = (key) => click(field('do', key));
    const toggle = (key) => click(field('flag', key));
    const view = (key) => dom((s) => document.querySelector(s).textContent, field('view', key));
    const status = () =>
      dom((s) => document.querySelector(s + ' [data-status]').textContent, panel);
    const select = (key, index) =>
      dom(
        (s, i) => {
          const el = document.querySelector(s);
          el.selectedIndex = i;
          el.dispatchEvent(new Event('change', { bubbles: true }));
        },
        field('select', key),
        index,
      );
    async function open(id, video) {
      panel = '#' + id;
      await dom(async () => {
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        await Promise.allSettled(
          document
            .querySelector('#area-data')
            .closest('details')
            .getAnimations({ subtree: true })
            .map((a) => a.finished),
        );
      });
      const choice = '[data-reading="' + id + '"]';
      if (touch) await click(choice);
      else {
        await focus(choice);
        await enter();
      }
      assert.ok(await displayed(field('part', 'problem')));
      const frames = await dom(() =>
        [...document.querySelectorAll('iframe')].map((f) => ({
          url: f.src,
          title: f.title,
          owner: f.closest('article').id,
          ratio: f.offsetWidth / f.offsetHeight,
          lazy: f.loading,
          full: f.allowFullscreen,
        })),
      );
      assert.equal(frames.length, 1);
      const [f] = frames;
      assert.equal(f.url, 'https://www.youtube-nocookie.com/embed/' + video);
      assert.ok(
        f.title &&
          f.owner === id &&
          f.lazy === 'lazy' &&
          f.full &&
          Math.abs(f.ratio - 16 / 9) < 0.02,
      );
      await click('[data-section="solution"]');
      assert.ok(await displayed(field('part', 'solution')));
      assert.equal(await dom(() => document.querySelectorAll('iframe').length), 0);
      assert.ok(await dom(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await open('p-3-1', '-8kgmGFBlhM?start=56');
    await step('fail');
    assert.match(await view('sales'), /70.*1.303,75.*parcial/);
    await toggle('monitor');
    assert.match(await view('stages'), /30 ausentes.*70%/);
    await step('inspect');
    assert.match(await status(), /71 a 100/);
    if (!touch) {
      await dom(() => window.scrollTo(0, 0));
      await screenshot('dados-pipeline');
    }
    await step('repair');
    assert.match(await view('sales'), /100.*2.237,50/);
    await step('reset');
    assert.ok(await dom((s) => !document.querySelector(s).checked, field('flag', 'monitor')));
    await open('p-3-2', '-8kgmGFBlhM?start=66');
    await step('process');
    const firstReport = await view('report');
    await step('rename');
    await step('process');
    assert.match(await status(), /interrompido.*ausente/);
    assert.match(await view('report'), /100,00.*desatualizado/);
    await toggle('early');
    assert.match(await status(), /Entrada bloqueada/);
    await select('defect', 1);
    await step('map');
    await step('process');
    assert.match(await status(), /tipo incompatível/);
    await select('defect', 2);
    await step('process');
    assert.match(await status(), /data inválida/);
    await select('defect', 0);
    await step('process');
    assert.match(await view('report'), / · atual\./);
    assert.notEqual(await view('report'), firstReport);
    await step('reset');
    assert.match(await view('report'), /Nenhum/);
    await open('p-3-3', 'nCxcbQ0Pyjc?start=467');
    await step('compare');
    assert.match(await status(), /Incluídos: 5 de 8/);
    await select('inspect', 1);
    assert.match(await status(), /Incluídos: 3 de 8/);
    await select('common', 2);
    await step('standard');
    assert.match(await status(), /áreas: 4 pela regra de Financeiro/);
    assert.ok(await dom(() => document.documentElement.scrollWidth <= innerWidth));
    await step('reset');
    assert.match(await status(), /Compare as métricas/);
    await open('p-3-4', '2X_lU_7hefQ?start=677');
    await step('train');
    const baseline = await status();
    for (const flag of ['wrong', 'missing', 'duplicate', 'extreme']) await toggle(flag);
    await step('train');
    assert.notEqual(await status(), baseline);
    const dirty = await view('fit');
    await toggle('clean');
    assert.equal(await view('fit'), '');
    await step('train');
    assert.match(await status(), /com 3 registros/);
    assert.notEqual(await view('fit'), dirty);
    assert.ok(await dom(() => document.documentElement.scrollWidth <= innerWidth));
    await step('reset');
    await step('reset');
    await step('train');
    assert.equal(await status(), baseline);
    await click(control('area-quality'));
    await until(
      () => dom(() => document.querySelector('.tabs button').disabled),
      'limpar após trocar de área',
    );
    await click(control('area-data'));
    await open('p-3-1', '-8kgmGFBlhM?start=56');
    await click(control('area-data'));
    await until(
      () => dom(() => !document.querySelector('[data-sheet]:not([hidden])')),
      'fechar Área 3',
    );
    console.log(
      'OK: quatro fichas de dados, cálculos, contratos, regressão, resets e vídeos a ' +
        width +
        ' px.',
    );
  }
  async function checkSoftwareReader(width, height) {
    await size(width, height);
    const touch = width < 768;
    const click = (selector) => activate(selector, touch);
    await go('solucoes.html#area-software');
    await until(async () => (await openRows()).includes('area-software'), 'abrir Área 5');
    let panel;
    const step = (key) => click(panel + ' [data-step="' + key + '"]');
    const output = (key) =>
      dom((s) => document.querySelector(s).textContent, panel + ' [data-output="' + key + '"]');
    async function pick(id, embed) {
      panel = '#' + id;
      await dom(async () => {
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        await Promise.allSettled(
          document
            .querySelector('#area-software')
            .closest('details')
            .getAnimations({ subtree: true })
            .map((a) => a.finished),
        );
      });
      const choice = '[data-reading="' + id + '"]';
      if (touch) await click(choice);
      else {
        await focus(choice);
        await enter();
      }
      assert.ok(await displayed(panel + ' [data-part="problem"]'));
      const frames = await dom(() =>
        [...document.querySelectorAll('iframe')].map((f) => [
          f.src,
          f.closest('article').id,
          f.title,
          f.offsetWidth / f.offsetHeight,
        ]),
      );
      assert.equal(frames.length, 1);
      assert.equal(frames[0][0], 'https://www.youtube-nocookie.com/embed/' + embed);
      assert.equal(frames[0][1], id);
      assert.ok(frames[0][2] && Math.abs(frames[0][3] - 16 / 9) < 0.02);
      if (!touch && id === 'p-5-1') {
        await dom(() => window.scrollTo(0, 0));
        await screenshot('software-fichas');
      }
      await click('[data-section="solution"]');
      assert.ok(await displayed(panel + ' [data-part="solution"]'));
      assert.equal(await dom(() => document.querySelectorAll('iframe').length), 0);
      assert.ok(await dom(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await pick('p-5-1', 'AOuQOyDz_dU?start=496');
    await step('impact');
    assert.match(await output('impact'), /diretos — Estoque, Faturamento; indiretos — Relatórios/);
    await step('prepare');
    await step('migrate');
    await step('version');
    await step('check');
    assert.match(await output('tests'), /Reprovado · Pedidos → Estoque/);
    await step('version');
    await step('check');
    assert.doesNotMatch(await output('tests'), /Reprovado/);
    await step('reset');
    assert.equal(await output('history'), 'Nenhuma decisão registrada.');
    await pick('p-5-2', 'swmAzSUfUS8?start=420');
    await step('deliver');
    assert.match(await output('comparison'), /1\/4 entregas/);
    await dom((s) => {
      const el = document.querySelector(s);
      el.selectedIndex = 1;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, panel + ' [data-choice="strategy"]');
    await step('deliver');
    assert.match(await output('comparison'), /qualidade · 1\/4 entregas/);
    await step('reset');
    assert.doesNotMatch(await output('comparison'), /1\/4 entregas/);
    await pick('p-5-3', 'X0UI0O8YzJM?start=110');
    await step('analyze');
    await step('run');
    assert.match(await output('results'), /Reprovada/);
    await step('correct');
    assert.match(await output('results'), /pendente/);
    await step('analyze');
    await step('run');
    assert.match(await output('results'), /Aprovada nos critérios/);
    assert.ok(await dom(() => document.documentElement.scrollWidth <= innerWidth));
    await step('reset');
    await step('reset');
    assert.equal(await output('history'), 'Nenhuma decisão registrada.');
    await click(control('area-software'));
    await until(
      () => dom(() => !document.querySelector('[data-sheet]:not([hidden])')),
      'limpar Área 5',
    );
    await click(control('area-quality'));
    assert.equal(await dom(() => document.querySelector('.tabs button').disabled), true);
    console.log(
      'OK: três fichas de software, vídeos, contratos, estratégias, revisão, teclado/toque e resets a ' +
        width +
        ' px.',
    );
  }
  async function checkIntegrationReader(width, height) {
    await size(width, height);
    const touch = width < 768;
    const click = (selector) => activate(selector, touch);
    await go('solucoes.html#area-integration');
    await until(async () => (await openRows()).includes('area-integration'), 'abrir Área 6');
    let panel;
    const step = (key) => click(panel + ' [data-command="' + key + '"]');
    const output = (key) =>
      dom((s) => document.querySelector(s).textContent, panel + ' [data-result="' + key + '"]');
    async function pick(id) {
      panel = '#' + id;
      await dom(async () => {
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        await Promise.allSettled(
          document
            .querySelector('#area-integration')
            .closest('details')
            .getAnimations({ subtree: true })
            .map((a) => a.finished),
        );
      });
      const choice = '[data-reading="' + id + '"]';
      if (touch) await click(choice);
      else {
        await focus(choice);
        await enter();
      }
      assert.ok(await displayed(panel + ' [data-part="problem"]'));
      const frames = await dom(() =>
        [...document.querySelectorAll('iframe')].map((f) => ({
          src: f.src,
          owner: f.closest('article').id,
          title: f.title,
          ratio: f.offsetWidth / f.offsetHeight,
          full: f.allowFullscreen,
          lazy: f.loading,
        })),
      );
      if (id === 'p-6-1') {
        assert.equal(frames.length, 1);
        const [f] = frames;
        assert.equal(f.src, 'https://www.youtube-nocookie.com/embed/FaMtWyn3Y8E?start=195');
        assert.ok(
          f.owner === id &&
            f.title &&
            Math.abs(f.ratio - 16 / 9) < 0.02 &&
            f.full &&
            f.lazy === 'lazy',
        );
        if (!touch) {
          await dom(() => window.scrollTo(0, 0));
          await screenshot('integracao-fichas');
        }
      } else assert.equal(frames.length, 0);
      await click('[data-section="solution"]');
      assert.ok(await displayed(panel + ' [data-part="solution"]'));
      assert.equal(await dom(() => document.querySelectorAll('iframe').length), 0);
      assert.ok(await dom(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await pick('p-6-1');
    await step('migrate');
    await step('process');
    await step('audit');
    assert.match(await output('audit'), /3 divergentes/);
    assert.match(await output('orders'), /Processados: 1 · pendentes: 2/);
    await step('repair');
    await step('process');
    assert.match(await output('audit'), /7 registros corretos de 7/);
    assert.match(await output('orders'), /Processados: 3 · pendentes: 0/);
    await step('reset');
    assert.match(await output('target'), /Aguardando migração/);
    await pick('p-6-2');
    await step('send');
    await step('fail');
    await step('batch');
    assert.match(await output('pipeline'), /Processados: 17/);
    assert.match(await output('monitor'), /Desativado/);
    await step('monitor');
    await step('inspect');
    assert.match(await output('investigation'), /E2-03.*recebimento ausente/);
    await step('retry');
    assert.match(await output('pipeline'), /Processados: 20/);
    assert.match(await output('pipeline'), /Recuperados: 3/);
    await step('reset');
    assert.match(await output('pipeline'), /Gerados em vendas: 10/);
    await pick('p-6-3');
    await step('current');
    await step('form');
    await step('analyze');
    assert.match(await output('bottleneck'), /Validação financeira · 30 min/);
    await step('design');
    await step('run');
    const metrics = await output('comparison');
    for (const minutes of [123, 108, 33]) assert.ok(metrics.includes(minutes + ' min'));
    assert.match(await output('flow'), /R5 .*pendente/);
    assert.ok(await dom(() => document.documentElement.scrollWidth <= innerWidth));
    await step('reset');
    await step('reset');
    assert.match(await output('history'), /Nenhuma ação/);
    await dom(() => {
      for (const id of ['p-6-2', 'p-6-1', 'p-6-3'])
        document.querySelector('[data-reading="' + id + '"]').click();
    });
    assert.ok(await displayed('#p-6-3 [data-part="problem"]'));
    assert.equal(await dom(() => document.querySelectorAll('iframe').length), 0);
    await click(control('area-integration'));
    await until(
      () => dom(() => !document.querySelector('[data-sheet]:not([hidden])')),
      'limpar Área 6',
    );
    await click(control('area-quality'));
    assert.equal(await dom(() => document.querySelector('.tabs button').disabled), true);
    console.log(
      'OK: Área 6, três percursos completos, reconciliação, reembolsos, reset, teclado/toque e player a ' +
        width +
        ' px.',
    );
  }
  async function checkIndustrialReader(width, height) {
    await size(width, height);
    const touch = width < 768,
      click = (s) => activate(s, touch);
    await go('solucoes.html#area-industrial');
    await until(async () => (await openRows()).includes('area-industrial'), 'abrir Área 7');
    await dom(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await Promise.allSettled(
        document
          .querySelector('#area-industrial')
          .closest('details')
          .getAnimations({ subtree: true })
          .map((a) => a.finished),
      );
    });
    let panel;
    const step = (k) => click(panel + ' [data-command="' + k + '"]');
    const result = (k) =>
      dom((s) => document.querySelector(s).textContent, panel + ' [data-result="' + k + '"]');
    const change = (k, v) =>
      dom(
        (s, v) => {
          const el = document.querySelector(s);
          el.value = v;
          el.dispatchEvent(
            new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }),
          );
        },
        panel + ' [data-field="' + k + '"]',
        v,
      );
    async function open(n, video) {
      panel = '#p-7-' + n;
      const choice = '[data-reading="p-7-' + n + '"]';
      if (touch) await click(choice);
      else {
        await focus(choice);
        await enter();
      }
      assert.ok(await displayed(panel + ' [data-part="problem"]'));
      const frames = await dom(() =>
        [...document.querySelectorAll('iframe')].map((f) => [
          f.src,
          f.title,
          f.allowFullscreen,
          f.offsetWidth / f.offsetHeight,
        ]),
      );
      assert.equal(frames.length, video ? 1 : 0);
      if (video) {
        assert.equal(frames[0][0], 'https://www.youtube-nocookie.com/embed/' + video);
        assert.ok(frames[0][1] && frames[0][2] && Math.abs(frames[0][3] - 16 / 9) < 0.02);
      }
      if (!touch && n === 1) {
        await dom(() => window.scrollTo(0, 0));
        await screenshot('industrial-fichas');
      }
      await click('[data-section="solution"]');
      assert.ok(await displayed(panel + ' [data-part="solution"]'));
      assert.equal(await dom(() => document.querySelectorAll('iframe').length), 0);
      assert.ok(await dom(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await open(1, 'Z7hGRrMJ4r0?start=352');
    await step('short');
    assert.match(await result('summary'), /1\/5/);
    await change('person', 'T4');
    await step('plan');
    await step('finish');
    await step('assign');
    assert.match(await result('summary'), /2\/5/);
    await step('reset');
    await open(2, 'QWn6qAFSwtA?start=2235');
    await step('cycle');
    await step('stop');
    await step('cycle');
    await step('inspect');
    await step('monitor');
    await step('triage');
    await step('recover');
    assert.match(await result('summary'), /Planejada: 60 · concluída: 30/);
    await step('reset');
    await open(3, 'RBuKtWdA3JY?start=75');
    await step('analyze');
    await step('test');
    assert.match(await result('summary'), /rejeitados: 5/);
    for (const k of ['order_id', 'item_id', 'units']) {
      await change('field', k);
      await step('mapping');
    }
    await step('convert');
    await step('test');
    assert.match(await result('summary'), /aceitos: 2 · rejeitados: 3/);
    await step('reset');
    await open(4);
    await step('Conservador');
    assert.match(await result('risk'), /superam/);
    await change('investimentoInicial', '0');
    assert.match(await result('summary'), /exige um inteiro/);
    await step('reset');
    assert.match(await result('summary'), /ROI 50%/);
    await dom(() => {
      for (const id of ['p-7-1', 'p-7-3', 'p-7-4'])
        document.querySelector('[data-reading="' + id + '"]').click();
    });
    assert.ok(await displayed('#p-7-4 [data-part="problem"]'));
    await click(control('area-industrial'));
    await until(
      () => dom(() => !document.querySelector('[data-sheet]:not([hidden])')),
      'fechar Área 7',
    );
    await click(control('area-quality'));
    assert.ok(await dom(() => document.querySelector('.tabs button').disabled));
    console.log(
      'OK: quatro percursos de robótica, teclado/toque, players, resets e troca de área a ' +
        width +
        ' px.',
    );
  }
  async function checkIotReader(width, height) {
    await size(width, height);
    const touch = width < 768,
      click = (s) => activate(s, touch);
    await go('solucoes.html#area-iot');
    await until(async () => (await openRows()).includes('area-iot'), 'abrir Área 8');
    await dom(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await Promise.allSettled(
        document
          .querySelector('#area-iot')
          .closest('details')
          .getAnimations({ subtree: true })
          .map((a) => a.finished),
      );
    });
    let panel;
    const step = (k) => click(panel + ' [data-command="' + k + '"]');
    const result = (k) =>
      dom((s) => document.querySelector(s).textContent, panel + ' [data-result="' + k + '"]');
    async function pick(n, embed) {
      panel = '#p-8-' + n;
      const button = '[data-reading="p-8-' + n + '"]';
      if (touch) await click(button);
      else {
        await focus(button);
        await enter();
      }
      assert.ok(await displayed(panel + ' [data-part="problem"]'));
      const frames = await dom(() =>
        [...document.querySelectorAll('iframe')].map((f) => [
          f.src,
          f.title,
          f.offsetWidth / f.offsetHeight,
        ]),
      );
      assert.equal(frames.length, 1);
      assert.equal(frames[0][0], 'https://www.youtube-nocookie.com/embed/' + embed);
      assert.ok(frames[0][1] && Math.abs(frames[0][2] - 16 / 9) < 0.02);
      await click('[data-section="solution"]');
      assert.ok(await displayed(panel + ' [data-part="solution"]'));
      assert.equal(await dom(() => document.querySelectorAll('iframe').length), 0);
      assert.ok(await dom(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await pick(1, '3xIUupIMzvA?start=150');
    await step('inventory');
    await step('incident');
    await step('segment');
    await step('review');
    await step('monitor');
    assert.match(await result('exposure'), /3 na topologia inicial → 0 agora/);
    await step('reset');
    await pick(2, '8bK1UCO21Fo?start=43');
    await step('review');
    await step('evaluate');
    await step('least');
    await step('review');
    assert.match(await result('impact'), /recursos acessíveis: 6 → 2/);
    await step('reset');
    await pick(3, 'HfzlzFQr2aI?start=83');
    await step('audit');
    await step('secure');
    await step('update');
    await step('policy');
    await step('add');
    assert.match(await result('summary'), /Atual: 13 dispositivos/);
    await step('reset');
    await step('reset');
    assert.match(await result('summary'), /Atual: 12 dispositivos/);
    await dom(() => {
      for (const id of ['p-8-2', 'p-8-1', 'p-8-3'])
        document.querySelector('[data-reading="' + id + '"]').click();
    });
    assert.ok(await displayed('#p-8-3 [data-part="problem"]'));
    await click(control('area-iot'));
    await until(
      () => dom(() => !document.querySelector('[data-sheet]:not([hidden])')),
      'fechar Área 8',
    );
    await click(control('area-quality'));
    assert.ok(await dom(() => document.querySelector('.tabs button').disabled));
  }
  async function checkQualityReader(width, height) {
    await size(width, height);
    const touch = width < 768,
      click = (s) => activate(s, touch);
    await go('solucoes.html#area-quality');
    await until(async () => (await openRows()).includes('area-quality'), 'abrir Área 9');
    await dom(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await Promise.allSettled(
        document
          .querySelector('#area-quality')
          .closest('details')
          .getAnimations({ subtree: true })
          .map((a) => a.finished),
      );
    });
    let panel;
    const step = (k) => click(panel + ' [data-step="' + k + '"]');
    const result = (k) =>
      dom((s) => document.querySelector(s).textContent, panel + ' [data-result="' + k + '"]');
    async function open(n) {
      panel = '#p-9-' + n;
      const button = '[data-reading="p-9-' + n + '"]';
      if (touch) await click(button);
      else {
        await focus(button);
        await enter();
      }
      assert.ok(await displayed(panel + ' [data-part="problem"]'));
      const frames = await dom(() =>
        [...document.querySelectorAll('iframe')].map((f) => [
          f.src,
          f.offsetWidth / f.offsetHeight,
        ]),
      );
      assert.equal(frames.length, n === 1 ? 1 : 0);
      if (n === 1) {
        assert.equal(frames[0][0], 'https://www.youtube-nocookie.com/embed/fKZOay13KQY?start=46');
        assert.ok(Math.abs(frames[0][1] - 16 / 9) < 0.02);
      }
      await click('[data-section="solution"]');
      assert.ok(await displayed(panel + ' [data-part="solution"]'));
      assert.equal(await dom(() => document.querySelectorAll('iframe').length), 0);
    }
    await open(1);
    await step('batch');
    assert.match(await result('summary'), /2 aprovações/);
    await click(panel + ' [name="stable"]');
    await click(panel + ' [name="wait"]');
    await step('batch');
    assert.match(await result('compare'), /ID \/ espera limitada · 4 aprovações em 4/);
    await step('reset');
    await open(2);
    await dom((s) => {
      const e = document.querySelector(s);
      e.value = 'refused';
      e.dispatchEvent(new Event('change', { bubbles: true }));
    }, panel + ' select');
    await step('generate');
    await step('validate');
    assert.match(await result('summary'), /Válidos: 3/);
    await step('mask');
    await step('replace');
    await step('error');
    await step('validate');
    assert.match(await result('summary'), /Válidos: 2 · inválidos: 1/);
    assert.ok(await dom(() => document.documentElement.scrollWidth <= innerWidth));
    await step('reset');
    await open(3);
    await step('test');
    await step('layout');
    await step('test');
    await step('strategy');
    await step('test');
    await step('defect');
    await step('test');
    assert.match(
      await result('summary'),
      /aprovado: 2\nfalha de localização: 1\nfalha de comportamento: 1/,
    );
    await step('reset');
    await dom(() => {
      for (const id of ['p-9-2', 'p-9-1', 'p-9-3'])
        document.querySelector('[data-reading="' + id + '"]').click();
    });
    assert.ok(await displayed('#p-9-3 [data-part="problem"]'));
    await click(control('area-quality'));
    await until(
      () => dom(() => !document.querySelector('[data-sheet]:not([hidden])')),
      'fechar Área 9',
    );
    await click(control('area-network'));
    assert.ok(await dom(() => document.querySelector('.tabs button').disabled));
  }
  await checkQualityReader(1672, 1040);
  await checkQualityReader(390, 844);
  await checkIotReader(1672, 1040);
  await checkIotReader(390, 844);
  await checkIndustrialReader(1672, 1040);
  await checkIndustrialReader(390, 844);
  await checkIntegrationReader(1672, 1040);
  await checkIntegrationReader(390, 844);
  await checkSoftwareReader(1672, 1040);
  await checkSoftwareReader(390, 844);
  await checkDataReader(1672, 1040);
  await checkDataReader(390, 844);
  await checkCyberReader(1672, 1040);
  await checkCyberReader(390, 844);
  await checkAiReader(1672, 1040);
  await checkAiReader(390, 844);
  await checkCloudReader(1672, 1040);
  await checkCloudReader(390, 844);
  await size(1672, 941);
  await go('solucoes.html?q=dados');
  console.log(
    'OK: leitura de Nuvem, troca de seção e ficha, fechamento e outra área no desktop e celular.',
  );
  await dom((id) => {
    const row = document.getElementById(id).closest('details');
    row.addEventListener(
      'click',
      () => {
        window.disclosureHeights = new Promise((resolve) => {
          const start = performance.now(),
            heights = [row.getBoundingClientRect().height];
          function measure() {
            heights.push(row.getBoundingClientRect().height);
            if (performance.now() - start < 350) requestAnimationFrame(measure);
            else resolve(heights);
          }
          requestAnimationFrame(measure);
        });
      },
      { once: true },
    );
  }, first);
  await focus(control(first));
  await enter();
  assert.deepEqual(await openRows(), [first]);
  const heights = await dom(() => window.disclosureHeights);
  assert.ok(
    heights.some((h) => h > heights[0] + 0.5 && h < heights.at(-1) - 0.5),
    'Expansão sem altura intermediária',
  );
  await screenshot('acordeao-expandido');
  await activate(control(second));
  assert.deepEqual(await openRows(), [second]);
  await space();
  assert.deepEqual(await openRows(), []);
  assert.equal(await displayed('.global-msg'), true);
  await send('Page.navigate', { url: origin + '/solucoes.html?q=nuvem#area-ai' });
  await arrived('solucoes.html?q=nuvem');
  assert.deepEqual(await openRows(), []);
  assert.deepEqual(await visibleRows(), ['area-cloud']);
  const literal = '<b>termo & raro</b>';
  await go('solucoes.html?' + new URLSearchParams({ q: literal }));
  assert.deepEqual(await visibleRows(), []);
  assert.equal(await dom(() => document.querySelector('.result-count').childElementCount), 0);
  assert.ok(
    (await dom(() => document.querySelector('.result-count').textContent)).includes(literal),
  );
  await screenshot('sem-correspondencia');
  await activate('.clear-search');
  await arrived('solucoes.html');
  assert.equal((await visibleRows()).length, 13);
  await go('index.html#sobre');
  await activate('.search');
  await arrived('index.html#busca');
  assert.equal(await dom(() => document.activeElement.id), 'busca');
  await go('index.html');
  await focus('.featured .card-link');
  await enter();
  await arrived('solucoes.html#area-ai');
  await until(
    () => dom(() => document.activeElement.getAttribute('aria-controls') === 'area-ai'),
    'foco no controle da área de destino',
  );
  console.log(
    'OK: 21 cartões, URLs por área, acordeão, estados vazios, texto literal, limpar e Sobre.',
  );

  for (const width of [320, 390, 768, 1024, 1440, 1672]) {
    const height = width === 1672 ? 941 : 860;
    await size(width, height);
    for (const [i, path] of paths.entries()) {
      await go(path);
      const measured = await dom(() => ({
        width: innerWidth,
        used: document.documentElement.scrollWidth,
        clipped: [
          ...document.querySelectorAll('nav a,.card-heading,.tags,.filters,.panel,footer,.story'),
        ]
          .filter(
            (el) =>
              el.getClientRects().length &&
              (el.scrollWidth > el.clientWidth + 2 ||
                el.getBoundingClientRect().right > innerWidth + 1),
          )
          .map((el) => el.className),
      }));
      assert.equal(measured.width, width);
      assert.ok(measured.used <= width, JSON.stringify(measured));
      assert.deepEqual(measured.clipped, [], width + ' ' + path);
      await screenshot(width + '-' + ['inicio', 'areas', 'solucoes', 'sobre'][i]);
    }
    await go('areas.html');
    await activate(topic, width <= 768);
    assert.equal(await displayed('.topic-panel'), true);
    assert.ok(
      await dom(() => {
        const r = document.querySelector('.topic-panel').getBoundingClientRect();
        return r.left >= 0 && r.right <= innerWidth;
      }),
    );
    await screenshot(width + '-filtros');
    await activate(cloud, width <= 768);
    await activate('.submit', width <= 768);
    await arrived('areas.html?tema=cloud');
    await activate('[data-area="area-cloud"] .card-link', width <= 768);
    await arrived('solucoes.html#area-cloud');
    assert.deepEqual(await openRows(), ['area-cloud']);
    await activate(control('area-cloud'), width <= 768);
    assert.deepEqual(await openRows(), []);
    await go('solucoes.html?q=automatizar+processos');
    assert.deepEqual(await visibleRows(), ['area-integration', 'area-industrial']);
    await screenshot(width + '-resultado');
    console.log(
      'OK: ' +
        width +
        ' px, quatro composições, filtros, resultados e ativação por ' +
        (width <= 768 ? 'toque emulado.' : 'mouse.'),
    );
  }
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  assert.equal(
    await dom(
      () => getComputedStyle(document.querySelector('.area-row summary')).transitionDuration,
    ),
    '0s',
  );
  assert.deepEqual(errors, []);
  console.log('OK: movimento reduzido e ausência de exceções JavaScript.');
} catch (error) {
  console.error('Última operação no Chrome: ' + methodInFlight);
  throw error;
} finally {
  if (socket?.readyState === WebSocket.OPEN) {
    await send('Browser.close').catch(() => {});
    socket.close();
  }
  if (child.exitCode === null) child.kill();
  await closed;
  await new Promise((resolve) => server.close(resolve));
  if (
    dirname(resolve(profile)) === resolve(tmpdir()) &&
    /^esh-chrome-[a-zA-Z0-9]+$/.test(basename(profile))
  )
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
}
