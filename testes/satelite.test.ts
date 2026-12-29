import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/satelite.ts';
import type { PontoMapa, Previsao } from '../src/tempo.ts';
/* Macaúbas, 28/12/2026. O modelo dizia 0 mm e céu com nuvens; o satélite via a tempestade. Os números são os reais daquela tarde. */
const T = Date.parse('2026-12-28T20:57:00Z'), ID = 2919801;
const real: S.Satelite = { raio: '2026-12-28T20:56:00.000Z', chuva: '2026-12-28T20:40:00.000Z', n: { 1798477200: 6, 1798480800: 6, 1798484400: 6, 1798488000: 5 }, c: { [ID]: { r: [170, 449, 2, 320], h: [[1798488000, 251]], c: [[1798480800, 1.7, 0.7], [1798484400, 2.6, 1.2], [1798488000, 9.5, 3.2]], u: [3.2, 7.1] } } };
const codigos = [0, 0, 0, 3, 3, 3, 3, 3, 3, 1, 0, 0, 1, 1, 0, 3, 51, 2, 2, 51, 0, 1, 0, 0];
const prev = (c = codigos, mm = codigos.map((x) => (x === 51 ? 0.1 : 0))): Previsao => {
  const l = (v: number[]) => [...v, ...Array(24).fill(0)], z = Array(48).fill(20);
  const dia = (d: string, m: number) => ({ d, c: 51, x: 35, n: 22, s: 36, mm: m, p: 10, v: 9, r: 20, vd: 90, uv: 9, ns: '05:30', ps: '18:19', ur: [20, 60] as [number, number], pt: [0, 1, 2, 3].map(() => [0, 0, 0, 25] as [number, number, number, number]), vt: null });
  return { em: '2026-12-28T20:50:00Z', fz: -10800, a: { h: '2026-12-28T17:45', t: 31, s: 32, u: 40, c: 2, d: 1, mm: 0, v: 8, vd: 90, r: 20, pr: 1010, vis: 10, o: 15 }, h: { i: '2026-12-28T00:00', t: z, s: z, p: l(c.map(() => 5)), mm: l(mm), c: l(c), v: z, u: z, uv: z, pr: z }, d: [dia('2026-12-28', 0.2), dia('2026-12-29', 0)] };
};
test('a tempestade de Macaúbas aparece no agora, na hora e no dia', () => {
  const o = prev(), p = S.comSatelite(o, real, ID, T);
  assert.equal(p.a.c, 95); assert.equal(p.h.c[17], 95); assert.equal(p.h.p[17], 100); assert.equal(p.h.mm[17], 1.6);
  assert.equal(p.h.mm[16], 0.4); assert.equal(p.h.c[16], 61); assert.equal(p.h.mm[15], 0.3);
  assert.equal(p.d[0].c, 95); assert.equal(p.d[0].p, 100); assert.equal(p.d[0].mm, 2.4); assert.equal(p.d[0].pt[2][0], 95);
  assert.deepEqual(p.h.c.slice(18), o.h.c.slice(18)); assert.equal(p.d[1], o.d[1]); assert.equal(o.a.c, 2);
  assert.match(S.avisoVisto(S.visto(real, ID, T))!.texto, /170 raios.*2 km.*3,2 mm por hora/);
});
test('leitura velha, cidade sem resposta ou satélite fora do ar não mudam o agora', () => {
  assert.equal(S.comSatelite(prev(), null, ID, T).a.c, 2); assert.equal(S.comSatelite(prev(), real, 2919553, T).a.c, 2);
  assert.equal(S.visto(real, ID, T + 3 * 36e5), null); assert.equal(S.comSatelite(prev(), real, ID, T + 2 * 36e5).a.c, 2);
});
test('temporal só com raio, sem imagem de chuva, já vale; um raio sozinho não', () => {
  const so = (n: number): S.Satelite => ({ raio: real.raio, chuva: null, n: {}, c: { [ID]: { r: [n, n, 4, 90] } } });
  assert.equal(S.visto(so(2), ID, T)!.c, 95); assert.equal(S.visto(so(1), ID, T)!.c, 0);
});
test('temporal previsto que não aconteceu sai; chuva fraca prevista fica', () => {
  const limpo = S.junta(null, { ...real, c: {} }, [String(ID)]), c = codigos.map((x, k) => (k === 15 || k === 17 ? 95 : k === 16 ? 61 : x)), p0 = prev(c, c.map((x) => (x >= 61 ? 5 : 0)));
  p0.a.c = 95; const p = S.comSatelite(p0, limpo, ID, T);
  assert.equal(p.a.c, 3); assert.equal(p.h.mm[15], 0); assert.equal(p.h.c[17], 3); assert.equal(p.h.c[16], 61); assert.equal(p.d[0].mm, 5);
  assert.equal(S.avisoVisto(S.visto(limpo, ID, T)), null);
});
test('mapa e cartão: entra o que choveu hoje, nunca o de ontem', () => {
  const b: PontoMapa = { mm: [0.2, 9], p: [10, 80], c: [51, 61], x: [35, 34], n: [22, 21], a: [31, 2, 1] }, m = Date.parse('2026-12-28T00:00:00-03:00');
  const p = S.pontoVisto(b, real, String(ID), 0, m, T); assert.deepEqual([p.mm[0], p.p[0], p.c[0], p.a[1], p.vivo, p.mm[1]], [2.3, 100, 95, 95, 95, 9]);
  const amanha = S.pontoVisto(b, real, String(ID), 1, m + 864e5, T + 864e5); assert.equal(amanha, b);
});
test('temporal por perto diz a distância e a direção', () => {
  const v = S.visto({ raio: real.raio, chuva: real.chuva, n: {}, c: { [ID]: { r: [0, 12, 24, 315] } } }, ID, T); assert.equal(v!.c, 0);
  assert.deepEqual(S.avisoVisto(v), { nivel: 2, titulo: 'Temporal por perto', texto: 'Raios a 24 km, na direção noroeste.' });
});

