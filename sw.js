const CACHE = 'misfinanzas-v18';
const FILES = ['./', 'index.html', 'styles.css', 'motion.js', 'gestos.js', 'cartera.js', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))));
  self.clients.claim();
});
// Solo se guardan los archivos de la app y las fuentes. Las APIs (cotizaciones, mercados, Gemini) van siempre a la red:
// así no quedan claves en la caché ni se enseñan precios viejos como si fueran de hoy.
const FUENTES = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];
// Red primero; si no hay conexión, lo guardado en caché
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const origen = new URL(e.request.url).origin;
  if (origen !== self.location.origin && !FUENTES.includes(origen)) return;
  e.respondWith(
    fetch(e.request).then(r => {
      const copia = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copia));
      return r;
    }).catch(() => caches.match(e.request))
  );
});
