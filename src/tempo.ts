// Regras de tempo do GRN Sky. Arquivo puro: roda no celular, na web e no Node (testes e fotografia dos dados).
export type Parte = [codigo: number, chance: number, mm: number, temp: number];
export type Votos = [chove: number, total: number, min: number, max: number];
export type Dia = {
  d: string; c: number; x: number; n: number; s: number; mm: number; p: number;
  v: number; r: number; vd: number; uv: number; ns: string; ps: string;
  ur: [number, number]; pt: Parte[]; vt: Votos | null;
};
export type Horas = { i: string; t: number[]; s: number[]; p: number[]; mm: number[]; c: number[]; v: number[]; u: number[]; uv: number[]; pr: number[] };
export type Previsao = {
  em: string;
  /** Segundos do fuso da cidade em relação ao horário mundial. */
  fz?: number;
  a: { h: string; t: number; s: number; u: number; c: number; d: number; mm: number; v: number; vd: number; r: number; pr: number; vis: number; o: number };
  h: Horas; d: Dia[];
};
/** Pedaço de até 7 dias. O último pode ser menor, para nunca passar do fim do período. */
export type Bloco = [ini: string, media: number, p90: number, dias: number];
export type Mes = { m: string; de: string; ate: string; media: number; p10: number; p90: number; dias: number; max: number; min: number };
export type Tendencia = { em: string; /** Preenchido quando a tendência vem do ponto mais próximo, não da própria cidade. */ de?: string; i: string; dp: number[]; dm: number[]; dx: number[]; bloco: Record<string, Bloco[]>; per: Record<string, [number, number, number]>; mes: Mes[] };
export type PontoMapa = { mm: number[]; p: number[]; c: number[]; x: number[]; n: number[]; a: [temp: number, codigo: number, dia: number]; /** Código do que o satélite vê agora, só quando chove ou cai raio. */ vivo?: number };
export type Mapa = { em: string; dias: string[]; pts: Record<string, PontoMapa> };

export const MODELOS = ['ecmwf_ifs025', 'icon_seamless', 'gfs_seamless', 'gem_seamless', 'ukmo_seamless'] as const;
const n0 = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const r0 = (v: unknown) => Math.round(n0(v));
const r1 = (v: unknown) => Math.round(n0(v) * 10) / 10;
const fatia = (v: any[] | undefined, a: number, b: number) => (v ?? []).slice(a, b);
const soma = (v: any[]) => v.reduce((s: number, x) => s + n0(x), 0);

export const DIARIO = 'weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant,uv_index_max,sunrise,sunset';
export const HORARIO = 'temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,apparent_temperature,uv_index,pressure_msl';
export const AGORA = 'temperature_2m,apparent_temperature,relative_humidity_2m,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,visibility,dew_point_2m';
export const Q = {
  previsao: `&current=${AGORA}&hourly=${HORARIO}&daily=${DIARIO}&forecast_days=15&timezone=auto`,
  agora: '&current=temperature_2m,weather_code,is_day&timezone=auto',
  modelos: `&daily=precipitation_sum&models=${MODELOS.join(',')}&forecast_days=15&timezone=auto`,
  tendencia: '&daily=precipitation_sum,temperature_2m_max,temperature_2m_min&forecast_days=91&timezone=auto',
  mapa: '&current=temperature_2m,weather_code,is_day&daily=precipitation_sum,precipitation_probability_max,weather_code,temperature_2m_max,temperature_2m_min&forecast_days=15&timezone=America%2FBahia',
};

/** O pior tempo do período manda no desenho: temporal vence chuva, que vence nuvem. */
const piorCodigo = (v: any[]) => v.reduce((a: number, b) => Math.max(a, n0(b)), 0);

