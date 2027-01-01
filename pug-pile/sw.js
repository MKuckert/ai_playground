// Offline cache. Raise VERSION with every release so installed copies update.
const VERSION = 'pug-pile-v1';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/style.css',
  './js/main.js', './js/engine.js', './js/art.js', './js/audio.js',
  './fonts/lilita-one.woff2', './fonts/nunito.woff2',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('pug-pile-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const wanted = e.request.mode === 'navigate' ? './index.html' : e.request;
  e.respondWith(caches.open(VERSION).then(c => c.match(wanted, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
