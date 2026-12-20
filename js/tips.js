
/* ===================== نصائح للمغتربين (tips.json) ===================== */
function tipEsc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
const TIPS = { data:null, loading:false, failed:false, open:'' };
async function tipsLoad(){
  if(TIPS.loading || TIPS.data) return;
  TIPS.loading = true;
  try {
    const r = await fetch('tips.json?v=' + (window.GM_BUILD || '91'), {cache:'no-cache'});
    if(r.ok){ TIPS.data = await r.json(); TIPS.failed = false; } else TIPS.failed = true;
  } catch(e){ TIPS.failed = true; }
  TIPS.loading = false;
  try { if(state.view === 'tips') render(); } catch(e){}
  try { if(state.view === 'search') gsRefresh(); } catch(e){}
}
EXT.views.tips = function(){
  const en = (typeof gmEn === 'function') && gmEn();
  tipsLoad();
  let h = '<div class="container"><h1>' + T2('نصائح للمغتربين','Tips for expats') + '</h1>';
  if(!TIPS.data) return h + '<p class="muted">' + (TIPS.failed ? T2('تعذّر تحميل النصائح. افتح الصفحة تاني.','Could not load the tips. Reopen the page.') : T2('جاري التحميل...','Loading...')) + '</p></div>';
  const d = TIPS.data;
  h += '<div class="demo-banner">' + tipEsc(en ? d.intro_en : d.intro_ar) + '</div>';
  (d.sections || []).forEach(function(s){
    const open = TIPS.open === s.id;
    h += '<div class="card" data-action="x_tipToggle" data-id="' + tipEsc(s.id) + '" role="button" tabindex="0" style="cursor:pointer">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><strong>' + tipEsc(en ? s.title_en : s.title_ar) + '</strong><span class="muted">' + (open ? '▴' : '▾') + '</span></div>';
    if(open) (s.items || []).forEach(function(it){
      h += '<div style="margin-top:10px;line-height:1.9;font-size:14px">• ' + tipEsc(en ? it.en : it.ar);
      if(it.unverified) h += '<div class="small" style="color:#b45309">' + T2('غير متأكد - راجع المصدر الرسمي قبل ما تعتمد عليها','Unverified - check the official source before relying on it') + '</div>';
      if(it.src) h += '<a class="small" href="' + tipEsc(it.src) + '" target="_blank" rel="noopener" style="color:var(--primary);display:inline-block;margin-top:2px">' + tipEsc(en ? (it.src_en || 'Source') : (it.src_ar || 'المصدر')) + ' ↗</a>';
      h += '</div>';
    });
    h += '</div>';
  });
  h += '<p class="small muted">' + T2('آخر مراجعة للمحتوى: ','Content last reviewed: ') + tipEsc(d.updated || '') + '</p></div>';
  return h;
};
EXT.actions.x_tipToggle = function(el){ TIPS.open = (TIPS.open === el.id) ? '' : el.id; render(); };
