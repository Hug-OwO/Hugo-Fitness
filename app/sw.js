// Keeps a copy of the app on the phone so it opens without a network.
const CACHE = 'hugo-fitness-v1';
const FILES = [
  './', // not index.html: some hosts redirect it, and Safari rejects redirected pages from a cache
  'css/style.css',
  'js/main.js',
  'js/audio.js',
  'js/fx.js',
  'manifest.webmanifest',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// Newest version when online; the saved copy when offline or after 2 slow seconds.
async function respond(request) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request, { ignoreSearch: true });
  const fresh = fetch(request).then((response) => {
    if (response.ok && !response.redirected) cache.put(request, response.clone());
    return response;
  });
  if (!saved) return fresh;
  const slow = new Promise((resolve) => setTimeout(() => resolve(saved), 2000));
  return Promise.race([fresh.catch(() => saved), slow]);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(respond(request));
});
