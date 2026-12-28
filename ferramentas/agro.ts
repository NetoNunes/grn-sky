// Junta as leituras de preço, bolsa e dólar em public/dados/agro.json. Nunca troca um dado por outro mais antigo.
// node ferramentas/agro.ts pasta-com-arquivos   (dolar, mercado, precos e, se houver, plantio.json)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const pasta = process.argv[2], alvo = 'public/dados/agro.json', a = JSON.parse(readFileSync(alvo, 'utf8')), antes = JSON.stringify(a), nota: string[] = [];
const le = (n: string): any => { const f = readdirSync(pasta).find((x) => x.startsWith(n)); if (!f) return null; for (const l of readFileSync(pasta + '/' + f, 'utf8').split('\n')) { try { const j = JSON.parse(l); if (j?.data && (j.id || j.path)) return j.data; } catch { /* linha que não é documento */ } } return null; };
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v), dia = (s: unknown) => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s), dif = (v: unknown) => (num(v) ? v : null), web = (u: unknown, x: string) => (typeof u === 'string' && u.startsWith('https://') ? u : x);
const hoje = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10), novo = (d: string, x: string) => dia(d) && d >= x && d <= hoje;

const d = le('dolar');
if (d && num(d.v) && d.v > 2 && d.v < 15 && novo(d.data, a.dolar.data)) { Object.assign(a.dolar, { v: d.v, var: dif(d.var), data: d.data, hora: !d.situacao && /^\d\d:\d\d$/.test(d.hora) ? d.hora : '', fonte: d.fonte ?? a.dolar.fonte, url: web(d.url, a.dolar.url) }); const pd = d.ptax_data ?? d.ptaxData; if (num(d.ptax) && dia(pd)) Object.assign(a.dolar, { ptax: d.ptax, ptaxData: pd }); nota.push('dólar ' + d.data); }
const m = le('mercado');
if (m && Array.isArray(m.itens)) {
  const v = new Map<string, any[]>(a.bolsas.itens.map((x: any[]) => [x.slice(0, 3).join('|'), x]));
  const l = m.itens.filter((x: any) => x.p && x.bolsa && num(x.v) && x.v > 0 && dia(x.data) && x.data <= hoje).map((x: any) => { const k = [x.p, x.bolsa, x.venc].join('|'), g = v.get(k); return g && g[7] > x.data ? g : [x.p, x.bolsa, x.venc, x.moeda, x.un, x.v, dif(x.var), x.data]; });
  if (l.length >= 4) { a.bolsas.itens = l; a.bolsas.aviso = typeof m.aviso === 'string' ? m.aviso : ''; nota.push('bolsas ' + l.length); }
}
const p = le('precos');
if (p && Array.isArray(p.itens) && novo(p.data, a.oeste.data)) { const l = p.itens.filter((x: any) => x.p && num(x.v) && x.v > 0).map((x: any) => [x.p, x.un, x.v, dif(x.var) ?? 0]); const k = l.findIndex((x: any[]) => x[0] === 'Soja disponível'); if (k >= 0) { l.unshift(...l.splice(k, 1)); Object.assign(a.oeste, { itens: l, data: p.data, fonte: p.fonte ?? a.oeste.fonte, url: web(p.url, a.oeste.url) }); nota.push('preços ' + p.data); } }
// plantio.json: mesmo formato de agro.json, só quando saiu boletim mais novo
try {
  const q = JSON.parse(readFileSync(pasta + '/plantio.json', 'utf8')), pc = (x: unknown) => num(x) && x >= 0 && x <= 100;
  const ok = novo(q.data, a.plantio.data) && web(q.url, '') && Array.isArray(q.culturas) && q.culturas[0]?.n === 'Soja' && pc(q.culturas[0].uf?.BA?.[0]) && q.culturas.every((c: any) => pc(c.br) && ['BA', 'MA', 'TO', 'PI'].every((u) => c.uf[u] == null || (pc(c.uf[u][0]) && (c.uf[u][1] == null || pc(c.uf[u][1])))));
  if (ok) { a.plantio = { data: q.data, fonte: q.fonte, url: q.url, culturas: q.culturas }; nota.push('plantio ' + q.data); } else console.log('plantio.json recusado: confira data, link e números');
} catch { /* sem boletim novo */ }
a.em = new Date().toISOString();
const t = JSON.stringify(a); writeFileSync(alvo, t); writeFileSync('src/dados/agro.json', t);
console.log(nota.length ? 'lido: ' + nota.join(', ') : 'nenhuma leitura aceita'); console.log('soja', a.oeste.itens[0][2], a.oeste.data, '| plantio', a.plantio.data, '| mudou valor:', antes.replace(/"em":"[^"]+"/, '') !== t.replace(/"em":"[^"]+"/, ''));
