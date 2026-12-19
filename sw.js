/* Hält die App auch ohne Empfang startbereit. Tagebuchdaten laufen nie hierüber.
   Jede Version liegt vollständig in einem eigenen Speicher. Die Kennung setzt werkzeuge/version.py aus dem Inhalt der Dateien. */
const CACHE = 'kletterplan-45726903fd';
const DATEIEN = ['./', 'style.css', 'logik.js', 'speicher.js', 'qrcode.js', 'app.js', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'schrift/barlow-condensed-latin-600-normal.woff2', 'schrift/barlow-condensed-latin-700-normal.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((k) => Promise.all(k.filter((n) => n.startsWith('kletterplan-') && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), basis = new URL('./', self.location);
  if (e.request.method !== 'GET' || url.origin !== basis.origin || !url.pathname.startsWith(basis.pathname)) return;
  if (url.pathname.startsWith('/api/') || url.pathname.includes('/werkzeuge/')) return;
  const was = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(was, { ignoreSearch: true }).then((r) => r || fetch(e.request).then((n) => {
    if (n.ok && n.type === 'basic' && !n.redirected) e.waitUntil(c.put(was, n.clone()).catch(() => {}));
    return n;
  }))));
});
