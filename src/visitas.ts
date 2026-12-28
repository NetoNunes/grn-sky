/**
 * Conta as visitas do site: um número sorteado por aparelho e o tempo com a tela aberta.
 * Não envia cidade escolhida, localização do aparelho nem nada digitado. Só funciona no endereço público do site.
 */
const SITIO = 'netonunes.github.io', PAUSA = 30 * 6e4, PASSO = 3e4;
const DESTINO = 'https://jcwxtwnidctqjtbgtdvl.supabase.co/functions/v1/visita';

/** Soma só o tempo com a tela visível. Depois de 30 minutos fora, a volta conta como outra visita. */
export function cronometro(t0: number, visivel: boolean) {
  let soma = 0, desde: number | null = visivel ? t0 : null, saiu = t0;
  return {
    segundos: (t: number) => Math.round((soma + (desde === null ? 0 : Math.max(0, t - desde))) / 1000),
    sai(t: number) { if (desde !== null) { soma += Math.max(0, t - desde); desde = null; saiu = t; } },
    /** Devolve true quando a volta é uma visita nova. */
    volta(t: number) { if (desde !== null) return false; const nova = t - saiu > PAUSA; if (nova) soma = 0; desde = t; return nova; },
  };
}

export function contaVisitas() {
  if (typeof document === 'undefined' || location.hostname !== SITIO || navigator.webdriver || !globalThis.crypto?.randomUUID) return;
  let aparelho = '';
  try { aparelho = localStorage.getItem('visitas:aparelho') ?? ''; if (!aparelho) localStorage.setItem('visitas:aparelho', (aparelho = crypto.randomUUID())); } catch { aparelho = crypto.randomUUID(); }
  const c = cronometro(Date.now(), !document.hidden);
  let visita = crypto.randomUUID(), ultimo = -1;
  const envia = () => {
    const s = c.segundos(Date.now()); if (s === ultimo) return; ultimo = s;
    // texto simples evita uma consulta extra do navegador; keepalive deixa o envio terminar com a página fechando
    fetch(DESTINO, { method: 'POST', keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ v: visita, a: aparelho, s }) }).catch(() => {});
  };
  if (!document.hidden) envia();
  setInterval(() => { if (!document.hidden) envia(); }, PASSO);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) c.sai(Date.now()); else if (c.volta(Date.now())) { visita = crypto.randomUUID(); ultimo = -1; }
    envia();
  });
}
