// Regras puras do plantio, das notícias e do El Niño. O servidor usa na montagem do site e os testes conferem.
export type Uf4 = [agora: number, semana: number | null, anoPassado: number | null, media5: number | null];
export type Cultura = { n: string; safra: string; data: string; br: Uf4 | null; uf: Record<string, Uf4>; colhe?: { br: Uf4 | null; uf: Record<string, Uf4> } };
export type Noticia = { t: string; u: string; f: string; d: string; r: string; k: string };
export type Enso = { em: string; semana: string; a34: number; t34: number; a12: number; tri: [rotulo: string, anomalia: number][]; /** Chance oficial por trimestre: La Niña, neutro, El Niño. */ prob?: [rotulo: string, nina: number, neutro: number, nino: number][] };
export type Campo = { em: string; conab: { url: string; data: string; culturas: Cultura[] }; enso: Enso; noticias: Noticia[]; lidas: string; oeste?: Oeste };
/** Preços do Oeste da Bahia: nome, unidade, valor e variação do dia. */
export type Oeste = { data: string; fonte: string; url: string; itens: [string, string, number, number | null][] };

const SIGLA: Record<string, string> = { Acre: 'AC', Alagoas: 'AL', Amapá: 'AP', Amazonas: 'AM', Bahia: 'BA', Ceará: 'CE', 'Distrito Federal': 'DF', 'Espírito Santo': 'ES', Goiás: 'GO', Maranhão: 'MA', 'Mato Grosso': 'MT', 'Mato Grosso do Sul': 'MS', 'Minas Gerais': 'MG', Pará: 'PA', Paraíba: 'PB', Paraná: 'PR', Pernambuco: 'PE', Piauí: 'PI', 'Rio de Janeiro': 'RJ', 'Rio Grande do Norte': 'RN', 'Rio Grande do Sul': 'RS', Rondônia: 'RO', Roraima: 'RR', 'Santa Catarina': 'SC', 'São Paulo': 'SP', Sergipe: 'SE', Tocantins: 'TO' };
const pct = (v: unknown): number | null => { const n = typeof v === 'number' ? v : v == null || v === '' ? NaN : +String(v).replace(',', '.'); return n >= 0 && n <= 1 ? Math.round(n * 1000) / 10 : null; };
const serial = (v: unknown) => (typeof v === 'number' && v > 40000 && v < 60000 ? new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10) : '');
/** Planilha semanal da Conab, já em linhas de células: um bloco por cultura, com semeadura e colheita. */
export function leConab(linhas: (string | number | null)[][]): Cultura[] {
  const l: Cultura[] = []; let c: Cultura | null = null, colhe = false, datas: string[] = [];
  for (const bruta of linhas) {
    const r = bruta.filter((x) => x != null && x !== ''), a = String(r[0] ?? '').trim(), t = /^(.+?)\s+-\s+Safra\s+([\d/]+)$/.exec(a);
    if (t) { c = { n: t[1], safra: t[2], data: '', br: null, uf: {} }; l.push(c); colhe = false; continue; }
    if (!c) continue;
    if (/^Semeadura/.test(a)) { colhe = false; continue; }
    if (/^Colheita/.test(a)) { colhe = true; c.colhe = { br: null, uf: {} }; continue; }
    const ds = r.map(serial).filter(Boolean); if (ds.length >= 3) { datas = ds; c.data = datas[2]; continue; }
    const v = r.slice(1).map(pct), alvo = colhe ? c.colhe! : c, q: Uf4 | null = r.length >= 4 && v[2] != null ? [v[2], v[1], v[0], v[3] ?? null] : null;
    if (!q) continue;
    if (SIGLA[a]) alvo.uf[SIGLA[a]] = q; else if (/^\d+ estados$/.test(a)) alvo.br = q;
  }
  return l.filter((x) => x.data && (x.br || x.colhe?.br));
}

