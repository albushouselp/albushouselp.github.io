// Avisos de última hora de la página de limpieza. El aviso llega vacío: el texto se pide aquí, con el mismo enlace privado (?k=).
const EXEC = 'https://script.google.com/macros/s/AKfycbyuiqs2txlGSNSJP3uerXycoMF5bu30pi51RF6RhzpiYAGJXRFXHgSJHC3DwUwL8UHZpg/exec';
const K = new URL(self.location).searchParams.get('k') || '';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => e.waitUntil((async () => {
  let a = null;
  try {
    const wait = new Promise((_, no) => setTimeout(no, 15000));
    const j = await Promise.race([fetch(EXEC, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ fn: 'cleanerAlert', args: [K] }) }).then(r => r.json()), wait]); a = j.r;
  } catch (x) {}
  a = a || { title: 'Reserva de última hora', body: 'Toca para ver cuál es.' };   // sin conexión: hay que enseñar algo igualmente
  await self.registration.showNotification(a.title, { body: a.body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'limpieza' + (a.at || ''), lang: 'es' });
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil((async () => {
  const w = (await self.clients.matchAll({ type: 'window' }))[0];
  if (w) return w.focus();
  return self.clients.openWindow('limpieza.html?k=' + encodeURIComponent(K));
})()); });
