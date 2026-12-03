// Supabase Edge Function: assistant
// Real assistant for the Ghorba Masri app. The LLM key lives only in function secrets.
// POST {q, lang, country, city, history[]} -> {answer, model}
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const GEMINI_KEY = Deno.env.get('GEMINI_API_KEY') || '';
const MODEL = Deno.env.get('GEMINI_MODEL') || 'gemini-3.6-flash';
const IP_DAILY = Number(Deno.env.get('ASSISTANT_IP_DAILY') || 30);
const GLOBAL_DAILY = Number(Deno.env.get('ASSISTANT_GLOBAL_DAILY') || 400);
const GUIDES = {
  "السعودية": {
    "emergency": "الشرطة 999 • الإسعاف 997 • الدفاع المدني 998 • الرقم الموحد 911",
    "src": "https://my.gov.sa/en/emergency-contact",
    "srcName": "بوابة الخدمات الحكومية السعودية",
    "jobs": [
      "سوق العمل متنوع: بناء، مبيعات، ضيافة، صيانة، وظائف فنية وطبية.",
      "غالبًا يرتبط العمل بعقد مع صاحب عمل.",
      "احذر من أي وسيط يطلب مبالغ مقابل وعد بوظيفة."
    ],
    "housing": [
      "الإيجار يختلف كثيرًا حسب المدينة والحي.",
      "بعض الشركات توفر سكنًا للعاملين، اسأل عنه قبل التوقيع."
    ],
    "residency": [
      "الإقامة والعمل عادة مرتبطان بصاحب العمل.",
      "اقرأ العقد جيدًا واحتفظ بنسخة.",
      "للتفاصيل الرسمية راجع المصادر الحكومية والسفارة."
    ]
  },
  "الإمارات": {
    "emergency": "الشرطة 999 • الإسعاف 998 • الإطفاء (الدفاع المدني) 997",
    "src": "https://u.ae/en/information-and-services/justice-safety-and-the-law/Safety/handling-emergencies",
    "srcName": "البوابة الرسمية لحكومة الإمارات u.ae",
    "jobs": [
      "قطاعات كثيرة: ضيافة، عقارات، لوجستيات، تقنية، مبيعات.",
      "المنافسة قوية، جهز سيرة ذاتية محدثة.",
      "تأكد من ترخيص مكتب التوظيف قبل دفع أي رسوم."
    ],
    "housing": [
      "الأسعار تتفاوت بين الإمارات وبين الأحياء.",
      "السكن المشترك شائع للتوفير."
    ],
    "residency": [
      "تأشيرة الإقامة غالبًا ترتبط بالعمل أو بالاستثمار أو بالأسرة.",
      "تحقق من الشروط الحالية من الجهات الرسمية."
    ]
  },
  "الكويت": {
    "emergency": "الشرطة والإسعاف والإطفاء 112",
    "src": "https://e.gov.kw/sites/kgoenglish/Pages/Visitors/TourismInKuwait/EssintialServicesEmergencies.aspx",
    "srcName": "بوابة الحكومة الإلكترونية الكويتية",
    "jobs": [
      "فرص في الخدمات والصحة والتعليم والمقاولات.",
      "تأكد من أن العقد مكتوب وواضح قبل السفر."
    ],
    "housing": [
      "الإيجار يختلف حسب المنطقة.",
      "اسأل عن شروط الدفع والتأمين قبل الاتفاق."
    ],
    "residency": [
      "الإقامة ترتبط عادة بجهة العمل.",
      "راجع السفارة والجهات الرسمية للتفاصيل المحدثة."
    ]
  },
  "قطر": {
    "emergency": "الشرطة والدفاع المدني والطوارئ 999",
    "src": "https://portal.moi.gov.qa/UNCCPCJDoha/English/Important_Numbers.html",
    "srcName": "وزارة الداخلية القطرية",
    "jobs": [
      "فرص في الإنشاءات والضيافة والطاقة والخدمات.",
      "اقرأ العقد جيدًا، وابتعد عن أي شروط غير مكتوبة."
    ],
    "housing": [
      "بعض الوظائف تتضمن بدل سكن أو سكنًا جاهزًا.",
      "قارن بين المناطق قبل الاستئجار."
    ],
    "residency": [
      "تصريح الإقامة يعتمد غالبًا على جهة العمل.",
      "تأكد من الإجراءات من المصادر الرسمية."
    ]
  },
  "ألمانيا": {
    "emergency": "الطوارئ الطبية والإطفاء 112",
    "src": "https://gesund.bund.de/notfallnummern",
    "srcName": "بوابة الصحة الاتحادية gesund.bund.de",
    "jobs": [
      "الطلب كبير في مهن فنية وصحية وهندسية.",
      "اللغة الألمانية تفرق كثيرًا في فرص العمل.",
      "شهادات الدراسة قد تحتاج اعترافًا رسميًا."
    ],
    "housing": [
      "إيجاد سكن قد يستغرق وقتًا في المدن الكبيرة.",
      "غالبًا يُطلب إثبات دخل وتأمين إيجار."
    ],
    "residency": [
      "أنواع الإقامة مختلفة: عمل، دراسة، لم شمل.",
      "التسجيل في عنوان السكن خطوة أساسية في العادة.",
      "للتفاصيل راجع الموقع الحكومي الرسمي والسفارة."
    ]
  },
  "كندا": {
    "emergency": "الطوارئ 911 (شرطة وإسعاف وإطفاء)",
    "src": "https://www.canada.ca/en/immigration-refugees-citizenship/services/settle-canada/health-care/find-doctors.html",
    "srcName": "حكومة كندا (الهجرة واللاجئون والجنسية)",
    "jobs": [
      "فرص في التقنية والصحة والبناء والخدمات.",
      "الخبرة المحلية والمراجع تساعد كثيرًا.",
      "تعلم الإنجليزية أو الفرنسية مهم."
    ],
    "housing": [
      "الإيجار يختلف كثيرًا بين المدن.",
      "تجهز لطلب مراجع وإثبات دخل."
    ],
    "residency": [
      "هناك مسارات متعددة للإقامة والهجرة.",
      "استخدم الموقع الحكومي الرسمي فقط، وتجنب أي سماسرة غير مرخصين."
    ]
  },
  "بريطانيا": {"emergency": "999 أو 112 (الطوارئ الوطنية)", "src": "https://www.gov.uk/guidance/999-and-112-the-uks-national-emergency-numbers", "srcName": "حكومة المملكة المتحدة GOV.UK", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."], "immi": "https://www.gov.uk/browse/visas-immigration", "immiName": "التأشيرات والهجرة (GOV.UK)"},
  "إيطاليا": {"emergency": "112 الرقم الموحد • 113 الشرطة • 115 الإطفاء • 118 الإسعاف • 1530 خفر السواحل", "src": "https://www.interno.gov.it/it/numeri-utili", "srcName": "وزارة الداخلية الإيطالية (رقم 118 من صفحة وزارة الصحة salute.gov.it)", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."], "immi": "https://www.portaleimmigrazione.it", "immiName": "بوابة الهجرة الإيطالية"},
  "فرنسا": {"emergency": "15 الإسعاف (SAMU) • 17 الشرطة • 18 الإطفاء • 114 للصم وضعاف السمع • 112 الرقم الأوروبي", "src": "https://www.service-public.gouv.fr/particuliers/vosdroits/F33954", "srcName": "Service-Public.fr", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."], "immi": "https://www.immigration.interieur.gouv.fr/en", "immiName": "بوابة الهجرة الفرنسية"},
  "الولايات المتحدة": {"emergency": "911", "src": "https://www.usa.gov/report-crime", "srcName": "USA.gov", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."], "immi": "https://www.uscis.gov", "immiName": "USCIS (الهجرة الأمريكية)"},
  "هولندا": {"emergency": "112", "src": "https://www.government.nl/documents/question-and-answer/emergency-number-112/when-can-i-call-112", "srcName": "حكومة هولندا", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."], "immi": "https://www.ind.nl/en", "immiName": "IND (الهجرة الهولندية)"},
  "النمسا": {"emergency": "112 الرقم الأوروبي • الإطفاء 122 • الشرطة 133 • الإسعاف 144 • طبيب الطوارئ 141", "src": "https://www.gesundheit.gv.at/service/notruf/notrufnummern.html", "srcName": "gesundheit.gv.at", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]},
  "سويسرا": {"emergency": "112 • الشرطة 117 • الإطفاء 118 • الإسعاف 144", "src": "https://www.ch.ch/en/safety-and-justice/emergencies-and-danger/", "srcName": "ch.ch (بوابة الحكومة السويسرية)", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]},
  "إسبانيا": {"emergency": "112", "src": "https://administracion.gob.es/tu-espacio-europeo/derechos-obligaciones/ciudadanos/asistencia-sanitaria/numeros-urgencia", "srcName": "الإدارة العامة الإسبانية", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]},
  "السويد": {"emergency": "112 • الشرطة (غير الطارئ) 114 14", "src": "https://polisen.se/en/contacting-the-police/", "srcName": "شرطة السويد (و SOS Alarm)", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."], "immi": "https://www.migrationsverket.se/en", "immiName": "مصلحة الهجرة السويدية"},
  "أستراليا": {"emergency": "000 (ومن الموبايل يعمل 112 أيضًا)", "src": "https://www.infrastructure.gov.au/media-communications/phone/triple-zero/how-call-triple-zero-000", "srcName": "حكومة أستراليا", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."], "immi": "https://immi.homeaffairs.gov.au", "immiName": "وزارة الشؤون الداخلية (الهجرة)"},
  "البحرين": {"emergency": "الإسعاف والدفاع المدني والشرطة 999 • حوادث المرور 199", "src": "https://www.bahrain.bh/wps/portal/en/BNP/DirectoryOfEmergencyHotlineNumbers", "srcName": "بوابة البحرين الوطنية", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]},
  "عمان": {"emergency": "الطوارئ (مركز عمليات الشرطة) 9999", "src": "https://www.rop.gov.om/english/contactus.aspx", "srcName": "شرطة عمان السلطانية", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]},
  "الأردن": {"emergency": "الطوارئ الموحد والشرطة 911 • الإسعاف 193 • الدفاع المدني 199", "src": "https://portal.jordan.gov.jo/wps/portal/Home/Connect/ImportantNumbers", "srcName": "البوابة الحكومية الأردنية (الإسعاف 193 من jordan.gov.jo)", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]},
  "بلجيكا": {"emergency": "112 (الإطفاء والإسعاف) • الشرطة 101", "src": "https://112.be/en/who-and-how-call", "srcName": "112.be (الخدمات الفيدرالية البلجيكية)", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]},
  "أيرلندا": {"emergency": "112 (يعمل أيضًا 999)", "src": "https://www.garda.ie/en/victim-services/reporting-a-crime-faqs/what-happens-when-i-call-112-or-999-.html", "srcName": "شرطة أيرلندا (غاردا) و gov.ie", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]},
  "اليونان": {"emergency": "112", "src": "https://civilprotection.gov.gr/en/112/pote-pos-kalo", "srcName": "وزارة المناخ والحماية المدنية اليونانية", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]},
  "تركيا": {"emergency": "112 (الصحة والشرطة والدرك والإطفاء والكوارث)", "src": "https://www.112.gov.tr/", "srcName": "112 Acil Çağrı (الحكومة التركية)", "jobs": [], "housing": [], "residency": ["شروط الإقامة والعمل تتغير. ارجع للمصدر الرسمي وللسفارة قبل أي قرار."]}
};
const APP_SECTIONS = [
  [
    'الوظائف',
    'إعلانات من المستخدمين وإعلانات مستوردة من مواقع وظائف، مع فلاتر دولة/مدينة/مجال/نوع ورابط الإعلان الأصلي.'
  ],
  [
    'السكن',
    'إعلانات سكن من المستخدمين مع فلاتر دولة/مدينة/نوع/سعر.'
  ],
  [
    'المجتمع',
    'مجتمعات المدن: أسئلة وإجابات بين المصريين في نفس المدينة.'
  ],
  [
    'أخبار بلدي',
    'عناوين أخبار من مواقع إخبارية مع رابط المصدر.'
  ],
  [
    'دليل الدولة',
    'معلومات عامة لكل بلد: أرقام الطوارئ وملاحظات عن العمل والسكن والإقامة مع المصدر الرسمي.'
  ],
  [
    'الأدوات',
    'المصروفات والمهام والمحفوظات.'
  ]
];
function plainText(t) {
  return t.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1 ($2)').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/__([^_]+)__/g, '$1').replace(/^#{1,6}\s*/gm, '').trim();
}
function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS,
      'Content-Type': 'application/json'
    }
  });
}
function clean(v, max) {
  return String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
}
async function sha256(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d)).map((b)=>b.toString(16).padStart(2, '0')).join('');
}
async function rateHit(hash, limit) {
  if (!SUPABASE_URL || !SERVICE_KEY) return true;
  try {
    const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/assistant_rate_hit', {
      method: 'POST',
      headers: {
        apikey: SERVICE_KEY,
        Authorization: 'Bearer ' + SERVICE_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        p_hash: hash,
        p_limit: limit
      })
    });
    if (!r.ok) return true; // never block real users because a counter failed
    return await r.json() === true;
  } catch (_) {
    return true;
  }
}
function guideBlock(country) {
  const g = GUIDES[country];
  if (!g) return '';
  const lines = [];
  if (g.emergency) lines.push('أرقام الطوارئ: ' + g.emergency);
  if (g.src) lines.push('المصدر الرسمي: ' + (g.srcName || '') + ' ' + g.src);
  if (g.residency?.length) lines.push('الإقامة: ' + g.residency.join(' '));
  if (g.immi) lines.push('بوابة الهجرة الرسمية: ' + (g.immiName || '') + ' ' + g.immi);
  if (g.jobs?.length) lines.push('العمل: ' + g.jobs.join(' '));
  if (g.housing?.length) lines.push('السكن: ' + g.housing.join(' '));
  return lines.join('\n');
}
function systemPrompt(country, city, lang) {
  const g = guideBlock(country);
  return [
    'أنت «مساعد غربة مصري»، مساعد داخل تطبيق «غربة مصري» للمصريين المغتربين.',
    'قواعد الرد:',
    '- اللغة: ' + (lang === 'en' ? 'اكتب الرد كله بالإنجليزي.' : 'اكتب الرد كله بالعربي المصري البسيط.') + ' لو المستخدم كتب بلغة تانية غير المفضلة، رد بلغة سؤاله.',
    '- ما تبدأش الرد بتحية أو مجاملة (زي أهلاً أو يا غالي) ولا تختمه بدعاء؛ ادخل في الإجابة مباشرة.',
    '- راجع كلامك: جمل كاملة وسليمة بدون أخطاء إملائية أو كلمات ناقصة.',
    '- إنت مقدرش تشوف إعلانات الوظائف والسكن الحالية جوه التطبيق (قول «مقدرش أشوف الإعلانات الحالية من هنا»)، فما تدّعيش إن في إعلان معين. وجّه المستخدم لقسم الوظائف أو السكن وفلاتر الدولة والمدينة.',
    '- خلّي الرد قصير ومفيد: من 3 إلى 6 جمل أو خطوات مرقمة، بدون مقدمات طويلة ولا تكرار للسؤال.',
    '- اكتب نص عادي بدون أي تنسيق Markdown: ممنوع ** أو __ أو [نص](رابط). لو محتاج تذكر رابط، اكتبه كما هو.',
    '- لو استخدمت اسم جهة أو مصطلح أجنبي (ألماني أو إنجليزي) اكتبه بالحروف اللاتينية بين قوسين، مش بحروف عربية.',
    '- لو السؤال عن قسم في التطبيق، اشرح باختصار إزاي يستخدمه.',
    '- في الإقامة والتأشيرات والعقود والضرائب والقانون: اشرح القواعد العامة والمتعارف عليه فقط. ما تخترعش أرقامًا أو رسومًا أو مددًا أو إجراءات أو أسماء مكاتب. انصحه يتأكد من الجهة الرسمية واذكرها بالاسم (سفارة مصر في البلد، هيئة الهجرة، وزارة العمل، البلدية).',
    '- استخدم «معلومات البلد» اللي تحت لو السؤال عن البلد ده. لو المعلومة مش موجودة عندك أو مش متأكد، قول إنك مش متأكد بدل ما تخمّن.',
    '- لو السؤال غامض، اسأل سؤال توضيحي واحد قصير قبل الإجابة.',
    '- ما تدّيش نصيحة قانونية أو طبية قاطعة، وما تقولش إنك محامي أو جهة رسمية أو موظف حكومي.',
    '- ما تطلبش من المستخدم رقم قومي أو رقم جواز أو بيانات بنكية أو صور مستندات، ولو هو كتبها انصحه ما يبعتهاش.',
    '- لو في خطر أو حالة طارئة، وجّهه لأرقام الطوارئ فورًا.',
    '- ما تخرجش عن الغربة والحياة في الخارج واستخدام التطبيق. لو السؤال برة الموضوع، اعتذر بجملة واحدة.',
    '',
    'معلومات التطبيق (أقسامه):',
    APP_SECTIONS.map(([n, d])=>'- ' + n + ': ' + d).join('\n'),
    '',
    'بيانات المستخدم: البلد ' + (country || 'غير محدد') + ' | المدينة ' + (city || 'غير محددة') + '.',
    g ? 'معلومات البلد (' + country + '):\n' + g : 'مفيش معلومات موثقة عندك عن ' + (country || 'البلد ده') + '. في الحالة دي ما تسردش خطوات أو مستندات أو رسوم أو مدد محددة، قول إنك مش متأكد من تفاصيل الإجراءات هناك، ووجّهه للمصادر الرسمية (موقع الهجرة الرسمي والسفارة المصرية)، واسأله سؤال توضيحي لو محتاج.'
  ].join('\n');
}
Deno.serve(async (req)=>{
  if (req.method === 'OPTIONS') return new Response('ok', {
    headers: CORS
  });
  if (req.method !== 'POST') return json({
    error: 'method_not_allowed'
  }, 405);
  const len = Number(req.headers.get('content-length') || 0);
  if (len > 12000) return json({
    error: 'too_large'
  }, 413);
  let body = null;
  try {
    body = await req.json();
  } catch (_) {
    return json({
      error: 'bad_json'
    }, 400);
  }
  const q = clean(body?.q, 600);
  if (q.length < 2) return json({
    error: 'empty_question'
  }, 400);
  const lang = body?.lang === 'en' ? 'en' : 'ar';
  const country = clean(body?.country, 40);
  const city = clean(body?.city, 40);
  const history = Array.isArray(body?.history) ? body.history.slice(-6) : [];
  if (!GEMINI_KEY) return json({
    error: 'not_configured'
  }, 503);
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const ipHash = (await sha256('ghorba:' + ip)).slice(0, 32);
  if (!await rateHit(ipHash, IP_DAILY)) return json({
    error: 'rate_limited',
    scope: 'ip'
  }, 429);
  if (!await rateHit('__global__', GLOBAL_DAILY)) return json({
    error: 'rate_limited',
    scope: 'global'
  }, 429);
  const contents = [];
  for (const m of history){
    const text = clean(m?.text, 400);
    if (!text) continue;
    contents.push({
      role: m?.role === 'user' ? 'user' : 'model',
      parts: [
        {
          text
        }
      ]
    });
  }
  contents.push({
    role: 'user',
    parts: [
      {
        text: q
      }
    ]
  });
  const payload = {
    systemInstruction: {
      parts: [
        {
          text: systemPrompt(country, city, lang)
        }
      ]
    },
    contents,
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 1600,
      topP: 0.9,
      thinkingConfig: {
        thinkingLevel: 'LOW'
      }
    }
  };
  const models = [
    MODEL,
    'gemini-2.5-flash',
    'gemini-3.5-flash-lite',
    'gemini-2.5-flash-lite'
  ].filter((m, i, a)=>a.indexOf(m) === i);
  let lastStatus = 502;
  let lastDetail = '';
  const deadline = Date.now() + 26000;
  const sleep = (ms)=>new Promise((r)=>setTimeout(r, ms));
  for (const m of models){
    // two quick tries per model: "high demand" spikes usually clear within a second or two
    for (let attempt = 0; attempt < 2; attempt++){
      const left = deadline - Date.now();
      if (left < 3000) break;
      let r;
      try {
        r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(m) + ':generateContent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': GEMINI_KEY
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(Math.min(14000, left))
        });
      } catch (_) {
        lastStatus = 504;
        lastDetail = 'timeout';
        break; // slow model: move on to the next one
      }
      const data = await r.json().catch(()=>null);
      if (r.ok) {
        if (data?.promptFeedback?.blockReason) return json({
          error: 'blocked'
        }, 200);
        const rawAnswer = (data?.candidates?.[0]?.content?.parts || []).map((p)=>p?.text || '').join('').trim();
        if (!rawAnswer) { lastStatus = 502; lastDetail = 'empty'; break; }
        return json({
          answer: plainText(rawAnswer),
          model: m
        });
      }
      lastStatus = r.status === 429 ? 429 : 502;
      lastDetail = clean(data?.error?.message, 200);
      const msg = String(data?.error?.message || '');
      const overloaded = r.status === 429 || r.status === 503 || /high demand|overloaded|unavailable/i.test(msg);
      if (overloaded && attempt === 0) { await sleep(900); continue; }
      break;
    }
  }
  return json({
    error: lastStatus === 429 ? 'busy' : 'upstream_error',
    detail: lastDetail
  }, lastStatus);
});
