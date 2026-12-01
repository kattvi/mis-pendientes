/* =========================================================
   Service Worker de Mis Pendientes
   Guarda una copia de los archivos de la app para que
   funcione aunque no haya conexión a internet.
   ========================================================= */

const NOMBRE_CACHE = 'mis-pendientes-v1.0.0';

const ARCHIVOS = [
  './',
  'index.html',
  'css/styles.css',
  'js/app.js',
  'manifest.webmanifest',
  'img/icono.svg',
  'img/icono-192.png',
  'img/icono-512.png',
  'img/vacio.png'
];

// Al instalarse, guarda los archivos en caché
self.addEventListener('install', evento => {
  evento.waitUntil(
    caches.open(NOMBRE_CACHE).then(cache => cache.addAll(ARCHIVOS))
  );
  self.skipWaiting();
});

// Al activarse, borra cachés de versiones anteriores
self.addEventListener('activate', evento => {
  evento.waitUntil(
    caches.keys().then(nombres =>
      Promise.all(
        nombres
          .filter(nombre => nombre !== NOMBRE_CACHE)
          .map(nombre => caches.delete(nombre))
      )
    )
  );
  self.clients.claim();
});

// Responde primero desde la caché y, si no está, la pide a la red
self.addEventListener('fetch', evento => {
  if (evento.request.method !== 'GET') return;
  evento.respondWith(
    caches.match(evento.request).then(respuesta => respuesta || fetch(evento.request))
  );
});
