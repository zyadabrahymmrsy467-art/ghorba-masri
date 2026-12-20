
/* Language switch (Arabic / English): saved on the device, applied on reload. */
(function(){
  var cur = 'ar'; try { cur = localStorage.getItem('gm_lang') === 'en' ? 'en' : 'ar'; } catch(e){}
  window.setLang = function(l){ try { localStorage.setItem('gm_lang', l); } catch(e){} location.reload(); };
  var r0 = window.render;
  window.render = function(){
    r0.apply(this, arguments);
    try {
      var app = document.getElementById('app'); if(!app) return;
      var v = state.view; var on = (!data.profile) || v === 'settings' || v === 'more';
      if(!on || app.querySelector('.lang-card')) return;
      var d = document.createElement('div'); d.className = 'card lang-card'; d.setAttribute('data-no-i18n', '1');
      d.innerHTML = '<span><b>' + (cur === 'en' ? 'Language' : 'اللغة') + '</b><div class="small muted">' + (cur === 'en' ? 'English / العربية' : 'العربية / English') + '</div></span><button type="button" class="btn btn-primary btn-sm" id="langBtn">' + (cur === 'en' ? 'العربية' : 'English') + '</button>';
      var host = app.querySelector('.container') || app;
      var h1 = host.querySelector('h1');
      if(h1 && h1.parentNode === host) h1.insertAdjacentElement('afterend', d); else host.insertBefore(d, host.firstChild);
      d.querySelector('#langBtn').addEventListener('click', function(){ window.setLang(cur === 'en' ? 'ar' : 'en'); });
    } catch(e){ console.warn('lang', e); }
  };
})();
