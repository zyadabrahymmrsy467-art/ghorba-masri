/* Sweden, tax year 2026, yearly salary to net for an ordinary employee who is a full-year resident,
   under 66 at the start of the year, with no other income and no deductions beyond the standard ones.
   The reader picks their kommun and the card names it on the result.
   Read on 2026-12-29 from Skatteverket:
   - Price base amount (prisbasbelopp) 2026: 59,200 kr.
   - Grundavdrag 2026 (63 kap. 3 § IL), checked against Skatteverket's own published table "Bilaga 1
     grundavdragstabell ej förhöjt grundavdrag 2026": all 487 of its rows reproduce exactly with
       0.423 pbb up to 58,900; +20% of the excess to 161,000; 45,600 flat to 184,900; then -10% of the
     excess down to a floor of 17,400. Amounts round up to whole hundreds while rising, down while falling.
   - Jobbskatteavdrag 2026 for those under 66 (67 kap. 7 § IL, from Skatteverket's guidance): the reduction
     is a base amount less the grundavdrag, times the municipal rate, where the base is
       income, up to 0.91 pbb; 0.91 pbb + 38.74% of the income above it to 3.24 pbb;
       1.813 pbb + 25.1% of the income above 3.24 pbb to 8.08 pbb; 3.027 pbb above that.
   - State tax 20% on taxable income above the 2026 skiktgräns of 660,400 kr.
   - Municipal rates for 2026 for all 290 kommuner, from the statistics bureau's table (SCB, OE0101),
     each one the municipality's part plus its county's part; they reconcile with Skatteverket's own file.
   Not included, and the card says so: the funeral fee and the public-service fee (the withholding tables
   include them, which is why a payslip differs by a little), the higher grundavdrag and the different
   jobbskatteavdrag for those 66 or over, members of the Swedish Church, other income, capital, deductions
   such as mortgage interest or travel, and any adjustment decision from Skatteverket. */
