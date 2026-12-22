// Diario Alimentare & Benessere — copia salvata nel telefono (service worker)
// Correzione proposta il 22 dicembre 2026 per la pagina 404 dall'iconcina:
// 1) una risposta di errore (per esempio 404) non viene più salvata in memoria;
// 2) se la rete risponde con un errore aprendo il diario, viene mostrata
//    l'ultima copia buona del diario invece della pagina 404;
// 3) il nome della memoria cambia (v2), così la vecchia copia, anche se
//    contenesse la pagina 404, viene cancellata all'attivazione.
const CACHE = 'diario-alimentare-benessere-v2';

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(['./', './index.html']);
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
