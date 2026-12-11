// Garde Cisel sur l'appareil pour qu'il s'ouvre sans internet.
// build-web.js y écrit la version et la liste des fichiers à chaque construction.
const V = 'cisel-1.0.0-7f8ade217e';
const FILES = ["./","icon-180.png","icon-192.png","icon-512.png","index.html","manifest.webmanifest","vendor/fonts.css","vendor/fonts/f0.woff2","vendor/fonts/f1.woff2","vendor/fonts/f10.woff2","vendor/fonts/f11.woff2","vendor/fonts/f12.woff2","vendor/fonts/f13.woff2","vendor/fonts/f14.woff2","vendor/fonts/f15.woff2","vendor/fonts/f16.woff2","vendor/fonts/f17.woff2","vendor/fonts/f18.woff2","vendor/fonts/f19.woff2","vendor/fonts/f2.woff2","vendor/fonts/f3.woff2","vendor/fonts/f4.woff2","vendor/fonts/f5.woff2","vendor/fonts/f6.woff2","vendor/fonts/f7.woff2","vendor/fonts/f8.woff2","vendor/fonts/f9.woff2","vendor/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js","vendor/jspdf/2.5.1/jspdf.umd.min.js","vendor/pdf.js/3.11.174/pdf.min.js","vendor/pdf.js/3.11.174/pdf.worker.min.js","web-shim.js"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('cisel-') && k !== V).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
