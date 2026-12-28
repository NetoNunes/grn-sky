// Projeção e enquadramento de cada estado, usados pelos dois mapas 3D.
import estados from './dados/estados.json';
export const ALVO = ['MA', 'TO', 'PI', 'BA'], CX = -45.5, CY = -10;
export const X = (lo: number) => lo - CX, Z = (la: number) => CY - la;
/* área de cada foco: oeste, leste, sul, norte e folga. A câmera se afasta até caber no espaço livre da tela. */
export const FOCO: Record<string, [number, number, number, number, number]> = { MATOPIBA: [-50.8, -37.6, -18.4, -1, 0.84], BRASIL: [-74, -34.6, -33.8, 5.4, 0.98], BA: [-47.3, -37.4, -18.4, -8.5, 1.02], MA: [-48.8, -41.7, -10.4, -1, 1.02], TO: [-50.8, -45.7, -13.5, -5.1, 1.05], PI: [-46, -40.3, -11, -2.7, 1.05] };
for (const s of estados as { uf: string; p: number[][][] }[]) if (!FOCO[s.uf]) {
  const q = s.p.flat(), a = q.map((x) => x[0]), b = q.map((x) => x[1]), mx = s.uf === 'DF' ? 1.6 : 0.35;
  FOCO[s.uf] = [Math.min(...a) - mx, Math.max(...a) + mx, Math.min(...b) - mx, Math.max(...b) + mx, 1.08];
}
