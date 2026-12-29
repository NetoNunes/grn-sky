// O que o satélite está vendo agora, por cima da previsão. Arquivo puro: roda no celular, na web e no Node.
import { num, type Aviso, type PontoMapa, type Previsao } from './tempo.ts';
type HoraRaio = [seg: number, raios: number];
type HoraChuva = [seg: number, soma: number, maior: number];
/** r: raios dos últimos 10 minutos. h: raios por hora, a até 10 km. c: chuva por hora (soma das imagens, em mm/h). u: última imagem, na cidade e a até 20 km. */
export type SatCidade = { r?: [n10: number, n30: number, km: number, rumo: number]; h?: HoraRaio[]; c?: HoraChuva[]; u?: [aqui: number, perto: number] };
/** raio e chuva: hora da última leitura de cada um. n: quantas imagens de chuva chegaram em cada hora. */
export type Satelite = { raio: string | null; chuva: string | null; n: Record<string, number>; c: Record<string, SatCidade>; av?: AvisoInmet[]; av_em?: string | null; dc?: AlertaDC[]; dc_em?: string | null; /** Chuva chegando: chance, minutos depois da imagem (0: sem hora) e de que lado vem (-1: parada). */ vem?: Record<string, Vem>; vem_em?: string | null };
export type Vem = [chance: number, minutos: number, rumo: number];
/** Alerta da Defesa Civil. e: evento; s: gravidade; h: mensagem curta; d: descrição; o: o que fazer; q: quem emitiu; i e f: começo e fim; c: cidades pedidas que estão na área. */
export type AlertaDC = { id: string; e: string; s: string; h: string; d: string; o: string; q: string; i: string; f: string; c: string[] };
export const NIVEL_DC: Record<string, string> = { Extreme: 'alerta extremo', Severe: 'alerta severo', Moderate: 'alerta moderado', Minor: 'alerta leve' };
/** Aviso oficial do Inmet. d: tipo; s: severidade por extenso; n: 6 potencial, 7 perigo, 8 grande perigo; i e f: começo e fim; r: texto do Inmet; c: cidades pedidas que estão na área. */
export type AvisoInmet = { d: string; s: string; n: number; i: string; f: string; r: string; c: string[] };
export type Visto = { /** Código do tempo visto, ou 0 se não há chuva nem raio na cidade. */ c: number; mmh: number; raios: number; n30: number; km: number; rumo: number; perto: number; /** As duas leituras são recentes. */ completo: boolean; raioEm: string | null; chuvaEm: string | null };

const MIN = 6e4, r1 = (v: number) => Math.round(v * 10) / 10;
/** A imagem de chuva cobre 10 minutos e chega uns 13 depois: até 45 minutos ela ainda é a mais nova possível ou quase. */
const VALE_RAIO = 15 * MIN, VALE_CHUVA = 45 * MIN;
const codigoChuva = (mmh: number) => (mmh >= 10 ? 65 : mmh >= 2.5 ? 63 : mmh >= 1 ? 61 : 0);

/** null: o satélite não respondeu sobre esta cidade ou a leitura é velha. Aí vale só a previsão. */
export function visto(s: Satelite | null, id: number | string, agora: number): Visto | null {
  const x = s?.c[id]; if (!s || !x) return null;
  const idade = (d: string | null) => (d ? agora - Date.parse(d) : Infinity), rOk = idade(s.raio) < VALE_RAIO, cOk = idade(s.chuva) < VALE_CHUVA; if (!rOk && !cOk) return null;
  const [n10, n30, km, rumo] = (rOk && x.r) || [0, 0, 99, 0], [aqui, perto] = (cOk && x.u) || [0, 0];
  // um raio sozinho pode ser engano do sensor: dois já são tempestade
  return { c: n10 >= 2 ? 95 : codigoChuva(aqui), mmh: aqui, raios: n10, n30, km, rumo, perto, completo: rOk && cOk, raioEm: rOk ? s.raio : null, chuvaEm: cOk ? s.chuva : null };
}
const limpo = (v: Visto) => v.completo && !v.c && !v.n30 && v.perto < 0.5;

