/* Spain, tax year 2026, monthly withholding (retención) for an ordinary indefinite contract, single with no
   children, one payer, no mortgage, mainland resident.
   Read on 2026-12-26 from AEAT's own "Algoritmo de cálculo de retenciones" for 2026 (sede.agenciatributaria,
   version of 10 September 2026) and the 2026 Social Security order (BOE-A-2026-7296):
   - Retention scale, TABLA 2 of the algorithm: nil to 12,450 then 19%; to 20,200 2,365.50 + 24%; to 35,200
     4,225.50 + 30%; to 60,000 8,725.50 + 37%; to 300,000 17,901.50 + 45%; 47% above.
   - General expenses 2,000; minimum personal 5,550; work-income reduction 7,302 up to 14,852 of net income,
     then 7,302 - 1.75 x the excess to 17,673.52, then 2,364.34 - 1.14 x the excess to 19,747.50, nil above.
   - Quota = scale(base) - scale(5,550), capped at 43% of the excess over 15,876 for salaries up to 35,200;
     no retention at all at or below 15,876; rate truncated at the second decimal and applied to gross.
   - Employee contributions: 4.70% common contingencies, 0.15% of the 0.90% intergenerational mechanism,
     1.55% unemployment, 0.10% training - 6.50% in total, on a base capped at 5,101.20 a month.
   Not included, and the card says so: the 15% and 2% minimum rates (they apply only to special contract
   types), Ceuta and Melilla residents, the regional scale (it applies in the annual return, not the
   monthly withholding), personal and family circumstances, and irregular pay. */
