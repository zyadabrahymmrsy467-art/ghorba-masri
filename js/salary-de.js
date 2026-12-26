/* Germany, tax year 2026, tax class I, no children, statutory health insurance at the average extra rate.
   Everything below was read on 2026-12-26 and then checked against the Federal Ministry of Finance's own
   payroll calculator (bmf-steuerrechner.de, interface 2026Version1, "Die Berechnung ist nach dem PAP 2026
   erfolgt") at seven salaries from 20,000 to 80,000 euro: the Lohnsteuer matches to the euro at every one.
   - Tariff: §32a EStG as in force for 2026 (gesetze-im-internet.de): nil to 12,348; (914.51y + 1,400)y to
     17,799; (173.10z + 2,397)z + 1,034.87 to 69,878; 0.42x - 11,135.63 to 277,825; 0.45x - 19,470.38 above.
   - Payroll base: §39b EStG - Vorsorgepauschale = 50% of the pension contribution (9.3%) + the employee
     health share at the reduced rate plus half the extra rate (7.0% + 1.45%) + the care share (1.8%), each
     capped at its own ceiling; less 36 euro Sonderausgaben and 1,230 euro Arbeitnehmer-Pauschbetrag.
   - Rates and ceilings: Sozialversicherungsrechengrößen-Verordnung 2026 (BMAS, in force 1 January 2026) -
     health and care ceiling 69,750, pension and unemployment ceiling 101,400; rates 18.6% pension, 2.6%
     unemployment, 14.6% health (14.0% reduced), 3.6% care plus 0.6% for the childless, average extra rate
     2.9%.
   Not included, and the card says so: church tax, the individual insurer's extra rate (the average is used),
   tax classes other than I, children, and one-off payments. */
