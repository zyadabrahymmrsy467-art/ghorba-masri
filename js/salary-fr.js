/* France, 2026, yearly salary to net for a single person (one share), private-sector employee, not a manager
   (non-cadre), metropolitan France, ordinary pay only.
   Read on 2026-12-27 from:
   - Tax scale 2026 (BOFiP BOI-IR-LIQ-20-10, 07/04/2026, loi 2026-103 du 19 février 2026 art. 4): nil to
     11,600; 11% to 29,579; 30% to 84,577; 41% to 181,917; 45% above. The same page's worked case, a single
     person with 30,000 of taxable income, gives 2,103.99 of tax - that is what this module is checked against.
   - Low-income taper (BOFiP BOI-IR-LIQ-20-20-30): below 1,982 of tax for a single person the taper is
     897 less 45.25% of the tax.
   - Standard 10% expense deduction (BOFiP BOI-RSA-BASE-30-50-20, impots.gouv.fr): computed on gross less the
     deductible contributions, minimum 509, maximum 14,555.
   - Employee contributions (URSSAF "Taux de cotisations - secteur privé", updated 1 January 2026): old-age
     0.40% on everything plus 6.90% up to the ceiling; CSG 2.40% + 6.80% and CRDS 0.50% on 98.25% of gross,
     capped at 4 ceilings. No employee health or unemployment contribution in the private sector.
   - Supplementary pension (Agirc-Arrco, rates applicable 1 January 2026, circulaire 2025-16): 3.15% on band 1
     and 8.64% on band 2, plus balancing contributions 0.86% and 1.08%, plus 0.14% technical balancing
     contribution when the salary exceeds band 1.
   - Social security ceiling 2026 (URSSAF): 48,060 a year, 4,005 a month; 4 ceilings = 192,240.
   Not included, and the card says so: spouse or children (the family quotient), other household income, tax
   reductions and credits, managers (Apec and the higher managerial pension rates), Alsace-Moselle, profit
   sharing, bonuses and irregular pay. */
