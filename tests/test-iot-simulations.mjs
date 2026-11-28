import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import model from '../src/foundation/js/simulations/iot-simulations.js';
const {
  network,
  allowed,
  paths,
  networkAction,
  access,
  rights,
  accessAction,
  fleet,
  audit,
  fleetAction,
} = model;

test('Inventário e segmentação preservam as quatro funções e distinguem exposição de incidente', () => {
  const s = network();
  assert.equal(s.known.size, 4);
  assert.equal(new Set(model.assets.map((a) => a[0])).size, 6);
  const initial = paths(allowed(s));
  assert.equal(initial.size, 5);
  assert.deepEqual(initial.get('B'), ['S', 'A', 'B']);
  assert.equal(
    paths([
      ['S', 'L'],
      ['L', 'S'],
    ]).size,
    1,
  );
  networkAction(s, 'register');
  networkAction(s, 'incident');
  assert.equal(s.alerts.length, 0);
  networkAction(s, 'monitor');
  networkAction(s, 'monitor');
  networkAction(s, 'segment');
  networkAction(s, 'segment');
  assert.equal(s.known.size, 6);
  assert.equal(s.incident, true);
  assert.equal(s.alerts.length, 2);
  assert.deepEqual([...paths(allowed(s)).keys()], ['L']);
  assert.deepEqual(
    allowed(s),
    model.edges.filter((e) => e[2]),
  );
});
test('Autorizações efetivas deduplicam herança e preservam o escopo funcional de cada papel', () => {
  const s = access();
  assert.equal(new Set(s.users.map((u) => u.id)).size, 4);
  const prior = s.users.map(rights);
  assert.deepEqual(
    prior.map((r) => r.resources.size),
    [6, 4, 6, 6],
  );
  assert.equal(prior[0].actual.size, 12);
  assert.equal(prior[0].extra.length, 10);
  accessAction(s, 'evaluate', 'inexistente');
  assert.equal(s.marked.size, 0);
  accessAction(s, 'evaluate', 'U1');
  accessAction(s, 'least', 'U1');
  accessAction(s, 'least', 'U1');
  assert.deepEqual([...s.marked], ['U1']);
  assert.equal(rights(s.users[0]).resources.size, 2);
  for (const [i, u] of s.users.entries()) {
    const r = rights(u);
    assert.deepEqual(r.actual, prior[i].inherited);
    assert.deepEqual(r.missing, []);
  }
});
test('Provisionamento individual, atualização separada e novos registros com limite', () => {
  const s = fleet();
  const original = structuredClone(s.devices);
  assert.deepEqual(audit(s.devices), { total: 12, standard: 4, individual: 4, pending: 8, ok: 4 });
  fleetAction(s, 'update', 'inválido');
  assert.deepEqual(s.devices, original);
  fleetAction(s, 'secure', 'D01');
  assert.equal(audit(s.devices).ok, 4);
  fleetAction(s, 'update', 'D01');
  assert.equal(audit(s.devices).ok, 5);
  assert.deepEqual(s.devices.slice(1), original.slice(1));
  fleetAction(s, 'policy', 'D01');
  fleetAction(s, 'add', 'D01', 'De fábrica');
  assert.equal(s.devices.at(-1).standard, false);
  assert.equal(s.devices.at(-1).updated, false);
  for (let i = 0; i < 8; i++) fleetAction(s, 'add', 'D01', 'Gerenciado');
  assert.equal(s.devices.length, 16);
  assert.equal(new Set(s.devices.map((d) => d.id)).size, 16);
  assert.deepEqual(fleet().devices, original);
});
test('Painéis públicos exercitam controles locais, seleção e reset isolado', async () => {
  const html = await readFile(new URL('../dist/solucoes.html', import.meta.url), 'utf8');
  const code = await readFile(new URL('../dist/iot-simulations.js', import.meta.url), 'utf8');
  assert.doesNotMatch(
    code,
    /\b(fetch|XMLHttpRequest|WebSocket|RTCPeerConnection|mediaDevices|sendBeacon|localStorage|sessionStorage|navigator)\b/,
  );
  const videos = ['3xIUupIMzvA?start=150', '8bK1UCO21Fo?start=43', 'HfzlzFQr2aI?start=83'];
  function createPanel(kind, i) {
    const fragment = html.split('data-sheet="p-8-' + (i + 1) + '"')[1].split('</article>')[0];
    assert.ok(fragment.includes('https://www.youtube-nocookie.com/embed/' + videos[i]));
    assert.ok(fragment.includes(videos[i].replace('?start=', '&amp;t=') + 's'));
    assert.match(fragment, /<template data-player><iframe/);
    assert.doesNotMatch(fragment, /autoplay|<input/);
    const els = new Map(),
      handlers = {};
    for (const [, tag, attr, key] of fragment.matchAll(
      /<(select|button|p)\b[^>]*?data-(field|command|result)="([^"]+)"/g,
    )) {
      const el = { dataset: { [attr]: key }, textContent: '', disabled: false };
      if (tag === 'select') {
        const inner = fragment.split('data-field="' + key + '">')[1].split('</select>')[0];
        el.options = [...inner.matchAll(/<option value="([^"]+)"/g)].map((m) => ({ value: m[1] }));
        el.value = el.options[0]?.value;
        el.replaceChildren = (...options) => {
          el.options = options;
        };
        Object.defineProperty(el, 'selectedIndex', {
          set: (i) => {
            el.value = el.options[i]?.value;
          },
        });
      }
      els.set('[data-' + attr + '="' + key + '"]', el);
    }
    return {
      dataset: { iot: kind },
      querySelector: (k) => els.get(k),
      querySelectorAll: (k) =>
        [...els.values()].filter((e) => (k === 'select' ? e.dataset.field : e.dataset.command)),
      addEventListener(k, h) {
        assert.equal(handlers[k], undefined);
        handlers[k] = h;
      },
      press(k) {
        handlers.click({ target: { closest: () => els.get('[data-command="' + k + '"]') } });
      },
      choose(k, v) {
        els.get('[data-field="' + k + '"]').value = v;
        handlers.change();
      },
      out: (k) => els.get('[data-result="' + k + '"]').textContent,
    };
  }
  const panels = ['network', 'access', 'fleet'].map(createPanel);
  runInNewContext(code, {
    document: { querySelectorAll: () => panels },
    Option: class {
      constructor(label, value) {
        this.value = value;
      }
    },
  });
  const [n, a, f] = panels;
  const initial = panels.map((p) => p.out('summary'));
  n.press('incident');
  n.press('segment');
  assert.match(n.out('exposure'), /3 na topologia inicial → 0 agora/);
  a.choose('account', 'U2');
  a.press('evaluate');
  assert.match(a.out('impact'), /4 → 4/);
  a.choose('account', 'U1');
  a.press('least');
  assert.match(a.out('impact'), /6 → 2/);
  f.press('add');
  f.choose('device', 'D13');
  f.press('secure');
  f.press('update');
  assert.match(f.out('controls'), /Todos os controles/);
  for (const p of panels) {
    p.press('reset');
    p.press('reset');
  }
  assert.deepEqual(
    panels.map((p) => p.out('summary')),
    initial,
  );
});
