// Regras puras da aba Plantio: janela, dias secos, sinais de risco, falhas e segunda safra. Os testes conferem.
export type Janela = { regiao: string; vazio: [string | null, string | null]; ini: string; fim: string; firme: boolean; estado: 'aberta' | 'antes' | 'fechada'; dias: number };
export type Regra = (string | number | null)[];
const dia = (s: string) => Math.floor(Date.parse(s.slice(0, 10)) / 864e5);
export const soma = (s: string, n: number) => new Date((dia(s) + n) * 864e5).toISOString().slice(0, 10);
/** Janelas de semeadura de um estado, com quantos dias faltam para abrir ou fechar. */
export const janelas = (l: Regra[], uf: string, hoje: string): Janela[] => l.filter((x) => x[0] === uf && x[4] && x[5]).map((x) => {
  const ini = x[4] as string, fim = x[5] as string, h = dia(hoje), estado = h < dia(ini) ? 'antes' : h > dia(fim) ? 'fechada' : 'aberta';
  return { regiao: x[1] as string, vazio: [x[2] as string | null, x[3] as string | null], ini, fim, firme: x[6] === 1, estado, dias: estado === 'antes' ? dia(ini) - h : estado === 'aberta' ? dia(fim) - h : h - dia(fim) };
});

/** Leitura do chão da cidade. m: chuva diária de 30 dias atrás até o fim da previsão. */
export type Solo = { em: string; i: string; m: number[]; ts: number | null; tx: number | null; u1: number | null; u2: number | null };
export const Q_SOLO = '&daily=precipitation_sum&hourly=soil_temperature_6cm,soil_moisture_3_to_9cm,soil_moisture_9_to_27cm&past_days=30&forecast_days=15&timezone=auto';
export function leSolo(j: any, em: string): Solo {
  const d = j.daily, m = (d.precipitation_sum as (number | null)[]).map((x) => Math.round((x ?? 0) * 10) / 10), h = (n: string) => (j.hourly[n] as (number | null)[]).slice(720, 744).filter((x): x is number => x != null);
  const med = (v: number[], c: number) => (v.length > 11 ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * c) / c : null), t = h('soil_temperature_6cm');
  if (m.length < 40 || d.time.length !== m.length) throw new Error('solo incompleto');
  return { em, i: d.time[0], m, ts: med(t, 10), tx: t.length > 11 ? Math.round(Math.max(...t)) : null, u1: med(h('soil_moisture_3_to_9cm'), 1000), u2: med(h('soil_moisture_9_to_27cm'), 1000) };
}
/** Dia seco: menos de 3 mm, o critério usado em estudo de veranico da Embrapa. */
export const SECO = 3;
export function resumoSolo(s: Solo, hoje: string) {
  const k = Math.max(0, Math.min(s.m.length - 1, dia(hoje) - dia(s.i))), tot = (a: number, b: number) => Math.round(s.m.slice(Math.max(0, a), b).reduce((x, y) => x + y, 0));
  let atras = 0; while (k - 1 - atras >= 0 && s.m[k - 1 - atras] < SECO) atras++;
  let frente = 0; while (k + frente < s.m.length && s.m[k + frente] < SECO) frente++;
  return { k, p30: tot(k - 30, k), p7: tot(k - 7, k), f7: tot(k, k + 7), f15: tot(k, s.m.length), atras, frente, acaba: k + frente < s.m.length, semanas: [-28, -21, -14, -7, 0, 7].map((a) => [soma(s.i, k + a), tot(k + a, k + a + 7), a >= 0] as [string, number, boolean]) };
}
export type Sinal = { n: string; v: string; s: 'bom' | 'atencao' | 'risco' | 'sem'; por: string };
/** Quatro sinais para a semeadura da soja. Referências da Embrapa; os cortes intermediários são do aplicativo e isso é dito na tela. */
export function sinais(s: Solo | null, hoje: string, j: Janela | undefined, irrigado: boolean): Sinal[] {
  const r = s && resumoSolo(s, hoje), l: Sinal[] = [];
  if (r && s) {
    if (!irrigado) l.push({ n: 'Água acumulada', v: `${r.p30} mm em 30 dias`, s: r.p30 >= 80 ? 'bom' : r.p30 >= 50 ? 'atencao' : 'risco', por: 'Pesquisadores da Embrapa Cerrados indicam de 80 a 100 mm acumulados antes de semear.' });
    const seco = r.atras + r.frente;
    l.push({ n: 'Veranico', v: r.frente ? `${r.frente}${r.acaba ? '' : ' ou mais'} ${r.frente === 1 ? 'dia seco' : 'dias secos'} pela frente` : 'chuva a caminho', s: irrigado ? (r.frente >= 10 ? 'atencao' : 'bom') : r.frente >= 7 || seco >= 14 ? 'risco' : r.frente >= 4 || seco >= 10 ? 'atencao' : 'bom', por: irrigado ? 'No irrigado, o veranico pesa no gasto de água e energia.' : `Já são ${r.atras} dias secos seguidos até ontem. Dia seco tem menos de 3 mm.` });
    if (s.ts != null) l.push({ n: 'Calor no solo', v: `${s.ts.toLocaleString('pt-BR')} °C na média${s.tx != null ? `, pico de ${s.tx} °C` : ''}`, s: s.ts > 33 || s.ts < 18 ? 'risco' : s.ts > 30 || s.ts < 20 || (s.tx ?? 0) >= 40 ? 'atencao' : 'bom', por: 'A 6 cm de fundura. A Embrapa indica de 20 a 30 °C para a semente da soja, com 25 °C como ideal.' });
  } else l.push({ n: 'Chuva e solo', v: 'sem leitura agora', s: 'sem', por: 'A leitura desta cidade não chegou. Toque em Atualizar na tela inicial.' });
  l.push(!j ? { n: 'Prazo da soja', v: 'não confirmado', s: 'sem', por: 'Não achei o calendário deste estado em fonte confiável.' }
    : { n: 'Prazo da soja', v: j.estado === 'aberta' ? (j.dias ? `faltam ${j.dias} dias` : 'termina hoje') : j.estado === 'antes' ? `abre em ${j.dias} dias` : 'encerrado', s: j.estado !== 'aberta' ? 'risco' : j.dias <= 20 ? 'atencao' : 'bom', por: `Semeadura permitida de ${dm(j.ini)} a ${dm(j.fim)}.` });
  return l;
}
export const dm = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}`;
/** Falhas medidas na lavoura: plantas contadas contra sementes por metro. */
export function falhas(sementes: number, metros: number, plantas: number, espaco: number) {
  const esperado = sementes * metros; if (!(esperado > 0) || plantas < 0 || !(espaco > 0)) return null;
  const estande = Math.round((plantas / esperado) * 1000) / 10;
  return { estande, falha: Math.max(0, Math.round((100 - estande) * 10) / 10), porHa: Math.round((plantas / metros) * (10000 / (espaco / 100))) };
}
/** Colheita prevista e o que sobra até o fim da janela nacional do milho segunda safra. */
export function encaixe(semeia: string, ciclo: number, fimSegunda: string, folga = 7) {
  const colhe = soma(semeia, ciclo + folga), sobra = dia(fimSegunda) - dia(colhe);
  return { colhe, sobra, cabe: sobra >= 0 };
}
/** Cor do avanço do plantio: terra crua até lavoura fechada. */
export const corPlantio = (v: number | null | undefined) => v == null ? '#5C7391' : v < 20 ? '#C9743F' : v < 40 ? '#DB9A3C' : v < 60 ? '#E3C548' : v < 80 ? '#A9CC52' : v < 95 ? '#62B957' : '#2E9E5B';
export const FAIXAS_PLANTIO: [string, string][] = [['#C9743F', 'até 20%'], ['#DB9A3C', '20 a 40'], ['#E3C548', '40 a 60'], ['#A9CC52', '60 a 80'], ['#62B957', '80 a 95'], ['#2E9E5B', '95 ou mais'], ['#5C7391', 'sem número']];
/** As sete culturas do aplicativo: as cinco maiores do Oeste da Bahia e mais arroz e trigo, grandes no Brasil. k: posição na tabela de área do IBGE. */
export const SETE = [{ n: 'Soja', k: 0, c: /^Soja/ }, { n: 'Algodão', k: 2, c: /^Algod/ }, { n: 'Milho', k: 1, c: /^Milho/ }, { n: 'Feijão', k: 3, c: /^Feij/ }, { n: 'Sorgo', k: 4, c: /^Sorgo/ }, { n: 'Arroz', k: 5, c: /^Arroz/ }, { n: 'Trigo', k: 6, c: /^Trigo/ }];
/** O que os números do Niño querem dizer, em palavras. */
export function fase(a34: number, prob?: [string, number, number, number][]) {
  const f = Math.abs(a34), nome = a34 >= 0.5 ? 'El Niño' : a34 <= -0.5 ? 'La Niña' : 'Neutro', forca = f < 0.5 ? '' : f < 1 ? 'fraco' : f < 1.5 ? 'moderado' : f < 2 ? 'forte' : 'muito forte';
  const vira = prob?.find((x) => (nome === 'El Niño' ? x[3] < 50 : nome === 'La Niña' ? x[1] < 50 : x[2] < 50)), nina = nome === 'La Niña' ? undefined : prob?.find((x) => x[1] >= 50);
  return { nome, forca, vira: vira?.[0], nina: nina?.[0] };
}
const TRI: Record<string, string> = { DJF: 'dez a fev', JFM: 'jan a mar', FMA: 'fev a abr', MAM: 'mar a mai', AMJ: 'abr a jun', MJJ: 'mai a jul', JJA: 'jun a ago', JAS: 'jul a set', ASO: 'ago a out', SON: 'set a nov', OND: 'out a dez', NDJ: 'nov a jan' };
export const tri = (s: string) => TRI[s.slice(0, 3)] ?? s;
