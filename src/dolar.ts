// Regras do dólar, sem rede: qual leitura vale e quando o mercado está aberto.
export type Dolar = { v: number; var: number | null; data: string; hora?: string; fonte: string; url: string; ptax: number; ptaxData: string };
const local = (t: number) => new Date(t - 108e5).toISOString(), bom = (v: unknown): v is number => typeof v === 'number' && v > 2 && v < 15;
/** Cotação do momento. Vale só em dia útil, das 9h às 18h de Brasília, e com leitura de menos de 1 hora: fora disso a fonte mostra oscilação sem pregão. */
export function leYahoo(j: any, agora: number): Partial<Dolar> | null {
  const r = j?.chart?.result?.[0], t = r?.meta?.regularMarketTime * 1000, v = r?.meta?.regularMarketPrice;
  if (!bom(v) || !(t <= agora + 3e5) || agora - t > 36e5) return null;
  const s = local(t), dia = new Date(s).getUTCDay(), h = +s.slice(11, 13);
  if (dia === 0 || dia === 6 || h < 9 || h >= 18 || FERIADO.has(s.slice(5, 10))) return null;
  const f: (number | null)[] = r.indicators?.quote?.[0]?.close ?? [], ant = (r.timestamp as number[]).map((x, k) => [new Date(x * 1000).toISOString().slice(0, 10), f[k]] as const).filter((x) => x[0] < s.slice(0, 10) && bom(x[1])).at(-1)?.[1];
  if (ant && Math.abs(v / ant - 1) > 0.08) return null;
  return { v: Math.round(v * 1e4) / 1e4, var: ant ? Math.round((v / ant - 1) * 1e4) / 100 : null, data: s.slice(0, 10), hora: s.slice(11, 16), fonte: 'Yahoo Finance', url: 'https://finance.yahoo.com/quote/BRL=X/' };
}
const FERIADO = new Set(['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25']);
export function lePtax(j: any) { const x = (j?.value ?? []).filter((y: any) => bom(y.cotacaoVenda)).at(-1); return x ? { ptax: x.cotacaoVenda as number, ptaxData: String(x.dataHoraCotacao).slice(0, 10) } : null; }
/** Fica a mais nova. No mesmo dia, fechamento (sem hora) vale mais que leitura com hora. A PTAX da primeira é mantida. */
export function escolheDolar(l: (Partial<Dolar> | null | undefined)[]): Dolar {
  const n = (d: Partial<Dolar>) => d.data + (d.hora || '99'), ok = l.filter((d): d is Partial<Dolar> => !!d && bom(d.v) && /^\d{4}-\d\d-\d\d$/.test(d.data ?? ''));
  const m = ok.reduce((a, b) => (n(b) > n(a) ? b : a)), base = ok[0] as Dolar;
  return { v: m.v!, var: m.var ?? null, data: m.data!, hora: m.hora || '', fonte: m.fonte ?? base.fonte, url: m.url ?? base.url, ptax: base.ptax, ptaxData: base.ptaxData };
}
