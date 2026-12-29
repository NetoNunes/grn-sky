import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../src/tempo.ts';
const le = (n: string) => JSON.parse(readFileSync(n, 'utf8'));
const base = Object.fromEntries(Object.entries(le('public/dados/base.json')).map(([k, v]) => [k, T.solta(v as T.Curta)])) as Record<string, T.Previsao>, mapa = le('public/dados/mapa.json'), tend = le('public/dados/tendencia.json');

test('41 cidades: 10 por estado mais Posse, todas com previsão, mapa e tendência', () => {
  const src = readFileSync('src/cidades.ts', 'utf8'), mun = le('src/dados/municipios.json') as any[];
  const ids = [...new Set([...src.matchAll(/\b\d{7}\b/g)].map((x) => +x[0]))], n: Record<string, number> = {};
  for (const i of ids) { const u = mun.find((m) => m[0] === i)[2]; n[u] = (n[u] ?? 0) + 1; assert.ok(base[i] && mapa.pts[i] && tend[i], String(i)); }
  assert.deepEqual(n, { BA: 10, MA: 10, TO: 10, PI: 10, GO: 1 });
});
test('números dentro do possível e partes do dia somam a chuva do dia', () => {
  for (const v of Object.values(base) as T.Previsao[]) {
    assert.ok(v.d.length >= 14 && v.h.t.length === 360);
    for (const d of v.d) {
      assert.ok(d.x >= d.n && d.x < 48 && d.n > 5 && d.p >= 0 && d.p <= 100 && d.mm >= 0, JSON.stringify(d));
      assert.ok(Math.abs(d.pt.reduce((s, p) => s + p[2], 0) - d.mm) <= 1.5, JSON.stringify(d));
      if (d.vt) assert.ok(d.vt[0] <= d.vt[1] && d.vt[2] <= d.vt[3]);
    }
  }
});
test('tendência: faixa coerente, vai até 90 dias e nunca passa disso', () => {
  for (const t of Object.values(tend) as T.Tendencia[]) {
    assert.ok(t.per[90] && t.dp.length >= 90 && t.dp.length <= 92);
    for (const p of Object.values(t.per)) assert.ok(p[1] <= p[0] && p[0] <= p[2]);
    assert.ok(t.per[30][0] <= t.per[60][0] && t.per[60][0] <= t.per[90][0]);
    const s = t.mes.reduce((a, m) => a + m.media, 0); assert.ok(Math.abs(s - t.per[90][0]) < 25, `${s} ${t.per[90][0]}`);
  }
});
test('tendência com contas conhecidas', () => {
  const time = Array.from({ length: 91 }, (_, k) => T.iso(new Date(2027, 0, 1 + k)));
  const daily: any = { time, precipitation_sum: time.map(() => 0), precipitation_sum_member01: time.map(() => 10), temperature_2m_max: time.map(() => 30), temperature_2m_min: time.map(() => 20) };
  const t = T.leTendencia({ daily }, 'x');
  assert.deepEqual(t.per[30], [150, 30, 270]); assert.equal(t.dp[40], 50); assert.deepEqual(t.bloco[30][0], ['2027-01-01', 35, 63, 7]); assert.deepEqual(t.bloco[30].at(-1), ['2027-01-29', 10, 18, 2]);
  assert.equal(t.mes[0].media, 155); assert.equal(t.mes[0].dias, 16);
});
test('em toda cidade as barras somam o total e não passam do período', () => {
  const soma = (l: T.Bloco[], c: 1 | 3) => l.reduce((s, x) => s + x[c], 0);
  assert.ok(Object.keys(tend).length > 40);
  for (const t of Object.values(tend) as T.Tendencia[]) {
    for (const [n, f] of Object.entries(t.per)) { assert.equal(soma(t.bloco[n], 1), f[0]); assert.equal(soma(t.bloco[n], 3), +n); }
    for (const m of t.mes) { assert.equal(soma(t.bloco[m.m], 1), m.media); assert.equal(t.bloco[m.m][0][0], m.de); assert.equal(soma(t.bloco[m.m], 3), +m.ate.slice(8) - +m.de.slice(8) + 1); }
  }
});
test('semana aberta: dias somam a barra, previsão manda nos dias que ela cobre', () => {
  for (const [id, t] of Object.entries(tend) as [string, T.Tendencia][]) {
    const prev = (base[id]?.d ?? []) as T.Dia[];
    for (const per of Object.keys(t.bloco)) {
      const r = T.compoe(t, prev, per)!;
      assert.equal(r.sem.reduce((s, x) => s + x.v, 0), r.v); assert.ok(r.min <= r.v && r.v <= r.max);
      for (const s of r.sem) {
        assert.equal(s.v, Math.round(s.dias.reduce((a, d) => a + d.mm, 0))); assert.equal(s.dias[0].d, s.ini); assert.equal(s.dias.at(-1)!.d, s.fim);
        for (const d of s.dias) { const x = prev.find((q) => q.d === d.d); assert.equal(!!d.prev, !!x); if (x) assert.equal(d.mm, x.mm); assert.ok(Number.isFinite(d.mm) && Number.isFinite(d.p)); }
      }
    }
  }
});
test('cor, tipo, lua e aplicação', () => {
  assert.equal(T.corMm(0), T.FAIXAS[0][1]); assert.equal(T.corMm(5), T.FAIXAS[2][1]); assert.equal(T.corMm(99), T.FAIXAS[5][1]);
  assert.equal(T.tipo(96), 'temporal'); assert.equal(T.tipo(80), 'chuva'); assert.equal(T.tipo(0), 'sol'); assert.equal(T.tipo(82), 'forte');
  assert.equal(T.nomeLua(T.faseLua(new Date('2024-01-25T18:00:00Z'))), 'Cheia'); assert.equal(T.nomeLua(T.faseLua(new Date('2024-01-11T12:00:00Z'))), 'Nova');
  const h: any = { v: [5, 5, 5, 20], t: [25, 25, 25, 25], u: [70, 70, 70, 70], mm: [0, 0, 0, 0], p: [0, 0, 0, 0] };
  assert.deepEqual(T.janelas(h, 0, 4), [[0, 3]]);
});
test('leitura velha usa a hora certa da previsão', () => {
  const v = structuredClone(base[2919553]) as T.Previsao, q = new Date(new Date(v.a.h).getTime() + 10 * 36e5), a = T.agoraDe(v, q);
  assert.equal(a.t, v.h.t[T.indiceHora(v.h, q)]);
});

