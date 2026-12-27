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
  fs.copyFileSync('assets/icon.png', para + '/icone.png');
  fs.writeFileSync(para + '/app.webmanifest', JSON.stringify({ name: 'GRN Sky', short_name: 'GRN Sky', lang: 'pt-BR', start_url: './', scope: './', display: 'standalone', background_color: '#0B2C5E', theme_color: '#0B2C5E', icons: [{ src: 'icone.png', sizes: '1024x1024', type: 'image/png' }] }));
  fs.writeFileSync(para + '/.nojekyll', '');
}
const extra = site ? `<meta name="description" content="Previsão do tempo, chuva, safra e soja do Matopiba e de todo o Brasil. Versão beta.">
<meta name="robots" content="noindex"><meta name="theme-color" content="#0B2C5E"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="GRN Sky"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="manifest" href="app.webmanifest"><link rel="icon" href="icone.png"><link rel="apple-touch-icon" href="icone.png">\n` : '';
fs.writeFileSync(para + '/index.html', `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>GRN Sky</title>
<meta name="claude:search" content="GRN Sky, previsão do tempo do Matopiba, chuva, safra e soja">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${extra}<style>html,body,#root{height:100%;margin:0;background:#0B2C5E}#root{display:flex;flex:1}body{overflow:hidden}*{-webkit-tap-highlight-color:transparent}</style></head>
<body><div id="root"></div><script src="./a/app.js${site ? "?v=" + v : ""}" defer></script></body></html>`);
console.log(anda(para).length, 'arquivos');
