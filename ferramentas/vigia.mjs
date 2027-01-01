// Abre o site num celular simulado, com internet de celular, e diz ao vigia se o aplicativo apareceu: node ferramentas/vigia.mjs
import { createRequire } from 'node:module';
const { chromium, webkit, devices } = createRequire(process.env.PLAYWRIGHT ?? import.meta.url)('playwright');
const SITIO = process.env.SITIO ?? 'https://netonunes.github.io/grn-sky/', DESTINO = 'https://jcwxtwnidctqjtbgtdvl.supabase.co/functions/v1/vigia';

async function abre(motor, aparelho, lento) {
  const b = await motor.launch(); const erros = [];
  try {
    const p = await (await b.newContext({ ...devices[aparelho] })).newPage(); p.on('pageerror', (e) => erros.push(e.message));
    if (lento) await (await p.context().newCDPSession(p)).send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 2e5, uploadThroughput: 5e4 });
    const t = Date.now(); await p.goto(SITIO, { timeout: 60000, waitUntil: 'commit' });
    // a camada de abertura já saiu e as abas do menu estão na tela
    await p.waitForFunction(() => { const r = document.getElementById('root'); return !document.getElementById('abre') && r && ['Tempo', 'Safra', 'Cidades'].every((x) => r.innerText.includes(x)); }, null, { timeout: 60000 });
    return { ok: true, s: (Date.now() - t) / 1000, erros };
  } catch (e) { return { ok: false, motivo: String(e.message).split('\n')[0], erros }; } finally { await b.close(); }
}
let tudo = true;
for (const [nome, ...a] of [['iPhone', webkit, 'iPhone 14', false], ['Android com internet lenta', chromium, 'Pixel 7', true]]) {
  if (process.env.SO && !nome.startsWith(process.env.SO)) continue;
  let r; for (let n = 0; n < 3 && !r?.ok; n++) { r = await abre(...a); console.log(nome, JSON.stringify(r)); }
  tudo &&= r.ok;
}
if (process.env.ACTIONS_ID_TOKEN_REQUEST_URL) {
  // o próprio GitHub assina quem está mandando: não há senha guardada no repositório
  const { value } = await (await fetch(process.env.ACTIONS_ID_TOKEN_REQUEST_URL + '&audience=vigia-grn-sky', { headers: { Authorization: 'Bearer ' + process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN } })).json();
  const r = await fetch(DESTINO, { method: 'POST', headers: { Authorization: 'Bearer ' + value }, body: JSON.stringify({ acao: 'tela', ok: tudo }) });
  console.log('vigia', r.status); if (!r.ok) process.exit(1);
}
process.exit(tudo ? 0 : 1);
