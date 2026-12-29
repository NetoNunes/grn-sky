/**
 * Alerta da Defesa Civil com o site fechado. Só funciona depois que a pessoa liga.
 * O servidor guarda o endereço de aviso que o navegador cria para o aparelho e o código da cidade. Desligar apaga os dois.
 */
import { PREVIA, guarda, guardado } from './dados';
const DESTINO = 'https://jcwxtwnidctqjtbgtdvl.supabase.co/functions/v1/avisa', WEB = typeof window !== 'undefined' && typeof document !== 'undefined';
export type EstadoAviso = 'nao' | 'instala' | 'negado' | 'desligado' | 'ligado';
const iPhone = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const naTela = () => (navigator as any).standalone === true || matchMedia('(display-mode: standalone)').matches;
const manda = (c: object) => fetch(DESTINO, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(c), signal: AbortSignal.timeout(20000) });
const inscrito = async () => (await (await navigator.serviceWorker.getRegistration('./'))?.pushManager.getSubscription()) ?? null;

/** "instala": iPhone fora da Tela de Início, onde a Apple não deixa o site mandar aviso. */
export async function estadoAviso(): Promise<EstadoAviso> {
  if (!WEB || PREVIA) return 'nao';
  if (iPhone() && !naTela()) return 'instala';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'nao';
  if (Notification.permission === 'denied') return 'negado';
  return Notification.permission === 'granted' && (await guardado<number>('avisaCidade', 0)) && (await inscrito()) ? 'ligado' : 'desligado';
}
export const cidadeAviso = () => guardado<number>('avisaCidade', 0);
async function registra(s: PushSubscription, cidade: number) {
  const j = s.toJSON(), r = await manda({ a: 'liga', e: j.endpoint, k: j.keys!.p256dh, h: j.keys!.auth, c: String(cidade) });
  if (!r.ok) throw Error('servidor ' + r.status); guarda('avisaCidade', cidade);
}
/** Chamar direto do toque: o iPhone só abre a pergunta de permissão assim. */
export async function ligaAviso(cidade: number): Promise<EstadoAviso> {
  if ((await Notification.requestPermission()) !== 'granted') return Notification.permission === 'denied' ? 'negado' : 'desligado';
  await navigator.serviceWorker.register('./sw.js', { scope: './' }); const reg = await navigator.serviceWorker.ready;
  const { pub } = await (await fetch(DESTINO, { signal: AbortSignal.timeout(20000) })).json();
  const chave = Uint8Array.from(atob(pub.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  await registra((await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave })), cidade);
  return 'ligado';
}
/** Ao abrir: confirma o endereço, que o navegador pode trocar, e a cidade. */
export async function renovaAviso(cidade: number) { const s = await inscrito(); if (s) await registra(s, cidade); }
export async function desligaAviso() {
  const s = await inscrito();
  // apaga primeiro no servidor: se falhar, a pessoa vê o erro e continua ligado
  if (s) { const r = await manda({ a: 'desliga', e: s.endpoint }); if (!r.ok) throw Error('servidor ' + r.status); await s.unsubscribe(); }
  guarda('avisaCidade', 0);
}
export async function testaAviso() { const s = await inscrito(); if (!s) throw Error('sem inscrição'); const r = await manda({ a: 'teste', e: s.endpoint }); if (!r.ok) throw Error('servidor ' + r.status); }
