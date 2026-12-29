import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { rodadaPronta } from './aovivo';
import { cidade, MUN, PONTOS, TODAS_FIXAS, type Cidade } from './cidades';
import agro from './dados/agro.json';
import campo from './dados/campo.json';
import malha from './dados/malha.json';
import pontos from './dados/pontos.json';
import type { Campo } from './campo';
import { junta, type Satelite } from './satelite';
import { leSolo, Q_SOLO, type Solo } from './plantio';
import { leMapa, lePrevisao, leTendencia, perto, pontoDe, Q, solta, type Curta, type Mapa, type Previsao, type Tendencia } from './tempo';

/** Dentro do Claude a página não alcança a internet e lê uma fotografia. No site e no aplicativo instalado a previsão é ao vivo. */
const WEB = Platform.OS === 'web';
export const PREVIA = WEB && process.env.EXPO_PUBLIC_ALVO !== 'site';
/** Fotografias e cotações que o servidor renova. O aplicativo instalado lê as mesmas do site. */
const PASTA = WEB ? './' : 'https://netonunes.github.io/grn-sky/';
/** Se a fonte falhar, vale a última fotografia feita pelo servidor. */
const reserva = <T,>(n: string, f: (x: any) => T | undefined) => async (): Promise<T> => { const v = f(await arquivo(n, true)); if (!v) throw new Error('sem reserva'); return v; };
const API = 'https://api.open-meteo.com/v1/forecast', SAZONAL = 'https://seasonal-api.open-meteo.com/v1/seasonal';
export type Lido<T> = { v: T; velho: boolean };

/** Uma falha de rede passageira não pode virar erro na tela: tenta de novo antes de desistir. */
async function json(u: string, novo = false, t = 0): Promise<any> {
  const c = new AbortController(), fim = setTimeout(() => c.abort(), 12000);
  try {
    const r = await fetch(u, { signal: c.signal, cache: novo ? 'reload' : 'default' });
    if (!r.ok) throw new Error('Servidor respondeu ' + r.status);
    return await r.json();
  } catch (e) {
    if (t >= 2 || /respondeu 4/.test(String(e))) throw e;
    await new Promise((r) => setTimeout(r, 600 * (t + 1)));
    return json(u, novo, t + 1);
  } finally { clearTimeout(fim); }
}
const mem = new Map<string, Promise<any>>();
const arquivo = (n: string, novo = false) => { let p = novo ? undefined : mem.get(n); if (!p) { p = json(`${PASTA}dados/${n}.json`, novo); p.catch(() => mem.delete(n)); mem.set(n, p); } return p; };
const velho = (em: string, h = 24) => Date.now() - Date.parse(em) > h * 36e5;

const espera = new Map<string, number>();
/** Guarda a última leitura no aparelho. Sem internet, mostra a guardada e avisa que é antiga. */
async function comCache<T extends { em: string }>(k: string, min: number, busca: () => Promise<T>, novo = false, plano?: () => Promise<T>, piso = 0.5, desde = 0): Promise<Lido<T>> {
  let g: T | null = null;
  try { const s = await AsyncStorage.getItem('v1:' + k); if (s) g = JSON.parse(s); } catch { /* leitura guardada estragada: busca de novo */ }
  // piso: tocar várias vezes em Atualizar não repete leitura que acabou de chegar nem estoura o limite da fonte
  const lido = g ? Date.parse(g.em) : 0, idade = Date.now() - lido;
  if (g && (idade < piso * 6e4 || (!novo && idade < min * 6e4 && lido >= desde))) return { v: g, velho: false };
  // fonte fora do ar: sozinho, só tenta de novo depois de 5 minutos
  if (g && !novo && Date.now() < (espera.get(k) ?? 0)) return { v: g, velho: velho(g.em, 3) };
  const guardaV = (v: T) => { AsyncStorage.setItem('v1:' + k, JSON.stringify(v)).catch(() => {}); };
  try { const v = await busca(); guardaV(v); espera.delete(k); return { v, velho: false }; } catch (e) {
    espera.set(k, Date.now() + 3e5);
    const r = await plano?.().catch(() => null);
    if (r && (!g || r.em > g.em)) { guardaV(r); return { v: r, velho: velho(r.em, 3) }; }
    if (g) return { v: g, velho: velho(g.em, 3) };
    throw e;
  }
}
const ll = (l: { la: number; lo: number }[]) => `?latitude=${l.map((c) => c.la)}&longitude=${l.map((c) => c.lo)}`;