/** Troca a previsão pelo que aconteceu nas horas passadas e pelo que está acontecendo agora. O futuro continua sendo previsão.
 *  Pancada e temporal previstos que o satélite não viu saem. Garoa e chuva fraca ficam, porque a nuvem baixa engana o satélite. */
export function comSatelite(p: Previsao, s: Satelite | null, id: number | string, agora: number): Previsao {
  const x = s?.c[id]; if (!s || !x || p.fz == null) return p;
  const i0 = Date.parse(p.h.i + 'Z') - p.fz * 1000, k0 = Math.floor((agora - i0) / 36e5); if (k0 < 0 || k0 >= p.h.t.length) return p;
  const mm = [...p.h.mm], c = [...p.h.c], ch = [...p.h.p], mexeu = new Set<number>(), choveu = new Set<number>();
  const poe = (k: number, a: number, b: number, q: number) => { mm[k] = a; c[k] = b; ch[k] = q; mexeu.add(Math.floor(k / 24)); if (q === 100) choveu.add(Math.floor(k / 24)); };
  const raios = new Map(x.h ?? []), chuva = new Map((x.c ?? []).map((q) => [q[0], q]));
  for (let k = Math.max(0, k0 - 23); k < k0; k++) {
    const seg = i0 / 1000 + k * 3600, n = s.n[seg] ?? 0, q = chuva.get(seg), v = n >= 4 && q ? r1(q[1] / n) : 0, ra = raios.get(seg) ?? 0;
    if (ra >= 2) poe(k, n >= 4 ? v : mm[k], 95, 100);
    else if (v >= 0.2) poe(k, v, codigoChuva(q![2]) || 61, 100);
    else if (n >= 4 && c[k] >= 80) poe(k, 0, 3, 0);
  }
  const v = visto(s, id, agora); let a = p.a;
  if (v?.c) {
    const seg = i0 / 1000 + k0 * 3600, q = chuva.get(seg), ja = q ? q[1] / 6 : 0;
    poe(k0, Math.max(mm[k0], r1(ja)), v.c, 100); a = { ...a, c: v.c, mm: v.mmh };
  } else if (v && limpo(v)) {
    if (c[k0] >= 80) poe(k0, 0, 3, ch[k0]);
    if (a.c >= 80) a = { ...a, c: 3, mm: 0 };
  }
  const g = chegando(s, id, agora);
  // a chance das horas que a conta cobre nunca fica abaixo do que o satélite vê chegando
  if (g) for (let k = k0; k < p.h.t.length && i0 + k * 36e5 < g.ate - 10 * MIN; k++) if (ch[k] < g.chance && (g.em === null || i0 + (k + 1) * 36e5 > g.em)) { ch[k] = g.chance; mexeu.add(Math.floor(k / 24)); }
  if (!mexeu.size) return a === p.a ? p : { ...p, a };
  const d = p.d.map((dia, j) => {
    if (!mexeu.has(j)) return dia;
    const f = <T,>(l: T[]) => l.slice(j * 24, j * 24 + 24), pt = dia.pt.map((o, b): typeof o => { const g = <T,>(l: T[]) => f(l).slice(b * 6, b * 6 + 6); return [Math.max(...g(c)), Math.max(...g(ch)), r1(g(mm).reduce((q, w) => q + w, 0)), o[3]]; });
    return { ...dia, mm: r1(f(mm).reduce((q, w) => q + w, 0)), c: Math.max(...f(c)), p: choveu.has(j) ? 100 : Math.max(...f(ch)), pt };
  });
  return { ...p, a, d, h: { ...p.h, mm, c, p: ch } };
}

