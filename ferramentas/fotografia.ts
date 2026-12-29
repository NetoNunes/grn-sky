// Tira a fotografia dos dados para a prévia web: node ferramentas/fotografia.ts
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { leSolo, Q_SOLO } from '../src/plantio.ts';
import { Q, aperta, lePrevisao, leMapa, leTendencia } from '../src/tempo.ts';
type M = [number, string, string, number, number];
const le = (n: string) => JSON.parse(readFileSync(n, 'utf8'));
const mun: M[] = le('src/dados/municipios.json'), malha: [number, number][] = le('src/dados/malha.json'), pontos: number[] = le('src/dados/pontos.json');
const fixas = [...new Set([...readFileSync('src/cidades.ts', 'utf8').matchAll(/\b\d{7}\b/g)].map((x) => +x[0]))];
const extras = 'Macaúbas,BA;Livramento de Nossa Senhora,BA;Seabra,BA;Cairu,BA;Guanambi,BA;Ibotirama,BA;Brumado,BA;Catolândia,BA;Caetité,BA;Paramirim,BA;Vitória da Conquista,BA;Salvador,BA;Santa Rita de Cássia,BA;Angical,BA;Baianópolis,BA;Cotegipe,BA;Coribe,BA;Floriano,PI;Teresina,PI;Caseara,TO;Marianópolis do Tocantins,TO;Monte do Carmo,TO;Araguacema,TO;Lagoa da Confusão,TO;Paraíso do Tocantins,TO;São Luís,MA;Grajaú,MA;Barra do Corda,MA;Formosa,GO;Goiânia,GO;Brasília,DF'.split(';')
  .map((e) => { const [n, u] = e.split(','), m = mun.find((x) => x[1] === n && x[2] === u); if (!m) throw Error(e); return m[0]; });
// cidades adicionadas na prévia: node ferramentas/fotografia.ts base mapa tendencia +4113700 +5107925
const pedidas = process.argv.slice(2).filter((x) => /^\+\d{7}$/.test(x)).map((x) => +x.slice(1)).filter((i) => mun.some((m) => m[0] === i));
const em = new Date().toISOString(), pausa = (n: number) => new Promise((r) => setTimeout(r, n));
// A chave só existe em alguns ambientes. Sem ela, usa o endereço aberto, com menos cidades por dia.
let C = process.env.ABERTO ? 'https://api.open-meteo.com/v1/forecast' : 'https://customer-api.open-meteo.com/v1/forecast'; const ABERTO = 'https://api.open-meteo.com/v1/forecast', S = 'https://seasonal-api.open-meteo.com/v1/seasonal';
// o endereço aberto recusa muitas leituras juntas: no máximo duas por vez, as outras esperam na fila
let livres = 2; const fila: (() => void)[] = [];
async function naVez<T>(f: () => Promise<T>): Promise<T> {
  if (livres > 0) livres--; else await new Promise<void>((r) => fila.push(r));
  try { return await f(); } finally { const p = fila.shift(); if (p) p(); else livres++; }
}
async function pega(base: string, pts: [number, number][], q: string, t = 0): Promise<any[]> {
  let st: number | undefined;
  const j: any = await naVez(async () => {
    const r = await fetch(`${base}?latitude=${pts.map((p) => p[0])}&longitude=${pts.map((p) => p[1])}${q}`, { signal: AbortSignal.timeout(40000) }).catch(() => null);
    st = r?.status; return r ? r.json().catch(() => null) : null;
  });
  if (!j || j.error) { if (t > 6 || (!base.includes('customer') && /daily/i.test(j?.reason ?? ''))) throw Error(JSON.stringify(j)); console.log('espera', st, j?.reason); if (base.includes('customer') && (t > 0 || st === 401)) { C = ABERTO; base = ABERTO; } await pausa(t ? 12000 : 2000); return pega(base, pts, q, t + 1); }
  return Array.isArray(j) ? j : [j];
}
const lotes = <T,>(v: T[], n: number) => Array.from({ length: Math.ceil(v.length / n) }, (_, k) => v.slice(k * n, k * n + n));
const por = new Map(mun.map((m) => [m[0], m])), ll = (i: number) => [por.get(i)![3], por.get(i)![4]] as [number, number];
const grava = (n: string, v: unknown) => writeFileSync(`public/dados/${n}.json`, JSON.stringify(v));
async function previsoes(ids: number[]) {
  const o: Record<string, unknown> = {};
  await Promise.all(lotes(ids, 25).map(async (x) => { const [a, b] = await Promise.all([pega(C, x.map(ll), Q.previsao), pega(C, x.map(ll), Q.modelos)]); x.forEach((i, k) => (o[i] = aperta(lePrevisao(a[k], b[k], em)))); }));
  return o;
}
const vivas = () => [...new Set([...fixas, ...extras, ...pedidas])];
async function tendencias(ids: number[]) {
  const o: Record<string, unknown> = {};
  for (const x of lotes(ids, 6)) { const j = await pega(S, x.map(ll), Q.tendencia); x.forEach((i, k) => (o[i] = leTendencia(j[k], em))); await pausa(1500); }
  return o;
}
const tarefas: Record<string, () => Promise<void>> = {
  // as cinco primeiras rodam duas vezes por dia; brasil e tendbr só quando for preciso
  async mapa() {
    const ids = [...new Set([...fixas, ...pontos])];
    const l = await Promise.all(lotes([...ids.map(ll), ...malha], 50).map((x) => Promise.all([pega(C, x, Q.mapa), pega(C, x, Q.modelosMapa).catch(() => x.map(() => null))])));
    grava('mapa', leMapa(l.flatMap((x) => x[0]), [...ids.map(String), ...malha.map((_, k) => 'g' + k)], em, l.flatMap((x) => x[1])));
  },
  async base() { grava('base', await previsoes(vivas())); },
  async tendencia() { grava('tendencia', await tendencias(vivas())); },
  /** Chuva dos últimos 30 dias e solo, para a aba Plantio. */
  async solo() { const o: Record<string, unknown> = {}; await Promise.all(lotes(vivas(), 25).map(async (x) => { const j = await pega(C, x.map(ll), Q_SOLO); x.forEach((i, k) => (o[i] = leSolo(j[k], em))); })); grava('solo', o); },
  /** Os 5.571 municípios, 120 por arquivo, na ordem de municipios.json. */
  async brasil() {
    const g = lotes(mun.map((m) => m[0]), 120), feito = (k: number) => { try { return Date.now() - statSync(`public/dados/m${k}.json`).mtimeMs < 6 * 36e5 && readFileSync(`public/dados/m${k}.json`, 'utf8').includes('":["20'); } catch { return false; } };
    for (const q of lotes(g.map((_, k) => k).filter((k) => !feito(k)), 5)) await Promise.all(q.map(async (k) => grava('m' + k, await previsoes(g[k]))));
    console.log('brasil', mun.length, g.length);
  },
  async tendbr() { for (const [k, x] of lotes(pontos, 30).entries()) { grava('tb' + k, await tendencias(x)); console.log('tb', k); } },
};
const quais = process.argv.slice(2).filter((x) => !x.startsWith('+'));
// uma parte que falha não derruba as outras: cada arquivo pronto é gravado, e o comando termina com erro
await Promise.all((quais.length ? quais : ['mapa', 'base', 'tendencia', 'solo']).map(async (n) => { const t = Date.now(); try { await tarefas[n](); console.log(n, 'ok', Math.round((Date.now() - t) / 1000) + 's'); } catch (e) { process.exitCode = 1; console.log(n, 'FALHOU', String(e)); } }));
