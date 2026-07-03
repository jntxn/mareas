const CACHE_NAME = 'carino-mareas-v1';
const APP_SHELL = [
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url;

  // Datos en vivo (marea/meteo/oleaje): siempre red, nunca cache,
  // para que la puntuacion de pesca y el reloj no se queden obsoletos.
  if (url.includes('open-meteo.com')) {
    event.respondWith(fetch(event.request));
    return;
  }

  // Cascaron de la app (HTML/CSS/JS/iconos/fuentes): cache primero,
  // asi la app abre y funciona (con los datos de marea reales, que van
  // incrustados en el HTML) aunque no haya cobertura en las rocas.
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response.ok && event.request.method === 'GET') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      }).catch(() => cached);
    })
  );
});
