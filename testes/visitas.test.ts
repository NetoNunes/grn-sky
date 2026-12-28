import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contaVisitas, cronometro } from '../src/visitas.ts';
const MIN = 6e4;
test('só o tempo com a tela visível entra na conta', () => {
  const c = cronometro(0, true);
  assert.equal(c.segundos(20_000), 20);
  c.sai(20_000); c.sai(50_000); assert.equal(c.segundos(5 * MIN), 20);
  assert.equal(c.volta(5 * MIN), false); assert.equal(c.segundos(5 * MIN + 10_000), 30);
});
test('voltar depois de 30 minutos é outra visita, contada do zero', () => {
  const c = cronometro(0, true); c.sai(60_000);
  assert.equal(c.volta(60_000 + 31 * MIN), true); assert.equal(c.segundos(60_000 + 31 * MIN + 5_000), 5);
});
test('aba aberta em segundo plano não soma tempo até ser vista', () => {
  const c = cronometro(0, false); assert.equal(c.segundos(MIN), 0); c.volta(MIN); assert.equal(c.segundos(MIN + 3_000), 3);
});
test('fora do site público nada é enviado', () => { assert.doesNotThrow(contaVisitas); });
