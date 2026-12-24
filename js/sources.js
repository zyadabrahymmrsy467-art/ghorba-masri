
/* Real sources: housing portals + live Immolibero (DE) + Expatriates Stack Exchange (CC BY-SA). No stored copies. */
(function(){
var P = function(n,u){ return {n:n,u:u}; };
var BAYUT = {sa:'https://www.bayut.sa',ae:'https://www.bayut.com',qa:'https://www.bayut.qa',bh:'https://www.bayut.bh',om:'https://www.bayut.om',eg:'https://www.bayut.eg'};
var OPEN = P('OpenSooq','https://www.opensooq.com/ar');
var C = {
 'مصر':{en:'Egypt',tag:'egypt',p:[P('Property Finder','https://www.propertyfinder.eg'),P('Bayut',BAYUT.eg),P('عقار ماب','https://aqarmap.com.eg')]},
 'السعودية':{en:'Saudi Arabia',tag:'saudi-arabia',p:[P('Bayut',BAYUT.sa),P('عقار','https://sa.aqar.fm')]},
 'الإمارات':{en:'United Arab Emirates',tag:'united-arab-emirates',p:[P('Property Finder','https://www.propertyfinder.ae'),P('Bayut',BAYUT.ae),P('Dubizzle','https://dubai.dubizzle.com')]},
 'الكويت':{en:'Kuwait',tag:'kuwait',p:[P('4Sale (Q84Sale)','https://www.q84sale.com'),OPEN]},
 'قطر':{en:'Qatar',tag:'qatar',p:[P('Property Finder','https://www.propertyfinder.qa/en/rent/apartments-for-rent.html'),P('Bayut',BAYUT.qa)]},
 'البحرين':{en:'Bahrain',tag:'bahrain',p:[P('Property Finder','https://www.propertyfinder.bh/en/rent/apartments-for-rent.html'),P('Bayut',BAYUT.bh)]},
 'عمان':{en:'Oman',tag:'oman',p:[P('السوق المفتوح عمان - شقق للإيجار','https://om.opensooq.com/en/property/apartments-for-rent'),P('Bayut',BAYUT.om)]},
 'الأردن':{en:'Jordan',tag:'jordan',p:[P('OpenSooq','https://jo.opensooq.com')]},
 'لبنان':{en:'Lebanon',p:[P('OLX','https://www.olx.com.lb'),P('Dubizzle','https://www.dubizzle.com.lb')]},'سوريا':{en:'Syria',p:[]},'العراق':{en:'Iraq',p:[P('OpenSooq','https://iq.opensooq.com')]},'فلسطين':{en:'Palestine',p:[P('Shobiddak','https://www.shobiddak.com')]},
 'اليمن':{en:'Yemen',p:[]},'السودان':{en:'Sudan',p:[]},'ليبيا':{en:'Libya',p:[P('OpenSooq','https://ly.opensooq.com')]},'تونس':{en:'Tunisia',p:[P('Mubawab','https://www.mubawab.tn'),P('Tayara','https://www.tayara.tn')]},
 'الجزائر':{en:'Algeria',p:[P('Ouedkniss','https://www.ouedkniss.com')]},'المغرب':{en:'Morocco',p:[P('Mubawab','https://www.mubawab.ma'),P('Avito','https://www.avito.ma')]},
 'موريتانيا':{en:'Mauritania',p:[P('Khidme','https://www.khidme.com/categories/4')]},
 'الصومال':{en:'Somalia',p:[P('SomBuyandRent','https://www.sombuyandrent.com/')]},
 'جيبوتي':{en:'Djibouti',p:[P('Dahaboo','https://www.dahaboo.com/location-maisons-appartements-9/?t=1')]},
 'جزر القمر':{en:'Comoros',p:[P('AnkibaMarket','https://ankibamarket.com/immobilier/maisons-appartements-a-louer')]},
 'تركيا':{en:'Turkey',tag:'turkey',p:[P('Sahibinden','https://www.sahibinden.com'),P('Hepsiemlak','https://www.hepsiemlak.com')]},
 'ألمانيا':{en:'Germany',tag:'germany',de:1,p:[P('WG-Gesucht','https://www.wg-gesucht.de'),P('ImmoScout24','https://www.immobilienscout24.de')]},
 'فرنسا':{en:'France',tag:'france',p:[P('SeLoger','https://www.seloger.com'),P('Leboncoin','https://www.leboncoin.fr')]},
 'إيطاليا':{en:'Italy',tag:'italy',p:[P('Immobiliare.it','https://www.immobiliare.it')]},
 'إسبانيا':{en:'Spain',tag:'spain',p:[P('Idealista','https://www.idealista.com')]},
 'البرتغال':{en:'Portugal',tag:'portugal',p:[P('Idealista Portugal','https://www.idealista.pt')]},
 'المملكة المتحدة':{en:'United Kingdom',tag:'united-kingdom',p:[P('Rightmove','https://www.rightmove.co.uk'),P('Zoopla','https://www.zoopla.co.uk'),P('SpareRoom','https://www.spareroom.co.uk')]},
 'أيرلندا':{en:'Ireland',tag:'ireland',p:[P('Daft.ie','https://www.daft.ie')]},
 'هولندا':{en:'Netherlands',tag:'netherlands',p:[P('Funda','https://www.funda.nl'),P('Pararius','https://www.pararius.com')]},
 'بلجيكا':{en:'Belgium',tag:'belgium',p:[P('Immoweb','https://www.immoweb.be')]},
 'سويسرا':{en:'Switzerland',tag:'switzerland',p:[P('Homegate','https://www.homegate.ch')]},
 'النمسا':{en:'Austria',tag:'austria',p:[P('Willhaben','https://www.willhaben.at/iad/immobilien')]},
 'السويد':{en:'Sweden',tag:'sweden',p:[P('Qasa','https://www.qasa.se')]},
 'النرويج':{en:'Norway',tag:'norway',p:[P('Finn.no','https://www.finn.no/realestate')]},
 'الدنمارك':{en:'Denmark',tag:'denmark',p:[P('Boligportal','https://www.boligportal.dk')]},
 'فنلندا':{en:'Finland',tag:'finland',p:[P('Vuokraovi','https://www.vuokraovi.com')]},
 'بولندا':{en:'Poland',tag:'poland',p:[P('Otodom','https://www.otodom.pl')]},
 'التشيك':{en:'Czechia',tag:'czechia',p:[P('Sreality','https://www.sreality.cz/en/search/to-rent/apartments?noredirect=1')]},
 'رومانيا':{en:'Romania',tag:'romania',p:[P('Imobiliare.ro','https://www.imobiliare.ro/inchirieri-apartamente')]},
 'اليونان':{en:'Greece',tag:'greece',p:[P('Xe.gr','https://www.xe.gr/en/property/r/apartment-to-rent')]},
 'روسيا':{en:'Russia',p:[P('Cian','https://www.cian.ru/snyat-kvartiru/')]},
 'أوكرانيا':{en:'Ukraine',p:[P('DIM.RIA','https://dom.ria.com/arenda-kvartir/')]},
 'الولايات المتحدة':{en:'United States',tag:'united-states',p:[P('Zillow','https://www.zillow.com'),P('Apartments.com','https://www.apartments.com')]},
 'كندا':{en:'Canada',tag:'canada',p:[P('Rentals.ca','https://rentals.ca'),P('Kijiji','https://www.kijiji.ca')]},
 'المكسيك':{en:'Mexico',p:[P('Inmuebles24','https://www.inmuebles24.com/departamentos-en-renta.html')]},
 'البرازيل':{en:'Brazil',p:[P('ZAP Imóveis','https://www.zapimoveis.com.br/aluguel/apartamentos/')]},
 'الأرجنتين':{en:'Argentina',p:[P('Zonaprop','https://www.zonaprop.com.ar/departamentos-alquiler.html')]},
 'تشيلي':{en:'Chile',p:[P('Portal Inmobiliario','https://www.portalinmobiliario.com/arriendo/departamento')]},
 'كولومبيا':{en:'Colombia',p:[P('Fincaraíz','https://www.fincaraiz.com.co/arriendo')]},
 'بيرو':{en:'Peru',p:[P('Urbania','https://urbania.pe/alquiler')]},
 'أستراليا':{en:'Australia',tag:'australia',p:[P('realestate.com.au','https://www.realestate.com.au'),P('Domain','https://www.domain.com.au')]},
 'نيوزيلندا':{en:'New Zealand',p:[P('Trade Me Property','https://www.trademe.co.nz/a/property/residential/rent'),P('realestate.co.nz','https://www.realestate.co.nz/residential/rent')]},
 'اليابان':{en:'Japan',tag:'japan',p:[P('SUUMO','https://suumo.jp')]},
 'الصين':{en:'China',p:[P('Lianjia 链家','https://www.lianjia.com/')]},
 'كوريا الجنوبية':{en:'South Korea',p:[P('Zigbang 직방','https://www.zigbang.com/')]},
 'الهند':{en:'India',p:[P('NoBroker','https://www.nobroker.in/'),P('99acres','https://www.99acres.com/')]},
 'باكستان':{en:'Pakistan',p:[P('Zameen.com','https://www.zameen.com/')]},
 'بنغلاديش':{en:'Bangladesh',p:[P('Bproperty','https://www.bproperty.com/')]},
 'إندونيسيا':{en:'Indonesia',p:[P('Rumah123','https://www.rumah123.com/sewa/')]},
 'سنغافورة':{en:'Singapore',tag:'singapore',p:[P('PropertyGuru','https://www.propertyguru.com.sg/property-for-rent')]},
 'ماليزيا':{en:'Malaysia',tag:'malaysia',p:[P('iProperty','https://www.iproperty.com.my')]},
 'تايلاند':{en:'Thailand',p:[P('DDproperty','https://www.ddproperty.com/en/property-for-rent')]},
 'الفلبين':{en:'Philippines',p:[P('Lamudi','https://www.lamudi.com.ph/rent/')]},
 'فيتنام':{en:'Vietnam',p:[P('Batdongsan','https://batdongsan.com.vn/nha-dat-cho-thue')]},
 'جنوب أفريقيا':{en:'South Africa',p:[P('Private Property','https://www.privateproperty.co.za')]},
 'نيجيريا':{en:'Nigeria',p:[P('PropertyPro','https://www.propertypro.ng/property-for-rent')]},
 'كينيا':{en:'Kenya',p:[P('BuyRentKenya','https://www.buyrentkenya.com/flats-apartments-for-rent')]},
 'إثيوبيا':{en:'Ethiopia',p:[P('Jiji','https://www.jiji.com.et/houses-apartments-for-rent')]},
 'غانا':{en:'Ghana',p:[P('Meqasa','https://meqasa.com/property-for-rent-in-ghana')]},
 'تنزانيا':{en:'Tanzania',p:[P('Jiji','https://jiji.co.tz/houses-apartments-for-rent')]},
 'أوغندا':{en:'Uganda',p:[P('Jiji','https://www.jiji.ug/houses-apartments-for-rent')]}
};
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
function dec(s){ var t=document.createElement('textarea'); t.innerHTML=s; return t.value; }
function cur(){ try{ return (typeof data!=='undefined' && data.profile) || {}; }catch(e){ return {}; } }
function cache(k,ttl){ try{ var o=JSON.parse(sessionStorage.getItem(k)); if(o && Date.now()-o.t<ttl) return o.v; }catch(e){} return null; }
function put(k,v){ try{ sessionStorage.setItem(k,JSON.stringify({t:Date.now(),v:v})); }catch(e){} }
var EXTRA = {};
function housingCountry(){ var f=(typeof state!=='undefined' && state.housingFilter)||{}; return f.country || cur().country || ''; }
/* Italian city pages on the two portals, each checked to open that city's rental search rather than a homepage */
var IT_CITIES = [['ميلانو','milano'],['روما','roma'],['تورينو','torino'],['بولونيا','bologna'],['فلورنسا','firenze'],['نابولي','napoli'],['بريشيا','brescia'],['بادوفا','padova'],['فيرونا','verona'],['جنوة','genova'],['مودينا','modena'],['ريدجو إميليا','reggio-emilia']];
function itUrl(slug, site){
  return site === 'idealista'
    ? 'https://www.idealista.it/affitto-case/' + slug + '-' + slug + '/'
    : 'https://www.immobiliare.it/affitto-case/' + slug + '/';
}
function itCityBlock(){
  return '<div class="card"><h3 style="margin-top:0">' + T3('بحث مباشر في المدن الإيطالية','Direct search in Italian cities') + '</h3>'
    + '<p class="muted small">' + T3('اختار المدينة، واللينك يفتح على إيجار المدينة نفسها عند الموقع، مش الصفحة الرئيسية.', 'Pick a city and the link opens that city\'s rentals on the site itself, not its homepage.') + '</p>'
    + '<select id="itCityPick">' + IT_CITIES.map(function(x, i){ return '<option value="' + x[1] + '"' + (i === 0 ? ' selected' : '') + '>' + esc(x[0]) + '</option>'; }).join('') + '</select>'
    + '<div class="row" style="margin-top:8px">'
    + '<a class="btn btn-primary btn-sm" id="itLinkImm" href="' + itUrl('milano') + '" target="_blank" rel="noopener noreferrer">Immobiliare.it ↗</a>'
    + '<a class="btn btn-ghost btn-sm" id="itLinkIde" href="' + itUrl('milano', 'idealista') + '" target="_blank" rel="noopener noreferrer">Idealista ↗</a>'
    + '</div></div>';
}
function postCardHtml(){
  var lines = [
    T3('المدينة والمنطقة','the city and the area'),
    T3('الإيجار في الشهر وبأي عملة','the rent per month and the currency'),
    T3('عدد الأوض ومساحة المكان','how many rooms and the size'),
    T3('مفروشة ولا لأ، ومعاك مين في الشقة','furnished or not, and who else lives there'),
    T3('ميعاد الاستلام، وطريقة تواصل (واتساب أو تليفون)','when it is free, and how to reach you (WhatsApp or phone)')
  ];
  return '<div class="card" style="border:2px solid var(--accent,#0f766e)">'
    + '<h3 style="margin-top:0">' + T3('عندك أوضة أو شقة للإيجار في إيطاليا؟','Got a room or flat to rent in Italy?') + '</h3>'
    + '<p style="margin:4px 0 8px">' + T3('انشرها هنا، والمصريين في إيطاليا هما اللي هيشوفوها. اكتب:','Post it here and Egyptians in Italy will see it. Write:') + '</p>'
    + '<ul style="margin:0 0 10px;padding-inline-start:18px">' + lines.map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ul>'
    + '<button type="button" class="btn btn-primary" data-action="openAddHousing">' + T3('انشر إعلانك','Post your listing') + '</button>'
    + '<p class="muted small" style="margin:8px 0 0">' + T3('الإعلان بيظهر باسمك لكل مستخدمي التطبيق، وتقدر تحذفه في أي وقت. أي إعلان يتبلّغ عنه 5 أشخاص بيختفي.','Your listing shows with your name to all app users, and you can delete it any time. A listing reported by 5 people is hidden.') + '</p>'
    + '</div>';
}
document.addEventListener('change', function(e){
  if(!e.target || e.target.id !== 'itCityPick') return;
  var s = e.target.value, a = document.getElementById('itLinkImm'), b = document.getElementById('itLinkIde');
  if(a) a.href = itUrl(s);
  if(b) b.href = itUrl(s, 'idealista');
});

function housingCity(){ var f=(typeof state!=='undefined' && state.housingFilter)||{}; if(f.city) return f.city; if(f.country) return ''; return ''; }

function housingBlock(){
  var c = housingCountry(), city = housingCity(), info = C[c];
  var h = '<div class="section-header"><h2>مصادر سكن حقيقية' + (c?' في '+esc(c):'') + '</h2></div>';
  var hasLive = !!(info && info.de);
  h += '<div class="demo-banner">' + T3(
    hasLive
      ? 'هذه روابط لمواقع عقارية معروفة، والإعلانات تظهر عندهم مباشرة. التطبيق لا ينسخ إعلاناتهم ولا يعدّلها، وتفاصيل الأسعار والتوفر تأكدها من الموقع نفسه.'
      : 'لا توجد عندي إعلانات سكن حية لهذه الدولة، فما هنا روابط لمواقع عقارية معروفة وليست إعلانات داخل التطبيق. الإعلانات تظهر عندهم مباشرة، والتطبيق لا ينسخها ولا يعدّلها.',
    hasLive
      ? 'These are links to known property sites, and the listings appear on those sites directly. The app does not copy or edit their listings; check prices and availability on the site itself.'
      : 'I have no live housing listings for this country, so what is here is links to known property sites, not listings inside the app. The listings appear on those sites directly, and the app does not copy or edit them.'
  ) + '</div>';
  if(info && info.de){ h += '<div id="deLive"><div class="empty">جارٍ جلب إعلانات الإيجار الحية من Immolibero...</div></div>'; setTimeout(loadDE,0); }
  if(c === 'إيطاليا') h += itCityBlock();
  var links = (info && info.p) ? info.p.slice() : [];
  var q = encodeURIComponent('شقق للإيجار ' + (city?city+' ':'') + c);
  h += '<div class="card">';
  if(links.length){ h += links.map(function(l){ return '<p style="margin:6px 0"><a href="'+esc(l.u)+'" target="_blank" rel="noopener noreferrer">'+esc(l.n)+' ↗</a></p>'; }).join(''); }
  else { h += '<p class="muted small">لا أعرف موقعًا عقاريًا موثوقًا ومؤكدًا لهذه الدولة، فأضع لك بحثًا عامًا بدلًا من اختراع مصدر.</p>'; }
  h += '<p style="margin:6px 0"><a href="https://www.google.com/search?q='+q+'" target="_blank" rel="noopener noreferrer">بحث عام عن سكن'+(city?' في '+esc(city):'')+' ↗</a></p></div>';
  return h;
}
function T3(a,e){ try { return localStorage.getItem('gm_lang') === 'en' ? e : a; } catch(x){ return a; } }
/* Only places someone could live. Immobiliero's rent feed also carries parking bays, garages, storage
   rooms, offices, surgeries and workshops. The category whitelist does the work; the title check drops
   anything that reads as a garage or business premises and says nothing about living in it, which also
   catches the odd listing filed under a residential category. A flat that comes with a parking spot or a
   cellar stays, because its title still says Wohnung, Haus or Appartement. */
var DE_DWELLING = {apartment:1,house:1,flat:1,room:1,rooms:1,studio:1,loft:1,maisonette:1,shared_room:1,shared_flat:1,duplex:1,penthouse:1,bungalow:1,villa:1,terraced_house:1,detached_house:1,semi_detached_house:1,granny_flat:1};
var DE_NOT_HOME = /(stellplatz|parkplatz|parken\b|tiefgarage|garage|carport|lagerraum|lagerhalle|büro|buero|praxis|schulungsraum|gewerbe|produktionshalle|werkstatt|halle\b|grundstück|grundstueck|acker|wiese|container|abstellraum|abstellplatz|kellerraum)/i;
var DE_IS_HOME = /(wohnung|whg|appartement|apartment|zimmer|haus|dachgeschoss|maisonette|möbliert|mobliert|wohnen|studio|loft|einliegerwohnung)/i;
function deIsDwelling(l){
  var c = String((l && l.property_category) || '').toLowerCase();
  if(c && !DE_DWELLING[c]) return false;
  var t = String((l && l.title) || '');
  if(DE_NOT_HOME.test(t) && !DE_IS_HOME.test(t)) return false;
  return true;
}
function loadDE(){
  var box = document.getElementById('deLive'); if(!box) return;
  var city = housingCity();
  /* The API caps per_page at 12 whatever you ask for, and that page holds parking bays and business
     premises too, so one page leaves barely a handful of homes. Read three pages, then filter, then show
     the newest 20 that are actually places to live. */
  var BASE = 'https://www.immolibero.com/api/v1/listings?marketing_type=rent&sort=newest&per_page=12' + (city?'&q='+encodeURIComponent(city):'');
  var PAGES = 3, WANT = 20;
  var ck = 'de:'+BASE+':p'+PAGES, hit = cache(ck, 900000);
  function show(items,total,note){
    var b = document.getElementById('deLive'); if(!b) return;
    items = items.filter(deIsDwelling);
    if(items.length > WANT) items = items.slice(0, WANT);
    try { var hf = (state.housingFilter || {}), mp = parseFloat(hf.maxPrice);
      if(isFinite(mp) && mp > 0){
        if(hf.currency && hf.currency !== 'EUR'){ b.innerHTML = '<div class="empty">' + T3('هذا المصدر بسعر اليورو فقط، فاختر اليورو أو امسح حد السعر لرؤية إعلاناته.', 'This source lists prices in euros only. Choose EUR or clear the price limit to see its listings.') + '</div>'; return; }
        items = items.filter(function(l){ return l.price && !l.price.on_request && l.price.amount_cents != null && l.price.amount_cents / 100 <= mp; });
      } } catch(e){}
    if(!items.length){ b.innerHTML = '<div class="empty">لا توجد إعلانات إيجار حاليًا في Immolibero' + (city?' لمدينة '+esc(city):'') + '. جرّب المواقع بالأسفل.</div>'; return; }
    b.innerHTML = '<div class="section-header"><h3>' + T3('إعلانات إيجار حية في ألمانيا', 'Live rental listings in Germany') + '</h3></div><p class="muted small">' + T3('المصدر: Immolibero (واجهة مفتوحة). أحدث ' + items.length + ' إعلان سكني من ' + total + ' إعلان إيجار عندهم (يشمل المحلات والمكاتب). الصور وبقية التفاصيل في صفحة الإعلان عندهم.', 'Source: Immolibero (open API). Latest ' + items.length + ' residential listings, out of ' + total + ' rentals there (which include shops and offices). Photos and full details are on their listing page.') + '</p>' + (note ? '<p class="muted small">' + note + '</p>' : '') +
      items.map(function(l){
        var pr = l.price && !l.price.on_request && l.price.amount_cents!=null ? '<bdi>' + esc((l.price.amount_cents/100).toLocaleString('en') + ' ' + (l.price.currency||'EUR')) + '</bdi>' + (l.price.unit==='month'?esc(T3(' / شهر',' / month')):'') : esc(T3('السعر عند الطلب','Price on request'));
        var a = l.address||{}; var meta = [a.city,a.district].filter(Boolean).join(' - ');
        var u = String(l.expose_url||''); if(!/^https:\/\//.test(u)) return '';
        return '<div class="card job-card"><div class="job-title"><span data-no-i18n>'+esc(l.title)+'</span> <span class="badge badge-remote">Immolibero</span></div>'+
          '<div class="job-meta">'+(meta?'<span style="margin-inline-end:12px"><bdi>'+esc(meta)+'</bdi></span>':'')+'<span>'+pr+'</span></div>'+
          ((l.rooms||l.living_area_sqm)?'<div class="job-meta">'+(l.rooms?'<span style="margin-inline-end:12px">'+esc(l.rooms)+' '+T3('غرف','rooms')+'</span>':'')+(l.living_area_sqm?'<span>'+esc(l.living_area_sqm)+' '+T3('م²','m²')+'</span>':'')+'</div>':'')+
          '<div class="job-actions"><a class="btn btn-primary btn-sm" href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+T3('فتح الإعلان','Open the listing')+' ↗</a></div></div>';
      }).join('');
  }
  if(hit){ show(hit.items,hit.total); return; }
  var urls = []; for(var pg = 1; pg <= PAGES; pg++) urls.push(BASE + '&page=' + pg);
  Promise.all(urls.map(function(u){
    return fetch(u,{headers:{'Accept':'application/json'}}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).catch(function(){ return null; });
  })).then(function(pages){
    var got = pages.filter(Boolean); if(!got.length) throw 0;
    var seen = {}, items = [];
    got.forEach(function(j){ (j.data||[]).forEach(function(l){ var k = l.id || l.expose_url; if(k && !seen[k]){ seen[k] = 1; items.push(l); } }); });
    if(!items.length) throw 0;
    var v = {items:items, total:(got[0].meta && got[0].meta.total) || items.length};
    put(ck,v); show(v.items,v.total);
  }).catch(function(){
    /* the daily run keeps a copy of the newest listings, so a blocked or offline visit still shows real ones */
    fetch('live/housing.json?h='+Math.floor(Date.now()/3600000),{cache:'no-store'}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){
      if(!j || !j.items || !j.items.length) throw 0;
      var at = Date.parse(j.generated_at) || 0;
      var when = at ? new Date(at).toLocaleDateString() : '';
      show(j.items.map(function(l){
        return {title:l.title, expose_url:l.url, rooms:l.rooms, living_area_sqm:l.area, property_category:l.category,
                address:l.address, price:l.price && {amount_cents:l.price.amount_cents, currency:l.price.currency, unit:l.price.unit, on_request:l.price.on_request}};
      }), j.total_rentals_there || j.items.length, T3('هذه نسخة محفوظة من تشغيل ' + when + '، لأن الاتصال المباشر بـ Immolibero لم ينجح الآن.', 'This is the saved copy from the run on ' + when + ', because the direct Immolibero call did not go through just now.'));
    }).catch(function(){ var b=document.getElementById('deLive'); if(b) b.innerHTML='<div class="empty">تعذّر الاتصال بـ Immolibero الآن. جرّب المواقع بالأسفل.</div>'; });
  });
}

var seCountry = null;
function communityBlock(){
  var c = seCountry || cur().country || 'ألمانيا';
  var opts = Object.keys(C).concat([]).map(function(k){ return '<option value="'+esc(k)+'"'+(k===c?' selected':'')+'>'+esc(k)+'</option>'; }).join('');
  setTimeout(loadSE,0);
  return '<div class="section-header"><h2>أسئلة وأجوبة المغتربين</h2></div>' +
   '<div class="demo-banner">أسئلة حقيقية من مجتمع Expatriates Stack Exchange (بالإنجليزية). المحتوى بترخيص CC BY-SA 4.0 ومملوك لأصحابه، وكل سؤال يفتح في موقع المصدر.</div>' +
   '<label class="field-box" style="display:block"><span class="muted small">الدولة</span><select id="seCountry">'+opts+'</select></label>' +
   '<div id="seList"><div class="empty">جارٍ جلب الأسئلة...</div></div>' +
   '<p class="muted small">المصدر: <a href="https://expatriates.stackexchange.com" target="_blank" rel="noopener noreferrer">Expatriates Stack Exchange</a> | الترخيص: <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a></p>';
}
function loadSE(){
  var box = document.getElementById('seList'); if(!box) return;
  var c = seCountry || cur().country || 'ألمانيا', info = C[c] || {};
  var en = info.en || c;
  var tag = info.tag || en.toLowerCase().replace(/\s+/g,'-');
  var url = 'https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=votes&site=expatriates&pagesize=10&tagged='+encodeURIComponent(tag);
  var hit = cache('se:'+url, 3600000);
  function show(items){
    var b = document.getElementById('seList'); if(!b) return;
    if(!items.length){ b.innerHTML = '<div class="empty">لا توجد أسئلة عن '+esc(c)+' في هذا المصدر حاليًا. <a href="https://expatriates.stackexchange.com/questions" target="_blank" rel="noopener noreferrer">تصفح كل الأسئلة ↗</a></div>'; return; }
    b.innerHTML = items.map(function(q){
      return '<div class="post-card"><div class="post-author"><a href="'+esc(q.link)+'" target="_blank" rel="noopener noreferrer">'+esc(dec(q.title))+' ↗</a></div>' +
       '<div class="post-time">'+esc(q.score)+' تقييم | '+esc(q.answer_count)+' إجابات | بقلم '+esc(dec((q.owner&&q.owner.display_name)||''))+'</div></div>';
    }).join('');
  }
  if(hit){ show(hit); return; }
  fetch(url).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ var it=(j.items||[]).map(function(q){return {title:q.title,link:q.link,score:q.score,answer_count:q.answer_count,owner:{display_name:q.owner&&q.owner.display_name}};}); put('se:'+url,it); show(it); })
  .catch(function(){ var b=document.getElementById('seList'); if(b) b.innerHTML='<div class="empty">تعذّر الاتصال بالمصدر الآن.</div>'; });
}
document.addEventListener('change',function(e){ if(e.target && e.target.id==='seCountry'){ seCountry=e.target.value; var b=document.getElementById('seList'); if(b) b.innerHTML='<div class="empty">جارٍ جلب الأسئلة...</div>'; loadSE(); } });

