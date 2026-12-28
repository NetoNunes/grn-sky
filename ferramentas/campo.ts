// Plantio da semana (Conab), El Niño (NOAA) e notícias dos últimos 7 dias, lidos na montagem do site. Sem inteligência artificial e sem custo.
// Escreve só public/dados/campo.json. O que falhar fica com a leitura mais nova entre o repositório e o site no ar.
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { junta, leConab, leEnso, leOeste, leProb, leRss, type Campo } from '../src/campo.ts';
const alvo = 'public/dados/campo.json', agora = Date.now(), em = new Date(agora).toISOString();
const busca = async (u: string, seg = 20) => { try { const r = await fetch(u, { headers: { 'user-agent': 'GRN-Sky/1.0' }, signal: AbortSignal.timeout(seg * 1000) }); if (r.ok) return r; console.log('recusou', r.status, u.slice(0, 90)); } catch (e) { console.log('falhou', u.slice(0, 90), (e as Error).message); } return null; };
const texto = async (u: string) => (await (await busca(u))?.text().catch(() => '')) ?? '';

/** Lê a primeira aba de uma planilha .xlsx sem biblioteca: é um zip com xml dentro. */
function planilha(b: Buffer): (string | number | null)[][] {
  const arq = new Map<string, string>(); let p = b.readUInt32LE(b.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1')) + 16);
  while (b.readUInt32LE(p) === 0x02014b50) {
    const tam = b.readUInt32LE(p + 20), n = b.readUInt16LE(p + 28), nome = b.toString('utf8', p + 46, p + 46 + n), o = b.readUInt32LE(p + 42);
    if (/sharedStrings|sheet1\.xml$/.test(nome)) { const i = o + 30 + b.readUInt16LE(o + 26) + b.readUInt16LE(o + 28), d = b.subarray(i, i + tam); arq.set(nome, (b.readUInt16LE(p + 10) ? inflateRawSync(d) : d).toString('utf8')); }
    p += 46 + n + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  const lim = (s: string) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'), tx = (arq.get('xl/sharedStrings.xml')?.match(/<si>[\s\S]*?<\/si>/g) ?? []).map((s) => lim((s.match(/<t[^>]*>([^<]*)<\/t>/g) ?? []).map((t) => t.replace(/<[^>]+>/g, '')).join('')));
  return (arq.get('xl/worksheets/sheet1.xml')!.match(/<row[\s\S]*?<\/row>/g) ?? []).map((r) => (r.match(/<c [^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) ?? []).map((c) => { const v = /<v>([^<]*)<\/v>/.exec(c)?.[1]; return v == null ? null : / t="s"/.test(c) ? tx[+v] : / t="str"/.test(c) ? lim(v) : +v; }));
}
async function conab(): Promise<Campo['conab'] | null> {
  const P = 'https://www.gov.br/conab/pt-br/atuacao/informacoes-agropecuarias/safras/progresso-de-safra', h = await texto(P);
  const sem = [...new Set([...h.matchAll(/acompanhamento-das-lavouras-\d\d-\d\d-a-(\d\d)-(\d\d)-(\d\d)/g)].map((m) => `${m[3]}${m[2]}${m[1]} ${m[0]}`))].sort().reverse().map((x) => x.split(' ')[1]);
  for (const s of sem.slice(0, 3)) {
    const u = /href="([^"]*plantio-e-colheita[^"]*)"/.exec(await texto(`${P}/${s}`))?.[1]?.replace(/\/view$/, ''); if (!u?.startsWith('https://www.gov.br/conab/')) continue;
    try { const c = leConab(planilha(Buffer.from(await (await busca(u, 30))!.arrayBuffer()))); if (c.length >= 3 && c.some((x) => x.n === 'Soja' || x.n.startsWith('Milho'))) return { url: `${P}/${s}`, data: c.map((x) => x.data).sort().at(-1)!, culturas: c }; } catch (e) { console.log('planilha', s, (e as Error).message); }
  }
  return null;
}
const CR = 'https://www.canalrural.com.br/', FEEDS: [string, string, RegExp][] = [
  ...['feed/', 'feed/?paged=2', 'feed/?paged=3', 'nacional/bahia/feed/', 'agricultura/soja/feed/', 'agricultura/feed/', 'previsao-do-tempo/feed/', '?s=oeste+da+bahia&feed=rss2', '?s=plantio&feed=rss2', '?s=el+nino&feed=rss2'].map((x): [string, string, RegExp] => ['Canal Rural', CR + x, /(^|\.)canalrural\.com\.br$/]),
  ['Notícias Agrícolas', 'https://www.noticiasagricolas.com.br/rss/', /(^|\.)noticiasagricolas\.com\.br$/], ['Safras & Mercado', 'https://safras.com.br/feed/', /(^|\.)safras\.com\.br$/], ['Safras & Mercado', 'https://safras.com.br/feed/?paged=2', /(^|\.)safras\.com\.br$/],
  ...['', '?paged=2', '?paged=3', '?paged=4', '?paged=5', '?paged=6', '?paged=7', '?paged=8'].map((x): [string, string, RegExp] => ['Portal Bahia Agrícola', 'https://portalbahiaagricola.com.br/feed/' + x, /(^|\.)portalbahiaagricola\.com\.br$/]), ['Abapa', 'https://abapa.com.br/feed/', /(^|\.)abapa\.com\.br$/],
  ['Aiba', 'https://aiba.org.br/feed/', /(^|\.)aiba\.org\.br$/], ['Agrofy News', 'https://news.agrofy.com.br/rss.xml', /(^|\.)agrofy\.com\.br$/], ['Agência Brasil', 'https://agenciabrasil.ebc.com.br/rss/economia/feed.xml', /(^|\.)ebc\.com\.br$/]];
const PRECO = 'https://portalbahiaagricola.com.br/cotacoes-aiba/', le = (s: string): Campo | null => { try { return JSON.parse(s); } catch { return null; } };
const repo = le((() => { try { return readFileSync(alvo, 'utf8'); } catch { return ''; } })());
const [ar, c, sst, oni, pb, pr, ...rss] = await Promise.all([texto('https://netonunes.github.io/grn-sky/dados/campo.json?' + agora).then(le), conab(), texto('https://www.cpc.ncep.noaa.gov/data/indices/wksst9120.for'), texto('https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt'), texto('https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso/roni/probabilities/'), texto(PRECO), ...FEEDS.map(([, u]) => texto(u))]);
const velhos = [repo, ar].filter((x): x is Campo => !!x?.conab?.culturas), novas = rss.flatMap((x, k) => leRss(x, FEEDS[k][0], agora, FEEDS[k][2]));
const melhor = <T,>(l: (T | null | undefined)[], d: (x: T) => string) => l.filter((x): x is T => !!x).sort((a, b) => d(b).localeCompare(d(a)))[0];
const f: Campo = {
  em, conab: melhor([c, ...velhos.map((x) => x.conab)], (x) => x.data), enso: melhor([sst && oni ? leEnso(sst, oni, em) : null, ...velhos.map((x) => x.enso)], (x) => x.semana + x.em),
  noticias: junta([...novas, ...velhos.flatMap((x) => x.noticias ?? [])], agora), lidas: novas.length ? em : melhor(velhos, (x) => x.lidas)?.lidas ?? em,
};
f.oeste = melhor([leOeste(pr, PRECO), ...velhos.map((x) => x.oeste)], (x) => x.data);
f.enso.prob = leProb(pb) ?? velhos.map((x) => x.enso.prob).find((x) => x);
if (!f.conab || !f.enso) throw new Error('sem plantio ou sem El Niño');
writeFileSync(alvo, JSON.stringify(f));
console.log('plantio', f.conab.data, f.conab.culturas.map((x) => `${x.n} ${x.br?.[0]}`).join(', '), '| Niño', f.enso.semana, f.enso.a34, '| preços', f.oeste?.data, f.oeste?.itens.length, '| notícias', novas.length, 'lidas,', f.noticias.length, 'no ar');
