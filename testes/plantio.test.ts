import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encaixe, falhas, janelas, leSolo, resumoSolo, sinais } from '../src/plantio.ts';
import { junta, leEnso, leOeste, leProb, leRss } from '../src/campo.ts';
const R = [['BA', 'Região I (Oeste)', '2026-06-26', '2026-10-07', '2026-10-08', '2027-01-15', 1], ['ES', 'x', null, null, null, null, 0]];
test('janela conta os dias certos na abertura, no meio e no fim', () => {
  const e = (h: string) => { const j = janelas(R, 'BA', h)[0]; return [j.estado, j.dias]; };
  assert.deepEqual(e('2026-12-28'), ['aberta', 18]); assert.deepEqual(e('2027-01-15'), ['aberta', 0]); assert.deepEqual(e('2027-01-16'), ['fechada', 1]); assert.deepEqual(e('2026-10-07'), ['antes', 1]);
  assert.equal(janelas(R, 'ES', '2026-12-28').length, 0);
});
const dias = (m: number[]) => m.map((_, k) => new Date(Date.parse('2026-11-28') + k * 864e5).toISOString().slice(0, 10));
test('chuva de 30 dias e dias secos não contam o dia de hoje como passado', () => {
  const m = [...Array(28).fill(2), 10, 0, 1, 1, 20, ...Array(12).fill(0)], s = leSolo({ daily: { time: dias(m), precipitation_sum: m }, hourly: { soil_temperature_6cm: Array(1080).fill(27), soil_moisture_3_to_9cm: Array(1080).fill(0.1), soil_moisture_9_to_27cm: Array(1080).fill(null) } }, 'x');
  const r = resumoSolo(s, '2026-12-28');
  assert.deepEqual([r.p30, r.atras, r.frente, r.acaba, r.f7, s.ts, s.u2], [66, 1, 2, true, 22, 27, null]);
  assert.deepEqual(sinais(s, '2026-12-28', janelas(R, 'BA', '2026-12-28')[0], false).map((x) => x.s), ['atencao', 'bom', 'bom', 'atencao']);
  assert.equal(sinais(null, '2026-12-28', undefined, false).every((x) => x.s === 'sem'), true);
});
test('falhas e segunda safra', () => {
  assert.deepEqual(falhas(14, 10, 119, 50), { estande: 85, falha: 15, porHa: 238000 }); assert.equal(falhas(0, 10, 5, 50), null); assert.equal(falhas(10, 10, 110, 50)!.falha, 0);
  assert.deepEqual(encaixe('2026-10-20', 115, '2027-03-31'), { colhe: '2027-02-19', sobra: 40, cabe: true }); assert.equal(encaixe('2026-12-28', 115, '2027-03-31').cabe, false);
});
test('notícia só entra do próprio site, de 7 dias para cá, sobre lavoura', () => {
  const A = Date.parse('2026-12-28T12:00Z'), i = (t: string, u: string, d: string) => `<item><title>${t}</title><link>${u}</link><pubDate>${d}</pubDate></item>`, D = 'Sun, 27 Dec 2026 10:00:00 +0000';
  const x = i('Plantio de soja no Oeste da Bahia', 'https://a.com.br/1', D) + i('Plantio velho de soja', 'https://a.com.br/2', 'Sun, 13 Dec 2026 10:00:00 +0000') + i('Soja em outro site', 'https://b.com/1', D) + i('Horóscopo da soja', 'https://a.com.br/3', D);
  const l = leRss(x, 'A', A, /^a\.com\.br$/); assert.deepEqual(l.map((n) => [n.r, n.k]), [['Oeste da Bahia', 'Plantio']]);
  assert.equal(junta([...l, ...l], A).length, 1);
});
test('El Niño: leitura quebrada não entra', () => {
  assert.equal(leEnso('lixo', 'lixo', 'x'), null); assert.equal(leProb('<tr><td>a</td></tr>'), undefined);
  const h = ['NDJ', 'DJF', 'JFM', 'FMA', 'MAM', 'AMJ'].map((x) => `<tr><td>${x} <i>x</i></td><td>1</td><td>58</td><td>41</td></tr>`).join(''); assert.deepEqual(leProb(h)![5], ['AMJ', 1, 58, 41]);
});
test('preço do Oeste só entra inteiro, com data e dentro do possível', () => {
  const l = (n: string, v: string) => `<tr><td>${n}</td><td>R$ ${v}</td><td>-1,20%</td><td>saca</td></tr>`, p = (v: string) => `<p>Referência: 18/12/2026</p><table>${l('Soja disponível', v)}${['a', 'b', 'c', 'd'].map((x) => l(x, '50,00')).join('')}</table>`;
  const o = leOeste(p('150,67'), 'u')!; assert.equal(o.data, '2026-12-18'); assert.deepEqual(o.itens[0], ['Soja disponível', 'saca', 150.67, -1.2]);
  assert.equal(leOeste(p('15,00'), 'u'), null); assert.equal(leOeste(p('150,67').replace('Referência', ''), 'u'), null);
});
