// Recebe o alerta da Defesa Civil com o site fechado. Não guarda páginas nem mexe na internet do site.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch { /* mensagem estragada: mostra o texto geral */ }
  e.waitUntil(self.registration.showNotification(d.t || 'Alerta da Defesa Civil', { body: d.c || 'Abra o GRN Sky para ver.', tag: d.i || 'alerta', renotify: true, requireInteraction: true, icon: 'icones/app-192.png', lang: 'pt-BR', vibrate: [700, 250, 700, 250, 1000] }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => { const a = l.find((c) => c.url.startsWith(self.registration.scope)); return a ? a.focus() : self.clients.openWindow(self.registration.scope); }));
});
