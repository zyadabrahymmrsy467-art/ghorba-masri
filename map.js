/* غربة مصري - الخريطة (تحمّل عند فتح القسم فقط). OpenStreetMap + Leaflet. لا بيانات وهمية. */
(function(){
'use strict';
var G = window.GMMAP = {};
function en(){ try { return localStorage.getItem('gm_lang') === 'en'; } catch(e){ return false; } }
function L(ar, e){ return en() ? e : ar; }
var esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };

/* ---------- الفئات ---------- */
var OSM_CATS = [
  {id:'restaurant', ar:'مطاعم وكافيهات', en:'Restaurants & cafes', color:'#ea580c', q:'nwr["amenity"~"^(restaurant|cafe|fast_food)$"]'},
  {id:'egyptian',   ar:'مطاعم مصرية', en:'Egyptian restaurants', color:'#b91c1c', q:'nwr["amenity"~"^(restaurant|cafe|fast_food)$"]["cuisine"~"egypt"]'},
  {id:'halal',      ar:'مطاعم حلال', en:'Halal food', color:'#16a34a', q:'nwr["amenity"~"^(restaurant|cafe|fast_food)$"]["diet:halal"="yes"]'},
  {id:'doctor',     ar:'أطباء ومستشفيات', en:'Doctors & hospitals', color:'#dc2626', q:'nwr["amenity"~"^(doctors|clinic|hospital|dentist)$"]'},
  {id:'pharmacy',   ar:'صيدليات', en:'Pharmacies', color:'#0d9488', q:'nwr["amenity"="pharmacy"]'},
  {id:'mosque',     ar:'مساجد', en:'Mosques', color:'#15803d', q:'nwr["amenity"="place_of_worship"]["religion"="muslim"]'},
  {id:'embassy',    ar:'سفارات وقنصليات', en:'Embassies & consulates', color:'#1d4ed8', q:'nwr["office"="diplomatic"]'},
  {id:'service',    ar:'خدمات (بنوك، بريد، شرطة)', en:'Services (bank, post, police)', color:'#7c3aed', q:'nwr["amenity"~"^(bank|post_office|police|townhall)$"]'}
];
var APP_CATS = {gathering:['أماكن تجمع المصريين','Egyptian gathering places'], restaurant:['مطعم','Restaurant'], service:['خدمة','Service'], doctor:['طبيب أو عيادة','Doctor or clinic'], housing:['سكن','Housing'], job:['عمل','Work'], other:['أخرى','Other']};
var APP_COLOR = '#0f766e';

var S = G.s = {
  libReady:false, libFailed:false, loading:false, map:null, host:null,
  sel:{}, appOn:true, jobsOn:false, housingOn:false,
  pos:null,            /* موقعي: في الذاكرة فقط، لا يتحفظ ولا يتبعت */
  ref:null,            /* مدينة مختارة يدويًا {name,lat,lon} */
  results:[], resultsMsg:'', osm:[], osmMsg:'', osmBusy:false, osmFailed:false,
  app:null, appFailed:false, appBusy:false,
  card:null, geoAsk:false, geoMsg:'', geoBusy:false, pickMode:false, pick:null,
  layers:{}, tileIdx:0, tileErr:0, tileOk:0, tileMsg:'', theme:'', lastSearchAt:0, searchBusy:false, cityMarkers:[]
};

/* ---------- تحميل المكتبة عند الحاجة ---------- */
G.ensure = function(){
  if(window.L && window.L.map){ S.libReady = true; return Promise.resolve(); }
  if(G._p) return G._p;
  S.loading = true;
  var v = (window.GM_BUILD || '1');
  G._p = new Promise(function(res, rej){
    var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'vendor/leaflet.css?v=' + v; document.head.appendChild(css);
    var js = document.createElement('script'); js.src = 'vendor/leaflet.js?v=' + v;
    js.onload = function(){ S.libReady = true; S.loading = false; res(); };
    js.onerror = function(){ S.libFailed = true; S.loading = false; G._p = null; rej(new Error('lib')); };
    document.head.appendChild(js);
  });
  return G._p;
};

/* ---------- أدوات ---------- */
function rad(x){ return x * Math.PI / 180; }
function dist(a, b){ var R = 6371, dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon); var h = Math.sin(dLat/2)*Math.sin(dLat/2) + Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)*Math.sin(dLon/2); return 2*R*Math.asin(Math.sqrt(h)); }
function fmtDist(km){ if(km < 1) return '~' + (Math.round(km*10)*100) + L(' م',' m'); return '~' + (km < 10 ? km.toFixed(1) : Math.round(km)) + L(' كم',' km'); }
function refPoint(){ return S.pos ? {lat:S.pos.lat, lon:S.pos.lon, kind:'gps'} : (S.ref ? {lat:S.ref.lat, lon:S.ref.lon, kind:'city'} : null); }
function distText(p){
  var r = refPoint(); if(!r) return '';
  return fmtDist(dist(r, p)) + (r.kind === 'city' ? L(' من مركز ' + S.ref.name, ' from the center of ' + S.ref.name) : L(' منك', ' from you'));
}
function geoCache(){ try { return JSON.parse(localStorage.getItem('gm_geo') || '{}') || {}; } catch(e){ return {}; } }
function geoSave(c){ try { localStorage.setItem('gm_geo', JSON.stringify(c)); } catch(e){} }
function fetchJson(url, opts, ms){
  var ctl = new AbortController(); var t = setTimeout(function(){ ctl.abort(); }, ms || 15000);
  opts = opts || {}; opts.signal = ctl.signal;
  return fetch(url, opts).then(function(r){ clearTimeout(t); if(!r.ok) throw new Error('http ' + r.status); return r.json(); }, function(e){ clearTimeout(t); throw e; });
}
function nominatim(q, limit, box){
  var u = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=' + (limit || 6) + '&accept-language=' + (en() ? 'en' : 'ar') + '&q=' + encodeURIComponent(q);
  /* bounded=1 keeps the answer inside the area the user is looking at, instead of mosques in Iran for a Berlin user */
  if(box && box.length === 4) u += '&viewbox=' + box.join(',') + '&bounded=1';
  return fetchJson(u, {headers:{Accept:'application/json'}}, 15000);
}
/* the area a search should stay inside: what the map shows, or the user's own city when the map is still far out */
function searchBox(){
  try{
    if(S.map && S.map.getZoom() >= 11){
      var b = S.map.getBounds();
      return [b.getWest().toFixed(4), b.getNorth().toFixed(4), b.getEast().toFixed(4), b.getSouth().toFixed(4)];
    }
  }catch(e){}
  var pc = profileCity();
  if(pc){ var c = geoCache()[pc.key]; if(c && c[0] != null) return [(+c[1] - 0.25).toFixed(4), (+c[0] + 0.25).toFixed(4), (+c[1] + 0.25).toFixed(4), (+c[0] - 0.25).toFixed(4)]; }
  return null;
}

