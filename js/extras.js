
/* =========================================================
   إضافات: أوقات الصلاة والقبلة، تنبيهات المستندات، مجتمعات المدن، قوائم الإجراءات
   ========================================================= */
(function(){
Object.assign(ART, {prayer:1, docs:1, cities:1, checklist:1});
Object.assign(ICONS, {
  compass:'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5 5-2z"/>'
});
const EXT = window.EXT = {views:{}, forms:{}, actions:{}, changes:{}};
const X = {docs:[], cposts:[], lists:[], prefs:{}, cities:{custom:[]}, notif:{enabled:false, last:{}}};
window.GM_LISTS = function(){ return (X && X.lists) ? X.lists : []; };
EXT.X = X;
EXT.moreViews = ['prayer','docs','checklists','account','apps','scams','admin','services','svc','lang','cg'];
const esc = escapeHtml;

/* ---------- storage ---------- */
async function getExt(id, def){ const r = await storeGet('ext', id); return r || Object.assign({id:id}, def); }
async function saveExt(rec){ await storePut('ext', rec); }
EXT.load = async function(){
  X.docs = await storeGetAll('docs');
  X.cposts = await storeGetAll('cityposts');
  X.lists = await storeGetAll('checklists');
  X.prefs = await getExt('prayer', {cityKey:'', custom:null, method:'', asr:'standard'});
  X.cities = await getExt('cities', {custom:[], seeded:false});
  X.notif = await getExt('docnotif', {enabled:false, last:{}});
  const ckseed = await getExt('ckseed', {done:false});
  if(!ckseed.done){
    for(const k of Object.keys(CK_TEMPLATES)){
      const t = CK_TEMPLATES[k];
      await storePut('checklists', {id:'ck_'+k, tpl:k, title:t.title, order:t.order, items:t.items.map((x,i)=>({id:'i'+i, text:x, done:false})), createdAt:Date.now()});
    }
    ckseed.done = true; await saveExt(ckseed);
    X.lists = await storeGetAll('checklists');
  }
  EXT.checkDocNotifs();
};

/* ---------- date helpers ---------- */
function todayLocalISO(){ const d = new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function isoToDays(iso){ const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||''); if(!m) return NaN; return Math.round(Date.UTC(+m[1],+m[2]-1,+m[3])/86400000); }
function daysLeft(iso){ return isoToDays(iso) - isoToDays(todayLocalISO()); }

/* =========================================================
   1) أوقات الصلاة والقبلة
   ========================================================= */
const KAABA = {lat:21.422487, lon:39.826206};
const METHODS = {
  egypt:{name:'الهيئة المصرية العامة للمساحة', fajr:19.5, isha:17.5},
  makkah:{name:'أم القرى (مكة المكرمة)', fajr:18.5, ishaMin:90},
  mwl:{name:'رابطة العالم الإسلامي', fajr:18, isha:17},
  isna:{name:'أمريكا الشمالية (ISNA)', fajr:15, isha:15},
  gulf:{name:'الخليج (الإمارات)', fajr:18.2, isha:18.2},
  kuwait:{name:'الكويت', fajr:18, isha:17.5},
  qatar:{name:'قطر', fajr:18, ishaMin:90},
  karachi:{name:'جامعة العلوم الإسلامية بكراتشي', fajr:18, isha:18},
  turkey:{name:'ديانت (تركيا)', fajr:18, isha:17}
};
const PCITIES = [
 ['cairo','القاهرة','مصر',30.0444,31.2357,'Africa/Cairo','egypt'],
 ['giza','الجيزة','مصر',30.0131,31.2089,'Africa/Cairo','egypt'],
 ['alex','الإسكندرية','مصر',31.2001,29.9187,'Africa/Cairo','egypt'],
 ['mansoura','المنصورة','مصر',31.0409,31.3785,'Africa/Cairo','egypt'],
 ['tanta','طنطا','مصر',30.7865,31.0004,'Africa/Cairo','egypt'],
 ['assiut','أسيوط','مصر',27.1783,31.1859,'Africa/Cairo','egypt'],
 ['luxor','الأقصر','مصر',25.6872,32.6396,'Africa/Cairo','egypt'],
 ['aswan','أسوان','مصر',24.0889,32.8998,'Africa/Cairo','egypt'],
 ['portsaid','بورسعيد','مصر',31.2653,32.3019,'Africa/Cairo','egypt'],
 ['suez','السويس','مصر',29.9668,32.5498,'Africa/Cairo','egypt'],
 ['riyadh','الرياض','السعودية',24.7136,46.6753,'Asia/Riyadh','makkah'],
 ['jeddah','جدة','السعودية',21.4858,39.1925,'Asia/Riyadh','makkah'],
 ['makkah','مكة المكرمة','السعودية',21.3891,39.8579,'Asia/Riyadh','makkah'],
 ['madinah','المدينة المنورة','السعودية',24.5247,39.5692,'Asia/Riyadh','makkah'],
 ['dammam','الدمام','السعودية',26.4207,50.0888,'Asia/Riyadh','makkah'],
 ['dubai','دبي','الإمارات',25.2048,55.2708,'Asia/Dubai','gulf'],
 ['abudhabi','أبو ظبي','الإمارات',24.4539,54.3773,'Asia/Dubai','gulf'],
 ['sharjah','الشارقة','الإمارات',25.3463,55.4209,'Asia/Dubai','gulf'],
 ['kuwait','مدينة الكويت','الكويت',29.3759,47.9774,'Asia/Kuwait','kuwait'],
 ['doha','الدوحة','قطر',25.2854,51.5310,'Asia/Qatar','qatar'],
 ['manama','المنامة','البحرين',26.2285,50.5860,'Asia/Bahrain','makkah'],
 ['muscat','مسقط','عمان',23.5880,58.3829,'Asia/Muscat','mwl'],
 ['amman','عمّان','الأردن',31.9454,35.9284,'Asia/Amman','mwl'],
 ['beirut','بيروت','لبنان',33.8938,35.5018,'Asia/Beirut','mwl'],
 ['baghdad','بغداد','العراق',33.3152,44.3661,'Asia/Baghdad','mwl'],
 ['tripoli','طرابلس','ليبيا',32.8872,13.1913,'Africa/Tripoli','egypt'],
 ['tunis','تونس','تونس',36.8065,10.1815,'Africa/Tunis','mwl'],
 ['khartoum','الخرطوم','السودان',15.5007,32.5599,'Africa/Khartoum','egypt'],
 ['istanbul','إسطنبول','تركيا',41.0082,28.9784,'Europe/Istanbul','turkey'],
 ['berlin','برلين','ألمانيا',52.5200,13.4050,'Europe/Berlin','mwl'],
 ['munich','ميونخ','ألمانيا',48.1351,11.5820,'Europe/Berlin','mwl'],
 ['london','لندن','بريطانيا',51.5074,-0.1278,'Europe/London','mwl'],
 ['paris','باريس','فرنسا',48.8566,2.3522,'Europe/Paris','mwl'],
 ['rome','روما','إيطاليا',41.9028,12.4964,'Europe/Rome','mwl'],
 ['toronto','تورونتو','كندا',43.6532,-79.3832,'America/Toronto','isna'],
 ['montreal','مونتريال','كندا',45.5017,-73.5673,'America/Toronto','isna'],
 ['newyork','نيويورك','أمريكا',40.7128,-74.0060,'America/New_York','isna'],
 ['sydney','سيدني','أستراليا',-33.8688,151.2093,'Australia/Sydney','mwl']
].map(a => ({key:a[0], name:a[1], country:a[2], lat:a[3], lon:a[4], tz:a[5], method:a[6]}));
const PRAYER_AR = {fajr:'الفجر', sunrise:'الشروق', dhuhr:'الظهر', asr:'العصر', maghrib:'المغرب', isha:'العشاء'};
const PRAYER_EN = {fajr:'Fajr', sunrise:'Sunrise', dhuhr:'Dhuhr', asr:'Asr', maghrib:'Maghrib', isha:'Isha'};
/* English UI must not show «المغرب» (Maghrib) as «Morocco», so the names are chosen by language here */
const PRAYER_NAMES = new Proxy({}, {get:function(t, k){ let en = false; try { en = localStorage.getItem('gm_lang') === 'en'; } catch(e){} return (en ? PRAYER_EN : PRAYER_AR)[k]; }});
const PRAYER_ORDER = ['fajr','sunrise','dhuhr','asr','maghrib','isha'];

const D2R = Math.PI/180, R2D = 180/Math.PI;
const dsin = d => Math.sin(d*D2R), dcos = d => Math.cos(d*D2R), dtan = d => Math.tan(d*D2R);
const darcsin = x => Math.asin(x)*R2D, darccos = x => Math.acos(x)*R2D, darctan2 = (y,x) => Math.atan2(y,x)*R2D, darccot = x => Math.atan(1/x)*R2D;
const fixAngle = a => a - 360*Math.floor(a/360);
const fixHour = a => a - 24*Math.floor(a/24);
function julian(y, m, d){ if(m <= 2){ y -= 1; m += 12; } const A = Math.floor(y/100), B = 2 - A + Math.floor(A/4); return Math.floor(365.25*(y+4716)) + Math.floor(30.6001*(m+1)) + d + B - 1524.5; }
function sunPosition(jd){
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028*D), q = fixAngle(280.459 + 0.98564736*D);
  const L = fixAngle(q + 1.915*dsin(g) + 0.020*dsin(2*g));
  const e = 23.439 - 0.00000036*D;
  const RA = darctan2(dcos(e)*dsin(L), dcos(L))/15;
  return {decl: darcsin(dsin(e)*dsin(L)), eqt: q/15 - fixHour(RA)};
}
function calcPrayerHours(y, m, d, lat, lon, tzOff, methodKey, asrMode){
  const P = METHODS[methodKey] || METHODS.mwl;
  const jd = julian(y, m, d) - lon/(15*24);
  const mid = t => fixHour(12 - sunPosition(jd + t).eqt);
  const angleTime = (angle, t, ccw) => {
    const decl = sunPosition(jd + t).decl;
    const v = (-dsin(angle) - dsin(decl)*dsin(lat)) / (dcos(decl)*dcos(lat));
    if(v < -1 || v > 1) return NaN;
    return mid(t) + (ccw ? -1 : 1) * darccos(v)/15;
  };
  const asrT = (t) => {
    const decl = sunPosition(jd + t).decl;
    const factor = asrMode === 'hanafi' ? 2 : 1;
    const angle = -darccot(factor + dtan(Math.abs(lat - decl)));
    return angleTime(angle, t, false);
  };
  const rs = 0.833;
  let tm = {fajr:5, sunrise:6, dhuhr:12, asr:13, sunset:18, maghrib:18, isha:18};
  for(let i = 0; i < 2; i++){
    tm = {
      fajr: angleTime(P.fajr, tm.fajr/24, true), sunrise: angleTime(rs, tm.sunrise/24, true),
      dhuhr: mid(tm.dhuhr/24), asr: asrT(tm.asr/24), sunset: angleTime(rs, tm.sunset/24, false),
      maghrib: angleTime(rs, tm.maghrib/24, false), isha: angleTime(P.isha || 18, tm.isha/24, false)
    };
    for(const k in tm) if(isNaN(tm[k])) tm[k] = {fajr:5, sunrise:6, dhuhr:12, asr:13, sunset:18, maghrib:18, isha:18}[k];
  }
  return tm;
}
/* full computation incl. timezone shift and high-latitude fallback */
function calcDay(y, m, d, lat, lon, tzOff, methodKey, asrMode){
  const P = METHODS[methodKey] || METHODS.mwl;
  const jd = julian(y, m, d) - lon/(15*24);
  const mid = t => fixHour(12 - sunPosition(jd + t).eqt);
  const raw = (angle, t, ccw) => {
    const decl = sunPosition(jd + t).decl;
    const v = (-dsin(angle) - dsin(decl)*dsin(lat)) / (dcos(decl)*dcos(lat));
    if(v < -1 || v > 1) return NaN;
    return mid(t) + (ccw ? -1 : 1) * darccos(v)/15;
  };
  const base = calcPrayerHours(y, m, d, lat, lon, tzOff, methodKey, asrMode);
  const shift = tzOff - lon/15;
  const out = {};
  for(const k in base) out[k] = base[k] + shift;
  out.dhuhr += 1/60;
  /* check whether fajr/isha angles are reachable (use refined sun times) */
  const fRaw = raw(P.fajr, out.fajr/24 - shift/24, true);
  const iRaw = P.ishaMin ? NaN : raw(P.isha || 18, out.isha/24 - shift/24, false);
  if(P.ishaMin) out.isha = out.maghrib + P.ishaMin/60;
  const night = fixHour(out.sunrise + 24 - out.sunset);
  let adjusted = false;
  if(isNaN(fRaw)){ out.fajr = out.sunrise - (P.fajr/60)*night; adjusted = true; }
  if(!P.ishaMin && isNaN(iRaw)){ out.isha = out.sunset + ((P.isha||18)/60)*night; adjusted = true; }
  out.adjusted = adjusted;
  return out;
}
function tzOffsetHours(tz, utcMs){
  try {
    const p = new Intl.DateTimeFormat('en-US', {timeZone:tz, hourCycle:'h23', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit'}).formatToParts(new Date(utcMs));
    const g = {}; p.forEach(x => g[x.type] = +x.value);
    const asUTC = Date.UTC(g.year, g.month-1, g.day, g.hour, g.minute, g.second);
    return Math.round((asUTC - Math.floor(utcMs/1000)*1000)/60000)/60;
  } catch(e){ return -new Date().getTimezoneOffset()/60; }
}
function datePartsInTz(tz, utcMs){
  try {
    const p = new Intl.DateTimeFormat('en-US', {timeZone:tz, year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(new Date(utcMs));
    const g = {}; p.forEach(x => g[x.type] = +x.value); return {y:g.year, m:g.month, d:g.day};
  } catch(e){ const d = new Date(utcMs); return {y:d.getFullYear(), m:d.getMonth()+1, d:d.getDate()}; }
}
function prayerDay(city, y, m, d, method, asr){
  const off = tzOffsetHours(city.tz, Date.UTC(y, m-1, d, 12, 0, 0) - 3*3600000);
  const tm = calcDay(y, m, d, city.lat, city.lon, off, method, asr);
  const midnight = Date.UTC(y, m-1, d, 0, 0, 0);
  const out = {};
  PRAYER_ORDER.forEach(k => { const hrs = Math.round(tm[k]*60)/60; out[k] = new Date(midnight + (hrs - off)*3600000); });
  return {prayers:out, adjusted:tm.adjusted, off:off};
}
EXT._prayerDay = prayerDay; EXT._pc = PCITIES;
function currentCity(){
  const pf = X.prefs || {};
  if(pf.custom && pf.cityKey === 'custom') return Object.assign({key:'custom', method:'mwl', country:''}, pf.custom);
  return PCITIES.find(x => x.key === pf.cityKey) || null;
}
function guessCityFromProfile(){
  const p = data.profile; if(!p) return null;
  const n = normAr(p.city || '');
  return PCITIES.find(c => n && normAr(c.name) === n) || null;
}
function currentMethod(city){ return (X.prefs && X.prefs.method) || (city && city.method) || 'mwl'; }
function fmtTimeIn(date, tz){
  try { return new Intl.DateTimeFormat('en-GB', {timeZone:tz, hour:'2-digit', minute:'2-digit', hourCycle:'h23'}).format(date); }
  catch(e){ return date.toISOString().substr(11,5); }
}
function fmt12(date, tz){
  const s = fmtTimeIn(date, tz); const h = +s.slice(0,2), m = s.slice(3,5);
  return (h % 12 === 0 ? 12 : h % 12) + ':' + m + ' ' + (h >= 12 ? 'م' : 'ص');
}
function nextPrayer(city, now){
  const method = currentMethod(city), asr = X.prefs.asr || 'standard';
  const dp = datePartsInTz(city.tz, now);
  const today = prayerDay(city, dp.y, dp.m, dp.d, method, asr);
  for(const k of ['fajr','dhuhr','asr','maghrib','isha']){ if(today.prayers[k].getTime() > now) return {key:k, at:today.prayers[k], today:today}; }
  const tmr = new Date(Date.UTC(dp.y, dp.m-1, dp.d+1, 12));
  const t2 = prayerDay(city, tmr.getUTCFullYear(), tmr.getUTCMonth()+1, tmr.getUTCDate(), method, asr);
  return {key:'fajr', at:t2.prayers.fajr, today:today, tomorrow:true};
}
function fmtCountdown(ms){
  if(ms < 0) ms = 0; const s = Math.floor(ms/1000);
  return String(Math.floor(s/3600)).padStart(2,'0') + ':' + String(Math.floor(s%3600/60)).padStart(2,'0') + ':' + String(s%60).padStart(2,'0');
}
function qiblaBearing(lat, lon){
  const f1 = lat*D2R, f2 = KAABA.lat*D2R, dl = (KAABA.lon - lon)*D2R;
  return fixAngle(Math.atan2(Math.sin(dl), Math.cos(f1)*Math.tan(f2) - Math.sin(f1)*Math.cos(dl))*R2D);
}
function distKm(lat, lon){
  const R = 6371, f1 = lat*D2R, f2 = KAABA.lat*D2R, dp = f2 - f1, dl = (KAABA.lon - lon)*D2R;
  const a = Math.sin(dp/2)**2 + Math.cos(f1)*Math.cos(f2)*Math.sin(dl/2)**2;
  return 2*R*Math.asin(Math.sqrt(a));
}
EXT._qibla = qiblaBearing;
function compassWord(b){ return ['شمال','شمال شرق','شرق','جنوب شرق','جنوب','جنوب غرب','غرب','شمال غرب'][Math.round(b/45)%8]; }

function compassSvg(bearing){
  let ticks = '';
  for(let i = 0; i < 72; i++){ const a = i*5, long = a % 90 === 0, mid = a % 30 === 0, r2 = long ? 80 : (mid ? 84 : 87);
    ticks += '<line x1="100" y1="8" x2="100" y2="' + (100-r2) + '" stroke="currentColor" stroke-width="' + (long?2.2:1) + '" opacity="' + (long?0.9:0.45) + '" transform="rotate(' + a + ' 100 100)"/>'; }
  const L = [['ش',0],['ق',90],['ج',180],['غ',270]].map(x => '<text x="' + (100 + 66*Math.sin(x[1]*D2R)).toFixed(1) + '" y="' + (100 - 66*Math.cos(x[1]*D2R) + 5).toFixed(1) + '" text-anchor="middle" font-size="15" font-weight="800" fill="' + (x[1]===0?'#ef4444':'currentColor') + '">' + x[0] + '</text>').join('');
  return '<svg id="qSvg" viewBox="0 0 200 200" width="240" height="240" role="img" aria-label="بوصلة القبلة: ' + Math.round(bearing) + ' درجة من الشمال" style="color:var(--text);max-width:100%;height:auto">' +
    '<g id="qDial"><circle cx="100" cy="100" r="96" fill="var(--card)" stroke="var(--border)" stroke-width="3"/>' + ticks + L +
    '<g transform="rotate(' + bearing.toFixed(1) + ' 100 100)"><path d="M100 34 L111 100 L100 92 L89 100 Z" fill="#d99a14"/><path d="M100 172 L106 100 L94 100 Z" fill="#9ca3af" opacity=".6"/>' +
    '<rect x="91" y="14" width="18" height="18" rx="3" fill="#111827" stroke="#d99a14" stroke-width="2"/><path d="M91 20h18" stroke="#d99a14" stroke-width="2"/></g>' +
    '<circle cx="100" cy="100" r="7" fill="var(--primary)" stroke="#fff" stroke-width="2"/></g></svg>';
}

let _prayerTimer = null, _compassOn = false, _orient = null;
EXT.views.prayer = function(){
  if(!X.prefs.cityKey){ const g = guessCityFromProfile(); if(g){ X.prefs.cityKey = g.key; saveExt(X.prefs); } }
  const city = currentCity();
  const groups = {};
  PCITIES.forEach(c => { (groups[c.country] = groups[c.country] || []).push(c); });
  const sel = '<select id="pCity" data-xchange="pCity" aria-label="المدينة"><option value="">— اختر المدينة —</option>' +
    Object.keys(groups).map(co => '<optgroup label="' + esc(co) + '">' + groups[co].map(c => '<option value="' + esc(c.key) + '"' + (city && city.key === c.key ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</optgroup>').join('') +
    '<option value="custom"' + (city && city.key === 'custom' ? ' selected' : '') + '>' + (city && city.key === 'custom' ? esc(city.name) + ' (إدخال يدوي)' : 'مدينة أخرى (إدخال يدوي)') + '</option></select>';
  const head = '<h1>' + ic('a-prayer','ic-h') + 'أوقات الصلاة والقبلة</h1>';
  const pick = `<div class="card"><label class="field" style="margin-bottom:8px"><span>المدينة</span>${sel}</label>
    <div class="row"><button class="btn btn-ghost btn-sm" type="button" data-action="x_geo">${ic('pin')} استخدام موقعي (اختياري)</button>
    <button class="btn btn-ghost btn-sm" type="button" data-action="x_customCity">${ic('plus')} مدينة بإحداثيات</button></div></div>`;
  if(!city){
    return `<div class="container">${head}${pick}<div class="info-box">اختر مدينتك لعرض مواقيت الصلاة اليوم واتجاه القبلة. يُحفظ اختيارك على جهازك فقط.</div></div>`;
  }
  const method = currentMethod(city), now = Date.now();
  const np = nextPrayer(city, now), day = np.today.prayers;
  const rows = PRAYER_ORDER.map(k => {
    const hl = (!np.tomorrow && k === np.key) ? ' style="background:var(--primary-soft);border-radius:10px;padding-inline:10px;margin-inline:-10px"' : '';
    return `<div class="expense-item"${hl}><strong>${(!np.tomorrow && k===np.key)?'● ':''}${PRAYER_NAMES[k]}</strong><span style="font-variant-numeric:tabular-nums;font-weight:700;direction:ltr">${esc(fmt12(day[k], city.tz))}</span></div>`;
  }).join('');
  const bearing = qiblaBearing(city.lat, city.lon), km = Math.round(distKm(city.lat, city.lon));
  const mopts = Object.keys(METHODS).map(k => '<option value="' + k + '"' + (k === method ? ' selected' : '') + '>' + esc(METHODS[k].name) + '</option>').join('');
  return `<div class="container">${head}${pick}
  <div class="hero" id="pHero">
    <div class="muted">الصلاة القادمة${np.tomorrow ? ' (غدًا)' : ''} في ${esc(city.name)}</div>
    <h1 style="font-size:30px;margin:2px 0">${esc(PRAYER_NAMES[np.key])} <span style="direction:ltr;display:inline-block;font-size:22px">${esc(fmt12(np.at, city.tz))}</span></h1>
    <div style="font-size:26px;font-weight:800;font-variant-numeric:tabular-nums;direction:ltr;text-align:center;margin-top:6px" id="pCount" data-at="${np.at.getTime()}">${fmtCountdown(np.at.getTime() - now)}</div>
    <div class="muted" style="text-align:center">${T2('المتبقي حتى الأذان بتوقيت ' + city.name, 'Time left until the call to prayer, ' + city.name + ' time')}</div>
  </div>
  <div class="card"><h3>مواقيت اليوم${np.tomorrow ? ' (وبعد العشاء الفجر غدًا أعلاه)' : ''}</h3>${rows}
    ${np.today.adjusted ? '<p class="muted small">ملاحظة: في هذه المدينة والوقت من السنة لا تبلغ الشمس الزاوية المطلوبة للفجر أو العشاء، فحُسب الوقت بطريقة تقريبية لخطوط العرض العالية.</p>' : ''}
    <details style="margin-top:8px"><summary style="font-weight:700;cursor:pointer">إعدادات الحساب</summary>
      <label class="field" style="margin-top:8px"><span>طريقة الحساب</span><select data-xchange="pMethod">${mopts}</select></label>
      <label class="field"><span>حساب العصر</span><select data-xchange="pAsr"><option value="standard"${X.prefs.asr!=='hanafi'?' selected':''}>الجمهور (الشافعي والمالكي والحنبلي)</option><option value="hanafi"${X.prefs.asr==='hanafi'?' selected':''}>الحنفي</option></select></label>
      <p class="muted small">المنطقة الزمنية: ${esc(city.tz)}</p>
    </details>
  </div>
  <div class="card" style="text-align:center"><h3>اتجاه القبلة</h3>
    <div id="qWrap">${compassSvg(bearing)}</div>
    <p style="margin:6px 0 2px;font-weight:700">${Math.round(bearing)}° من الشمال (${compassWord(bearing)})</p>
    <p class="muted small" style="margin:0">المسافة التقريبية إلى الكعبة: ${km.toLocaleString('en-US')} كم. المربع الذهبي أعلى السهم يشير إلى الكعبة.</p>
    <div class="row" style="justify-content:center;margin-top:10px"><button class="btn btn-ghost btn-sm" type="button" data-action="x_compass">${ic('compass')} <span id="qBtnTxt">${_compassOn ? 'إيقاف البوصلة الحية' : 'تفعيل البوصلة الحية (حساس الجهاز)'}</span></button></div>
    <p class="muted small" id="qNote">البوصلة الحية اختيارية وتحتاج إذنك لاستخدام حساس الاتجاه، ودقتها تختلف حسب الجهاز. دون تفعيلها يظهر الاتجاه بالنسبة للشمال الحقيقي، فاستعن ببوصلة الجهاز لمعرفة الشمال.</p>
  </div>
  <div class="demo-banner">المواقيت محسوبة تقريبيًا على جهازك بمعادلات فلكية حسب الطريقة المختارة، وتعمل دون إنترنت. قد تختلف بدقائق قليلة عن جداول المساجد أو الجهات الرسمية في مدينتك، فاعتمد جدول مسجدك عند الاختلاف.</div>
  </div>`;
};
function startPrayerTimer(){
  if(_prayerTimer) return;
  _prayerTimer = setInterval(function(){
    const el = document.getElementById('pCount');
    if(el){
      const left = +el.dataset.at - Date.now();
      if(left <= -1000){ if(state.view === 'prayer') render(); return; }
      el.textContent = fmtCountdown(left);
    }
    const hm = document.getElementById('homePrayer');
    if(hm){ const left = +hm.dataset.at - Date.now(); if(left <= -1000){ if(state.view === 'home') render(); } else { const c = document.getElementById('homePrayerLeft'); if(c) c.textContent = fmtCountdown(left); } }
  }, 1000);
}
function stopCompass(){
  _compassOn = false;
  if(_orient){ window.removeEventListener('deviceorientationabsolute', _orient, true); window.removeEventListener('deviceorientation', _orient, true); _orient = null; }
  const d = document.getElementById('qDial'); if(d) d.removeAttribute('transform');
  const t = document.getElementById('qBtnTxt'); if(t) t.textContent = 'تفعيل البوصلة الحية (حساس الجهاز)';
}
async function startCompass(){
  if(typeof DeviceOrientationEvent === 'undefined'){ toast('جهازك أو متصفحك لا يدعم حساس الاتجاه', 'warn'); return; }
  try { if(typeof DeviceOrientationEvent.requestPermission === 'function'){ const r = await DeviceOrientationEvent.requestPermission(); if(r !== 'granted'){ toast('لم يتم السماح بالوصول للحساس', 'warn'); return; } } } catch(e){ toast('تعذر طلب إذن الحساس', 'warn'); return; }
  let got = false;
  _orient = function(e){
    let h = null;
    if(typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading;
    else if(typeof e.alpha === 'number' && (e.absolute || e.type === 'deviceorientationabsolute')) h = 360 - e.alpha;
    if(h === null) return;
    got = true;
    const d = document.getElementById('qDial'); if(d) d.setAttribute('transform', 'rotate(' + (-h).toFixed(1) + ' 100 100)');
  };
  window.addEventListener('deviceorientationabsolute', _orient, true);
  window.addEventListener('deviceorientation', _orient, true);
  _compassOn = true; const t = document.getElementById('qBtnTxt'); if(t) t.textContent = 'إيقاف البوصلة الحية';
  setTimeout(function(){ if(_compassOn && !got) toast('لا توجد قراءة من الحساس، سيبقى الاتجاه ثابتًا بالنسبة للشمال', 'warn'); }, 2500);
}
EXT.changes.pCity = async function(el){
  const v = el.value;
  if(v === 'custom'){ showCustomCityForm(); return; }
  X.prefs.cityKey = v; X.prefs.custom = null; X.prefs.method = ''; await saveExt(X.prefs); stopCompass(); render();
};
EXT.changes.pMethod = async function(el){ X.prefs.method = el.value; await saveExt(X.prefs); render(); };
EXT.changes.pAsr = async function(el){ X.prefs.asr = el.value; await saveExt(X.prefs); render(); };
function showCustomCityForm(){
  showModal(`<h2>مدينة بإحداثيات</h2><p class="muted small">أدخل اسم المدينة وخط العرض والطول والمنطقة الزمنية.</p>
  <form data-form="x_customCity">
    <label class="field"><span>اسم المدينة</span><input name="name" maxlength="40" required></label>
    <label class="field"><span>خط العرض (مثال 30.04)</span><input name="lat" inputmode="decimal" required placeholder="30.0444"></label>
    <label class="field"><span>خط الطول (مثال 31.23)</span><input name="lon" inputmode="decimal" required placeholder="31.2357"></label>
    <label class="field"><span>المنطقة الزمنية (IANA)</span><input name="tz" value="${esc(Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo')}" required placeholder="Africa/Cairo"></label>
    <div class="row"><button class="btn btn-primary" type="submit">حفظ</button><button class="btn btn-ghost" type="button" data-action="closeModal">إلغاء</button></div></form>`);
}
EXT.forms.x_customCity = async function(form){
  const fd = new FormData(form);
  const name = (fd.get('name')||'').toString().trim(), lat = parseFloat(fd.get('lat')), lon = parseFloat(fd.get('lon')), tz = (fd.get('tz')||'').toString().trim();
  if(!name || isNaN(lat) || isNaN(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180){ toast('تأكد من الإحداثيات', 'error'); return; }
  try { new Intl.DateTimeFormat('en', {timeZone:tz}); } catch(e){ toast('المنطقة الزمنية غير صحيحة', 'error'); return; }
  X.prefs.cityKey = 'custom'; X.prefs.custom = {name:name, lat:lat, lon:lon, tz:tz}; X.prefs.method = ''; await saveExt(X.prefs);
  closeModal(); render();
};
EXT.actions.x_customCity = function(){ showCustomCityForm(); };
EXT.actions.x_geo = function(){
  if(!navigator.geolocation){ toast('الموقع غير مدعوم في متصفحك', 'warn'); return; }
  toast('جارٍ طلب الموقع بإذنك...', 'warn');
  navigator.geolocation.getCurrentPosition(async function(pos){
    const lat = pos.coords.latitude, lon = pos.coords.longitude;
    let nearest = null, best = 1e9;
    PCITIES.forEach(c => { const d = Math.hypot(c.lat - lat, (c.lon - lon)*Math.cos(lat*D2R)); if(d < best){ best = d; nearest = c; } });
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || (nearest && nearest.tz) || 'UTC';
    X.prefs.cityKey = 'custom'; X.prefs.custom = {name:'موقعي الحالي', lat:Math.round(lat*1000)/1000, lon:Math.round(lon*1000)/1000, tz:tz};
    X.prefs.method = best < 1.5 && nearest ? nearest.method : 'mwl'; await saveExt(X.prefs); render();
    toast('تم تحديد موقعك. الموقع يُحفظ على جهازك فقط', 'success');
  }, function(){ toast('لم يتم السماح بالموقع. اختر مدينتك من القائمة', 'warn'); }, {timeout:10000, maximumAge:600000});
};
EXT.actions.x_compass = function(){ if(_compassOn) stopCompass(); else startCompass(); };

/* =========================================================
   2) تذكير المستندات المهمة
   ========================================================= */
const DOC_TYPES = ['إقامة','جواز سفر','عقد عمل','فيزا / تأشيرة','رخصة قيادة','تأمين','بطاقة هوية','أخرى'];
function docInfo(d){
  const n = daysLeft(d.expiry);
  if(isNaN(n)) return {n:NaN, cls:'', label:'تاريخ غير صالح', labelEn:'Invalid date', text:'', textEn:''};
  if(n < 0) return {n:n, cls:'x-exp', label:'منتهي', labelEn:'Expired', text:'انتهى منذ ' + (-n) + ' يوم', textEn:'Expired ' + (-n) + ' days ago'};
  if(n === 0) return {n:n, cls:'x-exp', label:'ينتهي اليوم', labelEn:'Expires today', text:'ينتهي اليوم', textEn:'Expires today'};
  if(n <= 30) return {n:n, cls:'x-soon', label:'ينتهي قريبًا', labelEn:'Expires soon', text:'متبقي ' + n + ' يوم', textEn:n + ' days left'};
  return {n:n, cls:'x-ok', label:'ساري', labelEn:'Valid', text:'متبقي ' + n + ' يوم', textEn:n + ' days left'};
}
function sortedDocs(){ return X.docs.slice().sort((a,b) => { const x = docInfo(a).n, y = docInfo(b).n; return (isNaN(x)?1e9:x) - (isNaN(y)?1e9:y); }); }
function urgentDocs(){ return sortedDocs().filter(d => { const n = docInfo(d).n; return !isNaN(n) && n <= 30; }); }
EXT.views.docs = function(){
  const list = sortedDocs();
  const perm = ('Notification' in window) ? Notification.permission : 'unsupported';
  const nOn = X.notif && X.notif.enabled && perm === 'granted';
  return `<div class="container"><h1>${ic('a-docs','ic-h')}مستنداتي المهمة</h1>
  <div class="info-box">تُحفظ المستندات على جهازك فقط داخل المتصفح ولا تُرسل لأي خادم. يكفي كتابة الاسم وتاريخ الانتهاء، ولا تكتب أرقامًا حساسة.</div>
  <div class="row" style="margin-bottom:12px"><button class="btn btn-primary" type="button" data-action="x_addDoc">${ic('plus')} إضافة مستند</button>
  ${perm === 'unsupported' ? '' : `<button class="btn btn-ghost" type="button" data-action="x_docNotif">${ic('bell')} ${nOn ? 'إيقاف التنبيهات' : 'تفعيل التنبيهات'}</button>`}</div>
  ${perm === 'denied' ? '<div class="demo-banner">التنبيهات محظورة من إعدادات المتصفح لهذا الموقع. يمكنك السماح بها من إعدادات الموقع.</div>' : ''}
  ${nOn ? '<p class="muted small">التنبيهات مفعّلة: يظهر تنبيه للمستندات المنتهية أو التي ينتهي موعدها خلال 30 يومًا، مرة كل يوم عند فتح التطبيق. المتصفح لا يرسل تنبيهات والتطبيق مغلق تمامًا دون خادم.</p>' : ''}
  ${list.length ? list.map(d => { const i = docInfo(d); return `<div class="card x-doc ${i.cls}">
     <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div style="min-width:0"><strong>${esc(d.name || d.type)}</strong>
     <div class="muted small">${esc(d.type)} · ينتهي ${esc(fmtDate(d.expiry))}</div>${d.notes ? '<div class="small" style="margin-top:4px;white-space:pre-wrap;word-break:break-word">' + esc(d.notes) + '</div>' : ''}</div>
     <div style="text-align:center;flex:none"><span class="x-pill ${i.cls}">${esc(i.label)}</span><div class="small" style="margin-top:4px;font-weight:700">${esc(i.text)}</div></div></div>
     <div class="job-actions"><button class="btn btn-ghost btn-sm" type="button" data-action="x_editDoc" data-id="${esc(d.id)}">${ic('edit')} تعديل</button><button class="btn btn-ghost btn-sm" type="button" data-action="x_delDoc" data-id="${esc(d.id)}">${ic('trash')} حذف</button></div></div>`; }).join('')
   : '<div class="empty">لم تضف مستندات بعد. أضف الإقامة أو جواز السفر ليذكّرك التطبيق قبل الانتهاء.</div>'}
  <p class="muted small">الترتيب حسب الأقرب انتهاءً. مدد الصلاحية وإجراءات التجديد تختلف حسب كل دولة، راجع الجهة الرسمية.</p></div>`;
};
function showDocForm(d){
  d = d || {};
  showModal(`<h2>${d.id ? 'تعديل مستند' : 'إضافة مستند'}</h2>
  <form data-form="x_doc" data-id="${esc(d.id||'')}">
    <label class="field"><span>نوع المستند</span><select name="type">${DOC_TYPES.map(t => '<option' + (t === d.type ? ' selected' : '') + '>' + esc(t) + '</option>').join('')}</select></label>
    <label class="field"><span>اسم أو وصف (اختياري)</span><input name="name" maxlength="60" value="${esc(d.name||'')}" placeholder="مثال: إقامة السعودية"></label>
    <label class="field"><span>تاريخ الانتهاء</span><input type="date" name="expiry" required value="${esc(d.expiry||'')}"></label>
    <label class="field"><span>ملاحظات (اختياري)</span><textarea name="notes" rows="2" maxlength="200">${esc(d.notes||'')}</textarea></label>
    <div class="row"><button class="btn btn-primary" type="submit">حفظ</button><button class="btn btn-ghost" type="button" data-action="closeModal">إلغاء</button></div></form>`);
}
EXT.forms.x_doc = async function(form){
  const fd = new FormData(form);
  const expiry = (fd.get('expiry')||'').toString();
  if(isNaN(isoToDays(expiry))){ toast('اختر تاريخ انتهاء صحيح', 'error'); return; }
  const rec = {id: form.dataset.id || undefined, type:(fd.get('type')||'أخرى').toString(), name:(fd.get('name')||'').toString().trim(), expiry:expiry, notes:(fd.get('notes')||'').toString().trim(), createdAt:Date.now()};
  if(rec.id){ const old = X.docs.find(x => x.id === rec.id); if(old) rec.createdAt = old.createdAt; }
  await storePut('docs', rec);
  X.docs = await storeGetAll('docs');
  if(X.notif.last && rec.id){ delete X.notif.last[rec.id]; await saveExt(X.notif); }
  closeModal(); render(); toast('تم حفظ المستند', 'success'); EXT.checkDocNotifs();
};
EXT.actions.x_addDoc = function(){ showDocForm(); };
EXT.actions.x_editDoc = function(el){ const d = X.docs.find(x => x.id === el.id); if(d) showDocForm(d); };
EXT.actions.x_delDoc = async function(el){
  if(!confirm('حذف هذا المستند؟')) return;
  await storeDelete('docs', el.id); X.docs = await storeGetAll('docs'); render(); toast('تم الحذف', 'success');
};
EXT.actions.x_docNotif = async function(){
  if(!('Notification' in window)){ toast('متصفحك لا يدعم التنبيهات', 'warn'); return; }
  if(X.notif.enabled && Notification.permission === 'granted'){ X.notif.enabled = false; await saveExt(X.notif); render(); toast('تم إيقاف التنبيهات', 'success'); return; }
  let p = Notification.permission;
  if(p !== 'granted'){ try { p = await Notification.requestPermission(); } catch(e){ p = 'denied'; } }
  if(p === 'granted'){ X.notif.enabled = true; await saveExt(X.notif); render(); toast('تم تفعيل التنبيهات', 'success'); EXT.checkDocNotifs(); }
  else { render(); toast('لم يتم السماح بالتنبيهات', 'warn'); }
};
EXT.checkDocNotifs = async function(){
  try {
    if(!X.notif || !X.notif.enabled || !('Notification' in window) || Notification.permission !== 'granted') return;
    const today = todayLocalISO(); let changed = false;
    for(const d of urgentDocs()){
      if((X.notif.last || {})[d.id] === today) continue;
      const i = docInfo(d);
      const title = 'غربة مصري: ' + (d.name || d.type) + (i.n < 0 ? ' منتهي' : ' ينتهي قريبًا');
      const opts = {body: i.text + ' (' + d.type + ')', icon:'icons/icon-192.png', tag:'doc-' + d.id, lang:'ar', dir:'rtl'};
      try {
        const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
        if(reg && reg.showNotification) await reg.showNotification(title, opts); else new Notification(title, opts);
      } catch(e){ try { new Notification(title, opts); } catch(e2){} }
      X.notif.last = X.notif.last || {}; X.notif.last[d.id] = today; changed = true;
    }
    if(changed) await saveExt(X.notif);
  } catch(e){ console.warn('notif', e); }
};

/* =========================================================
   3) مجتمعات المدن
   ========================================================= */
const BASE_CITIES = ['الرياض','جدة','دبي','أبو ظبي','مدينة الكويت','الدوحة','برلين','تورونتو'];
const SEED_CITY_POSTS = [];
function pickedCities(){ return (X.cities && X.cities.picked) || []; }
function cityLabel(k){ const p = pickedCities().find(x => x.k === k); return p ? p.l : String(k == null ? '' : k).replace(/^مضافة: /, ''); }
function allCities(){ return BASE_CITIES.concat(pickedCities().map(x => x.k).filter(k => BASE_CITIES.indexOf(k) === -1), X.cities.custom || []); }
function localCitiesView(offline){
  const cities = allCities();
  if(!state.cityTab || cities.indexOf(state.cityTab) === -1){
    const p = data.profile && data.profile.city; state.cityTab = cities.indexOf(p) !== -1 ? p : cities[0];
  }
  const c = state.cityTab;
  const qs = X.cposts.filter(p => p.city === c && p.type === 'q').sort((a,b) => (b.createdAt||0) - (a.createdAt||0));
  const isCustom = (X.cities.custom || []).indexOf(c) !== -1;
  return `<div class="container"><h1>${ic('a-cities','ic-h')}مجتمعات المدن</h1>
  <div class="demo-banner">${offline ? 'لا يوجد اتصال بالمجتمع المشترك الآن، فهذا هو الوضع المحلي. ' : 'هذه مدينة أضفتها بنفسك. '}الأسئلة والإجابات هنا تُحفظ على هذا الجهاز فقط ولا يراها أحد غيرك.</div>
  <div class="chips">${cities.map(x => '<button type="button" data-action="x_city" data-city="' + esc(x) + '" class="' + (x === c ? 'active' : '') + '">' + esc(cityLabel(x)) + '</button>').join('')}<button type="button" data-action="x_cityPicker">🌍 ${T2('كل الدول والمدن','All countries and cities')}</button><button type="button" data-action="x_addCity">+ مدينة</button></div>
  <div class="section-header"><h2>أسئلة ${esc(cityLabel(c))}</h2>${isCustom ? '<button type="button" data-action="x_delCity" data-city="' + esc(c) + '">حذف المدينة</button>' : ''}</div>
  <form class="card" data-form="x_ask"><label class="field" style="margin-bottom:8px"><span>اسأل سؤالًا في مجتمع ${esc(cityLabel(c))}</span><textarea name="body" rows="2" maxlength="400" required placeholder="اكتب سؤالك..."></textarea></label><button class="btn btn-primary btn-sm" type="submit">نشر السؤال</button></form>
  ${qs.length ? qs.map(q => {
    const ans = X.cposts.filter(a => a.type === 'a' && a.qid === q.id).sort((a,b) => (a.createdAt||0) - (b.createdAt||0));
    const open = !!(state.openQ && state.openQ[q.id]);
    return `<div class="post-card"><div class="post-head"><div><div class="post-author">${esc(q.author)} </div><div class="post-time">${esc(timeAgo(q.createdAt))}</div></div></div>
    <div class="post-body">${esc(q.body)}</div>
    <div class="post-actions"><button class="btn btn-ghost btn-sm" type="button" data-action="x_toggleQ" data-id="${esc(q.id)}">${ic('message')} الإجابات (${ans.length})</button>${q.isDemo ? '' : '<button class="btn btn-ghost btn-sm" type="button" data-action="x_delPost" data-id="' + esc(q.id) + '">' + ic('trash') + ' حذف</button>'}</div>
    ${open ? `<div class="comments">${ans.length ? ans.map(a => `<div class="comment"><div class="comment-author">${esc(a.author)} </div><div style="white-space:pre-wrap;word-break:break-word">${esc(a.body)}</div>${a.isDemo ? '' : '<button class="btn btn-ghost btn-sm" type="button" style="margin-top:4px" data-action="x_delPost" data-id="' + esc(a.id) + '">' + ic('trash') + ' حذف</button>'}</div>`).join('') : '<div class="muted small">لا توجد إجابات بعد.</div>'}
      <form data-form="x_answer" data-qid="${esc(q.id)}" style="display:flex;gap:6px;margin-top:8px"><input name="body" placeholder="اكتب إجابتك..." required maxlength="400" style="flex:1;padding:8px;border:1px solid var(--border);border-radius:8px;background:var(--card);color:var(--text)"><button class="btn btn-primary btn-sm" type="submit">إرسال</button></form></div>` : ''}</div>`;
  }).join('') : '<div class="empty">لا توجد أسئلة في هذه المدينة بعد. كن أول من يسأل.</div>'}
  </div>`;
};
/* ---- المجتمع المشترك (Supabase) ---- */
const SB = {url:'https://lxcrfmfakwkyropfpgut.supabase.co', key:'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx4Y3JmbWZha3dreXJvcGZwZ3V0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNTcxNTAsImV4cCI6MjExMTczMzE1MH0.XBMK_xUsGCEXzy2pXBwI2QxfGH8EDhAzqfrJKkZGlyQ'};
const SB_SESS = 'ghorba_sb_session', SB_CACHE = 'ghorba_sb_cache';
/* كاش مجتمعات المدن كان بيكبر لحد 4.8 ميجا مقابل حد 5 ميجا للمتصفح. بنحفظ آخر 3 مدن بس،
   ولو لسه فوق الحد بنشيل أقدم واحدة، عشان الكتابة ماتفشلش في نص الاستخدام. */
const SB_CACHE_MAX_CITIES = 3, SB_CACHE_MAX_CHARS = 1200000;
function sbCacheSave(){
  try {
    const keys = Object.keys(SH.cache || {});
    while(keys.length > SB_CACHE_MAX_CITIES){ delete SH.cache[keys.shift()]; }
    let out = JSON.stringify(SH.cache);
    while(out.length > SB_CACHE_MAX_CHARS && keys.length > 1){ delete SH.cache[keys.shift()]; out = JSON.stringify(SH.cache); }
    if(out.length > SB_CACHE_MAX_CHARS){ SH.cache = {}; out = '{}'; }
    localStorage.setItem(SB_CACHE, out);
  } catch(e){ try { SH.cache = {}; localStorage.removeItem(SB_CACHE); } catch(e2){} }
}
const SB_SITE = location.origin + location.pathname;
const SH = {data:{}, loading:{}, failed:{}, session:null};
try { SH.session = JSON.parse(localStorage.getItem(SB_SESS) || 'null'); } catch(e){ SH.session = null; }
try { SH.cache = JSON.parse(localStorage.getItem(SB_CACHE) || '{}') || {}; } catch(e){ SH.cache = {}; }
function sbSaveSession(s){ const prevU = SH.session && SH.session.user_id, nextU = s && s.user_id; SH.session = s; if(prevU !== nextU){ setTimeout(function(){ try { if(SL.housing){ SL.housingAt = 0; SL.housingLoading = false; slLoad('housing'); } } catch(e){} }, 300); } try { if(s) localStorage.setItem(SB_SESS, JSON.stringify(s)); else localStorage.removeItem(SB_SESS); } catch(e){} }
async function sbFetch(path, opts, token){
  opts = opts || {};
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 12000);
  try {
    const h = Object.assign({apikey:SB.key, 'Content-Type':'application/json'}, opts.headers || {});
    h.Authorization = 'Bearer ' + (token || SB.key);
    const r = await fetch(SB.url + path, {method:opts.method || 'GET', headers:h, body:opts.body ? JSON.stringify(opts.body) : undefined, signal:ctl.signal});
    let j = null; const t = await r.text(); if(t){ try { j = JSON.parse(t); } catch(e){} }
    if(window.gmNet) gmNet(true);
    return {ok:r.ok, status:r.status, json:j};
  } catch(e){
    /* بلاغ انقطاع الشبكة للاتصال الحقيقي بس: أي رد من الخادم (401/403/500) معناه إن الشبكة شغالة */
    const offline = (typeof navigator !== 'undefined' && navigator.onLine === false)
      || (e && (e.name === 'TypeError' || e.name === 'AbortError'))
      || /Failed to fetch|NetworkError|Load failed|network|aborted/i.test(String((e && e.message) || ''));
    if(offline && window.gmNet) gmNet(false);
    throw e;
  } finally { clearTimeout(to); }
}
async function sbToken(){
  const s = SH.session; if(!s) return null;
  if(s.expires_at && s.expires_at - 60 > Date.now()/1000) return s.access_token;
  try {
    const r = await sbFetch('/auth/v1/token?grant_type=refresh_token', {method:'POST', body:{refresh_token:s.refresh_token}});
    if(r.ok && r.json && r.json.access_token){ sbSaveSession(Object.assign({}, s, {access_token:r.json.access_token, refresh_token:r.json.refresh_token, expires_at:r.json.expires_at || (Math.floor(Date.now()/1000) + (r.json.expires_in||3600))})); return SH.session.access_token; }
    if(r.status === 400 || r.status === 401){ sbSaveSession(null); return null; }
  } catch(e){}
  return s.access_token;
}
async function handleAuthRedirect(){
  const h = location.hash || '';
  if(h.indexOf('access_token=') === -1 && h.indexOf('error=') === -1) return;
  const t = {}; new URLSearchParams(h.replace(/^#/, '')).forEach((v, k) => { t[k] = v; });
  try { history.replaceState(history.state, '', location.pathname); } catch(e){}
  if(t.error){ toast(t.error_code === 'otp_expired' ? 'لينك البريد منتهي الصلاحية. اطلب لينك جديد من صفحة الدخول.' : 'لينك البريد غير صالح أو استُخدم من قبل. اطلب لينك جديد.', 'warn'); return; }
  if(!t.access_token) return;
  const exp = Math.floor(Date.now()/1000) + (parseInt(t.expires_in, 10) || 3600);
  if(t.type === 'recovery'){ SH.recovery = {access_token:t.access_token, refresh_token:t.refresh_token || '', expires_at:exp}; shResetModal(); return; }
  try {
    const r = await sbFetch('/auth/v1/user', {}, t.access_token);
    if(r.ok && r.json && r.json.id){
      const um = r.json.user_metadata || {};
      let name = um.display_name || um.full_name || um.name || 'عضو';
      try { const pr = await sbFetch('/rest/v1/profiles?id=eq.' + encodeURIComponent(r.json.id) + '&select=display_name', {}, t.access_token); if(pr.ok && pr.json && pr.json[0] && pr.json[0].display_name) name = pr.json[0].display_name; } catch(e){}
      sbSaveSession({access_token:t.access_token, refresh_token:t.refresh_token, expires_at:exp, user_id:r.json.id, name:name});
      render(); toast(t.provider_token ? 'تم تسجيل الدخول' : 'تم تأكيد بريدك الإلكتروني وتم تسجيل دخولك', 'success');
    }
  } catch(e){}
}
function shResetModal(){
  if(!SH.recovery) return;
  showModal('<h2>كلمة مرور جديدة</h2><form data-form="x_sResetForm"><p class="small" style="line-height:1.9">اختر كلمة مرور جديدة لحسابك (8 أحرف على الأقل).</p><label class="field"><span>كلمة المرور الجديدة</span><input name="password" type="password" minlength="8" required autocomplete="new-password" dir="ltr"></label><div class="row"><button class="btn btn-primary" type="submit">حفظ وتسجيل الدخول</button></div></form>');
}
EXT.forms.x_sResetForm = async function(form){
  const pw = (new FormData(form).get('password') || '').toString();
  const rec = SH.recovery;
  if(!rec){ closeModal(); toast('لينك إعادة التعيين غير صالح. اطلب لينك جديد.', 'warn'); return; }
  try {
    const r = await sbFetch('/auth/v1/user', {method:'PUT', body:{password:pw}}, rec.access_token);
    if(!r.ok){ toast(sbErr(r), 'warn'); return; }
    const name = (r.json && r.json.user_metadata && r.json.user_metadata.display_name) || 'عضو';
    sbSaveSession({access_token:rec.access_token, refresh_token:rec.refresh_token, expires_at:rec.expires_at, user_id:r.json && r.json.id, name:name});
    SH.recovery = null; closeModal(); render(); toast('تم تغيير كلمة المرور وتم تسجيل دخولك', 'success');
  } catch(e){ toast('لا يوجد اتصال بالإنترنت', 'warn'); }
};
window.handleAuthRedirect = handleAuthRedirect;
/* the startup call in init() runs before this script block exists, so handle the redirect here */
try { handleAuthRedirect(); } catch(e){ console.error(e); }
function sbIsShared(city){ return BASE_CITIES.indexOf(city) !== -1 || String(city).indexOf('مضافة: ') === 0 || pickedCities().some(x => x.k === city); }
function sbErr(r){
  const m = JSON.stringify((r && r.json) || {});
  if(m.indexOf('rate_limit') !== -1) return 'طلبات كثيرة في وقت قصير. انتظر قليلًا ثم حاول مرة أخرى.';
  if(m.indexOf('check constraint') !== -1) return 'أحد الحقول أقصر أو أطول من المسموح. راجع البيانات وحاول مرة أخرى.';
  if(r && r.status === 401) return 'انتهت جلستك. سجّل الدخول مرة أخرى.';
  if(r && r.status === 409) return 'سبق أن أبلغت عن هذا المحتوى.';
  if(m.indexOf('already') !== -1 || m.indexOf('registered') !== -1) return 'هذا البريد مسجّل بالفعل. جرّب تسجيل الدخول.';
  if(m.indexOf('Invalid login') !== -1 || m.indexOf('invalid_credentials') !== -1) return 'البريد أو كلمة المرور غير صحيحة.';
  if(m.indexOf('email_not_confirmed') !== -1) return 'بريدك لم يُؤكد بعد. افتح رسالة التأكيد في بريدك.';
  if(m.indexOf('weak_password') !== -1 || m.indexOf('Password should') !== -1) return 'كلمة المرور ضعيفة. استخدم 8 أحرف على الأقل.';
  if(m.indexOf('over_request_rate_limit') !== -1 || (r && r.status === 429)) return 'محاولات كثيرة. انتظر قليلًا.';
  return 'تعذّر تنفيذ الطلب. حاول لاحقًا.';
}
async function shLoad(city){
  if(!sbIsShared(city) || SH.loading[city]) return;
  SH.loading[city] = true;
  try {
    const q = '/rest/v1/posts?city=eq.' + encodeURIComponent(city) + '&select=id,body,created_at,user_id,profiles(display_name)&order=created_at.desc&limit=50';
    const pr = await sbFetch(q);
    if(!pr.ok || !Array.isArray(pr.json)) throw new Error('posts ' + pr.status);
    let ans = [];
    if(pr.json.length){
      const ids = pr.json.map(p => p.id).join(',');
      const ar = await sbFetch('/rest/v1/answers?post_id=in.(' + ids + ')&select=id,post_id,body,created_at,user_id,profiles(display_name)&order=created_at.asc&limit=500');
      if(!ar.ok || !Array.isArray(ar.json)) throw new Error('answers ' + ar.status);
      ans = ar.json;
    }
    SH.data[city] = {posts:pr.json, answers:ans, at:Date.now()};
    SH.failed[city] = false;
    SH.cache[city] = SH.data[city]; sbCacheSave();
  } catch(e){ SH.failed[city] = true; }
  SH.loading[city] = false;
  if(state.view === 'cities') render();
}
async function shWrite(path, body){
  const t = await sbToken();
  if(!t){ toast('سجّل الدخول أولًا', 'warn'); shAuthModal('login'); return null; }
  try { return await sbFetch(path, {method:'POST', body:body, headers:{Prefer:'return=minimal'}}, t); }
  catch(e){ toast('لا يوجد اتصال بالإنترنت. لم يتم الإرسال.', 'warn'); return null; }
}
function shName(x){ return (x.profiles && x.profiles.display_name) || 'عضو'; }
function shMine(x){ return SH.session && SH.session.user_id && x.user_id === SH.session.user_id; }
function shAuthBar(){
  if(SH.session) return '<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><span class="small">مسجّل الدخول باسم <b>' + esc(SH.session.name || 'عضو') + '</b></span><span><button type="button" class="btn btn-ghost btn-sm" data-view="account">حسابي</button> <button type="button" class="btn btn-ghost btn-sm" data-action="x_sLogout">تسجيل الخروج</button></span></div>';
  return '<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><span class="small">يمكنك القراءة بدون حساب. للنشر أو الإبلاغ سجّل الدخول.</span><span><button type="button" class="btn btn-primary btn-sm" data-action="x_sAuth" data-mode="login">دخول</button> <button type="button" class="btn btn-ghost btn-sm" data-action="x_sAuth" data-mode="signup">حساب جديد</button></span></div>';
}
const EMAILS_ON = true; // emails off until custom SMTP is set; flip to true to restore verification/reset UI
function shAuthModal(mode){
  const su = mode === 'signup';
  showModal('<h2>' + (su ? 'حساب جديد' : 'تسجيل الدخول') + '</h2><form data-form="' + (su ? 'x_sSignup' : 'x_sLogin') + '">' +
    (su ? '<label class="field"><span>الاسم الظاهر للجميع (2 إلى 30 حرفًا)</span><input name="name" minlength="2" maxlength="30" required></label>' : '') +
    '<label class="field"><span>البريد الإلكتروني</span><input name="email" type="email" required autocomplete="email" dir="ltr"></label>' +
    '<label class="field"><span>كلمة المرور (8 أحرف على الأقل)</span><input name="password" type="password" minlength="8" required autocomplete="' + (su ? 'new-password' : 'current-password') + '" dir="ltr"></label>' +
    '<p class="muted small">' + (su && EMAILS_ON ? 'سنرسل رسالة تأكيد إلى بريدك، والحساب لا يعمل قبل التأكيد. ' : '') + 'الاسم الظاهر ومنشوراتك تظهر لكل المستخدمين. <a href="#" data-action="x_sPrivacy">ملاحظة الخصوصية</a></p>' +
    '<div class="row"><button class="btn btn-ghost btn-block" type="button" data-action="x_sGoogle" style="gap:10px"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>المتابعة بحساب جوجل</button></div><p class="muted small" style="margin:6px 0">أو بالبريد الإلكتروني:</p>' +
    '<div class="row"><button class="btn btn-primary" type="submit">' + (su ? 'إنشاء الحساب' : 'دخول') + '</button><button class="btn btn-ghost" type="button" data-action="closeModal">إلغاء</button></div>' +
    '<p class="small" style="margin-top:8px">' + (su || !EMAILS_ON ? '' : '<a href="#" data-action="x_sForgot">نسيت كلمة المرور؟</a> · ') + '<a href="#" data-action="x_sAuth" data-mode="' + (su ? 'login' : 'signup') + '">' + (su ? 'لدي حساب بالفعل' : 'إنشاء حساب جديد') + '</a></p></form>');
}
EXT.actions.x_sAuth = function(el){ shAuthModal(el.mode); };
const FB_ON = false; // flip to true after the Facebook provider is enabled in Supabase
EXT.actions.x_sFacebook = function(){
  const back = location.origin + location.pathname;
  location.href = SB.url + '/auth/v1/authorize?provider=facebook&scopes=email&redirect_to=' + encodeURIComponent(back);
};
EXT.actions.x_sGoogle = function(){
  const back = location.origin + location.pathname;
  location.href = SB.url + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(back);
};
function shCheckEmailModal(email, kind){
  showModal('<h2>راجع بريدك الإلكتروني</h2><div style="line-height:1.9;font-size:14px"><p>' + (kind === 'unconfirmed' ? 'حسابك موجود لكن بريدك لم يُؤكد بعد. ' : '') + 'أرسلنا رسالة تأكيد إلى <b dir="ltr">' + esc(email) + '</b>. افتحها واضغط لينك التأكيد، وبعدها سجّل الدخول.</p><p class="muted small">لو لم تجد الرسالة، راجع مجلد الرسائل غير المرغوبة (Spam).</p></div><div class="row"><button class="btn btn-ghost btn-sm" type="button" data-action="x_sResend" data-email="' + esc(email) + '">إعادة إرسال رسالة التأكيد</button><button class="btn btn-primary" type="button" data-action="closeModal">حسنًا</button></div>');
}
EXT.actions.x_sResend = async function(el){
  try {
    const r = await sbFetch('/auth/v1/resend', {method:'POST', body:{type:'signup', email:el.email}});
    if(!r.ok){ toast(sbErr(r), 'warn'); return; }
    toast('أُرسلت رسالة تأكيد جديدة', 'success');
  } catch(e){ toast('لا يوجد اتصال بالإنترنت', 'warn'); }
};
EXT.actions.x_sForgot = function(){
  showModal('<h2>إعادة تعيين كلمة المرور</h2><form data-form="x_sForgotForm"><p class="small" style="line-height:1.9">اكتب بريدك المسجّل وسنرسل لك لينك لاختيار كلمة مرور جديدة.</p><label class="field"><span>البريد الإلكتروني</span><input name="email" type="email" required autocomplete="email" dir="ltr"></label><div class="row"><button class="btn btn-primary" type="submit">إرسال اللينك</button><button class="btn btn-ghost" type="button" data-action="closeModal">إلغاء</button></div></form>');
};
EXT.forms.x_sForgotForm = async function(form){
  const email = (new FormData(form).get('email') || '').toString().trim();
  try {
    const r = await sbFetch('/auth/v1/recover?redirect_to=' + encodeURIComponent(SB_SITE), {method:'POST', body:{email:email}});
    if(!r.ok){ toast(sbErr(r), 'warn'); return; }
    showModal('<h2>راجع بريدك الإلكتروني</h2><p class="small" style="line-height:1.9">إذا كان هذا البريد مسجّلًا لدينا فقد أرسلنا إليه لينك إعادة التعيين. اللينك صالح لمدة ساعة. راجع مجلد الرسائل غير المرغوبة إن لم تجده.</p><div class="row"><button class="btn btn-primary" type="button" data-action="closeModal">حسنًا</button></div>');
  } catch(e){ toast('لا يوجد اتصال بالإنترنت', 'warn'); }
};
EXT.actions.x_sPrivacy = function(){
  showModal('<h2>ملاحظة الخصوصية</h2><div style="line-height:1.9;font-size:14px">' +
   '<p>نحفظ بريدك الإلكتروني وكلمة مرور مشفّرة والاسم الذي تختاره، لأجل تسجيل الدخول فقط. لا نبيع بياناتك ولا نرسل لك إعلانات.' + (EMAILS_ON ? ' نرسل فقط رسائل تأكيد البريد وإعادة تعيين كلمة المرور.' : '') + '</p>' +
   '<p>الأسئلة والإجابات وإعلانات الوظائف والسكن التي تنشرها والاسم الظاهر معها <b>يراها كل من يفتح التطبيق</b>. لا تكتب رقم هاتفك أو عنوانك أو بيانات مستنداتك إلا إذا قبلت ظهورها للجميع.</p>' +
   '<p>المنشورات والإعلانات بتظهر من غير مراجعة قبل النشر. تقدر تحذف منشوراتك وإجاباتك وإعلاناتك في أي وقت، وتبلّغ عن أي محتوى مسيء، وأي محتوى يبلّغ عنه 5 مستخدمين بيختفي تلقائيًا.</p>' +
   '<p>في قسم «المساعد» سؤالك يُرسَل إلى خدمة ذكاء اصطناعي (Google Gemini) عشان يترد عليه، وممكن جوجل تستخدمه لتحسين خدماتها على الخطة المجانية. لا ترسل فيه رقمك القومي أو بياناتك البنكية.</p>' +
   '<p>التطبيق لسه بيتطوّر. تقدر تحذف حسابك وكل اللي نشرته في أي وقت من صفحة «حسابي».</p><p><a href="privacy.html" target="_blank" rel="noopener">سياسة الخصوصية الكاملة</a> · <a href="terms.html" target="_blank" rel="noopener">شروط الاستخدام</a></p></div><div class="row"><button class="btn btn-primary" type="button" data-action="closeModal">حسنًا</button></div>');
};
async function shAuthDone(r, fallbackName){
  if(!(r.ok && r.json && r.json.access_token)){ toast(sbErr(r), 'warn'); return; }
  const j = r.json; let name = fallbackName || (j.user && j.user.user_metadata && j.user.user_metadata.display_name) || '';
  const uid = j.user && j.user.id;
  try { const pr = await sbFetch('/rest/v1/profiles?id=eq.' + encodeURIComponent(uid) + '&select=display_name', {}, j.access_token); if(pr.ok && pr.json && pr.json[0]) name = pr.json[0].display_name; } catch(e){}
  sbSaveSession({access_token:j.access_token, refresh_token:j.refresh_token, expires_at:j.expires_at || (Math.floor(Date.now()/1000) + (j.expires_in||3600)), user_id:uid, name:name || 'عضو'});
  closeModal(); render(); toast('تم تسجيل الدخول', 'success');
}
EXT.forms.x_sSignup = async function(form){
  const f = new FormData(form); const name = (f.get('name')||'').toString().trim();
  if(name.length < 2 || name.length > 30){ toast('الاسم من 2 إلى 30 حرفًا', 'warn'); return; }
  try {
    const email = (f.get('email')||'').toString().trim();
    const r = await sbFetch('/auth/v1/signup?redirect_to=' + encodeURIComponent(SB_SITE), {method:'POST', body:{email:email, password:(f.get('password')||'').toString(), data:{display_name:name}}});
    if(EMAILS_ON && r.ok && r.json && !r.json.access_token){ shCheckEmailModal(email, 'signup'); return; }
    await shAuthDone(r, name);
  } catch(e){ toast('لا يوجد اتصال بالإنترنت', 'warn'); }
};
EXT.forms.x_sLogin = async function(form){
  const f = new FormData(form);
  try {
    const email = (f.get('email')||'').toString().trim();
    const r = await sbFetch('/auth/v1/token?grant_type=password', {method:'POST', body:{email:email, password:(f.get('password')||'').toString()}});
    if(EMAILS_ON && !r.ok && JSON.stringify((r && r.json) || {}).indexOf('email_not_confirmed') !== -1){ shCheckEmailModal(email, 'unconfirmed'); return; }
    await shAuthDone(r);
  } catch(e){ toast('لا يوجد اتصال بالإنترنت', 'warn'); }
};
EXT.actions.x_sLogout = async function(){
  const t = SH.session && SH.session.access_token;
  sbSaveSession(null); render(); toast('تم تسجيل الخروج', 'success');
  if(t){ try { await sbFetch('/auth/v1/logout', {method:'POST'}, t); } catch(e){} }
};
EXT.forms.x_sAsk = async function(form){
  const body = (new FormData(form).get('body')||'').toString().trim(); if(body.length < 2){ toast('السؤال قصير جدًا', 'warn'); return; }
  const r = await shWrite('/rest/v1/posts', {city:state.cityTab, body:body}); if(!r) return;
  if(!r.ok){ toast(sbErr(r), 'warn'); return; }
  toast('تم النشر للجميع', 'success'); SH.loading[state.cityTab] = false; await shLoad(state.cityTab);
};
EXT.forms.x_sAnswer = async function(form){
  const body = (new FormData(form).get('body')||'').toString().trim(); if(!body) return;
  const r = await shWrite('/rest/v1/answers', {post_id:form.dataset.qid, body:body}); if(!r) return;
  if(!r.ok){ toast(sbErr(r), 'warn'); return; }
  state.openQ = state.openQ || {}; state.openQ[form.dataset.qid] = true; SH.loading[state.cityTab] = false; await shLoad(state.cityTab);
};
EXT.actions.x_sDel = async function(el){
  if(!confirm('حذف هذا المحتوى للجميع؟')) return;
  const t = await sbToken(); if(!t){ shAuthModal('login'); return; }
  try {
    const r = await sbFetch('/rest/v1/' + (el.kind === 'a' ? 'answers' : 'posts') + '?id=eq.' + encodeURIComponent(el.id), {method:'DELETE', headers:{Prefer:'return=minimal'}}, t);
    if(!r.ok){ toast(sbErr(r), 'warn'); return; }
    toast('تم الحذف', 'success'); SH.loading[state.cityTab] = false; await shLoad(state.cityTab);
  } catch(e){ toast('لا يوجد اتصال بالإنترنت', 'warn'); }
};
EXT.actions.x_sReport = async function(el){
  if(!SH.session){ toast('سجّل الدخول للإبلاغ', 'warn'); shAuthModal('login'); return; }
  if(!confirm('الإبلاغ عن هذا المحتوى كمسيء أو غير مناسب؟')) return;
  const r = await shWrite('/rest/v1/reports', {target_type:el.kind === 'a' ? 'answer' : 'post', target_id:el.id}); if(!r) return;
  if(!r.ok){ toast(sbErr(r), 'warn'); return; }
  toast('تم إرسال البلاغ، شكرًا لك', 'success');
};
/* ---- إعلانات الوظائف والسكن المشتركة (Supabase) ---- */
EXT.actions.x_slRetry = function(el){
  /* a failed shared-data fetch leaves the section empty until the connection returns; let the user ask again now */
  try{
    const k = (el && el.kind === 'housing') ? 'housing' : 'jobs';
    EXT.sb.SL[k + 'Failed'] = false;
    EXT.sb.SL[k + 'Loading'] = false;
    EXT.sb.SL[k] = null;
    EXT.sb.slRefresh(k);
    toast(T2('بنحاول تاني…','Trying again…'), 'success');
    render();
  }catch(e){}
};
const SL = {jobs:null, housing:null, jobsAt:0, housingAt:0, jobsFailed:false, housingFailed:false, jobsFailAt:0, housingFailAt:0, jobsLoading:false, housingLoading:false};
const SL_COLS = {
  jobs:'id,title,country,city,area,field,job_type,salary,hours,description,contact,lat,lon,created_at,user_id,profiles(display_name)',
  housing:'id,title,country,city,area,kind,price,description,contact,photos,rooms,size_m2,available_from,furnished,phone,by_team,lat,lon,created_at,user_id,profiles(display_name)'
};
function slMap(x){
  return {id:x.id, title:x.title, country:x.country, city:x.city, area:x.area || '',
    field:x.field || '', type:x.job_type || '', salary:x.salary || '', hours:x.hours || '',
    kind:x.kind || '', price:x.price || '', photos:(Array.isArray(x.photos) ? x.photos.filter(p => typeof p === 'string') : []), rooms:(typeof x.rooms === 'number' ? x.rooms : null), sizeM2:(typeof x.size_m2 === 'number' ? x.size_m2 : null), availableFrom:x.available_from || '', furnished:x.furnished || '', phone:x.phone || '', byTeam:!!x.by_team, description:x.description || '', contact:x.contact || '',
    createdAt:Date.parse(x.created_at) || Date.now(), user_id:x.user_id,
    lat:(typeof x.lat === 'number' ? x.lat : null), lon:(typeof x.lon === 'number' ? x.lon : null),
    author:shName(x), mine:shMine(x), shared:true, isDemo:false, source:(x.by_team ? 'فريق التطبيق' : 'مستخدم')};
}
/* مصادر اتشالت 2026-12-22 لأن شروطها بتمنع نشر إعلاناتها عندنا (Arbeitnow و Remotive).
   الصفوف القديمة لسه في الجدول لحد ما تتمسح بمفتاح service_role، فبنستبعدها هنا كمان
   عشان ما تظهرش لأي مستخدم في الوقت ده. */
const SL_BLOCKED = {Arbeitnow:1, Remotive:1,
  /* EURES removed 2026-12-29: the portal's terms prohibit automated extraction for republication and
     limit API use to partner organisations recognised by an NCO. Kept in the block list so any rows still
     in the shared table or the snapshot never reach a user; restore only if that ever changes. */
  'EURES (European Labour Authority)':1, EURES:1};
function slSrcOk(x){ return !!x && !SL_BLOCKED[String(x.source_name || '')]; }
window.slSrcOk = slSrcOk;
function slMapImp(x){
  return {id:'imp-' + x.id, title:x.title, country:x.country, city:x.city || '', area:'', field:'', type:x.job_type || '', salary:x.salary || '', hours:'',
    kind:'', price:'', description:x.description || '', contact:'', createdAt:Date.parse(x.posted_at || x.fetched_at) || Date.now(), fetchedAt:Date.parse(x.fetched_at) || 0, user_id:null,
    author:'', mine:false, shared:true, isDemo:false, imported:true, company:x.company || '', url:x.url, remote:!!x.remote, source:x.source_name};
}
window.slMap = slMap; window.slMapImp = slMapImp;
async function slLoad(kind){
  if(SL[kind + 'Loading']) return;
  SL[kind + 'Loading'] = true;
  try {
    const tk = SH.session ? await sbToken() : null;
    const r = await sbFetch('/rest/v1/' + kind + '?select=' + (tk ? SL_COLS[kind] : SL_COLS[kind].replace(',phone', '')) + '&order=created_at.desc&limit=100', {}, tk);
    if(!r.ok || !Array.isArray(r.json)) throw new Error(kind + ' ' + r.status);
    let imp = [];
    if(kind === 'jobs'){
      SL.impFailed = false;
      try {
        /* The server returns at most 1000 rows per request, so read every page (newest first) or whole countries go missing. */
        const impCols = 'id,source_name,country,city,title,company,job_type,salary,remote,url,posted_at,fetched_at'; /* the long description is fetched only when a job is opened: it was about 60% of the download */
        let ri = {ok:true, json:[]};
        /* the user's own country first, so the list can show quickly on a slow connection; the rest follows */
        const myC = (data.profile && data.profile.country) ? String(data.profile.country) : '';
        const ordr = '&order=posted_at.desc.nullslast,id.asc&limit=1000';
        let cf = '';
        let early = [];
        if(myC){
          /* the newest ads from the user's own country, so the list can show something in seconds:
             a whole country page can be a thousand rows and on mobile data the rest takes tens of seconds */
          const p0 = await sbFetch('/rest/v1/imported_jobs?select=' + impCols + '&country=eq.' + encodeURIComponent(myC) + '&order=posted_at.desc.nullslast,id.asc&limit=200');
          if(p0.ok && Array.isArray(p0.json) && p0.json.length){
            early = p0.json;
            if(p0.json.length < 200) cf = '&country=neq.' + encodeURIComponent(myC);
            SL.jobs = r.json.map(slMap).concat(early.map(slMapImp)).sort((a, b) => b.createdAt - a.createdAt);
            SL.jobsAt = Date.now(); SL.jobsFailed = false;
            if(state.view === 'jobs') render();
          }
        }
        for(let off = 0; off < 8000; off += 1000){
          const pg = await sbFetch('/rest/v1/imported_jobs?select=' + impCols + cf + ordr + '&offset=' + off);
          if(!pg.ok || !Array.isArray(pg.json)){ if(off === 0 && !ri.json.length) ri = pg; break; }
          ri.json = ri.json.concat(pg.json);
          if(pg.json.length < 1000) break;
        }
        /* the country page fetched first overlaps the full table, and it is also the fallback when the rest fails */
        if(early.length && (!ri.ok || !Array.isArray(ri.json))) ri = {ok:true, json: early};
        if(early.length && Array.isArray(ri.json) && ri.json.length){
          const seen = {}, merged = [];
          ri.json.forEach(function(x){ if(x && x.id && !seen[x.id]){ seen[x.id] = 1; merged.push(x); } });
          early.forEach(function(x){ if(x && x.id && !seen[x.id]){ seen[x.id] = 1; merged.push(x); } });
          ri.json = merged;
        }
        const rs = await sbFetch('/rest/v1/job_source_status?select=source,source_name,country,last_ok,ok');
        if(ri.ok && Array.isArray(ri.json)) imp = ri.json.filter(slSrcOk).map(slMapImp); else SL.impFailed = true;
        if(rs.ok && Array.isArray(rs.json)) SL.status = rs.json;
        /* the daily snapshot the repo's refresh job writes, so the list keeps getting new jobs even if the shared table stops updating */
        try {
          const lr = await fetch('live/jobs.json?h=' + Math.floor(Date.now() / 3600000), {cache:'no-store'});
          if(lr.ok){
            const lj = await lr.json();
            SL.liveJobsAt = Date.parse(lj.generated_at) || 0;
            if(Array.isArray(lj.items)){
              const have = {};
              imp.forEach(j => { if(j.url) have[j.url] = 1; });
              imp = imp.concat(lj.items.filter(j => j.url && !have[j.url] && slSrcOk(j)).map(slMapImp));
            }
          }
        } catch(e){}
      } catch(e){ SL.impFailed = true; }
    }
    SL[kind] = r.json.map(slMap).concat(imp).sort((a, b) => b.createdAt - a.createdAt);
    SL[kind + 'At'] = Date.now();
    SL[kind + 'Failed'] = false;
    SH.cache['_' + kind] = {list:SL[kind], at:Date.now()};
    sbCacheSave();
  } catch(e){ SL[kind + 'Failed'] = true; SL[kind + 'FailAt'] = Date.now(); }
  SL[kind + 'Loading'] = false;
  if(kind === 'jobs' && window.jaUpdateBadge) jaUpdateBadge();
  if(state.view === (kind === 'jobs' ? 'jobs' : 'housing') || state.view === 'home') render();
}
function slRefresh(kind){ SL[kind + 'At'] = 0; SL[kind + 'Loading'] = false; return slLoad(kind); }
function slList(kind){
  if(SL[kind]) return SL[kind];
  const c = SH.cache['_' + kind];
  return (c && Array.isArray(c.list)) ? c.list : null;
}
function slEnsure(kind){
  const fresh = !!SL[kind] && Date.now() - (SL[kind + 'At'] || 0) < 60000;
  const recentFail = SL[kind + 'Failed'] && Date.now() - (SL[kind + 'FailAt'] || 0) < 20000;
  if(!fresh && !SL[kind + 'Loading'] && !recentFail) slLoad(kind);
}
function slSharedItem(type, id){
  const kind = type === 'job' ? 'jobs' : 'housing';
  const l = slList(kind);
  return l ? (l.find(x => x.id === id) || null) : null;
}
EXT.actions.x_lDel = async function(el){
  if(!confirm('حذف هذا الإعلان للجميع؟')) return;
  const t = await sbToken(); if(!t){ shAuthModal('login'); return; }
  let oldPhotos = [];
  if(el.kind === 'housing'){ const it = (slList('housing') || []).find(x => x.id === el.id); oldPhotos = (it && it.photos) || []; }
  try {
    const r = await sbFetch('/rest/v1/' + el.kind + '?id=eq.' + encodeURIComponent(el.id), {method:'DELETE', headers:{Prefer:'return=minimal'}}, t);
    if(!r.ok){ toast(sbErr(r), 'warn'); return; }
    if(oldPhotos.length) await gmRemovePhotos(oldPhotos, t);
    closeModal(); toast('تم حذف إعلانك', 'success');
    await slRefresh(el.kind); render();
  } catch(e){ toast('لا يوجد اتصال بالإنترنت', 'warn'); }
};
function shPostHtml(q, ans){
  const open = !!(state.openQ && state.openQ[q.id]);
  const acts = (x, k) => shMine(x)
    ? '<button class="btn btn-ghost btn-sm" type="button" data-action="x_sDel" data-kind="' + k + '" data-id="' + esc(x.id) + '">' + ic('trash') + ' حذف</button>'
    : '<button class="btn btn-ghost btn-sm" type="button" data-action="x_sReport" data-kind="' + k + '" data-id="' + esc(x.id) + '">' + ic('flag') + ' إبلاغ</button>';
  return '<div class="post-card"><div class="post-head"><div><div class="post-author">' + esc(shName(q)) + '</div><div class="post-time">' + esc(timeAgo(Date.parse(q.created_at))) + '</div></div></div>' +
   '<div class="post-body" style="white-space:pre-wrap;word-break:break-word">' + esc(q.body) + '</div>' +
   '<div class="post-actions"><button class="btn btn-ghost btn-sm" type="button" data-action="x_toggleQ" data-id="' + esc(q.id) + '">' + ic('message') + ' الإجابات (' + ans.length + ')</button>' + acts(q, 'p') + '</div>' +
   (open ? '<div class="comments">' + (ans.length ? ans.map(a => '<div class="comment"><div class="comment-author">' + esc(shName(a)) + '</div><div style="white-space:pre-wrap;word-break:break-word">' + esc(a.body) + '</div><div style="margin-top:4px">' + acts(a, 'a') + '</div></div>').join('') : '<div class="muted small">لا توجد إجابات بعد.</div>') +
     (SH.session ? '<form data-form="x_sAnswer" data-qid="' + esc(q.id) + '" style="display:flex;gap:6px;margin-top:8px"><input name="body" placeholder="اكتب إجابتك..." required maxlength="400" style="flex:1;padding:8px;border:1px solid var(--border);border-radius:8px;background:var(--card);color:var(--text)"><button class="btn btn-primary btn-sm" type="submit">إرسال</button></form>'
       : '<div class="muted small" style="margin-top:8px"><a href="#" data-action="x_sAuth" data-mode="login">سجّل الدخول</a> لتكتب إجابة.</div>') + '</div>' : '') + '</div>';
}

/* ===== تنبيهات الوظايف: جديد منذ آخر زيارة + اشتراك الإيميل ===== */
const JA_KEY = 'gh_jobseen_v1';
const JA = {subs:null, loading:false, at:0, tok:null};
function jaSeenMap(){ try { return JSON.parse(localStorage.getItem(JA_KEY) || '{}'); } catch(e){ return {}; } }
function jaSaveSeen(m){ try { localStorage.setItem(JA_KEY, JSON.stringify(m)); } catch(e){} }
function jaCountry(){
  const f = state.jobFilter || {};
  return f.country || (data.profile && data.profile.country) || '';
}
function jaNotifOn(){ return !!(data.settings && data.settings.notifications && data.settings.notifications.jobs); }
function jaPostedTs(j){
  /* تاريخ نشر الوظيفة فقط. fetchedAt بيتغير مع كل مزامنة كل 6 ساعات، فمينفعش نقيس بيه الجديد. */
  const v = (j && j.createdAt != null) ? j.createdAt : 0;
  return typeof v === 'number' ? v : (Date.parse(v || '') || 0);
}
function jaNewList(country){
  if(!country) return [];
  const l = slList('jobs'); if(!l) return [];
  const m = jaSeenMap();
  /* أول زيارة: مفيش «منذ آخر زيارة» لسه، فمفيش جديد نعلن عنه — بنسجّل الزيارة وبس. */
  if(!(country in m)){ jaMarkSeen(country); return []; }
  const seen = m[country];
  return l.filter(j => j.country === country && jaPostedTs(j) > seen);
}
function jaMarkSeen(country){
  if(!country) return;
  const m = jaSeenMap(); m[country] = Date.now(); jaSaveSeen(m);
}
function jaUpdateBadge(){
  const el = document.getElementById('jobsNavBadge'); if(!el) return;
  let n = 0;
  if(jaNotifOn() && state.view !== 'jobs') n = jaNewList(jaCountry()).length;
  el.hidden = !n;
  el.textContent = n > 9 ? '9+' : String(n);
}
function renderJobAlertsCard(){
  if(!window.EXT || !EXT.sb) return '';
  const s = EXT.sb.SH.session;
  if(!s){
    return '<div class="card"><h3 style="margin-top:0">🔔 تنبيهات الوظايف الجديدة</h3>'
      + '<p class="small muted">سجّل دخولك عشان يوصلك إيميل بالوظايف الجديدة اللي بتنزل في دولتك، مرة واحدة في اليوم كحد أقصى.</p>'
      + '<button class="btn btn-primary btn-sm" type="button" data-action="x_sAuth" data-mode="login">تسجيل الدخول</button></div>';
  }
  const tok = s && s.access_token;
  if(JA.tok !== tok){ JA.tok = tok; JA.subs = null; JA.at = 0; }
  jaEnsureSubs();
  const c = jaCountry();
  const subs = JA.subs;
  let body;
  if(!subs){
    body = '<p class="small muted">جارٍ تحميل حالة التنبيهات...</p>';
  } else {
    const has = c && subs.some(x => x.country === c);
    let h = '';
    if(has) h += '<p class="small">✅ التنبيهات شغالة لـ <b>' + esc(c) + '</b> على بريدك المسجّل.</p>';
    else if(c) h += '<p class="small">فعّل التنبيهات لـ <b>' + esc(c) + '</b> وهيوصلك إيميل أول ما تنزل وظايف جديدة فيها.</p>'
      + '<button class="btn btn-primary btn-sm" type="button" data-action="x_jaEnable">تفعيل التنبيهات لـ ' + esc(c) + '</button>';
    else h += '<p class="small muted">اختار دولة من الفلتر بالأعلى أو أكمل ملفك الشخصي عشان تفعّل التنبيهات.</p>';
    if(subs.length){
      h += '<div class="small muted" style="margin-top:8px">تنبيهاتك الحالية: ' + subs.map(x =>
        esc(x.country) + ' <button class="btn btn-ghost btn-sm" type="button" data-action="x_jaDisable" data-id="' + esc(x.id) + '">إيقاف</button>'
      ).join(' • ') + '</div>';
    }
    body = h;
  }
  return '<div class="card"><h3 style="margin-top:0">🔔 تنبيهات الوظايف الجديدة</h3>' + body
    + '<p class="small muted" style="margin-bottom:0">إيميل واحد في اليوم كحد أقصى لكل دولة، وبداخله لينك إيقاف فوري. الوظايف هي نفسها المعروضة هنا من المصادر الخارجية.</p></div>';
}
async function jaEnsureSubs(){
  if(JA.loading || !SH.session) return;
  if(JA.subs && Date.now() - JA.at < 60000) return;
  JA.loading = true;
  try {
    const t = await sbToken(); if(t){
      const r = await sbFetch('/rest/v1/job_alert_subs?select=id,country,created_at&order=created_at.desc', {}, t);
      if(r.ok && Array.isArray(r.json)){ JA.subs = r.json; JA.at = Date.now(); }
    }
  } catch(e){}
  JA.loading = false;
  if(state.view === 'jobs') render();
}
EXT.actions.x_jaEnable = async function(){
  const c = jaCountry();
  if(!c){ toast('اختار دولة الأول', 'warn'); return; }
  const t = await sbToken(); if(!t){ shAuthModal('login'); return; }
  try {
    if(JA.subs && JA.subs.some(x => x.country === c)){ toast('التنبيهات مفعّلة بالفعل لـ ' + c, 'success'); return; }
    const u = await sbFetch('/auth/v1/user', {}, t);
    const email = u.ok && u.json && u.json.email;
    if(!email){ toast('تعذّر معرفة بريدك. حاول لاحقًا.', 'warn'); return; }
    const r = await sbFetch('/rest/v1/job_alert_subs', {method:'POST', headers:{Prefer:'return=minimal'}, body:{email:email, country:c}}, t);
    if(!r.ok){ toast(sbErr(r), 'warn'); return; }
    toast('اتفعلت التنبيهات لـ ' + c, 'success');
    JA.subs = null; jaEnsureSubs();
  } catch(e){ toast('لا يوجد اتصال بالإنترنت', 'warn'); }
};
EXT.actions.x_jaDisable = async function(el){
  const t = await sbToken(); if(!t){ shAuthModal('login'); return; }
  try {
    const r = await sbFetch('/rest/v1/job_alert_subs?id=eq.' + encodeURIComponent(el.id), {method:'DELETE', headers:{Prefer:'return=minimal'}}, t);
    if(!r.ok){ toast(sbErr(r), 'warn'); return; }
    toast('اتوقفت التنبيهات', 'success');
    JA.subs = null; jaEnsureSubs();
  } catch(e){ toast('لا يوجد اتصال بالإنترنت', 'warn'); }
};
async function jaHandleUnsubLink(){
  if(jaHandleUnsubLink.done) return;
  const m = (location.search + location.hash).match(/unsub=([0-9a-fA-F-]{36})/);
  if(!m) return;
  jaHandleUnsubLink.done = true;
  try {
    const r = await sbFetch('/rest/v1/rpc/unsub_job_alert', {method:'POST', body:{tok:m[1]}});
    if(r.ok && r.json === true) toast('اتوقفت تنبيهات الوظايف على بريدك', 'success');
    else toast('لينك الإيقاف ده غير صالح أو التنبيه متوقف بالفعل', 'warn');
  } catch(e){ toast('لا يوجد اتصال بالإنترنت', 'warn'); }
  try { history.replaceState(history.state, '', location.pathname); } catch(e){}
}

window.jaCountry = jaCountry;
window.jaNotifOn = jaNotifOn;
window.jaNewList = jaNewList;
window.jaMarkSeen = jaMarkSeen;
window.jaUpdateBadge = jaUpdateBadge;
window.renderJobAlertsCard = renderJobAlertsCard;
window.jaHandleUnsubLink = jaHandleUnsubLink;
window.addEventListener('load', function(){ jaHandleUnsubLink(); jaHandleUnsubInt(); });
async function jaHandleUnsubInt(){
  const m = (location.search + location.hash).match(/unsubint=([0-9a-fA-F-]{36})/);
  if(!m) return;
  try {
    const r = await sbFetch('/rest/v1/rpc/unsub_interview_reminders', {method:'POST', body:{tok:m[1]}});
    if(r.ok && r.json === true) toast('اتوقفت تذكيرات المقابلات على بريدك', 'success');
    else toast('لينك الإيقاف ده غير صالح أو التذكيرات متوقفة بالفعل', 'warn');
  } catch(e){ toast('لا يوجد اتصال بالإنترنت', 'warn'); }
  try { history.replaceState(history.state, '', location.pathname); } catch(e){}
}

EXT.sb = {SB:SB, SH:SH, sbFetch:sbFetch, sbToken:sbToken, shAuthModal:shAuthModal, shAuthBar:shAuthBar, shWrite:shWrite, sbErr:sbErr, SL:SL, slLoad:slLoad, slList:slList, slRefresh:slRefresh, slEnsure:slEnsure, slSharedItem:slSharedItem};
EXT.views.cities = function(){
  const cities = allCities();
  if(!state.cityTab || cities.indexOf(state.cityTab) === -1){
    const p = data.profile && data.profile.city; state.cityTab = cities.indexOf(p) !== -1 ? p : cities[0];
  }
  const c = state.cityTab;
  if(!sbIsShared(c)) return localCitiesView();
  const fresh = SH.data[c] && Date.now() - SH.data[c].at < 60000;
  if(!fresh && !SH.loading[c] && !(SH.failed[c] && SH.failedAt && Date.now() - SH.failedAt < 20000)){ shLoad(c).then(() => { if(SH.failed[c]) SH.failedAt = Date.now(); }); }
  const d = SH.data[c] || SH.cache[c];
  if(!d){
    if(SH.failed[c]) return localCitiesView(true);
    return '<div class="container"><h1>' + ic('a-cities','ic-h') + 'مجتمعات المدن</h1>' + cityChips(c, cities) + '<div class="empty">جارٍ تحميل أسئلة ' + esc(cityLabel(c)) + '...</div></div>';
  }
  const stale = SH.failed[c];
  const cityEnc = c;
  return '<div class="container"><h1>' + ic('a-cities','ic-h') + 'مجتمعات المدن</h1>' +
   '<div class="demo-banner">مجتمع مشترك: ما تنشره يراه كل مستخدمي التطبيق مع اسمك الظاهر. لا تكتب بياناتك الشخصية. لا تتم مراجعة المنشورات قبل ظهورها، والمحتوى الذي يبلّغ عنه 5 أشخاص يختفي. <a href="#" data-action="x_sPrivacy">ملاحظة الخصوصية</a></div>' +
   (stale ? '<div class="demo-banner">لا يوجد اتصال الآن. تعرض آخر نسخة محفوظة على جهازك، والنشر غير متاح حتى يعود الاتصال.</div>' : '') +
   shAuthBar() + cityChips(c, cities) +
   '<div class="section-header"><h2>أسئلة ' + esc(cityLabel(c)) + '</h2></div>' +
   (SH.session && !stale ? '<form class="card" data-form="x_sAsk"><label class="field" style="margin-bottom:8px"><span>اسأل سؤالًا في مجتمع ' + esc(cityLabel(c)) + ' (يراه الجميع)</span><textarea name="body" rows="2" minlength="2" maxlength="400" required placeholder="اكتب سؤالك..."></textarea></label><button class="btn btn-primary btn-sm" type="submit">نشر السؤال</button></form>' : '') +
   (d.posts.length ? d.posts.map(q => shPostHtml(q, d.answers.filter(a => a.post_id === q.id))).join('') : '<div class="empty">لا توجد أسئلة في هذه المدينة بعد. كن أول من يسأل.</div>') + '</div>';
};
function cityChips(c, cities){
  return '<div class="chips">' + cities.map(x => '<button type="button" data-action="x_city" data-city="' + esc(x) + '" class="' + (x === c ? 'active' : '') + '">' + esc(cityLabel(x)) + '</button>').join('') + '<button type="button" data-action="x_cityPicker">🌍 ' + T2('كل الدول والمدن','All countries and cities') + '</button><button type="button" data-action="x_addCity">+ مدينة</button></div>';
}

function myAuthor(){ return ((data.profile && data.profile.name) || 'أنا') + ' (أنت)'; }
function newId(p){ return p + Date.now().toString(36) + Math.random().toString(36).slice(2,6); }
EXT.forms.x_ask = async function(form){
  const body = (new FormData(form).get('body')||'').toString().trim(); if(!body) return;
  await storePut('cityposts', {id:newId('cp_'), city:state.cityTab, type:'q', body:body, author:myAuthor(), createdAt:Date.now()});
  X.cposts = await storeGetAll('cityposts'); render(); toast('تم النشر على جهازك', 'success');
};
EXT.forms.x_answer = async function(form){
  const body = (new FormData(form).get('body')||'').toString().trim(); if(!body) return;
  await storePut('cityposts', {id:newId('cp_'), city:state.cityTab, type:'a', qid:form.dataset.qid, body:body, author:myAuthor(), createdAt:Date.now()});
  X.cposts = await storeGetAll('cityposts'); state.openQ = state.openQ || {}; state.openQ[form.dataset.qid] = true; render();
};
EXT.actions.x_city = function(el){ state.cityTab = el.city; render(); };
EXT.actions.x_toggleQ = function(el){ state.openQ = state.openQ || {}; state.openQ[el.id] = !state.openQ[el.id]; render(); };
EXT.actions.x_delPost = async function(el){
  if(!confirm('حذف هذا المنشور؟')) return;
  const p = X.cposts.find(x => x.id === el.id);
  await storeDelete('cityposts', el.id);
  if(p && p.type === 'q'){ for(const a of X.cposts.filter(x => x.qid === p.id)) await storeDelete('cityposts', a.id); }
  X.cposts = await storeGetAll('cityposts'); render();
};
EXT.actions.x_addCity = function(){
  showModal(`<h2>إضافة مدينة</h2><form data-form="x_newCity"><label class="field"><span>اسم المدينة</span><input name="name" maxlength="40" required></label>
  <div class="row"><button class="btn btn-primary" type="submit">إضافة</button><button class="btn btn-ghost" type="button" data-action="closeModal">إلغاء</button></div></form>`);
};
EXT.forms.x_newCity = async function(form){
  const name = (new FormData(form).get('name')||'').toString().trim(); if(name.length < 2) return;
  const ex = allCities().find(c => normAr(cityLabel(c)) === normAr(name));
  if(ex){ toast('المدينة موجودة بالفعل', 'warn'); state.cityTab = ex; closeModal(); render(); return; }
  if(!SH.session){ closeModal(); toast('سجّل الدخول عشان تضيف مدينة للمجتمع المشترك', 'warn'); shAuthModal('login'); return; }
  const t = await sbToken(); if(!t){ closeModal(); shAuthModal('login'); return; }
  let r; try { r = await sbFetch('/rest/v1/rpc/ensure_city', {method:'POST', body:{p_name:name}}, t); } catch(e){ toast('لا يوجد اتصال بالإنترنت', 'warn'); return; }
  const k = r && r.ok && typeof r.json === 'string' ? r.json : null;
  if(!k){
    const m = JSON.stringify((r && r.json) || {});
    toast(m.indexOf('too_many_cities') !== -1 ? 'أضفت مدن كتير النهاردة. جرّب بكرة أو اختار من القائمة.' : m.indexOf('banned') !== -1 ? 'حسابك غير مسموح له بالإضافة.' : 'تعذّرت إضافة المدينة. حاول لاحقًا.', 'warn'); return;
  }
  await cityRemember(k, name); state.cityTab = k; closeModal(); render();
};
async function cityRemember(k, l){
  X.cities.picked = [{k:k, l:l}].concat(pickedCities().filter(x => x.k !== k)).slice(0, 12);
  await saveExt(X.cities);
}
/* ---- كل الدول والمدن: اختيار الدولة ثم البحث في مدن فوق 15 ألف نسمة (GeoNames) ---- */
const CITY_ISO = {"مصر": "EG", "السعودية": "SA", "الإمارات": "AE", "الكويت": "KW", "قطر": "QA", "البحرين": "BH", "عمان": "OM", "الأردن": "JO", "لبنان": "LB", "سوريا": "SY", "العراق": "IQ", "فلسطين": "PS", "اليمن": "YE", "السودان": "SD", "ليبيا": "LY", "تونس": "TN", "الجزائر": "DZ", "المغرب": "MA", "موريتانيا": "MR", "الصومال": "SO", "جيبوتي": "DJ", "جزر القمر": "KM", "تركيا": "TR", "ألمانيا": "DE", "فرنسا": "FR", "إيطاليا": "IT", "إسبانيا": "ES", "البرتغال": "PT", "المملكة المتحدة": "GB", "أيرلندا": "IE", "هولندا": "NL", "بلجيكا": "BE", "سويسرا": "CH", "النمسا": "AT", "السويد": "SE", "النرويج": "NO", "الدنمارك": "DK", "فنلندا": "FI", "بولندا": "PL", "التشيك": "CZ", "رومانيا": "RO", "اليونان": "GR", "روسيا": "RU", "أوكرانيا": "UA", "الولايات المتحدة": "US", "كندا": "CA", "المكسيك": "MX", "البرازيل": "BR", "الأرجنتين": "AR", "تشيلي": "CL", "كولومبيا": "CO", "بيرو": "PE", "أستراليا": "AU", "نيوزيلندا": "NZ", "اليابان": "JP", "الصين": "CN", "كوريا الجنوبية": "KR", "الهند": "IN", "باكستان": "PK", "بنغلاديش": "BD", "إندونيسيا": "ID", "ماليزيا": "MY", "سنغافورة": "SG", "تايلاند": "TH", "الفلبين": "PH", "فيتنام": "VN", "جنوب أفريقيا": "ZA", "نيجيريا": "NG", "كينيا": "KE", "إثيوبيا": "ET", "غانا": "GH", "تنزانيا": "TZ", "أوغندا": "UG"};
const CITYDATA = {p:null, loading:null};
function cityData(){
  if(CITYDATA.p) return Promise.resolve(CITYDATA.p);
  if(!CITYDATA.loading) CITYDATA.loading = fetch('cities.json?v=1').then(r => { if(!r.ok) throw new Error('cities'); return r.json(); }).then(j => { CITYDATA.p = j.c; return j.c; }).catch(e => { CITYDATA.loading = null; throw e; });
  return CITYDATA.loading;
}
function cityNorm(s){ return normAr(String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')).replace(/[^a-z0-9\u0600-\u06ff ]+/g,' ').replace(/\s+/g,' ').trim(); }
EXT.actions.x_cityPicker = function(){
  const prof = data.profile && data.profile.country;
  const cur = (state.cityPickCountry && COUNTRIES.indexOf(state.cityPickCountry) !== -1) ? state.cityPickCountry : (COUNTRIES.indexOf(prof) !== -1 ? prof : 'السعودية');
  const sel = 'padding:10px 12px;border:1px solid var(--border);border-radius:10px;background:var(--card);color:var(--text);width:100%';
  showModal('<h2>اختر الدولة والمدينة</h2><p class="muted small">كل مدينة فيها أكتر من 15 ألف نسمة، الأكبر الأول. كل مدينة ليها مجتمع مشترك يشوفه كل المستخدمين.</p>' +
    '<label class="field"><span>الدولة</span><select id="cpCountry" style="' + sel + '">' + COUNTRIES.map(c => '<option value="' + esc(c) + '"' + (c === cur ? ' selected' : '') + '>' + esc(c === 'أخرى' ? 'دول أخرى' : c) + '</option>').join('') + '</select></label>' +
    '<label class="field"><span>ابحث عن مدينة (عربي أو English)</span><input id="cpQ" autocomplete="off" maxlength="40" placeholder="مثال: دبي أو Dubai"></label>' +
    '<div id="cpList"></div><p class="muted small" style="margin:10px 0">بيانات المدن من <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">GeoNames</a> (ترخيص CC BY 4.0).</p><div class="row"><button class="btn btn-ghost" type="button" data-action="closeModal">إغلاق</button></div>');
  const draw = function(){
    const list = document.getElementById('cpList'), cs = document.getElementById('cpCountry'), q = document.getElementById('cpQ'); if(!list || !cs || !q) return;
    state.cityPickCountry = cs.value;
    if(!CITYDATA.p){ list.innerHTML = '<div class="empty">' + T2('جارٍ تحميل المدن...','Loading cities...') + '</div>'; cityData().then(draw, function(){ const l2 = document.getElementById('cpList'); if(l2) l2.innerHTML = '<div class="empty">تعذّر تحميل قائمة المدن. تأكد من الإنترنت أو استخدم "+ مدينة".</div>'; }); return; }
    const own = Object.keys(CITY_ISO).map(k => CITY_ISO[k]);
    let items = [];
    if(cs.value === 'أخرى'){ Object.keys(CITYDATA.p).forEach(cc => { if(own.indexOf(cc) === -1) CITYDATA.p[cc].forEach(e => items.push([e, cc])); }); items.sort((a,b) => (b[0][3]||0) - (a[0][3]||0)); }
    else { (CITYDATA.p[CITY_ISO[cs.value]] || []).forEach(e => items.push([e, CITY_ISO[cs.value]])); }
    const nq = cityNorm(q.value);
    if(nq) items = items.filter(it => cityNorm(it[0][0]).indexOf(nq) !== -1 || (it[0][1] && cityNorm(it[0][1]).indexOf(nq) !== -1));
    const total = items.length; items = items.slice(0, 80);
    list.innerHTML = items.length ? items.map(it => { const e = it[0], key = e[2] || (e[0] + ', ' + it[1]), lab = e[1] || e[0];
      return '<button type="button" class="pk-btn" data-action="x_pickCity" data-k="' + esc(key) + '" data-l="' + esc(lab) + '">' + esc(lab) + (e[1] && e[1] !== e[0] ? ' <span class="muted small">' + esc(e[0]) + '</span>' : '') + (e[2] && e[2].indexOf(', ') !== -1 && e[2].split(', ').length > 2 ? ' <span class="muted small">(' + esc(e[2].split(', ').slice(2).join(', ')) + ')</span>' : '') + (cs.value === 'أخرى' ? ' <span class="muted small">' + esc(it[1]) + '</span>' : '') + '</button>'; }).join('') + (total > 80 ? '<p class="muted small">يظهر أول 80 من ' + total + '. اكتب جزء من الاسم لتضييق البحث.</p>' : '')
      : '<div class="empty">ما لقيناش مدينة بالاسم ده. جرّب كتابة تانية أو استخدم "+ مدينة".</div>';
  };
  setTimeout(function(){ const cs = document.getElementById('cpCountry'), q = document.getElementById('cpQ'); if(!cs) return; cs.onchange = function(){ q.value = ''; draw(); }; q.oninput = draw; draw(); }, 0);
};
EXT.actions.x_pickCity = async function(el){ await cityRemember(el.k, el.l); state.cityTab = el.k; closeModal(); render(); };
EXT.actions.x_delCity = async function(el){
  if(!confirm('حذف هذه المدينة وكل منشوراتها من جهازك؟')) return;
  X.cities.custom = (X.cities.custom || []).filter(c => c !== el.city); await saveExt(X.cities);
  for(const p of X.cposts.filter(x => x.city === el.city)) await storeDelete('cityposts', p.id);
  X.cposts = await storeGetAll('cityposts'); state.cityTab = null; render();
};

/* =========================================================
   4) قوائم الإجراءات
   ========================================================= */
const CK_TEMPLATES = {
 travel:{order:1, title:'السفر للعمل بالخارج', items:[
  'مراجعة صلاحية جواز السفر والتأكد أنها كافية لفترة السفر','قراءة عقد العمل بعناية وفهم بنوده قبل التوقيع','التأكد من تصريح العمل أو التأشيرة من جهة رسمية','تجنب دفع أموال لوسطاء غير موثوقين، وتحقق من الجهة أولًا','تصوير المستندات المهمة وحفظ نسخة ورقية ونسخة رقمية','ترتيب التأمين الصحي أو تأمين السفر إن لزم','حجز التذكرة وتجهيز مكان للإقامة في الأيام الأولى','تجهيز مبلغ احتياطي للأيام الأولى','إبلاغ البنك واختيار طريقة لتحويل الأموال لاحقًا','معرفة عنوان السفارة أو القنصلية المصرية في بلد الوصول','مراجعة الأمتعة المسموحة وما هو ممنوع في بلد الوصول']},
 residency:{order:2, title:'تجديد الإقامة', items:[
  'معرفة تاريخ انتهاء الإقامة الحالية وتسجيله في تذكير المستندات','الاطلاع على متطلبات التجديد من الموقع الرسمي للجهة المختصة','تجهيز جواز سفر ساري','تجهيز المستندات المطلوبة (عقد العمل، السكن، التأمين وغيرها حسب البلد)','التأكد من سداد أي مخالفات أو رسوم مستحقة','التواصل مع جهة العمل لإتمام ما يلزم منها','حجز موعد أو تقديم الطلب عبر القناة الرسمية','الاحتفاظ بإيصال الدفع ورقم الطلب','متابعة حالة الطلب واستلام الإقامة الجديدة','تحديث تاريخ الانتهاء في التطبيق']},
 money:{order:3, title:'إرسال الأموال إلى مصر', items:[
  'مقارنة سعر الصرف والرسوم بين عدة جهات مرخصة','استخدام قنوات رسمية ومرخصة فقط','التأكد من بيانات المستلم (الاسم كما في الهوية ورقم الحساب)','معرفة الحدود الدنيا والقصوى للتحويل في الخدمة التي تستخدمها','الاحتفاظ بإيصال التحويل','التأكد من وصول المبلغ مع المستلم','تسجيل التحويل في قسم المصروفات إن أردت','الحذر من الروابط والمكالمات المشبوهة التي تطلب بيانات حسابك']},
 firstweek:{order:4, title:'أول أسبوع في بلد جديد', items:[
  'تأمين مكان للإقامة والتعرف على الحي','شراء شريحة اتصال أو باقة إنترنت','طمأنة الأهل وإرسال عنوانك لهم','فتح حساب بنكي أو معرفة طريقة استلام الراتب','معرفة وسائل المواصلات الأساسية','حفظ أرقام الطوارئ المحلية','التعرف على أقرب مستشفى وصيدلية','إنجاز أي إجراءات رسمية مطلوبة عند الوصول','التعرف على زملاء العمل والجيران','الانضمام لمجتمع مدينتك في التطبيق']},
 returnhome:{order:5, title:'العودة إلى مصر', items:[
  'إنهاء العمل بشكل رسمي واستلام المستحقات حسب عقدك','الحصول على شهادات الخبرة وأي مستندات تحتاجها','إغلاق أو تحويل الحسابات البنكية والاشتراكات','إلغاء عقد السكن وتسوية الفواتير','ترتيب شحن الأغراض أو بيعها','مراجعة الأمتعة المسموحة والإجراءات الجمركية عند الوصول إلى مصر','حجز التذكرة وتجهيز وسيلة الوصول من المطار','وضع خطة للعمل أو المشروع بعد العودة','حفظ نسخ من كل مستنداتك المهمة']}
};
const CK_NOTE = 'هذه قوائم عامة للإرشاد فقط وقد لا تناسب كل حالة. لا تتضمن نصائح قانونية أو أرقامًا رسمية، والمتطلبات والرسوم تختلف حسب كل دولة وتتغير بمرور الوقت. تحقق دائمًا من المصادر الرسمية.';
function sortedLists(){ return X.lists.slice().sort((a,b) => (a.order||99) - (b.order||99) || (a.createdAt||0) - (b.createdAt||0)); }
function progressOf(l){ const t = l.items.length, d = l.items.filter(i => i.done).length; return {t:t, d:d, pct: t ? Math.round(d*100/t) : 0}; }
EXT.views.checklists = function(){
  const lists = sortedLists();
  if(state.openList){
    const l = lists.find(x => x.id === state.openList);
    if(l){
      const pg = progressOf(l);
      return `<div class="container"><button class="btn btn-ghost btn-sm" type="button" data-action="x_backLists">${ic('back')} القوائم</button>
      <h1 style="margin-top:10px">${ic('a-checklist','ic-h')}${esc(l.title)}</h1>
      <div class="card"><div style="display:flex;justify-content:space-between;font-weight:700"><span>التقدم</span><span dir="ltr">${pg.d} / ${pg.t} (${pg.pct}%)</span></div>
      <div class="x-bar" role="progressbar" aria-valuenow="${pg.pct}" aria-valuemin="0" aria-valuemax="100"><div style="width:${pg.pct}%"></div></div></div>
      <div class="card">${l.items.length ? l.items.map(it => `<div class="x-item ${it.done ? 'done' : ''}"><label><input type="checkbox" data-xchange="ckToggle" data-lid="${esc(l.id)}" data-iid="${esc(it.id)}"${it.done ? ' checked' : ''}><span>${esc(it.text)}</span></label><button class="btn btn-ghost btn-sm" type="button" aria-label="حذف البند" data-action="x_ckDelItem" data-lid="${esc(l.id)}" data-iid="${esc(it.id)}">${ic('x')}</button></div>`).join('') : '<div class="empty">القائمة فارغة. أضف بندًا.</div>'}
      <form data-form="x_ckAdd" data-lid="${esc(l.id)}" style="display:flex;gap:6px;margin-top:10px"><input name="text" placeholder="أضف بندًا..." required maxlength="120" style="flex:1;padding:10px;border:1px solid var(--border);border-radius:10px;background:var(--card);color:var(--text)"><button class="btn btn-primary btn-sm" type="submit">إضافة</button></form></div>
      <div class="row"><button class="btn btn-ghost btn-sm" type="button" data-action="x_ckReset" data-lid="${esc(l.id)}">${ic('refresh')} إعادة تعيين (إلغاء كل العلامات)</button>
      ${l.tpl ? '<button class="btn btn-ghost btn-sm" type="button" data-action="x_ckRestore" data-lid="' + esc(l.id) + '">استعادة البنود الأصلية</button>' : '<button class="btn btn-ghost btn-sm" type="button" data-action="x_ckDelList" data-lid="' + esc(l.id) + '">' + ic('trash') + ' حذف القائمة</button>'}</div>
      <div class="demo-banner" style="margin-top:12px">${esc(CK_NOTE)}</div></div>`;
    }
    state.openList = null;
  }
  return `<div class="container"><h1>${ic('a-checklist','ic-h')}قوائم الإجراءات</h1>
  <div class="demo-banner">${esc(CK_NOTE)}</div>
  <div class="row" style="margin-bottom:12px"><button class="btn btn-primary" type="button" data-action="x_ckNew">${ic('plus')} قائمة جديدة</button></div>
  ${lists.map(l => { const pg = progressOf(l); return `<div class="card x-list" data-action="x_openList" data-lid="${esc(l.id)}" role="button" tabindex="0"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><strong>${esc(l.title)}</strong><span class="muted small" dir="ltr">${pg.d} / ${pg.t}</span></div>
   <div class="x-bar"><div style="width:${pg.pct}%"></div></div><div class="muted small">${pg.pct}% مكتمل${l.tpl ? '' : ' · قائمتك'}</div></div>`; }).join('')}
  </div>`;
};
async function saveList(l){ await storePut('checklists', l); X.lists = await storeGetAll('checklists'); }
EXT.actions.x_openList = function(el){ state.openList = el.lid; render(); window.scrollTo(0,0); };
EXT.actions.x_backLists = function(){ state.openList = null; render(); };
EXT.changes.ckToggle = async function(el){
  const l = X.lists.find(x => x.id === el.dataset.lid); if(!l) return;
  const it = l.items.find(i => i.id === el.dataset.iid); if(!it) return;
  it.done = el.checked; await saveList(l); render();
};
EXT.forms.x_ckAdd = async function(form){
  const text = (new FormData(form).get('text')||'').toString().trim(); if(!text) return;
  const l = X.lists.find(x => x.id === form.dataset.lid); if(!l) return;
  l.items.push({id:newId('u'), text:text, done:false}); await saveList(l); render();
};
EXT.actions.x_ckDelItem = async function(el){ const l = X.lists.find(x => x.id === el.lid); if(!l) return; l.items = l.items.filter(i => i.id !== el.iid); await saveList(l); render(); };
EXT.actions.x_ckReset = async function(el){ const l = X.lists.find(x => x.id === el.lid); if(!l) return; if(!confirm('إلغاء كل العلامات في هذه القائمة؟')) return; l.items.forEach(i => i.done = false); await saveList(l); render(); toast('تمت إعادة التعيين', 'success'); };
EXT.actions.x_ckRestore = async function(el){ const l = X.lists.find(x => x.id === el.lid); if(!l || !CK_TEMPLATES[l.tpl]) return; if(!confirm('استعادة البنود الأصلية؟ ستُفقد تعديلاتك على هذه القائمة.')) return; l.items = CK_TEMPLATES[l.tpl].items.map((x,i) => ({id:'i'+i, text:x, done:false})); await saveList(l); render(); toast('تمت الاستعادة', 'success'); };
EXT.actions.x_ckDelList = async function(el){ if(!confirm('حذف هذه القائمة؟')) return; await storeDelete('checklists', el.lid); X.lists = await storeGetAll('checklists'); state.openList = null; render(); };
EXT.actions.x_ckNew = function(){
  showModal(`<h2>قائمة جديدة</h2><form data-form="x_ckNew"><label class="field"><span>عنوان القائمة</span><input name="title" maxlength="60" required></label>
  <div class="row"><button class="btn btn-primary" type="submit">إنشاء</button><button class="btn btn-ghost" type="button" data-action="closeModal">إلغاء</button></div></form>`);
};
EXT.forms.x_ckNew = async function(form){
  const title = (new FormData(form).get('title')||'').toString().trim(); if(!title) return;
  const l = {id:newId('ck_u'), title:title, order:100, items:[], createdAt:Date.now()};
  await saveList(l); state.openList = l.id; closeModal(); render();
};

/* =========================================================
   الصفحة الرئيسية والمزيد
   ========================================================= */
EXT.homeTop = function(){
  let h = '';
  try {
    const u = urgentDocs();
    if(u.length){
      h += '<div class="x-banner" data-view="docs" role="button" tabindex="0"><strong>' + ic('alert') + ' تنبيه المستندات</strong>' +
        u.slice(0,3).map(d => { const i = docInfo(d); return '<div class="small">' + esc(d.name || d.type) + ': ' + esc(i.n < 0 ? 'منتهي، ' + i.text : i.text) + '</div>'; }).join('') +
        (u.length > 3 ? '<div class="small">و ' + (u.length-3) + ' مستندات أخرى</div>' : '') + '<div class="small" style="margin-top:2px;text-decoration:underline">عرض المستندات</div></div>';
    }
    const city = currentCity();
    if(city){
      const np = nextPrayer(city, Date.now());
      h += '<div class="card x-pmini" data-view="prayer" role="button" tabindex="0" id="homePrayer" data-at="' + np.at.getTime() + '"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div><div class="muted small">الصلاة القادمة في ' + esc(city.name) + '</div><strong>' + esc(PRAYER_NAMES[np.key]) + ' ' + esc(fmt12(np.at, city.tz)) + '</strong></div><div style="direction:ltr;font-weight:800;font-size:18px;font-variant-numeric:tabular-nums" id="homePrayerLeft">' + fmtCountdown(np.at.getTime() - Date.now()) + '</div></div></div>';
    }
  } catch(e){ console.warn(e); }
  return h;
};
/* ---- احذر النصب: تحذيرات وروابط الإبلاغ الرسمية لكل دولة (مصادر حكومية/معترف بها، اتفحصت بتاريخ SCAM_DATE) ---- */
const SCAM_DATE = '2026-12-03';
const SCAM_SIGNS = [
 'وظيفة تطلب منك دفع رسوم توظيف أو تأمين أو فيزا قبل ما تبدأ: الوظيفة الحقيقية بتدفعلك، مش بتاخد منك.',
 'وعد بتأشيرة أو إقامة "مضمونة" مقابل فلوس.',
 'سكن بعربون أو إيجار قبل المعاينة أو بدون عقد مكتوب.',
 'التواصل كله على واتساب أو تلجرام، ومرتب عالي جدًا بدون مقابلة عمل حقيقية.',
 'ضغط واستعجال: "العرض بينتهي النهارده" أو "ابعت الفلوس دلوقتي".',
 'طلب الدفع بحوالة غير رسمية أو عملات رقمية أو بطاقات هدايا.',
 'انتحال اسم شركة معروفة بإيميل مجاني أو رقم شخصي.'
];
const SCAM_DATA = {
 'السعودية': [['تحذير','خدمة الإبلاغ عن الاتصالات المشبوهة 330330 - هيئة الاتصالات والفضاء والتقنية','https://www.cst.gov.sa/services/330330-Service'],['بلاغ','بلاغات الجرائم المعلوماتية - المنصة الوطنية الموحدة','https://my.gov.sa/ar/services/398352'],['بلاغ','الإبلاغ عن الاحتيال المالي - المنصة الوطنية الموحدة','https://my.gov.sa/en/services/538742']],
 'الإمارات': [['تحذير','الأمن السيبراني والسلامة الرقمية - البوابة الرسمية u.ae','https://u.ae/en/information-and-services/justice-safety-and-the-law/safety/cyber-safety-and-digital-security'],['بلاغ','الإبلاغ عن الجرائم الاقتصادية - البوابة الرسمية u.ae','https://u.ae/en/information-and-services/business/important-digital-services/reporting-economic-crimes'],['بلاغ','الإبلاغ عن جريمة إلكترونية - شرطة دبي (eCrime)','https://www.dubaipolice.gov.ae/app/services/ecrime']],
 'الكويت': [['تحذير','إدارة حماية المستهلك - وزارة التجارة والصناعة','https://www.moci.gov.kw/MociSite/e-services/index.html'],['بلاغ','خدمات حماية المستهلك والشكاوى - البوابة الإلكترونية الرسمية لدولة الكويت','https://e.gov.kw/sites/kgoarabic/Pages/eServices/MOCI/ConsumerProtectionServices.aspx']],
 'قطر': [['تحذير','إدارة حماية المستهلك ومكافحة الغش التجاري - وزارة التجارة والصناعة','https://www.moci.gov.qa/departments/adart-hmayt-almsthlk-wmkafht-alghsh-altjary'],['بلاغ','الخط الساخن لمكافحة الاحتيال والإبلاغ "بلاغ" - بوابة حكومي','https://hukoomi.gov.qa/en/services/antifraud-and-whistleblowing-hotline-service-balagh']],
 'ألمانيا': [['تحذير','مراكز حماية المستهلك الألمانية تحذّر من إعلانات الوظائف المزيفة (Job-Scamming)','https://www.verbraucherzentrale.de/wissen/digitale-welt/datenschutz/gefaelschte-stellenanzeigen-was-ist-jobscamming-28475'],['بلاغ','تقديم بلاغ جنائي (Onlinewache) - الشرطة الجنائية الاتحادية BKA','https://www.bka.de/DE/KontaktAufnehmen/Strafanzeige/strafanzeige_node.html']],
 'فرنسا': [['تحذير','مساعدة ضحايا الجرائم الإلكترونية - Cybermalveillance (حكومي)','https://www.cybermalveillance.gouv.fr/'],['بلاغ','الإبلاغ عن نصب أو ممارسات تجارية مسيئة - SignalConso (حكومي)','https://signal.conso.gouv.fr/fr/arnaque-escroquerie']],
 'إيطاليا': [['تحذير','نصائح الشرطة البريدية ضد النصب الإلكتروني - شرطة الدولة','https://www.poliziadistato.it/articolo/falso-trading-online--i-consigli-della-polizia-postale'],['بلاغ','بلاغ إلكتروني عن الجرائم المعلوماتية - الشرطة البريدية','https://www.commissariatodips.it/special/denuncia-per-reati-telematici/index.html']],
 'إسبانيا': [['تحذير','كيف تبلّغ لو وقعت ضحية احتيال - المعهد الوطني للأمن السيبراني INCIBE','https://www.incibe.es/ciudadania/ayuda/denuncia'],['بلاغ','البلاغ الإلكتروني - الشرطة الوطنية','https://denuncias.policia.es/home']],
 'هولندا': [['تحذير','الخط الوطني لمساعدة ضحايا الاحتيال - Fraudehelpdesk','https://www.fraudehelpdesk.nl/fraude-melden/particulier/'],['بلاغ','تقديم بلاغ احتيال - الشرطة الهولندية','https://www.politie.nl/aangifte-of-melding-doen/aangifte-van-oplichting.html']],
 'النمسا': [['تحذير','تحذيرات الاحتيال على الإنترنت ومساعدة الضحايا - Watchlist Internet','https://www.watchlist-internet.at/beratung-und-hilfe/'],['بلاغ','جهات الإبلاغ الرسمية عن الجرائم الإلكترونية - البوابة الحكومية','https://www.onlinesicherheit.gv.at/Themen/Erste-Hilfe/Meldestellen.html']],
 'السويد': [['تحذير','تحذيرات الاحتيال - هيئة المستهلك السويدية Konsumentverket','https://www.konsumentverket.se/omrade/bluffar-och-bedragerier'],['بلاغ','كيف تبلّغ الشرطة عن احتيال - الشرطة السويدية','https://polisen.se/utsatt-for-brott/polisanmalan/bedragerier/bedragerier/']],
 'المملكة المتحدة': [['تحذير','تعرف على النصب وكيفية الإبلاغ عنه - Citizens Advice (المشورة الرسمية للمستهلك)','https://www.citizensadvice.org.uk/consumer/scams/reporting-a-scam/'],['بلاغ','الإبلاغ عن احتيال أو جريمة إلكترونية - Action Fraud','https://www.actionfraud.police.uk/how-to-report-fraud']],
 'الولايات المتحدة': [['تحذير','النصب والاحتيال - الدليل الحكومي USAGov','https://www.usa.gov/scams-and-fraud'],['بلاغ','الإبلاغ عن الاحتيال - لجنة التجارة الفيدرالية FTC','https://reportfraud.ftc.gov/']],
 'كندا': [['تحذير','كيف تبلّغ عن النصب - مكتب المنافسة الكندي','https://competition-bureau.canada.ca/en/fraud-and-scams/tips-and-advice/how-report-fraud-and-scams-canada'],['بلاغ','المركز الكندي لمكافحة الاحتيال CAFC','https://antifraudcentre.ca/index-eng.htm']],
 'أستراليا': [['تحذير','تحذيرات نصب الوظائف والتوظيف - Scamwatch الحكومية','https://www.scamwatch.gov.au/types-of-scams/jobs-and-employment-scams'],['بلاغ','الإبلاغ عن جريمة إلكترونية - ReportCyber','https://www.cyber.gov.au/report-and-recover/report']],
 'تركيا': [['بلاغ','تقديم شكوى رسمية - مركز اتصال رئاسة الجمهورية CİMER','https://www.cimer.gov.tr/'],['بلاغ','الإبلاغ عن روابط وحوادث الاحتيال الإلكتروني - USOM','https://www.usom.gov.tr/ihbar']]
};
window.GM_SCAM = {signs: SCAM_SIGNS, data: SCAM_DATA};
EXT.views.scams = function(){
  const names = Object.keys(SCAM_DATA);
  let c = state.scamCountry;
  if(!SCAM_DATA[c]) c = SCAM_DATA[data.profile.country] ? data.profile.country : names[0];
  const links = SCAM_DATA[c].map(l => '<p style="margin:8px 0"><span class="badge">' + esc(l[0]) + '</span> <a href="' + esc(l[2]) + '" target="_blank" rel="noopener noreferrer">' + esc(l[1]) + '</a></p>').join('');
  return '<div class="container"><h1>' + ic('alert','ic-h') + 'احذر النصب</h1>'
   + '<div class="demo-banner">علامات التحذير عامة للاسترشاد، وروابط التحذير والإبلاغ من مواقع حكومية أو جهات معترف بها رسميًا، اتفحصت وشغالة بتاريخ ' + SCAM_DATE + '. لو وقعت في نصب بلّغ الجهة الرسمية في دولتك فورًا، ولو دفعت فلوس كلم بنكك في الحال.</div>'
   + '<div class="card guide-sec"><h3>' + ic('alert') + ' علامات النصب الشائعة</h3><ul>' + SCAM_SIGNS.map(s => '<li>' + esc(s) + '</li>').join('') + '</ul><p class="muted small">العلامات مجمّعة من صفحات التوعية الرسمية المذكورة تحت كل دولة.</p></div>'
   + '<div class="chips">' + names.map(n => '<button type="button" class="' + (n === c ? 'active' : '') + '" data-action="x_scamCountry" data-c="' + esc(n) + '">' + esc(n) + '</button>').join('') + '</div>'
   + '<div class="card guide-sec"><h3>' + ic('flag') + ' ' + esc(c) + '</h3>' + links + '</div>'
   + '<p class="muted small">الدليل يغطي ' + names.length + ' دولة حاليًا والباقي بيتضاف تدريجيًا. لو دولتك مش موجودة، بلّغ عند الجهة الرسمية فيها (الشرطة أو حماية المستهلك).</p>'
   + '</div>';
};
EXT.actions.x_scamCountry = function(el){ state.scamCountry = el.c; render(); };
/* ---- لوحة الإدارة: الصلاحية يتحقق منها الخادم (is_admin على الإيميل المؤكد)، وكل العمليات عبر دوال RPC محمية ---- */
const ADM = {uid:null, is:false, checking:false, tab:'reports', data:{}, loading:false, err:null};
window.GM_ISADM = function(){ return !!(ADM.is && SH.session && ADM.uid === SH.session.user_id); };
EXT.actions.x_admAddHousing = function(){ window.GM_TEAM_NEXT = true; showAddHousingForm(); };
const ADM_T = {post:'منشور', answer:'رد', job:'وظيفة', housing:'سكن'};
async function admRpc(name, body){
  const t = await sbToken(); if(!t) throw new Error('auth');
  const r = await sbFetch('/rest/v1/rpc/' + name, {method:'POST', body:body || {}}, t);
  if(!r.ok) throw new Error(r.status === 403 || (r.json && r.json.code === '42501') ? 'forbidden' : 'fail');
  return r.json;
}
async function admCheck(){
  const s = SH.session;
  if(!s){ ADM.uid = null; ADM.is = false; return; }
  if(ADM.uid === s.user_id || ADM.checking) return;
  ADM.checking = true;
  try { const v = await admRpc('is_admin'); ADM.is = v === true; ADM.uid = s.user_id; } catch(e){ ADM.is = false; ADM.uid = s.user_id; }
  ADM.checking = false;
  if(state.view === 'more' || state.view === 'admin') render();
}
/* the admin block lives inside this closure, so expose the check for the More grid (rendered outside it) */
window.GM_ADM_CHECK = function(){ return admCheck(); };
async function admLoad(tab){
  ADM.loading = true; ADM.err = null;
  try {
    if(tab === 'stats') ADM.data.stats = await admRpc('admin_stats');
    else if(tab === 'reports') ADM.data.reports = await admRpc('admin_reports');
    else if(tab === 'feedback') ADM.data.feedback = await admRpc('admin_feedback');
    else if(tab === 'users') ADM.data.users = await admRpc('admin_users');
    else if(tab === 'places') ADM.data.places = await admRpc('admin_places', {p_status:'pending'});
    else if(tab === 'log') ADM.data.log = await admRpc('admin_audit_log');
  } catch(e){ ADM.err = e.message === 'forbidden' ? 'forbidden' : 'fail'; }
  ADM.loading = false; if(state.view === 'admin') render();
}
EXT.views.admin = function(){
  let h = '<div class="container"><h1>' + ic('a-settings','ic-h') + 'لوحة الإدارة</h1>';
  if(!SH.session) return h + '<div class="info-box">سجّل الدخول بحساب الإدارة.</div></div>';
  admCheck();
  if(ADM.uid !== SH.session.user_id) return h + '<div class="empty">جاري التحقق من الصلاحية...</div></div>';
  if(!ADM.is) return h + '<div class="info-box">هذه الصفحة للإدارة فقط. حسابك ليس له صلاحية إدارة.</div></div>';
  const tabs = [['stats','الإحصائيات'],['reports','البلاغات'],['feedback','الملاحظات'],['users','الأعضاء'],['places','الأماكن'],['log','سجل العمليات']];
  h += '<div class="row" style="margin:8px 0"><button class="btn btn-primary btn-sm" type="button" data-action="x_admAddHousing">+ ' + T2('إضافة إعلان سكن (من الفريق)', 'Add a housing listing (app team)') + '</button></div>';
  h += '<div class="chips">' + tabs.map(t => '<button type="button" class="' + (ADM.tab === t[0] ? 'active' : '') + '" data-action="x_admTab" data-t="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
  const d = ADM.data[ADM.tab];
  if(ADM.err === 'forbidden') return h + '<div class="empty">لا تملك صلاحية.</div></div>';
  if(ADM.err) return h + '<div class="empty">تعذّر التحميل.</div><div class="row"><button class="btn btn-primary" type="button" data-action="x_admTab" data-t="' + ADM.tab + '">إعادة المحاولة</button></div></div>';
  if(!d){ if(!ADM.loading) admLoad(ADM.tab); return h + '<div class="empty">جاري التحميل...</div></div>'; }
  const dt = x => { try { return new Date(x).toLocaleString('ar-EG', {dateStyle:'medium', timeStyle:'short'}); } catch(e){ return x; } };
  if(ADM.tab === 'stats'){
    const L = [['users','الأعضاء'],['users_7d','أعضاء جدد (7 أيام)'],['posts','منشورات'],['answers','ردود'],['jobs','وظائف الأعضاء'],['housing','إعلانات سكن'],['reports','بلاغات'],['hidden','محتوى مخفي (5 بلاغات فأكثر)'],['feedback','ملاحظات'],['applications','طلبات توظيف مسجّلة'],['alert_subs','اشتراكات تنبيه الوظائف'],['imported_jobs','وظائف مستوردة'],['banned','أعضاء محظورون']];
    h += '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">' + L.map(x => '<div class="card"><div class="muted small">' + x[1] + '</div><strong style="font-size:22px">' + esc(String(d[x[0]] == null ? 0 : d[x[0]])) + '</strong></div>').join('') + '</div>';
  } else if(ADM.tab === 'reports'){
    h += d.length ? d.map(r => '<div class="card"' + (r.hidden ? ' style="border:2px solid #dc2626"' : '') + '><div style="display:flex;justify-content:space-between;gap:8px"><b>' + esc(ADM_T[r.target_type] || r.target_type) + ' · ' + esc(r.author_name) + '</b><span class="badge">' + esc(String(r.report_count)) + ' بلاغ' + (r.hidden ? ' · مخفي' : '') + '</span></div>' + (r.hidden ? '<div class="small" style="color:#dc2626;font-weight:700;margin-top:4px">مخفي عن كل الناس بسبب البلاغات. لو بلاغ كيدي اضغط «تجاهل البلاغات» وهيرجع.</div>' : '') + '<div class="small" style="margin:6px 0;white-space:pre-wrap;word-break:break-word">' + esc(r.snippet) + '</div><div class="muted small">' + esc(dt(r.created_at)) + '</div><div class="job-actions"><button class="btn btn-ghost btn-sm" type="button" data-action="x_admDismiss" data-t="' + esc(r.target_type) + '" data-id="' + esc(r.target_id) + '">تجاهل البلاغات</button><button class="btn btn-ghost btn-sm" type="button" data-action="x_admDelete" data-t="' + esc(r.target_type) + '" data-id="' + esc(r.target_id) + '">' + ic('trash') + ' حذف المحتوى</button><button class="btn btn-ghost btn-sm" type="button" data-action="x_admBan" data-id="' + esc(r.author_id) + '">حظر الكاتب</button></div></div>').join('') : '<div class="empty">لا توجد بلاغات.</div>';
  } else if(ADM.tab === 'feedback'){
    h += d.length ? d.map(f => '<div class="card"><b>' + esc(f.kind) + '</b><div class="small" style="margin:6px 0;white-space:pre-wrap;word-break:break-word">' + esc(f.body) + '</div><div class="muted small">' + (f.contact ? esc(f.contact) + ' · ' : '') + esc(dt(f.created_at)) + '</div><div class="job-actions"><button class="btn btn-ghost btn-sm" type="button" data-action="x_admDelFb" data-id="' + esc(f.id) + '">' + ic('trash') + ' حذف</button></div></div>').join('') : '<div class="empty">لا توجد ملاحظات.</div>';
  } else if(ADM.tab === 'places'){
    h += '<p class="muted small">أماكن مقترحة من الأعضاء بانتظار موافقتك. الموافقة تظهرها للجميع على الخريطة.</p>';
    h += d.length ? d.map(p => '<div class="card"><b>' + esc(p.name) + '</b><div class="muted small">' + esc(p.category) + ' · ' + esc([p.area, p.city, p.country].filter(Boolean).join(' - ')) + ' · ' + esc(p.author) + '</div>' + (p.description ? '<div class="small" style="margin:6px 0;white-space:pre-wrap;word-break:break-word">' + esc(p.description) + '</div>' : '') + (p.contact ? '<div class="small">' + esc(p.contact) + '</div>' : '') + (p.website ? '<div class="small" style="direction:ltr;text-align:right;word-break:break-all">' + esc(p.website) + '</div>' : '') + '<div class="small"><a target="_blank" rel="noopener noreferrer" href="https://www.openstreetmap.org/?mlat=' + esc(String(p.lat)) + '&mlon=' + esc(String(p.lon)) + '#map=16/' + esc(String(p.lat)) + '/' + esc(String(p.lon)) + '">شوف مكانه على الخريطة</a></div><div class="row" style="margin-top:8px"><button class="btn btn-primary btn-sm" type="button" data-action="x_admPlace" data-id="' + esc(p.id) + '" data-s="approved">موافقة</button><button class="btn btn-ghost btn-sm" type="button" data-action="x_admPlace" data-id="' + esc(p.id) + '" data-s="rejected">رفض</button></div></div>').join('') : '<div class="empty">لا توجد أماكن بانتظار المراجعة.</div>';
  } else if(ADM.tab === 'log'){
    const AL = {place_approved:'موافقة على مكان', place_rejected:'رفض مكان', ban:'حظر عضو', unban:'إلغاء حظر', delete_feedback:'حذف ملاحظة', delete_post:'حذف منشور', delete_answer:'حذف رد', delete_job:'حذف وظيفة', delete_housing:'حذف إعلان سكن', dismiss_post:'تجاهل بلاغات منشور', dismiss_answer:'تجاهل بلاغات رد', dismiss_job:'تجاهل بلاغات وظيفة', dismiss_housing:'تجاهل بلاغات سكن'};
    h += d.length ? d.map(a => '<div class="card"><b>' + esc(AL[a.action] || a.action) + '</b><div class="muted small">' + esc(a.admin_name) + ' · ' + esc(dt(a.at)) + '</div><div class="muted small" style="direction:ltr;text-align:right;word-break:break-all">' + esc(a.target || '') + '</div></div>').join('') : '<div class="empty">لا توجد عمليات إدارية مسجلة بعد.</div>';
  } else {
    h += d.map(u => '<div class="card"><div style="display:flex;justify-content:space-between;gap:8px"><b>' + esc(u.display_name) + '</b>' + (u.is_admin ? '<span class="badge">إدارة</span>' : (u.banned ? '<span class="badge">محظور</span>' : '')) + '</div><div class="small" style="direction:ltr;text-align:right">' + esc(u.email || '') + '</div><div class="muted small">' + esc(dt(u.created_at)) + '</div>' + (u.is_admin ? '' : '<div class="job-actions">' + (u.banned ? '<button class="btn btn-ghost btn-sm" type="button" data-action="x_admUnban" data-id="' + esc(u.id) + '">إلغاء الحظر</button>' : '<button class="btn btn-ghost btn-sm" type="button" data-action="x_admBan" data-id="' + esc(u.id) + '">حظر</button>') + '</div>') + '</div>').join('');
  }
  return h + '</div>';
};
async function admDo(fn, args, msg, reload){
  try { await admRpc(fn, args); toast(msg, 'success'); ADM.data = {}; admLoad(reload || ADM.tab); }
  catch(e){ toast(e.message === 'forbidden' ? 'لا تملك صلاحية لهذا الإجراء' : 'فشل التنفيذ. حاول مجددًا.', 'warn'); }
}
EXT.actions.x_admPlace = function(el){ admDo('admin_place_set', {p_id:el.id, p_status:el.s}, el.s === 'approved' ? 'اتوافق على المكان' : 'اترفض المكان'); };
EXT.actions.x_admTab = function(el){ ADM.tab = el.t || 'reports'; ADM.err = null; delete ADM.data[ADM.tab]; render(); };
EXT.actions.x_admDismiss = function(el){ if(!confirm('تجاهل كل البلاغات على هذا المحتوى وإظهاره؟')) return; admDo('admin_dismiss_reports', {t:el.t, cid:el.id}, 'اتم تجاهل البلاغات'); };
EXT.actions.x_admDelete = async function(el){ if(!confirm('حذف هذا المحتوى نهائيًا؟')) return;
  if(el.t === 'housing'){ try { const t = await sbToken(); const r = await sbFetch('/rest/v1/housing?id=eq.' + encodeURIComponent(el.id) + '&select=photos', {}, t); const ph = r.ok && r.json && r.json[0] && r.json[0].photos; if(ph && ph.length) await gmRemovePhotos(ph, t); } catch(e){} }
  admDo('admin_delete_content', {t:el.t, cid:el.id}, 'اتحذف المحتوى'); };
EXT.actions.x_admDelFb = function(el){ if(!confirm('حذف هذه الملاحظة؟')) return; admDo('admin_delete_feedback', {fid:el.id}, 'اتحذفت الملاحظة'); };
EXT.actions.x_admBan = function(el){ if(!confirm('حظر هذا العضو من النشر والإبلاغ؟')) return; admDo('admin_ban_user', {uid:el.id, why:''}, 'اتحظر العضو'); };
EXT.actions.x_admUnban = function(el){ admDo('admin_unban_user', {uid:el.id}, 'اتلغى الحظر'); };
if(!window.GM_BUILD) window.GM_BUILD = '208';
(function(){
  var down = false, t0 = 0;
  function el(){ return document.getElementById('gmOff'); }
  function show(){ var b = el(); if(!b) return; b.className = 'gm-off'; b.innerHTML = '<span data-no-i18n>' + T2('الاتصال ضعيف أو مقطوع. بتشوف آخر نسخة محفوظة على جهازك.', 'No connection or a very slow one. You are seeing the last saved copy on your device.') + '</span><button type="button" data-action="x_netRetry" data-no-i18n>' + T2('جرّب تاني', 'Retry') + '</button>'; b.hidden = false; }
  function back(){ var b = el(); if(!b) return; b.className = 'gm-off ok'; b.innerHTML = '<span data-no-i18n>' + T2('رجع الاتصال.', 'Back online.') + '</span>'; b.hidden = false; setTimeout(function(){ if(!down && el()) el().hidden = true; }, 2500); try { var S = EXT.sb; if(S.SL.jobsFailed) S.slRefresh('jobs'); if(S.SL.housingFailed) S.slRefresh('housing'); } catch(e){} }
  window.gmNet = function(ok){
    if(ok){ if(down){ down = false; back(); } return; }
    if(!down){ if(Date.now() - t0 < 1500) return; down = true; show(); }
  };
  t0 = Date.now();
  window.addEventListener('offline', function(){ down = true; show(); });
  window.addEventListener('online', function(){ if(down){ down = false; back(); } });
  document.addEventListener('DOMContentLoaded', function(){ if(navigator.onLine === false){ down = true; show(); } });
  window.gmNetRetry = function(){ var b = el(); if(b) b.hidden = true; down = false; try { EXT.sb.slRefresh('jobs'); EXT.sb.slRefresh('housing'); } catch(e){} fetch('manifest.json', {cache:'no-store'}).then(function(){ gmNet(true); }).catch(function(){ down = false; gmNet(false); }); };
})();
EXT.views.services = function(){
  const b = (v, ic_, ar, en) => '<button data-view="' + v + '" type="button"><span data-ic="' + ic_ + '"></span><span>' + T2(ar, en) + '</span></button>';
  return '<div class="container"><h1>' + T2('خدمات الغربة','Ghorba services') + '</h1><p class="muted">' + T2('كل أدوات التطبيق في مكان واحد.','All the app tools in one place.') + '</p>' +
   '<div class="section-header"><h2>' + T2('معلومات وإرشاد','Information and guidance') + '</h2></div><div class="shortcuts">' + b('tips','a-guides','نصائح للمغتربين','Tips for expats') + b('svc','a-guides','أدلة الخدمات خطوة بخطوة','Service guides step by step') + b('lang','a-docs','تعلّم اللغة الإيطالي والألماني','Learn Italian and German') + b('assistant','a-assistant','المساعد','Assistant') + b('country','a-country','دليل الدولة','Country guide') + b('first30','a-checklist','أول 30 يوم','First 30 days') + b('scams','a-scams','احذر النصب','Beware of scams') + b('checklists','a-checklist','قوائم الإجراءات','Procedure checklists') + b('world','a-world','من كل العالم','From around the world') + '</div>' +
   '<div class="section-header"><h2>' + T2('أدواتي','My tools') + '</h2></div><div class="shortcuts">' + b('prayer','a-prayer','الصلاة والقبلة','Prayer and Qibla') + b('docs','a-docs','مستنداتي','My documents') + b('apps','a-apps','متابعة طلباتي','Track my applications') + b('saved','a-saved','المحفوظات','Saved') + b('tools','a-tools','الأدوات والمهام','Tools and tasks') + b('search','a-advsearch','بحث شامل','Search') + '</div></div>';
};
/* الخريطة: الكود يتحمّل عند فتح القسم فقط */
EXT.views.map = function(){
  if(window.GMMAP && GMMAP.view) return GMMAP.view();
  if(!window.__gmMapLoading){
    window.__gmMapLoading = true;
    const sc = document.createElement('script'); sc.src = 'map.js?v=' + window.GM_BUILD;
    sc.onload = function(){ window.__gmMapLoading = false; if(state.view === 'map') render(); };
    sc.onerror = function(){ window.__gmMapLoading = false; window.__gmMapFail = true; if(state.view === 'map') render(); };
    document.head.appendChild(sc);
  }
  return '<div class="container"><h1>الخريطة</h1>' + (window.__gmMapFail ? '<div class="empty">تعذّر تحميل الخريطة. تأكد من الإنترنت ثم أعد المحاولة.<div class="row" style="justify-content:center;margin-top:8px"><button class="btn btn-primary" type="button" data-action="x_mapLoadRetry">إعادة المحاولة</button></div></div>' : '<div class="empty">جاري تحميل الخريطة...</div>') + '</div>';
};
EXT.actions.x_netRetry = function(){ window.gmNetRetry(); };
EXT.actions.x_mapLoadRetry = function(){ window.__gmMapFail = false; render(); };
EXT.actions.x_phDel = function(el){ const i = +el.i; if(GM_PH[i]){ try { URL.revokeObjectURL(GM_PH[i].url); } catch(e){} GM_PH.splice(i, 1); gmPhotoRender(); } };
async function gmRemovePhotos(paths, token){
  if(!paths || !paths.length) return;
  try { await fetch(EXT.sb.SB.url + '/storage/v1/object/housing-photos', {method:'DELETE', headers:{apikey:EXT.sb.SB.key, Authorization:'Bearer ' + token, 'Content-Type':'application/json'}, body:JSON.stringify({prefixes:paths})}); } catch(e){}
}
async function gmUploadPhotos(){
  if(!GM_PH.length) return {paths:[]};
  const t = await EXT.sb.sbToken(); const uid = EXT.sb.SH.session && EXT.sb.SH.session.user_id;
  if(!t || !uid) return {paths:[], err:'auth'};
  const paths = [];
  for(const p of GM_PH){
    const ext = p.blob.type === 'image/webp' ? 'webp' : 'jpg';
    const name = uid + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + '.' + ext;
    try {
      const r = await fetch(EXT.sb.SB.url + '/storage/v1/object/housing-photos/' + name, {method:'POST', headers:{apikey:EXT.sb.SB.key, Authorization:'Bearer ' + t, 'Content-Type':p.blob.type, 'x-upsert':'false', 'cache-control':'max-age=31536000'}, body:p.blob});
      if(!r.ok) throw new Error('up');
      paths.push(name);
    } catch(e){ await gmRemovePhotos(paths, t); return {paths:[], err:'upload'}; }
  }
  return {paths:paths, token:t};
}
window.gmRemovePhotos = gmRemovePhotos; window.gmUploadPhotos = gmUploadPhotos;
EXT.actions.x_pinOpen = function(){
  const blk = document.querySelector('#modal .gm-pinblk'); if(!blk) return;
  const msg = blk.querySelector('.gm-pinmsg'); msg.hidden = false; msg.textContent = gmEn() ? 'Loading the map...' : 'جاري تحميل الخريطة...';
  gmLoadMap(function(ok){
    if(!ok){ msg.textContent = gmEn() ? 'Could not load the map. You can post without a pin.' : 'تعذّر تحميل الخريطة. تقدر تنشر بدون تحديد موقع.'; return; }
    GMMAP.pinInit(blk);
  });
};
EXT.homeShortcuts = function(){
  return '<div class="section-header"><h2>خدمات الغربة</h2></div><div class="shortcuts" style="grid-template-columns:repeat(2,1fr)">' +
   '<button data-view="prayer" type="button"><span data-ic="a-prayer"></span><span>الصلاة والقبلة</span></button>' +
   '<button data-view="apps" type="button"><span data-ic="a-apps"></span><span>متابعة طلباتي</span></button>' +
   '<button data-view="docs" type="button"><span data-ic="a-docs"></span><span>مستنداتي</span></button>' +
   '<button data-view="checklists" type="button"><span data-ic="a-checklist"></span><span>قوائم الإجراءات</span></button>' +
   '<button data-view="scams" type="button"><span data-ic="a-scams"></span><span>احذر النصب</span></button></div>';
};
/* ---- حسابي: الاسم، محتواي، حذف الحساب (Supabase) ---- */
const AC = {data:null, loading:false, failed:false, at:0, uid:null};
async function acLoad(){
  const s = SH.session; if(!s || AC.loading) return;
  AC.loading = true; AC.uid = s.user_id;
  try {
    const t = await sbToken(); if(!t) throw new Error('no token');
    const u = encodeURIComponent(s.user_id);
    const rs = await Promise.all([
      sbFetch('/rest/v1/posts?user_id=eq.' + u + '&select=id,city,body,created_at&order=created_at.desc&limit=100', {}, t),
      sbFetch('/rest/v1/answers?user_id=eq.' + u + '&select=id,body,created_at&order=created_at.desc&limit=100', {}, t),
      sbFetch('/rest/v1/jobs?user_id=eq.' + u + '&select=id,title,city,country,created_at&order=created_at.desc&limit=100', {}, t),
      sbFetch('/rest/v1/housing?user_id=eq.' + u + '&select=id,title,city,country,created_at&order=created_at.desc&limit=100', {}, t)
    ]);
    if(rs.some(r => !r.ok || !Array.isArray(r.json))) throw new Error('load');
    AC.data = {posts:rs[0].json, answers:rs[1].json, jobs:rs[2].json, housing:rs[3].json};
    AC.failed = false; AC.at = Date.now();
  } catch(e){ AC.failed = true; AC.at = Date.now(); }
  AC.loading = false;
  if(state.view === 'account') render();
}
function acInvalidate(){
  SH.data = {}; SL.jobs = null; SL.housing = null; SL.jobsAt = 0; SL.housingAt = 0;
  try { SH.cache = {}; localStorage.removeItem(SB_CACHE); } catch(e){}
}
function acItems(title, arr, kind, line){
  if(!arr.length) return '<div class="muted small">لا يوجد شيء هنا بعد.</div>';
  return arr.map(x => '<div class="ac-item"><div class="ac-txt"><div class="ac-main">' + esc(line(x)) + '</div><div class="muted small">' + esc(timeAgo(Date.parse(x.created_at))) + '</div></div><button class="btn btn-ghost btn-sm" type="button" data-action="x_acDel" data-kind="' + kind + '" data-id="' + esc(x.id) + '">' + ic('trash') + ' حذف</button></div>').join('');
}
EXT.views.account = function(){
  if(!SH.session){
    return '<div class="container"><h1>' + ic('user','ic-h') + 'حسابي</h1><div class="card"><p>سجّل الدخول لترى اسمك ومحتواك وتتحكم فيه.</p><div class="row"><button class="btn btn-primary" type="button" data-action="x_sAuth" data-mode="login">دخول</button> <button class="btn btn-ghost" type="button" data-action="x_sAuth" data-mode="signup">حساب جديد</button></div></div></div>';
  }
  if(AC.uid !== SH.session.user_id){ AC.data = null; AC.failed = false; AC.at = 0; AC.avatar = ''; AC.avTried = false; }
  if(!AC.avTried){ AC.avTried = true; acAvatarLoad(); }
  if(!AC.loading && (!AC.data || Date.now() - AC.at > 60000) && !(AC.failed && Date.now() - AC.at < 20000)) acLoad();
  const d = AC.data;
  const online = d ? '' : (AC.failed ? '<div class="demo-banner">تعذّر تحميل محتواك الآن. تأكد من الاتصال ثم افتح الصفحة مرة أخرى.</div>' : '<div class="empty">جارٍ تحميل محتواك...</div>');
  const sec = (h, body) => '<div class="card"><h3 style="margin-top:0">' + h + '</h3>' + body + '</div>';
  return '<div class="container"><h1>' + ic('user','ic-h') + 'حسابي</h1>' +
   '<div class="card"><h3 style="margin-top:0">الاسم الظاهر للجميع</h3><form data-form="x_acName" class="ac-name"><input name="name" value="' + esc(SH.session.name || '') + '" minlength="2" maxlength="30" required aria-label="الاسم الظاهر"><button class="btn btn-primary btn-sm" type="submit">حفظ الاسم</button></form><p class="muted small">يظهر هذا الاسم مع منشوراتك وإجاباتك وإعلاناتك. تغييره يغيّره في كل ما نشرته.</p>' +
   '<div class="card"><h3 style="margin-top:0">الصورة الشخصية</h3><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">' + (AC.avatar ? '<img src="' + esc(AC.avatar) + '" alt="" width="64" height="64" loading="lazy" style="width:64px;height:64px;border-radius:50%;object-fit:cover;border:2px solid var(--border)">' : '<div style="width:64px;height:64px;border-radius:50%;background:var(--primary-soft);color:var(--primary);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:26px">' + esc((SH.session.name || '؟').charAt(0)) + '</div>') + '<div class="row" style="gap:8px"><label class="btn btn-primary btn-sm" style="cursor:pointer">' + (AC.avatar ? 'تغيير الصورة' : 'رفع صورة') + '<input id="acAvatarIn" type="file" accept="image/*" hidden></label>' + (AC.avatar ? '<button type="button" class="btn btn-ghost btn-sm" data-action="x_acAvatarDel">إزالة</button>' : '') + '</div></div><p class="muted small" style="margin-bottom:0">تُصغَّر الصورة على جهازك قبل الرفع. تظهر في حسابك فقط.</p></div>' +
   '<div class="card"><h3 style="margin-top:0">الخصوصية</h3><p class="small" style="margin:0 0 8px">' + T2('اسمك ومنشوراتك وإعلاناتك هي اللي بتظهر للآخرين. محفوظاتك ومهامك ومصروفاتك وإعداداتك بتتزامن مع حسابك عشان تفضل معاك على أي جهاز، ومحدش غيرك بيشوفها. المستندات وسجل البحث بيفضلوا على جهازك فقط.','Your name, posts and listings are what others see. Your saved items, tasks, expenses and settings sync to your account so they follow you to any device, and nobody else can see them. Documents and search history stay on your device only.') + '</p><a class="btn btn-ghost btn-sm" href="privacy.html" target="_blank" rel="noopener">سياسة الخصوصية</a></div>' +
   '<p class="muted small">يمكنك الخروج من هذا الجهاز: <button type="button" class="btn btn-ghost btn-sm" data-action="x_sLogout">تسجيل الخروج</button> <button type="button" class="btn btn-ghost btn-sm" data-action="x_sLogoutAll">الخروج من كل الأجهزة</button></p>' +
   (EMAILS_ON ? '<p class="muted small">لتغيير كلمة المرور نرسل لك لينك على بريدك: <button type="button" class="btn btn-ghost btn-sm" data-action="x_acPwReset">إرسال لينك تغيير كلمة المرور</button></p>' : '') + '</div>' +
   online +
   (d ? sec('منشوراتي في المدن (' + d.posts.length + ')', acItems('', d.posts, 'posts', x => x.city + ': ' + x.body)) +
        sec('إجاباتي (' + d.answers.length + ')', acItems('', d.answers, 'answers', x => x.body)) +
        sec('إعلانات الوظائف (' + d.jobs.length + ')', acItems('', d.jobs, 'jobs', x => x.title + ' - ' + x.city)) +
        sec('إعلانات السكن (' + d.housing.length + ')', acItems('', d.housing, 'housing', x => x.title + ' - ' + x.city)) : '') +
   '<div class="card ac-danger"><h3 style="margin-top:0">حذف الحساب</h3><p class="small">' + T2('يحذف حسابك وبريدك واسمك وكل ما نشرته من منشورات وإجابات وإعلانات، ومعاه النسخة المتزامنة من محفوظاتك ومهامك وإعداداتك، نهائيًا ولا يمكن التراجع. المستندات اللي على جهازك بس هي اللي مش بتتأثر.','This deletes your account, your email, your name and everything you posted - posts, answers and listings - along with the synced copy of your saved items, tasks and settings. It cannot be undone. Only the documents kept on your device are not affected.') + '</p><button class="btn btn-danger" type="button" data-action="x_acDelAcc">' + ic('trash') + ' حذف حسابي وكل محتواي</button></div></div>';
};
async function acAvatarLoad(){
  try { const t = await sbToken(); if(!t) return; const r = await sbFetch('/auth/v1/user', {}, t); if(r.ok && r.json){ const u = (r.json.user_metadata || {}).avatar_url || ''; if(u !== (AC.avatar || '')){ AC.avatar = u; if(state.view === 'account') render(); } } } catch(e){}
}
function acResize(file){
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { try {
      const n = 256, c = document.createElement('canvas'); c.width = n; c.height = n; const g = c.getContext('2d');
      const m = Math.min(im.width, im.height), sx = (im.width - m)/2, sy = (im.height - m)/2;
      g.drawImage(im, sx, sy, m, m, 0, 0, n, n); URL.revokeObjectURL(url);
      c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/jpeg', 0.85);
    } catch(e){ no(e); } };
    im.onerror = () => { URL.revokeObjectURL(url); no(new Error('img')); };
    im.src = url;
  });
}
async function acAvatarSet(url){
  const t = await sbToken(); if(!t) return false;
  const r = await sbFetch('/auth/v1/user', {method:'PUT', body:{data:{avatar_url:url}}}, t);
  return r.ok;
}
document.addEventListener('change', async function(e){
  const t = e.target; if(!t || t.id !== 'acAvatarIn' || !t.files || !t.files[0]) return;
  const f = t.files[0]; t.value = '';
  if(!/^image\//.test(f.type)){ toast('اختر ملف صورة', 'warn'); return; }
  if(f.size > 15*1024*1024){ toast('الصورة كبيرة جدًا', 'warn'); return; }
  const s = SH.session; if(!s){ shAuthModal('login'); return; }
  toast('جارٍ رفع الصورة...');
  try {
    const blob = await acResize(f); const tk = await sbToken(); if(!tk) throw new Error('auth');
    const path = s.user_id + '/avatar.jpg';
    const up = await fetch(SB.url + '/storage/v1/object/avatars/' + path, {method:'POST', headers:{apikey:SB.key, Authorization:'Bearer ' + tk, 'Content-Type':'image/jpeg', 'x-upsert':'true', 'cache-control':'3600'}, body:blob});
    if(!up.ok) throw new Error('up');
    const pub = SB.url + '/storage/v1/object/public/avatars/' + path + '?v=' + Date.now();
    if(!(await acAvatarSet(pub))) throw new Error('meta');
    AC.avatar = pub; render(); toast('تم تغيير الصورة', 'success');
  } catch(err){ toast('تعذّر رفع الصورة. تأكد من الاتصال وحاول مرة أخرى', 'warn'); }
});
EXT.actions.x_acAvatarDel = async function(){
  if(!confirm('إزالة صورتك الشخصية؟')) return;
  const s = SH.session; const tk = await sbToken(); if(!s || !tk) return;
  try {
    await fetch(SB.url + '/storage/v1/object/avatars/' + s.user_id + '/avatar.jpg', {method:'DELETE', headers:{apikey:SB.key, Authorization:'Bearer ' + tk}});
    if(!(await acAvatarSet(''))) throw new Error('meta');
    AC.avatar = ''; render(); toast('تمت إزالة الصورة', 'success');
  } catch(e){ toast('تعذّرت الإزالة. حاول مرة أخرى', 'warn'); }
};
EXT.actions.x_sLogoutAll = async function(){
  if(!confirm('تسجيل الخروج من كل الأجهزة، بما فيها هذا الجهاز؟')) return;
  const t = SH.session && SH.session.access_token; const tk = await sbToken() || t;
  sbSaveSession(null); render();
  if(tk){ try { await sbFetch('/auth/v1/logout?scope=global', {method:'POST'}, tk); } catch(e){} }
  toast('تم الخروج من كل الأجهزة', 'success');
};
EXT.forms.x_acName = async function(form){
  const name = (new FormData(form).get('name') || '').toString().trim();
  if(name.length < 2 || name.length > 30){ toast('الاسم من 2 إلى 30 حرفًا', 'warn'); return; }
  const t = await sbToken(); if(!t){ shAuthModal('login'); return; }
  try {
    const r = await sbFetch('/rest/v1/rpc/update_my_name', {method:'POST', body:{new_name:name}}, t);
    if(!r.ok){ toast(sbErr(r), 'warn'); return; }
    sbSaveSession(Object.assign({}, SH.session, {name:name})); acInvalidate();
    toast('تم تغيير الاسم', 'success'); render();
  } catch(e){ toast('لا يوجد اتصال بالإنترنت', 'warn'); }
};
EXT.actions.x_acPwReset = async function(){
  const t = await sbToken(); if(!t){ shAuthModal('login'); return; }
  try {
    const u = await sbFetch('/auth/v1/user', {}, t);
    const email = u.ok && u.json && u.json.email;
    if(!email){ toast('تعذّر معرفة بريدك. حاول لاحقًا.', 'warn'); return; }
    const r = await sbFetch('/auth/v1/recover?redirect_to=' + encodeURIComponent(SB_SITE), {method:'POST', body:{email:email}});
    if(!r.ok){ toast(sbErr(r), 'warn'); return; }
    toast('أرسلنا لينك تغيير كلمة المرور إلى بريدك', 'success');
  } catch(e){ toast('لا يوجد اتصال بالإنترنت', 'warn'); }
};
EXT.actions.x_acDel = async function(el){
  if(!confirm('حذف هذا المحتوى للجميع؟')) return;
  const tbl = {posts:1, answers:1, jobs:1, housing:1}[el.kind] ? el.kind : null; if(!tbl) return;
  const t = await sbToken(); if(!t){ shAuthModal('login'); return; }
  try {
    const r = await sbFetch('/rest/v1/' + tbl + '?id=eq.' + encodeURIComponent(el.id), {method:'DELETE', headers:{Prefer:'return=minimal'}}, t);
    if(!r.ok){ toast(sbErr(r), 'warn'); return; }
    acInvalidate(); AC.data = null; toast('تم الحذف', 'success'); render();
  } catch(e){ toast('لا يوجد اتصال بالإنترنت', 'warn'); }
};
EXT.actions.x_acDelAcc = function(){
  showModal('<h2>حذف حسابك نهائيًا؟</h2><div style="line-height:1.9;font-size:14px"><p>سيتم حذف حسابك وكل منشوراتك وإجاباتك وإعلاناتك من الخادم، ولا يمكن استرجاعها.</p><p>للتأكيد اكتب كلمة <b>حذف</b> في الخانة:</p></div><form data-form="x_acDelConfirm"><input name="w" autocomplete="off" required aria-label="اكتب حذف" style="width:100%;padding:10px;border:1px solid var(--border);border-radius:8px;background:var(--card);color:var(--text)"><div class="row" style="margin-top:12px"><button class="btn btn-danger" type="submit">حذف حسابي وكل محتواي</button><button class="btn btn-ghost" type="button" data-action="closeModal">إلغاء</button></div></form>');
};
EXT.forms.x_acDelConfirm = async function(form){
  if((new FormData(form).get('w') || '').toString().trim() !== 'حذف'){ toast('اكتب كلمة حذف للتأكيد', 'warn'); return; }
  const t = await sbToken(); if(!t){ closeModal(); shAuthModal('login'); return; }
  try {
    try { if(AC.avatar && SH.session) await fetch(SB.url + '/storage/v1/object/avatars/' + SH.session.user_id + '/avatar.jpg', {method:'DELETE', headers:{apikey:SB.key, Authorization:'Bearer ' + t}}); } catch(e){}
    const r = await sbFetch('/rest/v1/rpc/delete_my_account', {method:'POST', body:{}}, t);
    if(!r.ok){ toast(sbErr(r), 'warn'); return; }
    sbSaveSession(null); acInvalidate(); AC.data = null; AC.uid = null;
    closeModal(); state.view = 'home'; render(); toast('تم حذف حسابك وكل محتواك', 'success');
  } catch(e){ toast('لا يوجد اتصال بالإنترنت. لم يُحذف شيء.', 'warn'); }
};
/* ---- متابعة طلباتي: الوظائف التي قدّم عليها المستخدم (Supabase، محمية بصلاحيات الصف RLS) ---- */
const AP = {data:null, loading:false, failed:false, uid:null, filter:'all', remind:null};
const AP_ST = {applied:'قدّمت', interview:'مقابلة', offer:'عرض', rejected:'رفض'};
const AP_COLS = 'id,title,company,country,city,job_url,source_job_id,status,applied_on,interview_at,notes,created_at';
function apReset(){ AP.remind = null; AP.data = null; AP.failed = false; AP.uid = null; }
async function apLoad(){
  const s = SH.session; if(!s || AP.loading) return;
  if(AP.uid && AP.uid !== s.user_id) apReset();
  AP.loading = true; AP.uid = s.user_id;
  try {
    const t = await sbToken(); if(!t) throw new Error('no token');
    const r = await sbFetch('/rest/v1/job_applications?select=' + AP_COLS + '&order=applied_on.desc,created_at.desc&limit=500', {}, t);
    if(!r.ok || !Array.isArray(r.json)) throw new Error('load');
    AP.data = r.json; AP.failed = false;
    try { const pr = await sbFetch('/rest/v1/interview_reminder_prefs?select=enabled', {}, t); AP.remind = (pr.ok && Array.isArray(pr.json) && pr.json[0]) ? pr.json[0].enabled !== false : true; } catch(e){ AP.remind = true; }
  } catch(e){ AP.failed = true; }
  AP.loading = false;
  if(state.view === 'apps') render();
}
function apLocalVal(iso){
  if(!iso) return '';
  const d = new Date(iso); if(isNaN(d.getTime())) return '';
  const p = n => String(n).padStart(2,'0');
  return d.getFullYear() + '-' + p(d.getMonth()+1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
}
function apFmtDT(iso){
  try { return new Date(iso).toLocaleString('ar-EG', {dateStyle:'medium', timeStyle:'short'}); } catch(e){ return iso; }
}
function apCard(a){
  const soon = a.interview_at && a.status === 'interview' && (Date.parse(a.interview_at) - Date.now()) > 0 && (Date.parse(a.interview_at) - Date.now()) < 7*864e5;
  return `<div class="card ap-card"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start">
    <div style="min-width:0"><strong>${esc(a.title)}</strong><div class="muted small">${a.company ? esc(a.company) : ''}${a.company && (a.country || a.city) ? ' · ' : ''}${esc([a.country, a.city].filter(Boolean).join(' - '))}</div></div>
    <span class="ap-pill ap-${esc(a.status)}">${esc(AP_ST[a.status] || a.status)}</span></div>
    <div class="small" style="margin-top:6px">تاريخ التقديم: ${esc(fmtDate(a.applied_on))}</div>
    ${a.interview_at ? `<div class="small" style="margin-top:2px">${ic('clock')} موعد المقابلة: <b>${esc(apFmtDT(a.interview_at))}</b>${soon ? ' <span class="badge badge-new">قريبًا</span>' : ''}</div>` : ''}
    ${a.notes ? `<div class="small" style="margin-top:6px;white-space:pre-wrap;word-break:break-word">${esc(a.notes)}</div>` : ''}
    <div class="job-actions">
      <select class="ap-sel" data-apsel="${esc(a.id)}" aria-label="تغيير الحالة">${Object.keys(AP_ST).map(k => `<option value="${k}"${k === a.status ? ' selected' : ''}>${AP_ST[k]}</option>`).join('')}</select>
      <button class="btn btn-ghost btn-sm" type="button" data-action="x_apEdit" data-id="${esc(a.id)}">${ic('edit')} تعديل</button>
      ${a.job_url && /^https?:\/\//i.test(a.job_url) ? `<a class="btn btn-ghost btn-sm" href="${esc(a.job_url)}" target="_blank" rel="noopener noreferrer nofollow">الإعلان</a>` : ''}
      <button class="btn btn-ghost btn-sm" type="button" data-action="x_apDel" data-id="${esc(a.id)}">${ic('trash')} حذف</button>
    </div></div>`;
}
EXT.views.apps = function(){
  let h = `<div class="container"><h1>${ic('briefcase','ic-h')}متابعة طلباتي</h1>`;
  if(!SH.session || (AP.uid && AP.uid !== SH.session.user_id)) apReset();
  if(!SH.session){
    return h + '<div class="info-box">سجّل دخولك عشان تسجّل الوظائف اللي قدّمت عليها وتتابع حالتها. طلباتك محفوظة على حسابك ولا يراها غيرك.</div><div class="row"><button class="btn btn-primary" type="button" data-action="x_sAuth" data-mode="login">تسجيل الدخول</button><button class="btn btn-ghost" type="button" data-action="x_sAuth" data-mode="signup">حساب جديد</button></div></div>';
  }
  if(!AP.data && !AP.failed){ apLoad(); return h + '<div class="empty">جاري تحميل طلباتك...</div></div>'; }
  if(AP.failed) return h + '<div class="empty">تعذّر تحميل طلباتك. تأكد من الإنترنت.</div><div class="row"><button class="btn btn-primary" type="button" data-action="x_apRetry">إعادة المحاولة</button></div></div>';
  const all = AP.data, f = AP.filter;
  const cnt = k => all.filter(a => a.status === k).length;
  const list = f === 'all' ? all : all.filter(a => a.status === f);
  const up = all.filter(a => a.status === 'interview' && a.interview_at && Date.parse(a.interview_at) > Date.now()).sort((a,b) => Date.parse(a.interview_at) - Date.parse(b.interview_at))[0];
  h += `<div class="info-box">طلباتك محفوظة على حسابك ولا يراها غيرك. سجّل كل وظيفة قدّمت عليها وحدّث حالتها بنفسك.</div>
  ${up ? `<div class="card" style="border-color:var(--primary)"><b>أقرب مقابلة:</b> ${esc(up.title)}${up.company ? ' - ' + esc(up.company) : ''}<div class="small">${esc(apFmtDT(up.interview_at))}</div></div>` : ''}
  <label class="small" style="display:flex;gap:8px;align-items:center;margin:6px 0 10px"><input type="checkbox" data-action="x_apRemind" ${AP.remind === false ? '' : 'checked'}> ابعتلي إيميل تذكير قبل كل مقابلة بيوم</label>
  <div class="row" style="margin-bottom:10px"><button class="btn btn-primary" type="button" data-action="x_apAdd">${ic('plus')} تسجيل طلب جديد</button></div>
  <div class="chips">${[['all','الكل (' + all.length + ')']].concat(Object.keys(AP_ST).map(k => [k, AP_ST[k] + ' (' + cnt(k) + ')'])).map(c => `<button type="button" class="${f === c[0] ? 'active' : ''}" data-action="x_apFilter" data-f="${c[0]}">${esc(c[1])}</button>`).join('')}</div>`;
  h += list.length ? list.map(apCard).join('') : `<div class="empty">${all.length ? 'لا توجد طلبات بهذه الحالة.' : 'لم تسجّل أي طلب بعد. اضغط "تسجيل طلب جديد"، أو افتح أي وظيفة في قسم الوظائف واضغط "سجّلت تقديمي".'}</div>`;
  return h + '</div>';
};
document.addEventListener('change', async e => {
  const el = e.target; if(!el || !el.dataset || el.dataset.action !== 'x_apRemind') return;
  const on = !!el.checked;
  const t = await sbToken(); if(!t){ shAuthModal('login'); return; }
  try {
    const r = await sbFetch('/rest/v1/interview_reminder_prefs?on_conflict=user_id', {method:'POST', headers:{Prefer:'resolution=merge-duplicates,return=minimal'}, body:{user_id:SH.session.user_id, enabled:on, updated_at:new Date().toISOString()}}, t);
    if(!r.ok){ toast(sbErr(r), 'warn'); el.checked = !on; return; }
    AP.remind = on; toast(on ? 'تذكيرات المقابلات شغالة' : 'اتوقفت تذكيرات المقابلات', 'success');
  } catch(err){ toast('لا يوجد اتصال بالإنترنت', 'warn'); el.checked = !on; }
});
EXT.actions.x_apRemind = function(){};
EXT.actions.x_apRetry = function(){ AP.failed = false; apLoad(); render(); };
EXT.actions.x_apFilter = function(el){ AP.filter = el.f || 'all'; render(); };
EXT.actions.x_apAdd = function(){ if(!SH.session){ shAuthModal('login'); return; } apForm({}); };
EXT.actions.x_apEdit = function(el){ const a = (AP.data || []).find(x => x.id === el.id); if(a) apForm(a); };
function apForm(a){
  showModal(`<h2>${a.id ? 'تعديل الطلب' : 'تسجيل طلب جديد'}</h2>
  <form data-form="x_apSave" data-id="${esc(a.id || '')}" data-src="${esc(a.source_job_id || '')}" data-url="${esc(a.job_url || '')}">
    <label class="field"><span>المسمى الوظيفي</span><input name="title" required maxlength="160" value="${esc(a.title || '')}"></label>
    <label class="field"><span>الشركة (اختياري)</span><input name="company" maxlength="160" value="${esc(a.company || '')}"></label>
    <label class="field"><span>الدولة (اختياري)</span><input name="country" maxlength="80" value="${esc(a.country || '')}"></label>
    <label class="field"><span>المدينة (اختياري)</span><input name="city" maxlength="80" value="${esc(a.city || '')}"></label>
    <label class="field"><span>الحالة</span><select name="status">${Object.keys(AP_ST).map(k => `<option value="${k}"${k === (a.status || 'applied') ? ' selected' : ''}>${AP_ST[k]}</option>`).join('')}</select></label>
    <label class="field"><span>تاريخ التقديم</span><input type="date" name="applied_on" required value="${esc(a.applied_on || apLocalVal(new Date().toISOString()).slice(0,10))}"></label>
    <label class="field"><span>موعد المقابلة (اختياري)</span><input type="datetime-local" name="interview_at" value="${esc(apLocalVal(a.interview_at))}"></label>
    <label class="field"><span>ملاحظات (اختياري)</span><textarea name="notes" rows="3" maxlength="2000">${esc(a.notes || '')}</textarea></label>
    <div class="row"><button class="btn btn-primary" type="submit">حفظ</button><button class="btn btn-ghost" type="button" data-action="closeModal">إلغاء</button></div></form>`);
}
EXT.forms.x_apSave = async function(form){
  const t = await sbToken(); if(!t){ closeModal(); shAuthModal('login'); return; }
  const fd = new FormData(form), g = k => (fd.get(k) || '').toString().trim();
  const iv = g('interview_at');
  const body = {title:g('title'), company:g('company') || null, country:g('country') || null, city:g('city') || null, status:g('status'), applied_on:g('applied_on'), interview_at:iv ? new Date(iv).toISOString() : null, interview_tz:iv ? ((Intl.DateTimeFormat().resolvedOptions().timeZone) || null) : null, notes:g('notes') || null};
  if(!body.title){ toast('اكتب المسمى الوظيفي', 'warn'); return; }
  const id = form.dataset.id;
  try {
    let r;
    if(id) r = await sbFetch('/rest/v1/job_applications?id=eq.' + encodeURIComponent(id), {method:'PATCH', headers:{Prefer:'return=minimal'}, body:body}, t);
    else {
      if(form.dataset.src) body.source_job_id = form.dataset.src;
      if(form.dataset.url) body.job_url = form.dataset.url;
      r = await sbFetch('/rest/v1/job_applications', {method:'POST', headers:{Prefer:'return=minimal'}, body:body}, t);
    }
    if(!r.ok){ toast(sbErr(r), 'warn'); return; }
    closeModal(); AP.data = null; AP.failed = false; AP.uid = null;
    toast(id ? 'تم تحديث الطلب' : 'تم تسجيل الطلب', 'success');
    state.view = 'apps'; render(); window.scrollTo(0,0);
  } catch(e){ toast('لا يوجد اتصال بالإنترنت. لم يُحفظ شيء.', 'warn'); }
};
EXT.actions.x_apDel = async function(el){
  if(!confirm('حذف هذا الطلب نهائيًا؟')) return;
  const t = await sbToken(); if(!t){ shAuthModal('login'); return; }
  try {
    const r = await sbFetch('/rest/v1/job_applications?id=eq.' + encodeURIComponent(el.id), {method:'DELETE', headers:{Prefer:'return=minimal'}}, t);
    if(!r.ok){ toast(sbErr(r), 'warn'); return; }
    AP.data = (AP.data || []).filter(a => a.id !== el.id); render(); toast('تم حذف الطلب', 'success');
  } catch(e){ toast('لا يوجد اتصال بالإنترنت. لم يُحذف شيء.', 'warn'); }
};
document.addEventListener('change', async e => {
  const el = e.target; if(!el || !el.dataset || !el.dataset.apsel) return;
  const t = await sbToken(); if(!t){ shAuthModal('login'); return; }
  try {
    const r = await sbFetch('/rest/v1/job_applications?id=eq.' + encodeURIComponent(el.dataset.apsel), {method:'PATCH', headers:{Prefer:'return=minimal'}, body:{status:el.value}}, t);
    if(!r.ok){ toast(sbErr(r), 'warn'); render(); return; }
    const a = (AP.data || []).find(x => x.id === el.dataset.apsel); if(a) a.status = el.value;
    render(); toast('تم تحديث الحالة', 'success');
  } catch(err){ toast('لا يوجد اتصال بالإنترنت', 'warn'); render(); }
});
/* من كارت وظيفة: سجّلت تقديمي */
EXT.actions.x_apFromJob = async function(el){
  if(!SH.session){ closeModal(); shAuthModal('login'); toast('سجّل دخولك الأول عشان تسجّل طلباتك', 'warn'); return; }
  const job = (EXT.sb.slList('jobs') || []).find(j => j.id === el.id) || data.jobs.find(j => j.id === el.id);
  if(!job) return;
  if(!AP.data){ await apLoad(); }
  const ex = (AP.data || []).find(a => a.source_job_id === job.id);
  if(ex){ closeModal(); toast('سجّلت هذه الوظيفة قبل كده، افتحتها للتعديل', 'warn'); apForm(ex); return; }
  apForm({title:job.title, company:job.company || '', country:job.country || '', city:job.city || '', source_job_id:String(job.id).slice(0,80), job_url:(job.imported && /^https?:\/\//i.test(job.url || '')) ? job.url : ''});
};
EXT.moreLinks = function(){
  return '<button type="button" data-view="prayer"><span data-ic="a-prayer"></span><span>' + T2('أوقات الصلاة والقبلة','Prayer times and Qibla') + '</span></button>' +
   '<button type="button" data-view="apps"><span data-ic="a-apps"></span><span>' + T2('متابعة طلباتي','Track my applications') + '</span></button>' +
   '<button type="button" data-view="svc"><span data-ic="a-guides"></span><span>' + T2('أدلة الخدمات','Service guides') + '</span></button>' +
   '<button type="button" data-view="lang"><span data-ic="a-docs"></span><span>' + T2('تعلّم اللغة','Learn the language') + '</span></button>' +
   '<button type="button" data-view="docs"><span data-ic="a-docs"></span><span>' + T2('مستنداتي وتذكير الانتهاء','My documents and expiry reminders') + '</span></button>' +
   '<button type="button" data-view="scams"><span data-ic="a-scams"></span><span>' + T2('احذر النصب','Beware of scams') + '</span></button>' +
   '<button type="button" data-view="account"><span data-ic="a-user"></span><span>' + T2('حسابي','My account') + '</span></button>' +
   '<button type="button" data-view="checklists"><span data-ic="a-checklist"></span><span>' + T2('قوائم الإجراءات','Procedure checklists') + '</span></button>' +
   (function(){ admCheck(); return (SH.session && ADM.uid === SH.session.user_id && ADM.is) ? '<button type="button" data-view="admin"><span data-ic="a-settings"></span><span>' + T2('لوحة الإدارة','Admin dashboard') + '</span></button>' : ''; })();
};

/* ---------- wiring ---------- */
document.addEventListener('change', async function(e){
  const el = e.target; const k = el.dataset && el.dataset.xchange;
  if(k && EXT.changes[k]){ try { await EXT.changes[k](el); } catch(err){ console.error(err); toast('حدث خطأ. حاول مجددًا.', 'error'); } }
});
document.addEventListener('keydown', function(e){
  const t = e.target;
  if((e.key === 'Enter' || e.key === ' ') && t && t.getAttribute && t.getAttribute('role') === 'button' && t.tagName !== 'BUTTON'){ e.preventDefault(); t.click(); }
});
/* ---- مركز الإشعارات: كل حاجة التطبيق يعرفها عنك، من بياناته الحقيقية بس ---- */
const NB = {rec:null, loading:false, last:0, sig:'', t:null};
const F30 = {rec:{id:'f30', done:{}}};
const NB_KINDS = [
  ['doc','تنبيهات المستندات والإقامة','Document expiry'],
  ['iv','مواعيد المقابلات','Interviews'],
  ['f30','خطوات أول 30 يوم','First 30 days'],
  ['ss','عمليات البحث المحفوظة','Saved searches'],
  ['jobs','وظائف جديدة في دولتك','New jobs in your country'],
  ['housing','سكن جديد في دولتك','New housing in your country'],
  ['list','قوائم الإجراءات','Procedure checklists']
];
const NB_ICON = {doc:'alert', iv:'clock', f30:'list', ss:'search', jobs:'briefcase', housing:'building', list:'check'};
const NB_ORDER = {doc:0, iv:1, f30:2, list:3, ss:4, jobs:5, housing:6};
window.GM_F30 = F30;

async function nbLoad(){
  if(NB.loading) return;
  NB.loading = true;
  try {
    NB.rec = await getExt('notifbox', {read:{}, dis:{}, seen:{}, items:{}, off:{}, first:{}, boot:Date.now()});
    F30.rec = await getExt('f30', {done:{}});
  } catch(e){ console.warn('notif box', e); }
  NB.loading = false;
  nbRec();
}
function nbRec(){
  if(!NB.rec) NB.rec = {id:'notifbox', read:{}, dis:{}, seen:{}, items:{}, off:{}, first:{}};
  const r = NB.rec;
  r.read = r.read || {}; r.dis = r.dis || {}; r.seen = r.seen || {};
  r.items = r.items || {}; r.off = r.off || {}; r.first = r.first || {};
  /* الإشعارات المحفوظة بتتبني بنص اللغة اللي كانت شغالة وقت إنشائها؛ لو المستخدم غيّر اللغة نعيد بناءها باللغة الجديدة */
  const lg = gmEn() ? 'en' : 'ar';
  if(r.lang !== lg){ r.items = {}; r.seen = {}; r.lang = lg; try { saveExt(r); } catch(e){} }
  return r;
}
function nbSave(){ try { if(NB.rec) saveExt(NB.rec); } catch(e){} }
function nbProfileCountry(){ return (data.profile && data.profile.country) || ''; }
/* اسم الدولة بالإنجليزي في الإشعارات وقت الواجهة إنجليزي (القاموس هو اللي بيترجم أسماء الدول) */
function nbCountryName(c){ try { return (gmEn() && window.GM_tr) ? window.GM_tr(c) : c; } catch(e){ return c; } }
/* وقت النشر هو اللي يحدد إن الإعلان جديد: imported_jobs بتتحدث fetched_at مع كل سحب، فلو حسبناها تبقى كل الوظائف "جديدة" كل 6 ساعات */
function nbTsOf(x){
  if(!x) return 0;
  const v = (x.createdAt != null ? x.createdAt : x.fetchedAt);
  return typeof v === 'number' ? v : (Date.parse(v || '') || 0);
}
function nbMerge(shared, local){
  const seen = {}, out = [];
  (shared || []).concat(local || []).forEach(function(x){ if(x && x.id && !seen[x.id]){ seen[x.id] = 1; out.push(x); } });
  return out;
}
function nbShared(kind){
  try { return (window.EXT && EXT.sb && EXT.sb.slList) ? EXT.sb.slList(kind) : null; } catch(e){ return null; }
}
function nbHit(hay, toks){
  for(let i = 0; i < toks.length; i++){
    const g = toks[i]; let ok = false;
    for(let j = 0; j < g.length; j++){ if(g[j] && hay.indexOf(g[j]) !== -1){ ok = true; break; } }
    if(!ok) return false;
  }
  return true;
}
function nbHash(str){
  let h = 5381;
  for(let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
function nbDismissed(x){
  const d = nbRec().dis[x.id];
  if(!d) return false;
  if(x.sig && d.sig && d.sig !== x.sig) return false;
  return true;
}

/* ---------- 1) عناصر بتتحسب من بيانات موجودة على الجهاز ---------- */
function nbDocs(){
  const out = [];
  try {
    (X.docs || []).forEach(function(d){
      const i = docInfo(d);
      if(isNaN(i.n) || i.n > 30) return;
      out.push({id:'doc-' + d.id + '-' + (d.expiry || ''), kind:'doc', at:Date.now(),
        title:T2((d.name || d.type || 'مستند') + ' — ' + (i.n < 0 ? 'منتهي' : i.label), (d.name || d.type || 'Document') + ' — ' + (i.n < 0 ? 'Expired' : i.labelEn)),
        text:(i.text ? T2(i.text, i.textEn) : '') + (d.type ? ' · ' + d.type : '') + (d.expiry ? T2(' · ينتهي ', ' · expires ') + fmtDate(d.expiry) : ''),
        view:'docs'});
    });
  } catch(e){}
  return out;
}
function nbIv(){
  const out = [];
  try {
    if(SH.session && AP.data) AP.data.forEach(function(a){
      if(!a || a.status !== 'interview' || !a.interview_at) return;
      const ms = Date.parse(a.interview_at) - Date.now();
      if(!(ms > 0 && ms < 7 * 864e5)) return;
      out.push({id:'iv-' + a.id + '-' + a.interview_at, kind:'iv', at:Date.now(),
        title:T2('مقابلة: ', 'Interview: ') + a.title + (a.company ? ' — ' + a.company : ''),
        text:apFmtDT(a.interview_at), view:'apps'});
    });
  } catch(e){}
  return out;
}
function nbF30(){
  const out = [];
  try {
    const c = nbProfileCountry();
    if(!c || !F30_DATA[c]) return out;
    const dm = (F30.rec && F30.rec.done && F30.rec.done[c]) || {};
    const rem = F30_STEPS.filter(function(s){ return !dm[s[0]]; });
    if(!rem.length) return out;
    const doneN = F30_STEPS.length - rem.length;
    out.push({id:'f30-' + c, kind:'f30', sig:rem.map(function(s){ return s[0]; }).join(','), at:Date.now(),
      title:T2('أول 30 يوم في ' + c + ' — فاضل ' + rem.length + (rem.length === 1 ? ' خطوة' : ' خطوات'),
        'First 30 days in ' + nbCountryName(c) + ' — ' + rem.length + (rem.length === 1 ? ' step left' : ' steps left')),
      text:(doneN ? T2('خلصت ' + doneN + '. ', doneN + ' done. ') : '') + T2('لسه: ', 'Left: ') + rem.map(function(s){ return T2(s[1], s[3] || s[1]); }).join(T2('، ', ', ')),
      view:'first30'});
  } catch(e){}
  return out;
}
function nbLists(){
  const out = [];
  try {
    (X.lists || []).forEach(function(l){
      const items = (l && l.items) || [];
      const done = items.filter(function(i){ return i.done; }).length;
      if(!done || done >= items.length) return;
      out.push({id:'ck-' + l.id, kind:'list', sig:done + '/' + items.length, at:Date.now(),
        title:T2('قائمة: ', 'Checklist: ') + (l.title || ''),
        text:T2('خلصت ' + done + ' من ' + items.length + ' — فاضل ' + (items.length - done), done + ' of ' + items.length + ' done — ' + (items.length - done) + ' left'),
        view:'checklists'});
    });
  } catch(e){}
  return out;
}
function nbStored(){
  const rec = nbRec();
  return Object.keys(rec.items).map(function(k){ return rec.items[k]; });
}

/* ---------- 2) قائمة الإشعارات الظاهرة ---------- */
function nbItems(){
  const rec = nbRec();
  let dirty = false;
  const out = nbDocs().concat(nbIv()).concat(nbF30()).concat(nbLists()).concat(nbStored());
  const seen = {}, res = [];
  out.forEach(function(x){
    if(!x || !x.id || seen[x.id]) return;
    seen[x.id] = 1;
    if(rec.off[x.kind]) return;
    if(nbDismissed(x)) return;
    if(!rec.first[x.id]){ rec.first[x.id] = x.at || Date.now(); dirty = true; }
    x.at = rec.first[x.id];
    res.push(x);
  });
  res.sort(function(a, b){
    const oa = NB_ORDER[a.kind], ob = NB_ORDER[b.kind];
    if(oa !== ob) return oa - ob;
    return (b.at || 0) - (a.at || 0);
  });
  if(dirty) nbSave();
  return res;
}
function nbUnreadCount(){
  const rec = nbRec();
  return nbItems().filter(function(x){ return !rec.read[x.id]; }).length;
}
function nbBadge(){
  const b = document.getElementById('ibxBadge'); if(!b) return;
  let n = 0; try { n = nbUnreadCount(); } catch(e){}
  b.hidden = !n; b.textContent = n > 9 ? '9+' : String(n);
}

/* ---------- 3) متابعة الجديد: وظائف، سكن، وعمليات بحث محفوظة ---------- */
function nbTrack(key, list){
  const rec = nbRec();
  const st = rec.seen[key] || null;
  const now = Date.now(), cut24 = now - 86400000, cut7 = now - 7 * 86400000;
  const fresh = [], ids = {};
  if(!st){
    /* أول مرة: اللي نزل في آخر 24 ساعة بس يُعد جديد، زي عدّاد الوظايف الحالي في التطبيق */
    list.forEach(function(x){ if(x.ts >= cut24) fresh.push(x); });
  } else {
    const old = st.ids || {};
    list.forEach(function(x){ if(!old[x.id]) fresh.push(x); });
    Object.keys(old).forEach(function(id){ if(old[id] >= cut7) ids[id] = old[id]; });
  }
  list.forEach(function(x){ ids[x.id] = x.ts; });
  const keys = Object.keys(ids);
  if(keys.length > 3000){
    keys.sort(function(a, b){ return ids[b] - ids[a]; });
    const cut = {};
    keys.slice(0, 3000).forEach(function(id){ cut[id] = ids[id]; });
    rec.seen[key] = {ids:cut, at:now};
  } else {
    rec.seen[key] = {ids:ids, at:now};
  }
  return {fresh:fresh, first:!st};
}
function nbPl(n, one, two, few, many){
  if(n === 1) return one;
  if(n === 2) return two;
  if(n >= 3 && n <= 10) return n + ' ' + few;
  return n + ' ' + many;
}
function nbSummary(kind, key, tr, meta){
  const fresh = tr.fresh;
  if(!fresh.length) return false;
  const rec = nbRec();
  const id = kind + '-' + key;
  const newest = fresh.slice().sort(function(a, b){ return b.ts - a.ts; })[0];
  const sig = fresh.length + '|' + ((newest && newest.id) || '');
  const cur = rec.items[id];
  if(cur && cur.sig === sig) return false;
  /* لو لسه مقراها بنجمع الجديد فوق القديم، ولو قريتها يبدأ العد من جديد */
  const prev = (cur && !rec.dis[id] && !rec.read[id]) ? (cur.count || 0) : 0;
  const count = prev + fresh.length;
  rec.items[id] = {id:id, kind:kind, sig:sig, count:count, at:Date.now(),
    title:meta.title(count, fresh, newest, tr.first), text:meta.text(count, fresh, newest, tr.first),
    view:meta.view, adv:meta.adv || null};
  delete rec.read[id]; delete rec.dis[id]; delete rec.first[id];
  return true;
}
const NBI = {sig:'', items:null};
function nbMatchIndex(){
  const j = nbShared('jobs'), h = nbShared('housing');
  const sig = [j ? j.length : -1, h ? h.length : -1, (j && j[0] ? j[0].id : ''), (h && h[0] ? h[0].id : '')].join('|');
  if(NBI.items && NBI.sig === sig) return NBI.items;
  const out = [];
  nbMerge(j, data.jobs).forEach(function(x){
    if(!x || x.mine) return;
    const hay = [x.title, x.company, x.field, x.type, x.description, x.country, x.city].filter(Boolean).join(' ');
    out.push({id:x.id, type:'job', ts:nbTsOf(x), country:x.country || '', city:x.city || '',
      title:x.title || '', sub:[x.company, x.city].filter(Boolean).join(' · '), _h:normAr(hay)});
  });
  nbMerge(h, data.housing).forEach(function(x){
    if(!x || x.mine) return;
    const hay = [x.title, x.kind, x.description, x.price, x.country, x.city].filter(Boolean).join(' ');
    out.push({id:x.id, type:'housing', ts:nbTsOf(x), country:x.country || '', city:x.city || '',
      title:x.title || '', sub:[x.kind, x.city, x.price].filter(Boolean).join(' · '), _h:normAr(hay)});
  });
  NBI.sig = sig; NBI.items = out;
  return out;
}
function nbSsScopeAllows(scope){ return !scope || scope === 'all' || scope === 'job' || scope === 'housing'; }
function nbSsLabel(s){
  const parts = [];
  if(s.q) parts.push(s.q);
  if(s.scope && s.scope !== 'all'){ try { parts.push(gsScopeLabel(s.scope)); } catch(e){} }
  if(s.country) parts.push(s.country);
  if(s.city) parts.push(s.city);
  return parts.join(' · ') || T2('بحث محفوظ', 'saved search');
}
function nbSsKey(s){ return nbHash([s.q || '', s.scope || 'all', s.country || '', s.city || ''].join('~')); }
function nbSavedSearches(){
  const rec = nbRec();
  let changed = false;
  const valid = {};
  const list = advLS('gm_ss');
  if(list.length && !nbJobsReady() && !nbHousingReady()) return false;
  if(list.length){
    const idx = nbMatchIndex();
    list.forEach(function(s){
      if(!nbSsScopeAllows(s.scope)) return;
      const toks = gsTokens(s.q || '');
      const country = normAr(s.country || ''), city = normAr(s.city || '');
      /* المدينة بتتكتب عربي والإعلانات المستوردة بالإنجليزي، فبنستخدم قاموس أسماء المدن */
      const cityAlts = city ? [city].concat((window.QT && QT[city]) || []) : [];
      if(!toks.length && !country && !city) return;
      const key = nbSsKey(s);
      valid['ss-' + key] = 1;
      const types = (s.scope === 'job') ? {job:1} : (s.scope === 'housing' ? {housing:1} : {job:1, housing:1});
      const hits = [];
      idx.forEach(function(x){
        if(!types[x.type]) return;
        if(country && normAr(x.country) !== country) return;
        if(cityAlts.length && !cityAlts.some(function(a){ return a && normAr(x.city).indexOf(a) !== -1; })) return;
        if(toks.length && !nbHit(x._h, toks)) return;
        hits.push({id:x.id, ts:x.ts, it:x});
      });
      if(nbSummary('ss', key, nbTrack('ss|' + key, hits), {
        title:function(n){ return T2('بحثك المحفوظ «' + nbSsLabel(s) + '» فيه ' + nbPl(n, 'نتيجة جديدة', 'نتيجتان جديدتان', 'نتائج جديدة', 'نتيجة جديدة'),
          'Your saved search "' + nbSsLabel(s) + '" has ' + (n === 1 ? '1 new result' : n + ' new results')); },
        text:function(n, f, newest, first){ return T2('أحدثها: ', 'Latest: ') + ((newest.it.title || '') + (newest.it.sub ? ' — ' + newest.it.sub : '')) + (first ? T2(' · من آخر 24 ساعة', ' · from the last 24 hours') : ''); },
        view:'search',
        adv:{q:s.q || '', scope:s.scope || 'all', country:s.country || '', city:s.city || '', savedOnly:false}
      })) changed = true;
    });
  }
  Object.keys(rec.items).forEach(function(id){
    if(rec.items[id].kind === 'ss' && !valid[id]){ delete rec.items[id]; delete rec.read[id]; delete rec.dis[id]; changed = true; }
  });
  return changed;
}
/* لازم نستنى القوائم المشتركة تخلص تحميل، وإلا نحسب الأساس على قائمة فاضية ونعتبر كل حاجة جديدة */
function nbJobsReady(){ const l = nbShared('jobs'); return l !== null || ((data.jobs || []).length > 0); }
function nbHousingReady(){ const l = nbShared('housing'); return l !== null || ((data.housing || []).length > 0); }
function nbDerive(){
  if(!data.profile) return;
  try { if(EXT.sb && EXT.sb.SL && (EXT.sb.SL.jobsLoading || EXT.sb.SL.housingLoading)) return; } catch(e){}
  const rec = nbRec();
  const c = nbProfileCountry();
  let changed = false;
  if(c && nbJobsReady()){
    const jobs = nbMerge(nbShared('jobs'), data.jobs)
      .filter(function(j){ return j && j.country === c && !j.mine; })
      .map(function(j){ return {id:j.id, ts:nbTsOf(j), it:j}; });
    if(nbSummary('jobs', c, nbTrack('jobs|' + c, jobs), {
      title:function(n){ return T2(nbPl(n, 'وظيفة جديدة', 'وظيفتان جديدتان', 'وظائف جديدة', 'وظيفة جديدة') + ' في ' + c,
        (n === 1 ? '1 new job in ' : n + ' new jobs in ') + nbCountryName(c)); },
      text:function(n, f, newest, first){ return T2('أحدثها: ', 'Latest: ') + ((newest.it.title || '') + (newest.it.company ? ' — ' + newest.it.company : '') + (newest.it.city ? ' · ' + newest.it.city : '')) + (first ? T2(' · نزلت في آخر 24 ساعة', ' · posted in the last 24 hours') : ''); },
      view:'jobs'
    })) changed = true;
  }
  if(c && nbHousingReady()){
    const hou = nbMerge(nbShared('housing'), data.housing)
      .filter(function(h){ return h && h.country === c && !h.mine; })
      .map(function(h){ return {id:h.id, ts:nbTsOf(h), it:h}; });
    if(nbSummary('housing', c, nbTrack('housing|' + c, hou), {
      title:function(n){ return T2(nbPl(n, 'إعلان سكن جديد', 'إعلانان للسكن', 'إعلانات سكن جديدة', 'إعلان سكن جديد') + ' في ' + c,
        (n === 1 ? '1 new housing listing in ' : n + ' new housing listings in ') + nbCountryName(c)); },
      text:function(n, f, newest, first){ return T2('أحدثها: ', 'Latest: ') + ((newest.it.title || '') + (newest.it.city ? ' · ' + newest.it.city : '') + (newest.it.price ? ' · ' + newest.it.price : '')) + (first ? T2(' · نُشرت في آخر 24 ساعة', ' · published in the last 24 hours') : ''); },
      view:'housing'
    })) changed = true;
  }
  if(nbSavedSearches()) changed = true;
  /* تنضيف السجلات القديمة */
  const cut = Date.now() - 90 * 86400000;
  ['read','dis','first'].forEach(function(k){
    Object.keys(rec[k] || {}).forEach(function(id){
      const v = rec[k][id];
      const ts = (typeof v === 'number') ? v : ((v && v.at) || 0);
      if(ts && ts < cut){ delete rec[k][id]; changed = true; }
    });
  });
  if(changed) nbSave();
  NB.sig = nbSig(); NB.last = Date.now();
}
function nbSig(){
  const j = nbShared('jobs'), h = nbShared('housing');
  const ss = advLS('gm_ss').map(function(x){ return nbSsKey(x); }).join(',');
  return [nbProfileCountry(), j ? j.length : -1, h ? h.length : -1,
    (j && j[0] ? j[0].id : ''), (h && h[0] ? h[0].id : ''), ss].join('#');
}
function nbMaybeDerive(force){
  if(!data.profile) return;
  if(!force && nbSig() === NB.sig && (Date.now() - NB.last) < 120000) return;
  try { nbDerive(); } catch(e){ console.warn('notif derive', e); }
}
function nbSchedule(ms){
  if(NB.t) return;
  NB.t = setTimeout(function(){
    NB.t = null;
    try { nbMaybeDerive(); nbBadge(); } catch(e){}
  }, ms || 2000);
}

/* ---------- 4) الشاشة ---------- */
EXT.views.inbox = function(){
  try { nbMaybeDerive(); } catch(e){}
  const rec = nbRec();
  const all = nbItems();
  const unread = all.filter(function(x){ return !rec.read[x.id]; });
  const filt = state.nbFilter || 'all';
  const list = filt === 'unread' ? unread : all;
  let h = '<div class="container nb-page"><h1>' + ic('bell', 'ic-h') + T2('الإشعارات', 'Notifications') + '</h1>';
  h += '<p class="muted small" style="margin:-6px 0 12px">' + T2('من بياناتك أنت: مستنداتك، وظائف وسكن جديد، وعمليات بحثك المحفوظة.', 'From your own data: documents, new jobs and housing, and your saved searches.') + '</p>';
  if(all.length){
    h += '<div class="nb-bar">'
      + (unread.length ? '<button class="btn btn-primary btn-sm" type="button" data-action="x_nbAll">' + T2('تعليم الكل كمقروء', 'Mark all read') + '</button>' : '')
      + '<button class="btn btn-ghost btn-sm" type="button" data-action="x_nbClear">' + T2('مسح الكل', 'Clear all') + '</button>'
      + '</div>';
    h += '<div class="chips" style="margin-bottom:12px">'
      + '<button type="button" class="' + (filt === 'all' ? 'active' : '') + '" data-action="x_nbFilter" data-f="all">' + T2('الكل', 'All') + ' (' + all.length + ')</button>'
      + '<button type="button" class="' + (filt === 'unread' ? 'active' : '') + '" data-action="x_nbFilter" data-f="unread">' + T2('غير مقروء', 'Unread') + ' (' + unread.length + ')</button>'
      + '</div>';
  }
  if(!list.length){
    h += '<div class="empty">' + (all.length
      ? T2('مفيش إشعارات غير مقروءة. اضغط "الكل" تشوف الباقي.', 'Nothing unread. Tap All to see the rest.')
      : T2('مفيش إشعارات دلوقتي. هنا هتلاقي: تنبيه قبل انتهاء مستنداتك، وظائف وسكن جديد في دولتك، نتائج جديدة في عمليات البحث اللي حفظتها، وخطوات أول 30 يوم اللي لسه فاضلة.', 'No notifications right now. Here you will find: document expiry reminders, new jobs and housing in your country, new results for your saved searches, and remaining first-30-days steps.')) + '</div>';
  } else {
    h += list.map(function(x){
      const un = !rec.read[x.id];
      return '<div class="card nb-item' + (un ? ' nb-new' : '') + '">'
        + '<button type="button" class="nb-main" data-action="x_nbOpen" data-id="' + escapeHtml(x.id) + '">'
        + '<span class="nb-ico" aria-hidden="true">' + ic(NB_ICON[x.kind] || 'bell') + '</span>'
        + '<span class="nb-txt"><b>' + escapeHtml(x.title) + '</b>'
        + (x.text ? '<span class="small muted">' + escapeHtml(x.text) + '</span>' : '')
        + '<span class="nb-time">' + escapeHtml(timeAgo(x.at)) + (un ? ' · <b class="nb-mark">' + T2('جديد', 'new') + '</b>' : '') + '</span></span></button>'
        + '<button type="button" class="nb-x" data-action="x_nbDel" data-id="' + escapeHtml(x.id) + '" aria-label="' + T2('حذف', 'Delete') + '">×</button>'
        + '</div>';
    }).join('');
  }
  if(!SH.session) h += '<div class="info-box">' + T2('سجّل دخولك عشان تظهر هنا مواعيد مقابلاتك.', 'Sign in to see your interview reminders here.') + '</div>';
  h += '<div class="card nb-set"><b>' + T2('أنواع الإشعارات اللي عايز تشوفها', 'Notification types you want') + '</b><p class="small muted">' + T2('ألغِ النوع اللي مش عايزه وهيختفي من هنا ومن العدّاد.', 'Untick a type to hide it here and in the counter.') + '</p>'
    + NB_KINDS.map(function(k){
        return '<label class="nb-opt"><input type="checkbox" style="width:auto" data-xchange="nbKind" data-k="' + k[0] + '"' + (rec.off[k[0]] ? '' : ' checked') + '> <span>' + T2(k[1], k[2]) + '</span></label>';
      }).join('')
    + '<p class="small muted" style="margin-bottom:0">' + T2('كل الأنواع دي بتتحسب من بيانات التطبيق نفسه على جهازك، مفيش خدمة مدفوعة ولا إشعارات وهمية.', 'All of these come from the app\'s own data on your device. No paid service, no made-up notifications.') + '</p></div>';
  return h + '</div>';
};
EXT.changes.nbKind = function(el){
  const rec = nbRec();
  const k = el.dataset.k;
  if(el.checked) delete rec.off[k]; else rec.off[k] = 1;
  nbSave(); render(); try { nbBadge(); } catch(e){}
};
EXT.actions.x_nbFilter = function(el){ const d = el.dataset || el; state.nbFilter = d.f === 'unread' ? 'unread' : 'all'; render(); };
EXT.actions.x_nbOpen = function(el){
  const rec = nbRec();
  const id = (el.dataset || el).id;
  const it = nbItems().filter(function(x){ return x.id === id; })[0];
  rec.read[id] = Date.now(); nbSave();
  try { nbBadge(); } catch(e){}
  if(!it){ render(); return; }
  if(it.kind === 'ss' && it.adv){ state.adv = Object.assign({}, it.adv); state.advSort = 'rel'; state.gsMore = {}; navigate('search'); return; }
  if(it.kind === 'jobs'){ state.jobFilter = Object.assign({}, state.jobFilter || {}, {q:'', country:nbProfileCountry(), city:''}); state.jobLimit = 40; navigate('jobs'); return; }
  if(it.kind === 'housing'){ state.housingFilter = Object.assign({}, state.housingFilter || {}, {q:'', country:nbProfileCountry(), city:''}); navigate('housing'); return; }
  if(it.kind === 'f30'){ state.f30Country = nbProfileCountry(); navigate('first30'); return; }
  navigate(it.view || 'home');
};
EXT.actions.x_nbDel = function(el){
  const rec = nbRec();
  const id = (el.dataset || el).id;
  const it = nbItems().filter(function(x){ return x.id === id; })[0];
  rec.dis[id] = {at:Date.now(), sig:(it && it.sig) || ''};
  delete rec.read[id];
  nbSave(); render(); try { nbBadge(); } catch(e){}
  toast('اتشال من الإشعارات', 'success');
};
EXT.actions.x_nbAll = function(){
  const rec = nbRec();
  nbItems().forEach(function(x){ rec.read[x.id] = Date.now(); });
  nbSave(); render(); try { nbBadge(); } catch(e){}
};
EXT.actions.x_nbClear = function(){
  if(!confirm('مسح كل الإشعارات الظاهرة دلوقتي؟ (هترجع تاني لو نزل جديد)')) return;
  const rec = nbRec();
  nbItems().forEach(function(x){ rec.dis[x.id] = {at:Date.now(), sig:x.sig || ''}; delete rec.read[x.id]; });
  nbSave(); render(); try { nbBadge(); } catch(e){}
  toast('اتمسحت الإشعارات', 'success');
};
EXT.changes.f30Done = async function(el){
  const c = el.dataset.c, k = el.dataset.k;
  F30.rec = F30.rec || {id:'f30', done:{}};
  F30.rec.done = F30.rec.done || {};
  const d = F30.rec.done[c] = F30.rec.done[c] || {};
  if(el.checked) d[k] = Date.now(); else delete d[k];
  try { await saveExt(F30.rec); } catch(e){}
  render();
  try { nbMaybeDerive(true); nbBadge(); } catch(e){}
};

/* ---------- 5) التوصيل ---------- */
if(EXT.moreViews.indexOf('inbox') === -1) EXT.moreViews.push('inbox');
(function(){
  const st = document.createElement('style');
  st.textContent = '.nb-item{display:flex;gap:8px;align-items:flex-start;padding:12px 12px 12px 10px;border-inline-start:4px solid transparent}'
    + '.nb-item.nb-new{border-inline-start-color:var(--primary)}'
    + '.nb-main{flex:1;min-width:0;display:flex;gap:10px;align-items:flex-start;text-align:start;background:none;border:0;color:inherit;font:inherit;padding:0;cursor:pointer}'
    + '.nb-ico{flex:none;display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:11px;background:var(--primary-soft);color:var(--primary)}'
    + '.nb-ico .ic{width:19px;height:19px}'
    + '.nb-txt{display:flex;flex-direction:column;gap:3px;min-width:0}'
    + '.nb-txt > b{font-size:14.5px;font-weight:800;line-height:1.5}'
    + '.nb-mark{color:var(--primary);font-weight:800}'
    + '.nb-txt .small{line-height:1.6;word-break:break-word}'
    + '.nb-time{font-size:11.5px;color:var(--muted)}'
    + '.nb-x{border:0;background:transparent;color:var(--muted);font-size:19px;line-height:1;padding:2px 6px;cursor:pointer;border-radius:8px;flex:none}'
    + '.nb-x:hover{background:var(--soft)}'
    + '.nb-bar{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}'
    + '.nb-opt{display:flex;gap:8px;align-items:center;margin-top:10px;font-size:14px}'
    + '.f30-chk{display:flex;gap:8px;align-items:center;margin-top:10px;font-size:13.5px;font-weight:700}'
    + '.f30-done{opacity:.72}';
  document.head.appendChild(st);
})();
(function(){
  const prev = EXT.load;
  EXT.load = async function(){
    try { await prev.apply(this, arguments); } catch(e){ console.warn(e); }
    await nbLoad();
  };
  const badge = window.jaUpdateBadge;
  if(badge) window.jaUpdateBadge = function(){
    const r = badge.apply(this, arguments);
    try { nbBadge(); nbSchedule(2500); } catch(e){}
    return r;
  };
  const ssave = window.advSaveCurrent;
  if(ssave) window.advSaveCurrent = function(){
    const r = ssave.apply(this, arguments);
    try { setTimeout(function(){ nbMaybeDerive(true); nbBadge(); }, 200); } catch(e){}
    return r;
  };
  /* واجهة صغيرة للاختبار الآلي (مش مستخدمة في الواجهة) */
  window.GM_NB = {items:nbItems, derive:nbDerive, badge:nbBadge, unread:nbUnreadCount, rec:nbRec, sig:nbSig, ap:function(v){ if(arguments.length) AP.data = v; return AP.data; }};
  setTimeout(function(){ try { nbMaybeDerive(); nbBadge(); } catch(e){} }, 6000);
  setInterval(function(){ try { nbMaybeDerive(); nbBadge(); } catch(e){} }, 300000);
  document.addEventListener('visibilitychange', function(){
    if(document.hidden) return;
    try { nbMaybeDerive(); nbBadge(); } catch(e){}
  });
})();

startPrayerTimer();
setInterval(function(){ EXT.checkDocNotifs(); }, 3600000);
document.addEventListener('visibilitychange', function(){ if(!document.hidden) EXT.checkDocNotifs(); });
})();
