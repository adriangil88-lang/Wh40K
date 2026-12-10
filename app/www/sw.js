/* Service worker del juego: funciona sin conexión.
   - Los archivos descargados con el panel «Sin conexión» viven en la caché 'wh40k-files' (clave = URL relativa a este sw.js).
   - Estrategia: caché primero para todo lo que está en la caché; si no está, red (y se guarda solo lo esencial «core» en pasadas);
     si la red falla y hay un respaldo remoto (assets.json → remote) se intenta ahí. Las páginas HTML/JS esenciales se refrescan
     en segundo plano (stale-while-revalidate) para que una actualización del repositorio llegue en la siguiente apertura. */
const FILES = 'wh40k-files', META = 'wh40k-meta';
const base = new URL('./', self.location).href;
let manifestP = null;
const rel = url => url.startsWith(base) ? url.slice(base.length).split('?')[0].split('#')[0] : null;
async function manifest() { if (!manifestP) manifestP = caches.open(META).then(c => c.match('assets.json')).then(r => r ? r.json() : null).catch(() => null); return manifestP; }
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
self.addEventListener('message', e => { if (e.data && e.data.t === 'manifest-changed') manifestP = null; });
async function remoteFallback(req, r) { const m = await manifest(); if (!m || !m.remote || !r) return null; try { const res = await fetch(m.remote + r, { mode: 'cors' }); return res.ok ? res : null; } catch (_) { return null; } }
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return; const r = rel(req.url); if (r == null || r === 'sw.js' || r === 'assets.json') return;
  e.respondWith((async () => {
    const cache = await caches.open(FILES), hit = await cache.match(r);
    const isShell = /\.(html|js|json)$/.test(r) && !/^(m|t|scn)\//.test(r);
    if (hit) {   // caché primero; el «shell» se revalida en segundo plano si hay red
      if (isShell && self.navigator.onLine !== false) e.waitUntil(fetch(req).then(res => { if (res.ok) cache.put(r, res.clone()); }).catch(() => {}));
      return hit;
    }
    try { const res = await fetch(req); if (res.ok && isShell) cache.put(r, res.clone()); if (res.ok || res.status !== 404) return res; } catch (_) {}
    const alt = await remoteFallback(req, r); if (alt) return alt;
    return new Response('Sin conexión y sin copia local: ' + r, { status: 503, statusText: 'Offline' });
  })());
});
