// Network-first for the app shell so updates arrive at once; cache is the offline fallback.
const CACHE = 'liag-v1';
const SHELL = ['./', 'index.html', 'styles.css', 'app.js', 'logic.js', 'firebase-config.js', 'ai-config.js', 'catalog.json', 'dreams.json', 'honor.json', 'math.json', 'english.json', 'expeditions.json', 'defense.json', 'chess.js', 'lab.json', 'routine.json', 'finance.json', 'reading.json', 'trophies.json', 'lego.json', 'manifest.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // Firebase traffic goes straight to the network
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request)));
});
