

/* ===== Web Push (real notifications while the app is closed) + home sign-in banner + update bar ===== */
(function(){
  var VAPID = 'BO1eAxkxfMK59dVDlNbkgM9iks4X_yxGc9-mEMYlCzrroQcLT6e2cPkudSnJzetf7wF4anj25HXTPbmnKnBFSmg';
  var GB = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';
  function L(){ try { return localStorage.getItem('gm_lang') === 'en' ? 'en' : 'ar'; } catch(e){ return 'ar'; } }
  function prefs(){ try { return Object.assign({on:false, jobs:true, interviews:true, docs:false, city:false}, JSON.parse(localStorage.getItem('gm_push') || '{}')); } catch(e){ return {on:false, jobs:true, interviews:true, docs:false, city:false}; } }
  function savePrefs(p){ try { localStorage.setItem('gm_push', JSON.stringify(p)); } catch(e){} }
  function supported(){ return !!window.GhorbaNative || ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window) && (location.protocol === 'https:'); }
  function isIOS(){ return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function standalone(){ return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function b64u(s){ var p = '='.repeat((4 - s.length % 4) % 4); var b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); var a = new Uint8Array(b.length); for(var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function ab2b64u(buf){ var a = new Uint8Array(buf), s = ''; for(var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function nativeSub(){
    var t = ''; try { t = GhorbaNative.token(); } catch(e){}
    if(!t) return null;
    var sec = ''; try { sec = GhorbaNative.secret(); } catch(e){}
    return {endpoint:'fcm:' + t, toJSON:function(){ return {keys:{p256dh:'fcm', auth:sec}}; }, unsubscribe:function(){ return Promise.resolve(true); }};
  }
  function wait(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
  async function getSub(){ if(window.GhorbaNative) return nativeSub(); if(!supported()) return null; try { var reg = await navigator.serviceWorker.ready; return await reg.pushManager.getSubscription(); } catch(e){ return null; } }
  var lastSyncAt = 0, pendSync = null;
  async function sync(){
    var pr = prefs(); if(!pr.on) return false;
    if(Date.now() - lastSyncAt < 15000){
      /* collapse duplicate registrations into one call, but never drop the last change */
      if(!pendSync) pendSync = setTimeout(function(){ pendSync = null; sync().catch(function(){}); }, 15000 - (Date.now() - lastSyncAt) + 100);
      return true;
    }
    var sub = await getSub(); if(!sub) return false;
    var j = sub.toJSON(); var k = j.keys || {};
    var docs = pr.docs ? (EXT.X.docs || []).filter(function(d){ return d.expiry; }).map(function(d){ return {t: d.type || '', d: d.expiry}; }) : [];
    var token = null; try { token = await EXT.sb.sbToken(); } catch(e){}
    var r = await EXT.sb.sbFetch('/rest/v1/rpc/' + (String(sub.endpoint).indexOf('fcm:') === 0 ? 'push_upsert_fcm' : 'push_upsert'), {method:'POST', body:{p_endpoint:sub.endpoint, p_p256dh:k.p256dh, p_auth:k.auth, p_country:(data.profile && data.profile.country) || null, p_lang:L(), p_tz:(Intl.DateTimeFormat().resolvedOptions().timeZone || null), p_jobs:!!pr.jobs, p_interviews:!!pr.interviews, p_docs:!!pr.docs, p_doc_items:docs}}, token);
    var okSub = !!(r.ok && r.json === true);
    if(okSub) lastSyncAt = Date.now();
    if(okSub){ try { await EXT.sb.sbFetch('/rest/v1/rpc/push_set_city', {method:'POST', body:{p_endpoint:sub.endpoint, p_auth:k.auth, p_city:((data.profile && data.profile.city) || null), p_on:!!pr.city}}, token); } catch(e){} }
    return okSub;
  }
  function savePrefsPub(p){ savePrefs(p); }
  EXT.push = {sync: sync, supported: supported, prefs: prefs, set: savePrefsPub, getSub: getSub};
  EXT.actions.x_pushToggle = async function(){
    var pr = prefs();
    if(pr.on){
      var sub = await getSub(), removed = true;
      if(sub){ var k = (sub.toJSON().keys || {}); try { var rr = await EXT.sb.sbFetch('/rest/v1/rpc/push_remove', {method:'POST', body:{p_endpoint:sub.endpoint, p_auth:k.auth}}); removed = !!(rr && rr.ok); } catch(e){ removed = false; } try { await sub.unsubscribe(); } catch(e){} }
      try { localStorage.setItem('gm_push_off', '1'); } catch(e){}
      pr.on = false; savePrefs(pr); render();
      toast(removed
        ? (L() === 'en' ? 'Push notifications turned off' : 'تم إيقاف إشعارات الجهاز')
        : (L() === 'en' ? 'Off on this phone, but the server did not confirm. It retries next time the app opens.' : 'اتوقفت على التليفون، بس السيرفر مأكدش. هيعيد المحاولة لما التطبيق يفتح.'),
        removed ? 'success' : 'warn');
      return;
    }
    try { localStorage.removeItem('gm_push_off'); localStorage.removeItem('gm_push_removed'); } catch(e){}
    if(window.GhorbaNative){
      // Android app: the phone gets notifications through Firebase (FCM) instead of the browser push service
      var en2 = L() === 'en';
      try {
        if(!GhorbaNative.isPlay() || !GhorbaNative.isConfigured()){ toast(en2 ? 'This phone has no Google Play services, so push notifications cannot be delivered here.' : 'التليفون ده مفيهوش خدمات جوجل بلاي فمش هتوصل إشعارات الدفع عليه.', 'warn'); return; }
        if(GhorbaNative.permission() !== 'granted'){ GhorbaNative.requestPermission(); for(var i = 0; i < 40 && GhorbaNative.permission() !== 'granted'; i++) await wait(500); }
        if(GhorbaNative.permission() !== 'granted'){ toast(en2 ? 'Notifications are blocked. Allow them for Ghorba Masri in the phone settings.' : 'الإشعارات محظورة. اسمح بيها لغربة مصري من إعدادات التليفون.', 'warn'); return; }
        var tk = ''; for(var j = 0; j < 30 && !tk; j++){ tk = GhorbaNative.token(); if(!tk) await wait(500); }
        if(!tk){ toast(en2 ? 'Could not get a notification token. Check the connection and try again.' : 'مقدرتش أجيب مفتاح الإشعارات. اتأكد من الإنترنت وجرّب تاني.', 'error'); return; }
        pr.on = true; savePrefs(pr);
        var okN = await sync();
        if(!okN){ pr.on = false; savePrefs(pr); render(); toast(en2 ? 'Could not register this device. Try again.' : 'مقدرتش أسجّل الجهاز ده. جرّب تاني.', 'error'); return; }
        render(); toast(en2 ? 'Push notifications are on' : 'تم تفعيل إشعارات الجهاز', 'success');
      } catch(e){ render(); toast(en2 ? 'Could not turn on push' : 'تعذّر تفعيل الإشعارات', 'error'); }
      return;
    }
    if(!supported()){ toast(L() === 'en' ? 'This browser does not support push' : 'المتصفح ده مش بيدعم إشعارات الدفع', 'warn'); return; }
    if(isIOS() && !standalone()){ toast(L() === 'en' ? 'On iPhone: add the app to the Home Screen first' : 'على الآيفون: ضيف التطبيق للشاشة الرئيسية الأول', 'warn'); return; }
    var before = Notification.permission, perm = before;
    if(perm === 'denied'){ render(); toast(L() === 'en' ? 'Notifications are blocked for this site. Tap the lock icon next to the address, open Site settings and set Notifications to Allow.' : 'التنبيهات محظورة للموقع ده. اضغط على القفل جنب العنوان، افتح إعدادات الموقع وخلّي الإشعارات «سماح».', 'warn'); return; }
    if(perm !== 'granted'){
      // called straight from the tap, before any await, so Chrome counts it as a user gesture
      var rp; try { rp = Notification.requestPermission(function(r){ perm = r; }); } catch(e){ rp = null; }
      try { if(rp && rp.then) perm = await rp; } catch(e){}
    }
    if(perm !== 'granted'){
      render();
      if(perm === 'denied') toast(L() === 'en' ? 'Chrome did not allow notifications for this site. Tap the lock icon next to the address, open Site settings, set Notifications to Allow, then try again.' : 'كروم منع الإشعارات للموقع ده. اضغط على القفل جنب العنوان، افتح إعدادات الموقع، خلّي الإشعارات «سماح»، وجرّب تاني.', 'warn');
      else toast(L() === 'en' ? 'No permission popup appeared. Make sure Chrome notifications are on in the phone settings (Settings, Apps, Chrome, Notifications), then try again.' : 'تأكد إن إشعارات كروم مفتوحة من إعدادات التليفون (الإعدادات ثم التطبيقات ثم كروم ثم الإشعارات) وجرّب تاني.', 'warn');
      return;
    }
    try {
      var reg = await navigator.serviceWorker.ready;
      var sub2 = await reg.pushManager.getSubscription();
      if(!sub2) sub2 = await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:b64u(VAPID)});
      pr.on = true; savePrefs(pr);
      var ok = await sync();
      if(!ok){ pr.on = false; savePrefs(pr); try { await sub2.unsubscribe(); } catch(e){} render(); toast(L() === 'en' ? 'Could not register this device. Try again.' : 'مقدرتش أسجّل الجهاز ده. جرّب تاني.', 'error'); return; }
      render(); toast(L() === 'en' ? 'Push notifications are on' : 'تم تفعيل إشعارات الجهاز', 'success');
    } catch(e){ render(); toast(L() === 'en' ? 'Could not turn on push: ' + (e && e.name || '') : 'تعذّر تفعيل الإشعارات', 'error'); }
  };
  EXT.actions.x_pushOpt = async function(el){
    var pr = prefs(); var k = el.k; if(['jobs','interviews','docs','city'].indexOf(k) === -1) return;
    pr[k] = !pr[k]; savePrefs(pr); try { await sync(); } catch(e){} render();
  };
  EXT.actions.x_pushSettings = async function(){
    var en = L() === 'en';
    try {
      if(window.GhorbaNative && typeof GhorbaNative.openNotificationSettings === 'function'){ GhorbaNative.openNotificationSettings(); return; }
    } catch(e){}
    showModal('<h3 style="margin:0 0 8px">' + T2('تشغيل الإشعارات من إعدادات التليفون','Turning notifications on in the phone settings') + '</h3>' +
      '<p>' + (en ? 'Notifications are switched off for Ghorba Masri at the phone level, so the app cannot ask again itself.' : 'الإشعارات متقفلة لغربة مصري من مستوى التليفون، فالتطبيق مش قادر يطلبها بنفسه تاني.') + '</p>' +
      '<ol style="padding-inline-start:20px;line-height:1.9">' +
      '<li>' + (en ? 'Open the phone Settings' : 'افتح إعدادات التليفون') + '</li>' +
      '<li>' + (en ? 'Apps (or Applications)' : 'التطبيقات') + '</li>' +
      '<li>' + (en ? 'Ghorba Masri' : 'غربة مصري') + '</li>' +
      '<li>' + (en ? 'Notifications, then allow them' : 'الإشعارات، وبعدها اسمح بيها') + '</li>' +
      '</ol>' +
      '<p class="small muted">' + (en ? 'Come back here and they will be on automatically.' : 'ارجع هنا وهتلاقيها اتفعّلت لوحدها.') + '</p>');
  };
  EXT.actions.x_pushTest = async function(){
    var sub = await getSub(); if(!sub){ toast(L() === 'en' ? 'Turn push on first' : 'فعّل الإشعارات الأول', 'warn'); return; }
    var k = sub.toJSON().keys || {};
    try {
      var r = await fetch(EXT.sb.SB.url + '/functions/v1/push-send', {method:'POST', headers:{'Content-Type':'application/json', apikey:EXT.sb.SB.key}, body:JSON.stringify({action:'test', endpoint:sub.endpoint, auth:k.auth})});
      toast(r.ok ? (L() === 'en' ? 'Test sent. It should arrive in a few seconds.' : 'بعتنا إشعار تجريبي. المفروض يوصل خلال ثواني.') : (L() === 'en' ? 'Test failed. Turn push off and on again.' : 'التجربة فشلت. أوقف الإشعارات وفعّلها تاني.'), r.ok ? 'success' : 'error');
    } catch(e){ toast(L() === 'en' ? 'No connection' : 'مفيش اتصال', 'error'); }
  };
  function card(){
    var pr = prefs(), en = L() === 'en';
    var nat = !!window.GhorbaNative;
    var perm = nat ? String((GhorbaNative.permission && GhorbaNative.permission()) || 'default')
                   : (('Notification' in window) ? Notification.permission : 'unsupported');
    var h = '<div class="card"><b>' + (en ? 'Push notifications (even when the app is closed)' : 'إشعارات الدفع (حتى والتطبيق مقفول)') + '</b>';
    if(!supported()){
      h += '<p class="small muted">' + (isIOS() && !standalone()
        ? (en ? 'On iPhone, push only works after you add the app to the Home Screen (Share, then Add to Home Screen) and open it from there.' : 'على الآيفون الإشعارات بتشتغل بس بعد ما تضيف التطبيق للشاشة الرئيسية (مشاركة ثم إضافة إلى الشاشة الرئيسية) وتفتحه من هناك.')
        : (en ? 'This browser does not support push notifications.' : 'المتصفح ده مش بيدعم إشعارات الدفع.')) + '</p></div>';
      return h;
    }
    h += '<p class="small muted">' + (en ? 'New jobs in your country, interview reminders, and document expiry, delivered to this device.' : 'وظائف جديدة في دولتك، وتذكير بالمقابلات، وانتهاء المستندات، توصلك على الجهاز ده.') + '</p>';
    if(isIOS() && !standalone()) h += '<p class="small muted">' + (en ? 'On iPhone this only works from the installed app (Share, then Add to Home Screen).' : 'على الآيفون بتشتغل بس من التطبيق المثبّت على الشاشة الرئيسية.') + '</p>';
    if(perm === 'denied') h += '<p class="small" style="color:var(--danger,#c0392b)">' + (nat
      ? (en ? 'Notifications are blocked for Ghorba Masri in the phone settings, so nothing can arrive on this device. Allow them there and they start working again.' : 'الإشعارات محظورة لغربة مصري من إعدادات التليفون، فمفيش حاجة هتوصل على الجهاز ده. اسمح بيها من هناك وترجع تشتغل.')
      : (en ? 'Notifications are blocked for this site in the browser settings. Allow them there first.' : 'التنبيهات محظورة لهذا الموقع من إعدادات المتصفح. اسمح بيها من هناك الأول.')) + '</p>';
    if(nat && perm === 'denied') h += '<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px"><button class="btn btn-primary btn-sm" type="button" data-action="x_pushSettings">' + (en ? 'Open phone settings' : 'افتح إعدادات التليفون') + '</button></div>';
    h += '<div class="row" style="gap:8px;flex-wrap:wrap' + ((nat && perm === 'denied') ? ';display:none' : '') + '"><button class="btn ' + (pr.on ? 'btn-ghost' : 'btn-primary') + ' btn-sm" type="button" data-action="x_pushToggle">' + (pr.on ? (en ? 'Turn off' : 'إيقاف') : (en ? 'Turn on' : 'تفعيل')) + '</button>' + (pr.on ? '<button class="btn btn-ghost btn-sm" type="button" data-action="x_pushTest">' + (en ? 'Send a test' : 'إشعار تجريبي') + '</button>' : '') + '</div>';
    if(pr.on){
      var opt = function(k, a, b){ return '<label style="display:flex;gap:8px;align-items:center;margin-top:10px;font-size:14px"><input type="checkbox" data-action="x_pushOpt" data-k="' + k + '"' + (pr[k] ? ' checked' : '') + '><span>' + (en ? b : a) + '</span></label>'; };
      h += opt('jobs', 'وظائف جديدة في ' + ((data.profile && data.profile.country) || 'دولتي'), 'New jobs in ' + ((data.profile && data.profile.country) || 'my country'));
      h += opt('interviews', 'تذكير بمقابلاتي (يلزم تسجيل الدخول)', 'Interview reminders (needs sign-in)');
      h += opt('docs', 'انتهاء مستنداتي', 'Document expiry');
      var pcity = data.profile && data.profile.city;
      if(pcity){
        h += opt('city', 'وظائف وأماكن جديدة في مدينتي (' + pcity + ')', 'New jobs and places in my city (' + pcity + ')');
        if(pr.city) h += '<p class="small muted">' + (en ? 'At most one notification every 6 hours, grouped, never between 10 PM and 8 AM, and never for your own posts. It follows the city in your profile.' : 'إشعار واحد كحد أقصى كل 6 ساعات، مجمّع، ومفيش إشعارات من 10 مساءً لـ 8 صباحًا، ولا لمنشوراتك أنت. بيتبع المدينة اللي في ملفك.') + '</p>';
      }
      if(pr.docs) h += '<p class="small muted">' + (en ? 'To do this, only the document type and its expiry date are sent to the server. Names and notes stay on your device.' : 'عشان ده يشتغل بيتبعت للسيرفر نوع المستند وتاريخ انتهائه بس. الأسماء والملاحظات بتفضل على جهازك.') + '</p>';
    }
    if(nat){
      var last = null; try { last = JSON.parse(localStorage.getItem('gm_push_last') || 'null'); } catch(e){}
      if(last && last.at){
        var CODE = {registered:['',''], 'no-token':['جوجل لسه ما بعتتش مفتاح الجهاز','Google has not issued a token for this phone yet'], blocked:['الإشعارات ممنوعة من إعدادات التليفون','blocked in the phone settings'], 'no-play-services':['التليفون مفيهوش خدمات جوجل بلاي','no Google Play services on this phone'], 'not-configured':['إعداد الإشعارات ناقص في النسخة دي','push is not configured in this build'], 'register-failed':['السيرفر ما أكدش التسجيل','the server did not confirm'], 'no-permission':['لسه ما أخدناش إذن الإشعارات','notification permission is not granted yet'], 'no-answer':['مفيش رد على طلب الإذن','no answer to the permission request']};
        var c = CODE[last.code] || ['', ''];
        h += '<p class="small muted" style="margin-top:10px">' + (en ? 'Automatic registration: ' : 'التسجيل التلقائي: ') + (last.ok ? (en ? 'working' : 'شغال') : (en ? 'not working' : 'مش شغال')) + ' · ' + new Date(last.at).toLocaleString(en ? 'en-GB' : 'ar-EG', {hour:'2-digit', minute:'2-digit', day:'2-digit', month:'2-digit'}) + ((!last.ok && c[(en?1:0)]) ? ' · ' + c[(en?1:0)] : '') + '</p>';
      }
    }
    return h + '</div>';
  }
  function wrapInbox(){
    if(!(EXT.views && EXT.views.inbox) || EXT.views.inbox.__p) return;
    var r = EXT.views.inbox;
    EXT.views.inbox = function(){ var h = r.apply(this, arguments); var i = h.lastIndexOf('</div>'); return i > -1 ? h.slice(0, i) + card() + h.slice(i) : h + card(); };
    EXT.views.inbox.__p = 1;
  }
  wrapInbox();
  document.addEventListener('change', function(e){ var t = e.target; if(t && t.getAttribute && t.getAttribute('data-action') === 'x_pushOpt'){ EXT.actions.x_pushOpt({k:t.getAttribute('data-k')}); } });
  // re-sync on open so a changed country, language, session or document list reaches the server
  setTimeout(function(){ sync().catch(function(){}); }, 5000);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) sync().catch(function(){}); });
  var cd = EXT.checkDocNotifs; EXT.checkDocNotifs = function(){ try { sync().catch(function(){}); } catch(e){} return cd.apply(this, arguments); };
  // open the right screen when a notification is tapped
  var GO = {jobs:'jobs', apps:'apps', docs:'docs', map:'map', svc:'svc', assistant:'assistant', lang:'lang'};
  function go(v){ if(GO[v] && data.profile){ try { navigate(GO[v]); } catch(e){} } }
  if(navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', function(e){ if(e.data && e.data.go) go(e.data.go); });
  try { var m = location.search.match(/[?&]go=(\w+)/); if(m){ setTimeout(function(){ go(m[1]); history.replaceState(history.state, '', location.pathname); }, 900); } } catch(e){}

  // sign-in banner on the home screen for signed-out visitors who already have a profile
  var rh0 = window.renderHome;
  window.renderHome = renderHome = function(){
    var h = rh0.apply(this, arguments);
    try {
      if(!(window.EXT && EXT.sb && EXT.sb.SH) || EXT.sb.SH.session) return h;
      var d = parseInt(localStorage.getItem('gm_authbanner') || '0', 10); if(d && Date.now() - d < 7 * 864e5) return h;
      var en = L() === 'en';
      var b = '<div class="card" id="authBanner" style="margin:0 0 14px"><b>' + (en ? 'Sign in to keep your data and get alerts' : 'سجّل دخولك عشان بياناتك ومقابلاتك تتحفظ وتوصلك تنبيهات') + '</b>' +
        '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="btn btn-ghost" data-action="x_sGoogle" style="display:inline-flex;align-items:center;gap:8px">' + GB + '<span>' + (en ? 'Continue with Google' : 'المتابعة بحساب جوجل') + '</span></button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-action="x_sAuth" data-mode="login">' + (en ? 'Email' : 'بالبريد') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-action="x_authBannerHide">' + (en ? 'Later' : 'لاحقًا') + '</button></div></div>';
      var i = h.indexOf('<div class="container">');
      return i > -1 ? h.slice(0, i + 23) + b + h.slice(i + 23) : b + h;
    } catch(e){ return h; }
  };
  EXT.actions.x_authBannerHide = function(){ try { localStorage.setItem('gm_authbanner', String(Date.now())); } catch(e){} render(); };
})();

/* ===== Notifications on by default: register this phone on every launch, no tap needed ===== */
(function(){
  var ASKED = 'gm_push_asked', OFF = 'gm_push_off', LAST = 'gm_push_last', GONE = 'gm_push_removed';
  function g(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
  function st(k, v){ try { localStorage.setItem(k, v); } catch(e){} }
  function note(ok, code){ try { localStorage.setItem(LAST, JSON.stringify({at:Date.now(), ok:!!ok, code:code || ''})); } catch(e){} }
  function wait(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
  function perm(){ try { return String(GhorbaNative.permission() || ''); } catch(e){ return ''; } }
  function flag(fn, dflt){ try { return fn ? !!fn() : dflt; } catch(e){ return dflt; } }

  /* the user turned them off by hand: respect it, but finish a removal that did not reach the server */
  async function finishRemoval(){
    if(g(GONE) === '1') return;
    try {
      var sub = await EXT.push.getSub();
      if(sub){ var k = (sub.toJSON().keys || {}); var r = await EXT.sb.sbFetch('/rest/v1/rpc/push_remove', {method:'POST', body:{p_endpoint:sub.endpoint, p_auth:k.auth}}); if(r && r.ok) st(GONE, '1'); }
      else st(GONE, '1');
    } catch(e){}
  }

  async function run(){
    if(!window.GhorbaNative) return;
    if(g(OFF) === '1'){ await finishRemoval(); return; }
    var p = perm();
    if(p !== 'granted'){
      if(g(ASKED) === '1'){ note(false, p === 'denied' ? 'blocked' : 'no-permission'); return; }  /* never ask twice */
      st(ASKED, '1');
      try { GhorbaNative.requestPermission(); } catch(e){}
      for(var i = 0; i < 40 && perm() !== 'granted'; i++) await wait(500);
      p = perm();
      if(p !== 'granted'){ note(false, p === 'denied' ? 'blocked' : 'no-answer'); return; }
    }
    if(!flag(GhorbaNative.isPlay, true)){ note(false, 'no-play-services'); return; }
    if(!flag(GhorbaNative.isConfigured, true)){ note(false, 'not-configured'); return; }
    var tk = '';
    for(var j = 0; j < 30 && !tk; j++){ try { tk = GhorbaNative.token() || ''; } catch(e){ tk = ''; } if(!tk) await wait(500); }
    if(!tk){ note(false, 'no-token'); return; }   /* quiet skip this launch, try again next open */
    var P = EXT.push.prefs(); P.on = true; EXT.push.set(P);
    var ok = false; try { ok = await EXT.push.sync(); } catch(e){}
    if(!ok){ P.on = false; EXT.push.set(P); note(false, 'register-failed'); return; }
    note(true, 'registered');
  }

  /* after the first screen is usable: never during first paint, never over the welcome or onboarding */
  function visible(el){ return !!(el && el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden'); }
  function ready(){
    var n = 0, started = false;
    (function tick(){
      if(started) return;
      n++;
      var busy = visible(document.querySelector('[data-action="obStep1"]')) || visible(document.querySelector('[data-action="obGoal"]')) || visible(document.getElementById('gmWelcome'));
      var hasProfile = (typeof data !== 'undefined' && data && data.profile);
      if(busy || !hasProfile){ if(n < 90) setTimeout(tick, 1000); return; }
      started = true;
      var go = function(){ setTimeout(function(){ run().catch(function(){}); }, 800); };
      if(window.requestIdleCallback) requestIdleCallback(go, {timeout:2000}); else setTimeout(go, 1500);
    })();
  }
  if(document.readyState === 'complete') ready(); else window.addEventListener('load', ready);
})();

/* ===================== أدلة الخدمات حسب الدولة ===================== */
/* المحتوى كله في guides.json: إضافة دولة أو خدمة = إضافة بيانات، بدون أي تعديل في الكود.
   الحقول: title_ar, what_ar, who_ar, authority_ar, stages_ar, steps_ar, documents_ar,
   fees_ar, timing_ar, official_url, extra_urls, varies_ar, unverified_ar */
const SVC = {data:null, en:null, loading:false, failed:false, country:'', open:''};
const SVC_MONTHS = {'01':'يناير','02':'فبراير','03':'مارس','04':'أبريل','05':'مايو','06':'يونيو','07':'يوليو','08':'أغسطس','09':'سبتمبر','10':'أكتوبر','11':'نوفمبر','12':'ديسمبر'};
const SVC_MONTHS_EN = {'01':'January','02':'February','03':'March','04':'April','05':'May','06':'June','07':'July','08':'August','09':'September','10':'October','11':'November','12':'December'};
function svcCountryName(c){
  const ar = svcTxt(c && c.name_ar);
  if(typeof gmEn !== 'function' || !gmEn()) return ar;
  try { const n = new Intl.DisplayNames(['en'], {type:'region'}).of(svcTxt(c && c.code).toUpperCase()); return n || ar; } catch(e){ return ar; }
}
function svcReviewedLabel(iso){
  const t = String(iso || '');
  /* تاريخ كامل للخدمة (2026-12-24) بيتعرض يوم وشهر وسنة، وتاريخ الدليل كله (2026-12) بيتعرض شهر وسنة */
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  const en = (typeof gmEn === 'function' && gmEn());
  if(d && SVC_MONTHS[d[2]]) return Number(d[3]) + ' ' + (en ? SVC_MONTHS_EN[d[2]] : SVC_MONTHS[d[2]]) + ' ' + d[1];
  const m = /^(\d{4})-(\d{2})$/.exec(t);
  if(!m || !SVC_MONTHS[m[2]]) return '';
  const mm = en ? SVC_MONTHS_EN[m[2]] : SVC_MONTHS[m[2]];
  return mm + ' ' + m[1];
}
async function svcLoad(){
  if(SVC.loading) return;
  SVC.loading = true;
  try {
    const r = await fetch('guides.json?v=' + (window.GM_BUILD || '90'), {cache:'no-cache'});
    if(!r.ok) throw new Error('http ' + r.status);
    const j = await r.json();
    if(!j || typeof j !== 'object' || !Array.isArray(j.countries)) throw new Error('bad shape');
    SVC.data = j; SVC.failed = false;
    if(typeof gmEn === 'function' && gmEn()){
      try {
        const re = await fetch('guides-en.json?v=' + (window.GM_BUILD || '90'), {cache:'no-cache'});
        if(re.ok){ const je = await re.json(); SVC.en = (je && je.services) ? je.services : null; }
      } catch(e2){ SVC.en = null; }
    }
  } catch(e){
    SVC.failed = true;
  } finally {
    SVC.loading = false;
    if(state.view === 'svc') render();
    try { if(state.view === 'search') gsRefresh(); } catch(e){}
  }
}
function svcCountries(){
  const cs = (SVC.data && Array.isArray(SVC.data.countries)) ? SVC.data.countries : [];
  return cs.filter(function(c){ return c && c.name_ar && Array.isArray(c.services) && c.services.length; });
}
function svcCurrent(){
  const cs = svcCountries();
  if(!cs.length) return null;
  let c = cs.filter(function(x){ return x.code === SVC.country; })[0];
  if(!c){
    const home = (data.profile && data.profile.country) || '';
    c = cs.filter(function(x){ return x.name_ar === home; })[0] || cs[0];
  }
  SVC.country = c.code || c.name_ar;
  return c;
}
function svcTxt(v){ return (v === null || v === undefined) ? '' : String(v).trim(); }
/* النسخة الإنجليزية من الدليل: guides-en.json مفهرسة بـ id الخدمة */
function svcEn(s){ const id = svcTxt(s && s.id); return (SVC.en && id && SVC.en[id]) ? SVC.en[id] : null; }
function svcD(){ return (typeof gmEn === 'function' && gmEn()) ? 'ltr' : 'rtl'; }
function svcF(s, f){
  const e = svcEn(s);
  if(e && typeof gmEn === 'function' && gmEn()){
    const v = e[f];
    if(Array.isArray(v) ? v.length : svcTxt(v)) return v;
  }
  return s ? s[f + '_ar'] : '';
}
function svcArr(v){
  if(!Array.isArray(v)) return [];
  return v.map(function(x){ return svcTxt(x); }).filter(function(x){ return x; });
}
function svcStripNum(t){ return String(t).replace(/^\s*\d+\s*[.)\-]\s*/, ''); }
/* قص عند آخر كلمة كاملة + علامة حذف، بدل قطع الجملة في نص الكلمة */
function cutText(t, n){
  const x = (t === null || t === undefined) ? '' : String(t).trim();
  if(x.length <= n) return x;
  let cut = x.slice(0, n);
  const sp = cut.lastIndexOf(' ');
  if(sp > n * 0.55) cut = cut.slice(0, sp);
  cut = cut.replace(/[\s,.;:،؛\-–—]+$/, '');
  return cut + '…';
}
function svcHost(u){ try { return new URL(u).host.replace(/^www\./, ''); } catch(e){ return ''; } }
function svcCard(title, body){ return body ? '<div class="card"><h3>' + escapeHtml(title) + '</h3>' + body + '</div>' : ''; }
function svcPara(v){ const t = svcTxt(v); return t ? '<p dir="' + svcD() + '" data-no-i18n style="margin:0">' + escapeHtml(t) + '</p>' : ''; }
function svcSteps(arr){
  const xs = svcArr(arr);
  return xs.length ? '<ol class="svc-steps" dir="' + svcD() + '" data-no-i18n>' + xs.map(function(x){ return '<li>' + escapeHtml(svcStripNum(x)) + '</li>'; }).join('') + '</ol>' : '';
}
function svcStages(arr){
  const xs = svcArr(arr);
  return xs.length ? '<ul class="svc-stages" dir="' + svcD() + '" data-no-i18n>' + xs.map(function(x){ return '<li>' + escapeHtml(svcStripNum(x)) + '</li>'; }).join('') + '</ul>' : '';
}
function svcDocs(arr){
  const xs = svcArr(arr);
  return xs.length ? '<ul class="svc-docs" dir="' + svcD() + '" data-no-i18n>' + xs.map(function(x){ return '<li>' + escapeHtml(x) + '</li>'; }).join('') + '</ul>' : '';
}
/* عدّ عربي صحيح: 1 خطوة، 2 خطوتان، 3-10 خطوات، 11+ خطوة */
function arCount(n, one, two, few, many){
  const abs = Math.abs(n) % 100;
  if(abs === 1) return one;
  if(abs === 2) return two;
  if(abs >= 3 && abs <= 10) return few;
  return many;
}
function svcStepLabel(n){
  if(!n) return '';
  const ar = n === 1 ? 'خطوة واحدة' : n === 2 ? 'خطوتان' : n + ' ' + arCount(n, 'خطوة', 'خطوتان', 'خطوات', 'خطوة');
  const en = n === 1 ? '1 step' : n + ' steps';
  return T2(ar, en);
}
/* نص عربي من المحتوى: يتعرض زي ما هو، والترجمة الآلية بتتخطاه */
function svcAr(html){ return '<span dir="rtl" data-no-i18n>' + html + '</span>'; }
function svcStepCount(s){
  let n = svcArr(svcF(s,'steps')).length;
  if(!n) n = svcArr(svcF(s,'stages')).length;
  return n;
}
function svcDetail(c, s){
  /* الخدمة بتحمل تاريخ مراجعتها هي (checked) لو موجود، ولو لأ بنرجع لتاريخ مراجعة الدليل كله */
  const rev = svcReviewedLabel(svcTxt(s.checked) || (SVC.data && SVC.data.reviewed));
  const url = svcTxt(s.official_url);
  const official = /^https:\/\//i.test(url)
    ? '<a class="btn btn-primary btn-block svc-off" href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">' + T2('افتح الصفحة الرسمية','Open the official page') + ' ↗</a>'
    : '';
  const extras = svcArr(s.extra_urls).filter(function(u){ return /^https:\/\//i.test(u); });
  const extraHtml = extras.length
    ? '<p class="svc-extra-lbl">' + T2('مصادر إضافية:','More sources:') + '</p><ul class="svc-extra">' + extras.map(function(u){
        return '<li><a href="' + escapeHtml(u) + '" target="_blank" rel="noopener noreferrer"><span dir="ltr" style="unicode-bidi:isolate">' + escapeHtml(svcHost(u) || u) + '</span> ↗</a></li>';
      }).join('') + '</ul>'
    : '';
  const unver = svcArr(svcF(s,'unverified'));
  const fees = svcTxt(svcF(s,'fees')), timing = svcTxt(svcF(s,'timing'));
  const feeBody = (fees ? '<p style="margin:0 0 4px"><strong>' + T2('الرسوم','Fees') + '</strong></p><p dir="' + svcD() + '" data-no-i18n style="margin:0 0 12px">' + escapeHtml(fees) + '</p>' : '')
    + (timing ? '<p style="margin:0 0 4px"><strong>' + T2('المدة','Timing') + '</strong></p><p dir="' + svcD() + '" data-no-i18n style="margin:0">' + escapeHtml(timing) + '</p>' : '');
  return '<div class="container">'
    + '<button type="button" class="btn btn-ghost btn-sm" data-action="x_svcBack">‹ ' + T2('كل الخدمات','All services') + '</button>'
    + '<h1 style="margin-top:12px" dir="' + svcD() + '" data-no-i18n>' + escapeHtml(svcTxt(svcF(s,'title'))) + '</h1>'
    + '<div class="svc-meta"><span class="badge">' + escapeHtml(svcCountryName(c)) + '</span>'
    + (rev ? '<span class="svc-rev">' + T2('آخر مراجعة: ','Last reviewed: ') + escapeHtml(rev) + '</span>' : '') + '</div>'
    + svcCard(T2('ما هي الخدمة','What it is'), svcPara(svcF(s,'what')))
    + svcCard(T2('مين يحتاجها','Who needs it'), svcPara(svcF(s,'who')))
    + svcCard(T2('الجهة المسؤولة','Responsible authority'), svcPara(svcF(s,'authority')))
    + svcCard(T2('المراحل','Stages'), svcStages(svcF(s,'stages')))
    + svcCard(T2('الخطوات','Steps'), svcSteps(svcF(s,'steps')))
    + svcCard(T2('المستندات المطلوبة','Documents needed'), svcDocs(svcF(s,'documents')))
    + svcCard(T2('الرسوم والمدة','Fees and timing'), feeBody)
    + (svcTxt(svcF(s,'varies')) ? '<div class="card svc-note"><h3>' + T2('يختلف حسب المدينة','Varies by city') + '</h3><p dir="' + svcD() + '" data-no-i18n style="margin:0">' + escapeHtml(svcTxt(svcF(s,'varies'))) + '</p></div>' : '')
    + (unver.length ? '<div class="card svc-check"><h3>' + T2('لازم تتأكد','Check this yourself') + '</h3><ul class="svc-stages" dir="' + svcD() + '" data-no-i18n>' + unver.map(function(x){ return '<li>' + escapeHtml(x) + '</li>'; }).join('') + '</ul></div>' : '')
    + official + extraHtml
    + '</div>';
}
EXT.views.svc = function(){
  if(!SVC.data && !SVC.failed){
    if(!SVC.loading) svcLoad();
    return '<div class="container"><h1>' + T2('أدلة الخدمات','Service guides') + '</h1><div class="empty">' + T2('جارٍ تحميل الأدلة…','Loading the guides…') + '</div></div>';
  }
  if(SVC.failed){
    return '<div class="container"><h1>' + T2('أدلة الخدمات','Service guides') + '</h1><div class="empty">' + T2('تعذّر تحميل الأدلة. اتأكد من الاتصال وجرّب تاني.','Could not load the guides. Check your connection and try again.')
      + '<div class="row" style="justify-content:center;margin-top:10px"><button class="btn btn-primary btn-sm" type="button" data-action="x_svcRetry">' + T2('إعادة المحاولة','Try again') + '</button></div></div></div>';
  }
  const cs = svcCountries();
  const cur = svcCurrent();
  if(!cur){
    return '<div class="container"><h1>' + T2('أدلة الخدمات','Service guides') + '</h1>'
      + '<p class="muted">' + T2('الأوراق والإجراءات الرسمية في الدولة اللي انت فيها، خطوة بخطوة.','Official paperwork and procedures for the country you are in, step by step.') + '</p>'
      + '<div class="empty">' + T2('مفيش أدلة منشورة لسه. كل دليل بيتضاف بعد مراجعة المصادر الرسمية للدولة.','No guides published yet. Each one is added after its official sources are reviewed.') + '</div></div>';
  }
  const openId = SVC.open;
  const open = openId ? (cur.services || []).filter(function(s){ return s && svcTxt(s.id) === openId; })[0] : null;
  if(open) return svcDetail(cur, open);
  const rev = svcReviewedLabel(SVC.data && SVC.data.reviewed);
  const items = (cur.services || []).filter(function(s){ return s && svcTxt(svcF(s,'title')); }).map(function(s){
    const n = svcStepCount(s);
    return '<button type="button" class="svc-item" data-action="x_svcOpen" data-id="' + escapeHtml(svcTxt(s.id)) + '">'
      + '<span class="svc-ico" aria-hidden="true">' + ic(svcIconName(svcTxt(s.id))) + '</span>'
      + '<div class="svc-item-h"><strong dir="' + svcD() + '" data-no-i18n>' + escapeHtml(svcTxt(svcF(s,'title'))) + '</strong>' + (n ? '<span class="badge">' + svcStepLabel(n) + '</span>' : '') + '</div>'
      + (svcTxt(svcF(s,'who')) ? '<p class="svc-item-who" dir="' + svcD() + '" data-no-i18n>' + escapeHtml(cutText(svcF(s,'who'), 130)) + '</p>' : '')
      + (rev ? '<p class="svc-item-rev">' + T2('آخر مراجعة: ','Last reviewed: ') + escapeHtml(rev) + '</p>' : '')
      + '</button>';
  }).join('');
  return '<div class="container">'
    + '<h1>' + T2('أدلة الخدمات','Service guides') + '</h1>'
    + '<p class="muted">' + T2('الأوراق والإجراءات الرسمية في الدولة اللي انت فيها، خطوة بخطوة، وكل دليل بلينك الجهة الرسمية.','Official paperwork and procedures for your country, step by step, with the official link for each guide.') + '</p>'
    + (cs.length > 1 ? '<div class="chips wrap">' + cs.map(function(c){
        return '<button type="button" class="' + (c.code === cur.code ? 'active' : '') + '" data-action="x_svcCountry" data-c="' + escapeHtml(svcTxt(c.code)) + '">' + escapeHtml(svcCountryName(c)) + '</button>';
      }).join('') + '</div>' : '')
    + (rev ? '<p class="svc-rev" style="margin:0 0 10px">' + T2('آخر مراجعة: ','Last reviewed: ') + escapeHtml(rev) + '</p>' : '')
    + (items || '<div class="empty">' + T2('مفيش خدمات منشورة للدولة دي لسه.','No services published for this country yet.') + '</div>')
    + '</div>';
};
EXT.actions.x_svcCountry = function(el){ SVC.country = el.c || ''; SVC.open = ''; render(); window.scrollTo(0,0); };
EXT.actions.x_svcOpen = function(el){ SVC.open = el.id || ''; render(); window.scrollTo(0,0); };
EXT.actions.x_svcBack = function(){ SVC.open = ''; render(); window.scrollTo(0,0); };
EXT.actions.x_svcRetry = function(){ SVC.data = null; SVC.failed = false; render(); };
/* ===================== دليل البلد: الإقامة والتأشيرة والفلوس وأول شهر ===================== */
/* المحتوى كله في country-guide.json: إضافة دولة = إضافة بيانات، بدون تعديل الكود.
   كل معلومة معاها مصدرها الرسمي (رابط https) وتاريخ الصفحة لو مكتوب عليها.
   مفيش رقم أو مدة أو رسم من غير مصدر: اللي مش متأكد منه بيتشال بدل ما يتقدر. */
const CG = {data:null, loading:false, failed:false, country:'', topic:'all'};
function cgTxt(v){ return (v === null || v === undefined) ? '' : String(v).trim(); }
function cgArr(v){ return Array.isArray(v) ? v.map(cgTxt).filter(function(x){ return x; }) : []; }
function cgEn(){ try { return (typeof gmEn === 'function') && gmEn(); } catch(e){ return false; } }
/* 2026-12-13 -> ١٣ ديسمبر ٢٠٢٦ (وبالإنجليزي لو اللغة إنجليزي) */
function cgDate(iso){
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if(!m) return '';
  const en = cgEn();
  const tbl = en ? ((typeof SVC_MONTHS_EN !== 'undefined') ? SVC_MONTHS_EN : null) : ((typeof SVC_MONTHS !== 'undefined') ? SVC_MONTHS : null);
  const mm = (tbl && tbl[m[2]]) ? tbl[m[2]] : m[2];
  return Number(m[3]) + ' ' + mm + ' ' + m[1];
}
async function cgLoad(){
  if(CG.loading) return;
  CG.loading = true;
  try {
    const r = await fetch('country-guide.json?v=' + (window.GM_BUILD || '90'), {cache:'no-cache'});
    if(!r.ok) throw new Error('http ' + r.status);
    const j = await r.json();
    if(!j || typeof j !== 'object' || !Array.isArray(j.countries)) throw new Error('bad shape');
    CG.data = j; CG.failed = false;
  } catch(e){
    CG.failed = true;
  } finally {
    CG.loading = false;
    if(state.view === 'cg') render();
    try { if(state.view === 'search') gsRefresh(); } catch(e){}
  }
}
function cgCountries(){
  const cs = (CG.data && Array.isArray(CG.data.countries)) ? CG.data.countries : [];
  return cs.filter(function(c){ return c && cgTxt(c.code) && cgTxt(c.name_ar) && cgArr(c.topics).length; });
}
function cgTopics(c){ return c ? (Array.isArray(c.topics) ? c.topics.filter(function(t){ return t && cgTxt(t.id) && cgTxt(t.title_ar); }) : []) : []; }
function cgCurrent(){
  const cs = cgCountries();
  if(!cs.length) return null;
  let c = cs.filter(function(x){ return x.code === CG.country; })[0];
  if(!c){
    const home = (data.profile && data.profile.country) || '';
    c = cs.filter(function(x){ return x.name_ar === home; })[0] || cs[0];
  }
  CG.country = c.code;
  return c;
}
function cgCountryName(c){
  const ar = cgTxt(c && c.name_ar);
  if(!cgEn()) return ar;
  try { const n = new Intl.DisplayNames(['en'], {type:'region'}).of(cgTxt(c && c.code).toUpperCase()); return n || ar; } catch(e){ return ar; }
}
function cgHost(u){ try { return new URL(u).host.replace(/^www\./, ''); } catch(e){ return ''; } }
function cgPick(obj, base){
  /* the English text is used only where it exists, so a country that is not translated yet still reads correctly in Arabic */
  if(cgEn() && obj){
    const e = obj[base + '_en'];
    if(e && (Array.isArray(e) ? e.length : cgTxt(e))) return e;
  }
  return obj ? obj[base + '_ar'] : '';
}
function cgHasEn(c){
  if(!c || !Array.isArray(c.topics)) return false;
  return c.topics.some(function(t){ return cgTxt(t.lead_en) || cgArr(t.points_en).length || cgArr(t.steps_en).length || cgArr(t.watch_en).length; });
}
function cgP(v, isEn){
  const t = cgTxt(v);
  if(!t) return '';
  return isEn ? '<p style="margin:0">' + escapeHtml(t) + '</p>' : '<p dir="rtl" data-no-i18n style="margin:0">' + escapeHtml(t) + '</p>';
}
function cgList(items, cls, isEn){
  const xs = cgArr(items);
  if(!xs.length) return '';
  const attrs = isEn ? '' : ' dir="rtl" data-no-i18n';
  return '<ul class="' + cls + '"' + attrs + '>' + xs.map(function(x){ return '<li>' + escapeHtml(x) + '</li>'; }).join('') + '</ul>';
}
function cgSteps(items, isEn){
  const xs = cgArr(items);
  if(!xs.length) return '';
  const attrs = isEn ? '' : ' dir="rtl" data-no-i18n';
  return '<ol class="svc-steps"' + attrs + '>' + xs.map(function(x){ return '<li>' + escapeHtml(String(x).replace(/^\s*\d+\s*[.)\-]\s*/, '')) + '</li>'; }).join('') + '</ol>';
}
function cgSources(t){
  const xs = (t && Array.isArray(t.sources)) ? t.sources.filter(function(s){ return s && /^https:\/\//i.test(cgTxt(s.url)); }) : [];
  if(!xs.length) return '';
  return '<div class="cg-src"><p class="cg-src-h">' + T2('المصدر الرسمي', 'Official source') + '</p>'
    + xs.map(function(s){
        const d = cgDate(s.date);
        return '<a class="cg-src-a" href="' + escapeHtml(cgTxt(s.url)) + '" target="_blank" rel="noopener noreferrer">'
          + (cgEn() && cgTxt(s.name_en)
              ? '<span class="cg-src-n">' + escapeHtml(cgTxt(s.name_en)) + '</span>'
              : '<span class="cg-src-n" dir="rtl" data-no-i18n>' + escapeHtml(cgTxt(s.name_ar) || cgHost(s.url)) + '</span>')
          + '<span class="cg-src-u"><span dir="ltr" style="unicode-bidi:isolate">' + escapeHtml(cgHost(s.url)) + '</span> ↗</span>'
          + (d ? '<span class="cg-src-d">' + T2('الصفحة آخر تحديث: ', 'Page last updated: ') + escapeHtml(d) + '</span>' : '')
          + '</a>';
      }).join('') + '</div>';
}
function cgTopicCard(t){
  const isEn = cgEn() && !!(cgTxt(t.lead_en) || cgArr(t.points_en).length || cgArr(t.steps_en).length || cgArr(t.watch_en).length);
  const watch = cgPick(t, 'watch');
  return '<div class="card cg-topic">'
    + '<div class="cg-topic-h">' + ic(cgTxt(t.icon) || 'docs') + '<h2>' + T2(cgTxt(t.title_ar), cgTxt(t.title_en) || cgTxt(t.title_ar)) + '</h2></div>'
    + cgP(cgPick(t, 'lead'), isEn)
    + cgList(cgPick(t, 'points'), 'svc-stages', isEn)
    + cgSteps(cgPick(t, 'steps'), isEn)
    + (cgArr(watch).length ? '<div class="card svc-note cg-watch"><h3>' + T2('خد بالك', 'Watch out') + '</h3>' + cgList(watch, 'svc-stages', isEn) + '</div>' : '')
    + cgSources(t)
    + '</div>';
}
EXT.views.cg = function(){
  if(!CG.data && !CG.failed){
    if(!CG.loading) cgLoad();
    return '<div class="container"><h1>' + T2('دليل البلد', 'Country guide') + '</h1><div class="empty">' + T2('جارٍ تحميل الدليل…', 'Loading the guide…') + '</div></div>';
  }
  if(CG.failed){
    return '<div class="container"><h1>' + T2('دليل البلد', 'Country guide') + '</h1>'
      + '<div class="empty">' + T2('تعذّر تحميل الدليل. اتأكد من الاتصال وجرّب تاني.', 'Could not load the guide. Check your connection and try again.')
      + '<div class="row" style="justify-content:center;margin-top:10px"><button class="btn btn-primary btn-sm" type="button" data-action="x_cgRetry">' + T2('إعادة المحاولة', 'Try again') + '</button></div></div></div>';
  }
  const cs = cgCountries();
  const cur = cgCurrent();
  if(!cur){
    return '<div class="container"><h1>' + T2('دليل البلد', 'Country guide') + '</h1>'
      + '<div class="empty">' + T2('مفيش دول منشورة لسه.', 'No countries published yet.') + '</div></div>';
  }
  const topics = cgTopics(cur);
  const shown = (CG.topic && CG.topic !== 'all') ? topics.filter(function(t){ return cgTxt(t.id) === CG.topic; }) : topics;
  const notice = cgEn() ? cgTxt(CG.data.notice_en) : cgTxt(CG.data.notice_ar);
  const rev = cgDate(cur.reviewed || CG.data.reviewed);
  const head = '<h1>' + T2('دليل البلد', 'Country guide') + '</h1>'
    + '<p class="muted">' + T2('اختار الدولة، وهتلاقي الإقامة والتأشيرة وتحويل الفلوس وأول شهر في مكان واحد، وكل معلومة بمصدرها الرسمي.', 'Pick a country: residence, visa, sending money and your first month in one place, each fact with its official source.') + '</p>'
    + (notice ? ('<div class="demo-banner"' + (cgEn() ? '' : ' dir="rtl" data-no-i18n') + '>' + escapeHtml(notice) + '</div>') : '');
  const countryChips = '<div class="chips wrap">' + cs.map(function(c){
      return '<button type="button" class="' + (c.code === cur.code ? 'active' : '') + '" data-action="x_cgCountry" data-c="' + escapeHtml(cgTxt(c.code)) + '">' + escapeHtml(cgCountryName(c)) + '</button>';
    }).join('') + '</div>';
  const topicChips = '<div class="chips wrap cg-tchips">'
    + '<button type="button" class="' + (CG.topic === 'all' ? 'active' : '') + '" data-action="x_cgTopic" data-t="all">' + T2('الكل', 'All') + '</button>'
    + topics.map(function(t){
        return '<button type="button" class="' + (CG.topic === cgTxt(t.id) ? 'active' : '') + '" data-action="x_cgTopic" data-t="' + escapeHtml(cgTxt(t.id)) + '">' + T2(cgTxt(t.title_ar), cgTxt(t.title_en) || cgTxt(t.title_ar)) + '</button>';
      }).join('') + '</div>';
  const intro = '<div class="card cg-intro"><div class="cg-intro-h"><b>' + escapeHtml(cgCountryName(cur)) + '</b>'
    + (rev ? '<span class="svc-rev">' + T2('آخر تحديث: ', 'Last updated: ') + escapeHtml(rev) + '</span>' : '') + '</div>'
    + (cgEn() && cgTxt(cur.intro_en)
        ? '<p style="margin:8px 0 0">' + escapeHtml(cgTxt(cur.intro_en)) + '</p>'
        : (cgTxt(cur.intro_ar) ? '<p dir="rtl" data-no-i18n style="margin:8px 0 0">' + escapeHtml(cgTxt(cur.intro_ar)) + '</p>' : '')) + '</div>';
  const enNote = (cgEn() && !cgHasEn(cur)) ? '<p class="muted small" dir="ltr" style="text-align:start">' + T2('', 'This country\'s guide text is still in Arabic. The official links are in the country\'s own language.') + '</p>' : '';
  return '<div class="container">' + head + countryChips + intro + topicChips + enNote
    + (shown.length ? shown.map(cgTopicCard).join('') : '<div class="empty">' + T2('مفيش محتوى للقسم ده.', 'Nothing here yet.') + '</div>')
    + '<p class="muted small">' + T2('الدليل بيغطي ' + cs.length + ' دول دلوقتي، والباقي بيتضاف بعد مراجعة مصادره الرسمية.', 'The guide covers ' + cs.length + ' countries so far; the rest are added after their official sources are reviewed.') + '</p>'
    + '</div>';
};
EXT.actions.x_cgCountry = function(el){ CG.country = el.c || ''; CG.topic = 'all'; render(); window.scrollTo(0,0); };
EXT.actions.x_cgTopic = function(el){ CG.topic = el.t || 'all'; render(); };
EXT.actions.x_cgRetry = function(){ CG.data = null; CG.failed = false; render(); };

/* ===================== تعلّم اللغة ===================== */
/* المحتوى كله في language-content.json: إضافة لغة أو وحدة = إضافة بيانات، بدون تعديل الكود.
   الحقول: courses[].code/name_ar/speech/levels[].code,title_ar,units[].id,title_ar,goal_ar,
   vocab[].target,ar,roman | sentences[].target,ar | exercises[].q,options[],answer,explain_ar
   + phrasebook[].target,ar,category_ar */
const LNG = {data:null, en:null, loading:false, failed:false, course:'', unit:'', screen:'list', quiz:null, flip:{}};
const LNG_KEY = 'gm_lang_progress_v1';
const LNG_COUNTRY = {'إيطاليا':'IT','ايطاليا':'IT','ITALY':'IT','ألمانيا':'DE','المانيا':'DE','GERMANY':'DE'};
function lngTxt(v){ return (v === null || v === undefined) ? '' : String(v).trim(); }
function lngArr(v){ return Array.isArray(v) ? v : []; }
/* النسخة الإنجليزية من محتوى اللغة: language-en.json مفهرسة بكود اللغة وid الوحدة */
function lngDir(){ return (typeof gmEn === 'function' && gmEn()) ? 'ltr' : 'rtl'; }
function lngEnLang(){
  if(typeof gmEn !== 'function' || !gmEn() || !LNG.en || !LNG.en.langs) return null;
  return LNG.en.langs[String(LNG.course || '').toLowerCase()] || null;
}
function lngEnUnit(u){
  const L = lngEnLang(); const id = lngUnitId(u);
  return (L && L.units && L.units[id]) || null;
}
function lngLbl(ar, en){ return (typeof gmEn === 'function' && gmEn() && lngTxt(en)) ? lngTxt(en) : lngTxt(ar); }
function lngLvlName(l){
  const L = lngEnLang(); const k = lngTxt(l && (l.code || l.id));
  return lngLbl(lngTxt(l && l.title_ar), (L && L.levels) ? L.levels[k] : '');
}
function lngProgress(){ try { return JSON.parse(localStorage.getItem(LNG_KEY) || '{}') || {}; } catch(e){ return {}; } }
function lngSetProgress(id, rec){ const p = lngProgress(); p[id] = rec; try { localStorage.setItem(LNG_KEY, JSON.stringify(p)); } catch(e){} }
function lngCourses(){
  const src = (LNG.data && lngArr(LNG.data.languages).length) ? LNG.data.languages : lngArr(LNG.data && LNG.data.courses);
  return src.filter(function(c){ return c && (lngTxt(c.code) || lngTxt(c.name_ar)); });
}
function lngCode(c){ return lngTxt(c && (c.code || c.name_ar)).toUpperCase(); }
function lngName(c){
  const code = lngCode(c);
  const en = (c && (c.name_en || c.english)) || ({IT: 'Italian', DE: 'German', FR: 'French', ES: 'Spanish', EN: 'English'})[code] || '';
  if(typeof gmEn === 'function' && gmEn() && en) return en;
  return lngTxt(c && (c.name_ar || c.code));
}
function lngSpeech(c){ return lngTxt(c && c.speech) || (lngCode(c) === 'DE' ? 'de-DE' : 'it-IT'); }
function lngCurrentCourse(){
  const cs = lngCourses();
  if(!cs.length) return null;
  let c = cs.filter(function(x){ return lngCode(x) === lngCode({code: LNG.course}); })[0];
  if(!c){
    const home = lngTxt(data.profile && data.profile.country);
    const want = LNG_COUNTRY[home.toUpperCase()] || LNG_COUNTRY[home] || '';
    c = cs.filter(function(x){ return want && lngCode(x) === want; })[0]
      || cs.filter(function(x){ return home && lngTxt(x.country_ar) === home; })[0]
      || cs[0];
  }
  LNG.course = lngTxt(c.code || c.name_ar);
  return c;
}
function lngLevels(c){ return lngArr(c && c.levels).filter(function(l){ return l && lngArr(l.units).length; }); }
function lngAllUnits(c){
  const out = [];
  lngLevels(c).forEach(function(l){ lngArr(l.units).forEach(function(u){ if(u) out.push({level:l, unit:u}); }); });
  return out;
}
function lngUnitId(u){ return lngTxt(u && (u.id || u.code || u.title_ar)); }
function lngFindUnit(c, id){
  const all = lngAllUnits(c);
  for(let i = 0; i < all.length; i++){ if(lngUnitId(all[i].unit) === id) return all[i]; }
  return null;
}
function lngVocab(u){
  const eu = lngEnUnit(u), evs = eu ? lngArr(eu.vocab) : [];
  return lngArr(u && u.vocab).map(function(v, i){
    const ev = evs[i] || null;
    return {target: lngTxt(v.t || v.target || v.word || v.it || v.de), ar: lngLbl(lngTxt(v.ar || v.meaning_ar || v.translation_ar), ev && ev.en), roman: eu ? '' : lngTxt(v.p || v.roman || v.pron_ar)};
  }).filter(function(v){ return v.target; });
}
function lngSentences(u){
  const eu = lngEnUnit(u), ess = eu ? lngArr(eu.sentences) : [];
  return lngArr(u && u.sentences).map(function(s, i){
    const es = ess[i] || null;
    return {target: lngTxt(s.t || s.target || s.text || s.sentence), ar: lngLbl(lngTxt(s.ar || s.translation_ar), es && es.en)};
  }).filter(function(s){ return s.target; });
}
function lngExercises(u){
  const eu = lngEnUnit(u), exs = eu ? lngArr(eu.exercises) : [];
  return lngArr(u && u.exercises).map(function(ex, xi){
    const ee = exs[xi] || null;
    const opts = lngArr(ex.options || ex.choices).map(lngTxt).filter(Boolean);
    let ans = ex.answer;
    if(typeof ans === 'string'){ const k = opts.indexOf(lngTxt(ans)); ans = k >= 0 ? k : 0; }
    ans = Number(ans);
    if(!isFinite(ans) || ans < 0 || ans >= opts.length) ans = 0;
    return {q: lngLbl(lngTxt(ex.q || ex.prompt || ex.question_ar || ex.q_ar), ee && ee.q), options: opts, answer: ans, explain: lngLbl(lngTxt(ex.explain_ar || ex.explanation_ar), ee && ee.explain)};
  }).filter(function(ex){ return ex.q && ex.options.length >= 2; });
}
/* الصوت: ملفات صوتية جاهزة (audio/<لغة>/<hash>.mp3، أصوات Piper بترخيص CC0) هي الأساس لأنها بتشتغل على أي جهاز.
   لو الملف مش موجود أو ما اتشغلش نرجع لصوت الجهاز (speechSynthesis)، ولو ده كمان فشل نظهر رسالة واضحة. */
const LNG_AUDIO = {cur:null};
function lngHash(str){
  let x = 2166136261, bytes;
  try { bytes = new TextEncoder().encode(str); } catch(e){ const b = unescape(encodeURIComponent(str)); bytes = []; for(let k = 0; k < b.length; k++) bytes.push(b.charCodeAt(k)); }
  for(let k = 0; k < bytes.length; k++){ x ^= bytes[k]; x = Math.imul(x, 16777619) >>> 0; }
  return ('00000000' + (x >>> 0).toString(16)).slice(-8);
}
function lngSayTts(t, lang, cb){
  try {
    if(!('speechSynthesis' in window) || !window.SpeechSynthesisUtterance){ cb(false); return; }
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = lang || 'it-IT';
    u.rate = 0.9;
    const vs = synth.getVoices() || [];
    const base = u.lang.split('-')[0].toLowerCase();
    const v = vs.filter(function(x){ return (x.lang || '').toLowerCase() === u.lang.toLowerCase(); })[0]
      || vs.filter(function(x){ return (x.lang || '').toLowerCase().indexOf(base) === 0; })[0];
    if(v) u.voice = v;
    let started = false, ended = false;
    u.onstart = function(){ started = true; };
    u.onend = function(){ ended = true; };
    u.onerror = function(){ if(!started && !ended){ ended = true; cb(false); } };
    synth.speak(u);
    setTimeout(function(){ if(!started && !ended && !synth.speaking){ ended = true; cb(false); } }, 3500);
    cb(true);
  } catch(e){ cb(false); }
}
function lngSay(text, lang){
  const t = lngTxt(text);
  if(!t) return false;
  const code = String(lang || 'it-IT').slice(0, 2).toLowerCase();
  try { if(LNG_AUDIO.cur){ LNG_AUDIO.cur.pause(); LNG_AUDIO.cur = null; } } catch(e){}
  try { if('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch(e){}
  let tried = false;
  function fallback(){
    if(tried) return; tried = true;
    let reported = false;
    lngSayTts(t, lang, function(ok){
      if(ok || reported) return; reported = true;
      toast(T2('مفيش صوت متاح للنطق على جهازك. جرّب تثبّت محرك النطق (Text-to-speech) من إعدادات الموبايل، أو اتأكد إن الصوت مش مكتوم.', 'No voice available on this device. Install a text-to-speech engine in your phone settings, and check the volume is not muted.'), 'error');
    });
  }
  if(code === 'it' || code === 'de'){
    try {
      const a = new Audio('audio/' + code + '/' + lngHash(t) + '.mp3');
      LNG_AUDIO.cur = a;
      a.addEventListener('error', fallback);
      const p = a.play();
      if(p && p.catch) p.catch(function(){ fallback(); });
      return true;
    } catch(e){}
  }
  fallback();
  return true;
}
function lngPct(){
  const c = lngCurrentCourse(); if(!c) return {done:0, total:0, pct:0};
  const p = lngProgress();
  const all = lngAllUnits(c);
  const done = all.filter(function(x){ return p[lngUnitId(x.unit)] && p[lngUnitId(x.unit)].done; }).length;
  return {done: done, total: all.length, pct: all.length ? Math.round(done * 100 / all.length) : 0};
}
function lngQCount(n){
  if(!n) return '';
  const ar = n === 1 ? 'سؤال واحد' : n === 2 ? 'سؤالان' : (n >= 3 && n <= 10) ? n + ' أسئلة' : n + ' سؤالًا';
  return T2(ar, n === 1 ? '1 question' : n + ' questions');
}
function lngWordCount(n){
  if(!n) return '';
  const ar = n === 1 ? 'كلمة واحدة' : n === 2 ? 'كلمتان' : (n >= 3 && n <= 10) ? n + ' كلمات' : n + ' كلمة';
  return T2(ar, n === 1 ? '1 word' : n + ' words');
}
function lngSpkBtn(text, lang, cls){
  return '<button type="button" class="lng-spk' + (cls ? ' ' + cls : '') + '" data-action="x_lngSay" data-t="' + escapeHtml(text) + '" data-l="' + escapeHtml(lang) + '" aria-label="' + T2('اسمع','Listen') + '">' + ic('speaker') + '</button>';
}
async function lngLoad(){
  if(LNG.loading) return;
  LNG.loading = true;
  try {
    const r = await fetch('language-content.json?v=' + (window.GM_BUILD || '90'), {cache:'no-cache'});
    if(!r.ok) throw new Error('http ' + r.status);
    const j = await r.json();
    if(!j || typeof j !== 'object' || (!Array.isArray(j.languages) && !Array.isArray(j.courses))) throw new Error('bad shape');
    LNG.data = j; LNG.failed = false;
    if(typeof gmEn === 'function' && gmEn()){
      try {
        const re = await fetch('language-en.json?v=' + (window.GM_BUILD || '90'), {cache:'no-cache'});
        if(re.ok){ const je = await re.json(); LNG.en = (je && je.langs) ? je : null; }
      } catch(e2){ LNG.en = null; }
    }
  } catch(e){
    LNG.failed = true;
  } finally {
    LNG.loading = false;
    if(state.view === 'lang') render();
    try { if(state.view === 'search') gsRefresh(); } catch(e){}
  }
}
function lngQuizStart(u){
  const exs = lngExercises(u);
  LNG.quiz = exs.length ? {i:0, picked:null, score:0, total:exs.length, done:false} : null;
  render();
  window.scrollTo(0,0);
}
function lngList(){
  const cs = lngCourses();
  const cur = lngCurrentCourse();
  if(!cur){
    return '<div class="container"><h1>' + T2('تعلّم اللغة','Learn the language') + '</h1>'
      + '<p class="muted">' + T2('كلمات وجمل وتمارين قصيرة كل يوم، بالإيطالي والألماني.','Short words, sentences and exercises every day, in Italian and German.') + '</p>'
      + '<div class="empty">' + T2('المحتوى لسه بيتجهز، وهتلاقيه هنا قريب.','The content is still being prepared and will be here soon.') + '</div></div>';
  }
  const p = lngPct();
  const prog = lngProgress();
  const speech = lngSpeech(cur);
  const levels = lngLevels(cur).map(function(l){
    const rows = lngArr(l.units).map(function(u, ui){
      const id = lngUnitId(u), rec = prog[id] || {};
      const exs = lngExercises(u).length;
      const ico = lngTxt(u.icon);
      return '<button type="button" class="lng-unit' + (rec.done ? ' done' : '') + '" data-action="x_lngUnit" data-id="' + escapeHtml(id) + '">'
        + '<span class="lng-unit-t" dir="' + lngDir() + '" data-no-i18n>' + (ico ? '<span class="lng-unit-ico" aria-hidden="true">' + (lngIcoName(ico) ? ic(lngIcoName(ico)) : escapeHtml(ico)) + '</span> ' : '') + escapeHtml((ui + 1) + '. ' + (lngLbl(lngTxt(u.title_ar), (lngEnUnit(u) || {}).title) || T2('وحدة','Unit'))) + '</span>'
        + '<span class="lng-unit-m">' + escapeHtml(lngWordCount(lngVocab(u).length)) + '</span>'
        + '<span class="lng-unit-badge">' + (rec.done ? '<span dir="ltr">' + escapeHtml((rec.score || 0) + '/' + (rec.total || exs)) + '</span>' : escapeHtml(lngQCount(exs))) + '</span>'
        + '</button>';
    }).join('');
    return '<div class="lng-level"><div class="lng-level-h"><span class="badge">' + escapeHtml((lngTxt(l.code) || lngTxt(l.id) || '').toUpperCase()) + '</span><strong dir="' + lngDir() + '" data-no-i18n>' + escapeHtml(lngLvlName(l) || lngTxt(l.code) || '') + '</strong></div>' + rows + '</div>';
  }).join('');
  return '<div class="container">'
    + '<h1>' + T2('تعلّم اللغة','Learn the language') + '</h1>'
    + '<p class="muted">' + T2('كلمات وجمل وتمارين قصيرة، وكل كلمة بتتسمع بصوت البلد.','Short words, sentences and exercises, and every word can be heard out loud.') + '</p>'
    + (cs.length > 1 ? '<div class="chips wrap">' + cs.map(function(c){
        return '<button type="button" class="' + (lngCode(c) === lngCode(cur) ? 'active' : '') + '" data-action="x_lngCourse" data-c="' + escapeHtml(lngTxt(c.code || c.name_ar)) + '">' + escapeHtml(lngName(c)) + '</button>';
      }).join('') + '</div>' : '')
    + '<div class="card lng-prog"><div class="lng-prog-h"><strong>' + T2('تقدمك','Your progress') + '</strong><span>' + p.pct + '%</span></div>'
    + '<div class="lng-bar"><span style="width:' + p.pct + '%"></span></div>'
    + '<p class="lng-prog-n"><span dir="ltr">' + escapeHtml(p.done + ' / ' + p.total) + '</span> ' + T2('وحدة خلصتها','units done') + '</p></div>'
    + (levels || '<div class="empty">' + T2('مفيش وحدات منشورة للغة دي لسه.','No units published for this language yet.') + '</div>')
    + '<button type="button" class="btn btn-ghost btn-block lng-phr-btn" data-action="x_lngPhrase">' + T2('عبارات النجاة اليومية','Everyday survival phrases') + ' ›</button>'
    + '</div>';
}
function lngUnitScreen(c, found){
  const u = found.unit, lvl = found.level;
  const speech = lngSpeech(c);
  const vocab = lngVocab(u), sents = lngSentences(u), exs = lngExercises(u);
  const uid = lngUnitId(u);
  const rec = lngProgress()[uid] || {};
  const flipKey = uid;
  const cards = vocab.map(function(v, i){
    const on = LNG.flip[flipKey + ':' + i];
    return '<div class="lng-card">'
      + '<button type="button" class="lng-card-b" data-action="x_lngFlip" data-k="' + escapeHtml(flipKey + ':' + i) + '">'
      + '<span class="lng-card-w" dir="ltr">' + escapeHtml(on ? (v.ar || v.target) : v.target) + '</span>'
      + (on && v.roman ? '<span class="lng-card-r" dir="ltr">' + escapeHtml(v.roman) + '</span>' : '')
      + '</button>'
      + lngSpkBtn(v.target, speech)
      + '</div>';
  }).join('');
  const sentRows = sents.map(function(s){
    return '<div class="lng-sent"><div class="lng-sent-t" dir="ltr">' + escapeHtml(s.target) + '</div>'
      + (s.ar ? '<div class="lng-sent-a" dir="' + lngDir() + '" data-no-i18n>' + escapeHtml(s.ar) + '</div>' : '')
      + lngSpkBtn(s.target, speech) + '</div>';
  }).join('');
  let quizHtml = '';
  if(!exs.length){
    quizHtml = '<div class="empty">' + T2('الوحدة دي مفيهاش تمارين لسه.','This unit has no exercises yet.') + '</div>';
  } else if(!LNG.quiz){
    quizHtml = '<button type="button" class="btn btn-primary btn-block" data-action="x_lngQuizStart">' + T2('ابدأ التمرين','Start the exercise') + ' (' + exs.length + ')</button>'
      + (rec.done ? '<p class="lng-prog-n" style="text-align:center;margin-top:8px">' + T2('خلصت الوحدة دي قبل كده بنتيجة ','You finished this unit before with ') + '<span dir="ltr">' + escapeHtml((rec.score || 0) + '/' + (rec.total || exs)) + '</span></p>' : '');
  } else if(LNG.quiz.done){
    const q = LNG.quiz;
    const pct = q.total ? Math.round(q.score * 100 / q.total) : 0;
    quizHtml = '<div class="card lng-score"><strong>' + T2('نتيجتك','Your score') + '</strong>'
      + '<div class="lng-score-n"><span dir="ltr">' + escapeHtml(q.score + ' / ' + q.total) + '</span></div>'
      + '<p class="muted">' + escapeHtml(pct >= 80 ? T2('ممتاز! الوحدة دي اتحفظت.','Excellent, this unit is done.') : pct >= 50 ? T2('كويس، جرّب تسمع الكلمات تاني وتعيد التمرين.','Good. Listen to the words again and retry.') : T2('محتاج مراجعة، اسمع الكلمات وبعدين جرّب تاني.','Needs a review. Listen to the words then try again.')) + '</p>'
      + '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn btn-ghost btn-sm" data-action="x_lngQuizStart">' + T2('أعد التمرين','Retry') + '</button>'
      + '<button type="button" class="btn btn-primary btn-sm" data-action="x_lngBack">' + T2('رجوع للوحدات','Back to units') + '</button></div></div>';
  } else {
    const q = LNG.quiz, ex = exs[q.i] || exs[0];
    const opts = ex.options.map(function(o, i){
      let cls = 'lng-opt';
      if(q.picked !== null && q.picked !== undefined){
        if(i === ex.answer) cls += ' right';
        else if(i === q.picked) cls += ' wrong';
      }
      return '<button type="button" class="' + cls + '" data-action="x_lngPick" data-i="' + i + '"' + ((q.picked !== null && q.picked !== undefined) ? ' disabled' : '') + '>' + escapeHtml(o) + '</button>';
    }).join('');
    quizHtml = '<div class="card lng-quiz">'
      + '<div class="lng-quiz-h"><span>' + T2('سؤال','Question') + ' <span dir="ltr">' + (q.i + 1) + ' / ' + q.total + '</span></span><span dir="ltr">' + escapeHtml(String(q.score)) + ' ✓</span></div>'
      + '<p class="lng-q">' + escapeHtml(ex.q) + '</p>'
      + '<div class="lng-opts">' + opts + '</div>'
      + ((q.picked !== null && q.picked !== undefined)
        ? '<p class="lng-ex">' + escapeHtml(q.picked === ex.answer ? T2('صح','Correct') : T2('الإجابة الصح: ','Correct answer: ') + ex.options[ex.answer]) + (ex.explain ? ' — ' + escapeHtml(ex.explain) : '') + '</p>'
          + '<button type="button" class="btn btn-primary btn-block" data-action="x_lngNext">' + (q.i + 1 < q.total ? T2('التالي','Next') : T2('شوف النتيجة','See your score')) + '</button>'
        : '')
      + '</div>';
  }
  return '<div class="container">'
    + '<button type="button" class="btn btn-ghost btn-sm" data-action="x_lngBack">‹ ' + T2('كل الوحدات','All units') + '</button>'
    + '<h1 style="margin-top:12px" dir="' + lngDir() + '" data-no-i18n>' + escapeHtml(lngLbl(lngTxt(u.title_ar), (lngEnUnit(u) || {}).title) || T2('وحدة','Unit')) + '</h1>'
    + '<div class="lng-meta"><span class="badge">' + escapeHtml(lngName(c)) + '</span><span class="badge">' + escapeHtml((lngTxt(lvl.code) || lngTxt(lvl.id) || '').toUpperCase()) + '</span></div>'
    + (lngLbl(lngTxt(u.goal_ar), (lngEnUnit(u) || {}).goal) ? '<p class="muted" dir="' + lngDir() + '" data-no-i18n>' + escapeHtml(lngLbl(lngTxt(u.goal_ar), (lngEnUnit(u) || {}).goal)) + '</p>' : '')
    + '<div class="card"><h3>' + T2('الكلمات','Words') + '</h3><div class="lng-cards">' + (cards || '<p class="muted">—</p>') + '</div>'
    + '<p class="lng-hint">' + T2('دوس على الكارت تشوف المعنى، ودوس على 🔊 تسمع النطق.','Tap a card for the meaning, tap the speaker to hear it.') + '</p></div>'
    + (sents.length ? '<div class="card"><h3>' + T2('جمل من الحياة','Sentences') + '</h3>' + sentRows + '</div>' : '')
    + '<div class="card"><h3>' + T2('تمرين','Exercise') + '</h3>' + quizHtml + '</div>'
    + '</div>';
}
function lngPhraseScreen(c){
  const speech = lngSpeech(c);
  const ccode = lngCode(c);
  const src = lngArr(c && c.phrasebook).length ? lngArr(c.phrasebook) : lngArr(LNG.data && LNG.data.phrasebook);
  const epb = lngArr((lngEnLang() || {}).phrasebook);
  const list = src.map(function(p, pi){
    const ep = epb[pi] || {};
    return {target: lngTxt(p.t || p.target || p.text), ar: lngLbl(lngTxt(p.ar || p.meaning_ar), ep.en), pron: epb.length ? '' : lngTxt(p.p || p.roman), cat: lngLbl(lngTxt(p.category_ar), ep.cat), lang: lngTxt(p.lang || p.code || p.course).toUpperCase()};
  }).filter(function(p){ return p.target && (!p.lang || p.lang === ccode); });
  if(!list.length){
    return '<div class="container"><button type="button" class="btn btn-ghost btn-sm" data-action="x_lngBack">‹ ' + T2('رجوع','Back') + '</button>'
      + '<h1 style="margin-top:12px">' + T2('عبارات النجاة','Survival phrases') + '</h1><div class="empty">' + T2('العبارات لسه بتتجهز.','The phrases are still being prepared.') + '</div></div>';
  }
  const cats = [];
  list.forEach(function(p){ const k = p.cat || T2('عام','General'); if(cats.indexOf(k) === -1) cats.push(k); });
  const body = cats.map(function(k){
    const rows = list.filter(function(p){ return (p.cat || T2('عام','General')) === k; }).map(function(p){
      return '<div class="lng-phr"><div class="lng-phr-t" dir="ltr">' + escapeHtml(p.target) + '</div>'
        + (p.ar ? '<div class="lng-phr-a" dir="rtl" data-no-i18n>' + escapeHtml(p.ar) + '</div>' : '')
        + (p.pron ? '<div class="lng-phr-p" dir="rtl" data-no-i18n>' + escapeHtml(p.pron) + '</div>' : '') + lngSpkBtn(p.target, speech) + '</div>';
    }).join('');
    return '<div class="card"><h3 dir="' + lngDir() + '" data-no-i18n>' + escapeHtml(k) + '</h3>' + rows + '</div>';
  }).join('');
  return '<div class="container"><button type="button" class="btn btn-ghost btn-sm" data-action="x_lngBack">‹ ' + T2('رجوع','Back') + '</button>'
    + '<h1 style="margin-top:12px">' + T2('عبارات النجاة','Survival phrases') + '</h1>'
    + '<p class="muted">' + T2('عبارات بتفكّك في أول أسبوع، ودوس 🔊 تسمعها.','Phrases that get you through the first week. Tap the speaker to hear them.') + '</p>'
    + body + '</div>';
}
EXT.views.lang = function(){
  if(!LNG.data && !LNG.failed){
    if(!LNG.loading) lngLoad();
    return '<div class="container"><h1>' + T2('تعلّم اللغة','Learn the language') + '</h1><div class="empty">' + T2('جارٍ التحميل…','Loading…') + '</div></div>';
  }
  if(LNG.failed){
    return '<div class="container"><h1>' + T2('تعلّم اللغة','Learn the language') + '</h1>'
      + '<div class="empty">' + T2('تعذّر تحميل المحتوى. اتأكد من الاتصال وجرّب تاني.','Could not load the content. Check your connection and try again.')
      + '<div class="row" style="justify-content:center;margin-top:10px"><button class="btn btn-primary btn-sm" type="button" data-action="x_lngRetry">' + T2('إعادة المحاولة','Try again') + '</button></div></div></div>';
  }
  const c = lngCurrentCourse();
  if(!c) return lngList();
  if(LNG.screen === 'phrase') return lngPhraseScreen(c);
  const found = LNG.unit ? lngFindUnit(c, LNG.unit) : null;
  if(found) return lngUnitScreen(c, found);
  return lngList();
};
EXT.actions.x_lngCourse = function(el){ LNG.course = el.c || ''; LNG.unit = ''; LNG.screen = 'list'; LNG.quiz = null; render(); window.scrollTo(0,0); };
EXT.actions.x_lngUnit = function(el){ LNG.unit = el.id || ''; LNG.screen = 'unit'; LNG.quiz = null; render(); window.scrollTo(0,0); };
EXT.actions.x_lngBack = function(){ LNG.unit = ''; LNG.screen = 'list'; LNG.quiz = null; render(); window.scrollTo(0,0); };
EXT.actions.x_lngPhrase = function(){ LNG.screen = 'phrase'; render(); window.scrollTo(0,0); };
EXT.actions.x_lngRetry = function(){ LNG.data = null; LNG.failed = false; render(); };
EXT.actions.x_lngFlip = function(el){ const k = el.k || ''; LNG.flip[k] = !LNG.flip[k]; render(); };
EXT.actions.x_lngSay = function(el){ lngSay(el.t || '', el.l || ''); };
EXT.actions.x_lngQuizStart = function(){
  const c = lngCurrentCourse(); const found = c && LNG.unit ? lngFindUnit(c, LNG.unit) : null;
  if(!found) return;
  lngQuizStart(found.unit);
  setTimeout(function(){ const el = document.querySelector('.lng-quiz'); if(el) el.scrollIntoView({block:'center', behavior:'smooth'}); }, 80);
};
EXT.actions.x_lngPick = function(el){
  const q = LNG.quiz; if(!q || q.done || q.picked !== null) return;
  const c = lngCurrentCourse(); const found = c && LNG.unit ? lngFindUnit(c, LNG.unit) : null;
  if(!found) return;
  const exs = lngExercises(found.unit); const ex = exs[q.i]; if(!ex) return;
  const i = Number(el.i); q.picked = isFinite(i) ? i : 0;
  if(q.picked === ex.answer) q.score++;
  render();
};
EXT.actions.x_lngNext = function(){
  const q = LNG.quiz; if(!q) return;
  if(q.i + 1 < q.total){ q.i++; q.picked = null; render(); return; }
  q.done = true;
  const c = lngCurrentCourse(); const found = c && LNG.unit ? lngFindUnit(c, LNG.unit) : null;
  if(found) lngSetProgress(lngUnitId(found.unit), {done: true, score: q.score, total: q.total, at: Date.now()});
  render();
  window.scrollTo(0,0);
};

/* ===== إشعار بوجود نسخة جديدة من التطبيق =====
   بيقارن رقم النسخة اللي على السيرفر بالنسخة اللي شغالة دلوقتي، ويوري شريط صغير
   في اللغة الحالية. الضغط عليه بيجيب النسخة الجديدة ويعيد التحميل. مفيش نافذة بتمنع الاستخدام،
   ومش بيظهر على أول زيارة (مفيش حاجة أحدث) ولا بيكرر نفسه في نفس الدقيقة. */
(function(){
  var U = {cur:String(window.GM_BUILD || ''), busy:false, last:0, reg:null, hadCtl:false};
  function en(){ try { return localStorage.getItem('gm_lang') === 'en'; } catch(e){ return false; } }
  function hide(){ var el = document.getElementById('gmUpd'); if(el && el.parentNode) el.parentNode.removeChild(el); }
  function show(){
    if(document.getElementById('gmUpd')) return;
    var e = en();
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'gmUpd'; b.setAttribute('data-no-i18n', '1'); b.setAttribute('dir', e ? 'ltr' : 'rtl');
    b.innerHTML = '<span>' + (e ? 'A new version of the app is ready' : 'فيه نسخة جديدة من التطبيق') + '</span><b>' + (e ? 'Update' : 'تحديث') + '</b>';
    b.addEventListener('click', apply);
    document.body.appendChild(b);
  }
  function apply(){
    var b = document.getElementById('gmUpd'), e = en();
    if(b){ b.disabled = true; var s = b.querySelector('span'); if(s) s.textContent = e ? 'Updating…' : 'جاري التحديث…'; }
    try { sessionStorage.setItem('gm_upd_at', String(Date.now())); } catch(err){}
    var done = false;
    function go(){ if(done) return; done = true; location.replace(location.pathname + '?u=' + Date.now()); }
    try {
      if(navigator.serviceWorker){ navigator.serviceWorker.addEventListener('controllerchange', function(){ setTimeout(go, 150); }); }
      if(U.reg){ try { U.reg.update(); } catch(err){} }
    } catch(err){}
    setTimeout(go, 6000);
  }
  function check(){
    if(U.busy || navigator.onLine === false) return;
    if(U.last && (Date.now() - U.last) < 120000) return;
    U.busy = true; U.last = Date.now();
    /* لو الطلب اتعلّق (شبكة بطيئة أو الـSW بيثبّت نفسه) منقفلش الفحص للأبد */
    var guard = setTimeout(function(){ U.busy = false; }, 15000);
    fetch('index.html?u=' + Date.now(), {cache:'no-store'}).then(function(r){ return (r && r.ok) ? r.text() : ''; }).then(function(t){
      clearTimeout(guard); U.busy = false;
      var m = /GM_BUILD\s*=\s*'(\d+)'/.exec(t || ''), rb = m ? m[1] : '';
      if(!rb || !U.cur || !(Number(rb) > Number(U.cur))){ hide(); return; }
      var tapped = 0; try { tapped = Number(sessionStorage.getItem('gm_upd_at') || 0); } catch(err){}
      if(tapped && (Date.now() - tapped) < 150000) return;   /* جرّب يحدّث بنفسه حالًا: منزعجهوش تاني على طول */
      show();
    }).catch(function(){ clearTimeout(guard); U.busy = false; });
  }
  window.GM_UPD = {check:check, apply:apply, current:function(){ return U.cur; }};
  if('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')){
    U.hadCtl = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function(){
      if(!U.hadCtl){ U.hadCtl = true; return; }   /* أول تثبيت للـSW: مفيش تحديث */
      setTimeout(check, 600);
    });
    window.addEventListener('load', function(){
      navigator.serviceWorker.register('sw.js').then(function(reg){
        U.reg = reg;
        try { reg.update(); } catch(err){}
        document.addEventListener('visibilitychange', function(){
          if(document.hidden) return;
          try { reg.update(); } catch(err){}
          check();
        });
      }).catch(function(){});
    });
  }
  setTimeout(check, 12000);
  setInterval(check, 30 * 60 * 1000);
})();