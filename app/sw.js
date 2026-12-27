const PREFIX = 'cattalk:' + self.registration.scope + ':';
const CACHE = PREFIX + 'v03-3';
const ASSETS = [
  './', './index.html', './style.css', './core.js', './app.js', './offline.js',
  './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'
];
const entries = new Set([self.registration.scope, new URL('index.html', self.registration.scope).href]);
const URLs = new Set(ASSETS.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // A bookmark may add a query to either entry point. Keep versioned assets exact.
  if (request.mode === 'navigate' && entries.has(url.origin + url.pathname)) url.search = '';
  if (!URLs.has(url.href)) return;
  event.respondWith((async () => {
    const cached = await caches.match(url.href, { cacheName: CACHE }).catch(() => undefined);
    return cached || fetch(request);
  })());
});

async function restoreMissing() {
  const cache = await caches.open(CACHE);
  const saved = await Promise.all(ASSETS.map(path => cache.match(path)));
  const missing = ASSETS.filter((path, index) => !saved[index]);
  // Re-registering an unchanged worker does not re-run install.
  if (missing.length) await cache.addAll(missing);
}

self.addEventListener('message', event => {
  if (event.data?.type === 'ACTIVATE_UPDATE') {
    event.waitUntil(self.skipWaiting());
    return;
  }
  if (event.data?.type !== 'CHECK_OFFLINE' || !event.ports[0]) return;
  event.waitUntil(restoreMissing().then(
    () => event.ports[0].postMessage({ ready: true }),
    () => event.ports[0].postMessage({ ready: false })
  ));
});
