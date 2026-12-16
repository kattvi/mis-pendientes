/* =========================================================
   Service Worker de Mis Pendientes
   Guarda una copia de la interfaz (HTML, CSS, JS e imágenes)
   para que abra más rápido. Los datos (/api) siempre se piden
   al servidor para que estén actualizados.
   ========================================================= */

const NOMBRE_CACHE = 'mis-pendientes-v2.1.0';

const ARCHIVOS = [
  './',
  'index.html',
  'aviso-privacidad.html',
  'terminos.html',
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
  // La API no se guarda en caché: siempre va al servidor
  if (new URL(evento.request.url).pathname.includes('/api/')) return;
  evento.respondWith(
    caches.match(evento.request).then(respuesta => respuesta || fetch(evento.request))
  );
});
