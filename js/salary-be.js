/* Belgium, income year 2026 (assessment year 2027), yearly salary to net for an ordinary private-sector
   employee, single, no dependants, full year, standard deductions only.
   Read on 2026-12-30 from the Belgian federal finance service (fin.belgium.be):
   - Social contribution: 13.07% of gross for private-sector employees (socialsecurity.be), with the
     low-wage work bonus not included.
   - Standard professional expenses (forfaitaire beroepskosten, art. 51 CIR 92): 30% of gross less the
     contributions, capped at 6,070 EUR for income year 2026 (5,930 for income year 2025).
   - Tax brackets for income year 2026: 25% to 16,720; 40% to 29,510; 45% to 51,070; 50% above.
   - Tax-free allowance (belastingvrije som): 11,550 EUR for income year 2026, which in the first bracket
     means the tax is reduced by 25% of that amount.
   Not included, and the card says so: the municipal surcharge on the federal tax (it differs from one
   commune to the next, which is why no single figure is shown), the work bonus for low wages, children and
   other increases of the tax-free allowance, the married quotient, the option of proving real expenses,
   and income from a second job or replacement income. */
(function(){
  var Y = 2026, RSZ = 0.1307, FORFAIT_RATE = 0.30, FORFAIT_CAP = 6070;
  var FREE_SUM = 11550, FREE_RATE = 0.25;
  var EDGES = [16720, 29510, 51070, Infinity];
  var RATES = [0.25, 0.40, 0.45, 0.50];
  function scale(taxable){
    var prev = 0, tax = 0;
    for(var i = 0; i < EDGES.length; i++){
      if(taxable <= prev) break;
      var top = Math.min(taxable, EDGES[i]);
      tax += (top - prev) * RATES[i];
      prev = EDGES[i];
    }
    return tax;
  }
  function r2(n){ return Math.round(n * 100) / 100; }
  function calc(gross){
    gross = Math.max(0, Number(gross) || 0);
    var rsz = gross * RSZ;
    var afterRsz = Math.max(0, gross - rsz);
    var forfait = Math.min(afterRsz * FORFAIT_RATE, FORFAIT_CAP);
    var taxable = Math.max(0, afterRsz - forfait);
    var beforeFree = scale(taxable);
    var freeCut = Math.min(beforeFree, FREE_SUM * FREE_RATE);
    var tax = Math.max(0, beforeFree - freeCut);
    var net = gross - rsz - tax;
    return {gross:gross, rsz:r2(rsz), forfait:r2(forfait), taxable:r2(taxable),
      taxBrut:r2(beforeFree), freeCut:r2(freeCut), tax:r2(tax), net:r2(net), month:r2(net / 12),
      pct: gross > 0 ? r2(tax / gross * 100) : 0, total: gross > 0 ? r2((rsz + tax) / gross * 100) : 0};
  }
  function en(){ try { return localStorage.getItem('gm_lang') === 'en'; } catch(e){ return false; } }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function money(n){ return Math.round(n).toLocaleString('fr-BE') + ' €'; }
  function row(l, v, strong){
    return '<div class="row" style="justify-content:space-between;gap:10px;padding:5px 0;' + (strong ? 'border-top:1px solid var(--line,#e5e7eb);margin-top:4px;font-weight:600' : '') + '">'
      + '<span class="small">' + esc(l) + '</span><span class="small" dir="ltr" data-no-i18n style="white-space:nowrap">' + esc(v) + '</span></div>';
  }
  function result(g){
    var e = en();
    return row(e ? 'Gross a year' : 'الإجمالي في السنة', money(g.gross))
      + row(e ? 'Social contribution (13.07%)' : 'التأمينات الاجتماعية (13,07%)', '− ' + money(g.rsz))
      + row(e ? 'Standard professional expenses (30%, max 6,070)' : 'المصاريف المهنية الجزافية (30% بحد 6,070)', '− ' + money(g.forfait))
      + row(e ? 'Taxable income' : 'الدخل الخاضع للضريبة', money(g.taxable))
      + row(e ? 'Tax before the tax-free allowance' : 'الضريبة قبل الإعفاء الشخصي', money(g.taxBrut))
      + row(e ? 'Tax-free allowance (11,550)' : 'الإعفاء الشخصي (11,550)', '+ ' + money(g.freeCut))
      + row(e ? 'Income tax a year' : 'ضريبة الدخل في السنة', '− ' + money(g.tax), true)
      + row(e ? 'Net a year' : 'الصافي في السنة', money(g.net), true)
      + row(e ? 'Net a month (12 months)' : 'الصافي في الشهر (12 شهر)', money(g.month), true)
      + row(e ? 'Tax and contributions as a share of gross' : 'الضريبة والتأمينات كنسبة من الإجمالي', g.total.toFixed(2) + ' %');
  }
  function html(country){
    var c = String(country || '').trim().toLowerCase();
    if(!(country === 'بلجيكا' || c === 'belgium' || c === 'belgië' || c === 'belgique')) return '';
    var e = en();
    return '<div class="card guide-sec" style="margin-top:12px" id="gmSalaryCardBE">'
      + '<h3>' + (e ? 'Net salary calculator — Belgium, 2026' : 'حاسبة صافي الراتب — بلجيكا 2026') + '</h3>'
      + '<p class="small" style="margin:6px 0 10px">'
      + (e ? '<strong>Who this is for:</strong> a private-sector employee working the full year, single, no dependants, with the standard professional expenses. If you have children, a spouse with income, or you claim real expenses, the figure will differ.'
           : '<strong>الحساب ده لمين:</strong> موظف في القطاع الخاص شغال السنة كلها، أعزب، ماعندوش معالين، وبالمصاريف المهنية الجزافية. لو عندك أطفال أو زوجة بدخل أو بتخصم مصاريف حقيقية، الرقم هيختلف.')
      + '</p>'
      + '<p class="muted small" style="margin:0 0 10px">'
      + (e ? 'Write the gross yearly salary in euro. The result is what is left after the social contribution and the income tax, over 12 months.'
           : 'اكتب الراتب الإجمالي في السنة باليورو. الناتج هو اللي بيفضل بعد التأمينات وضريبة الدخل، على 12 شهر.')
      + '</p>'
      + '<label class="field"><span>' + (e ? 'Gross a year (euro)' : 'الإجمالي في السنة (يورو)') + '</span>'
      + '<input id="gmSalaryGrossBE" type="number" inputmode="numeric" min="0" step="1000" value="40000" data-no-i18n></label>'
      + '<div id="gmSalaryOutBE">' + result(calc(40000)) + '</div>'
      + '<p class="muted small" style="margin:10px 0 0">'
      + (e ? 'What was checked: the standard expenses, the brackets and the tax-free allowance are all the figures the finance service publishes for income year 2026, and the calculation follows their order. The service has no printed worked example for a full salary, so the result is checked against their published rules rather than against a finished case.'
           : 'اللي اتأكدنا منه: المصاريف الجزافية والشرائح والإعفاء الشخصي كلها الأرقام اللي مصلحة المالية البلجيكية نشراها لدخل سنة 2026، والحساب ماشي بترتيبهم. المصلحة ماعندهاش مثال محسوب كامل لراتب، فالنتيجة متأكدة من قواعدهم المنشورة مش من مثال جاهز.')
      + '</p>'
      + '<p class="muted small" style="margin:10px 0 0">'
      + (e ? 'Not included: the municipal surcharge added to the federal tax - it differs from one commune to the next, so no single figure would be true; the work bonus for low wages; children and other increases of the tax-free allowance; the married quotient; proving real expenses instead of the standard ones; and a second job or replacement income.'
           : 'مش محسوب: ضريبة البلدية اللي بتتضاف على الضريبة الفيدرالية - بتختلف من بلدية للتانية، فمفيش رقم واحد يبقى صح للكل؛ وبونص العمل للرواتب المنخفضة؛ والأطفال والزيادات التانية في الإعفاء الشخصي؛ ومعامل الزواج؛ وإثبات مصاريف حقيقية بدل الجزافية؛ وشغل تاني أو دخل بديل.')
      + '</p>'
      + '<p class="muted small" style="margin:10px 0 0">' + (e ? 'Sources, with the year each figure is valid for:' : 'المصادر، ومعاها السنة اللي الرقم ساري فيها:') + '</p>'
      + '<ul class="small" style="margin:4px 0 0;padding-inline-start:18px">'
      + '<li><a href="https://fin.belgium.be/nl/particulieren/belastingaangifte/inkomsten/belastingtarieven" target="_blank" rel="noopener noreferrer">SPF Finances — ' + (e ? 'brackets and tax-free allowance' : 'الشرائح والإعفاء الشخصي') + '</a> <span class="muted">(income 2026)</span></li>'
      + '<li><a href="https://fin.belgium.be/nl/particulieren/belastingaangifte/inkomsten/beroepsinkomen" target="_blank" rel="noopener noreferrer">SPF Finances — ' + (e ? 'standard professional expenses, 30% max 6,070' : 'المصاريف المهنية الجزافية 30% بحد 6,070') + '</a> <span class="muted">(income 2026)</span></li>'
      + '<li><a href="https://www.socialsecurity.be/site_nl/employer/infos/employers_nsso/which-contributions.htm" target="_blank" rel="noopener noreferrer">Social Security — ' + (e ? 'employee contribution 13.07%' : 'اشتراك الموظف 13,07%') + '</a> <span class="muted">(2026)</span></li>'
      + '</ul></div>';
  }
  document.addEventListener('input', function(ev){
    var el = ev.target;
    if(!el || el.id !== 'gmSalaryGrossBE') return;
    var out = document.getElementById('gmSalaryOutBE');
    if(out) out.innerHTML = result(calc(el.value));
  });
  window.GM_SALARY_BE = {html: html, calc: calc, year: Y};
})();