/** Cartão da cidade e mapa: só têm o total do dia. Entra o que já choveu hoje e o que está caindo agora. dia: posição de hoje; meiaNoite: começo do dia, em ms. */
export function pontoVisto(p: PontoMapa, s: Satelite | null, id: string, dia: number, meiaNoite: number, agora: number): PontoMapa {
  const x = s?.c[id], v = visto(s, id, agora); if (!s || !x || dia < 0 || dia >= p.mm.length) return p;
  const hoje = <T extends [number, ...number[]]>(l?: T[]) => (l ?? []).filter((q) => q[0] * 1000 >= meiaNoite && q[0] * 1000 <= agora);
  const mm = r1(hoje(x.c).reduce((t, q) => t + q[1] / 6, 0)), ra = hoje(x.h).reduce((t, q) => t + q[1], 0) >= 2;
  const a: PontoMapa['a'] = v?.c ? [p.a[0], v.c, p.a[2]] : v && limpo(v) && p.a[1] >= 80 ? [p.a[0], 3, p.a[2]] : p.a;
  if (mm < 0.2 && !ra && !v?.c) return a === p.a ? p : { ...p, a };
  const troca = (l: number[], n: number) => l.map((q, k) => (k === dia ? Math.max(q, n) : q));
  return { ...p, a, mm: troca(p.mm, mm), p: troca(p.p, 100), c: troca(p.c, Math.max(ra ? 95 : 61, v?.c ?? 0)), vivo: v?.c || undefined };
}
export const fraseVivo = (c: number) => (c >= 95 ? 'Temporal agora' : c === 65 ? 'Chuva forte agora' : 'Chovendo agora');

export type Chegando = { chance: number; /** Hora provável, em ms. */ em: number | null; /** Fim da janela da conta, em ms. */ ate: number; rumo: number };
/** Chuva que o satélite vê andando para a cidade. Em 9 dias conferidos, avisos com 40% ou mais acertaram 63 em cada 100. */
export function chegando(s: Satelite | null, id: number | string, agora: number): Chegando | null {
  const x = s?.vem?.[id], t = s?.vem_em ? Date.parse(s.vem_em) : 0, ate = t + 80 * MIN; if (!x || x[0] < 40 || agora - t > VALE_CHUVA || ate - agora < 10 * MIN) return null;
  // já está chovendo ou trovejando em cima da cidade: o aviso é outro
  if (visto(s, id, agora)?.c) return null;
  return { chance: x[0], em: x[1] ? t + x[1] * MIN : null, ate, rumo: x[2] };
}
const LADO = ['do norte', 'do nordeste', 'do leste', 'do sudeste', 'do sul', 'do sudoeste', 'do oeste', 'do noroeste'];
export function avisoChegando(g: Chegando | null, agora: number, fz = -10800): Aviso | null {
  if (!g) return null;
  const h = (t: number) => { const d = new Date(Math.round(t / (10 * MIN)) * 10 * MIN + fz * 1000).toISOString(); return `${d.slice(11, 13)}h${d.slice(14, 16)}`; };
  return { nivel: g.chance >= 70 ? 2 : 1, titulo: 'Chuva chegando', texto: `${g.chance}% de chance de chover até ${h(g.ate)}.${g.rumo >= 0 ? ` Ela vem ${LADO[Math.round(g.rumo / 45) % 8]}` : ' Ela está por perto'}${g.em === null ? '.' : g.em - agora < 10 * MIN ? ' e pode chegar a qualquer momento.' : ` e pode chegar por volta das ${h(g.em)}.`}` };
}

