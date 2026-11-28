import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import net from '../src/foundation/js/simulations/network-simulations.js';

const [gateway, sync, routes, wifi] = net.models;

test('Gateway · implantação global e piloto usam a mesma demanda', () => {
  for (const [action, coverage, failures, statuses] of [
    ['global', 100, 80, ['degradado', 'indisponível', 'operacional']],
    ['pilot', 25, 50, ['degradado', 'degradado', 'operacional']],
  ]) {
    const state = gateway.initial();
    gateway.act(state, action);
    const metrics = net.gatewayMetrics(state.versions);
    assert.deepEqual(
      metrics.rows.map((r) => r.status),
      statuses,
    );
    assert.deepEqual(
      [metrics.coverage, metrics.failed, metrics.served],
      [coverage, failures, 140 - failures],
    );
    gateway.act(state, 'inspect');
    gateway.act(state, 'check');
    assert.equal(state.check, 'Falhas detectadas');
    gateway.act(state, 'expand');
    gateway.act(state, 'rollback');
    gateway.act(state, 'global');
    assert.deepEqual(net.gatewayMetrics(state.versions), metrics);
    gateway.act(state, 'recover');
    assert.deepEqual(state.versions, [1, 1, 1, 1]);
    assert.equal(net.gatewayMetrics(state.versions).failed, 0);
  }
});

test('Sincronização · alteração real na réplica, prevenção e restauração', () => {
  const state = sync.initial();
  const baseline = structuredClone(state.primary);
  sync.act(state, 'sync');
  sync.act(state, 'fault');
  assert.deepEqual(
    net.compare(state.primary, state.replica).map((r) => r.result),
    ['íntegro', 'versão incompatível', 'ausente'],
  );
  assert.deepEqual(state.backup, baseline);
  sync.act(state, 'guard');
  const damaged = structuredClone(state.replica);
  sync.act(state, 'fault');
  assert.deepEqual(state.replica, damaged);
  assert.match(sync.act(state, 'restore'), /L2, L3/);
  assert.deepEqual(state.replica, baseline);
  sync.act(state, 'fault');
  assert.deepEqual(state.replica, baseline);
  assert.equal(state.rejected, 2);
});

test('Sincronização · versões mais recentes e cópias inválidas são protegidas', () => {
  const state = sync.initial();
  state.replica[0].version++;
  assert.match(sync.act(state, 'sync'), /bloqueada/);
  assert.equal(state.replica[0].version, 4);
  state.backup[1] = state.backup[0];
  assert.match(sync.act(state, 'restore'), /bloqueada/);
  assert.equal(state.replica[0].version, 4);
});

test('Configuração · verificação e publicação usam as mesmas rotas', () => {
  const state = routes.initial();
  routes.act(state, 'bad');
  assert.deepEqual(
    net.routeTests(state.active).map((r) => r.pass),
    [true, false, true],
  );
  assert.match(routes.act(state, 'inspect'), /2 de 3/);
  routes.act(state, 'rollback');
  assert.equal(state.active, 'inicial');
  routes.act(state, 'guard');
  assert.match(routes.act(state, 'bad'), /rejeitada/);
  assert.equal(state.candidate, 'defeituosa');
  assert.equal(state.active, 'inicial');
  routes.act(state, 'good');
  assert.ok(net.routeTests(state.active).every((r) => r.pass));
  assert.equal(net.routeTests(state.active)[1].via, 'B-reserva');
  routes.act(state, 'good');
  routes.act(state, 'rollback');
  assert.equal(state.active, 'inicial');
});

test('Wi-Fi · conservação da demanda, cobertura, saturação e sobreposição', () => {
  const state = wifi.initial();
  const metrics = () => net.wifiMetrics(state);
  assert.deepEqual([metrics().clients, metrics().missing], [18, 0]);
  wifi.act(state, 'add');
  assert.deepEqual([metrics().clients, metrics().partial, metrics().missing], [26, 20, 8]);
  const loaded = metrics();
  wifi.act(state, 'move', 'foyer');
  assert.deepEqual(metrics(), loaded);
  wifi.act(state, 'move', 'auditorio');
  assert.equal(metrics().missing, 4);
  wifi.act(state, 'extend');
  assert.deepEqual([metrics().capacity, metrics().missing], [84, 4]);
  wifi.act(state, 'move', 'foyer');
  assert.deepEqual([metrics().clients, metrics().partial, metrics().missing], [26, 0, 0]);
  for (let i = 0; i < 25; i++) {
    wifi.act(state, 'add');
    wifi.act(state, 'extend');
    wifi.act(state, 'move', 'inexistente');
  }
  assert.equal(metrics().clients, 98);
  assert.equal(state.points.length, 3);
  for (const r of metrics().rows) {
    assert.ok(r.used <= r.capacity && r.used + r.missing === r.demand);
    assert.ok(Number.isFinite(r.perClient));
  }
});

test('Página gerada · vínculo entre área, botões, fichas, players e links de contingência', async () => {
  const html = await readFile(new URL('../dist/solucoes.html', import.meta.url), 'utf8');
  const area = html.split('class="area-content" id="area-network">')[1].split('</details>')[0];
  assert.deepEqual(
    [...area.matchAll(/data-reading="([^"]+)"/g)].map((m) => m[1]),
    ['p-10-1', 'p-10-2', 'p-10-3', 'p-10-4'],
  );
  for (const [i, video, start] of [[0, 'b3kU9-VypV8', 172], [1], [2, 'tF_4baiIUiQ', 115], [3]]) {
    const fragment = html.split('data-sheet="p-10-' + (i + 1) + '"')[1].split('</article>')[0];
    assert.ok(fragment.includes('data-network="' + i + '"'));
    assert.ok(fragment.includes('role="status"'));
    if (!video) {
      assert.doesNotMatch(fragment, /<iframe/);
      continue;
    }
    assert.ok(fragment.includes('<template data-player><iframe'));
    assert.ok(
      fragment.includes(
        'https://www.youtube-nocookie.com/embed/' + video + '?start=' + start + '"',
      ),
    );
    assert.ok(fragment.includes('watch?v=' + video + '&amp;t=' + start + 's'));
    assert.match(fragment, /title="[^"]+10\./);
    assert.match(fragment, /loading="lazy" allowfullscreen/);
    assert.doesNotMatch(fragment, /autoplay/i);
  }
});
