// Al publicar cambios, subir el número de versión de la caché y de APP_VERSION
const CACHE_NAME = 'roadmap-logistica-v2';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon.svg',
  './icons/icon-maskable.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Los links externos de estudio nunca se cachean ni se interceptan
  if (url.origin !== self.location.origin) return;

  // Permite que la verificación manual de actualizaciones (fetch con cache: 'reload')
  // consulte directamente la red real sin ser respondida desde la caché del SW
  if (request.mode !== 'navigate' && (request.cache === 'reload' || request.cache === 'no-store')) {
    return;
  }

  // Estrategia cache-first para los archivos propios de la app
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        })
        .catch(async () => {
          if (request.mode === 'navigate') {
            const fallback = await caches.match('./index.html', { ignoreSearch: true });
            return fallback || Response.error();
          }
          return Response.error();
        });
    })
  );
});
