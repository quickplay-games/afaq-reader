/* Afaq Al-Maarifa offline shell. Cache-first for the app shell and images, network-first for pages. */
const V = 'afaq-v4';
const SHELL = ['./', './index.html', './manifest.webmanifest', './assets.css', './icon-192.svg', './icon-512.svg'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.indexOf(V) !== 0).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.hostname.endsWith('blogspot.com') && u.pathname.startsWith('/feeds/')) return; /* feed is cached by the page */
  if (u.origin === location.origin && (r.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('index.html'))) {
    e.respondWith(fetch(r).then(x => { const c = x.clone(); caches.open(V).then(k => k.put(r, c)); return x; }).catch(() => caches.match('./index.html')));
    return;
  }
  if (u.origin === location.origin) {
    e.respondWith(caches.match(r, {ignoreSearch: true}).then(m => m || fetch(r).then(x => { const c = x.clone(); caches.open(V).then(k => k.put(r, c)); return x; }).catch(() => caches.match('./index.html'))));
    return;
  }
  if (u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com') {
    e.respondWith(caches.open(V+'-fonts').then(c=>c.match(r).then(m=>{const f=fetch(r).then(x=>{if(x&&(x.ok||x.type==='opaque'))c.put(r,x.clone());return x;}).catch(()=>m||Response.error());return m||f;})));
    return;
  }
  if (r.destination === 'image') {
    e.respondWith(caches.open(V + '-img').then(c => c.match(r).then(m => m || fetch(r).then(x => { c.put(r, x.clone()); c.keys().then(ks => { if (ks.length > 120) c.delete(ks[0]); }); return x; }).catch(() => Response.error()))));
  }
});
