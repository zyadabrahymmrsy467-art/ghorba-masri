const CACHE = 'ghorba-v246';
const FILES = ['./','./index.html','./i18n-en.js?v=92','./js/core.js?v=208','./js/extras.js?v=208','./js/sources.js?v=208','./js/lang.js?v=208','./js/guides-push.js?v=208','./js/ios-demo.js?v=208','./js/tips.js?v=208','./js/remote.js?v=208','./js/worldnews.js?v=208','./js/housinglinks.js?v=208','./js/salary.js?v=208','./js/salary-de.js?v=208','./js/salary-es.js?v=208','./js/salary-fr.js?v=208','./js/localsrc.js?v=208','./js/salary-se.js?v=208','./js/salary-be.js?v=208','./js/salary-gulf.js?v=208','./js/salary-uk.js?v=208','./js/salary-au.js?v=208','./js/kommun-rates-2026.json','./fonts/cairo-arabic.woff2','./fonts/cairo-latin.woff2','./manifest.json','./guides.json','./country-guide.json','./tips.json','./icons/icon-192.png','./icons/favicon.png'];
/* map code is fetched in the background after install so the map also works offline; a failure here never blocks the update */
const LATER = ['./map.js?v=142','./vendor/leaflet.js?v=91','./vendor/leaflet.css?v=91','./vendor/images/marker-icon.png','./vendor/images/marker-icon-2x.png','./vendor/images/marker-shadow.png','./vendor/images/layers.png','./vendor/images/layers-2x.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES).then(() => { e.waitUntil(Promise.all(LATER.map(u => c.add(u).catch(() => {})))); })).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  /* live snapshots always come from the network: the app asks for them with no-store, and in the app
     the wrapper answers the first request from its bundled copy - if this worker cached that answer,
     the bundle would stick and the fresh data would never arrive */
  if(/\/live\//.test(new URL(req.url).pathname)) return;
  /* cache first, refresh in the background: instant repeat loads even on a very slow connection */
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req, {cache:'no-cache'}).then(res => { if(res && res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; });
    if(hit){ net.catch(() => {}); return hit; }
    return net.catch(() => /\/audio\//.test(req.url) ? Response.error() : caches.match('./index.html'));
  }));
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