test('os 5.571 municípios do Brasil têm previsão e o formato curto não perde nada', () => {
  const mun = le('src/dados/municipios.json') as any[]; let n = 0;
  for (let k = 0; k * 120 < mun.length; k++) {
    const f = le(`public/dados/m${k}.json`);
    for (const m of mun.slice(k * 120, k * 120 + 120)) {
      const v = T.solta(f[m[0]]); n++;
      assert.ok(v.d.length >= 14 && v.h.t.length === 360 && v.h.i.endsWith('T00:00'), m[1]);
      for (const d of v.d) assert.ok(d.x >= d.n && d.x < 48 && d.n > -12 && d.p >= 0 && d.p <= 100, m[1] + JSON.stringify(d));
      for (let j = 0; j < 24; j++) assert.ok(v.h.t[j] >= v.d[0].n - 2 && v.h.t[j] <= v.d[0].x + 2 && v.h.u[j] <= 100 && v.h.pr[j] > 960 && v.h.pr[j] < 1050, m[1]);
      assert.deepEqual(T.aperta(v), f[m[0]]);
    }
  }
  assert.equal(n, 5571);
});
test('toda cidade tem tendência própria ou de um ponto a menos de 230 km, e o mapa cobre os 27 estados', () => {
  const mun = le('src/dados/municipios.json') as any[], por = new Map(mun.map((m) => [m[0], m])), pt = le('src/dados/pontos.json') as number[], ok = new Set(Object.keys(tend).map(Number));
  pt.forEach((i, k) => { const t = le(`public/dados/tb${Math.floor(k / 30)}.json`)[i]; assert.ok(t.per[90] && t.dm.length >= 90, String(i)); ok.add(i); });
  const l = [...ok].map((i) => ({ la: por.get(i)[3], lo: por.get(i)[4] }));
  for (const m of mun) assert.ok(T.perto(l, m[3], m[4])[1] < 230 || m[1] === 'Fernando de Noronha', m[1] + T.perto(l, m[3], m[4])[1]);
  assert.equal(new Set(Object.keys(mapa.pts).filter((k) => +k).map((k) => por.get(+k)[2])).size, 27);
});
test('relógio da cidade e lista de dias', () => {
  const d = new Date('2026-12-27T05:30:00Z');
  assert.equal(T.agoraEm(-18000, d).getHours(), 0); assert.equal(T.agoraEm(-10800, d).getHours(), 2); assert.equal(T.agoraEm(undefined, d), d);
  const l = T.todosDias(base[2919553].d, tend[2919553]); assert.ok(l.length >= 90);
  l.forEach((x, k) => k && assert.equal(Date.parse(x.d) - Date.parse(l[k - 1].d), 864e5)); assert.ok(l.every((x) => Number.isFinite(x.mm) && Number.isFinite(x.p)));
});
test('chuva pela média dos modelos: total, horas, partes e chance andam juntos', () => {
  const dia = (mm: number, p: number, votos: number[], la = -13, d = '2026-12-10', cod = 80, horas = Array.from({ length: 24 }, (_, k) => (k === 15 ? mm : 0))) => {
    const h24 = (v: number) => Array(24).fill(v), daily: any = { time: [d], weather_code: [cod], temperature_2m_max: [30], temperature_2m_min: [20], apparent_temperature_max: [31], precipitation_sum: [mm], precipitation_probability_max: [p], wind_speed_10m_max: [9], wind_gusts_10m_max: [20], wind_direction_10m_dominant: [90] };
    const hourly = { time: Array.from({ length: 24 }, (_, k) => `${d}T${String(k).padStart(2, '0')}:00`), temperature_2m: h24(25), relative_humidity_2m: h24(50), precipitation_probability: h24(0).map((_, k) => (k > 12 ? p : 0)), precipitation: horas, weather_code: h24(cod), wind_speed_10m: h24(5), apparent_temperature: h24(25), uv_index: h24(1), pressure_msl: h24(1010) };
    const m = { daily: Object.fromEntries(votos.map((v, k) => ['precipitation_sum_' + T.MODELOS[k], [v]])) }, j = { latitude: la, longitude: -42.7, current: {}, hourly, daily };
    const v = T.lePrevisao(j, votos.length ? m : null, 'x'); return { v, d: v.d[0], j };
  };
  const a = dia(10, 100, [12, 0, 0, 4]); // um modelo exagera: a média baixa os milímetros e a chance
  assert.equal(a.d.mm, 4); assert.ok(a.d.p > 30 && a.d.p < 55, String(a.d.p)); assert.equal(a.v.h.mm[15], 4); assert.equal(a.d.pt[2][2], 4); assert.ok(Math.max(...a.v.h.p) <= a.d.p);
  assert.equal(a.j.hourly.precipitation[15], 10); // a leitura original não é alterada
  const b = dia(0, 20, [8, 8, 8, 8], -13, '2026-12-10', 2); // o modelo principal não via chuva
  assert.equal(b.d.mm, 8); assert.ok(b.d.p >= 60); assert.equal(b.d.c, 80); assert.ok(Math.abs(b.v.h.mm.reduce((x, y) => x + y) - 8) < 0.7);
  const c = dia(0.4, 60, [0, 0, 0, 0.2]); assert.equal(c.d.c, 2); assert.ok(c.d.p < 20);
  assert.equal(dia(5, 60, [0, 0, 0, 0], -13, '2026-12-10', 95).d.c, 95); // temporal nunca é escondido
  assert.equal(dia(10, 90, [4, 4], -25).d.p, 90); assert.equal(dia(10, 90, [4, 4], -13, '2026-07-10').d.p, 90); // fora do que foi medido, a chance fica a da fonte
  const s = dia(10, 100, []); assert.equal(s.d.mm, 10); assert.equal(s.d.p, 100); // sem os modelos, nada muda
});
