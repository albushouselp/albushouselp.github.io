// Service worker de la app AHLP. Siempre pide la última versión; solo si no hay internet (o tarda más de 5 s) abre la copia guardada.
// Solo guarda la página de la app: ni los datos del servidor ni las páginas de huéspedes (abrir.html, bentagache.html).
const CACHE = 'ahlp-1', APP = new URL('./', self.location).href;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.mode !== 'navigate' || (u.origin + u.pathname !== APP && u.origin + u.pathname !== APP + 'index.html')) return;
  const net = fetch(e.request).then(async r => {
    if (r.ok) { const copy = r.clone(); const c = await caches.open(CACHE); await c.put(APP, copy); }
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  const saved = () => caches.match(APP);
  const slow = new Promise(res => setTimeout(res, 5000)).then(saved).then(r => r || net);
  e.respondWith(Promise.race([net, slow]).catch(async () => (await saved()) || Response.error()));
});
