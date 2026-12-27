import lista from './dados/municipios.json';
import pontos from './dados/pontos.json';
import { chave } from './tempo';
export type Cidade = { id: number; nome: string; uf: string; la: number; lo: number };
export const MUN: Cidade[] = (lista as [number, string, string, number, number][]).map(([id, nome, uf, la, lo]) => ({ id, nome, uf, la, lo }));
const porId = new Map(MUN.map((c) => [c.id, c]));
export const cidade = (id: number) => porId.get(id);
const F: Record<string, number[]> = {
  BA: [2919553, 2903201, 2928901, 2911105, 2909307, 2926202, 2917359, 2908101, 2928109, 2903904],
  MA: [2101400, 2112001, 2100501, 2109502, 2102804, 2100055, 2105302, 2111607, 2109700, 2106102],
  TO: [1721000, 1718204, 1703842, 1709500, 1702109, 1716505, 1712702, 1707009, 1709302, 1708205],
  PI: [2211209, 2201150, 2208908, 2201903, 2209203, 2204402, 2202901, 2206605, 2210631, 2203230],
  GO: [5218300],
};
export const ESTADOS: Record<string, string> = { BA: 'Bahia', MA: 'Maranhão', TO: 'Tocantins', PI: 'Piauí', GO: 'Goiás', AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe' };
export const MATOPIBA = ['MA', 'TO', 'PI', 'BA'];
export const FIXAS: Record<string, Cidade[]> = Object.fromEntries(Object.entries(F).map(([u, v]) => [u, v.map((i) => porId.get(i)!)]));
export const TODAS_FIXAS = Object.values(FIXAS).flat();
export const LEM = 2919553;
/** Pontos de leitura fora do Matopiba: capitais, polos do agro e o que faltava para cobrir o Brasil. */
export const PONTOS = (pontos as number[]).map((i) => porId.get(i)!).filter((c) => !TODAS_FIXAS.includes(c));
/** Onde o mapa 3D abre para esta cidade. */
export const focoDe = (c: Cidade) => (MATOPIBA.includes(c.uf) || TODAS_FIXAS.includes(c) ? 'MATOPIBA' : c.uf);
let idx: [string, Cidade][] | null = null;
export function busca(t: string, max = 8): Cidade[] {
  let q = chave(t); if (q.length < 2) return [];
  if (q === 'lem') q = 'luis eduardo magalhaes';
  idx ??= MUN.map((c) => [chave(c.nome), c]);
  const m = q.match(/^(.+) ([a-z]{2})$/), uf = m && ESTADOS_BR.has(m[2].toUpperCase()) ? m[2].toUpperCase() : '';
  const nota = (n: string, c: Cidade) => { const s = uf && c.uf === uf && n.startsWith(m![1]) ? 0 : n === q ? 1 : n.startsWith(q) ? 2 : n.includes(' ' + q) ? 3 : 9; return s === 9 ? 99 : s * 2 + (c.uf in F ? 0 : 1); };
  return idx.map(([n, c]) => [nota(n, c), c] as const).filter((x) => x[0] < 99).sort((a, b) => a[0] - b[0]).slice(0, max).map((x) => x[1]);
}
const ESTADOS_BR = new Set(MUN.map((c) => c.uf));
