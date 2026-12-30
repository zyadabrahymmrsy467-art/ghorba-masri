/* News of the country the reader lives in: an Arabic summary in our own words, the outlet's original
   headline in its own language, and a link to the article. Separate from أخبار بلدي on purpose and never
   mixed into it. Data comes from live/world-news.json, written by scripts/refresh-world-news.mjs.
   Nothing here reproduces a publisher's text: the summary is ours, the headline is theirs and credited. */
(function(){
  var D = null, loading = false;
  function en(){ try { return localStorage.getItem('gm_lang') === 'en'; } catch(e){ return false; } }
  function L(ar, enTxt){ return en() ? enTxt : ar; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function load(){
    if(loading || D) return;
    loading = true;
    fetch('live/world-news.json?h=' + Math.floor(Date.now() / 3600000), {cache:'no-store'})
      .then(function(r){ if(!r.ok) throw 0; return r.json(); })
      .then(function(j){ D = j; loading = false; try { if(state && state.view === 'news') render(); } catch(e){} })
      .catch(function(){ loading = false; });
  }
  var MONTHS_AR = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  var MONTHS_EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  /* One quiet line: the date this section's file was last written, so a reader can see how fresh it is.
     It says nothing about why, and it is not a warning - a stale file here is a known, accepted state. */
  function dateLine(){
    if(!D || !D.generated_at) return '';
    var d = new Date(D.generated_at);
    if(isNaN(d.getTime())) return '';
    var e = en();
    var s = d.getUTCDate() + ' ' + (e ? MONTHS_EN : MONTHS_AR)[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
    return '<p class="muted small" dir="auto" style="margin:2px 0 10px">'
      + (e ? 'Section last updated: ' : 'آخر تحديث للقسم: ') + '<span dir="ltr" data-no-i18n>' + s + '</span></p>';
  }
  function fmtDay(d){
    var e = en();
    return d.getUTCDate() + ' ' + (e ? MONTHS_EN : MONTHS_AR)[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  }
  /* تاريخ الخبر نفسه لو الملف فيه تاريخ لكل خبر؛ ولو مفيش، بنقول تاريخ آخر تحديث للقسم بدل ما نسيب الكارت بلا تاريخ */
  function cardDate(it){
    var raw = (it && (it.d || it.date || it.published || it.pub || it.pubDate || it.ts || it.iso)) || '';
    var d = raw ? new Date(raw) : null;
    if(d && !isNaN(d.getTime())) return {own:true, s:fmtDay(d)};
    if(D && D.generated_at){ var g = new Date(D.generated_at); if(!isNaN(g.getTime())) return {own:false, s:fmtDay(g)}; }
    return null;
  }
  function card(it){
    var head = it.a
      ? '<div dir="rtl" data-no-i18n style="margin-bottom:6px">' + esc(it.a) + '</div>'
      : '';
    return '<div class="card"' + (it.a ? '' : ' style="opacity:.95"') + '>'
      + head
      + '<div dir="auto" data-no-i18n class="small muted" style="margin-bottom:8px">' + esc(it.t) + '</div>'
      + (function(){ var cd = cardDate(it); if(!cd) return '';
          return '<div class="small muted" dir="auto" style="margin-bottom:8px">'
            + (cd.own ? L('نُشر: ', 'Published: ') : L('آخر تحديث للقسم: ', 'Section last updated: '))
            + '<span dir="ltr" data-no-i18n>' + esc(cd.s) + '</span></div>'; })()
      + '<div class="row" style="gap:10px;align-items:center;flex-wrap:wrap">'
      + '<a class="small" href="' + esc(it.u) + '" target="_blank" rel="noopener noreferrer">'
      + esc(it.s) + ' ↗</a>'
      + (it.a ? '' : '<span class="small muted">' + L('العنوان الأصلي فقط، بدون ملخص', 'Original headline only, no summary') + '</span>')
      + '</div></div>';
  }
  function html(country){
    if(!country) return '';
    if(!D){ load(); return ''; }
    var c = (D.countries || {})[country];
    var head = '<div class="section-header" style="margin-top:28px"><h2>'
      + L('أخبار ' + country + ' — ملخص بالعربي', 'News of ' + country + ' — summarised in Arabic') + '</h2></div>';
    if(!c || !c.items || !c.items.length){
      /* quiet: the outlet was read and had nothing practical today. unavailable: no source at all. */
      var msg = (c && c.quiet) ? L(D.quiet_ar || '', D.quiet_en || '') : L(D.unavailable_ar || '', D.unavailable_en || '');
      return head + dateLine() + '<div class="card"><div class="muted small">' + esc(msg) + '</div></div>';
    }
    var notice = '<div class="demo-banner" style="border-color:#6366f1">'
      + esc(L(D.notice_ar || '', D.notice_en || '')) + '</div>';
    return head + dateLine() + notice + c.items.map(card).join('');
  }
  window.GM_WORLD = {html: html, load: load, data: function(){ return D; }};
})();