(function(){
  var Y = 2026, TOPE = 61214.40, COT = 0.0650, MINPER = 5550, GASTOS = 2000;
  var ESC = [[12450,0,0.19],[20200,2365.50,0.24],[35200,4225.50,0.30],[60000,8725.50,0.37],[300000,17901.50,0.45],[Infinity,125901.50,0.47]];
  function escala(base){
    var prev = 0;
    for(var i = 0; i < ESC.length; i++){
      var cap = ESC[i][0], cuota = ESC[i][1], rate = ESC[i][2];
      if(base <= cap) return cuota + (base - prev) * rate;
      prev = cap;
    }
    return 0;
  }
  function r2(n){ return Math.round(n * 100) / 100; }
  function calc(gross){
    gross = Math.max(0, Number(gross) || 0);
    var cot = COT * Math.min(gross, TOPE);
    var rnt = Math.max(0, gross - cot);
    var red20 = rnt <= 14852 ? 7302
      : (rnt <= 17673.52 ? 7302 - 1.75 * (rnt - 14852)
      : (rnt < 19747.50 ? 2364.34 - 1.14 * (rnt - 17673.52) : 0));
    red20 = r2(Math.max(0, red20));
    var otros = Math.min(GASTOS, Math.max(0, gross - cot));
    var base = Math.max(0, rnt - otros - red20);
    var cuota = Math.max(0, escala(base) - escala(MINPER));
    if(gross <= 35200){ var lim = (gross - 15876) * 0.43; if(lim > 0 && cuota > lim) cuota = lim; }
    var tipo = base > 0 ? Math.floor((cuota / gross) * 10000) / 100 : 0;
    if(gross <= 15876) tipo = 0;
    var retention = r2(gross * tipo / 100);
    var net = gross - cot - retention;
    return {gross:gross, cot:cot, base:base, red20:red20, cuota:r2(cuota), tipo:tipo, retention:retention, net:net, month:net / 12};
  }
  function en(){ try { return localStorage.getItem('gm_lang') === 'en'; } catch(e){ return false; } }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function money(n){ return n.toLocaleString('es-ES', {minimumFractionDigits:0, maximumFractionDigits:0}) + ' €'; }
  function row(l, v, strong){
    return '<div class="row" style="justify-content:space-between;gap:10px;padding:5px 0;' + (strong ? 'border-top:1px solid var(--line,#e5e7eb);margin-top:4px;font-weight:600' : '') + '">'
      + '<span class="small">' + esc(l) + '</span><span class="small" dir="ltr" data-no-i18n style="white-space:nowrap">' + esc(v) + '</span></div>';
  }
  function result(g){
    var e = en();
    return row(e ? 'Gross a year' : 'الراتب الإجمالي في السنة', money(g.gross))
      + row(e ? 'Social security (6.5%)' : 'التأمينات (6,5%)', '− ' + money(g.cot))
      + row(e ? 'Base after the work reduction' : 'الأساس بعد خصم العمل', money(g.base))
      + row(e ? 'Withholding rate' : 'نسبة الاستقطاع', g.tipo.toFixed(2) + ' %')
      + row(e ? 'Withheld (retención)' : 'المستقطع (retención)', '− ' + money(g.retention))
      + row(e ? 'Net a year' : 'الصافي في السنة', money(g.net), true)
      + row(e ? 'Net a month (12 payments)' : 'الصافي في الشهر (12 مرتب)', money(g.month), true);
  }
  function html(country){
    var c = String(country || '').trim().toLowerCase();
    if(!(country === 'إسبانيا' || c === 'spain' || c === 'españa')) return '';
    var e = en();
    return '<div class="card guide-sec" style="margin-top:12px" id="gmSalaryCardES">'
      + '<h3>' + (e ? 'Net salary calculator — Spain, 2026' : 'حاسبة صافي الراتب — إسبانيا 2026') + '</h3>'
      + '<p class="muted small" style="margin:6px 0 10px">'
      + (e ? 'Write the gross yearly salary in euro. This is the monthly withholding for an ordinary contract, single with no children, one payer, mainland. The regional scale applies in the annual return, not in the monthly withholding, so the region does not change this figure.'
           : 'اكتب الراتب الإجمالي في السنة باليورو. دي نسبة الاستقطاع الشهرية لعقد عادي، أعزب بدون أطفال، من مصدر واحد، وبر الصين. شرائح الإقليم بتتطبق في الإقرار السنوي مش في الاستقطاع الشهري، فالإقليم مش بيغير الرقم ده.')
      + '</p>'
      + '<p class="muted small" style="margin:0 0 10px">'
      + (e ? 'What was checked: the scale reproduces AEAT&rsquo;s own printed figure of 5,365.50 on a base of 24,000 exactly, and every other step follows their published algorithm in the order they publish it. Their document&rsquo;s only worked example stops at the quota, so the last step is checked against the algorithm rather than against a finished case.'
           : 'اللي اتأكدنا منه: شرائح الاستقطاع بتطلع نفس الرقم المنشور عند AEAT وهو 5,365.50 على أساس 24,000 بالظبط، وكل خطوة تانية ماشية على الخوارزمية المنشورة عندهم وبنفس ترتيبها. المثال الوحيد في وثيقتهم بيقف عند القسط، فالخطوة الأخيرة متأكدة من الخوارزمية مش من مثال كامل.')
      + '</p>'
      + '<label class="field"><span>' + (e ? 'Gross a year (euro)' : 'الإجمالي في السنة (يورو)') + '</span>'
      + '<input id="gmSalaryGrossES" type="number" inputmode="numeric" min="0" step="500" value="30000" data-no-i18n></label>'
      + '<div id="gmSalaryOutES">' + result(calc(30000)) + '</div>'
      + '<p class="muted small" style="margin:10px 0 0">'
      + (e ? 'Not included: the 15% and 2% minimum rates (special contract types only), Ceuta and Melilla, personal and family circumstances, mortgage deductions and irregular pay.' : 'مش محسوب: الحدود الدنيا 15% و2% (لأنواع عقود خاصة بس)، وسيوتة ومليلية، والظروف الشخصية والعائلية، وخصم القرض العقاري، والمدفوعات غير المنتظمة.')
      + '</p>'
      + '<p class="muted small" style="margin:10px 0 0">' + (e ? 'Sources, with the year each figure is valid for:' : 'المصادر، ومعاها السنة اللي الرقم ساري فيها:') + '</p>'
      + '<ul class="small" style="margin:4px 0 0;padding-inline-start:18px">'
      + '<li><a href="https://sede.agenciatributaria.gob.es/Sede/ayuda/descarga-programas-ayuda/retenciones/ejercicio-2026.html" target="_blank" rel="noopener noreferrer">AEAT — ' + (e ? 'retention algorithm 2026' : 'خوارزمية الاستقطاع 2026') + '</a> <span class="muted">(2026)</span></li>'
      + '<li><a href="https://www.boe.es/buscar/act.php?id=BOE-A-2026-7296" target="_blank" rel="noopener noreferrer">BOE — ' + (e ? 'social security bases and rates 2026' : 'أساسيات ونسب التأمينات 2026') + '</a> <span class="muted">(01/01/2026)</span></li>'
      + '</ul></div>';
  }
  document.addEventListener('input', function(ev){
    var el = ev.target;
    if(!el || el.id !== 'gmSalaryGrossES') return;
    var out = document.getElementById('gmSalaryOutES');
    if(out) out.innerHTML = result(calc(el.value));
  });
  window.GM_SALARY_ES = {html: html, calc: calc, escala: escala, year: Y};
})();