(function(){
  var Y = 2026, PASS = 48060, CAP4 = 192240, PASS8 = 384480;
  var ABT_MIN = 509, ABT_MAX = 14555, DEC_SEUIL = 1982, DEC_MAX = 897, DEC_COEF = 0.4525;
  var BANDS = [[11600,0.11],[29579,0.30],[84577,0.41],[181917,0.45],[Infinity,0.45]];
  function scale(income){
    var prev = 0, tax = 0;
    var edges = [11600, 29579, 84577, 181917, Infinity];
    var rates = [0, 0.11, 0.30, 0.41, 0.45];
    for(var i = 0; i < edges.length; i++){
      if(income <= prev) break;
      var top = Math.min(income, edges[i]);
      tax += (top - prev) * rates[i];
      prev = edges[i];
    }
    return tax;
  }
  function r2(n){ return Math.round(n * 100) / 100; }
  function calc(gross){
    gross = Math.max(0, Number(gross) || 0);
    var p1 = Math.min(gross, PASS), p8 = Math.min(gross, PASS8);
    var vieillesse = 0.0040 * gross + 0.0690 * p1;
    var compl = 0.0315 * p1 + 0.0864 * Math.max(0, p8 - PASS);
    var equilibre = 0.0086 * p1 + 0.0108 * Math.max(0, p8 - PASS);
    var technique = gross > PASS ? 0.0014 * p8 : 0;
    var csgBase = 0.9825 * Math.min(gross, CAP4);
    var csg = 0.0920 * csgBase, crds = 0.0050 * csgBase;
    var cot = vieillesse + compl + equilibre + technique + csg + crds;
    var deductible = vieillesse + compl + equilibre + technique + 0.0680 * csgBase + crds;
    var avant = Math.max(0, gross - deductible);
    var abattement = Math.min(Math.max(0.10 * avant, Math.min(ABT_MIN, avant)), ABT_MAX);
    var imposable = Math.max(0, avant - abattement);
    var brut = scale(imposable);
    var decote = brut < DEC_SEUIL ? Math.max(0, DEC_MAX - DEC_COEF * brut) : 0;
    var impot = Math.max(0, brut - decote);
    var net = gross - cot - impot;
    return {gross:gross, vieillesse:r2(vieillesse), compl:r2(compl), equilibre:r2(equilibre),
      technique:r2(technique), csg:r2(csg), crds:r2(crds), cot:r2(cot), deductible:r2(deductible),
      abattement:r2(abattement), imposable:r2(imposable), brut:r2(brut), decote:r2(decote),
      impot:r2(impot), net:r2(net), month:r2(net / 12), taux: gross > 0 ? r2(impot / gross * 100) : 0};
  }
  function en(){ try { return localStorage.getItem('gm_lang') === 'en'; } catch(e){ return false; } }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function money(n){ return n.toLocaleString('fr-FR', {minimumFractionDigits:0, maximumFractionDigits:0}) + ' €'; }
  function row(l, v, strong){
    return '<div class="row" style="justify-content:space-between;gap:10px;padding:5px 0;' + (strong ? 'border-top:1px solid var(--line,#e5e7eb);margin-top:4px;font-weight:600' : '') + '">'
      + '<span class="small">' + esc(l) + '</span><span class="small" dir="ltr" data-no-i18n style="white-space:nowrap">' + esc(v) + '</span></div>';
  }
  function result(g){
    var e = en();
    return row(e ? 'Gross a year' : 'الإجمالي في السنة', money(g.gross))
      + row(e ? 'Pension contributions' : 'تأمين المعاش الأساسي', '− ' + money(g.vieillesse))
      + row(e ? 'Supplementary pension' : 'المعاش التكميلي', '− ' + money(g.compl + g.equilibre + g.technique))
      + row(e ? 'CSG and CRDS (9.7% of 98.25%)' : 'الضريبة الاجتماعية (CSG/CRDS)', '− ' + money(g.csg + g.crds))
      + row(e ? 'Total contributions' : 'إجمالي التأمينات', '− ' + money(g.cot))
      + row(e ? 'Taxable income after the 10% deduction' : 'الدخل الخاضع للضريبة بعد خصم 10%', money(g.imposable))
      + row(e ? 'Income tax a year' : 'ضريبة الدخل في السنة', '− ' + money(g.impot))
      + row(e ? 'Net a year' : 'الصافي في السنة', money(g.net), true)
      + row(e ? 'Net a month (12 months)' : 'الصافي في الشهر (12 شهر)', money(g.month), true)
      + row(e ? 'Income tax as a share of gross' : 'الضريبة كنسبة من الإجمالي', g.taux.toFixed(2) + ' %');
  }
  function html(country){
    var c = String(country || '').trim().toLowerCase();
    if(!(country === 'فرنسا' || c === 'france' || c === 'frankreich')) return '';
    var e = en();
    return '<div class="card guide-sec" style="margin-top:12px" id="gmSalaryCardFR">'
      + '<h3>' + (e ? 'Net salary calculator — France, 2026' : 'حاسبة صافي الراتب — فرنسا 2026') + '</h3>'
      + '<p class="small" style="margin:6px 0 10px">'
      + (e ? '<strong>Who this is for:</strong> a single person, one share, private-sector employee, not a manager, in metropolitan France, ordinary pay only. If you are married, have children or have other income, the rate taken from your salary is the one the tax authority works out for your whole household from your last return, so it will differ from this figure.'
           : '<strong>الحساب ده لمين:</strong> شخص أعزب، شريحة واحدة، موظف في القطاع الخاص ومش كادر، في فرنسا الأم، وراتب عادي بس. لو انت متجوز أو عندك أطفال أو دخل تاني، النسبة اللي بتتخصم منك بتبقى اللي مصلحة الضرايب حسبتها لبيتك كله من إقرارك اللي فات، فالرقم هيختلف عن قسيمة الراتب بتاعتك.')
      + '</p>'
      + '<p class="muted small" style="margin:0 0 10px">'
      + (e ? 'Write the gross yearly salary in euro. The result is what is left after the social contributions and the income tax, over 12 months.'
           : 'اكتب الراتب الإجمالي في السنة باليورو. الناتج هو اللي بيفضل بعد التأمينات وضريبة الدخل، على 12 شهر.')
      + '</p>'
      + '<label class="field"><span>' + (e ? 'Gross a year (euro)' : 'الإجمالي في السنة (يورو)') + '</span>'
      + '<input id="gmSalaryGrossFR" type="number" inputmode="numeric" min="0" step="500" value="30000" data-no-i18n></label>'
      + '<div id="gmSalaryOutFR">' + result(calc(30000)) + '</div>'
      + '<p class="muted small" style="margin:10px 0 0">'
      + (e ? 'What was checked: the tax scale reproduces the tax authority&rsquo;s own worked case, a single person with 30,000 of taxable income and 2,103.99 of tax, to the cent. The contributions follow the contributions agency&rsquo;s 2026 rate table and the supplementary scheme&rsquo;s own 2026 table.'
           : 'اللي اتأكدنا منه: شرائح الضريبة بتطلع نفس المثال المنشور عند مصلحة الضرايب — شخص أعزب دخله الخاضع للضريبة 30,000 والضريبة 2,103.99 — بالقرش. والتأمينات ماشية على جدول النسب بتاع هيئة التأمينات لسنة 2026 وجدول المعاش التكميلي لسنة 2026.')
      + '</p>'
      + '<p class="muted small" style="margin:10px 0 0">'
      + (e ? 'Not included: a spouse or children (the family quotient), other household income, tax reductions and credits, managers (Apec and the managerial pension rates), Alsace-Moselle, profit sharing, bonuses and irregular pay.'
           : 'مش محسوب: الزوجة أو الأطفال (معامل الأسرة)، وأي دخل تاني في البيت، وتخفيضات وإعفاءات الضريبة، والكادر (Apec ونسب معاش الكادر)، وألزاس وموزيل، وتوزيع الأرباح، والبونص والمدفوعات غير المنتظمة.')
      + '</p>'
      + '<p class="muted small" style="margin:10px 0 0">'
      + (e ? 'One thing to know about the year: the 2026 scale is the one the law applies to 2025 incomes, and the scale for 2026 incomes comes with next year&rsquo;s finance law. French calculators use the current scale this way; the card does the same.'
           : 'حاجة لازم تعرفها عن السنة: شرائح 2026 هي اللي القانون بيطبقها على دخل 2025، وشرائح دخل 2026 بتيجي مع قانون المالية بتاع السنة الجاية. الحاسبات الفرنسية بتستخدم الشرائح السارية بنفس الطريقة، والكارت بيعمل زيهم.')
      + '</p>'
      + '<p class="muted small" style="margin:10px 0 0">' + (e ? 'Sources, with the year each figure is valid for:' : 'المصادر، ومعاها السنة اللي الرقم ساري فيها:') + '</p>'
      + '<ul class="small" style="margin:4px 0 0;padding-inline-start:18px">'
      + '<li><a href="https://bofip.impots.gouv.fr/bofip/2491-PGP.html/identifiant%3DBOI-IR-LIQ-20-10-20260407" target="_blank" rel="noopener noreferrer">DGFiP (BOFiP) — ' + (e ? 'income tax scale' : 'شرائح ضريبة الدخل') + '</a> <span class="muted">(2026)</span></li>'
      + '<li><a href="https://www.service-public.gouv.fr/particuliers/vosdroits/F1419" target="_blank" rel="noopener noreferrer">service-public.fr — ' + (e ? 'the scale and its worked cases' : 'الشرائح وأمثلتها المحسوبة') + '</a> <span class="muted">(2026)</span></li>'
      + '<li><a href="https://bofip.impots.gouv.fr/bofip/2495-PGP.html/identifiant%3DBOI-IR-LIQ-20-20-30-20260407" target="_blank" rel="noopener noreferrer">DGFiP (BOFiP) — ' + (e ? 'low-income taper' : 'تخفيض الدخل المنخفض') + '</a> <span class="muted">(2026)</span></li>'
      + '<li><a href="https://www.impots.gouv.fr/particulier/questions/comment-puis-je-beneficier-de-la-deduction-forfaitaire-de-10" target="_blank" rel="noopener noreferrer">impots.gouv.fr — ' + (e ? 'the 10% standard deduction, 509 to 14,555' : 'خصم 10% وحدوده 509 و14,555') + '</a> <span class="muted">(2026)</span></li>'
      + '<li><a href="https://www.urssaf.fr/accueil/outils-documentation/taux-baremes/taux-cotisations-secteur-prive.html" target="_blank" rel="noopener noreferrer">Urssaf — ' + (e ? 'private-sector contribution rates' : 'نسب التأمينات في القطاع الخاص') + '</a> <span class="muted">(01/01/2026)</span></li>'
      + '<li><a href="https://www.urssaf.fr/accueil/outils-documentation/taux-baremes/plafonds-securite-sociale.html" target="_blank" rel="noopener noreferrer">Urssaf — ' + (e ? 'social security ceiling, 48,060 a year' : 'حد التأمينات 48,060 في السنة') + '</a> <span class="muted">(2026)</span></li>'
      + '<li><a href="https://reglementation.agirc-arrco.fr/home/baremes/listes-area/baremes/cotisations-au-regime-agirc-arrco-en-2026.html" target="_blank" rel="noopener noreferrer">Agirc-Arrco — ' + (e ? 'supplementary pension rates' : 'نسب المعاش التكميلي') + '</a> <span class="muted">(01/01/2026)</span></li>'
      + '</ul></div>';
  }
  document.addEventListener('input', function(ev){
    var el = ev.target;
    if(!el || el.id !== 'gmSalaryGrossFR') return;
    var out = document.getElementById('gmSalaryOutFR');
    if(out) out.innerHTML = result(calc(el.value));
  });
  window.GM_SALARY_FR = {html: html, calc: calc, scale: scale, year: Y};
})();
