import type { Tipo } from './tempo';
export const C = { tinta: '#FFFFFF', fraca: 'rgba(255,255,255,.80)', leve: 'rgba(255,255,255,.62)', ouro: '#FFC629', laranja: '#FF9A1F', vidro: 'rgba(7,27,62,.46)', linha: 'rgba(255,255,255,.14)', agua: '#7FD4FF', noite: '#081A38', alta: '#7BE3A0', baixa: '#FFA08F' };
// no site, enquanto a letra não chega, usa a do aparelho
const l = (n: string) => (process.env.EXPO_OS === 'web' ? n + ',system-ui,sans-serif' : n);
export const F = { fina: l('Outfit_300Light'), n: l('Outfit_400Regular'), m: l('Outfit_500Medium'), s: l('Outfit_600SemiBold'), b: l('Outfit_700Bold') };
type G = [string, string, string];
const DIA: Record<Tipo, G> = { sol: ['#0A4DA6', '#2383DE', '#74BDF2'], parcial: ['#12549F', '#3585CC', '#83B9E0'], nublado: ['#34536F', '#5B7D9A', '#8BA6BB'], nevoa: ['#4A6175', '#6E8799', '#9AAEBB'], garoa: ['#294A69', '#466D8E', '#7393AD'], chuva: ['#1E3A58', '#3A5F82', '#6485A2'], forte: ['#182E49', '#2F4E70', '#527191'], temporal: ['#151E3A', '#2D3A63', '#4F5B88'] };
const NOITE: Record<Tipo, G> = { sol: ['#050A24', '#0F1D4E', '#263B80'], parcial: ['#070D28', '#14224E', '#2C4078'], nublado: ['#0C1426', '#1D2A44', '#364863'], nevoa: ['#111A2B', '#273449', '#435268'], garoa: ['#0A1428', '#192C48', '#304A69'], chuva: ['#081225', '#152842', '#2A4462'], forte: ['#070F20', '#12223A', '#243C58'], temporal: ['#090A20', '#1A1C42', '#33346A'] };
export const ceu = (t: Tipo, dia: boolean): G => (dia ? DIA : NOITE)[t];
