import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../src/aovivo.ts';
const h = (s: string) => Date.parse(`2026-12-28T${s}Z`);
test('o tempo de agora é relido a cada passo de 15 minutos, com 1 minuto de folga', () => {
  assert.equal(V.inicioPasso(h('12:15:30')), h('12:01:00'));
  assert.equal(V.inicioPasso(h('12:16:00')), h('12:16:00'));
  assert.equal(V.inicioPasso(h('12:30:59')), h('12:16:00'));
  let n = 0, em = h('00:00:00'); for (let t = em; t < em + 0 + 864e5 && t < h('23:59:59'); t += 3e4) if (em < V.limiteTempo(t, 0)) { n++; em = t; }
  assert.ok(n >= 95 && n <= 97, String(n));
});
test('rodada nova só vale 10 minutos depois do aviso e derruba leituras antigas do tempo e do mapa', () => {
  const aviso = h('12:05:00') / 1000;
  assert.equal(V.rodadaPronta([aviso, null, undefined], h('12:14:00')), 0);
  assert.equal(V.rodadaPronta([aviso, h('06:00:00') / 1000], h('12:14:00')), h('06:10:00'));
  assert.equal(V.rodadaPronta([aviso], h('12:15:00')), h('12:15:00'));
  assert.ok(h('12:00:00') < V.limiteMapa(h('12:15:00'), h('12:15:00')) && h('12:00:00') > V.limiteMapa(h('12:15:00'), 0));
});