/* ---------- الطبقات والتلاشي ---------- */
function tileProviders(){
  var dark = document.documentElement.getAttribute('data-theme') === 'dark';
  var cattr = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>';
  var carto = {name:dark ? 'CARTO Dark Matter' : 'CARTO Voyager', url:'https://{s}.basemaps.cartocdn.com/' + (dark ? 'dark_all' : 'rastertiles/voyager') + '/{z}/{x}/{y}{r}.png?key=cb1_5lh0_1_f233f5da77a0a8fd552e3ef3', attr:cattr, sub:'abcd', inv:false};
  var osm = {name:'OpenStreetMap', url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attr:'&copy; OpenStreetMap', inv:dark};
  var fr = {name:'OSM France', url:'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', attr:'&copy; OpenStreetMap &copy; HOT', sub:'abc', inv:dark};
  return [carto, osm, fr];
}
function setTiles(){
  if(!S.map) return;
  var ps = tileProviders(), p = ps[S.tileIdx % ps.length];
  if(S.layers.tiles){ S.map.removeLayer(S.layers.tiles); }
  S.tileErr = 0; S.tileOk = 0;
  var opts = {maxZoom:19, attribution:p.attr, subdomains:p.sub || 'abc', crossOrigin:true, detectRetina:true};
  var tl = window.L.tileLayer(p.url, opts);
  tl.on('tileload', function(){ S.tileOk++; if(S.tileMsg && S.tileOk > 2){ S.tileMsg = ''; var m = document.getElementById('gmMapMsg'); if(m) m.hidden = true; } });
  tl.on('tileerror', function(){
    S.tileErr++;
    if(S.tileErr >= 4 && S.tileOk === 0){
      if(S.tileIdx < ps.length - 1){ S.tileIdx++; setTiles(); }
      else { S.tileMsg = L('الخريطة بطيئة أو لا تحمّل بسبب الاتصال. تأكد من الإنترنت أو جرّب لاحقًا.', 'The map tiles are not loading. Check your connection or try later.'); var m = document.getElementById('gmMapMsg'); if(m){ m.hidden = false; m.textContent = S.tileMsg; } }
    }
  });
  tl.addTo(S.map); S.layers.tiles = tl; S.theme = document.documentElement.getAttribute('data-theme') || '';
  S.host.classList.toggle('gm-inv', !!p.inv);
}
function mkIcon(color, big, txt){
  return window.L.divIcon({className:'gm-mk-wrap', html:'<span class="gm-mk' + (big ? ' gm-mk-app' : '') + '" style="background:' + color + '">' + (txt || '') + '</span>', iconSize:big ? [30,30] : [22,22], iconAnchor:big ? [15,15] : [11,11]});
}

/* ---------- تركيب الخريطة ---------- */
G.mount = function(){
  var slot = document.getElementById('gmMapSlot'); if(!slot) return;
  if(S.libFailed){ slot.innerHTML = '<div class="empty">' + L('تعذّر تحميل الخريطة. تأكد من الإنترنت ثم أعد المحاولة.', 'Could not load the map. Check your connection and retry.') + '<div class="row" style="justify-content:center;margin-top:8px"><button class="btn btn-primary" type="button" data-action="x_mpRetry">' + L('إعادة المحاولة','Retry') + '</button></div></div>'; return; }
  if(!S.libReady){ slot.innerHTML = '<div class="empty">' + L('جاري تحميل الخريطة...', 'Loading the map...') + '</div>'; G.ensure().then(function(){ if(state.view === 'map') render(); }, function(){ if(state.view === 'map') render(); }); return; }
  if(!S.host){
    S.host = document.createElement('div'); S.host.id = 'gmMapHost'; S.host.setAttribute('dir', 'ltr');
    S.host.innerHTML = '<div id="gmMapMsg" class="gm-mapmsg" hidden></div>';
    var cv = document.createElement('div'); cv.className = 'gm-canvas'; S.host.appendChild(cv);
    slot.appendChild(S.host);
    var c0 = [30, 20], z0 = 2, ge = geoCache(), pc = profileCity();
    if(pc && ge[pc.key]){ c0 = [ge[pc.key][0], ge[pc.key][1]]; z0 = 11; S.ref = {name:pc.city, lat:c0[0], lon:c0[1]}; }
    S.map = window.L.map(cv, {center:c0, zoom:z0, minZoom:2, worldCopyJump:true, zoomControl:true, attributionControl:true});
    S.map.attributionControl.setPrefix(false);
    S.layers.app = window.L.layerGroup().addTo(S.map); S.layers.osm = window.L.layerGroup().addTo(S.map); S.layers.me = window.L.layerGroup().addTo(S.map); S.layers.city = window.L.layerGroup().addTo(S.map);
    setTiles();
    S.map.on('click', function(e){ if(S.pickMode){ S.pick = {lat:e.latlng.lat, lon:e.latlng.lng}; S.pickMode = false; drawPick(); G.openAddForm(true); } });
    S.map.on('moveend', updateHint);
    /* when a category is selected, moving or zooming the map searches the new area (debounced; skipped while a search is running) */
    S.map.on('moveend', function(){ if(S.osmBusy) return; if(!OSM_CATS.some(function(c){ return S.sel[c.id]; })) return; clearTimeout(G._mt); G._mt = setTimeout(function(){ if(!S.osmBusy) G.searchHere(); }, 900); });
    if(pc && !ge[pc.key]) geocodeProfileCity(pc);
    loadApp(); drawAll();
  } else {
    slot.appendChild(S.host);
    var th = document.documentElement.getAttribute('data-theme') || '';
    if(th !== S.theme){ S.tileIdx = 0; setTiles(); }
  }
  setTimeout(function(){ if(S.map) S.map.invalidateSize(); }, 60);
  updateHint();
};
function profileCity(){
  try { var p = data.profile; if(!p || !p.city) return null; return {city:p.city, country:p.country, key:(p.country + '|' + p.city)}; } catch(e){ return null; }
}
function geocodeProfileCity(pc){
  nominatim(pc.city + ', ' + pc.country, 1).then(function(r){
    if(!r || !r[0]) return;
    var c = geoCache(); c[pc.key] = [+r[0].lat, +r[0].lon]; geoSave(c);
    if(!S.pos && S.map){ S.ref = {name:pc.city, lat:+r[0].lat, lon:+r[0].lon}; S.map.setView([+r[0].lat, +r[0].lon], 11); drawAll(); refreshPanel(); }
  }).catch(function(){});
}
function updateHint(){
  var h = document.getElementById('gmZoomHint'); if(!h || !S.map) return;
  h.hidden = S.map.getZoom() >= 12;
}

/* ---------- موقعي (GPS) ---------- */
G.askLocation = function(){ S.geoAsk = true; S.geoMsg = ''; refreshPanel(); };
G.cancelAsk = function(){ S.geoAsk = false; refreshPanel(); };
G.useLocation = function(){
  S.geoAsk = false;
  if(!navigator.geolocation){ S.geoMsg = L('جهازك أو متصفحك لا يدعم تحديد الموقع. اكتب اسم مدينتك في البحث.', 'Your browser does not support location. Search for your city instead.'); refreshPanel(); return; }
  S.geoBusy = true; S.geoMsg = ''; refreshPanel();
  navigator.geolocation.getCurrentPosition(function(p){
    S.geoBusy = false;
    S.pos = {lat:p.coords.latitude, lon:p.coords.longitude, acc:p.coords.accuracy};
    S.geoMsg = L('تم تحديد موقعك. الموقع في ذاكرة الصفحة فقط ولا يتحفظ ولا يتبعت لأي حد.', 'Your location was found. It stays in this page only: not saved, not sent to anyone.');
    drawMe(); if(S.map) S.map.setView([S.pos.lat, S.pos.lon], Math.max(S.map.getZoom(), 14)); drawAll(); refreshPanel();
  }, function(err){
    S.geoBusy = false;
    var c = err && err.code;
    S.geoMsg = c === 1 ? L('رفضت إذن الموقع. تقدر تكمل بدونه: اكتب اسم مدينتك في البحث. ولو غيّرت رأيك، فعّل الإذن من إعدادات الموقع في المتصفح.', 'Location permission was denied. You can continue without it: search for your city. To change your mind, allow location in the browser site settings.')
      : c === 2 ? L('تعذّر تحديد موقعك الآن (الإشارة ضعيفة أو الخدمة مقفولة). جرّب مرة ثانية أو اكتب مدينتك.', 'Your position is unavailable right now (weak signal or location is off). Try again or search for your city.')
      : L('انتهت المهلة قبل تحديد موقعك. جرّب مرة ثانية أو اكتب مدينتك.', 'Timed out before finding your position. Try again or search for your city.');
    refreshPanel();
  }, {enableHighAccuracy:false, timeout:15000, maximumAge:60000});
};
G.stopLocation = function(){
  S.pos = null; S.geoMsg = L('تم إيقاف استخدام موقعك ومسحه من الصفحة. (لو عايز تسحب الإذن نفسه، من إعدادات الموقع في المتصفح.)', 'Your location was cleared and is no longer used. (To remove the permission itself, use the browser site settings.)');
  if(S.layers.me) S.layers.me.clearLayers(); drawAll(); refreshPanel();
};
G.goMe = function(){ if(S.pos && S.map){ S.map.setView([S.pos.lat, S.pos.lon], Math.max(S.map.getZoom(), 15)); } else G.askLocation(); };
function drawMe(){
  if(!S.layers.me) return; S.layers.me.clearLayers(); if(!S.pos) return;
  window.L.circle([S.pos.lat, S.pos.lon], {radius:Math.min(S.pos.acc || 50, 3000), color:'#2563eb', weight:1, fillOpacity:.1}).addTo(S.layers.me);
  window.L.marker([S.pos.lat, S.pos.lon], {icon:mkIcon('#2563eb', false, ''), keyboard:false}).addTo(S.layers.me).bindTooltip(L('موقعي', 'My location'));
}
function drawPick(){
  if(S.layers.pick){ S.map.removeLayer(S.layers.pick); S.layers.pick = null; }
  if(S.pick && S.map) S.layers.pick = window.L.marker([S.pick.lat, S.pick.lon], {icon:mkIcon('#f59e0b', true, '+')}).addTo(S.map);
}

