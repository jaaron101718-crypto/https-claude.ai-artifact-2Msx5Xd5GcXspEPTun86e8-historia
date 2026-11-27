// Guarda la pizarra para abrirla sin conexión. La página se pide siempre nueva a la red
// (sin la caché del navegador) para que el móvil no se quede con una versión antigua.
const CACHE = 'pizarra-gp-v10';
const FILES = ['./', './index.html', './manifest.webmanifest', './logo.png', './three.min.js', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './intro/player.png', './intro/ball.png', './intro/text.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const isPage = req.mode === 'navigate' || req.destination === 'document';
  const net = isPage ? fetch(req.url, { cache: 'no-store' }) : fetch(req, { cache: 'no-cache' });
  e.respondWith(net.then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(isPage ? './index.html' : req, c)); } return r; })
    .catch(() => caches.match(isPage ? './index.html' : req).then(r => r || caches.match('./index.html'))));
});
