// Diario Alimentare & Benessere — copia salvata nel telefono (service worker)
// Aggiornamento per la nuova intestazione e la nuova icona termoshaker:
// 1) il nome della memoria cambia (v3), così la vecchia copia viene
//    cancellata all'attivazione e il diario si aggiorna davvero;
// 2) una risposta di errore (per esempio 404) non viene salvata in memoria;
// 3) se la rete risponde con un errore aprendo il diario, viene mostrata
//    l'ultima copia buona del diario invece della pagina 404.
const CACHE = 'diario-alimentare-benessere-v3';
const FILE_DA_SALVARE = [
  './',
  './index.html',
  './intestazione-diario.jpg',
  './manifest.webmanifest',
  './favicon.ico',
  './shaker-32.png',
  './shaker-180.png',
  './shaker-192.png',
  './shaker-512.png'
];

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.all(FILE_DA_SALVARE.map(function (file) {
        return cache.add(file).catch(function () {});
      }));
    }).catch(function () {})
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request).then(function (response) {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then(function (cache) {
          cache.put(event.request, copy);
        });
        return response;
      }
      // Risposta di errore (per esempio 404 durante un aggiornamento):
      // non salvarla e, aprendo il diario, mostrare l'ultima copia buona.
      if (event.request.mode === 'navigate') {
        return caches.match('./index.html').then(function (cached) {
          return cached || response;
        });
      }
      return response;
    }).catch(function () {
      return caches.match(event.request).then(function (cached) {
        return cached || caches.match('./index.html');
      });
    })
  );
});
