// Cisel hors ligne : version 1.1.0-2b4ae6f10e
const V='cisel-1.1.0-2b4ae6f10e',FILES=["./","apple-touch-icon.png","icon-192.png","icon-512.png","manifest.webmanifest","shim-web.js","vendor/fonts.css","vendor/fonts/f0.woff2","vendor/fonts/f1.woff2","vendor/fonts/f10.woff2","vendor/fonts/f11.woff2","vendor/fonts/f12.woff2","vendor/fonts/f13.woff2","vendor/fonts/f14.woff2","vendor/fonts/f15.woff2","vendor/fonts/f16.woff2","vendor/fonts/f17.woff2","vendor/fonts/f18.woff2","vendor/fonts/f19.woff2","vendor/fonts/f2.woff2","vendor/fonts/f3.woff2","vendor/fonts/f4.woff2","vendor/fonts/f5.woff2","vendor/fonts/f6.woff2","vendor/fonts/f7.woff2","vendor/fonts/f8.woff2","vendor/fonts/f9.woff2","vendor/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js","vendor/jspdf/2.5.1/jspdf.umd.min.js","vendor/pdf.js/3.11.174/pdf.min.js","vendor/pdf.js/3.11.174/pdf.worker.min.js"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('cisel-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  // la page : toujours celle du cache (hors ligne), la nouvelle version arrive avec le service worker suivant
  const q=r.mode==='navigate'?'./':r;
  e.respondWith(caches.open(V).then(c=>c.match(q,{ignoreSearch:true}).then(m=>m||fetch(r))))});