/* ---------- البحث عن مدينة/منطقة ---------- */
var CAT_WORDS = [
  {id:'mosque', re:/مسجد|جامع|mosque|masjid/i},
  {id:'halal', re:/حلال|halal/i},
  {id:'egyptian', re:/مصري|مصرية|egyptian/i},
  {id:'restaurant', re:/مطعم|مطاعم|كافيه|قهوة|restaurant|cafe/i},
  {id:'doctor', re:/دكتور|طبيب|اطباء|أطباء|مستشفى|doctor|clinic|hospital/i},
  {id:'pharmacy', re:/صيدلية|صيدليات|pharmacy/i},
  {id:'embassy', re:/سفارة|قنصلية|embassy|consulate/i},
  {id:'service', re:/بنك|بريد|شرطة|bank|post office|police/i}
];
function catFromQuery(q){
  for(var i = 0; i < CAT_WORDS.length; i++){ if(CAT_WORDS[i].re.test(q)) return CAT_WORDS[i].id; }
  return null;
}
G.search = function(q){
  q = (q || '').trim(); if(q.length < 2 || S.searchBusy) return;
  var cat = catFromQuery(q);
  if(cat){
    /* "مسجد" is a category, not a place name: look for mosques around here instead of geocoding the word */
    var c = OSM_CATS.filter(function(x){ return x.id === cat; })[0];
    if(c){
      S.sel = {}; S.sel[cat] = true; S.results = []; S.searchBusy = false;
      S.osmMsg = L('بندوّر عن ' + c.ar + ' في المنطقة اللي انت فيها...', 'Looking for ' + c.en + ' in your area...');
      refreshPanel(); G.searchHere(); return;
    }
  }
  if(Date.now() - S.lastSearchAt < 1100) return;
  S.lastSearchAt = Date.now(); S.searchBusy = true; S.results = []; S.resultsMsg = L('جاري البحث...', 'Searching...'); refreshPanel();
  var box = searchBox();
  var map1 = function(r){ return (r || []).map(function(x){ return {name:x.display_name, lat:+x.lat, lon:+x.lon, bb:x.boundingbox ? x.boundingbox.map(Number) : null}; }); };
  nominatim(q, 6, box).then(function(r){
    var got = map1(r);
    if(got.length || !box){ S.searchBusy = false; S.results = got; S.resultsMsg = got.length ? '' : L('ما لقيناش نتائج. جرّب كتابة اسم تاني أو بالإنجليزية.', 'No results. Try another spelling or English.'); refreshPanel(); return null; }
    /* nothing inside the area: say so, and only then look wider */
    S.resultsMsg = L('مفيش نتيجة جوه المنطقة اللي انت فيها. بنجرّب برّاها...', 'Nothing inside your area. Looking further afield...'); refreshPanel();
    return nominatim(q, 6).then(function(r2){
      S.searchBusy = false; S.results = map1(r2);
      S.resultsMsg = S.results.length ? L('النتايج دي من برّه المنطقة اللي انت فيها.', 'These results are outside your area.') : L('ما لقيناش نتائج. جرّب كتابة اسم تاني أو بالإنجليزية.', 'No results. Try another spelling or English.');
      refreshPanel();
    });
  }).catch(function(){ S.searchBusy = false; S.resultsMsg = L('تعذّر البحث الآن (الاتصال أو الخدمة). جرّب بعد شريط.', 'Search failed (connection or service). Try again shortly.'); refreshPanel(); });
};
G.pickResult = function(i){
  var r = S.results[i]; if(!r || !S.map) return;
  var nm = r.name.split(',')[0];
  S.ref = {name:nm, lat:r.lat, lon:r.lon};
  if(r.bb && r.bb.length === 4) S.map.fitBounds([[r.bb[0], r.bb[2]], [r.bb[1], r.bb[3]]], {maxZoom:14}); else S.map.setView([r.lat, r.lon], 12);
  S.results = []; S.resultsMsg = ''; drawAll(); refreshPanel();
};
G.goCity = function(){
  var pc = profileCity(); if(!pc) return; var c = geoCache();
  if(c[pc.key]){ S.ref = {name:pc.city, lat:c[pc.key][0], lon:c[pc.key][1]}; S.map.setView(c[pc.key], 12); drawAll(); refreshPanel(); }
  else geocodeProfileCity(pc);
};

/* ---------- أماكن مسجلة في التطبيق ---------- */
function SHs(){ return (window.EXT && EXT.sb && EXT.sb.SH) || null; }
function loadApp(force){
  if(S.appBusy || (S.app && !force)) return; S.appBusy = true; S.appFailed = false;
  var tk = null;
  Promise.resolve((SHs() && SHs().session) ? EXT.sb.sbToken() : null).then(function(t){
    tk = t; return EXT.sb.sbFetch('/rest/v1/places?select=id,user_id,name,category,country,city,area,lat,lon,description,contact,website,status,created_at&order=created_at.desc&limit=500', {}, tk);
  }).then(function(r){
    S.appBusy = false;
    if(!r.ok || !Array.isArray(r.json)){ S.appFailed = true; S.app = null; }
    else { S.appAt = Date.now(); S.app = r.json.filter(function(p){ return p.status === 'approved' || (SHs().session && p.user_id === SHs().session.user_id); }); }
    drawAll(); refreshPanel();
  }).catch(function(){ S.appBusy = false; S.appFailed = true; S.app = null; refreshPanel(); });
}
function drawApp(){
  var g = S.layers.app; if(!g) return; g.clearLayers();
  if(!S.appOn || !S.app) return;
  S.app.forEach(function(p){
    var m = window.L.marker([p.lat, p.lon], {icon:mkIcon(p.status === 'approved' ? APP_COLOR : '#9ca3af', true, '&#9733;'), keyboard:true, title:p.name});
    m.on('click', function(){ S.card = {t:'app', p:p}; refreshCard(); });
    m.addTo(g);
  });
}

