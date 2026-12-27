// Keeps a copy of the app on the phone so it opens without a network.
// Publishing replaces "dev" with the version, which makes phones fetch the new files.
const VERSION = 'dev';
const CACHE = `hugo-fitness-${VERSION}`;
const FILES = [
  './', // not index.html: some hosts redirect it, and Safari rejects redirected pages from a cache
  'css/style.css',
  'js/main.js',
  'js/audio.js',
  'js/fx.js',
  'js/workout.js',
  'js/sessions.js',
  'js/store.js',
  'js/ui.js',
  'js/editor.js',
  'js/storage.js',
  'js/history.js',
  'js/calendar.js',
  'js/backup.js',
  'js/settings.js',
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

// Published: always the saved copy, so files from two versions never mix.
// While developing: always the newest files, with the saved copy as backup.
async function respond(request) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request, { ignoreSearch: true });
  if (VERSION === 'dev') return fetch(request).catch(() => saved || Response.error());
  return saved || fetch(request);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(respond(request));
});
