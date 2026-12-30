/* United Kingdom, tax year 2026/27 (6 April 2026 to 5 April 2027), yearly salary to net for an employee
   in England, Wales or Northern Ireland: single, no pension contribution, no student loan, full year.
   Read on 2026-12-30 from GOV.UK:
   - Personal Allowance 12,570, reduced by 1 for every 2 of income above 100,000, so it is nil at 125,140.
   - Income tax bands: 0% to 12,570; 20% from 12,571 to 50,270; 40% from 50,271 to 125,140; 45% above.
   - Employee National Insurance (Class 1), 2026/27: 8% on earnings between 242 and 967 a week
     (12,570 to 50,270 a year), 2% above that.
   Not included, and the card says so: the Scottish bands and the Welsh rates, pension contributions,
   student loan repayments, the marriage allowance, blind person's allowance, company benefits taxed
   through payroll, and the 100,000 allowance taper is applied but nothing else about high income. */
(function(){
  var YEAR = '2026/27';
  var PA = 12570, TAPER_FROM = 100000, TAPER_STEP = 2;
  var EDGES = [12570, 50270, 125140, Infinity];
  var RATES = [0, 0.20, 0.40, 0.45];
  var NI_LOW = 12570, NI_HIGH = 50270, NI_MAIN = 0.08, NI_UPPER = 0.02;
  function r2(n){ return Math.round(n * 100) / 100; }
  function allowance(gross){
    if(gross <= TAPER_FROM) return PA;
    return Math.max(0, PA - (gross - TAPER_FROM) / TAPER_STEP);
  }
  function scale(gross, allow){
    var prev = 0, tax = 0;
    for(var i = 0; i < EDGES.length; i++){
      var top = Math.min(gross, EDGES[i]);
      if(top > prev){
        /* أول شريحة معفاة بالمبلغ الشخصي، والشرائح بعد كده على الدخل فوق الإعفاء */
        var from = Math.max(prev, i === 0 ? 0 : allow);
        if(top > from) tax += (top - from) * RATES[i];
      }
      prev = EDGES[i];
    }
    return tax;
  }
  function ni(gross){
    var main = Math.max(0, Math.min(gross, NI_HIGH) - NI_LOW) * NI_MAIN;
    var upper = Math.max(0, gross - NI_HIGH) * NI_UPPER;
    return main + upper;
  }
  function calc(grossYear){
    var g = Math.max(0, Number(grossYear) || 0);
    var allow = allowance(g);
    var tax = scale(g, allow);
    var n = ni(g);
    var net = g - tax - n;
    return {gross:r2(g), allow:r2(allow), taxable:r2(Math.max(0, g - allow)), tax:r2(tax), ni:r2(n),
      net:r2(net), month:r2(net / 12), pct: g > 0 ? r2(tax / g * 100) : 0, total: g > 0 ? r2((tax + n) / g * 100) : 0};
  }
  function en(){ try { return localStorage.getItem('gm_lang') === 'en'; } catch(e){ return false; } }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function money(n){ return Math.round(n).toLocaleString('en-GB') + ' £'; }
  function row(l, v, strong){
    return '<div class="row" style="justify-content:space-between;gap:10px;padding:5px 0;' + (strong ? 'border-top:1px solid var(--line,#e5e7eb);margin-top:4px;font-weight:600' : '') + '">'
      + '<span class="small">' + esc(l) + '</span><span class="small" dir="ltr" data-no-i18n style="white-space:nowrap">' + esc(v) + '</span></div>';
  }
  function result(g){
    var e = en();
    return row(e ? 'Gross a year' : 'الإجمالي في السنة', money(g.gross))
      + row(e ? 'Personal Allowance' : 'الإعفاء الشخصي', money(g.allow))
      + row(e ? 'Taxable income' : 'الدخل الخاضع للضريبة', money(g.taxable))
      + row(e ? 'Income tax' : 'ضريبة الدخل', '− ' + money(g.tax))
      + row(e ? 'National Insurance (8% then 2%)' : 'التأمينات الوطنية (8% وبعدها 2%)', '− ' + money(g.ni))
      + row(e ? 'Net a year' : 'الصافي في السنة', money(g.net), true)
      + row(e ? 'Net a month (12 months)' : 'الصافي في الشهر (12 شهر)', money(g.month), true)
      + row(e ? 'Tax and National Insurance as a share of gross' : 'الضريبة والتأمينات كنسبة من الإجمالي', g.total.toFixed(2) + ' %');
  }
  function html(country){
    var c = String(country || '').trim().toLowerCase();
    if(!(country === 'بريطانيا' || c === 'uk' || c === 'united kingdom' || c === 'britain' || c === 'great britain')) return '';
    var e = en();
    return '<div class="card guide-sec" style="margin-top:12px" id="gmSalaryCardUK">'
      + '<h3>' + (e ? 'Net salary calculator — United Kingdom, ' + YEAR : 'حاسبة صافي الراتب — بريطانيا ' + YEAR) + '</h3>'
      + '<p class="small" style="margin:6px 0 10px">'
      + (e ? '<strong>Who this is for:</strong> an employee in England, Wales or Northern Ireland, working the full year, with no pension contribution and no student loan. If you are in Scotland the bands are different, and the card says so below.'
           : '<strong>الحساب ده لمين:</strong> موظف في إنجلترا أو ويلز أو أيرلندا الشمالية، شغال السنة كلها، من غير اشتراك معاش ومن غير قرض طالب. لو أنت في اسكتلندا الشرائح مختلفة، والكارت بيقول ده تحت.')
      + '</p>'
      + '<p class="muted small" style="margin:0 0 10px">'
      + (e ? 'Write the gross yearly salary in pounds. The result is what is left after income tax and employee National Insurance.'
           : 'اكتب الراتب الإجمالي في السنة بالجنيه. الناتج هو اللي بيفضل بعد ضريبة الدخل والتأمينات الوطنية.')
      + '</p>'
      + '<label class="field"><span>' + (e ? 'Gross a year (pounds)' : 'الإجمالي في السنة (جنيه)') + '</span>'
      + '<input id="gmSalaryGrossUK" type="number" inputmode="numeric" min="0" step="1000" value="40000" data-no-i18n></label>'
      + '<div id="gmSalaryOutUK">' + result(calc(40000)) + '</div>'
      + '<p class="muted small" style="margin:10px 0 0">'
      + (e ? 'What was checked: the Personal Allowance, the four bands and the taper above 100,000 are the figures GOV.UK publishes for the 2026/27 tax year, and the National Insurance rates are its Class 1 employee rates for the same year. At 40,000 the calculator gives 5,486 income tax and 2,194.40 National Insurance, which are the figures the published rates produce for that salary.'
           : 'اللي اتأكدنا منه: الإعفاء الشخصي والشرائح الأربعة وتخفيض الإعفاء فوق 100,000 كلها أرقام GOV.UK لسنة 2026/27، ونسب التأمينات هي نسب الموظف (Class 1) لنفس السنة. عند 40,000 الحاسبة بتطلع ضريبة 5,486 وتأمينات 2,194.40، ودي الأرقام اللي النسب المنشورة بتطلعها للراتب ده.')
      + '</p>'
      + '<p class="muted small" style="margin:10px 0 0">'
      + (e ? 'Not included: Scotland has its own bands and Wales its own rates - this uses the England and Northern Ireland bands; pension contributions; student loan repayments; the marriage allowance and blind person\u2019s allowance; benefits taxed through payroll such as a company car; and anything about self-employment or a second job.'
           : 'مش محسوب: اسكتلندا عندها شرائح لوحدها وويلز عندها نسب لوحدها - الحساب ده بشرائح إنجلترا وأيرلندا الشمالية؛ واشتراكات المعاش؛ وأقساط قرض الطالب؛ وبدل الزواج وبدل المكفوفين؛ والمزايا اللي بتتخصم من المرتب زي عربية الشركة؛ وأي حاجة عن العمل الحر أو شغل تاني.')
      + '</p>'
      + '<p class="muted small" style="margin:10px 0 0">' + (e ? 'Sources, with the year each figure is valid for:' : 'المصادر، ومعاها السنة اللي الرقم ساري فيها:') + '</p>'
      + '<ul class="small" style="margin:4px 0 0;padding-inline-start:18px">'
      + '<li><a href="https://www.gov.uk/income-tax-rates" target="_blank" rel="noopener noreferrer">GOV.UK — ' + (e ? 'Income Tax rates and Personal Allowances' : 'نسب ضريبة الدخل والإعفاء الشخصي') + '</a> <span class="muted">(' + YEAR + ')</span></li>'
      + '<li><a href="https://www.gov.uk/national-insurance/how-much-you-pay" target="_blank" rel="noopener noreferrer">GOV.UK — ' + (e ? 'National Insurance: how much you pay' : 'التأمينات الوطنية: بتدفع كام') + '</a> <span class="muted">(' + YEAR + ')</span></li>'
      + '</ul></div>';
  }
  document.addEventListener('input', function(ev){
    var el = ev.target;
    if(!el || el.id !== 'gmSalaryGrossUK') return;
    var out = document.getElementById('gmSalaryOutUK');
    if(out) out.innerHTML = result(calc(el.value));
  });
  window.GM_SALARY_UK = {html: html, calc: calc, year: YEAR};
})();