/** Índices do Niño, da NOAA: a leitura da semana e as médias de três meses. */
export function leEnso(semanas: string, meses: string, em: string): Enso | null {
  const s = semanas.trim().split('\n').at(-1)!, m = /(\d{2})([A-Z]{3})(\d{4})/.exec(s), n = s.replace(/\d{2}[A-Z]{3}\d{4}/, '').match(/-?\d+\.\d/g)?.map(Number);
  const MM = 'JANFEBMARAPRMAYJUNJULAUGSEPOCTNOVDEC'.indexOf(m?.[2] ?? '?') / 3 + 1;
  const tri = meses.trim().split('\n').slice(1).map((x) => x.trim().split(/\s+/)).filter((x) => x.length === 4).map((x): [string, number] => [x[0] + ' ' + x[1], +x[3]]).slice(-12);
  if (!m || !n || n.length < 8 || MM < 1 || Math.abs(n[5]) > 6 || tri.length < 3 || tri.some((x) => !(Math.abs(x[1]) < 6))) return null;
  return { em, semana: `${m[3]}-${String(MM).padStart(2, '0')}-${m[1]}`, a12: n[1], t34: n[4], a34: n[5], tri };
}

/** Preços de referência da Aiba, da página do Portal Bahia Agrícola. Tabela quebrada ou preço absurdo não entra. */
export function leOeste(h: string, url: string): Oeste | null {
  const t = h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ''), d = /Refer[êe]ncia:\s*(\d\d)\/(\d\d)\/(\d{4})/.exec(t.replace(/<[^>]+>/g, ' ')), br = (x: string) => +x.replace(/[^\d,-]/g, '').replace(',', '.');
  const itens = (t.match(/<tr[\s\S]*?<\/tr>/g) ?? []).map((r) => (r.match(/<td[\s\S]*?<\/td>/g) ?? []).map(limpa)).filter((c) => c.length === 4 && /^R\$/.test(c[1])).map((c): Oeste['itens'][number] => [c[0], c[3], br(c[1]), /\d/.test(c[2]) ? br(c[2]) : null]);
  if (!d || itens.length < 5 || !/^Soja dispon/.test(itens[0][0]) || itens.some((x) => !(x[2] > 5 && x[2] < 20000)) || !(itens[0][2] > 60 && itens[0][2] < 400)) return null;
  return { data: `${d[3]}-${d[2]}-${d[1]}`, fonte: 'Aiba, pelo Portal Bahia Agrícola', url, itens };
}
/** Chances de La Niña, neutro e El Niño, da tabela oficial da NOAA. */
export function leProb(h: string): Enso['prob'] {
  const l = (h.match(/<tr[\s\S]*?<\/tr>/g) ?? []).map((r) => (r.match(/<t[dh][\s\S]*?<\/t[dh]>/g) ?? []).map((c) => c.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()))
    .filter((c) => c.length === 4 && /^[A-Z]{3} /.test(c[0])).map((c): [string, number, number, number] => [c[0].slice(0, 3), +c[1], +c[2], +c[3]]);
  return l.length >= 6 && l.every((x) => Math.abs(x[1] + x[2] + x[3] - 100) <= 2) ? l : undefined;
}

const limpa = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&(nbsp);/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const sem = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const LUGAR: [string, RegExp][] = [
  ['Oeste da Bahia', /oeste (da bahia|baiano)|cerrado baiano|barreiras|luis eduardo|sao desiderio|correntina|formosa do rio preto|riachao das neves|\baiba\b|\babapa\b/], ['Bahia', /\bbahia\b|baian/],
  ['Matopiba', /matopiba|tocantins|maranhao|piaui|\bbalsas\b/], ['Mato Grosso do Sul', /mato grosso do sul|\bms\b/], ['Mato Grosso', /mato grosso|\bmt\b|\bimea\b/], ['Goiás', /goias/], ['Minas Gerais', /minas gerais|\bmg\b/], ['São Paulo', /sao paulo/], ['Paraná', /\bparana\b/], ['Rio Grande do Sul', /rio grande do sul|gauch|\brs\b/], ['Santa Catarina', /santa catarina/], ['Pará', /\bno para\b|paragominas/], ['Rondônia', /rondonia/]];