export function lePrevisao(j: any, m: any | null, em: string): Previsao {
  const { current: c, hourly: h, daily: d } = j;
  const dias: Dia[] = d.time.map((dt: string, k: number) => {
    const a = k * 24, um = fatia(h.relative_humidity_2m, a, a + 24).filter((x) => x != null);
    const pt = [0, 6, 12, 18].map((o): Parte => {
      const f = (n: string) => fatia(h[n], a + o, a + o + 6).filter((x) => x != null);
      const t = f('temperature_2m');
      return [piorCodigo(f('weather_code')), r0(Math.max(0, ...f('precipitation_probability'))), r1(soma(f('precipitation'))), t.length ? r0(soma(t) / t.length) : 0];
    });
    const votos = m ? MODELOS.map((x) => m.daily?.['precipitation_sum_' + x]?.[k]).filter((x) => typeof x === 'number') as number[] : [];
    return {
      d: dt, c: n0(d.weather_code[k]), x: r0(d.temperature_2m_max[k]), n: r0(d.temperature_2m_min[k]), s: r0(d.apparent_temperature_max[k]),
      mm: r1(d.precipitation_sum[k]), p: r0(d.precipitation_probability_max[k]), v: r0(d.wind_speed_10m_max[k]), r: r0(d.wind_gusts_10m_max[k]),
      vd: r0(d.wind_direction_10m_dominant[k]), uv: r0(d.uv_index_max?.[k]), ns: String(d.sunrise?.[k] ?? '').slice(11, 16), ps: String(d.sunset?.[k] ?? '').slice(11, 16),
      ur: um.length ? [r0(Math.min(...um)), r0(Math.max(...um))] : [0, 0], pt,
      vt: votos.length > 1 ? [votos.filter((x) => x >= 1).length, votos.length, r1(Math.min(...votos)), r1(Math.max(...votos))] : null,
    };
  }).filter((_: Dia, k: number) => d.temperature_2m_max[k] != null && d.precipitation_sum[k] != null);
  const H = (n: string, f = r0) => fatia(h[n], 0, 360).map(f);
  return {
    em, fz: n0(j.utc_offset_seconds),
    a: { h: c.time, t: r0(c.temperature_2m), s: r0(c.apparent_temperature), u: r0(c.relative_humidity_2m), c: n0(c.weather_code), d: n0(c.is_day), mm: r1(c.precipitation), v: r0(c.wind_speed_10m), vd: r0(c.wind_direction_10m), r: r0(c.wind_gusts_10m), pr: r0(c.pressure_msl), vis: r0(n0(c.visibility) / 1000), o: r0(c.dew_point_2m) },
    h: { i: h.time[0], t: H('temperature_2m'), s: H('apparent_temperature'), uv: H('uv_index'), pr: H('pressure_msl'), p: H('precipitation_probability'), mm: H('precipitation', r1), c: H('weather_code', n0), v: H('wind_speed_10m'), u: H('relative_humidity_2m') },
    d: dias,
  };
}

const quantil = (v: number[], q: number) => { const s = [...v].sort((a, b) => a - b), i = (s.length - 1) * q, b = Math.floor(i); return s[b] + (s[Math.min(b + 1, s.length - 1)] - s[b]) * (i - b); };
const media = (v: number[]) => (v.length ? soma(v) / v.length : 0);

/** 51 cenários do modelo europeu viram faixa provável (P10 a P90), nunca um número seco por dia. */
export function leTendencia(j: any, em: string): Tendencia {
  const d = j.daily, t: string[] = d.time;
  const mem = (n: string) => Object.keys(d).filter((k) => k === n || k.startsWith(n + '_member')).map((k) => d[k] as (number | null)[]);
  const ch = mem('precipitation_sum'), mx = mem('temperature_2m_max'), mn = mem('temperature_2m_min');
  const fim = t.findLastIndex((_, k) => ch.some((m) => m[k] != null)) + 1;
  const tot = (a: number, b: number) => ch.map((m) => soma(m.slice(a, b)));
  const faixa = (a: number, b: number): [number, number, number] => { const v = tot(a, b); return [r0(media(v)), r0(quantil(v, 0.1)), r0(quantil(v, 0.9))]; };
  const tmed = (v: (number | null)[][], a: number, b: number) => r0(media(v.flatMap((m) => m.slice(a, b).filter((x): x is number => x != null))));
  const bruto = t.slice(0, fim).map((_, k) => (100 * ch.filter((m) => n0(m[k]) >= 1).length) / ch.length);
  // o total do período é a soma das barras que aparecem na tela
  const bloco: Tendencia['bloco'] = {};
  const parte = (n: string, a: number, b: number) => { bloco[n] = []; for (let k = a; k < b; k += 7) { const e = Math.min(k + 7, b), f = faixa(k, e); bloco[n].push([t[k], f[0], f[2], e - k]); } return bloco[n].reduce((s, x) => s + x[1], 0); };
  const mes: Mes[] = [...new Set(t.slice(0, fim).map((x) => x.slice(0, 7)))].map((m) => {
    const a = t.findIndex((x) => x.startsWith(m)), b = Math.min(fim, t.findLastIndex((x) => x.startsWith(m)) + 1), f = faixa(a, b);
    return { m, de: t[a], ate: t[b - 1], media: parte(m, a, b), p10: f[1], p90: f[2], dias: r0(media(ch.map((c) => c.slice(a, b).filter((x) => n0(x) >= 1).length))), max: tmed(mx, a, b), min: tmed(mn, a, b) };
  });
  const per: Tendencia['per'] = {};
  for (const n of [30, 60, 90]) if (fim >= n) { const f = faixa(0, n); per[n] = [parte(String(n), 0, n), f[1], f[2]]; }
  // a chance por dia é alisada em 7 dias: a tendência não sabe o dia exato
  const dp = bruto.map((_, k) => r0(media(bruto.slice(Math.max(0, k - 3), k + 4))));
  // média e cenário chuvoso (1 em cada 10) de cada dia
  const dm = bruto.map((_, k) => r1(media(ch.map((m) => n0(m[k]))))), dx = bruto.map((_, k) => r1(quantil(ch.map((m) => n0(m[k])), 0.9)));
  return { em, i: t[0], dp, dm, dx, bloco, per, mes };
}