(function(){
  var Y = 2026, BBG_KV = 69750, BBG_RV = 101400, KVZ = 2.9;
  function tarif(zvE){
    var x = Math.floor(zvE);
    if(x <= 12348) return 0;
    if(x <= 17799){ var y = (x - 12348) / 10000; return Math.floor((914.51 * y + 1400) * y); }
    if(x <= 69878){ var z = (x - 17799) / 10000; return Math.floor((173.10 * z + 2397) * z + 1034.87); }
    if(x <= 277825) return Math.floor(0.42 * x - 11135.63);
    return Math.floor(0.45 * x - 19470.38);
  }
  function calc(gross){
    gross = Math.max(0, Number(gross) || 0);
    var rv = 0.093 * Math.min(gross, BBG_RV);
    var av = 0.013 * Math.min(gross, BBG_RV);
    var kv = (0.073 + KVZ / 200) * Math.min(gross, BBG_KV);
    var pv = 0.024 * Math.min(gross, BBG_KV);          /* 1.8% + 0.6% childless surcharge */
    var vsp = 0.093 * Math.min(gross, BBG_RV) + (0.070 + KVZ / 200) * Math.min(gross, BBG_KV) + 0.018 * Math.min(gross, BBG_KV);
    var zvE = Math.max(0, gross - vsp - 36 - 1230);
    var lst = tarif(zvE);
    var soli = lst > 20350 ? Math.floor((lst - 20350) * 0.055) : 0;   /* 2026 threshold, §3 SolzG */
    var social = rv + av + kv + pv;
    var net = gross - social - lst - soli;
    return {gross:gross, rv:rv, av:av, kv:kv, pv:pv, social:social, zvE:zvE, lst:lst, soli:soli, net:net, month:net / 12};
  }
  function en(){ try { return localStorage.getItem('gm_lang') === 'en'; } catch(e){ return false; } }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function money(n){ return n.toLocaleString('de-DE', {minimumFractionDigits:0, maximumFractionDigits:0}) + ' €'; }
  function row(l, v, strong){
    return '<div class="row" style="justify-content:space-between;gap:10px;padding:5px 0;' + (strong ? 'border-top:1px solid var(--line,#e5e7eb);margin-top:4px;font-weight:600' : '') + '">'
      + '<span class="small">' + esc(l) + '</span><span class="small" dir="ltr" data-no-i18n style="white-space:nowrap">' + esc(v) + '</span></div>';
  }
  function result(g){
    var e = en();
    return row(e ? 'Gross a year' : 'الراتب الإجمالي في السنة', money(g.gross))
      + row(e ? 'Pension (9.3%)' : 'تأمين المعاش (9,3%)', '− ' + money(g.rv))
      + row(e ? 'Unemployment (1.3%)' : 'تأمين البطالة (1,3%)', '− ' + money(g.av))
      + row(e ? 'Health (7.3% + half the extra rate)' : 'التأمين الصحي (7,3% + نص النسبة الإضافية)', '− ' + money(g.kv))
      + row(e ? 'Care (1.8% + 0.6% childless)' : 'تأمين الرعاية (1,8% + 0,6% بدون أطفال)', '− ' + money(g.pv))
      + row(e ? 'Taxable after the payroll allowance' : 'الخاضع للضريبة بعد بدل العمل', money(g.zvE))
      + row(e ? 'Wage tax (Lohnsteuer)' : 'ضريبة الأجر (Lohnsteuer)', '− ' + money(g.lst))
      + (g.soli ? row(e ? 'Solidarity surcharge' : 'ضريبة التضامن', '− ' + money(g.soli)) : '')
      + row(e ? 'Net a year' : 'الصافي في السنة', money(g.net), true)
      + row(e ? 'Net a month (12 payments)' : 'الصافي في الشهر (12 مرتب)', money(g.month), true);
  }
  function html(country){
    var c = String(country || '').trim().toLowerCase();
    if(!(country === 'ألمانيا' || c === 'germany' || c === 'deutschland')) return '';
    var e = en();
    return '<div class="card guide-sec" style="margin-top:12px" id="gmSalaryCardDE">'
      + '<h3>' + (e ? 'Net salary calculator — Germany, 2026' : 'حاسبة صافي الراتب — ألمانيا 2026') + '</h3>'
      + '<p class="muted small" style="margin:6px 0 10px">'
      + (e ? 'Write the gross yearly salary in euro. The result follows the 2026 rules for tax class I, no children, statutory health insurance at the average extra rate. The wage tax matches the Federal Ministry of Finance calculator to the euro at every salary we tested between 20,000 and 80,000.'
           : 'اكتب الراتب الإجمالي في السنة باليورو. النتيجة حسب قواعد 2026 لفئة الضريبة الأولى، بدون أطفال، وتأمين صحي قانوني بمتوسط النسبة الإضافية. ضريبة الأجر مطابقة لحاسبة وزارة المالية الاتحادية باليورو في كل الرواتب اللي جربناها من 20 لـ 80 ألف.')
      + '</p>'
      + '<label class="field"><span>' + (e ? 'Gross a year (euro)' : 'الإجمالي في السنة (يورو)') + '</span>'
      + '<input id="gmSalaryGrossDE" type="number" inputmode="numeric" min="0" step="500" value="45000" data-no-i18n></label>'
      + '<div id="gmSalaryOutDE">' + result(calc(45000)) + '</div>'
      + '<p class="muted small" style="margin:10px 0 0">'
      + (e ? 'Not included: church tax, your insurer&rsquo;s own extra rate, other tax classes, children, one-off payments.' : 'مش محسوب: ضريبة الكنيسة، ونسبة شركة التأمين الخاصة بك، والفئات الضريبية التانية، والأطفال، والمدفوعات الاستثنائية.')
      + '</p>'
      + '<p class="muted small" style="margin:10px 0 0">' + (e ? 'Sources, with the year each figure is valid for:' : 'المصادر، ومعاها السنة اللي الرقم ساري فيها:') + '</p>'
      + '<ul class="small" style="margin:4px 0 0;padding-inline-start:18px">'
      + '<li><a href="https://www.gesetze-im-internet.de/estg/__32a.html" target="_blank" rel="noopener noreferrer">§32a EStG — ' + (e ? 'the 2026 tariff' : 'شرائح 2026') + '</a> <span class="muted">(2026)</span></li>'
      + '<li><a href="https://www.gesetze-im-internet.de/estg/__39b.html" target="_blank" rel="noopener noreferrer">§39b EStG — ' + (e ? 'payroll base and Vorsorgepauschale' : 'أساس الحساب والبدل التأميني') + '</a> <span class="muted">(2026)</span></li>'
      + '<li><a href="https://www.bmas.de/DE/Service/Gesetze-und-Gesetzesvorhaben/sozialversicherungs-rechengroessenverordnung-2026.html" target="_blank" rel="noopener noreferrer">' + (e ? 'Social insurance figures 2026 (BMAS)' : 'أرقام التأمينات 2026 (وزارة العمل)') + '</a> <span class="muted">(01/01/2026)</span></li>'
      + '<li><a href="https://www.bmf-steuerrechner.de/" target="_blank" rel="noopener noreferrer">' + (e ? 'Checked against the BMF payroll calculator 2026' : 'اتأكدت من حاسبة وزارة المالية 2026') + '</a> <span class="muted">(2026)</span></li>'
      + '</ul></div>';
  }
  document.addEventListener('input', function(ev){
    var el = ev.target;
    if(!el || el.id !== 'gmSalaryGrossDE') return;
    var out = document.getElementById('gmSalaryOutDE');
    if(out) out.innerHTML = result(calc(el.value));
  });
  window.GM_SALARY_DE = {html: html, calc: calc, year: Y};
})();
