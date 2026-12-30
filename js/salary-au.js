/* Australia, income year 2026–27 (1 July 2026 to 30 June 2027), yearly salary to net for an Australian
   resident for tax purposes for the full year, with the full tax-free threshold.
   Read on 2026-12-30 from the ATO page "Tax rates – Australian resident" (last updated 13 August 2026):
   - 0 to 18,200 nil; 18,201 to 45,000 15c per $1 over 18,200; 45,001 to 135,000 4,020 plus 30c per $1
     over 45,000; 135,001 to 190,000 31,020 plus 37c; 190,001 and over 51,370 plus 45c.
   - Medicare levy 2% of taxable income, which the ATO states is not included in those rates and which this
     calculator adds.
   Not included, and the card says so: the Medicare levy reduction for low incomes and the Medicare levy
   surcharge (which depends on private hospital cover and income), the low income tax offset and the
   seniors and pensioners offset, the study and training loan repayments, the zone and remote-area
   offsets, and anything about a foreign resident or a part year. Superannuation is paid by the employer
   on top of the salary and is not deducted from it, so it does not change the net figure. */
(function(){
  var YEAR = '2026–27';
  var EDGES = [18200, 45000, 135000, 190000, Infinity];
  var BASES = [0, 0, 4020, 31020, 51370];
  var RATES = [0, 0.15, 0.30, 0.37, 0.45];
  var LEVY = 0.02;
  function r2(n){ return Math.round(n * 100) / 100; }
  function taxOn(income){
    if(income <= EDGES[0]) return 0;
    for(var i = 1; i < EDGES.length; i++){
      if(income <= EDGES[i]) return BASES[i] + (income - EDGES[i-1]) * RATES[i];
    }
    return 0;
  }
  function calc(grossYear){
    var g = Math.max(0, Number(grossYear) || 0);
    var tax = taxOn(g);
    var levy = g * LEVY;
    var net = g - tax - levy;
    return {gross:r2(g), tax:r2(tax), levy:r2(levy), net:r2(net), month:r2(net / 12),
      pct: g > 0 ? r2(tax / g * 100) : 0, total: g > 0 ? r2((tax + levy) / g * 100) : 0};
  }
  function en(){ try { return localStorage.getItem('gm_lang') === 'en'; } catch(e){ return false; } }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function money(n){ return Math.round(n).toLocaleString('en-AU') + ' A$'; }
  function row(l, v, strong){
    return '<div class="row" style="justify-content:space-between;gap:10px;padding:5px 0;' + (strong ? 'border-top:1px solid var(--line,#e5e7eb);margin-top:4px;font-weight:600' : '') + '">'
      + '<span class="small">' + esc(l) + '</span><span class="small" dir="ltr" data-no-i18n style="white-space:nowrap">' + esc(v) + '</span></div>';
  }
  function result(g){
    var e = en();
    return row(e ? 'Gross a year' : 'الإجمالي في السنة', money(g.gross))
      + row(e ? 'Income tax' : 'ضريبة الدخل', '− ' + money(g.tax))
      + row(e ? 'Medicare levy (2%)' : 'ضريبة ميديكير (2%)', '− ' + money(g.levy))
      + row(e ? 'Net a year' : 'الصافي في السنة', money(g.net), true)
      + row(e ? 'Net a month (12 months)' : 'الصافي في الشهر (12 شهر)', money(g.month), true)
      + row(e ? 'Tax and levy as a share of gross' : 'الضريبة والرسم كنسبة من الإجمالي', g.total.toFixed(2) + ' %');
  }
  function html(country){
    var c = String(country || '').trim().toLowerCase();
    if(!(country === 'أستراليا' || c === 'australia')) return '';
    var e = en();
    return '<div class="card guide-sec" style="margin-top:12px" id="gmSalaryCardAU">'
      + '<h3>' + (e ? 'Net salary calculator — Australia, ' + YEAR : 'حاسبة صافي الراتب — أستراليا ' + YEAR) + '</h3>'
      + '<p class="small" style="margin:6px 0 10px">'
      + (e ? '<strong>Who this is for:</strong> an Australian resident for tax purposes for the whole year, with the full tax-free threshold, working as an employee. No private hospital cover, no study loan, no dependants.'
           : '<strong>الحساب ده لمين:</strong> مقيم أسترالي لأغراض الضريبة السنة كلها، وعنده الإعفاء الكامل، وشغال موظف. من غير تأمين مستشفى خاص، ومن غير قرض دراسة، ومن غير معالين.')
      + '</p>'
      + '<p class="muted small" style="margin:0 0 10px">'
      + (e ? 'Write the gross yearly salary in Australian dollars. The result is what is left after income tax and the 2% Medicare levy.'
           : 'اكتب الراتب الإجمالي في السنة بالدولار الأسترالي. الناتج هو اللي بيفضل بعد ضريبة الدخل ورسم ميديكير 2%.')
      + '</p>'
      + '<label class="field"><span>' + (e ? 'Gross a year (A$)' : 'الإجمالي في السنة (دولار أسترالي)') + '</span>'
      + '<input id="gmSalaryGrossAU" type="number" inputmode="numeric" min="0" step="1000" value="100000" data-no-i18n></label>'
      + '<div id="gmSalaryOutAU">' + result(calc(100000)) + '</div>'
      + '<p class="muted small" style="margin:10px 0 0">'
      + (e ? 'What was checked: the five brackets and their base amounts are the ATO\u2019s 2026–27 resident rates, and the 2% Medicare levy is the ATO\u2019s own figure. At 100,000 the calculator gives 20,520 income tax and 2,000 levy, which is what those published rates produce.'
           : 'اللي اتأكدنا منه: الشرائح الخمسة ومبالغها الأساسية هي نسب المقيمين 2026–27 من مصلحة الضرائب الأسترالية (ATO)، ورسم ميديكير 2% رقمهم هم. عند 100,000 الحاسبة بتطلع ضريبة 20,520 ورسم 2,000، وده اللي النسب المنشورة بتطلعها.')
      + '</p>'
      + '<p class="muted small" style="margin:10px 0 0">'
      + (e ? 'Not included: the reduction of the Medicare levy at low incomes and the Medicare levy surcharge (which depends on your income and whether you hold private hospital cover); the low income tax offset and the seniors and pensioners offset; study and training loan repayments; zone and remote-area offsets; and the rules for a foreign resident or a part year. Superannuation is paid by your employer on top of your salary - 12% in 2026-27 - and is not deducted from it, so it does not appear here.'
           : 'مش محسوب: تخفيض رسم ميديكير للدخول المنخفضة، ورسم ميديكير الإضافي (بيوقف على دخلك وهل عندك تأمين مستشفى خاص)؛ وخصم الدخل المنخفض وخصم كبار السن؛ وأقساط قروض الدراسة والتدريب؛ وبدلات المناطق النائية؛ وقواعد المقيم الأجنبي أو جزء من السنة. والمعاش (Superannuation) بيدفعه صاحب العمل فوق الراتب - 12% في 2026-27 - ومش مخصوم من الراتب، فمش ظاهر هنا.')
      + '</p>'
      + '<p class="muted small" style="margin:10px 0 0">' + (e ? 'Sources, with the year each figure is valid for:' : 'المصادر، ومعاها السنة اللي الرقم ساري فيها:') + '</p>'
      + '<ul class="small" style="margin:4px 0 0;padding-inline-start:18px">'
      + '<li><a href="https://www.ato.gov.au/tax-rates-and-codes/tax-rates-australian-residents" target="_blank" rel="noopener noreferrer">ATO — ' + (e ? 'Tax rates, Australian resident' : 'نسب الضريبة للمقيمين') + '</a> <span class="muted">(' + YEAR + ', last updated 13 Aug 2026)</span></li>'
      + '</ul></div>';
  }
  document.addEventListener('input', function(ev){
    var el = ev.target;
    if(!el || el.id !== 'gmSalaryGrossAU') return;
    var out = document.getElementById('gmSalaryOutAU');
    if(out) out.innerHTML = result(calc(el.value));
  });
  window.GM_SALARY_AU = {html: html, calc: calc, year: YEAR};
})();
