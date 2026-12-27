import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { cidade, MUN, PONTOS, TODAS_FIXAS, type Cidade } from './cidades';
import agro from './dados/agro.json';
import malha from './dados/malha.json';
import pontos from './dados/pontos.json';
import { leMapa, lePrevisao, leTendencia, perto, pontoDe, Q, solta, type Curta, type Mapa, type Previsao, type Tendencia } from './tempo';

/** Dentro do Claude a página não alcança a internet e lê uma fotografia. No site e no aplicativo instalado a previsão é ao vivo. */
const WEB = Platform.OS === 'web';
export const PREVIA = WEB && process.env.EXPO_PUBLIC_ALVO !== 'site';
/** No site, se a fonte falhar, vale a última fotografia feita pelo servidor. */
const reserva = <T,>(n: string, f: (x: any) => T | undefined) => async (): Promise<T> => { if (!WEB) throw new Error('sem reserva'); const v = f(await arquivo(n)); if (!v) throw new Error('sem reserva'); return v; };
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
const arquivo = (n: string, novo = false) => { let p = novo ? undefined : mem.get(n); if (!p) { p = json(`./dados/${n}.json`, novo); p.catch(() => mem.delete(n)); mem.set(n, p); } return p; };
const velho = (em: string, h = 24) => Date.now() - Date.parse(em) > h * 36e5;

/** Guarda a última leitura no aparelho. Sem internet, mostra a guardada e avisa que é antiga. */
async function comCache<T extends { em: string }>(k: string, min: number, busca: () => Promise<T>, novo = false, plano?: () => Promise<T>, piso = 0.5): Promise<Lido<T>> {
  let g: T | null = null;
  try { const s = await AsyncStorage.getItem('v1:' + k); if (s) g = JSON.parse(s); } catch { /* leitura guardada estragada: busca de novo */ }
  // piso: tocar várias vezes em Atualizar não repete leitura que acabou de chegar nem estoura o limite da fonte
  if (g && Date.now() - Date.parse(g.em) < (novo ? piso : min) * 6e4) return { v: g, velho: false };
  try { const v = await busca(); AsyncStorage.setItem('v1:' + k, JSON.stringify(v)).catch(() => {}); return { v, velho: false }; } catch (e) {
    const r = await plano?.().catch(() => null);
    if (r && (!g || r.em > g.em)) return { v: r, velho: velho(r.em, 6) };
    if (g) return { v: g, velho: true };
    throw e;
  }
}
const ll = (l: { la: number; lo: number }[]) => `?latitude=${l.map((c) => c.la)}&longitude=${l.map((c) => c.lo)}`;

export async function previsao(c: Cidade, novo = false): Promise<Lido<Previsao>> {
  if (PREVIA) {
    const x: Curta = (await arquivo('base', novo))[c.id] ?? (await arquivo('m' + Math.floor(MUN.indexOf(c) / 120), novo))[c.id];
    return { v: solta(x), velho: velho(x[0]) };
  }
  return comCache('p' + c.id, 20, async () => {
    const [a, m] = await Promise.all([json(API + ll([c]) + Q.previsao), json(API + ll([c]) + Q.modelos).catch(() => null)]);
    return lePrevisao(a, m, new Date().toISOString());
  }, novo, reserva('base', (b) => b[c.id] && solta(b[c.id])));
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
const leitura = async (k: string, min: number, pts: { la: number; lo: number }[], ids: string[], novo: boolean) => comCache(k, min, async () => leMapa((await Promise.all(lotes(pts, 52).map((x) => json(API + ll(x) + Q.mapa)))).flat(), ids, new Date().toISOString()), novo, reserva('mapa', (m: Mapa) => m), 10);
/** brasil: lê também os pontos fora do Matopiba. Só é preciso quando a pessoa usa outro estado. */
export async function mapa(minhas: number[], novo = false, brasil = false): Promise<Lido<Mapa>> {
  let r: Lido<Mapa>;
  if (PREVIA) { const v: Mapa = await arquivo('mapa', novo); r = { v, velho: velho(v.em) }; }
  else {
    const [a, b] = await Promise.all([
      leitura('mapa', 60, [...TODAS_FIXAS, ...(malha as number[][]).map(([la, lo]) => ({ la, lo }))], [...TODAS_FIXAS.map((c) => String(c.id)), ...G], novo),
      brasil ? leitura('mapabr', 180, PONTOS, PONTOS.map((c) => String(c.id)), false).catch(() => null) : null]);
    r = { v: { ...a.v, pts: { ...(b && b.v.dias[0] === a.v.dias[0] ? b.v.pts : {}), ...a.v.pts } }, velho: a.velho };
  }
  const ex = minhas.filter((i) => !r.v.pts[i]).map((i) => cidade(i)).filter((c): c is Cidade => !!c);
  const add = await Promise.all(ex.map((c) => previsao(c).then((p) => [String(c.id), pontoDe(p.v)] as const).catch(() => null)));
  return { velho: r.velho, v: { ...r.v, pts: { ...r.v.pts, ...Object.fromEntries(add.filter((x) => x != null)) } } };
}
export type DadosAgro = typeof agro;
/** Soja, plantio, bolsas e dólar. A prévia recebe um arquivo novo no início e no fim do dia. */
export const leAgro = async (novo = false): Promise<DadosAgro> => (WEB ? await arquivo('agro', novo).catch(() => agro) : agro);
/** Na prévia, conta para a atualização automática quais cidades renovar. No aplicativo instalado não sai nada do aparelho. */
export async function contaCidades(ids: number[]) {
  const usa = PREVIA && (globalThis as any).claude?.use; if (!usa) return;
  try { const db = await usa('db'); if (!db) return; const d = db.doc('cidades/minhas'), s = await d.get(), l = ids.slice(0, 60); if (JSON.stringify(s.exists ? s.data().ids : null) !== JSON.stringify(l)) await d.set({ ids: l }); } catch { /* sem isso a cidade só não é renovada sozinha */ }
}
export async function guardado<T>(k: string, pad: T): Promise<T> { try { const s = await AsyncStorage.getItem(k); return s ? JSON.parse(s) : pad; } catch { return pad; } }
export const guarda = (k: string, v: unknown) => { AsyncStorage.setItem(k, JSON.stringify(v)).catch(() => {}); };