export type DiaChuva = { d: string; mm: number; p: number; max?: number; prev?: Dia };
export type SemanaChuva = { ini: string; fim: string; v: number; max: number; dias: DiaChuva[] };
const maisDias = (s: string, n: number) => new Date(Date.parse(s) + n * 864e5).toISOString().slice(0, 10);
/** Junta as duas fontes: onde há previsão do dia, ela manda; depois dela, a média dos cenários.
 *  Assim o mesmo dia tem o mesmo número em toda a tela. A folga até o cenário chuvoso vem da tendência. */
export function compoe(t: Tendencia, prev: Dia[], per: string): { v: number; min: number; max: number; sem: SemanaChuva[] } | null {
  const bl = t.bloco[per], f = t.per[per] ?? (() => { const m = t.mes.find((x) => x.m === per); return m && [m.media, m.p10, m.p90]; })();
  if (!bl || !f) return null;
  const de = new Map(prev.map((d) => [d.d, d]));
  const sem = bl.map(([ini, media, p90, n]): SemanaChuva => {
    const dias = Array.from({ length: n }, (_, k): DiaChuva => { const d = maisDias(ini, k), x = de.get(d), j = Math.round((Date.parse(d) - Date.parse(t.i)) / 864e5); return x ? { d, mm: x.mm, p: x.p, prev: x } : { d, mm: t.dm[j], p: t.dp[j], max: t.dx[j] }; });
    const v = Math.round(dias.reduce((s, x) => s + x.mm, 0));
    return { ini, fim: maisDias(ini, n - 1), v, max: v + Math.max(0, p90 - media), dias };
  });
  const v = sem.reduce((s, x) => s + x.v, 0);
  return { v, min: Math.max(0, v - Math.max(0, f[0] - f[1])), max: v + Math.max(0, f[2] - f[0]), sem };
}

/** Todos os dias que o app conhece: previsão enquanto existe, tendência depois, até 90 dias. */
export function todosDias(prev: Dia[], t: Tendencia | null): DiaChuva[] {
  const o: DiaChuva[] = prev.map((x) => ({ d: x.d, mm: x.mm, p: x.p, prev: x })), fim = prev.at(-1)?.d ?? '';
  if (t) for (let j = 0; j < Math.min(91, t.dm.length); j++) { const d = maisDias(t.i, j); if (d > fim) o.push({ d, mm: t.dm[j], p: t.dp[j], max: t.dx[j] }); }
  return o;
}

export function leMapa(l: any[], ids: string[], em: string): Mapa {
  const pts: Mapa['pts'] = {};
  l.forEach((j, k) => { const d = j.daily; pts[ids[k]] = { mm: d.precipitation_sum.map(r1), p: d.precipitation_probability_max.map(r0), c: d.weather_code.map(n0), x: d.temperature_2m_max.map(r0), n: d.temperature_2m_min.map(r0), a: [r0(j.current.temperature_2m), n0(j.current.weather_code), n0(j.current.is_day)] }; });
  return { em, dias: l[0].daily.time, pts };
}

/* ---------- textos ---------- */
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dma = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
export const SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export const diaSem = (s: string) => new Date(s + 'T12:00:00').getDay();
export const nomeMes = (m: string) => MES[+m.slice(5, 7) - 1];
export const num = (v: number, c = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
export const mmTxt = (v: number) => (v > 0 && v < 10 ? num(v, 1) : num(Math.round(v))) + ' mm';
export const vento = (g: number) => ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(g / 45) % 8];
export const quando = (s: string) => { const d = new Date(s); return `${dma(iso(d))} às ${String(d.getHours()).padStart(2, '0')}h${String(d.getMinutes()).padStart(2, '0')}`; };