/** desde: leituras feitas antes desse instante não servem, porque a fonte já tem dado mais novo. */
export async function previsao(c: Cidade, novo = false, desde = 0): Promise<Lido<Previsao>> {
  if (PREVIA) {
    const x: Curta = (await arquivo('base', novo))[c.id] ?? (await arquivo('m' + Math.floor(MUN.indexOf(c) / 120), novo))[c.id];
    return { v: solta(x), velho: velho(x[0]) };
  }
  return comCache('p' + c.id, 20, async () => {
    const [a, m] = await Promise.all([json(API + ll([c]) + Q.previsao), json(API + ll([c]) + Q.modelos).catch(() => null)]);
    return lePrevisao(a, m, new Date().toISOString());
  }, novo, reserva('base', (b) => b[c.id] && solta(b[c.id])), 0.5, desde);
}
/** O que já dá para mostrar na hora, sem esperar a fonte: a última leitura do aparelho ou a do servidor. */
export async function jaTem(c: Cidade): Promise<Lido<Previsao> | null> {
  if (PREVIA) return previsao(c).catch(() => null);
  const g = await guardado<Previsao | null>('v1:p' + c.id, null), b = await arquivo('base').catch(() => null), s = b?.[c.id] ? solta(b[c.id]) : null, v = s && (!g || s.em > g.em) ? s : g;
  return v && !velho(v.em, 24) ? { v, velho: velho(v.em, 3) } : null;
}
export async function tendencia(c: Cidade, novo = false): Promise<Tendencia | null> {
  if (!PREVIA) return (await comCache('t2' + c.id, 720, async () => leTendencia(await json(SAZONAL + ll([c]) + Q.tendencia), new Date().toISOString()), novo, reserva('tendencia', (t) => t[c.id]), 60)).v;
  const t = await arquivo('tendencia', novo);
  if (t[c.id]) return t[c.id];
  // a prévia não guarda 5.571 tendências: usa o ponto mais próximo e diz qual é
  const [q, km] = perto([...TODAS_FIXAS, ...PONTOS], c.la, c.lo), r = t[q.id] ?? (await arquivo('tb' + Math.floor(pontos.indexOf(q.id) / 30), novo))[q.id];
  return r ? { ...r, de: q.id === c.id ? undefined : `${q.nome}, a ${km} km` } : null;
}
const G = malha.map((_, k) => 'g' + k), lotes = <T,>(l: T[], n: number) => Array.from({ length: Math.ceil(l.length / n) }, (_, k) => l.slice(k * n, k * n + n));
const leitura = async (k: string, min: number, pts: { la: number; lo: number }[], ids: string[], novo: boolean, desde = 0) => comCache(k, min, async () => {
  // o servidor já leu o mapa há pouco? usa o dele e poupa o limite de leituras do aparelho
  const s: Mapa | null = await arquivo('mapa', true).catch(() => null);
  if (s && Date.parse(s.em) >= Math.max(desde, Date.now() - 36e5) && ids.every((i) => s.pts[i])) return s;
  const l = await Promise.all(lotes(pts, 52).map((x) => Promise.all([json(API + ll(x) + Q.mapa), json(API + ll(x) + Q.modelosMapa).catch(() => x.map(() => null))])));
  return leMapa(l.flatMap((x) => x[0]), ids, new Date().toISOString(), l.flatMap((x) => x[1]));
}, novo, reserva('mapa', (m: Mapa) => m), 10, desde);
/** brasil: lê também os pontos fora do Matopiba. Só é preciso quando a pessoa usa outro estado. */
export async function mapa(minhas: number[], novo = false, brasil = false, desde = 0): Promise<Lido<Mapa>> {
  let r: Lido<Mapa>;
  if (PREVIA) { const v: Mapa = await arquivo('mapa', novo); r = { v, velho: velho(v.em) }; }
  else {
    const [a, b] = await Promise.all([
      leitura('mapa', 60, [...TODAS_FIXAS, ...(malha as number[][]).map(([la, lo]) => ({ la, lo }))], [...TODAS_FIXAS.map((c) => String(c.id)), ...G], novo, desde),
      brasil ? leitura('mapabr', 180, PONTOS, PONTOS.map((c) => String(c.id)), false, Math.floor((Date.now() - 108e5) / 864e5) * 864e5 + 108e5).catch(() => null) : null]);
    r = { v: { ...a.v, pts: { ...(b && b.v.dias[0] === a.v.dias[0] ? b.v.pts : {}), ...a.v.pts } }, velho: a.velho };
  }
  const ex = minhas.filter((i) => !r.v.pts[i]).map((i) => cidade(i)).filter((c): c is Cidade => !!c);
  const add = await Promise.all(ex.map((c) => previsao(c).then((p) => [String(c.id), pontoDe(p.v)] as const).catch(() => null)));
  return { velho: r.velho, v: { ...r.v, pts: { ...r.v.pts, ...Object.fromEntries(add.filter((x) => x != null)) } } };
}
export type DadosAgro = typeof agro;
/** Soja, plantio, bolsas e dólar. A prévia recebe um arquivo novo no início e no fim do dia. */
export const leAgro = async (novo = false): Promise<DadosAgro> => arquivo('agro', novo).then((x) => ({ ...agro, ...x })).catch(() => agro); // campo novo que ainda não chegou vem do que saiu com o aplicativo