test('avisos do Inmet: só os da cidade, em vigor ou nas próximas 24 horas, o mais grave primeiro', () => {
  const av = [
    { d: 'Baixa Umidade', s: 'Perigo Potencial', n: 6, i: '2026-12-29T10:00:00-03:00', f: '2026-12-29T21:00:00-03:00', r: 'Umidade entre 30% e 20%.', c: [String(ID)] },
    { d: 'Onda de Calor', s: 'Grande Perigo', n: 8, i: '2026-12-27T08:45:00-03:00', f: '2026-12-29T23:59:00-03:00', r: 'Risco à saúde.', c: [String(ID)] },
    { d: 'Tempestade', s: 'Perigo', n: 7, i: '2026-12-28T00:00:00-03:00', f: '2026-12-28T23:59:00-03:00', r: 'x', c: ['4300059'] },
    { d: 'Chuvas Intensas', s: 'Perigo', n: 7, i: '2026-12-28T00:00:00-03:00', f: '2026-12-28T12:00:00-03:00', r: 'x', c: [String(ID)] }];
  const s = { ...real, av, av_em: '2026-12-28T20:50:00Z' }, o = S.avisosInmet(s, ID, T);
  assert.deepEqual(o.map((x) => [x.titulo, x.texto, x.nivel]), [['Onda de Calor: grande perigo', 'Risco à saúde. Vale até amanhã às 23h59.', 2], ['Baixa Umidade: perigo potencial', 'Umidade entre 30% e 20%. Vale de amanhã às 10h até amanhã às 21h.', 1]]);
  assert.ok(S.repetido('Ar seco', o) && !S.repetido('Rajadas fortes', o));
  assert.deepEqual(S.avisosInmet({ ...s, av_em: '2026-12-28T12:00:00Z' }, ID, T), []);
  const j = S.junta(s, { ...real, av: [], av_em: s.av_em }, [String(ID)]); assert.deepEqual(j.av!.map((x) => x.c), [['4300059']]);
});

test('Defesa Civil: em vigor, na cidade, o mais grave primeiro; só severo e extremo apitam', () => {
  const x = (id: string, s: string, f: string, c = String(ID)) => ({ id, e: 'CHUVAS INTENSAS', s, h: '', d: '', o: '', q: 'Defesa Civil', i: '2026-12-28T17:00:00-03:00', f, c: [c] });
  const s = { ...real, dc_em: '2026-12-28T20:55:00Z', dc: [x('1', 'Moderate', '2026-12-28T23:00:00-03:00'), x('2', 'Extreme', '2026-12-28T23:00:00-03:00'), x('3', 'Extreme', '2026-12-28T17:30:00-03:00'), x('4', 'Extreme', '2026-12-28T23:00:00-03:00', '3550308')] };
  const l = S.alertasDC(s, ID, T); assert.deepEqual(l.map((a) => [a.id, S.apitaDC(a)]), [['2', true], ['1', false]]);
  assert.deepEqual(S.alertasDC({ ...s, dc_em: '2026-12-28T20:00:00Z' }, ID, T), []);
});

test('chuva chegando: hora, lado, chance no gráfico, e some quando já chove ou a conta envelhece', () => {
  const s = (vem: S.Vem, c: S.SatCidade = {}): S.Satelite => ({ raio: real.raio, chuva: real.chuva, n: {}, c: { [ID]: c }, vem: { [ID]: vem }, vem_em: new Date(T - 15 * 6e4).toISOString() });
  const av = (x: S.Satelite, t = T) => S.avisoChegando(S.chegando(x, ID, t), t);
  assert.match(av(s([64, 50, 90]))!.texto, /^64% de chance de chover até \d\dh\d0\. Ela vem do leste e pode chegar por volta das \d\dh\d0\.$/);
  assert.match(av(s([82, 20, 0]))!.texto, /do norte e pode chegar a qualquer momento/); assert.equal(av(s([82, 20, 0]))!.nivel, 2);
  assert.match(av(s([45, 0, -1]))!.texto, /Ela está por perto\.$/);
  assert.equal(av(s([39, 30, 90])), null); assert.equal(av(s([80, 30, 90], { r: [5, 9, 2, 0] })), null); assert.equal(av(s([80, 30, 90]), T + 40 * 6e4), null);
  const o = prev(), p = S.comSatelite(o, s([64, 20, 90]), ID, T), k = Math.floor((T - (Date.parse(o.h.i + 'Z') - o.fz! * 1000)) / 36e5);
  assert.equal(p.h.p[k + 1], 64); assert.deepEqual(p.h.p.slice(k + 2), o.h.p.slice(k + 2)); assert.deepEqual(p.h.mm, o.h.mm); assert.ok(p.d[0].p >= 64);
  const j = S.junta(s([64, 20, 90]), { ...s([1, 1, 1]), vem: {} }, [String(ID)]); assert.equal(j.vem![ID], undefined);
});
