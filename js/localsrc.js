/* Local job sources: says plainly, per country, when there is no working local source.
   Reads the refresh's own record in live/jobs.json (the `sources` array it writes every run) so the
   message is about the actual source state, not a guess: a country whose Jooble key is missing is
   named, and the remote block below is described for what it is. Nothing here fetches jobs. */
(function(){
  var D = null, loading = false;
  var CODES = {'مصر':'EG','السعودية':'SA','الإمارات':'AE','ألمانيا':'DE','فرنسا':'FR','إيطاليا':'IT',
    'بلجيكا':'BE','الولايات المتحدة':'US','أستراليا':'AU','الكويت':'KW','قطر':'QA','بريطانيا':'UK',
    'إسبانيا':'ES','هولندا':'NL','اليونان':'GR'};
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
  function sourceFor(country){
    var code = CODES[country];
    if(!code || !D || !Array.isArray(D.sources)) return null;
    var want = 'Jooble ' + code;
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
    var s = sourceFor(country);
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
  window.GM_LOCALSRC = {html: html, load: load, data: function(){ return D; }};
})();