export type Tipo = 'sol' | 'parcial' | 'nublado' | 'nevoa' | 'garoa' | 'chuva' | 'forte' | 'temporal';
export const tipo = (c: number): Tipo => (c >= 95 ? 'temporal' : c === 65 || c === 82 ? 'forte' : c >= 61 ? 'chuva' : c >= 51 ? 'garoa' : c >= 45 ? 'nevoa' : c === 3 ? 'nublado' : c === 2 ? 'parcial' : 'sol');
export const frase: Record<Tipo, string> = { sol: 'Céu limpo', parcial: 'Sol entre nuvens', nublado: 'Céu nublado', nevoa: 'Névoa', garoa: 'Garoa', chuva: 'Chuva', forte: 'Chuva forte', temporal: 'Temporal com raios' };

/** Escala única de chuva do app: mapa, barras e calendário usam as mesmas cores. */
export const FAIXAS: [ate: number, cor: string, nome: string][] = [[1, '#E8C874', 'Seco'], [5, '#8ED8F8', 'até 5'], [10, '#3FA9F5', '5 a 10'], [20, '#1C6FE8', '10 a 20'], [40, '#5A3BE0', '20 a 40'], [Infinity, '#C22BD0', 'mais de 40']];
export const corMm = (mm: number) => FAIXAS.find((f) => mm < f[0])![1];

/** Pulverizar: vento de 3 a 10 km/h, até 30 °C, umidade acima de 55% e sem chuva na hora. */
export const podePulverizar = (h: Horas, k: number) => h.v[k] >= 3 && h.v[k] <= 10 && h.t[k] <= 30 && h.u[k] >= 55 && h.mm[k] < 0.1 && h.p[k] < 40;
export function janelas(h: Horas, a: number, b: number): [number, number][] {
  const out: [number, number][] = [];
  for (let k = a; k < b; k++) if (podePulverizar(h, k)) { const u = out.at(-1); if (u && u[1] === k) u[1] = k + 1; else out.push([k, k + 1]); }
  return out.filter(([x, y]) => y - x >= 2);
}
/** Posição da hora atual dentro das horas guardadas. */
export const indiceHora = (h: Horas, agora: Date) => Math.floor((agora.getTime() - new Date(h.i).getTime()) / 36e5);
export const conselho = (mm7: number) => mm7 < 15 ? 'Semana seca: boa para máquina, obra e entrega. Fraca para plantar no sequeiro.' : mm7 < 50 ? 'Umidade ajuda a lavoura. Confira a estrada de terra antes de sair.' : 'Muita chuva na semana. Estrada de terra pode atrasar o transporte.';
export const chave = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();

/* ---------- avisos calculados pela previsão (não são alertas oficiais) ---------- */
export type Aviso = { nivel: 1 | 2; titulo: string; texto: string };
export function avisos(dias: Dia[]): Aviso[] {
  const o: Aviso[] = [], p = dias.slice(0, 3), nome = (d: Dia, k: number) => (k === 0 ? 'hoje' : k === 1 ? 'amanhã' : `em ${dma(d.d)}`);
  const acha = (f: (d: Dia) => boolean) => { const k = p.findIndex(f); return k < 0 ? null : ([p[k], nome(p[k], k)] as const); };
  const ch = acha((d) => d.mm >= 40), tp = acha((d) => d.c >= 95 && d.p >= 50), rj = acha((d) => d.r >= 60), ca = acha((d) => d.x >= 37), um = acha((d) => d.ur[0] > 0 && d.ur[0] <= 25);
  if (ch) o.push({ nivel: 2, titulo: 'Chuva volumosa', texto: `${mmTxt(ch[0].mm)} previstos ${ch[1]}. Atenção a alagamento e estrada de terra.` });
  if (tp) o.push({ nivel: 2, titulo: 'Risco de temporal', texto: `Raios e pancadas fortes ${tp[1]}, com ${tp[0].p}% de chance de chuva.` });
  if (rj) o.push({ nivel: 2, titulo: 'Rajadas fortes', texto: `Vento de até ${rj[0].r} km/h ${rj[1]}.` });
  if (ca) o.push({ nivel: 1, titulo: 'Calor forte', texto: `Máxima de ${ca[0].x} °C ${ca[1]}, com sensação de ${ca[0].s} °C.` });
  if (um) o.push({ nivel: 1, titulo: 'Ar seco', texto: `Umidade cai a ${um[0].ur[0]}% ${um[1]}. Beba água e cuidado com fogo.` });
  return o;
}
/** O relógio da cidade: no Acre, no Amazonas ou em Mato Grosso a hora não é a do celular. */
export const agoraEm = (fz: number | undefined, d = new Date()) => (fz == null ? d : new Date(d.getTime() + fz * 1000 + d.getTimezoneOffset() * 6e4));

