/* Local job sources: says plainly, per country, when there is no working local source.
   Reads the refresh's own record in live/jobs.json (the `sources` array it writes every run) so the
   message is about the actual source state, not a guess: a country whose Jooble key is missing is
   named, and the remote block below is described for what it is. Nothing here fetches jobs. */
(function(){
  var D = null, loading = false;
  /* EURES is switched off in the app: its portal terms do not allow us to republish its vacancies, so no
     EURES row is treated as a working local source and no country is credited to it. The code is kept so it
     is one flag away if that ever changes. */
  var EURES_ON = false;
  /* Jooble and EURES do not always use the same country code: Greece is GR for Jooble and EL for EURES. */
  var CODES = {'مصر':{j:'EG'},'السعودية':{j:'SA'},'الإمارات':{j:'AE'},'ألمانيا':{j:'DE'},'فرنسا':{j:'FR'},
    'إيطاليا':{j:'IT'},'بلجيكا':{j:'BE'},'الولايات المتحدة':{j:'US'},'أستراليا':{j:'AU'},'الكويت':{j:'KW'},
    'قطر':{j:'QA'},'بريطانيا':{j:'UK'},'إسبانيا':{j:'ES',e:'ES'},'هولندا':{j:'NL',e:'NL'},'اليونان':{j:'GR',e:'EL'}};
  function L(ar, en){ return (typeof T2 === 'function') ? T2(ar, en) : ((document.documentElement.lang === 'en') ? en : ar); }
  function esc(s){ return (typeof escapeHtml === 'function') ? escapeHtml(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function load(){
    if(loading || D) return;
    loading = true;
    fetch('live/jobs.json?h=' + Math.floor(Date.now() / 3600000), {cache:'no-store'})
      .then(function(r){ if(!r.ok) throw 0; return r.json(); })
      .then(function(j){ D = j; loading = false; try { if(state && state.view === 'jobs') render(); } catch(e){} })
      .catch(function(){ loading = false; });
  }
  function sourceFor(country, kind){
    var entry = CODES[country];
    var code = entry && entry[kind === 'EURES' ? 'e' : 'j'];
    if(!code || !D || !Array.isArray(D.sources)) return null;
    var want = kind + ' ' + code;
    for(var i = 0; i < D.sources.length; i++){ if(D.sources[i] && D.sources[i].name === want) return D.sources[i]; }
    return null;
  }
  function localCount(country){
    if(!D || !Array.isArray(D.items)) return 0;
    var n = 0;
    for(var i = 0; i < D.items.length; i++){ if(D.items[i] && D.items[i].country === country) n++; }
    return n;
  }
  function html(country){
    if(!country || !CODES[country]) return '';
    if(!D){ load(); return ''; }
    /* A working source of any kind means no notice: EURES covers the countries without a Jooble key. */
    if(EURES_ON){ var eu = sourceFor(country, 'EURES'); if(eu && eu.ok && eu.count > 0) return ''; }
    /* لو الشاشة بتعرض قائمة الوظايف المشتركة (الخادم) وفيها وظايف للبلد ده،
       فمفيش معنى إننا نحذّر إن «اللي فوق نسخة قديمة» — اللي فوق مش من الملف ده أصلًا. */
    try {
      var shared = (window.EXT && EXT.sb && EXT.sb.slList) ? EXT.sb.slList('jobs') : null;
      if(shared && shared.length){
        var sc = 0;
        for(var i = 0; i < shared.length; i++){ if(shared[i] && shared[i].country === country) sc++; }
        if(sc > 0) return '';
      }
    } catch(e){}
    var s = sourceFor(country, 'Jooble');
    if(!s || s.ok !== false) return '';
    var n = localCount(country);
    var msg;
    if(s.error === 'no key configured'){
      msg = n
        ? L('مفيش مصدر محلي شغّال لوظائف ' + country + ' لحد الآن: مفتاح المصدر بتاع البلد ده مش متظبط، فالـ ' + n + ' إعلان اللي فوق نسخة قديمة محفوظة، مش محدّثة النهاردة. اللي تحت شغل عن بعد، مش وظايف محلية في ' + country + '.',
            'There is no working local source for jobs in ' + country + ' yet: this country has no source key, so the ' + n + ' listings above are an older saved copy, not updated today. What is below is remote work, not local vacancies in ' + country + '.')
        : L('مفيش مصدر محلي لوظائف ' + country + ' لحد الآن: مفتاح المصدر بتاع البلد ده مش متظبط، فمفيش وظايف محلية بنجيبها. اللي تحت شغل عن بعد، مش وظايف محلية في ' + country + '.',
            'There is no local job source for ' + country + ' yet: this country has no source key, so no local vacancies are being fetched. What is below is remote work, not local vacancies in ' + country + '.');
    } else {
      msg = L('تعذّر آخر تحديث لمصدر وظائف ' + country + (n ? '، فالـ ' + n + ' إعلان اللي فوق نسخة قديمة محفوظة.' : '.'),
        'The last refresh of the local source for ' + country + ' failed' + (n ? ', so the ' + n + ' listings above are an older saved copy.' : '.'));
    }
    return '<div class="demo-banner" style="border-color:#f59e0b;margin-bottom:10px">' + msg + '</div>';
  }
  /* True when some source is actually delivering local jobs for this country, so the jobs screen's
     "no working imported source" line must not be printed for it. */
  function ok(country){
    if(!D) { load(); return false; }
    if(EURES_ON){ var eu = sourceFor(country, 'EURES'); if(eu && eu.ok && eu.count > 0) return true; }
    var jo = sourceFor(country, 'Jooble');
    return !!(jo && jo.ok && jo.count > 0);
  }
  /* The countries EURES is currently delivering, so the sources line can name it like the others. */
  function euresCountries(){
    if(!EURES_ON) return [];
    if(!D || !Array.isArray(D.sources)) return [];
    var out = [];
    for(var c in CODES){ var e = sourceFor(c, 'EURES'); if(e && e.ok && e.count > 0) out.push(c); }
    return out;
  }
  window.GM_LOCALSRC = {html: html, load: load, ok: ok, euresCountries: euresCountries, data: function(){ return D; }};
})();
