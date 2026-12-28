import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escolheDolar, leYahoo, lePtax } from '../src/dolar.ts';
const s = (x: string) => Date.parse(x) / 1000;
const y = (t: string, v = 5.674) => ({ chart: { result: [{ meta: { regularMarketTime: s(t), regularMarketPrice: v }, timestamp: [s('2026-12-24T00:00Z'), s('2026-12-25T00:00Z'), s(t)], indicators: { quote: [{ close: [5.6452, null, v] }] } }] } });
const le = (t: string, v?: number) => leYahoo(y(t, v), Date.parse(t) + 6e4);
test('dólar do momento só em dia útil e no horário do mercado', () => {
  assert.deepEqual([le('2026-12-28T13:29:00Z')!.hora, le('2026-12-28T13:29:00Z')!.var], ['10:29', 0.51]);
  assert.equal(le('2026-12-28T11:30:00Z'), null); assert.equal(le('2026-12-28T21:10:00Z'), null);
  assert.equal(le('2026-12-27T14:00:00Z'), null); assert.equal(le('2026-12-25T14:00:00Z'), null);
});
test('leitura velha, absurda ou vazia não entra', () => {
  assert.equal(leYahoo(y('2026-12-28T13:00:00Z'), Date.parse('2026-12-28T15:00:00Z')), null);
  assert.equal(le('2026-12-28T13:29:00Z', 7), null); assert.equal(leYahoo(null, 0), null); assert.equal(lePtax({}), null);
});
test('fica a leitura mais nova, e o fechamento vence a do mesmo dia', () => {
  const a = { v: 5.64, data: '2026-12-23', fonte: 'A', url: 'a', ptax: 5.67, ptaxData: '2026-12-24' }, b = { v: 5.67, data: '2026-12-28', hora: '10:29', fonte: 'B', url: 'b' };
  assert.deepEqual([escolheDolar([a, null, b]).v, escolheDolar([a, null, b]).ptax], [5.67, 5.67]); assert.equal(escolheDolar([a, null]).v, 5.64);
  assert.equal(escolheDolar([{ ...a, v: 5.7, data: '2026-12-28' }, b]).v, 5.7);
});