(function(){
  var Y = 2026, PBB = 59200, SKIKT = 660400, STATE_RATE = 0.20;
  var GA_FLAT = 25100, GA_MAX = 45600, GA_MIN = 17400;
  function up100(x){ return Math.ceil(x / 100) * 100; }
  function down100(x){ return Math.floor(x / 100) * 100; }
  function grundavdrag(income){
    if(income <= 58900) return GA_FLAT;
    if(income <= 161000) return up100(GA_FLAT + 0.20 * (income - 58900));
    if(income <= 184900) return GA_MAX;
    return Math.max(GA_MIN, down100(GA_MAX - 0.10 * (income - 184900)));
  }
  function jsaBase(ai){
    if(ai <= 0.91 * PBB) return ai;
    if(ai <= 3.24 * PBB) return 0.91 * PBB + 0.3874 * (ai - 0.91 * PBB);
    if(ai <= 8.08 * PBB) return 1.813 * PBB + 0.251 * (ai - 3.24 * PBB);
    return 3.027 * PBB;
  }
  function r2(n){ return Math.round(n * 100) / 100; }
  function calc(gross, rate){
    gross = Math.max(0, Number(gross) || 0);
    rate = Number(rate) || 0;
    var k = rate / 100;
    var ga = grundavdrag(gross);
    var taxable = Math.max(0, gross - ga);
    var municipal = taxable * k;
    var jsa = Math.min(Math.max(0, jsaBase(gross) - ga) * k, municipal);
    var state = STATE_RATE * Math.max(0, taxable - SKIKT);
    var tax = municipal - jsa + state;
    var net = gross - tax;
    return {gross:gross, ga:r2(ga), taxable:r2(taxable), municipal:r2(municipal), jsa:r2(jsa),
      state:r2(state), tax:r2(tax), net:r2(net), month:r2(net / 12), rate:rate,
      pct: gross > 0 ? r2(tax / gross * 100) : 0};
  }
  var RATES = null, loading = false;
  function loadRates(){
    if(loading || RATES) return;
    loading = true;
    fetch('js/kommun-rates-2026.json', {cache:'force-cache'})
      .then(function(r){ if(!r.ok) throw 0; return r.json(); })
      .then(function(j){
        var out = {};
        var all = j.rates || {};
        for(var name in all){
          if(all[name] && String(all[name].code || '').length === 4) out[name] = all[name];
        }
        RATES = out; loading = false;
        try { if(state && state.view === 'country') render(); } catch(e){}
      })
      .catch(function(){ loading = false; });
  }
  function en(){ try { return localStorage.getItem('gm_lang') === 'en'; } catch(e){ return false; } }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function money(n){ return Math.round(n).toLocaleString('sv-SE') + ' kr'; }
  function row(l, v, strong){
    return '<div class="row" style="justify-content:space-between;gap:10px;padding:5px 0;' + (strong ? 'border-top:1px solid var(--line,#e5e7eb);margin-top:4px;font-weight:600' : '') + '">'
      + '<span class="small">' + esc(l) + '</span><span class="small" dir="ltr" data-no-i18n style="white-space:nowrap">' + esc(v) + '</span></div>';
  }
  function result(g, kommun){
    var e = en();
    return row(e ? 'Gross a year' : 'الإجمالي في السنة', money(g.gross))
      + row(e ? 'Kommun' : 'البلدية', kommun + ' — ' + g.rate.toFixed(2) + ' %')
      + row(e ? 'Standard deduction (grundavdrag)' : 'الخصم الأساسي (grundavdrag)', '− ' + money(g.ga))
      + row(e ? 'Taxable income' : 'الدخل الخاضع للضريبة', money(g.taxable))
      + row(e ? 'Municipal tax' : 'ضريبة البلدية', '− ' + money(g.municipal))
      + row(e ? 'Work-income credit (jobbskatteavdrag)' : 'خصم دخل العمل (jobbskatteavdrag)', '+ ' + money(g.jsa))
      + (g.state > 0 ? row(e ? 'State tax, 20% above 660,400' : 'ضريبة الدولة 20% فوق 660,400', '− ' + money(g.state)) : '')
      + row(e ? 'Total tax' : 'إجمالي الضريبة', '− ' + money(g.tax), true)
      + row(e ? 'Net a year' : 'الصافي في السنة', money(g.net), true)
      + row(e ? 'Net a month (12 months)' : 'الصافي في الشهر (12 شهر)', money(g.month), true)
      + row(e ? 'Tax as a share of gross' : 'الضريبة كنسبة من الإجمالي', g.pct.toFixed(2) + ' %');
  }
  function options(selected){
    if(!RATES) return '';
    return Object.keys(RATES).sort(function(a, b){ return a.localeCompare(b, 'sv'); }).map(function(n){
      return '<option value="' + esc(n) + '"' + (n === selected ? ' selected' : '') + '>' + esc(n) + ' (' + RATES[n].total.toFixed(2) + ' %)</option>';
    }).join('');
  }
  function html(country){
    var c = String(country || '').trim().toLowerCase();
    if(!(country === 'السويد' || c === 'sweden' || c === 'sverige')) return '';
    loadRates();
    var e = en();
    var selected = (RATES && RATES[state && state.salaryKommunSE]) ? state.salaryKommunSE : 'Stockholm';
    var rate = (RATES && RATES[selected]) ? RATES[selected].total : 30.55;
    var body = RATES
      ? '<label class="field"><span>' + (e ? 'Kommun' : 'البلدية (kommun)') + '</span>'
        + '<select id="gmSalaryKommunSE" data-no-i18n>' + options(selected) + '</select></label>'
        + '<div id="gmSalaryOutSE">' + result(calc(360000, rate), selected) + '</div>'
      : '<p class="muted small">' + (e ? 'Loading the municipal rates…' : 'بنحمّل نسب البلديات…') + '</p>';
    return '<div class="card guide-sec" style="margin-top:12px" id="gmSalaryCardSE">'
      + '<h3>' + (e ? 'Net salary calculator — Sweden, 2026' : 'حاسبة صافي الراتب — السويد 2026') + '</h3>'
      + '<p class="small" style="margin:6px 0 10px">'
      + (e ? '<strong>Who this is for:</strong> an employee living in Sweden all year, under 66, with no other income and no deductions beyond the standard ones. Pick your kommun: the rate differs from one to the next and it changes the result.'
           : '<strong>الحساب ده لمين:</strong> موظف مقيم في السويد طول السنة، تحت 66 سنة، وماعندوش دخل تاني ولا خصومات غير الأساسية. اختار البلدية بتاعتك: النسبة بتختلف من بلدية للتانية وبتغيّر الناتج.')
      + '</p>'
      + '<p class="muted small" style="margin:0 0 10px">'
      + (e ? 'Write the gross yearly salary in kronor. The result is what is left after the municipal tax and the state tax, over 12 months.'
           : 'اكتب الراتب الإجمالي في السنة بالكرونة. الناتج هو اللي بيفضل بعد ضريبة البلدية وضريبة الدولة، على 12 شهر.')
      + '</p>'
      + '<label class="field"><span>' + (e ? 'Gross a year (kronor)' : 'الإجمالي في السنة (كرونة)') + '</span>'
      + '<input id="gmSalaryGrossSE" type="number" inputmode="numeric" min="0" step="5000" value="360000" data-no-i18n></label>'
      + body
      + '<p class="muted small" style="margin:10px 0 0">'
      + (e ? 'What was checked: the standard deduction reproduces every one of the 487 rows of Skatteverket&rsquo;s own 2026 table exactly, and the work-income credit follows their published bands. The municipal rate for each kommun comes from the statistics bureau&rsquo;s 2026 table and matches Skatteverket&rsquo;s own file.'
           : 'اللي اتأكدنا منه: الخصم الأساسي بيطلع نفس الـ 487 سطر كلها في جدول مصلحة الضرايب السويدية لسنة 2026 بالظبط، وخصم دخل العمل ماشي على الشرائح المنشورة عندهم. ونسبة كل بلدية جاية من جدول هيئة الإحصاء لسنة 2026 ومتطابقة مع ملف مصلحة الضرايب.')
      + '</p>'
      + '<p class="muted small" style="margin:10px 0 0">'
      + (e ? 'Not included: the funeral fee and the public-service fee (the tax tables on a payslip include them, so a payslip differs a little), the higher deduction and different work-income credit at 66 or over, church members, other income, capital income, deductions such as mortgage interest or travel to work, and any adjustment decision.'
           : 'مش محسوب: رسم الجنازات ورسم الخدمة العامة (جداول الخصم في قسيمة الراتب بتحسبهم، فالقسمية بتفرق شوية)، والخصم الأعلى وخصم دخل العمل المختلف لما تعدي 66 سنة، وأعضاء الكنيسة، وأي دخل تاني، ودخل رأس المال، وخصومات زي فوايد القرض أو السفر للشغل، وأي قرار تعديل من المصلحة.')
      + '</p>'
      + '<p class="muted small" style="margin:10px 0 0">' + (e ? 'Sources, with the year each figure is valid for:' : 'المصادر، ومعاها السنة اللي الرقم ساري فيها:') + '</p>'
      + '<ul class="small" style="margin:4px 0 0;padding-inline-start:18px">'
      + '<li><a href="https://www.skatteverket.se/download/18.1522bf3f19aea8075ba55d/1765284731707/bilaga-1-grundavdragstabell-ej-forhojt-grundavdrag-2026.pdf" target="_blank" rel="noopener noreferrer">Skatteverket — ' + (e ? 'standard deduction table' : 'جدول الخصم الأساسي') + '</a> <span class="muted">(2026)</span></li>'
      + '<li><a href="https://www4.skatteverket.se/rattsligvagledning/edition/2026.14/2940.html" target="_blank" rel="noopener noreferrer">Skatteverket — ' + (e ? 'work-income credit, 67 kap. 7 §' : 'خصم دخل العمل، الفصل 67 § 7') + '</a> <span class="muted">(2026)</span></li>'
      + '<li><a href="https://www4.skatteverket.se/rattsligvagledning/edition/2026.14/2928.html" target="_blank" rel="noopener noreferrer">Skatteverket — ' + (e ? 'standard deduction rules, 63 kap.' : 'قواعد الخصم الأساسي، الفصل 63') + '</a> <span class="muted">(2026)</span></li>'
      + '<li><a href="https://www7.skatteverket.se/portal/apier-och-oppna-data/utvecklarportalen/oppetdata/Skattetabeller%20f%C3%B6r%20m%C3%A5nadsl%C3%B6n" target="_blank" rel="noopener noreferrer">Skatteverket — ' + (e ? 'published withholding tables' : 'جداول الخصم المنشورة') + '</a> <span class="muted">(2026)</span></li>'
      + '<li><a href="https://api.scb.se/OV0104/v1/doris/sv/ssd/START/OE/OE0101/Kommunalskatter2000" target="_blank" rel="noopener noreferrer">SCB — ' + (e ? 'municipal tax rates, all 290 kommuner' : 'نسب ضرائب البلديات، الـ 290 كلها') + '</a> <span class="muted">(2026)</span></li>'
      + '</ul></div>';
  }
  function currentRate(){
    var sel = document.getElementById('gmSalaryKommunSE');
    var name = sel ? sel.value : 'Stockholm';
    return {name:name, rate:(RATES && RATES[name]) ? RATES[name].total : 30.55};
  }
  document.addEventListener('input', function(ev){
    var el = ev.target;
    if(!el || el.id !== 'gmSalaryGrossSE') return;
    var out = document.getElementById('gmSalaryOutSE');
    if(!out) return;
    var r = currentRate();
    out.innerHTML = result(calc(el.value, r.rate), r.name);
  });
  document.addEventListener('change', function(ev){
    var el = ev.target;
    if(!el || el.id !== 'gmSalaryKommunSE') return;
    try { state.salaryKommunSE = el.value; } catch(e){}
    var gross = document.getElementById('gmSalaryGrossSE');
    var out = document.getElementById('gmSalaryOutSE');
    if(out) out.innerHTML = result(calc(gross ? gross.value : 360000, currentRate().rate), el.value);
  });
  window.GM_SALARY_SE = {html: html, calc: calc, grundavdrag: grundavdrag, year: Y};
})();
