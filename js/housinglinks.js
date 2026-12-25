/* Official housing portals for the countries where we do not have a partner feed.
   What this is: links to the city, regional or national housing authority's own site. They open outside the
   app, in the reader's browser. What this is not: a listing. We do not import, copy or re-host anything from
   these sites, and nothing here is shown as an in-app ad. Member posts in the app are separate and stay as
   they are. Germany is not in this list: it already carries real listings.
   Every URL was opened and checked on 2026-12-25; a dead one must be removed, not replaced by a guess. */
(function(){
  var D = {
    'إيطاليا': [
      {u:'https://www.comune.milano.it/servizi/casa', ar:'بلدية ميلانو — خدمات السكن', en:'Milan city — housing services', note_ar:'سكن اجتماعي ومساعدات إيجار', note_en:'Social housing and rent help'},
      {u:'https://www.comune.bologna.it/servizi-informazioni/casa', ar:'بلدية بولونيا — السكن', en:'Bologna city — housing', note_ar:'مكاتب السكن والمساعدات', note_en:'Housing offices and support'}
    ],
    'إسبانيا': [
      {u:'https://www.emvs.es/', ar:'EMVS مدريد — سكن البلدية', en:'EMVS Madrid — municipal housing', note_ar:'إيجار مدعوم وقوائم انتظار', note_en:'Subsidised rent and waiting lists'},
      {u:'https://www.habitatge.barcelona/', ar:'سكن برشلونة — البلدية', en:'Barcelona housing — city council', note_ar:'سجل طالبي السكن المدعوم', note_en:'Register for subsidised housing'}
    ],
    'فرنسا': [
      {u:'https://www.demande-logement-social.gouv.fr/', ar:'طلب سكن اجتماعي — البوابة الوطنية', en:'Social housing application — national portal', note_ar:'الطلب الرسمي، بيطلب titre de séjour', note_en:'The official application; asks for a residence permit'},
      {u:'https://www.actionlogement.fr/', ar:'Action Logement', en:'Action Logement', note_ar:'مساعدة سكن للعاملين', note_en:'Housing help for employees'}
    ],
    'بلجيكا': [
      {u:'https://logement.brussels/', ar:'Brussels Logement — إقليم بروكسل', en:'Brussels Logement — Brussels region', note_ar:'سكن اجتماعي في بروكسل', note_en:'Social housing in Brussels'},
      {u:'https://www.vlaanderen.be/wonen', ar:'فلاندرز — السكن', en:'Flanders — housing', note_ar:'سكن اجتماعي في الإقليم الفلامنكي', note_en:'Social housing in Flanders'}
    ],
    'هولندا': [
      {u:'https://www.woningnet.nl/', ar:'WoningNet — تسجيل السكن الاجتماعي', en:'WoningNet — social housing registration', note_ar:'التسجيل الرسمي، والانتظار سنين', note_en:'The official register; waits run into years'},
      {u:'https://www.huurcommissie.nl/', ar:'Huurcommissie — لجنة الإيجارات', en:'Huurcommissie — rent tribunal', note_ar:'بتفصل في الإيجار الزيادة والخدمات', note_en:'Rules on rent levels and service charges'}
    ]
  };
  function en(){ try { return localStorage.getItem('gm_lang') === 'en'; } catch(e){ return false; } }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  /* the profile may hold the Arabic name or the English one, depending on how it was filled in */
  var ALIAS = {'italy':'إيطاليا','spain':'إسبانيا','france':'فرنسا','belgium':'بلجيكا','netherlands':'هولندا','the netherlands':'هولندا','holland':'هولندا'};
  function norm(s){ return String(s == null ? '' : s).trim().toLowerCase().replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه'); }
  var BYNORM = {};
  for(var k in D) BYNORM[norm(k)] = k;
  function html(country){
    var key = D[country] ? country : (BYNORM[norm(country)] || ALIAS[String(country == null ? '' : country).trim().toLowerCase()] || null);
    var rows = key ? D[key] : null;
    if(!rows || !rows.length) return '';
    var e = en();
    var head = '<div class="section-header" style="margin-top:22px"><h2>'
      + (e ? 'Official housing sources in ' + esc(country) : 'مصادر رسمية للسكن في ' + esc(country)) + '</h2></div>';
    var intro = '<div class="demo-banner" style="border-color:#0ea5e9">'
      + (e ? 'Links to the housing authority&rsquo;s own site. They open outside the app, in your browser. We do not import or copy their listings, and we do not show in-app ads for this country; member posts above are separate.'
           : 'لينكات لمواقع جهات السكن الرسمية. بتفتح خارج التطبيق في المتصفح. إحنا مش بنستورد أو ننقل إعلاناتهم، ومفيش إعلانات جوه التطبيق لهذه الدولة؛ إعلانات الأعضاء فوق منفصلة.')
      + '</div>';
    var cards = rows.map(function(r){
      return '<a class="card" href="' + esc(r.u) + '" target="_blank" rel="noopener noreferrer" style="display:block;text-decoration:none">'
        + '<div style="font-weight:600;margin-bottom:4px">' + esc(e ? r.en : r.ar) + ' ↗</div>'
        + '<div class="small muted" style="margin-bottom:6px">' + esc(e ? r.note_en : r.note_ar) + '</div>'
        + '<div class="small muted">' + (e ? 'Opens outside the app' : 'بيفتح خارج التطبيق') + '</div></a>';
    }).join('');
    var close = '<div class="small muted" style="margin:10px 2px 0">'
      + (e ? 'We hold no rental listings for this country: the sites above are the official source, and member posts in the app sit above them. A new member post appears here as soon as it is published.'
           : 'مفيش عندنا قوائم إيجار للدولة دي: المواقع اللي فوق هي المصدر الرسمي، وإعلانات الأعضاء في التطبيق فوقها. أي إعلان جديد من الأعضاء بيظهر هنا أول ما ينشر.')
      + '</div>';
    return head + intro + cards + close;
  }
  window.GM_HOUSING_LINKS = {html: html, countries: Object.keys(D)};
})();