/* ---------- أماكن قريبة من OpenStreetMap (Overpass) ---------- */
var OVP = ['https://overpass.openstreetmap.fr/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
var ovCache = {};
G.toggleCat = function(id){ S.sel[id] = !S.sel[id]; refreshPanel(); clearTimeout(G._t); G._t = setTimeout(G.searchHere, 800); };
G.searchHere = function(){
  if(!S.map) return;
  var ids = OSM_CATS.filter(function(c){ return S.sel[c.id]; });
  if(!ids.length){ S.osm = []; S.osmMsg = ''; drawOsm(); refreshPanel(); return; }
  if(S.map.getZoom() < 12){
    /* the city view opens at zoom 11, so a first tap on a category used to dead-end: zoom in for the user and search (moveend runs the search again) */
    if(S.map.getZoom() >= 9){ S.osmMsg = L('جاري التقريب والبحث...', 'Zooming in and searching...'); refreshPanel(); S.map.setView(S.map.getCenter(), 13); return; }
    S.osmMsg = L('قرّب الخريطة أكثر (مستوى مدينة أو حي) عشان نبحث عن الأماكن القريبة.', 'Zoom in to city or neighbourhood level to search nearby places.'); refreshPanel(); return;
  }
  var b = S.map.getBounds(), st = 0.005;
  var s = Math.floor(b.getSouth()/st)*st, w = Math.floor(b.getWest()/st)*st, n = Math.ceil(b.getNorth()/st)*st, e = Math.ceil(b.getEast()/st)*st;
  if((n - s) > 0.35 || (e - w) > 0.35){ S.osmMsg = L('الجزء الظاهر كبير. قرّب أكثر.', 'The visible area is too large. Zoom in.'); refreshPanel(); return; }
  var bb = '(' + s.toFixed(3) + ',' + w.toFixed(3) + ',' + n.toFixed(3) + ',' + e.toFixed(3) + ')';
  var q = '[out:json][timeout:25];(' + ids.map(function(c){ return c.q + bb + ';'; }).join('') + ');out center 80;';
  var key = q; if(ovCache[key] && Date.now() - ovCache[key].at < 300000){ useOsm(ovCache[key].els, ids); return; }
  S.osmBusy = true; S.osmFailed = false; S.osmMsg = L('جاري البحث في OpenStreetMap...', 'Searching OpenStreetMap...'); refreshPanel();
  var i = 0;
  (function next(){
    if(i >= OVP.length){
      /* every public mirror failed: say so plainly, offer a retry, and give a way to see the area anyway */
      S.osmBusy = false; S.osmFailed = true;
      S.osmMsg = L('خدمة الأماكن (OpenStreetMap) مشغولة أو مش متاحة دلوقتي. جرّب تاني بعد شوية، أو افتح المنطقة على خريطة OpenStreetMap نفسها.', 'The places service (OpenStreetMap) is busy or unavailable right now. Try again in a bit, or open the area on OpenStreetMap itself.');
      refreshPanel(); return;
    }
    var n = i + 1;
    S.osmMsg = (n === 1)
      ? L('جاري البحث في OpenStreetMap...', 'Searching OpenStreetMap...')
      : L('بنحاول مصدر تاني للأماكن... (' + n + ' من ' + OVP.length + ')', 'Trying another places source... (' + n + ' of ' + OVP.length + ')');
    refreshPanel();
    /* 8 seconds per mirror: a mirror that hangs must not freeze the screen for fifteen */
    fetchJson(OVP[i++], {method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8', Accept:'application/json'}, body:'data=' + encodeURIComponent(q)}, 8000).then(function(j){
      if(!j || !Array.isArray(j.elements)) throw new Error('bad');
      ovCache[key] = {at:Date.now(), els:j.elements}; S.osmFailed = false; useOsm(j.elements, ids);
    }).catch(function(){ next(); });
  })();
};
function useOsm(els, ids){
  S.osmBusy = false;
  S.osm = els.map(function(x){
    var lat = x.lat != null ? x.lat : (x.center && x.center.lat), lon = x.lon != null ? x.lon : (x.center && x.center.lon); var t = x.tags || {};
    if(lat == null || lon == null) return null;
    var cat = null; ids.forEach(function(c){ if(!cat && matchCat(c.id, t)) cat = c; });
    var name = t['name:' + (en() ? 'en' : 'ar')] || t.name || '';
    return {id:x.type + '/' + x.id, lat:lat, lon:lon, name:name, cat:cat || ids[0], tags:t};
  }).filter(function(x){ return x; });
  S.osmMsg = S.osm.length ? '' : L('ما لقيناش أماكن من النوع ده في الجزء الظاهر (حسب بيانات OpenStreetMap). جرّب منطقة تانية.', 'No places of this type in the visible area (per OpenStreetMap data). Try another area.');
  drawOsm(); refreshPanel();
}
function matchCat(id, t){
  var a = t.amenity || '';
  if(id === 'egyptian') return /egypt/.test(t.cuisine || '') && /^(restaurant|cafe|fast_food)$/.test(a);
  if(id === 'halal') return t['diet:halal'] === 'yes' && /^(restaurant|cafe|fast_food)$/.test(a);
  if(id === 'restaurant') return /^(restaurant|cafe|fast_food)$/.test(a);
  if(id === 'doctor') return /^(doctors|clinic|hospital|dentist)$/.test(a);
  if(id === 'pharmacy') return a === 'pharmacy';
  if(id === 'mosque') return a === 'place_of_worship' && t.religion === 'muslim';
  if(id === 'embassy') return t.office === 'diplomatic';
  if(id === 'service') return /^(bank|post_office|police|townhall)$/.test(a);
  return false;
}
function scrollCardIntoView(){
  try{ var el = document.getElementById('gmMapCard'); if(el && el.scrollIntoView) el.scrollIntoView({block:'nearest', behavior:'smooth'}); }catch(e){}
}
function osmLabel(p){
  if(p.name) return p.name;
  /* no name in OSM for this place: say what it is rather than invent one */
  return L('مكان بدون اسم (' + (p.cat ? p.cat.ar : '') + ')', 'Unnamed place (' + (p.cat ? p.cat.en : '') + ')');
}
function renderOsmList(){
  var el = document.getElementById('gmOsmList'); if(!el) return;
  if(!S.osm.length){ el.innerHTML = ''; el.hidden = true; return; }
  el.hidden = false;
  var c = S.map ? S.map.getCenter() : null;
  var rows = S.osm.map(function(p, i){
    var d = '';
    if(c && window.L){ try{ d = (window.L.latLng(p.lat, p.lon).distanceTo(c) / 1000).toFixed(1) + ' ' + L('كم', 'km'); }catch(e){} }
    return '<button type="button" class="gm-osm-row" data-action="x_mpOsmRow" data-id="' + i + '">'
      + '<i class="gm-dot" style="background:' + (p.cat ? p.cat.color : '#0f766e') + '"></i>'
      + '<span class="gm-osm-name">' + esc(osmLabel(p)) + '</span>'
      + (d ? '<span class="gm-osm-dist">' + esc(d) + '</span>' : '')
      + '</button>';
  }).join('');
  el.innerHTML = '<div class="gm-osm-h">' + esc(L('الأماكن اللي لقيناها (' + S.osm.length + ')', 'Places found (' + S.osm.length + ')')) + '</div>' + rows;
}
function drawOsm(){
  var g = S.layers.osm; if(!g) return; g.clearLayers();
  S.osm.forEach(function(p, i){
    var m = window.L.marker([p.lat, p.lon], {icon:mkIcon(p.cat.color, false, ''), keyboard:true, title:p.name || ''});
    /* the name and address have to be readable where the user tapped, not only in a card further down the page */
    var t = p.tags || {};
    var addr = [t['addr:street'] && (t['addr:street'] + (t['addr:housenumber'] ? ' ' + t['addr:housenumber'] : '')), t['addr:postcode'], t['addr:city']].filter(Boolean).join(', ');
    var nm = p.name || L('(بدون اسم في OpenStreetMap)', '(unnamed in OpenStreetMap)');
    var pop = '<div dir="' + (en() ? 'ltr' : 'rtl') + '" style="min-width:150px"><b>' + esc(nm) + '</b>'
      + (addr ? '<div class="small" style="margin-top:2px">' + esc(addr) + '</div>' : '')
      + '<div class="small" style="margin-top:4px"><a target="_blank" rel="noopener noreferrer" href="https://www.openstreetmap.org/directions?to=' + p.lat + ',' + p.lon + '">' + esc(L('الاتجاهات', 'Directions')) + '</a></div></div>';
    m.bindPopup(pop, {closeButton:true, autoPan:true, maxWidth:240});
    m.on('click', function(){ S.card = {t:'osm', p:p}; refreshCard(); m.openPopup(); scrollCardIntoView(); });
    p._m = m;
    m.addTo(g);
  });
  renderOsmList();
}

/* ---------- وظائف وسكن على مستوى المدينة (من بيانات التطبيق الحقيقية) ---------- */
function pinned(x){ return typeof x.lat === 'number' && typeof x.lon === 'number' && isFinite(x.lat) && isFinite(x.lon); }
function cityCounts(kind){
  var l = (window.EXT && EXT.sb && EXT.sb.slList) ? EXT.sb.slList(kind) : null; if(!l) return null;
  var m = {};
  l.forEach(function(x){ if(!x.city || !x.country || pinned(x)) return; var k = x.country + '|' + x.city; m[k] = (m[k] || 0) + 1; });
  return Object.keys(m).map(function(k){ var p = k.split('|'); return {country:p[0], city:p[1], n:m[k], key:k}; }).sort(function(a,b){ return b.n - a.n; }).slice(0, 10);
}
G.toggleLayer = function(which){
  S[which] = !S[which];
  if(which === 'appOn') drawApp(); else drawCityLayers();
  refreshPanel();
};
function drawCityLayers(){
  var g = S.layers.city; if(!g) return; g.clearLayers();
  [['jobsOn','jobs','وظيفة','job(s)','#2563eb','jobs'], ['housingOn','housing','إعلان سكن','housing listing(s)','#d97706','housing']].forEach(function(cfg){
    if(!S[cfg[0]]) return;
    if(window.EXT && EXT.sb && EXT.sb.slEnsure) { try { EXT.sb.slEnsure(cfg[1]); } catch(e){} }
    var all = (EXT.sb.slList && EXT.sb.slList(cfg[1])) || [];
    all.filter(pinned).slice(0, 300).forEach(function(it){
      var mk = window.L.marker([it.lat, it.lon], {icon:mkIcon(cfg[4], false, ''), keyboard:true, title:it.title});
      mk.on('click', function(){ S.card = {t:'item', kind:cfg[5], it:it}; refreshCard(); });
      mk.addTo(g);
    });
    var list = cityCounts(cfg[1]); if(!list){ return; }
    var ge = geoCache(), todo = [];
    list.forEach(function(c){
      if(ge[c.key]) addCityMarker(c, ge[c.key], cfg); else todo.push(c);
    });
    (function seq(i){
      if(i >= todo.length || !S[cfg[0]]) return;
      setTimeout(function(){
        nominatim(todo[i].city + ', ' + todo[i].country, 1).then(function(r){
          if(r && r[0]){ var c = geoCache(); c[todo[i].key] = [+r[0].lat, +r[0].lon]; geoSave(c); if(S[cfg[0]]) addCityMarker(todo[i], c[todo[i].key], cfg); }
        }).catch(function(){}).then(function(){ seq(i + 1); });
      }, 1200);
    })(0);
  });
}
function addCityMarker(c, ll, cfg){
  var g = S.layers.city; if(!g) return;
  var m = window.L.marker(ll, {icon:mkIcon(cfg[4], true, String(c.n)), keyboard:true, title:c.city});
  m.on('click', function(){ S.card = {t:'city', c:c, kind:cfg[5], ll:ll}; refreshCard(); });
  m.addTo(g);
}
function drawAll(){ drawApp(); drawOsm(); drawMe(); drawCityLayers(); }

/* ---------- واجهة ---------- */
function chip(on, act, id, label, color){
  return '<button type="button" class="' + (on ? 'active' : '') + '" data-action="' + act + '" data-id="' + esc(id) + '">' + (color ? '<i class="gm-dot" style="background:' + color + '"></i>' : '') + esc(label) + '</button>';
}
function panelHtml(){
  var h = '';
  h += '<form class="gm-search" data-form="x_mpSearch"><input name="q" type="search" placeholder="' + esc(L('ابحث عن دولة أو مدينة أو منطقة', 'Search a country, city or area')) + '" autocomplete="off" maxlength="120"><button type="submit" class="btn btn-primary">' + esc(L('بحث', 'Search')) + '</button></form>';
  if(S.resultsMsg) h += '<div class="muted small" style="margin:6px 2px">' + esc(S.resultsMsg) + '</div>';
  if(S.results.length) h += '<div class="gm-results">' + S.results.map(function(r, i){ return '<button type="button" data-action="x_mpPick" data-id="' + i + '">' + esc(r.name) + '</button>'; }).join('') + '</div>';
  h += '<div class="row gm-actions"><button type="button" class="btn btn-ghost btn-sm" data-action="x_mpMe">' + esc(L('موقعي الحالي', 'My location')) + '</button>';
  var pc = profileCity(); if(pc) h += '<button type="button" class="btn btn-ghost btn-sm" data-action="x_mpCity">' + esc(L('مدينتي: ', 'My city: ') + pc.city) + '</button>';
  if(S.pos) h += '<button type="button" class="btn btn-ghost btn-sm" data-action="x_mpStop">' + esc(L('إيقاف الموقع ومسحه', 'Stop and clear my location')) + '</button>';
  h += '</div>';
  if(S.geoAsk) h += '<div class="card gm-ask"><strong>' + esc(L('نطلب موقعك ليه؟', 'Why we ask for your location')) + '</strong><p class="small" style="margin:6px 0">' + esc(L('عشان نوريك مكانك على الخريطة ونحسب المسافة للأماكن القريبة. الموقع بيتقرأ مرة واحدة لما تضغط، وبيفضل في الصفحة بس: مش بيتحفظ ومش بيتبعت لأي مستخدم تاني ولا بنسجّل تحركاتك. ممكن توقفه في أي وقت.', 'We use it once to show where you are and to compute distances to nearby places. It stays in this page only: it is not saved, not shared with other users, and your movements are not recorded. You can stop it any time.')) + '</p><div class="row"><button type="button" class="btn btn-primary btn-sm" data-action="x_mpUse">' + esc(L('اسمح واستخدم موقعي', 'Allow and use my location')) + '</button><button type="button" class="btn btn-ghost btn-sm" data-action="x_mpNo">' + esc(L('لا، هكتب مدينتي', 'No, I will type my city')) + '</button></div></div>';
  if(S.geoBusy) h += '<div class="muted small" style="margin:6px 2px">' + esc(L('جاري تحديد موقعك...', 'Finding your position...')) + '</div>';
  if(S.geoMsg) h += '<div class="info-box small" style="margin:6px 0">' + esc(S.geoMsg) + '</div>';
  h += '<div class="chips wrap gm-chips">' + chip(S.appOn, 'x_mpLayer', 'appOn', L('أماكن التطبيق', 'App places'), APP_COLOR) + chip(S.jobsOn, 'x_mpLayer', 'jobsOn', L('وظائف (بالمدينة)', 'Jobs (by city)'), '#2563eb') + chip(S.housingOn, 'x_mpLayer', 'housingOn', L('سكن (بالمدينة)', 'Housing (by city)'), '#d97706') + '</div>';
  h += '<div class="chips wrap gm-chips">' + OSM_CATS.map(function(c){ return chip(!!S.sel[c.id], 'x_mpCat', c.id, en() ? c.en : c.ar, c.color); }).join('') + '</div>';
  if(S.osmMsg) h += '<div class="muted small" style="margin:4px 2px">' + esc(S.osmMsg) + '</div>';
  if(S.osmFailed){
    h += '<div class="row" style="margin:4px 2px;gap:8px;flex-wrap:wrap">'
      + '<button type="button" class="btn btn-primary btn-sm" data-action="x_mpOsmRetry">' + esc(L('جرّب تاني', 'Try again')) + '</button>'
      + '<button type="button" class="btn btn-ghost btn-sm" data-action="x_mpOsmMap">' + esc(L('افتح المنطقة على OpenStreetMap', 'Open the area on OpenStreetMap')) + '</button>'
      + '</div>';
  }
  if(S.appFailed) h += '<div class="muted small" style="margin:4px 2px">' + esc(L('تعذّر تحميل أماكن التطبيق.', 'Could not load app places.')) + ' <button type="button" class="btn btn-ghost btn-sm" data-action="x_mpReload">' + esc(L('إعادة', 'Retry')) + '</button></div>';
  else if(S.app && S.appOn && !S.app.length) h += '<div class="muted small" style="margin:4px 2px">' + esc(L('لسه ما فيش أماكن مسجلة من الأعضاء. ضيف أول مكان!', 'No member-registered places yet. Add the first one!')) + '</div>';
  return h;
}
function cardHtml(){
  var c = S.card; if(!c) return '';
  var h = '<div class="card gm-card"><button type="button" class="gm-x" data-action="x_mpCardX" aria-label="close">&times;</button>';
  if(c.t === 'app'){
    var p = c.p, ct = APP_CATS[p.category] || APP_CATS.other;
    h += '<strong>' + esc(p.name) + '</strong><div class="row" style="margin:6px 0"><span class="badge">' + esc(L(ct[0], ct[1])) + '</span>' + (p.status !== 'approved' ? '<span class="badge badge-demo">' + esc(L('قيد مراجعة الإدارة (ظاهر لك فقط)', 'Pending review (only you see it)')) + '</span>' : '<span class="badge badge-verified">' + esc(L('مسجل في التطبيق', 'Registered in the app')) + '</span>') + '</div>';
    h += '<div class="small">' + esc([p.area, p.city, p.country].filter(Boolean).join(' - ')) + '</div>';
    var d = distText(p); if(d) h += '<div class="small muted">' + esc(d) + '</div>';
    if(p.description) h += '<p class="small" style="margin:6px 0;white-space:pre-wrap">' + esc(p.description) + '</p>';
    if(p.contact) h += '<div class="small">' + esc(L('التواصل: ', 'Contact: ')) + esc(p.contact) + '</div>';
    h += '<div class="row" style="margin-top:8px">' + (p.website ? '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener noreferrer nofollow" href="' + esc(p.website) + '">' + esc(L('الموقع', 'Website')) + '</a>' : '') + '<button type="button" class="btn btn-primary btn-sm" data-action="x_mpService" data-id="' + esc(p.id) + '">' + esc(L('صفحة الخدمة', 'Service page')) + '</button></div>';
  } else if(c.t === 'osm'){
    var o = c.p, t = o.tags, cn = en() ? c.p.cat.en : c.p.cat.ar;
    h += '<strong>' + esc(o.name || L('(بدون اسم في OpenStreetMap)', '(unnamed in OpenStreetMap)')) + '</strong><div class="row" style="margin:6px 0"><span class="badge">' + esc(cn) + '</span><span class="badge badge-remote">OpenStreetMap</span>' + (t.country === 'EG' ? '<span class="badge badge-verified">' + esc(L('تمثل مصر', 'Represents Egypt')) + '</span>' : '') + '</div>';
    var addr = [t['addr:street'] && (t['addr:street'] + (t['addr:housenumber'] ? ' ' + t['addr:housenumber'] : '')), t['addr:city']].filter(Boolean).join(', ');
    if(addr) h += '<div class="small">' + esc(addr) + '</div>';
    var d2 = distText(o); if(d2) h += '<div class="small muted">' + esc(d2) + '</div>';
    if(t.opening_hours) h += '<div class="small">' + esc(L('المواعيد: ', 'Hours: ')) + esc(t.opening_hours) + '</div>';
    var ph = t.phone || t['contact:phone']; if(ph) h += '<div class="small" dir="ltr" style="text-align:start">' + esc(ph) + '</div>';
    var web = t.website || t['contact:website']; var safeWeb = web && /^https?:\/\//i.test(web) ? web : '';
    h += '<div class="row" style="margin-top:8px">' + (safeWeb ? '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener noreferrer nofollow" href="' + esc(safeWeb) + '">' + esc(L('الموقع', 'Website')) + '</a>' : '') + '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener noreferrer" href="https://www.openstreetmap.org/' + esc(o.id) + '">' + esc(L('التفاصيل على OSM', 'Details on OSM')) + '</a></div>';
  } else if(c.t === 'item'){
    var it = c.it, isJb = c.kind === 'jobs';
    h += '<strong>' + esc(it.title) + '</strong><div class="row" style="margin:6px 0"><span class="badge">' + esc(isJb ? L('وظيفة', 'Job') : L('سكن', 'Housing')) + '</span>' + ((isJb ? it.field : it.kind) ? '<span class="badge badge-remote">' + esc(isJb ? it.field : it.kind) + '</span>' : '') + '<span class="badge badge-verified">' + esc(L('موقع دقيق حدده صاحب الإعلان', 'Exact pin set by the poster')) + '</span></div>';
    h += '<div class="small">' + esc([it.city, it.country].filter(Boolean).join(' - ')) + '</div>';
    var dd = distText(it); if(dd) h += '<div class="small muted">' + esc(dd) + '</div>';
    var extra = isJb ? [it.type, it.salary, it.hours].filter(Boolean).join(' | ') : it.price; if(extra) h += '<div class="small">' + esc(extra) + '</div>';
    h += '<div class="row" style="margin-top:8px"><button type="button" class="btn btn-primary btn-sm" data-action="x_mpOpenItem" data-k="' + c.kind + '" data-id="' + esc(it.id) + '">' + esc(L('فتح الإعلان', 'Open the listing')) + '</button></div>';
  } else if(c.t === 'city'){
    var isJ = c.kind === 'jobs';
    h += '<strong>' + esc(c.c.city) + ' - ' + esc(c.c.country) + '</strong><p class="small" style="margin:6px 0">' + esc(L((isJ ? 'وظائف' : 'إعلانات سكن') + ' في التطبيق لهذه المدينة بدون موقع محدد: ' + c.c.n + '. (الموقع على الخريطة هو مركز المدينة، مش عنوان الإعلان).', (isJ ? 'Jobs' : 'Housing listings') + ' in the app for this city without an exact pin: ' + c.c.n + '. (The pin is the city center, not the listing address.)')) + '</p><div class="row"><button type="button" class="btn btn-primary btn-sm" data-action="x_mpCityGo" data-k="' + c.kind + '" data-c="' + esc(c.c.country) + '" data-ci="' + esc(c.c.city) + '">' + esc(L(isJ ? 'عرض الوظائف' : 'عرض السكن', isJ ? 'View jobs' : 'View housing')) + '</button></div>';
  }
  var pt = c.t === 'app' ? c.p : c.t === 'osm' ? c.p : c.t === 'item' ? c.it : null;
  if(pt && typeof pt.lat === 'number' && typeof pt.lon === 'number'){
    var nm = c.t === 'item' ? pt.title : pt.name || '', q = pt.lat + ',' + pt.lon;
    h += '<div class="row" style="margin-top:6px"><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/search/?api=1&query=' + q + '">' + esc(L('فتح في خرائط جوجل', 'Open in Google Maps')) + '</a><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener noreferrer" href="https://maps.apple.com/?ll=' + q + '&q=' + encodeURIComponent(nm) + '">' + esc(L('فتح في خرائط أبل', 'Open in Apple Maps')) + '</a></div>';
  }
  return h + '</div>';
}
function refreshCard(){ var el = document.getElementById('gmMapCard'); if(el) el.innerHTML = cardHtml(); }
function refreshPanel(){ try{ renderOsmList(); }catch(e){} var el = document.getElementById('gmMapPanel'); if(!el) return; var inp = el.querySelector('input[name=q]'), v = inp ? inp.value : ''; el.innerHTML = panelHtml(); var i2 = el.querySelector('input[name=q]'); if(i2 && v) i2.value = v; }

G.view = function(){
  G.ensure().catch(function(){});
  return '<div class="container gm-wrap"><h1>' + (typeof ic === 'function' ? ic('pin', 'ic-h') : '') + esc(L('الخريطة', 'Map')) + '</h1>' +
    '<div id="gmMapPanel">' + panelHtml() + '</div>' +
    '<div id="gmMapSlot" class="gm-slot"></div>' +
    '<div id="gmOsmList" class="gm-osm-list" hidden></div>' +
    '<div id="gmZoomHint" class="muted small" hidden style="margin:4px 2px">' + esc(L('قرّب الخريطة لمستوى مدينة عشان نبحث عن الأماكن القريبة.', 'Zoom in to city level to search nearby places.')) + '</div>' +
    '<div id="gmMapCard">' + cardHtml() + '</div>' +
    '<div class="row" style="margin:8px 0"><button type="button" class="btn btn-primary btn-sm" data-action="x_mpAdd">+ ' + esc(L('أضف مكان', 'Add a place')) + '</button></div>' +
    '<div class="info-box small">' + esc(L('الخريطة والأماكن القريبة من OpenStreetMap (بيانات مفتوحة، ممكن تكون ناقصة أو قديمة). لما تبحث عن أماكن قريبة بيتبعت لخدمة OpenStreetMap حدود الجزء الظاهر من الخريطة فقط (تقريبًا، مش إحداثيات موقعك بالظبط). موقعك الشخصي مش بيتخزن ولا بيتشارك مع الأعضاء.', 'Map and nearby places come from OpenStreetMap (open data, may be incomplete or outdated). A nearby search sends only the approximate bounds of the visible map to OpenStreetMap, not your exact coordinates. Your personal location is never stored or shared with members.')) + '</div></div>';
};

/* ---------- إضافة مكان ---------- */
G.openAddForm = function(keep){
  if(!SHs() || !SHs().session){ toast(L('سجّل الدخول عشان تضيف مكان.', 'Sign in to add a place.'), 'warn'); if(window.EXT && EXT.sb && EXT.sb.shAuthModal) EXT.sb.shAuthModal('login'); return; }
  var p = (typeof data !== 'undefined' && data.profile) || {};
  var f = G._form || (G._form = {});
  var cats = Object.keys(APP_CATS);
  showModal('<h2 style="margin-top:0">' + esc(L('إضافة مكان', 'Add a place')) + '</h2><div class="info-box small">' + esc(L('بيظهر على الخريطة بعد موافقة الإدارة. اكتب معلومات حقيقية فقط وما تكتبش بيانات شخصية حساسة.', 'It appears on the map after admin approval. Real information only, no sensitive personal data.')) + '</div>' +
    '<form data-form="x_mpSave">' +
    '<label class="field"><span>' + esc(L('الاسم', 'Name')) + ' *</span><input name="name" required minlength="2" maxlength="120" value="' + esc(f.name || '') + '"></label>' +
    '<label class="field"><span>' + esc(L('النوع', 'Type')) + '</span><select name="category">' + cats.map(function(k){ return '<option value="' + k + '"' + (f.category === k ? ' selected' : '') + '>' + esc(L(APP_CATS[k][0], APP_CATS[k][1])) + '</option>'; }).join('') + '</select></label>' +
    '<label class="field"><span>' + esc(L('الدولة', 'Country')) + ' *</span><input name="country" required maxlength="60" value="' + esc(f.country || p.country || '') + '"></label>' +
    '<label class="field"><span>' + esc(L('المدينة', 'City')) + ' *</span><input name="city" required maxlength="80" value="' + esc(f.city || p.city || '') + '"></label>' +
    '<label class="field"><span>' + esc(L('المنطقة/الشارع', 'Area/street')) + '</span><input name="area" maxlength="120" value="' + esc(f.area || '') + '"></label>' +
    '<label class="field"><span>' + esc(L('وصف', 'Description')) + '</span><textarea name="description" maxlength="600" rows="3">' + esc(f.description || '') + '</textarea></label>' +
    '<label class="field"><span>' + esc(L('وسيلة تواصل (اختياري)', 'Contact (optional)')) + '</span><input name="contact" maxlength="200" value="' + esc(f.contact || '') + '"></label>' +
    '<label class="field"><span>' + esc(L('الموقع الإلكتروني (اختياري، https)', 'Website (optional, https)')) + '</span><input name="website" type="url" maxlength="300" value="' + esc(f.website || '') + '"></label>' +
    '<div class="field"><span>' + esc(L('مكانه على الخريطة', 'Location on the map')) + ' *</span>' + (S.pick ? '<div class="small">' + esc(L('تم تحديد النقطة: ', 'Pin set: ')) + S.pick.lat.toFixed(4) + ', ' + S.pick.lon.toFixed(4) + '</div>' : '<div class="small muted">' + esc(L('لم تحدد نقطة بعد.', 'No pin yet.')) + '</div>') + '<button type="button" class="btn btn-ghost btn-sm" style="margin-top:6px" data-action="x_mpPickMode">' + esc(L(S.pick ? 'غيّر النقطة على الخريطة' : 'حدد النقطة على الخريطة', S.pick ? 'Change pin on map' : 'Set pin on map')) + '</button></div>' +
    '<div class="row"><button class="btn btn-primary" type="submit">' + esc(L('إرسال للمراجعة', 'Submit for review')) + '</button><button class="btn btn-ghost" type="button" data-action="closeModal">' + esc(L('إلغاء', 'Cancel')) + '</button></div></form>');
};
G.pickOnMap = function(form){
  var f = G._form = G._form || {}; var m = document.querySelector('#modal form[data-form=x_mpSave]');
  if(m){ ['name','category','country','city','area','description','contact','website'].forEach(function(k){ if(m.elements[k]) f[k] = m.elements[k].value; }); }
  closeModal(); S.pickMode = true; toast(L('اضغط على الخريطة في مكان المكان.', 'Tap the map where the place is.'), 'success');
};
G.save = async function(form){
  var v = {}; ['name','category','country','city','area','description','contact','website'].forEach(function(k){ v[k] = (form.elements[k].value || '').trim(); });
  if(!S.pick){ toast(L('حدد النقطة على الخريطة الأول.', 'Set the pin on the map first.'), 'warn'); return; }
  if(v.website && !/^https:\/\//i.test(v.website)){ toast(L('الموقع لازم يبدأ بـ https://', 'Website must start with https://'), 'warn'); return; }
  var t = await EXT.sb.sbToken(); if(!t){ toast(L('سجّل الدخول من جديد.', 'Sign in again.'), 'warn'); return; }
  var body = {user_id:SHs().session.user_id, name:v.name, category:v.category, country:v.country, city:v.city, area:v.area || null, lat:S.pick.lat, lon:S.pick.lon, description:v.description || null, contact:v.contact || null, website:v.website || null};
  var r = await EXT.sb.sbFetch('/rest/v1/places', {method:'POST', body:body, headers:{Prefer:'return=minimal'}}, t);
  if(!r.ok){
    var msg = r.json && /rate_limit/.test(JSON.stringify(r.json)) ? L('وصلت للحد اليومي لإضافة الأماكن. جرّب بكرة.', 'Daily limit reached. Try tomorrow.') : (r.status === 403 || r.status === 401 ? L('الحساب غير مسموح له بالنشر.', 'This account cannot post.') : L('تعذّر الإرسال. حاول مجددًا.', 'Could not send. Try again.'));
    toast(msg, 'warn'); return;
  }
  G._form = null; S.pick = null; drawPick(); closeModal(); S.app = null; loadApp(true);
  toast(L('تم الإرسال. هيظهر على الخريطة بعد موافقة الإدارة.', 'Sent. It will show on the map after admin approval.'), 'success');
};

/* ---------- ربط بالتطبيق ---------- */
G.serviceGo = function(id){
  var p = (S.app || []).filter(function(x){ return x.id === id; })[0]; if(!p) return;
  if(p.category === 'housing'){ state.housingFilter = {q:'',country:p.country,city:p.city,kind:'',maxPrice:'',currency:''}; navigate('housing'); }
  else if(p.category === 'job'){ state.jobFilter = {q:'',country:p.country,city:p.city,field:'',type:''}; navigate('jobs'); }
  else if(p.category === 'gathering'){ navigate('cities'); }
  else { navigate('country'); }
};
G.cityGo = function(el){
  if(el.k === 'jobs'){ state.jobFilter = {q:'',country:el.c,city:el.ci,field:'',type:''}; navigate('jobs'); }
  else { state.housingFilter = {q:'',country:el.c,city:el.ci,kind:'',maxPrice:'',currency:''}; navigate('housing'); }
};

/* ---------- تسجيل الأفعال ---------- */
function reg(){
  if(!window.EXT) return false;
  EXT.views.map = G.view;
  var A = EXT.actions;
  A.x_mpMe = function(){ G.goMe(); };
  A.x_mpUse = function(){ G.useLocation(); };
  A.x_mpNo = function(){ G.cancelAsk(); var i = document.querySelector('.gm-search input'); if(i) i.focus(); };
  A.x_mpStop = function(){ G.stopLocation(); };
  A.x_mpCity = function(){ G.goCity(); };
  A.x_mpPick = function(el){ G.pickResult(+el.id); };
  A.x_mpCat = function(el){ G.toggleCat(el.id); };
  A.x_mpLayer = function(el){ G.toggleLayer(el.id); };
  A.x_mpCardX = function(){ S.card = null; refreshCard(); };
  A.x_mpRetry = function(){ S.libFailed = false; G._p = null; render(); };
  A.x_mpReload = function(){ S.app = null; loadApp(true); };
  A.x_mpOsmRetry = function(){ S.osmFailed = false; S.osmMsg = ''; G.searchHere(); };
  A.x_mpOsmRow = function(el){
    var i = parseInt(el && el.id, 10); var p = S.osm[i]; if(!p || !S.map) return;
    var pid = p.id;
    S.card = {t:'osm', p:p}; refreshCard();
    S.map.setView([p.lat, p.lon], Math.max(S.map.getZoom(), 16));
    /* moving the map re-runs the (cached) search and redraws the pins, so open the popup after that redraw */
    setTimeout(function(){
      try{
        var q = (S.osm || []).filter(function(x){ return x.id === pid; })[0];
        if(q && q._m) q._m.openPopup();
        var slot = document.getElementById('gmMapSlot'); if(slot && slot.scrollIntoView) slot.scrollIntoView({block:'center', behavior:'smooth'});
      }catch(e){}
    }, 1400);
  };
  A.x_mpOsmMap = function(){
    try{
      var c = S.map.getCenter();
      window.open('https://www.openstreetmap.org/#map=' + Math.round(S.map.getZoom()) + '/' + c.lat.toFixed(4) + '/' + c.lng.toFixed(4), '_blank', 'noopener');
    }catch(e){}
  };
  A.x_mpAdd = function(){ G.openAddForm(); };
  A.x_mpPickMode = function(){ G.pickOnMap(); };
  A.x_mpService = function(el){ G.serviceGo(el.id); };
  A.x_mpOpenItem = function(el){
    var b = document.createElement('button'); b.type = 'button'; b.hidden = true;
    b.setAttribute('data-action', el.k === 'jobs' ? 'openJobDetail' : 'openHousingDetail'); b.setAttribute('data-id', el.id);
    var app = document.getElementById('app'); if(!app) return; app.appendChild(b); b.click(); b.remove();
  };
  A.x_mpCityGo = function(el){ G.cityGo(el); };
  EXT.forms.x_mpSearch = function(form){ G.search(form.elements.q.value); };
  EXT.forms.x_mpSave = function(form){ return G.save(form); };
  return true;
}
/* ---------- خريطة صغيرة لتحديد موقع إعلان (اختياري) داخل نموذج النشر ---------- */
G.pinInit = function(blk){
  var host = blk.querySelector('.gm-pinmap'), msg = blk.querySelector('.gm-pinmsg'), btn = blk.querySelector('button[data-action=x_pinOpen]');
  var form = blk.closest('form'); if(!host || !form) return;
  var la = blk.querySelector('input[name=lat]'), lo = blk.querySelector('input[name=lon]');
  function say(t){ msg.hidden = !t; msg.textContent = t || ''; }
  G.ensure().then(function(){
    if(blk._pm){ return; }
    host.hidden = false; btn.hidden = true; host.setAttribute('dir', 'ltr');
    var ge = geoCache(), city = (form.elements.city.value || '').trim(), country = (form.elements.country.value || '').trim();
    var key = country + '|' + city, c0 = [30, 20], z0 = 2;
    if(ge[key]){ c0 = ge[key]; z0 = 12; }
    var m = blk._pm = window.L.map(host, {center:c0, zoom:z0, minZoom:2, zoomControl:true, attributionControl:true});
    m.attributionControl.setPrefix(false);
    var p = tileProviders()[0];
    window.L.tileLayer(p.url, {maxZoom:19, attribution:p.attr, subdomains:p.sub || 'abc', crossOrigin:true, detectRetina:true}).addTo(m);
    host.classList.toggle('gm-inv', !!p.inv);
    var mk = null;
    function put(ll){
      if(mk) mk.setLatLng(ll); else mk = window.L.marker(ll, {icon:mkIcon('#dc2626', true, '&#9733;')}).addTo(m);
      la.value = ll.lat.toFixed(4); lo.value = ll.lng.toFixed(4);
      say(L('تم تحديد الموقع. بيظهر لكل المستخدمين على الخريطة. ما تحدّدش عنوان بيتك لو مش عايز. اضغط مكان تاني لتغييره.', 'Pin set. It is visible to all users on the map. Do not pin your home address unless you want to. Tap elsewhere to move it.'));
    }
    m.on('click', function(e){ put(e.latlng); });
    say(L('اضغط على الخريطة لتحديد المكان. (اختياري، ممكن تنشر بدونه)', 'Tap the map to set the place. (Optional, you can post without it)'));
    setTimeout(function(){ m.invalidateSize(); }, 150);
    if(!ge[key] && city && country){
      nominatim(city + ', ' + country, 1).then(function(r){
        if(r && r[0]){ var cc = geoCache(); cc[key] = [+r[0].lat, +r[0].lon]; geoSave(cc); if(!mk) m.setView(cc[key], 12); }
      }).catch(function(){});
    }
  }).catch(function(){ say(L('تعذّر تحميل الخريطة. تقدر تنشر بدون تحديد موقع.', 'Could not load the map. You can post without a pin.')); });
};
G.afterRender = function(){ G.mount(); if(S.appAt && Date.now() - S.appAt > 60000 && !S.appBusy) loadApp(true); };
G.reg = reg;
G.askAnd = function(){ G.askLocation(); };
reg();
})();