const TEMA: [string, RegExp][] = [
  ['El Niño', /el nino|la nina|\benso\b/], ['Plantio', /plantio|semead|replant|zarc|vazio sanitario|estande|safrinha|segunda safra|2a safra/], ['Clima', /chuva|calor|quente|°c|temperatura|umidade|estiagem|seca\b|veranico|temporal|previsao do tempo|inmet|geada|granizo|onda de/],
  ['Safra', /safra|lavoura|colheita|producao|conab|produtividade|ferrugem|praga|lagarta/], ['Soja', /\bsoja\b/], ['Milho', /\bmilho\b/], ['Algodão', /algodao|\bpluma\b/], ['Mercado', /arroz|feijao|trigo|sorgo|cafe|boi gordo|fertilizante|adubo|defensivo|graos|agro|credito rural|plano safra|cepea|exportac/]];
const FORA = /horoscopo|processos? seletivos?|\bvagas?\b|inscricoes|seleciona |^boi gordo|agroindustria familiar|selo sanitario|argentin|colombia|indonesia|aeroporto|carne|loteria|mega-sena|futebol|receita de|trump|cuba|ibovespa|celebridade|carne suina|suino|frango|ovos|tilapia|pescado|cebola|leite|lactea|tecnoshow|industrial d|japao|coreia|bitcoin|petroleo|combustive|lula|bolsonaro|eleic|concurso|imposto de renda|\bpet\b|vinho|flores/;
/** Notícia só entra com título, endereço do próprio site e data dos últimos 7 dias. */
export function leRss(x: string, fonte: string, agora: number, dono: RegExp): Noticia[] {
  return (x.match(/<item[\s>][\s\S]*?<\/item>/g) ?? []).flatMap((i) => {
    const p = (k: string) => limpa(new RegExp(`<${k}[^>]*>([\\s\\S]*?)</${k}>`).exec(i)?.[1] ?? ''), t = p('title').slice(0, 170), u = p('link').replace(/\?utm_.*$/, ''), d = Date.parse(p('pubDate'));
    if (!t || !(d > agora - 7 * 864e5 && d < agora + 36e5) || !/^https:\/\//.test(u) || !dono.test(new URL(u).hostname)) return [];
    const s = sem(t), k = TEMA.find(([, r]) => r.test(s))?.[0]; if (!k || FORA.test(s)) return [];
    return [{ t, u, f: fonte, d: new Date(d).toISOString(), r: LUGAR.find(([, r]) => r.test(s))?.[0] ?? 'Brasil', k }];
  });
}
const PESO: Record<string, number> = { 'Oeste da Bahia': 72, Bahia: 48, Matopiba: 36 }, PT: Record<string, number> = { Plantio: 30, 'El Niño': 26, Clima: 14, Safra: 14, Soja: 8, Milho: 8, Algodão: 8 };
/** Junta as leituras, tira repetidas e põe na frente o que é da região, do plantio e mais novo. */
export function junta(l: Noticia[], agora: number, max = 40): Noticia[] {
  const v = new Map<string, Noticia>();
  for (const n of l) if (Date.parse(n.d) > agora - 7 * 864e5) { const k = sem(n.t).replace(/[^a-z0-9]+/g, ' ').split(' ').slice(0, 5).join(' '); if (!v.has(k)) v.set(k, n); }
  const nota = (n: Noticia) => (PESO[n.r] ?? 0) + (PT[n.k] ?? 0) - (agora - Date.parse(n.d)) / 144e5;
  // mercado puro não toma o lugar do plantio
  let mercado = 0;
  return [...v.values()].sort((a, b) => nota(b) - nota(a)).filter((n) => n.k !== 'Mercado' || PESO[n.r] || ++mercado <= 4).slice(0, max);
}