const RUMO = ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'];
/** O aviso do que está acontecendo. Vem antes dos avisos calculados pela previsão. */
export function avisoVisto(v: Visto | null): Aviso | null {
  if (!v) return null;
  const chove = v.mmh >= 1 ? ` Chuva estimada em ${num(v.mmh, 1)} mm por hora.` : '';
  if (v.c >= 95) return { nivel: 2, titulo: 'Temporal agora', texto: `${v.raios} raios a até 10 km em 10 minutos. O mais perto a cerca de ${Math.max(1, v.km)} km.${chove}` };
  if (v.c) return { nivel: v.c === 65 ? 2 : 1, titulo: fraseVivo(v.c), texto: chove.trim() };
  if (v.n30 >= 2) return { nivel: 2, titulo: 'Temporal por perto', texto: `Raios a ${v.km} km, na direção ${RUMO[Math.round(v.rumo / 45) % 8]}.` };
  if (v.perto >= 2.5) return { nivel: 1, titulo: 'Chuva por perto', texto: 'Há chuva a menos de 20 km da cidade.' };
  return null;
}
/** Junta a resposta nova: cidade pedida que voltou sem nada está limpa, e isso também é informação. */
export function junta(a: Satelite | null, b: Satelite, pedidas: string[]): Satelite {
  const fica = <T extends { c: string[] }>(l?: T[]) => (l ?? []).map((x) => ({ ...x, c: x.c.filter((i) => !pedidas.includes(i)) })).filter((x) => x.c.length);
  return { ...b, av: [...(b.av ?? []), ...fica(a?.av)], dc: [...(b.dc ?? []), ...fica(a?.dc)], c: { ...a?.c, ...Object.fromEntries(pedidas.map((i) => [i, b.c[i] ?? {}])) },
    vem: { ...(a?.vem_em === b.vem_em ? Object.fromEntries(Object.entries(a?.vem ?? {}).filter(([i]) => !pedidas.includes(i))) : {}), ...b.vem } };
}

/** Avisos do Inmet que valem agora ou começam nas próximas 24 horas, o mais grave primeiro. Repetido fica um só. fz: fuso da cidade, em segundos. */
export function avisosInmet(s: Satelite | null, id: number | string, agora: number, fz = -10800): (Aviso & { d: string })[] {
  if (!s?.av_em || agora - Date.parse(s.av_em) > 180 * MIN) return [];
  const vistos = new Set<string>(), dia = (t: number) => new Date(t + fz * 1000).toISOString().slice(0, 10);
  const quando = (t: number) => { const h = new Date(t + fz * 1000).toISOString(), hr = h.slice(11, 16).replace(':', 'h').replace(/h00$/, 'h'); return `${dia(t) === dia(agora) ? 'hoje' : dia(t) === dia(agora + 864e5) ? 'amanhã' : `${h.slice(8, 10)}/${h.slice(5, 7)}`} às ${hr}`; };
  return (s.av ?? []).filter((x) => x.c.includes(String(id)) && Date.parse(x.f) > agora && Date.parse(x.i) < agora + 864e5)
    .sort((a, b) => b.n - a.n || Date.parse(a.i) - Date.parse(b.i)).filter((x) => !vistos.has(x.d) && vistos.add(x.d))
    .map((x) => { const i = Date.parse(x.i), f = Date.parse(x.f); return { d: x.d, nivel: x.n >= 7 ? 2 : 1, titulo: `${x.d}: ${x.s.toLowerCase()}`, texto: `${x.r} ${i > agora ? `Vale de ${quando(i)} até ${quando(f)}.` : `Vale até ${quando(f)}.`}` }; });
}
/** Aviso calculado que repete um oficial não aparece. */
export const repetido = (titulo: string, oficiais: { d: string }[]) => oficiais.some((o) => (titulo === 'Ar seco' && /umidade/i.test(o.d)) || (titulo === 'Calor forte' && /calor/i.test(o.d)) || (titulo === 'Chuva volumosa' && /chuva/i.test(o.d)) || (titulo === 'Risco de temporal' && /tempestade/i.test(o.d)));

const PESO: Record<string, number> = { Extreme: 3, Severe: 2, Moderate: 1 };
/** Alertas da Defesa Civil em vigor na cidade, o mais grave primeiro. Leitura com mais de 30 minutos não vale. */
export function alertasDC(s: Satelite | null, id: number | string, agora: number): AlertaDC[] {
  if (!s?.dc_em || agora - Date.parse(s.dc_em) > 30 * MIN) return [];
  return (s.dc ?? []).filter((x) => x.c.includes(String(id)) && Date.parse(x.f) > agora).sort((a, b) => (PESO[b.s] ?? 0) - (PESO[a.s] ?? 0) || Date.parse(b.i) - Date.parse(a.i));
}
/** Só extremo e severo tomam a tela e apitam. */
export const apitaDC = (a: AlertaDC) => (PESO[a.s] ?? 0) >= 2;
