// Guarda la pizarra para abrirla sin conexión; con conexión trae siempre la versión nueva
const CACHE = 'pizarra-gp-v6';
const FILES = ['./', './index.html', './manifest.webmanifest', './logo.png', './three.min.js', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './intro/player.png', './intro/ball.png', './intro/text.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
