/* Net salary calculator, Italy, tax year 2026.
   Every number below comes from a primary source, checked on 2026-12-26:
   - IRPEF brackets: Agenzia delle Entrate, "Aliquote e calcolo dell'Irpef", updated 13 January 2026.
     23% to 28,000; 33% from 28,000 to 50,000 (cut from 35 by the 2026 budget law); 43% above 50,000,
     i.e. 13,700 + 43% of the excess.
   - Detrazione per lavoro dipendente: art. 13 TUIR, text in force 10/11/2026 (Normattiva).
   - Taglio del cuneo: art. 1 commi 4-6 of L. 207/2024, still the rule for 2026 because the new Testo Unico
     (D.Lgs. 117/2026) applies from 1 January 2027 (art. 377). Its art. 13 comma 10 carries the same 1,000
     euro deduction from 2027, so the figure does not change at the boundary.
   - Employee contributions: 9.19% of the IVS rate (Allegato 1 to INPS Circolare 117/2022, "di cui 9,19% a
     carico del lavoratore"), plus the 1% additional contribution above 56,224 a year (INPS Circolare n. 6
     of 30 January 2026).
   What is NOT included, and the screen says so: regional and municipal surtaxes, family dependants, and any
   company-level agreement. A permanent contract is assumed. */
(function(){
  var IT = {
    year: 2026,
    currency: 'EUR',
    months: 13,
    inps: 0.0919,
    extraFrom: 56224,
    extraRate: 0.01,
    brackets: [[28000, 0.23], [50000, 0.33], [Infinity, 0.43]],
    sources: [
      {ar:'Agenzia delle Entrate — شرائح الضريبة وحسابها', en:'Agenzia delle Entrate — Irpef rates and calculation', u:'https://www.agenziaentrate.gov.it/portale/imposta-sul-reddito-delle-persone-fisiche-irpef-/aliquote-e-calcolo-dell-irpef-cittadini', d:'13/01/2026'},
      {ar:'المادة 13 من قانون الضرائب الموحد — خصم العمل', en:'Art. 13 TUIR — dependent-work deduction', u:'https://www.normattiva.it/atto/caricaDettaglioAtto?atto.articolo.numero=13&atto.codiceRedazionale=086U0917&atto.dataPubblicazioneGazzetta=1986-12-31&dataVigenza=10%2F11%2F2026&tipoDettaglio=singolavigenza', d:'10/11/2026'},
      {ar:'قانون الموازنة 2025 م. 207 م. 1 (تخفيض العبء على العمل)', en:'L. 207/2024 art. 1 (the cuneo rules for 2026)', u:'https://www.normattiva.it/eli/id/2024/12/31/24G00229/CONSOLIDATED', d:'2026'},
      {ar:'INPS — نسبة 9,19% على العامل', en:'INPS — the 9.19% employee share', u:'https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2022/10/Circolare_13970/Allegati/14969_Circolare-numero-117-del-20-10-2022_Allegato-n-1.pdf', d:'117/2022'},
      {ar:'INPS — الشريحة الأولى 56.224 يورو لعام 2026', en:'INPS — 56,224 first band for 2026', u:'https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2026/01/Circolare_15151/Allegati/16546_Circolare-numero-6-del-30-01-2026.pdf', d:'30/01/2026'}
    ]
  };

  function irpefLorda(R){
    var tax = 0, prev = 0;
    for(var i = 0; i < IT.brackets.length; i++){
      var cap = IT.brackets[i][0], rate = IT.brackets[i][1];
      if(R > prev) tax += (Math.min(R, cap) - prev) * rate;
      prev = cap;
      if(R <= cap) break;
    }
    return tax;
  }
  function detrazione(R){
    var d;
    if(R <= 15000) d = 1955;
    else if(R <= 28000) d = 1910 + 1190 * (28000 - R) / 13000;
    else if(R <= 50000) d = 1910 * (50000 - R) / 22000;
    else d = 0;
    if(R > 25000 && R <= 35000) d += 65;
    return d;
  }
  /* the cuneo: an exempt amount under 20,000, an extra deduction between 20,000 and 40,000 */
  function esente(redditoLavoro){
    if(redditoLavoro > 20000) return 0;
    if(redditoLavoro <= 8500) return 0.071 * redditoLavoro;
    if(redditoLavoro <= 15000) return 0.053 * redditoLavoro;
    return 0.048 * redditoLavoro;
  }
  function ulteriore(R){
    if(R <= 20000 || R > 40000) return 0;
    if(R <= 32000) return 1000;
    return 1000 * (40000 - R) / 8000;
  }
  function calc(gross){
    gross = Math.max(0, Number(gross) || 0);
    var contrib = IT.inps * gross + (gross > IT.extraFrom ? IT.extraRate * (gross - IT.extraFrom) : 0);
    var exempt = esente(gross);
    var R = Math.max(0, gross - contrib - exempt);
    var lorda = irpefLorda(R);
    var det = Math.min(lorda, detrazione(R) + ulteriore(R));
    var irpef = Math.max(0, lorda - det);
    var net = gross - contrib - irpef;
    return {gross:gross, contrib:contrib, exempt:exempt, taxable:R, lorda:lorda, det:det, irpef:irpef, net:net, month:net / IT.months};
  }
  function en(){ try { return localStorage.getItem('gm_lang') === 'en'; } catch(e){ return false; } }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function money(n){ return n.toLocaleString('it-IT', {minimumFractionDigits:0, maximumFractionDigits:0}) + ' €'; }
  function row(label, value, strong){
    return '<div class="row" style="justify-content:space-between;gap:10px;padding:5px 0;' + (strong ? 'border-top:1px solid var(--line,#e5e7eb);margin-top:4px;font-weight:600' : '') + '">'
      + '<span class="small">' + esc(label) + '</span><span class="small" dir="ltr" data-no-i18n style="white-space:nowrap">' + esc(value) + '</span></div>';
  }
  function resultHtml(g){
    var e = en();
    return row(e ? 'Gross a year' : 'الراتب الإجمالي في السنة', money(g.gross))
      + row(e ? 'INPS contributions' : 'تأمينات INPS', '− ' + money(g.contrib))
      + (g.exempt > 0 ? row(e ? 'Cuneo exempt amount' : 'المبلغ المعفى (تخفيض العبء)', '− ' + money(g.exempt)) : '')
      + row(e ? 'Taxable income' : 'الدخل الخاضع للضريبة', money(g.taxable))
      + row(e ? 'Irpef before deductions' : 'الضريبة قبل الخصومات', money(g.lorda))
      + row(e ? 'Deductions' : 'الخصومات', '− ' + money(g.det))
      + row(e ? 'Irpef paid' : 'الضريبة المدفوعة', '− ' + money(g.irpef))
      + row(e ? 'Net a year' : 'الصافي في السنة', money(g.net), true)
      + row(e ? 'Net a month (13 payments)' : 'الصافي في الشهر (13 مرتب)', money(g.month), true);
  }
  function html(country){
    var key = country === 'إيطاليا' || String(country || '').toLowerCase() === 'italy';
    if(!key) return '';
    var e = en();
    var demo = calc(30000);
    return '<div class="card guide-sec" style="margin-top:12px" id="gmSalaryCard">'
      + '<h3>' + (e ? 'Net salary calculator — Italy, 2026' : 'حاسبة صافي الراتب — إيطاليا 2026') + '</h3>'
      + '<p class="muted small" style="margin:6px 0 10px">'
      + (e ? 'Write the gross yearly salary in euro. The result is what the 2026 rules produce for a permanent contract: Irpef, the dependent-work deduction, the cuneo and the 9.19% INPS share. Regional and municipal surtaxes and family dependants are not included.'
           : 'اكتب الراتب الإجمالي في السنة باليورو. النتيجة حسب قواعد 2026 لعقد دائم: ضريبة الدخل، وخصم العمل، وتخفيض العبء، و9,19% تأمينات. ضرايب الإقليم والبلدية والأبناء مش محسوبين.')
      + '</p>'
      + '<label class="field"><span>' + (e ? 'Gross a year (euro)' : 'الإجمالي في السنة (يورو)') + '</span>'
      + '<input id="gmSalaryGross" type="number" inputmode="numeric" min="0" step="500" value="30000" data-no-i18n></label>'
      + '<div id="gmSalaryOut">' + resultHtml(demo) + '</div>'
      + '<p class="muted small" style="margin:10px 0 0">'
      + (e ? 'Sources, with the year each figure is valid for:' : 'المصادر، ومعاها السنة اللي الرقم ساري فيها:')
      + '</p><ul class="small" style="margin:4px 0 0;padding-inline-start:18px">'
      + IT.sources.map(function(s){ return '<li><a href="' + esc(s.u) + '" target="_blank" rel="noopener noreferrer">' + esc(e ? s.en : s.ar) + '</a> <span class="muted">(' + esc(s.d) + ')</span></li>'; }).join('')
      + '</ul></div>';
  }
  document.addEventListener('input', function(ev){
    var el = ev.target;
    if(!el || el.id !== 'gmSalaryGross') return;
    var out = document.getElementById('gmSalaryOut');
    if(out) out.innerHTML = resultHtml(calc(el.value));
  });
  window.GM_SALARY = {html: html, calc: calc, rules: IT};
})();