/** Conab, El Niño, notícias e preços do Oeste: o servidor confere as fontes de hora em hora. */
export const leCampo = async (novo = false): Promise<Campo> => arquivo('campo', novo).catch(() => campo as unknown as Campo);
export type Areas = { ano: number; fonte: string; url: string; c: string[]; br: number[]; oe: number[]; oeste: number[]; m: Record<string, number[]> };
/** Área plantada de cada município, do IBGE. Só é lida quando a aba Plantio abre. */
export const leAreas = (): Promise<Areas> => arquivo('area');
/** Chuva dos últimos 30 dias e solo da cidade. Na prévia vale o ponto guardado mais próximo. */
export async function solo(c: Cidade, novo = false): Promise<{ s: Solo; de?: string } | null> {
  const guardada = async () => { const t = await arquivo('solo', novo), q = Object.keys(t).map((i) => cidade(+i)!).filter(Boolean), [p, km] = t[c.id] ? [c, 0] : perto(q, c.la, c.lo); return km > 90 ? null : { s: t[p.id] as Solo, de: km ? `${p.nome}, a ${km} km` : undefined }; };
  if (PREVIA) return guardada().catch(() => null);
  try { return { s: (await comCache('s' + c.id, 180, async () => leSolo(await json(API + ll([c]) + Q_SOLO), new Date().toISOString()), novo, undefined, 30)).v }; } catch { return guardada().catch(() => null); }
}

