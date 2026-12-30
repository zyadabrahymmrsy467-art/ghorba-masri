/* Gulf net salary — Kuwait, Qatar, the UAE and Saudi Arabia, 2026.
   The honest answer in all four is the same: no personal income tax is charged on salaries, and an
   expatriate employee pays no social insurance, so the salary is paid gross. What differs is the scheme
   that covers nationals only, and the employer-side cost that never appears on the payslip.
   Statements of the tax position were read on 2026-12-30 from the PwC Worldwide Tax Summaries country
   pages (each carries its own "last reviewed" date), and each card links the country's own tax authority
   so a reader can check it there. No rate is printed for the national-only schemes, because those schemes
   do not apply to the expatriate this calculator is for, and printing a number we did not verify would be
   worse than naming the scheme. */
(function(){
  var YEAR = 2026;
  var G = {
    'الكويت': {
      en:'Kuwait', cur:'KWD', curAr:'دينار كويتي', curEn:'KWD',
      taxName:{ar:'وزارة المالية الكويتية', en:'Kuwait Ministry of Finance'}, taxUrl:'https://www.mof.gov.kw/',
      sumUrl:'https://taxsummaries.pwc.com/kuwait/individual/taxes-on-personal-income', sumDate:'2026-07-22',
      national:{ar:'التأمينات الاجتماعية (PIFSS) للمواطنين الكويتيين فقط', en:'Social insurance (PIFSS) covers Kuwaiti nationals only'},
      extra:{ar:'التعديلات الضريبية اللي نزلت في ديسمبر ٢٠٢٦ على الشركات مش على مرتبات الموظفين.', en:'The tax changes published in December 2026 concern companies, not employees\u2019 salaries.'}
    },
    'قطر': {
      en:'Qatar', cur:'QAR', curAr:'ريال قطري', curEn:'QAR',
      taxName:{ar:'الهيئة العامة للضرائب القطرية', en:'Qatar General Tax Authority'}, taxUrl:'https://www.gta.gov.qa/en',
      sumUrl:'https://taxsummaries.pwc.com/qatar/individual/taxes-on-personal-income', sumDate:'2026-09-17',
      national:{ar:'التأمينات الاجتماعية (GRSIA) للمواطنين القطريين فقط', en:'Social insurance (GRSIA) covers Qatari nationals only'},
      extra:{ar:'', en:''}
    },
    'الإمارات': {
      en:'United Arab Emirates', cur:'AED', curAr:'درهم إماراتي', curEn:'AED',
      taxName:{ar:'وزارة المالية الإماراتية', en:'UAE Ministry of Finance'}, taxUrl:'https://mof.gov.ae/en/',
      sumUrl:'https://taxsummaries.pwc.com/united-arab-emirates/individual/taxes-on-personal-income', sumDate:'2026-06-01',
      national:{ar:'التأمينات (GPSSA) للمواطنين الإماراتيين والخليجيين فقط', en:'Pension and social insurance (GPSSA) covers UAE and GCC nationals only'},
      extra:{ar:'ضريبة الشركات ٩٪ على الأرباح مش على المرتب.', en:'The 9% corporate tax applies to business profits, not to a salary.'}
    },
    'السعودية': {
      en:'Saudi Arabia', cur:'SAR', curAr:'ريال سعودي', curEn:'SAR',
      taxName:{ar:'هيئة الزكاة والضريبة والجمارك', en:'Zakat, Tax and Customs Authority'}, taxUrl:'https://zatca.gov.sa/en/RulesRegulations/Taxes/Pages/default.aspx',
      sumUrl:'https://taxsummaries.pwc.com/saudi-arabia/individual/taxes-on-personal-income', sumDate:'2026-06-01',
      national:{ar:'التأمينات (GOSI) للمواطنين السعوديين، والتأمين ضد المخاطر المهنية على صاحب العمل لغير السعوديين', en:'Social insurance (GOSI) covers Saudi nationals; for non-Saudis the employer pays the occupational-hazard cover'},
      extra:{ar:'اشتراك المخاطر المهنية لغير السعوديين على صاحب العمل، مش مخصوم من مرتبك.', en:'For non-Saudis the occupational-hazard contribution is the employer\u2019s, and is not taken from your pay.'}
    }
  };
  function en(){ try { return localStorage.getItem('gm_lang') === 'en'; } catch(e){ return false; } }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function num(n){ return Math.round(Number(n) || 0).toLocaleString('en-US'); }
  function r2(n){ return Math.round(n * 100) / 100; }
  function calc(grossMonth){
    var g = Math.max(0, Number(grossMonth) || 0);
    /* لا ضريبة دخل على المرتب، ولا اشتراك تأمينات على الوافد: الصافي = الإجمالي */
    return {gross:r2(g), tax:0, si:0, net:r2(g), year:r2(g * 12)};
  }
  function row(l, v, strong){
    return '<div class="row" style="justify-content:space-between;gap:10px;padding:5px 0;' + (strong ? 'border-top:1px solid var(--line,#e5e7eb);margin-top:4px;font-weight:600' : '') + '">'
      + '<span class="small">' + esc(l) + '</span><span class="small" dir="ltr" data-no-i18n style="white-space:nowrap">' + esc(v) + '</span></div>';
  }
  function money(n, cfg, e){ return num(n) + ' ' + (e ? cfg.curEn : cfg.cur); }
  function result(g, cfg){
    var e = en();
    return row(e ? 'Gross a month' : 'الإجمالي في الشهر', money(g.gross, cfg, e))
      + row(e ? 'Income tax on salary' : 'ضريبة الدخل على المرتب', e ? 'none' : 'مفيش')
      + row(e ? 'Employee social insurance' : 'تأمينات على الموظف', e ? 'none for expatriates' : 'مفيش على الوافد')
      + row(e ? 'Net a month' : 'الصافي في الشهر', money(g.net, cfg, e), true)
      + row(e ? 'Net a year (12 months)' : 'الصافي في السنة (12 شهر)', money(g.year, cfg, e), true)
      + row(e ? 'Deducted from gross' : 'المخصوم من الإجمالي', '0 %');
  }
  function card(name, cfg){
    var e = en(), id = 'gmSalaryGulf' + cfg.en.replace(/[^A-Za-z]/g, '');
    return '<div class="card guide-sec" style="margin-top:12px" id="' + id + 'Card">'
      + '<h3>' + (e ? 'Net salary calculator — ' + cfg.en + ', ' + YEAR : 'حاسبة صافي الراتب — ' + name + ' ' + YEAR) + '</h3>'
      + '<p class="small" style="margin:6px 0 10px">'
      + (e ? '<strong>Who this is for:</strong> an expatriate employee on a salary from a private employer. The answer here is short and it is the useful one: ' + cfg.en + ' charges no personal income tax on a salary, and nothing is deducted from an expatriate\u2019s pay for social insurance, so the salary is paid gross.'
           : '<strong>الحساب ده لمين:</strong> موظف وافد بياخد مرتب من صاحب عمل خاص. الإجابة هنا قصيرة ومفيدة: ' + name + ' مابتفرضش ضريبة دخل على المرتب، ومفيش استقطاع تأمينات على الوافد، فالمرتب بيتدفع صافي زي ما هو.')
      + '</p>'
      + '<p class="muted small" style="margin:0 0 10px">'
      + (e ? 'Write the gross monthly salary in ' + cfg.curEn + '.' : 'اكتب المرتب الإجمالي في الشهر بالـ' + cfg.curAr + '.')
      + '</p>'
      + '<label class="field"><span>' + (e ? 'Gross a month (' + cfg.curEn + ')' : 'الإجمالي في الشهر (' + cfg.curAr + ')') + '</span>'
      + '<input id="' + id + '" type="number" inputmode="numeric" min="0" step="100" value="10000" data-no-i18n></label>'
      + '<div id="' + id + 'Out">' + result(calc(10000), cfg) + '</div>'
      + '<p class="muted small" style="margin:10px 0 0">' + (e ? 'What is deducted instead: ' : 'اللي بيتخصم بدل كده: ') + esc(e ? cfg.national.en : cfg.national.ar) + '.'
      + ((e ? cfg.extra.en : cfg.extra.ar) ? ' ' + esc(e ? cfg.extra.en : cfg.extra.ar) : '') + '</p>'
      + '<p class="muted small" style="margin:10px 0 0">'
      + (e ? 'Not included: end-of-service gratuity (paid when you leave, not monthly), what the employer pays on your behalf, and any deduction your own employer makes for housing, transport, loans or absence. Those are contract terms, not tax.'
           : 'مش محسوب: مكافأة نهاية الخدمة (بتتدفع وقت ما تسيب الشغل، مش شهري)، واللي صاحب العمل بيدفعه عنك، وأي خصم بيعمله صاحب العمل بتاعك للسكن أو المواصلات أو السلف أو الغياب. دي شروط عقد، مش ضرائب.')
      + '</p>'
      + '<p class="muted small" style="margin:10px 0 0">' + (e ? 'Where the tax position was read, with the date of that reading:' : 'منين أخدنا وضع الضريبة، وتاريخ القراءة:') + '</p>'
      + '<ul class="small" style="margin:4px 0 0;padding-inline-start:18px">'
      + '<li><a href="' + esc(cfg.sumUrl) + '" target="_blank" rel="noopener noreferrer">PwC Worldwide Tax Summaries — ' + esc(e ? cfg.en : name) + ', taxes on personal income</a> <span class="muted">(' + esc(cfg.sumDate) + ')</span></li>'
      + '<li><a href="' + esc(cfg.taxUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(e ? cfg.taxName.en : cfg.taxName.ar) + '</a> <span class="muted">(' + YEAR + ')</span></li>'
      + '</ul></div>';
  }
  function html(country){
    var name = String(country || '').trim();
    var cfg = G[name];
    if(!cfg){
      var c = name.toLowerCase();
      for(var k in G){ if(G[k].en.toLowerCase() === c) { cfg = G[k]; name = k; break; } }
    }
    if(!cfg) return '';
    return card(name, cfg);
  }
  document.addEventListener('input', function(ev){
    var el = ev.target; if(!el || !el.id || el.id.indexOf('gmSalaryGulf') !== 0) return;
    var cfg = null, name = '';
    for(var k in G){ if('gmSalaryGulf' + G[k].en.replace(/[^A-Za-z]/g, '') === el.id){ cfg = G[k]; name = k; break; } }
    if(!cfg) return;
    var out = document.getElementById(el.id + 'Out');
    if(out) out.innerHTML = result(calc(el.value), cfg);
  });
  window.GM_SALARY_GULF = {html: html, calc: calc, year: YEAR, countries: Object.keys(G)};
})();