var rh = window.renderHousing;
function collapseForm(h, name, label){
  var a = h.indexOf('<form class="card" data-form="' + name + '">'); if(a < 0) return h;
  var b = h.indexOf('</form>', a); if(b < 0) return h; b += 7;
  var op = (typeof state!=='undefined' && state._foldOpen && state._foldOpen[name]) ? ' open' : '';
  return h.slice(0,a) + '<details class="x-fold"' + op + '><summary>' + label + '</summary>' + h.slice(a,b) + '</details>' + h.slice(b);
}
function housingAll(){
  var f = (typeof state!=='undefined' && state.housingFilter) || {}, pc = cur().country || '';
  var names = Object.keys(C); if(pc && C[pc]){ names = [pc].concat(names.filter(function(k){ return k !== pc; })); }
  var city = f.city || '';
  var h = '<div class="section-header"><h2>مصادر سكن حقيقية لكل الدول (' + names.length + ')</h2></div>';
  h += '<div class="demo-banner">هذه روابط لمواقع عقارية معروفة، والإعلانات تظهر عندهم مباشرة. التطبيق لا ينسخ إعلاناتهم ولا يعدّلها. اختر دولة من «تصفية وبحث» لتضييق القائمة.</div>';
  names.forEach(function(c){
    var info = C[c], links = info.p || [];
    var q = encodeURIComponent('شقق للإيجار ' + (city ? city + ' ' : '') + c);
    h += '<div class="card"><strong>' + esc(c) + (c === pc ? ' <span class="badge">بلدك الحالي</span>' : '') + '</strong>';
    if(info.de){ h += '<div id="deLive"><div class="empty">جارٍ جلب إعلانات الإيجار الحية من Immolibero...</div></div>'; }
    h += links.map(function(l){ return '<p style="margin:6px 0"><a href="'+esc(l.u)+'" target="_blank" rel="noopener noreferrer">'+esc(l.n)+' ↗</a></p>'; }).join('');
    if(!links.length) h += '<p class="muted small">لا يوجد موقع مؤكد عندي لهذه الدولة، فأضع بحثًا عامًا بدل اختراع مصدر.</p>';
    h += '<p style="margin:6px 0"><a href="https://www.google.com/search?q='+q+'" target="_blank" rel="noopener noreferrer">بحث عام عن سكن في '+esc(c)+' ↗</a></p></div>';
  });
  if(C['ألمانيا'] && C['ألمانيا'].de) setTimeout(loadDE, 0);
  return h;
}
var CUR_CITIES = {
 'السعودية':[['الرياض','Riyadh'],['جدة','Jeddah'],['مكة المكرمة','Mecca'],['المدينة المنورة','Medina'],['الدمام','Dammam'],['الخبر','Khobar']],
 'الإمارات':[['دبي','Dubai'],['أبوظبي','Abu Dhabi'],['الشارقة','Sharjah'],['عجمان','Ajman']],
 'الكويت':[['مدينة الكويت','Kuwait City'],['حولي','Hawalli'],['السالمية','Salmiya']],
 'قطر':[['الدوحة','Doha'],['الوكرة','Al Wakrah'],['الريان','Al Rayyan']],
 'ألمانيا':[['برلين','Berlin'],['ميونخ','Munich'],['هامبورغ','Hamburg'],['فرانكفورت','Frankfurt'],['كولونيا','Cologne'],['دوسلدورف','Düsseldorf'],['شتوتغارت','Stuttgart']],
 'فرنسا':[['باريس','Paris'],['ليون','Lyon'],['مرسيليا','Marseille'],['تولوز','Toulouse']],
 'إيطاليا':[['روما','Rome'],['ميلانو','Milan'],['نابولي','Naples'],['تورينو','Turin']],
 'إسبانيا':[['مدريد','Madrid'],['برشلونة','Barcelona'],['فالنسيا','Valencia'],['إشبيلية','Seville']],
 'هولندا':[['أمستردام','Amsterdam'],['روتردام','Rotterdam'],['لاهاي','The Hague'],['أوتريخت','Utrecht']],
 'النمسا':[['فيينا','Vienna'],['غراتس','Graz'],['سالزبورغ','Salzburg']],
 'السويد':[['ستوكهولم','Stockholm'],['غوتنبرغ','Gothenburg'],['مالمو','Malmö']],
 'المملكة المتحدة':[['لندن','London'],['مانشستر','Manchester'],['برمنغهام','Birmingham'],['إدنبرة','Edinburgh']],
 'الولايات المتحدة':[['نيويورك','New York'],['لوس أنجلوس','Los Angeles'],['شيكاغو','Chicago'],['هيوستن','Houston'],['واشنطن','Washington']],
 'كندا':[['تورونتو','Toronto'],['مونتريال','Montreal'],['فانكوفر','Vancouver'],['كالجاري','Calgary'],['أوتاوا','Ottawa']],
 'أستراليا':[['سيدني','Sydney'],['ملبورن','Melbourne'],['بريزبان','Brisbane'],['بيرث','Perth']],
 'تركيا':[['إسطنبول','Istanbul'],['أنقرة','Ankara'],['إزمير','Izmir']]
};
/* hand-written major cities for every country in the list (Arabic|English) */
(function(){
  var RAW = {
   'مصر':'القاهرة|Cairo,الجيزة|Giza,الإسكندرية|Alexandria,الإسماعيلية|Ismailia,أسوان|Aswan,أسيوط|Asyut,الأقصر|Luxor,البحيرة (دمنهور)|Damanhur,بني سويف|Beni Suef,بورسعيد|Port Said,جنوب سيناء (شرم الشيخ)|Sharm El Sheikh,الدقهلية (المنصورة)|Mansoura,دمياط|Damietta,سوهاج|Sohag,السويس|Suez,الشرقية (الزقازيق)|Zagazig,شمال سيناء (العريش)|Arish,الغربية (طنطا)|Tanta,الفيوم|Fayoum,القليوبية (بنها)|Banha,قنا|Qena,كفر الشيخ|Kafr El Sheikh,مطروح|Marsa Matruh,المنوفية (شبين الكوم)|Shebin El Kom,المنيا|Minya,الوادي الجديد (الخارجة)|Kharga,البحر الأحمر (الغردقة)|Hurghada,6 أكتوبر|6th of October,العاشر من رمضان|10th of Ramadan,القاهرة الجديدة|New Cairo,العاصمة الإدارية|New Administrative Capital,المحلة الكبرى|Mahalla,شبرا الخيمة|Shubra El Kheima',
   'البحرين':'المنامة|Manama,المحرق|Muharraq,الرفاع|Riffa,مدينة عيسى|Isa Town,سترة|Sitra',
   'عمان':'مسقط|Muscat,صلالة|Salalah,صحار|Sohar,نزوى|Nizwa,صور|Sur,السيب|Seeb',
   'الأردن':'عمّان|Amman,إربد|Irbid,الزرقاء|Zarqa,العقبة|Aqaba,السلط|Salt,مادبا|Madaba',
   'لبنان':'بيروت|Beirut,طرابلس|Tripoli,صيدا|Sidon,صور|Tyre,زحلة|Zahle,جونيه|Jounieh',
   'سوريا':'دمشق|Damascus,حلب|Aleppo,حمص|Homs,اللاذقية|Latakia,حماة|Hama,طرطوس|Tartus',
   'العراق':'بغداد|Baghdad,البصرة|Basra,الموصل|Mosul,أربيل|Erbil,النجف|Najaf,كربلاء|Karbala,السليمانية|Sulaymaniyah',
   'فلسطين':'القدس|Jerusalem,رام الله|Ramallah,غزة|Gaza,نابلس|Nablus,الخليل|Hebron,بيت لحم|Bethlehem',
   'اليمن':'صنعاء|Sanaa,عدن|Aden,تعز|Taiz,الحديدة|Hodeidah,المكلا|Mukalla',
   'السودان':'الخرطوم|Khartoum,أم درمان|Omdurman,بورتسودان|Port Sudan,كسلا|Kassala,نيالا|Nyala',
   'ليبيا':'طرابلس|Tripoli,بنغازي|Benghazi,مصراتة|Misrata,سبها|Sabha,طبرق|Tobruk',
   'تونس':'تونس العاصمة|Tunis,صفاقس|Sfax,سوسة|Sousse,القيروان|Kairouan,بنزرت|Bizerte',
   'الجزائر':'الجزائر العاصمة|Algiers,وهران|Oran,قسنطينة|Constantine,عنابة|Annaba,سطيف|Setif',
   'المغرب':'الدار البيضاء|Casablanca,الرباط|Rabat,مراكش|Marrakesh,فاس|Fes,طنجة|Tangier,أكادير|Agadir',
   'موريتانيا':'نواكشوط|Nouakchott,نواذيبو|Nouadhibou,روصو|Rosso,كيهيدي|Kaedi',
   'الصومال':'مقديشو|Mogadishu,هرجيسا|Hargeisa,كيسمايو|Kismayo,بوصاصو|Bosaso',
   'جيبوتي':'جيبوتي|Djibouti,علي صبيح|Ali Sabieh,تاجورة|Tadjoura,أبخ|Obock',
   'جزر القمر':'موروني|Moroni,موتسامودو|Mutsamudu,فومبوني|Fomboni',
   'تركيا':'إسطنبول|Istanbul,أنقرة|Ankara,إزمير|Izmir,بورصة|Bursa,أنطاليا|Antalya,غازي عنتاب|Gaziantep',
   'ألمانيا':'برلين|Berlin,ميونخ|Munich,هامبورغ|Hamburg,فرانكفورت|Frankfurt,كولونيا|Cologne,دوسلدورف|Düsseldorf,شتوتغارت|Stuttgart,لايبزيغ|Leipzig,دريسدن|Dresden,هانوفر|Hanover,نورمبرغ|Nuremberg,بريمن|Bremen,دورتموند|Dortmund,إيسن|Essen',
   'فرنسا':'باريس|Paris,ليون|Lyon,مرسيليا|Marseille,تولوز|Toulouse,نيس|Nice,نانت|Nantes,ستراسبورغ|Strasbourg,بوردو|Bordeaux,ليل|Lille',
   'إيطاليا':'روما|Rome,ميلانو|Milan,نابولي|Naples,تورينو|Turin,بولونيا|Bologna,فلورنسا|Florence,البندقية|Venice,جنوة|Genoa',
   'إسبانيا':'مدريد|Madrid,برشلونة|Barcelona,فالنسيا|Valencia,إشبيلية|Seville,بلباو|Bilbao,ملقة|Malaga,سرقسطة|Zaragoza',
   'البرتغال':'لشبونة|Lisbon,بورتو|Porto,براغا|Braga,فارو|Faro,كويمبرا|Coimbra',
   'المملكة المتحدة':'لندن|London,مانشستر|Manchester,برمنغهام|Birmingham,إدنبرة|Edinburgh,ليفربول|Liverpool,غلاسكو|Glasgow,ليدز|Leeds,بريستول|Bristol,كارديف|Cardiff',
   'أيرلندا':'دبلن|Dublin,كورك|Cork,غالواي|Galway,ليمريك|Limerick',
   'هولندا':'أمستردام|Amsterdam,روتردام|Rotterdam,لاهاي|The Hague,أوتريخت|Utrecht,أيندهوفن|Eindhoven,غرونينغن|Groningen',
   'بلجيكا':'بروكسل|Brussels,أنتويرب|Antwerp,غنت|Ghent,لييج|Liège,بروج|Bruges',
   'سويسرا':'زيورخ|Zurich,جنيف|Geneva,بازل|Basel,برن|Bern,لوزان|Lausanne',
   'النمسا':'فيينا|Vienna,غراتس|Graz,سالزبورغ|Salzburg,لينتس|Linz,إنسبروك|Innsbruck',
   'السويد':'ستوكهولم|Stockholm,غوتنبرغ|Gothenburg,مالمو|Malmö,أوبسالا|Uppsala',
   'النرويج':'أوسلو|Oslo,بيرغن|Bergen,تروندهايم|Trondheim,ستافنغر|Stavanger',
   'الدنمارك':'كوبنهاغن|Copenhagen,آرهوس|Aarhus,أودنسه|Odense,آلبورغ|Aalborg',
   'فنلندا':'هلسنكي|Helsinki,تامبيري|Tampere,توركو|Turku,إسبو|Espoo',
   'بولندا':'وارسو|Warsaw,كراكوف|Krakow,فروتسواف|Wroclaw,غدانسك|Gdansk,بوزنان|Poznan',
   'التشيك':'براغ|Prague,برنو|Brno,أوسترافا|Ostrava,بيلزن|Pilsen',
   'رومانيا':'بوخارست|Bucharest,كلوج نابوكا|Cluj-Napoca,تيميشوارا|Timisoara,ياش|Iasi,كونستانتا|Constanta',
   'اليونان':'أثينا|Athens,سالونيك|Thessaloniki,باتراس|Patras,هيراكليون|Heraklion',
   'روسيا':'موسكو|Moscow,سانت بطرسبورغ|Saint Petersburg,نوفوسيبيرسك|Novosibirsk,قازان|Kazan,يكاترينبورغ|Yekaterinburg',
   'أوكرانيا':'كييف|Kyiv,لفيف|Lviv,أوديسا|Odesa,خاركيف|Kharkiv,دنيبرو|Dnipro',
   'الولايات المتحدة':'نيويورك|New York,لوس أنجلوس|Los Angeles,شيكاغو|Chicago,هيوستن|Houston,واشنطن|Washington,سان فرانسيسكو|San Francisco,ميامي|Miami,بوسطن|Boston,سياتل|Seattle,دالاس|Dallas,أتلانتا|Atlanta,ديترويت|Detroit,فيلادلفيا|Philadelphia',
   'كندا':'تورونتو|Toronto,مونتريال|Montreal,فانكوفر|Vancouver,كالجاري|Calgary,أوتاوا|Ottawa,إدمونتون|Edmonton,وينيبيغ|Winnipeg,مسيساجا|Mississauga',
   'المكسيك':'مكسيكو سيتي|Mexico City,غوادالاخارا|Guadalajara,مونتيري|Monterrey,كانكون|Cancun,بويبلا|Puebla',
   'البرازيل':'ساو باولو|Sao Paulo,ريو دي جانيرو|Rio de Janeiro,برازيليا|Brasilia,سلفادور|Salvador,كوريتيبا|Curitiba',
   'الأرجنتين':'بوينس آيرس|Buenos Aires,قرطبة|Cordoba,روساريو|Rosario,مندوزا|Mendoza',
   'تشيلي':'سانتياغو|Santiago,فالبارايسو|Valparaiso,كونسبسيون|Concepcion,أنتوفاغاستا|Antofagasta',
   'كولومبيا':'بوغوتا|Bogota,ميديين|Medellin,كالي|Cali,بارانكيا|Barranquilla,قرطاجنة|Cartagena',
   'بيرو':'ليما|Lima,أريكويبا|Arequipa,كوسكو|Cusco,تروخيو|Trujillo',
   'أستراليا':'سيدني|Sydney,ملبورن|Melbourne,بريزبان|Brisbane,بيرث|Perth,أديلايد|Adelaide,كانبرا|Canberra,غولد كوست|Gold Coast',
   'نيوزيلندا':'أوكلاند|Auckland,ولينغتون|Wellington,كرايستشيرش|Christchurch,هاميلتون|Hamilton',
   'اليابان':'طوكيو|Tokyo,أوساكا|Osaka,كيوتو|Kyoto,يوكوهاما|Yokohama,ناغويا|Nagoya,فوكوكا|Fukuoka,سابورو|Sapporo',
   'الصين':'بكين|Beijing,شنغهاي|Shanghai,قوانغتشو|Guangzhou,شنتشن|Shenzhen,هونغ كونغ|Hong Kong,تشنغدو|Chengdu,ووهان|Wuhan,هانغتشو|Hangzhou',
   'كوريا الجنوبية':'سيول|Seoul,بوسان|Busan,إنتشون|Incheon,دايغو|Daegu,دايجون|Daejeon',
   'الهند':'نيودلهي|New Delhi,مومباي|Mumbai,بنغالور|Bengaluru,حيدر أباد|Hyderabad,تشيناي|Chennai,كولكاتا|Kolkata,بيون|Pune,أحمد آباد|Ahmedabad',
   'باكستان':'كراتشي|Karachi,لاهور|Lahore,إسلام آباد|Islamabad,روالبندي|Rawalpindi,فيصل آباد|Faisalabad,بيشاور|Peshawar',
   'بنغلاديش':'دكا|Dhaka,شيتاغونغ|Chittagong,خولنا|Khulna,راجشاهي|Rajshahi,سيلهيت|Sylhet',
   'إندونيسيا':'جاكرتا|Jakarta,سورابايا|Surabaya,باندونغ|Bandung,ميدان|Medan,بالي (دنباسار)|Denpasar',
   'ماليزيا':'كوالالمبور|Kuala Lumpur,جورج تاون (بينانغ)|George Town,جوهور بارو|Johor Bahru,بوتراجايا|Putrajaya,كوتشينغ|Kuching',
   'سنغافورة':'سنغافورة|Singapore',
   'تايلاند':'بانكوك|Bangkok,شيانغ ماي|Chiang Mai,بوكيت|Phuket,باتايا|Pattaya,خون كاين|Khon Kaen',
   'الفلبين':'مانيلا|Manila,كويزون سيتي|Quezon City,سيبو|Cebu,دافاو|Davao,ماكاتي|Makati',
   'فيتنام':'هانوي|Hanoi,هوشي منه|Ho Chi Minh City,دا نانغ|Da Nang,هايفونغ|Hai Phong,كان ثو|Can Tho',
   'جنوب أفريقيا':'جوهانسبورغ|Johannesburg,كيب تاون|Cape Town,ديربان|Durban,بريتوريا|Pretoria,بورت إليزابيث|Gqeberha',
   'نيجيريا':'لاغوس|Lagos,أبوجا|Abuja,كانو|Kano,إبادان|Ibadan,بورت هاركورت|Port Harcourt',
   'كينيا':'نيروبي|Nairobi,مومباسا|Mombasa,كيسومو|Kisumu,ناكورو|Nakuru,إلدوريت|Eldoret',
   'إثيوبيا':'أديس أبابا|Addis Ababa,دير داوا|Dire Dawa,بحر دار|Bahir Dar,مقلي|Mekelle,هواسا|Hawassa',
   'غانا':'أكرا|Accra,كوماسي|Kumasi,تاماليه|Tamale,تاكورادي|Takoradi,كيب كوست|Cape Coast',
   'تنزانيا':'دار السلام|Dar es Salaam,دودوما|Dodoma,أروشا|Arusha,موانزا|Mwanza,زنجبار|Zanzibar',
   'أوغندا':'كمبالا|Kampala,إنتيبي|Entebbe,غولو|Gulu,جينجا|Jinja,مبارارا|Mbarara'
  };
  var ADD = {'السعودية':'الطائف|Taif,تبوك|Tabuk,أبها|Abha,بريدة|Buraydah,حائل|Hail,جازان|Jazan,نجران|Najran,الجبيل|Jubail,ينبع|Yanbu',
   'الإمارات':'رأس الخيمة|Ras Al Khaimah,العين|Al Ain,الفجيرة|Fujairah,أم القيوين|Umm Al Quwain',
   'الكويت':'الأحمدي|Ahmadi,الجهراء|Jahra,الفروانية|Farwaniya,الفحيحيل|Fahaheel',
   'قطر':'أم صلال|Umm Salal,الخور|Al Khor,الشمال|Al Shamal,الشحانية|Al Shahaniya'};
  window.CUR_CITIES_EXTRA = {};
  function parse(s){ return s.split(',').map(function(x){ var p = x.split('|'); return [p[0].trim(), (p[1] || p[0]).trim()]; }); }
  Object.keys(RAW).forEach(function(k){ var have = {}; (CUR_CITIES[k] || (CUR_CITIES[k] = [])).forEach(function(p){ have[p[0]] = 1; have[p[1].toLowerCase()] = 1; }); parse(RAW[k]).forEach(function(p){ if(!have[p[0]] && !have[p[1].toLowerCase()]) CUR_CITIES[k].push(p); }); });
  Object.keys(ADD).forEach(function(k){ var have = {}; (CUR_CITIES[k] || (CUR_CITIES[k] = [])).forEach(function(p){ have[p[0]] = 1; }); parse(ADD[k]).forEach(function(p){ if(!have[p[0]]) CUR_CITIES[k].push(p); }); });
})();
var PK = null;
function pkCleanCity(c){ c = String(c||'').replace(/^\d+\s*/, '').split(',')[0].trim(); return c.length > 1 && c.length < 40 ? c : ''; }
function pkCities(fk, country){
  var housing = fk === 'housingFilter', out = [], seen = {};
  (CUR_CITIES[country] || []).forEach(function(p){ var v = housing ? p[0] : p[1]; seen[p[1].toLowerCase()] = 1; seen[p[0]] = 1; out.push({l:p[0] + ' (' + p[1] + ')', v:v}); });
  var cnt = {};
  function add(list){ (list||[]).forEach(function(x){ if(x.country !== country) return; var c = pkCleanCity(x.city); if(!c || seen[c.toLowerCase()] || seen[c] || /remote|home ?office|^(germany|deutschland)$/i.test(c) || c.toLowerCase() === String((C[country]||{}).en||'').toLowerCase() || /^(m[uü]nchen|k[oö]ln|frankfurt am main)$/i.test(c)) return; cnt[c] = (cnt[c]||0) + 1; }); }
  var sb = window.EXT && EXT.sb;
  if(fk !== 'housingFilter') add((sb && sb.slList('jobs') || []).concat(data.jobs || []));
  if(fk !== 'jobFilter') add((sb && sb.slList('housing') || []).concat(data.housing || []));
  Object.keys(cnt).sort(function(a,b){ return cnt[b]-cnt[a] || a.localeCompare(b); }).slice(0, 40).forEach(function(c){ out.push({l:c, v:c}); });
  return out;
}
function pickify(h, fk){
  var f = state[fk] || {}, c = f.country || '', city = f.city || '';
  var lab = function(name, key, val, ph, dis){ return '<label class="field" style="flex:1;min-width:130px"><span>' + name + '</span><input type="hidden" name="' + key + '" value="' + esc(val) + '"><button type="button" class="pk-btn' + (dis ? ' pk-dis' : '') + '" data-action="x_pk" data-k="' + key + '" data-fk="' + fk + '"' + (dis ? ' disabled' : '') + '>' + esc(val || ph) + ' ▾</button></label>'; };
  var reC = /<label class="field"[^>]*><span>الدولة<\/span>[\s\S]*?<\/label>/, reCity = /<label class="field"[^>]*><span>المدينة<\/span>[\s\S]*?<\/label>/;
  if(!reC.test(h) || !reCity.test(h)) return h;
  return h.replace(reC, lab('الدولة', 'country', c, 'أي دولة', false)).replace(reCity, lab('المدينة', 'city', city, c ? 'كل المدن' : 'اختر الدولة أولًا', !c));
}
EXT.actions.x_pk = function(el){
  var fk = el.fk, k = el.k, f = state[fk] || {};
  var opts = k === 'country' ? COUNTRIES.map(function(n){ return {l:n, v:n}; }) : pkCities(fk, f.country);
  PK = {fk:fk, k:k, opts:opts};
  showModal('<h3 style="margin-top:0">' + (k === 'country' ? 'اختر الدولة' : 'اختر المدينة') + '</h3><input id="pkQ" type="search" placeholder="بحث..." autocomplete="off" style="width:100%;margin-bottom:8px"><div id="pkList" style="max-height:55vh;overflow:auto">' + pkListHtml('') + '</div><div class="row" style="margin-top:10px"><button type="button" class="btn btn-ghost" data-action="x_pkClose">إغلاق</button></div>');
};
function pkListHtml(q){
  q = normAr(q.trim()); var o = PK.opts.filter(function(x){ return !q || normAr(x.l).indexOf(q) !== -1; });
  var any = '<button type="button" class="pk-opt" data-action="x_pkSel" data-i="-1">' + (PK.k === 'country' ? 'أي دولة' : 'كل المدن') + '</button>';
  var other = PK.k === 'city' ? '<button type="button" class="pk-opt" data-action="x_pkSel" data-i="-2">مدينة أخرى (اكتب الاسم)</button>' : '';
  return any + o.map(function(x){ return '<button type="button" class="pk-opt" data-action="x_pkSel" data-i="' + PK.opts.indexOf(x) + '">' + esc(x.l) + '</button>'; }).join('') + other + (o.length ? '' : '<p class="muted small">لا توجد نتائج. ' + (PK.k === 'city' ? 'اختر «مدينة أخرى» لكتابة الاسم.' : '') + '</p>');
}
document.addEventListener('input', function(e){ if(e.target && e.target.id === 'pkQ' && PK){ var b = document.getElementById('pkList'); if(b) b.innerHTML = pkListHtml(e.target.value); } });
EXT.actions.x_pkClose = function(){ closeModal(); };
EXT.actions.x_pkSel = function(el){
  if(!PK) return; var i = parseInt(el.i, 10), v = '';
  if(i === -2){ v = (prompt('اكتب اسم المدينة') || '').trim(); if(!v) return; }
  else if(i >= 0 && PK.opts[i]) v = PK.opts[i].v;
  var f = state[PK.fk]; if(!f) return;
  if(PK.k === 'country'){ f.country = v; f.city = ''; } else { f.city = v; }
  state._foldOpen = state._foldOpen || {}; state._foldOpen[PK.fk] = true;
  if(PK.fk === 'jobFilter') state.jobLimit = 40;
  closeModal(); render();
};
(function(){ var st = document.createElement('style'); st.textContent = '.pk-btn{width:100%;text-align:right;padding:12px;border-radius:10px;border:1px solid var(--border,#0002);background:var(--card);color:inherit;font:inherit;min-height:44px}.pk-dis{opacity:.55}.pk-opt{display:block;width:100%;text-align:right;padding:12px;border:0;border-bottom:1px solid #0001;background:transparent;color:inherit;font:inherit;min-height:44px}'; document.head.appendChild(st); })();
window.renderHousing = renderHousing = function(){
  var h = rh(); if(h.indexOf('<h1>') < 0 || h.indexOf('data-form="housingFilter"') < 0) return h;
  var f = (typeof state!=='undefined' && state.housingFilter) || {};
  var j = h.indexOf('</h1>') + 5, r = h.indexOf('<div class="section-header"><h2>النتائج ('), end = h.lastIndexOf('</div>');
  if(r < 0) return h;
  var head = h.slice(0, j), mid = h.slice(j, r), res = h.slice(r, end);
  var fi = mid.indexOf('<form class="card" data-form="housingFilter">'), pre = fi > 0 ? mid.slice(0, fi) : '';
  mid = collapseForm(fi > 0 ? pickify(mid.slice(fi), 'housingFilter') : mid, 'housingFilter', 'تصفية وبحث (الدولة، المدينة، النوع، السعر)') + quickChips('housing', f);
  var hasAds = res.indexOf('class="empty"') < 0;
  res = hasAds ? res.replace('<h2>النتائج (', '<h2>إعلانات الأعضاء (') : '<p class="muted small" style="margin:4px 0 12px">لا توجد إعلانات من أعضاء بعد' + ((f.country||f.city||f.q||f.kind||f.maxPrice) ? ' بهذه التصفية' : '') + '. المصادر الحقيقية بالأسفل، وتقدر تضيف إعلانك من «تصفية وبحث».</p>';
  var blk = f.country ? housingBlock() : housingAll();
  var add = '<div class="row" style="margin:0 0 12px"><button type="button" class="btn btn-ghost btn-sm" data-action="openAddHousing">إضافة إعلان</button></div>';
  /* Italy: a member's own room is the one listing we may show inside the app, so the posting flow comes first */
  if(f.country === 'إيطاليا') return head + pre + postCardHtml() + mid + res + blk + h.slice(end);
  return head + mid + res + add + blk + pre + h.slice(end);
};
var rj = window.renderJobs;
window.renderJobs = renderJobs = function(){ var h = rj(); return collapseForm(pickify(h, 'jobFilter'), 'jobFilter', 'تصفية وبحث في الوظائف'); };
var ras = window.renderAdvSearch;
window.renderAdvSearch = renderAdvSearch = function(){ return pickify(ras(), 'adv'); };
(function(){ var st = document.createElement('style'); st.textContent = '.x-fold{background:var(--card);border-radius:12px;box-shadow:var(--shadow);margin:0 0 14px;padding:0}.x-fold>summary{cursor:pointer;padding:12px 14px;font-weight:700;list-style:none}.x-fold>summary::-webkit-details-marker{display:none}.x-fold>summary::after{content:" ▾";color:var(--text2)}.x-fold[open]>summary::after{content:" ▴"}.x-fold>form.card{box-shadow:none;margin:0}'; document.head.appendChild(st); })();
function wrapCities(){
  if(!(window.EXT && EXT.views && EXT.views.cities) || EXT.views.cities.__w) return;
  var rc = EXT.views.cities;
  EXT.views.cities = function(){ var h = rc.apply(this,arguments); var i = h.lastIndexOf('</div>'); return i>-1 ? h.slice(0,i) + communityBlock() + h.slice(i) : h + communityBlock(); };
  EXT.views.cities.__w = 1;
}
wrapCities();
if(!(EXT.views.cities && EXT.views.cities.__w)) window.addEventListener('load',function(){ wrapCities(); });
/* generic tap-to-pick for every free-text country/city field */
var GPK = null, GSEQ = 0;
(function(){ var st = document.createElement('style'); st.textContent = '.gpk-ov{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:99999;display:flex;align-items:flex-end;justify-content:center}.gpk-sheet{background:var(--card,#fff);color:var(--text,#111);width:100%;max-width:560px;border-radius:16px 16px 0 0;padding:14px;max-height:80vh;display:flex;flex-direction:column;box-sizing:border-box}.gpk-sheet h3{margin:0 0 8px}.gpk-sheet input[type=search]{width:100%;margin-bottom:8px;padding:10px;border-radius:10px;border:1px solid var(--border,#0003);background:var(--bg,transparent);color:inherit;font:inherit;box-sizing:border-box}.gpk-list{overflow:auto;flex:1}'; document.head.appendChild(st); })();
function gpkCountryOpts(){ return COUNTRIES.map(function(n){ return {l:n, v:n}; }); }
function gpkEnhance(){
  var inputs = document.querySelectorAll('input[name=country]:not([type=hidden]),input[name=city]:not([type=hidden])');
  Array.prototype.forEach.call(inputs, function(inp){
    var form = inp.form || inp.closest('form'); if(!form) return;
    var k = inp.name, lab = inp.closest('label');
    if(!lab) return;
    if(k === 'city' && !form.querySelector('[name=country]')) return;
    var gid = 'g' + (++GSEQ), req = inp.required, ph = inp.getAttribute('placeholder') || '';
    var hid = document.createElement('input'); hid.type = 'hidden'; hid.name = k; hid.value = inp.value; hid.setAttribute('data-gid', gid); if(req) hid.setAttribute('data-req', '1');
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'pk-btn'; btn.setAttribute('data-action', 'x_gpk'); btn.setAttribute('data-gid', gid); btn.setAttribute('data-k', k);
    btn.textContent = (inp.value || (k === 'country' ? 'اختر الدولة' : 'اختر المدينة')) + ' ▾';
    inp.parentNode.insertBefore(hid, inp); inp.parentNode.insertBefore(btn, inp); inp.remove();
  });
}
function gpkSchedule(){ if(gpkSchedule.t) return; gpkSchedule.t = requestAnimationFrame(function(){ gpkSchedule.t = 0; try{ gpkEnhance(); }catch(e){} }); }
new MutationObserver(gpkSchedule).observe(document.body, {childList:true, subtree:true});
gpkSchedule();
function gpkList(q){
  q = normAr((q||'').trim());
  var o = GPK.opts.filter(function(x){ return !q || normAr(x.l).indexOf(q) !== -1; });
  var other = GPK.k === 'city' ? '<button type="button" class="pk-opt" data-action="x_gpkSel" data-i="-2">مدينة أخرى (اكتب الاسم)</button>' : '';
  return o.map(function(x){ return '<button type="button" class="pk-opt" data-action="x_gpkSel" data-i="' + GPK.opts.indexOf(x) + '">' + esc(x.l) + '</button>'; }).join('') + other + (o.length ? '' : '<p class="muted small">لا توجد نتائج.</p>');
}
EXT.actions.x_gpk = function(el){
  var hid = document.querySelector('input[data-gid="' + el.gid + '"]'); if(!hid) return;
  var form = hid.form, k = el.k, opts;
  if(k === 'country') opts = gpkCountryOpts();
  else {
    var c = form.querySelector('input[name=country]'); c = c ? c.value : '';
    if(!c){ toast('اختر الدولة أولًا'); return; }
    opts = pkCities('housingFilter', c);
  }
  GPK = {gid:el.gid, k:k, opts:opts, req:hid.getAttribute('data-req') === '1'};
  var ov = document.createElement('div'); ov.className = 'gpk-ov'; ov.id = 'gpkOv';
  ov.innerHTML = '<div class="gpk-bd" data-action="x_gpkBack" style="position:absolute;inset:0"></div><div class="gpk-sheet" style="position:relative"><h3>' + (k === 'country' ? 'اختر الدولة' : 'اختر المدينة') + '</h3><input id="gpkQ" type="search" placeholder="بحث..." autocomplete="off"><div class="gpk-list" id="gpkList">' + gpkList('') + '</div><div class="row" style="margin-top:8px"><button type="button" class="btn btn-ghost" data-action="x_gpkClose">إلغاء</button></div></div>';
  document.body.appendChild(ov);
};
document.addEventListener('input', function(e){ if(e.target && e.target.id === 'gpkQ' && GPK){ var b = document.getElementById('gpkList'); if(b) b.innerHTML = gpkList(e.target.value); } });
EXT.actions.x_gpkClose = function(){ var o = document.getElementById('gpkOv'); if(o) o.remove(); };
EXT.actions.x_gpkBack = function(){ EXT.actions.x_gpkClose(); };
EXT.actions.x_gpkSel = function(el){
  if(!GPK) return; var i = parseInt(el.i, 10), v = '';
  if(i === -2){ v = (prompt('اكتب اسم المدينة') || '').trim(); if(!v) return; }
  else if(i >= 0 && GPK.opts[i]) v = GPK.opts[i].v;
  var hid = document.querySelector('input[data-gid="' + GPK.gid + '"]');
  if(hid){
    hid.value = v;
    var btn = document.querySelector('button[data-gid="' + GPK.gid + '"]');
    if(btn) btn.textContent = (v || (GPK.k === 'country' ? 'اختر الدولة' : 'اختر المدينة')) + ' ▾';
    if(GPK.k === 'country'){
      var ch = hid.form.querySelector('input[name=city]'); if(ch){ ch.value = ''; var cb = hid.form.querySelector('button[data-k=city]'); if(cb) cb.textContent = 'اختر المدينة ▾'; }
    }
  }
  EXT.actions.x_gpkClose();
};
window.addEventListener('submit', function(e){
  var f = e.target; if(!f || !f.querySelectorAll) return;
  var miss = Array.prototype.filter.call(f.querySelectorAll('input[data-req="1"]'), function(h){ return !h.value.trim(); });
  if(miss.length){ e.preventDefault(); e.stopImmediatePropagation(); toast(miss[0].name === 'country' ? 'اختر الدولة' : 'اختر المدينة'); }
}, true);
})();
