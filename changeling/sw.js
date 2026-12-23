/* Keeps the app working without a connection when it is served as a plain website. */
const CACHE = 'changeling-1';
const FILES = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icons/icon-192.png', 'vendor/preact-htm.js',
  'js/data/traits.js', 'js/data/contracts.js', 'js/data/reference.js', 'js/rules.js', 'js/store.js', 'js/hedge.js', 'js/ui.js', 'js/app.js',
  ...['tray', 'play', 'traits', 'magic', 'story', 'rules', 'people', 'sheets'].map(f => `js/views/${f}.js`),
  ...['alegreya-sans-latin-400-normal', 'alegreya-sans-latin-400-italic', 'alegreya-sans-latin-500-normal', 'alegreya-sans-latin-700-normal', 'assistant-hebrew-wght-normal', 'grenze-gotisch-latin-wght-normal'].map(f => `fonts/${f}.woff2`)];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
// Only this app's own old caches go: other apps can share the address
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('changeling-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// The network first, so an update shows at once. The saved copy when there is no network.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  // Past the browser's own cache too, so all files come from the same version
  const r = e.request.mode === 'navigate' ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(e.request, { cache: 'no-cache' });
  e.respondWith(r.then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