/* ---------- formato curto: uma letra por hora, para caber o Brasil inteiro na prévia ---------- */
const SERIES = ['t', 's', 'p', 'mm', 'c', 'v', 'u', 'uv', 'pr'] as const;
const DESVIO: Record<string, [soma: number, vezes: number]> = { t: [30, 1], s: [30, 1], mm: [0, 10], pr: [-900, 1] };
const letra = (n: number) => { let c = 48 + Math.max(0, n); if (c >= 92) c++; if (c >= 127) c += 34; return String.fromCharCode(c); };
const valor = (s: string, k: number) => { let c = s.charCodeAt(k); if (c >= 161) c -= 34; if (c > 92) c--; return c - 48; };
export type Curta = [em: string, fz: number, a: Previsao['a'], ini: string, horas: string[], dias: any[][]];
export const aperta = (v: Previsao): Curta => [v.em, v.fz ?? -10800, v.a, v.h.i, SERIES.map((n) => { const [o, m] = DESVIO[n] ?? [0, 1]; return v.h[n].map((x) => letra(Math.round(x * m) + o)).join(''); }),
  v.d.map((d) => [d.d, d.c, d.x, d.n, d.s, d.mm, d.p, d.v, d.r, d.vd, d.uv, d.ns, d.ps, d.ur, d.pt, d.vt])];
export const solta = ([em, fz, a, i, h, d]: Curta): Previsao => ({ em, fz, a,
  h: { i, ...Object.fromEntries(SERIES.map((n, k) => { const [o, m] = DESVIO[n] ?? [0, 1]; return [n, Array.from({ length: h[k].length }, (_, j) => (valor(h[k], j) - o) / m)]; })) } as Horas,
  d: d.map(([d, c, x, n, s, mm, p, v, r, vd, uv, ns, ps, ur, pt, vt]) => ({ d, c, x, n, s, mm, p, v, r, vd, uv, ns, ps, ur, pt, vt })) });
/** O ponto mais próximo de um lugar e a distância em km. */
export function perto<T extends { la: number; lo: number }>(l: T[], la: number, lo: number): [T, number] {
  const km = (q: T) => 111.2 * Math.hypot(q.la - la, (q.lo - lo) * Math.cos((la * Math.PI) / 180)), v = l.map(km), k = v.indexOf(Math.min(...v));
  return [l[k], Math.round(v[k])];
}

/** Fase da lua: 0 nova, 0,5 cheia. */
export const faseLua = (d: Date) => { const f = ((d.getTime() / 864e5 - 10962.76) / 29.530588853) % 1; return f < 0 ? f + 1 : f; };
export const nomeLua = (f: number) => ['Nova', 'Crescente', 'Quarto crescente', 'Crescente gibosa', 'Cheia', 'Minguante gibosa', 'Quarto minguante', 'Minguante'][Math.round(f * 8) % 8];
export const nivelUv = (v: number) => (v <= 2 ? 'Baixo' : v <= 5 ? 'Moderado' : v <= 7 ? 'Alto' : v <= 10 ? 'Muito alto' : 'Extremo');

/** Cidade adicionada pela pessoa: o cartão dela sai da previsão completa. */
export const pontoDe = (v: Previsao): PontoMapa => ({ mm: v.d.map((d) => d.mm), p: v.d.map((d) => d.p), c: v.d.map((d) => d.c), x: v.d.map((d) => d.x), n: v.d.map((d) => d.n), a: [v.a.t, v.a.c, v.a.d] });
/** Se a leitura passou de 90 minutos, o "agora" vem da previsão da hora, não da leitura velha. */
export function agoraDe(v: Previsao, agora: Date): Previsao['a'] {
  const k = indiceHora(v.h, agora);
  if (k < 0 || k >= v.h.t.length || agora.getTime() - new Date(v.a.h).getTime() < 54e5) return v.a;
  const hh = agora.getHours() * 60 + agora.getMinutes(), d = v.d[Math.floor(k / 24)], min = (s: string) => +s.slice(0, 2) * 60 + +s.slice(3);
  return { ...v.a, t: v.h.t[k], s: v.h.s[k], u: v.h.u[k], c: v.h.c[k], mm: v.h.mm[k], v: v.h.v[k], pr: v.h.pr[k], d: d ? +(hh >= min(d.ns) && hh < min(d.ps)) : v.a.d };
}
export const desdeHoje = <T,>(l: T[], data: (x: T) => string, hoje: string) => { const f = l.filter((x) => data(x) >= hoje); return f.length ? f : l; };
