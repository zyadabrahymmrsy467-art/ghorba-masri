const CACHE = 'ghorba-v59';
const FILES = ['./','./index.html','./i18n-en.js?v=59','./manifest.json','./icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable-192.png','./icons/icon-maskable-512.png','./icons/apple-touch-icon.png','./icons/favicon.png','./icons/art/home.webp','./icons/art/jobs.webp','./icons/art/housing.webp','./icons/art/community.webp','./icons/art/news.webp','./icons/art/messages.webp','./icons/art/assistant.webp','./icons/art/world.webp','./icons/art/country.webp','./icons/art/tools.webp','./icons/art/saved.webp','./icons/art/advsearch.webp','./icons/art/groups.webp','./icons/art/settings.webp','./icons/art/privacy.webp','./icons/art/notif.webp','./icons/art/expenses.webp','./icons/art/tasks.webp','./icons/art/savedlist.webp','./icons/art/support.webp','./icons/art/prayer.webp','./icons/art/docs.webp','./icons/art/cities.webp','./icons/art/checklist.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req, {cache:'no-cache'}).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; }).catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
});

self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch(_) { try { d = {title:'غربة مصري', body:e.data.text()}; } catch(__) {} }
  const ar = d.lang !== 'en';
  e.waitUntil(self.registration.showNotification(d.title || 'غربة مصري', {body:d.body || '', icon:'icons/icon-192.png', badge:'icons/icon-192.png', tag:d.tag || undefined, lang:ar ? 'ar' : 'en', dir:ar ? 'rtl' : 'ltr', data:{url:d.url || './'}}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  const go = (url.match(/[?&]go=(\w+)/) || [])[1];
  e.waitUntil(self.clients.matchAll({type:'window', includeUncontrolled:true}).then(cs => {
    for(const c of cs){ if(c.url.startsWith(self.registration.scope) && 'focus' in c){ if(go) c.postMessage({go}); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
