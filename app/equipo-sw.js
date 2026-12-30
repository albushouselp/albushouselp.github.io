// Página de las limpiadoras sin internet: siempre pide la última versión; si no hay conexión (o tarda más de 4 s) abre la copia guardada.
// Solo guarda la página, ni datos ni el enlace privado: las horas y el stock los guarda equipo.html en su cola.
const CACHE = 'equipo-1', at = f => new URL(f, self.location).href, PAGE = at('equipo');
const FILES = ['equipo', 'equipo.css', 'equipo.js', 'productos.js', 'poppins.woff2', 'archivo.woff2'].map(at);
/** Guarda todos los archivos juntos, o ninguno: así nunca se mezclan dos versiones. */
async function refresh() {
  const rs = await Promise.all(FILES.map(async f => { const r = await fetch(f, { cache: 'no-cache' }); if (!r.ok || r.redirected) throw new Error(f); return new Response(await r.blob(), { headers: { 'Content-Type': r.headers.get('Content-Type') || '' } }); }));
  const c = await caches.open(CACHE); await Promise.all(rs.map((r, i) => c.put(FILES[i], r)));
}
const saved = f => caches.open(CACHE).then(c => c.match(f));
const old = new Set();   // pestañas abiertas con la copia: sus archivos también salen de la copia
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(refresh()); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), url = u.origin + u.pathname; if (e.request.method !== 'GET') return;
  if (e.request.mode === 'navigate') {
    if (url !== PAGE && url !== PAGE + '.html') return;
    const net = fetch(e.request), copy = async () => { const r = await saved(PAGE); if (r) old.add(e.resultingClientId); return r; };
    e.waitUntil(net.then(r => r.ok && refresh()).catch(() => {}));
    let t; const slow = new Promise(res => t = setTimeout(res, 4000)).then(copy).then(r => r || net);
    e.respondWith(Promise.race([net.then(r => { clearTimeout(t); return r; }), slow]).catch(async () => { clearTimeout(t); return (await copy()) || Response.error(); }));
  } else if (FILES.includes(url)) {
    const net = () => fetch(e.request);
    e.respondWith(old.has(e.clientId) ? saved(url).then(r => r || net()) : net().catch(async () => (await saved(url)) || Response.error()));
  }
});
