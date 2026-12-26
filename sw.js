// Red primero con respaldo en caché: al publicar un cambio se ve de inmediato, y sin conexión todo sigue funcionando.
const CACHE = 'taller-ee-v5';
const ARCHIVOS = [
  './', 'index.html', 'manifest.webmanifest', 'firestore.rules', 'sw.js', 'css/app.css',
  'fonts/ibm-plex-sans-latin-400-normal.woff2', 'fonts/ibm-plex-sans-latin-600-normal.woff2', 'fonts/ibm-plex-mono-latin-400-normal.woff2',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  'js/app.js', 'js/config.js',
  'js/data/arboles.js', 'js/data/calculadoras.js', 'js/data/pinouts.js', 'js/data/recursos.js', 'js/data/tiendas.js', 'js/data/pensum-unal.json',
  'js/lib/calc.js', 'js/lib/cloud.js', 'js/lib/dibujos.js', 'js/lib/eng.js', 'js/lib/esquemas.js', 'js/lib/gemini.js', 'js/lib/horario.js', 'js/lib/merge.js', 'js/lib/pdf.js', 'js/lib/pensum.js', 'js/lib/proyecto.js', 'js/lib/store.js', 'js/lib/ui.js',
  'js/modules/ajustes.js', 'js/modules/diagnostico.js', 'js/modules/editar-ia.js', 'js/modules/herramientas.js', 'js/modules/inicio.js', 'js/modules/pensum.js', 'js/modules/proyectos.js', 'js/modules/repuestos.js', 'js/modules/semestre.js',
  'vendor/firebase-app.js', 'vendor/firebase-auth.js', 'vendor/firebase-firestore-lite.js', 'vendor/jspdf.umd.min.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // Solo se borran las cachés de esta app: otras páginas del mismo usuario comparten el dominio github.io.
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('taller-ee-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const guardado = await c.match(e.request, { ignoreSearch: true });
    const red = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) e.waitUntil(c.put(u.origin + u.pathname, r.clone())); return r; });
    if (!guardado) return red;
    // Con señal mala no se espera más de 3 s: se usa la copia guardada.
    const espera = new Promise((ok) => setTimeout(ok, 3000, guardado));
    return Promise.race([red.then((r) => (r.ok ? r : guardado), () => guardado), espera]);
  })());
});
