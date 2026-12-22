/* Service worker: cache-first offline support for Japanese Basics.
   Bump the version on every release so installed copies fetch the new files.
   (The "kana-quest" prefix is the app's old name; harmless, so left as is.) */
// Prefix is unique per app: caches are shared by every app on the same site,
// so cleanup must only touch this app's own old caches.
const PREFIX = 'kana-quest-';
const CACHE = PREFIX + 'v7';
const ASSETS = [
  './',
  './Japanese%20Basics.html',
  './styles.css',
  './kana.js',
  './app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      if (res.ok) {   // never cache 404s/errors (they would stick forever)
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match('./Japanese%20Basics.html')))
  );
});
