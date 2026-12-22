/* Remote jobs open to residents of the user's country, from Himalayas (live/remote.json).
   Kept in its own block below the local list on purpose: these are remote roles, not local vacancies.
   Himalayas' API terms require the applicationLink to be used for applying and a visible link to
   Himalayas on every job, so both are rendered on each card. */
(function(){
  var D = null, loading = false;
  function L(ar, en){ return (typeof T2 === 'function') ? T2(ar, en) : ((document.documentElement.lang === 'en') ? en : ar); }
  function esc(s){ return (typeof escapeHtml === 'function') ? escapeHtml(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function load(){
    if(loading || D) return;
    loading = true;
    fetch('live/remote.json?h=' + Math.floor(Date.now() / 3600000), {cache:'no-store'})
      .then(function(r){ if(!r.ok) throw 0; return r.json(); })
      .then(function(j){ D = j; loading = false; try { if(state && state.view === 'jobs') render(); } catch(e){} })
      .catch(function(){ loading = false; });
  }
  function html(country){
    if(!country) return '';
    if(!D){ load(); return ''; }
    var items = (D.countries || {})[country] || [];
    if(!items.length) return '';
    var head = '<div class="section-header" style="margin-top:24px"><h2>' + L('شغل عن بعد متاح لسكان ' + country, 'Remote work open to residents of ' + country) + '</h2></div>'
      + '<div class="demo-banner" style="border-color:#0ea5e9">'
      + L('دي وظائف عن بعد، مش وظائف محلية في ' + country + '. المصدر Himalayas، وكل إعلان بيفتح على Himalayas.',
          'These are remote roles, not local vacancies in ' + country + '. Source: Himalayas, and every listing opens on Himalayas.')
      + '</div>';
    var cards = items.map(function(x){
      return '<div class="card" style="border-inline-start:3px solid #0ea5e9">'
        + '<div class="row" style="justify-content:space-between;gap:8px;align-items:flex-start">'
        + '<b style="flex:1"><a href="' + esc(x.u) + '" target="_blank" rel="noopener" style="color:inherit;text-decoration:none">' + esc(x.t) + '</a></b>'
        + '<span class="badge">' + L('عن بعد', 'Remote') + '</span></div>'
        + (x.c ? '<div class="muted small">' + esc(x.c) + '</div>' : '')
        + '<div class="row" style="gap:10px;margin-top:10px;align-items:center;flex-wrap:wrap">'
        + '<a class="btn btn-primary btn-sm" href="' + esc(x.a) + '" target="_blank" rel="noopener">' + L('تقديم', 'Apply') + '</a>'
        + '<a class="small muted" href="' + esc(x.u) + '" target="_blank" rel="noopener">' + L('المصدر: Himalayas', 'Source: Himalayas') + '</a>'
        + '</div></div>';
    }).join('');
    return head + cards;
  }
  window.GM_REMOTE = {html: html, load: load, data: function(){ return D; }};
})();
