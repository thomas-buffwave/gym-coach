// Tệp này do tools/build-sw.mjs sinh ra, đừng sửa tay.
const CACHE = 'so-tap-a45127c16e';
const FILES = ["./","fonts/archivo-latin.woff2","fonts/archivo-viet.woff2","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","img/gay.webp","img/gong.webp","img/het.webp","img/nhin.webp","index.html","js/app.js","js/core/backup.js","js/core/coach.js","js/core/engine.js","js/core/exchange.js","js/core/exercises.js","js/core/insight.js","js/core/name.js","js/core/plan.js","js/core/progress.js","js/core/round.js","js/core/safety.js","js/core/sheet.js","js/core/stats.js","js/core/store.js","js/core/timer.js","js/core/warm.js","js/ui/art.js","js/ui/buu.js","js/ui/dom.js","js/ui/fx.js","js/ui/goibuu.js","js/ui/onboarding.js","js/ui/session.js","js/ui/views.js","manifest.webmanifest","sheet.gs","style.css"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('so-tap-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? c.match('./') : fetch(e.request))));
});