type Agora = [temp: number, codigo: number, dia: number];
/** Tempo de agora das cidades da pessoa, em uma leitura pequena. */
export async function agoraDas(ids: number[]): Promise<Record<string, Agora>> {
  const l = ids.map((i) => cidade(i)).filter((c): c is Cidade => !!c).slice(0, 30); if (PREVIA || !l.length) return {};
  const j = await json(API + ll(l) + Q.agora, true);
  return Object.fromEntries((Array.isArray(j) ? j : [j]).map((x, k) => [l[k].id, [Math.round(x.current.temperature_2m), x.current.weather_code, x.current.is_day] as Agora]));
}
const RAIOS = 'https://jcwxtwnidctqjtbgtdvl.supabase.co/functions/v1/raios';
let sat: Satelite | null = null;
/** Raios e chuva que o satélite está vendo. É leve e nunca segura a tela: se falhar, a previsão continua valendo. */
export async function satelite(ids: string[]): Promise<Satelite | null> {
  if (PREVIA || !ids.length) return sat;
  const l = [...new Set(ids)].slice(0, 400), c = new AbortController(), fim = setTimeout(() => c.abort(), 15000);
  try { const r = await fetch(`${RAIOS}?c=${l}`, { signal: c.signal }); if (r.ok) sat = junta(sat, await r.json(), l); } catch { /* tenta de novo no próximo minuto */ } finally { clearTimeout(fim); }
  return sat;
}
const AVISOS = ['ecmwf_ifs025', 'ncep_gfs013', 'ncep_gfs025', 'dwd_icon', 'ukmo_global_deterministic_10km'];
let rod = { t: 0, v: 0 };
/** Quando chegou a última rodada dos modelos. A consulta é livre de limite na fonte; repete a cada 5 minutos. */
export async function rodada(): Promise<number> {
  if (PREVIA) return 0;
  if (Date.now() - rod.t < 3e5) return rod.v;
  rod.t = Date.now();
  const l = await Promise.all(AVISOS.map((m) => fetch(`https://api.open-meteo.com/data/${m}/static/meta.json`, { cache: 'reload' }).then((r) => r.json()).then((x) => x.last_run_availability_time as number).catch(() => null)));
  return (rod.v = Math.max(rod.v, rodadaPronta(l, Date.now())));
}
/** No site: saiu versão nova do aplicativo? Cada versão é tentada uma vez só, para nunca ficar recarregando. */
export async function trocaVersao() {
  if (!WEB || PREVIA) return;
  try {
    const acha = (h: string) => /app\.js\?v=(\w+)/.exec(h)?.[1], n = acha(await (await fetch('./index.html', { cache: 'reload' })).text()), a = acha(document.documentElement.innerHTML);
    if (n && a && n !== a && sessionStorage.getItem('versao') !== n) { sessionStorage.setItem('versao', n); location.reload(); }
  } catch { /* sem internet: fica na versão atual */ }
}
/** Na prévia, conta para a atualização automática quais cidades renovar. No aplicativo instalado não sai nada do aparelho. */
export async function contaCidades(ids: number[]) {
  const usa = PREVIA && (globalThis as any).claude?.use; if (!usa) return;
  try { const db = await usa('db'); if (!db) return; const d = db.doc('cidades/minhas'), s = await d.get(), l = ids.slice(0, 60); if (JSON.stringify(s.exists ? s.data().ids : null) !== JSON.stringify(l)) await d.set({ ids: l }); } catch { /* sem isso a cidade só não é renovada sozinha */ }
}
export async function guardado<T>(k: string, pad: T): Promise<T> { try { const s = await AsyncStorage.getItem(k); return s ? JSON.parse(s) : pad; } catch { return pad; } }
export const guarda = (k: string, v: unknown) => { AsyncStorage.setItem(k, JSON.stringify(v)).catch(() => {}); };
/** Escolhas da pessoa (cidades): se a memória do aparelho estiver cheia, apaga previsões guardadas para caber. Elas são lidas de novo; a escolha não. */
export async function guardaFirme(k: string, v: unknown) {
  const s = JSON.stringify(v);
  try { await AsyncStorage.setItem(k, s); } catch { try { await AsyncStorage.multiRemove((await AsyncStorage.getAllKeys()).filter((x) => x.startsWith('v1:'))); await AsyncStorage.setItem(k, s); } catch { /* aparelho sem memória liberada */ } }
  if (WEB) (globalThis as any).navigator?.storage?.persist?.().catch(() => {});
}
/** Cidades salvas. A prévia pode perder a memória do navegador ao fechar, então lê a cópia do banco dela. */
export async function minhasCidades(pad: number[]) {
  const usa = PREVIA && (globalThis as any).claude?.use;
  if (usa) try { const l = await Promise.race([(async () => { const s = await (await usa('db'))?.doc('cidades/minhas').get(); return s?.exists ? s.data().ids : null; })(), new Promise((r) => setTimeout(() => r(null), 4000))]); if (Array.isArray(l) && l.length) return l as number[]; } catch { /* usa a do navegador */ }
  return guardado<number[]>('minhas', pad);
}
