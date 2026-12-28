// Onde a pessoa está. A posição é usada só no aparelho, para achar o município mais perto: não é guardada nem enviada.
import { MUN } from './cidades';
import { perto } from './tempo';
export const TEM_LOCAL = typeof navigator !== 'undefined' && !!navigator.geolocation;
export const ondeEstou = () => new Promise<number>((sim, nao) => navigator.geolocation.getCurrentPosition((p) => { const [c, km] = perto(MUN, p.coords.latitude, p.coords.longitude); if (km > 120) nao(new Error('longe')); else sim(c.id); }, nao, { maximumAge: 6e5, timeout: 20000 }));
/** Só relê sozinho quando a pessoa já tinha autorizado, para não abrir pergunta sem ela pedir. */
export const jaDeixou = async () => { try { return TEM_LOCAL && (await navigator.permissions.query({ name: 'geolocation' })).state === 'granted'; } catch { return false; } };
