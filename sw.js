const CACHE = 'misfinanzas-v25';
const FILES = [
  './',
  'index.html',
  'manifest.json',
  'css/styles.css',
  'js/motion.js',
  'js/gestos.js',
  'js/cartera.js',
  'js/cifrado.js',
  'js/app/nucleo.js',
  'js/app/resumen.js',
  'js/app/asesor.js',
  'js/app/importar.js',
  'js/app/cuentas.js',
  'js/app/graficos.js',
  'js/app/derechos.js',
  'js/app/interfaz.js',
  'js/app/copias.js',
  'js/app/datos.js',
  'js/app/suscripciones.js',
  'js/app/presupuestos.js',
  'js/app/evolucion.js',
  'js/app/inicio.js',
  'img/icon-180.png',
  'img/icon-192.png',
  'img/icon-512.png',
  // SheetJS (casi 1 MB) no se descarga al instalar: se guarda la primera vez que importas un Excel.
];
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
