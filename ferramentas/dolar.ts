// Lê o dólar na hora de montar o site e troca só o campo dolar de public/dados/agro.json. Sem inteligência artificial e sem custo.
// Se a fonte falhar ou o mercado estiver fechado, fica a leitura mais nova entre o repositório e o site no ar.
import { readFileSync, writeFileSync } from 'node:fs';
import { escolheDolar, leYahoo, lePtax, type Dolar } from '../src/dolar.ts';
const alvo = 'public/dados/agro.json', a = JSON.parse(readFileSync(alvo, 'utf8'));
const le = async (u: string) => { try { const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(15000) }); if (r.ok) return await r.json(); console.log('recusou', r.status, new URL(u).host); } catch (e) { console.log('falhou', new URL(u).host, (e as Error).message); } return null; };
const br = (d: number) => { const [y, m, x] = new Date(d).toISOString().slice(0, 10).split('-'); return `${m}-${x}-${y}`; };
const [ar, y, p] = await Promise.all([
  le('https://netonunes.github.io/grn-sky/dados/agro.json?' + Date.now()),
  le('https://query1.finance.yahoo.com/v8/finance/chart/BRL=X?interval=1d&range=5d'),
  le(`https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoDolarPeriodo(dataInicial=@dataInicial,dataFinalCotacao=@dataFinalCotacao)?@dataInicial='${br(Date.now() - 7 * 864e5)}'&@dataFinalCotacao='${br(Date.now())}'&$format=json`),
]);
const d: Dolar = escolheDolar([a.dolar, ar?.dolar, leYahoo(y, Date.now())]), t = lePtax(p);
for (const x of [ar?.dolar, t]) if (x?.ptaxData > d.ptaxData && x.ptax > 2 && x.ptax < 15) Object.assign(d, { ptax: x.ptax, ptaxData: x.ptaxData });
a.dolar = d; writeFileSync(alvo, JSON.stringify(a));
console.log('dólar', d.v, d.var, d.data, d.hora || 'fechamento', d.fonte, '| ptax', d.ptax, d.ptaxData);
