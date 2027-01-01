// Prepara a prévia para abrir em qualquer endereço: caminhos relativos e pasta única.
import fs from 'node:fs'; import path from 'node:path';
import { createHash } from 'node:crypto';
// node ferramentas/previa.mjs        prévia dentro do Claude, com a fotografia do Brasil inteiro
// node ferramentas/previa.mjs site   site aberto, com previsão ao vivo
const site = process.argv[2] === 'site', de = site ? 'dist-site' : 'dist-web', para = site ? 'site' : 'previa'; fs.rmSync(para, { recursive: true, force: true }); fs.mkdirSync(para + '/a', { recursive: true });
const anda = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? anda(d + '/' + e.name) : [d + '/' + e.name]));
let js = fs.readFileSync(anda(de + '/_expo').find((f) => f.endsWith('.js')), 'utf8');
for (const f of anda(de + '/assets')) { const u = f.slice(de.length), n = path.basename(f); if (!js.includes(u)) throw Error('sem uso: ' + u); js = js.replaceAll(u, './a/' + n); fs.copyFileSync(f, `${para}/a/${n}`); }
fs.writeFileSync(para + '/a/app.js', js); fs.cpSync(de + '/dados', para + '/dados', { recursive: true, filter: (f) => !site || !/\/(m|tb)\d+\.json$/.test(f) });
const v = createHash('sha1').update(js).digest('hex').slice(0, 10);
if (site) {
  fs.cpSync('assets/icones', para + '/icones', { recursive: true }); fs.copyFileSync('assets/capa.jpg', para + '/capa.jpg');
  fs.writeFileSync(para + '/app.webmanifest', JSON.stringify({ name: 'GRN Sky', short_name: 'GRN Sky', lang: 'pt-BR', start_url: './', scope: './', display: 'standalone', background_color: '#0B2C5E', theme_color: '#0B2C5E', icons: [{ src: 'icones/app-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icones/app-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icones/app-mascara-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }));
  fs.copyFileSync('ferramentas/sw.js', para + '/sw.js');
  fs.writeFileSync(para + '/.nojekyll', '');
}
const extra = site ? `<meta name="description" content="Previsão do tempo, chuva, safra e soja do Matopiba e de todo o Brasil. Versão beta.">
<meta name="robots" content="noindex"><meta name="theme-color" content="#0B2C5E"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="GRN Sky"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta property="og:type" content="website"><meta property="og:site_name" content="GRN Sky"><meta property="og:title" content="GRN Sky: tempo, chuva e safra"><meta property="og:description" content="Previsão com mapa 3D para o Matopiba e todo o Brasil."><meta property="og:image" content="https://netonunes.github.io/grn-sky/capa.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="manifest" href="app.webmanifest"><link rel="icon" href="icones/favicon.ico" sizes="48x48"><link rel="icon" type="image/png" sizes="32x32" href="icones/aba-32.png"><link rel="icon" type="image/png" sizes="96x96" href="icones/aba-96.png"><link rel="apple-touch-icon" sizes="180x180" href="icones/toque-180.png">\n` : '';
// abertura: aparece antes do programa chegar e avisa quando a internet está fraca ou o programa não veio. App.tsx tira quando abre
const abre = site ? `<div id="abre"><img src="icones/app-192.png" width="96" height="96" alt="GRN Sky"><p id="abre-t" role="status">Abrindo o GRN Sky…</p><button id="abre-b" hidden onclick="location.reload()">Tentar de novo</button></div>
<script>(function(){var f=0;function d(t){f=1;var p=document.getElementById('abre-t');if(p){p.textContent=t;document.getElementById('abre-b').hidden=false}}
window.semPrograma=function(){d('O aplicativo não carregou. Confira a internet e tente de novo.')};addEventListener('error',function(e){if(e.message)d('O aplicativo não abriu. Tente de novo.')});
setTimeout(function(){f||d('A internet está lenta. O aplicativo ainda está carregando.')},10000);
// 25 segundos depois a abertura ainda está na tela: avisa o vigia, sem dado nenhum do aparelho
if(location.hostname==='netonunes.github.io'&&!navigator.webdriver)setTimeout(function(){if(document.getElementById('abre')&&!document.hidden)fetch('https://jcwxtwnidctqjtbgtdvl.supabase.co/functions/v1/vigia',{method:'POST',keepalive:true,credentials:'omit',headers:{'Content-Type':'text/plain'},body:'{"acao":"vazia"}'}).catch(function(){})},25000)})()</script>` : '';
const estilo = site ? '#abre{position:fixed;inset:0;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:28px;background:#0B2C5E;color:#fff;font:500 17px/1.4 system-ui,sans-serif;text-align:center}#abre img{border-radius:22px;animation:a 1.6s ease-in-out infinite}#abre p{margin:0;max-width:290px}#abre button{border:0;border-radius:24px;height:48px;padding:0 26px;background:#F2B632;color:#1B2338;font:600 17px system-ui,sans-serif}#abre [hidden]{display:none}@keyframes a{50%{opacity:.55}}@media(prefers-reduced-motion:reduce){#abre img{animation:none}}' : '';
fs.writeFileSync(para + '/index.html', `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>GRN Sky</title>
<meta name="claude:search" content="GRN Sky, previsão do tempo do Matopiba, chuva, safra e soja">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${extra}<style>html,body,#root{height:100%;margin:0;background:#0B2C5E}#root{display:flex;flex:1}body{overflow:hidden}*{-webkit-tap-highlight-color:transparent}${estilo}</style></head>
<body><div id="root"></div>${abre}<script src="./a/app.js${site ? "?v=" + v : ""}"${site ? ' onerror="semPrograma()"' : ''} defer></script></body></html>`);
console.log(anda(para).length, 'arquivos');
