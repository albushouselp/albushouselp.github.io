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

// Avisos de reservas nuevas y mensajes (calendar-view/Notifs.gs). Llegan vacíos: el texto se pide aquí con la clave de este móvil, que guarda la app en AVISOS.
const EXEC = 'https://script.google.com/macros/s/AKfycbyuiqs2txlGSNSJP3uerXycoMF5bu30pi51RF6RhzpiYAGJXRFXHgSJHC3DwUwL8UHZpg/exec', AVISOS = 'ahlp-avisos';
const nota = async (k, v) => { const c = await caches.open(AVISOS); if (v !== undefined) return c.put('./' + k, new Response(v)); const r = await c.match('./' + k); return r ? r.text() : ''; };
let cola = Promise.resolve();   // de uno en uno: dos avisos seguidos no enseñan lo mismo dos veces
self.addEventListener('push', e => e.waitUntil(cola = cola.then(aviso, aviso)));
async function aviso() {
  const show = (x, quiet) => self.registration.showNotification(x.title, { body: x.body, icon: 'icon-192.png', badge: 'badge.png', tag: 'ahlp' + (x.at || ''), timestamp: x.at || Date.now(), silent: !!quiet, lang: 'es', data: x.go || null });
  try {
    const k = await nota('k'), last = Number(await nota('last')) || 0, ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
    const j = await fetch(EXEC, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ fn: 'notifGet', args: [k] }) }).then(r => r.json()).finally(() => clearTimeout(t));
    if (!j.r) throw 0;
    const news = j.r.filter(x => x.at > last && Date.now() - x.at < 864e5);
    if (news.length) { await nota('last', String(news[news.length - 1].at)); for (const x of news) await show(x); return; }
    if (j.r.length) return show(j.r[j.r.length - 1], true);   // ya enseñado por el aviso anterior: el navegador obliga a enseñar algo
  } catch (x) {}
  return show({ title: 'Novedades en AHLP', body: 'Toca para ver la reserva o el mensaje.' });
}
self.addEventListener('notificationclick', e => { e.notification.close(); const go = e.notification.data; e.waitUntil((async () => {
  const w = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find(c => c.url.split(/[?#]/)[0].replace(/index\.html$/, '') === APP);
  if (w) { await w.focus().catch(() => {}); if (go) w.postMessage({ type: 'ahlp-go', go }); return; }
  return self.clients.openWindow('./' + (go ? '#ir=' + encodeURIComponent(JSON.stringify(go)) : ''));
})()); });
