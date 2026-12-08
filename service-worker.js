/* Service worker de «Asistencia y valoración»: guarda la aplicación para usarla sin conexión.
   Si cambias algún archivo, sube el número de versión para que los equipos descarguen la nueva. */
const VERSION = 'asistencia-v1';
const ARCHIVOS = ['./', './index.html', './manifest.json', './icono-512.png'];

self.addEventListener('install', evento => {
  evento.waitUntil(caches.open(VERSION).then(cache => cache.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', evento => {
  evento.waitUntil(
    caches.keys()
      .then(claves => Promise.all(claves.filter(c => c !== VERSION).map(c => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', evento => {
  const peticion = evento.request;
  if (peticion.method !== 'GET' || new URL(peticion.url).origin !== self.location.origin) return;

  /* Páginas: primero la red (para recibir actualizaciones); sin conexión, la copia guardada */
  if (peticion.mode === 'navigate') {
    evento.respondWith(
      fetch(peticion)
        .then(respuesta => {
          const copia = respuesta.clone();
          caches.open(VERSION).then(cache => cache.put('./index.html', copia));
          return respuesta;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  /* Resto de archivos: primero la copia guardada; si no está, la red */
  evento.respondWith(
    caches.match(peticion).then(guardada => guardada || fetch(peticion).then(respuesta => {
      if (respuesta.ok) { const copia = respuesta.clone(); caches.open(VERSION).then(cache => cache.put(peticion, copia)); }
      return respuesta;
    }))
  );
});
