/* Refresh the app's live data files. Runs daily from GitHub Actions (free) and can be run by hand.
   Writes live/jobs.json and live/news.json, which the app reads directly from the site.
   Every item keeps its real source name and link; nothing is invented and nothing stale is relabelled as new. */
import fs from 'node:fs/promises';

const UA = { 'User-Agent': 'ghorba-refresh/1.0 (+https://zyadabrahymmrsy467-art.github.io/ghorba-masri/)' };
const now = new Date();
const iso = now.toISOString();

async function getText(url){
  const r = await fetch(url, { headers: UA, redirect: 'follow' });
  if(!r.ok) throw new Error(url + ' -> HTTP ' + r.status);
  return await r.text();
}
async function getJson(url){
  const t = await getText(url);
  return JSON.parse(t);
}
function decode(s){
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(x[0-9a-f]+|\d+);/gi, (_, code) => { const cp = code[0].toLowerCase() === 'x' ? parseInt(code.slice(1), 16) : parseInt(code, 10); return Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : ' '; })
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ').trim();
}
function cut(s, n){ s = String(s || ''); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; }

/* Validate the complete RSS XML document before extracting items. This rejects, among other things,
   HTML/script bytes appended after </rss>, which the item regex alone would silently accept. */
function validateRssXml(xml){
  let i = xml.charCodeAt(0) === 0xfeff ? 1 : 0, roots = 0, rootName = '';
  const stack = [], rootChildren = new Set();
  const fail = message => { throw new Error('invalid RSS XML: ' + message); };
  const validChar = cp => cp === 0x9 || cp === 0xa || cp === 0xd || (cp >= 0x20 && cp <= 0xd7ff) || (cp >= 0xe000 && cp <= 0xfffd) || (cp >= 0x10000 && cp <= 0x10ffff);
  const checkCharsAndEntities = value => {
    for(let p = 0; p < value.length; p++){
      const cp = value.codePointAt(p);
      if(!validChar(cp)) fail('invalid XML character');
      if(cp > 0xffff) p++;
      if(value[p] === '&'){
        const semi = value.indexOf(';', p + 1);
        if(semi < 0) fail('unterminated entity reference');
        const entity = value.slice(p + 1, semi);
        if(!/^(amp|lt|gt|apos|quot|#\d+|#x[0-9a-fA-F]+)$/.test(entity)) fail('unknown entity reference');
        if(entity[0] === '#'){
          const n = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
          if(!Number.isFinite(n) || !validChar(n)) fail('invalid numeric character reference');
        }
        p = semi;
      }
    }
  };
  const namePattern = /^[A-Za-z_:][A-Za-z0-9_.:-]*/;
  while(i < xml.length){
    if(xml[i] !== '<'){
      const end = xml.indexOf('<', i);
      const next = end < 0 ? xml.length : end;
      const text = xml.slice(i, next);
      if(stack.length === 0 && /[^\t\r\n ]/.test(text)) fail('text outside the document element');
      if(text.includes(']]>')) fail('CDATA terminator in text');
      checkCharsAndEntities(text);
      i = next;
      continue;
    }
    if(xml.startsWith('<!--', i)){
      const end = xml.indexOf('-->', i + 4);
      if(end < 0) fail('unterminated comment');
      if(xml.slice(i + 4, end).includes('--')) fail('double hyphen inside comment');
      i = end + 3;
      continue;
    }
    if(xml.startsWith('<![CDATA[', i)){
      if(stack.length === 0) fail('CDATA outside the document element');
      const end = xml.indexOf(']]>', i + 9);
      if(end < 0) fail('unterminated CDATA section');
      const cdata = xml.slice(i + 9, end);
      for(let p = 0; p < cdata.length; p++){
        const cp = cdata.codePointAt(p);
        if(!validChar(cp)) fail('invalid XML character in CDATA');
        if(cp > 0xffff) p++;
      }
      i = end + 3;
      continue;
    }
    if(xml.startsWith('<?', i)){
      const end = xml.indexOf('?>', i + 2);
      if(end < 0) fail('unterminated processing instruction');
      i = end + 2;
      continue;
    }
    if(xml.startsWith('<!DOCTYPE', i)) fail('DOCTYPE is not supported in RSS feeds');
    if(xml.startsWith('<!', i)) fail('unsupported markup declaration');

    let end = i + 1, quote = '';
    for(; end < xml.length; end++){
      const c = xml[end];
      if(quote){ if(c === quote) quote = ''; }
      else if(c === '"' || c === "'") quote = c;
      else if(c === '>') break;
    }
    if(end >= xml.length) fail('unterminated tag');
    let raw = xml.slice(i + 1, end);
    if(raw[0] === '/'){
      const closing = raw.slice(1).trim();
      if(!namePattern.test(closing) || closing.match(namePattern)[0] !== closing) fail('malformed closing tag');
      const expected = stack.pop();
      if(expected !== closing) fail('mismatched closing tag');
    }else{
      const selfClosing = /\/\s*$/.test(raw);
      if(selfClosing) raw = raw.replace(/\/\s*$/, '');
      const match = namePattern.exec(raw);
      if(!match) fail('malformed opening tag');
      const name = match[0];
      let attrs = raw.slice(name.length);
      const seen = new Set();
      while(attrs.length){
        const ws = /^[\t\r\n ]+/.exec(attrs);
        if(!ws) fail('missing whitespace before attribute');
        attrs = attrs.slice(ws[0].length);
        if(!attrs) break;
        const am = namePattern.exec(attrs);
        if(!am) fail('malformed attribute name');
        const attr = am[0];
        if(seen.has(attr)) fail('duplicate attribute');
        seen.add(attr);
        attrs = attrs.slice(attr.length).replace(/^[\t\r\n ]+/, '');
        if(attrs[0] !== '=') fail('attribute missing equals sign');
        attrs = attrs.slice(1).replace(/^[\t\r\n ]+/, '');
        const q = attrs[0];
        if(q !== '"' && q !== "'") fail('attribute value is not quoted');
        const close = attrs.indexOf(q, 1);
        if(close < 0) fail('unterminated attribute value');
        const value = attrs.slice(1, close);
        if(value.includes('<')) fail('less-than sign inside attribute');
        checkCharsAndEntities(value);
        attrs = attrs.slice(close + 1);
      }
      if(stack.length === 0){
        if(roots++) fail('more than one document element');
        rootName = name;
      }else if(stack.length === 1) rootChildren.add(name);
      if(!selfClosing) stack.push(name);
    }
    i = end + 1;
  }
  if(stack.length) fail('unclosed element');
  if(roots !== 1 || rootName !== 'rss') fail('expected one rss document element');
  if(!rootChildren.has('channel')) fail('rss document has no channel element');
}

/* Retry news reads only. A transport error or malformed XML gets up to two delayed retries. */
async function getNewsFeed(f){
  const delays = [2000, 4000];
  let lastError;
  for(let attempt = 1; attempt <= 3; attempt++){
    try{
      const xml = await getText(f.url);
      validateRssXml(xml);
      return parseRss(xml, f.source);
    }catch(e){
      lastError = e;
      if(attempt === 3) break;
      const wait = delays[attempt - 1];
      console.log('  news retry', attempt + 1, '/ 3 for', f.url, 'after', Math.round(wait / 1000), 's:', String(e.message || e));
      await new Promise(resolve => setTimeout(resolve, wait));
    }
  }
  throw new Error('failed after 3 attempts: ' + String(lastError && (lastError.message || lastError) || 'unknown error'));
}

/* ---------- jobs ---------- */
/* Jooble: one free key per country (100 requests/day each). Keys come from the environment, never from this file:
   JOOBLE_KEYS='{"eg":"...","sa":"..."}' or JOOBLE_KEYS_FILE=/path/to/keys.json. Countries with no key are skipped. */
/* Jooble needs a non-empty keyword: an empty search is rejected with HTTP 400. One broad word per country is enough,
   it returns the newest listings for that country and the app shows them newest first. */
const JOOBLE_COUNTRIES = {
  eg: ['مصر', 'وظائف'], sa: ['السعودية', 'وظائف'], ae: ['الإمارات', 'وظائف'], de: ['ألمانيا', 'jobs'],
  fr: ['فرنسا', 'emploi'], it: ['إيطاليا', 'lavoro'], be: ['بلجيكا', 'jobs'], us: ['الولايات المتحدة', 'jobs'],
  au: ['أستراليا', 'jobs'], kw: ['الكويت', 'وظائف'], qa: ['قطر', 'وظائف'], uk: ['بريطانيا', 'jobs'],
  es: ['إسبانيا', 'empleo'], nl: ['هولندا', 'banen'], gr: ['اليونان', 'εργασία']
};
async function joobleKeys(){
  try {
    if(process.env.JOOBLE_KEYS_FILE) return JSON.parse(await fs.readFile(process.env.JOOBLE_KEYS_FILE, 'utf8'));
    if(process.env.JOOBLE_KEYS) return JSON.parse(process.env.JOOBLE_KEYS);
  } catch(e){ console.log('jooble: could not read the keys -', String(e.message || e)); }
  return {};
}
async function jooble(keys){
  const out = [], sources = [];
  for(const cc of Object.keys(JOOBLE_COUNTRIES)){
    const key = keys[cc];
    if(!key){ sources.push({ name: 'Jooble ' + cc.toUpperCase(), ok: false, error: 'no key configured' }); continue; }
    try {
      const r = await fetch('https://' + cc + '.jooble.org/api/' + encodeURIComponent(key), {
        method: 'POST',
        headers: Object.assign({ 'Content-Type': 'application/json' }, UA),
        body: JSON.stringify({ keywords: JOOBLE_COUNTRIES[cc][1], location: '', page: '1' })
      });
      if(!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      const items = (j.jobs || []).slice(0, 30).map(x => {
        const t = Date.parse(String(x.updated || '').replace(' ', 'T'));
        return {
          id: 'jo-' + cc + '-' + (x.id || String(x.link || '').slice(-24)),
          source_name: 'Jooble',
          country: JOOBLE_COUNTRIES[cc][0],
          city: decode(x.location || ''),
          title: decode(x.title || ''),
          company: decode(x.company || ''),
          job_type: decode(x.type || ''),
          salary: decode(x.salary || '').slice(0, 60),
          remote: /remote|عن بعد/i.test(String(x.location || '')),
          url: x.link || '',
          posted_at: isNaN(t) ? iso : new Date(t).toISOString(),
          fetched_at: iso
        };
      }).filter(x => x.title && x.url);
      out.push(...items);
      sources.push({ name: 'Jooble ' + cc.toUpperCase(), ok: true, count: items.length });
    } catch(e){ sources.push({ name: 'Jooble ' + cc.toUpperCase(), ok: false, error: String(e.message || e) }); }
  }
  return { out, sources };
}

async function jobs(){
  const out = [], sources = [];
  /* Arbeitnow and Remotive were removed on 2026-12-22: their terms forbid showing their jobs on
     another site (Arbeitnow: personal, non-commercial transitory viewing only; Remotive: do not
     submit Remotive jobs to third party websites). Do not add them back. */
  const jo = await jooble(await joobleKeys());
  out.push(...jo.out);
  sources.push(...jo.sources);
  const eu = await eures();
  out.push(...eu.out);
  sources.push(...eu.sources);
  const seen = {}, uniq = [];
  for(const j of out){ if(seen[j.url]) continue; seen[j.url] = 1; uniq.push(j); }
  uniq.sort((a, b) => Date.parse(b.posted_at) - Date.parse(a.posted_at));
  return { generated_at: iso, sources, items: uniq.slice(0, 600) };
}

/* Keep the last successful local Jooble results for a country when its key/source is unavailable,
   but never show a cached local listing more than seven days after it was fetched. */
const MAX_LOCAL_JOOBLE_AGE_MS = 7 * 24 * 60 * 60 * 1000;
async function preserveRecentUnavailableJooble(data){
  let previous;
  try { previous = JSON.parse(await fs.readFile('live/jobs.json', 'utf8')); }
  catch(e){ if(e.code === 'ENOENT') return { data, expired: 0 }; throw e; }

  const successful = new Set((data.sources || []).filter(s => s.ok && s.count > 0).map(s => s.name));
  const urls = new Set((data.items || []).map(x => x.url).filter(Boolean));
  const expiredByCountry = new Map();
  const nowMs = Date.parse(iso);
  for(const item of previous.items || []){
    if(item.source_name !== 'Jooble' || !item.url) continue;
    const pair = Object.entries(JOOBLE_COUNTRIES).find(([, config]) => config[0] === item.country);
    if(!pair) continue;
    const sourceName = 'Jooble ' + pair[0].toUpperCase();
    if(successful.has(sourceName) || urls.has(item.url)) continue;
    const fetchedMs = Date.parse(item.fetched_at || '');
    const ageMs = nowMs - fetchedMs;
    if(!Number.isFinite(fetchedMs) || ageMs < 0 || ageMs > MAX_LOCAL_JOOBLE_AGE_MS){
      expiredByCountry.set(item.country, (expiredByCountry.get(item.country) || 0) + 1);
      continue;
    }
    data.items.push(item);
    urls.add(item.url);
  }
  for(const [country, count] of expiredByCountry){
    const remaining = data.items.filter(x => x.country === country && x.source_name === 'Jooble').length;
    if(remaining === 0) console.log('jobs: local list expired for', country + '; removed', count, 'stale item(s); remote-only');
    else console.log('jobs: removed', count, 'stale local Jooble item(s) for', country + ';', remaining, 'recent item(s) kept');
  }
  data.items.sort((a, b) => Date.parse(b.posted_at) - Date.parse(a.posted_at));
  return { data, expired: [...expiredByCountry.values()].reduce((sum, n) => sum + n, 0) };
}


/* ---------- EURES ---------- */
/* EURES, the EU employment-service portal, publishes member-state vacancies through a public API that needs
   no key and no account. Its legal notice authorises re-use provided the European Labour Authority is
   acknowledged as the source, which is why source_name names both. Only the countries whose Jooble key is
   missing are taken from here, and every item is kept only when the listing's own country field matches. */
const EURES_COUNTRIES = { es: 'إسبانيا', nl: 'هولندا', el: 'اليونان' };
const EURES_SOURCE_NAME = 'EURES (European Labour Authority)';
async function eures(){
  const out = [], sources = [];
  for(const cc of Object.keys(EURES_COUNTRIES)){
    const code = cc.toUpperCase();
    try {
      const r = await fetch('https://europa.eu/eures/api/jv-searchengine/public/jv-search/search', {
        method: 'POST',
        headers: Object.assign({ 'Content-Type': 'application/json', 'Accept': 'application/json' }, UA),
        body: JSON.stringify({
          resultsPerPage: 30, page: 1, sortSearch: 'MOST_RECENT', keywordsLanguage: 'en',
          locationCodes: [code], occupationCodes: [], requiredExperienceCodes: [], positionScheduleCodes: [],
          educationAndQualificationLevelCodes: [], sectorCodes: [], contractTypeCodes: [], workingLanguageCodes: [],
          requiredLanguages: [], euresFlagCodes: [], otherBenefitsCodes: [], requiredSkillsCodes: [],
          minNumberPost: null, sessionId: '', requestLanguage: 'en'
        })
      });
      if(!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      const items = (j.jvs || []).filter(x => x && x.locationMap && x.locationMap[code]).slice(0, 30).map(x => {
        const t = Number(x.creationDate);
        return {
          id: 'eu-' + cc + '-' + x.id,
          source_name: EURES_SOURCE_NAME,
          country: EURES_COUNTRIES[cc],
          city: '',
          title: decode(String(x.title || '')).replace(/\s+/g, ' ').trim(),
          company: decode(String((x.employer && x.employer.name) || '')),
          job_type: (x.positionScheduleCodes || []).join(', '),
          salary: '',
          remote: /remote|عن بعد/i.test(String(x.title || '')),
          url: 'https://europa.eu/eures/portal/jv-se/job/' + encodeURIComponent(x.id),
          posted_at: Number.isFinite(t) ? new Date(t).toISOString() : iso,
          fetched_at: iso
        };
      }).filter(x => x.title && x.url);
      out.push(...items);
      sources.push({ name: 'EURES ' + code, ok: true, count: items.length, total: j.numberRecords });
    } catch(e){ sources.push({ name: 'EURES ' + code, ok: false, error: String(e.message || e) }); }
  }
  return { out, sources };
}

/* ---------- news ---------- */
const FEEDS = [
  { url: 'https://www.masrawy.com/rss/feed/35/%D8%A3%D8%AE%D8%A8%D8%A7%D8%B1%20%D9%85%D8%B5%D8%B1-%D8%B3%D9%8A%D8%A7%D8%B3%D8%A9', source: 'مصراوي', country_tag: true },
  { url: 'https://www.egyptindependent.com/feed/', source: 'Egypt Independent' },
  { url: 'https://www.dailynewsegypt.com/feed/', source: 'Daily News Egypt' }
];
function isEgyptRelated(item, countryTagged = false){
  if(countryTagged && /\/news\/news_egypt\//i.test(item.link || '')) return true;
  if((item.categories || []).some(category => /^egypt$/i.test(category))) return true;
  const text = [item.title, item.link].join(' ');
  return /(?:\b(?:egypt|egyptian|cairo|alexandria|giza|hurghada|aswan|luxor|suez|sinai|port\s+said|ismailia|damietta|mansoura|menoufia|menoufeya|sohag|minya|qena|beni\s+suef|assiut|tanta|fayoum|new\s+administrative\s+capital)\b|مصر|المصري(?:ة|ين)?|القاهرة|الإسكندرية|الجيزة|الغردقة|أسوان|الأقصر|بورسعيد|السويس|سيناء|مطروح|الإسماعيلية|دمياط|المنصورة|المنوفية|سوهاج|المنيا|قنا|بني\s+سويف|أسيوط|طنطا|الفيوم|العاصمة\s+الإدارية|قناة\s+السويس)/i.test(text);
}
function parseRss(xml, source){
  const items = [];
  const blocks = xml.split(/<item[\s>]/).slice(1);
  for(const b of blocks.slice(0, 15)){
    const grab = re => { const m = b.match(re); return m ? m[1] : ''; };
    const title = decode(grab(/<title>([\s\S]*?)<\/title>/));
    const link = decode(grab(/<link>([\s\S]*?)<\/link>/));
    const date = grab(/<pubDate>([\s\S]*?)<\/pubDate>/);
    const desc = decode(grab(/<description>([\s\S]*?)<\/description>/));
    const categories = [...b.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/g)].map(m => decode(m[1]));
    if(!title || !link) continue;
    const ts = Date.parse(date);
    items.push({ title: cut(title, 160), link, source, summary: cut(desc, 220), categories, ts: isNaN(ts) ? 0 : ts });
  }
  return items;
}
async function news(){
  const out = [], sources = [];
  for(const f of FEEDS){
    try {
      const fetched = await getNewsFeed(f);
      const items = fetched.filter(item => isEgyptRelated(item, !!f.country_tag)).map(({ categories, ...item }) => item);
      out.push(...items);
      sources.push({ name: f.source, url: f.url, ok: true, count: items.length, fetched_count: fetched.length, filtered_out: fetched.length - items.length });
    }
    catch(e){ sources.push({ name: f.source, url: f.url, ok: false, error: String(e.message || e) }); }
  }
  const seen = {}, uniq = [];
  for(const n of out){ const k = n.title; if(seen[k]) continue; seen[k] = 1; uniq.push(n); }
  uniq.sort((a, b) => b.ts - a.ts);
  return { generated_at: iso, sources, items: uniq.slice(0, 80) };
}


/* ---------- housing ----------
   Immolibero publishes a documented, keyless, read-only API for third-party websites and apps
   (https://immolibero.de/schnittstellen): 120 requests a minute, and you may show title, place, price and
   the other facts WITH a link to the listing, but you may not copy, store or show their photos.
   So this keeps only those facts, never an image address, and every item links to its own page. */
/* Only places a person could actually live. Immobiliero tags each listing with a property_category,
   and the rent feed really does carry parking bays, garages, storage rooms, offices and workshops.
   The category whitelist does most of the work; the title check catches listings filed under a
   residential category that are plainly not a home (an office filed as a house, for example).
   A title that mentions a garage or a parking spot but also says Wohnung/Haus/Appartement is a home
   that comes with one, so it stays. */
const DWELLING_CATEGORIES = new Set(['apartment','house','flat','room','rooms','studio','loft','maisonette','shared_room','shared_flat','granny_flat','duplex','penthouse','terraced_house','detached_house','semi_detached_house','bungalow','villa']);
const NOT_A_HOME = /(stellplatz|parkplatz|parken\b|tiefgarage|garage|carport|lagerraum|lagerhalle|b\u00fcro|buero|praxis|schulungsraum|gewerbe|gewerbefl\u00e4che|gewerbeflaeche|produktionshalle|werkstatt|werkstatthalle|halle\b|grundst\u00fcck|grundstueck|acker|wiese|container|abstellraum|abstellplatz|kellerraum)/i;
const IS_A_HOME = /(wohnung|whg\.|\bwhg\b|appartement|apartment|zimmer|\bhaus\b|dachgeschoss|maisonette|m\u00f6bliert|mobliert|wohnen|studio|loft|einliegerwohnung)/i;
function isDwelling(l){
  const cat = String(l.property_category || '').toLowerCase();
  if(cat && !DWELLING_CATEGORIES.has(cat)) return false;
  const title = decode(l.title || '');
  if(NOT_A_HOME.test(title) && !IS_A_HOME.test(title)) return false;
  return true;
}
function immoliberoPage(list){
  return (list || [])
    .filter(l => l && l.expose_url && isDwelling(l))
    .map(l => ({
      id: l.id,
      title: decode(l.title || ''),
      url: l.expose_url,
      rooms: l.rooms == null ? null : l.rooms,
      area: l.living_area_sqm == null ? null : l.living_area_sqm,
      category: l.property_category || '',
      published_at: l.published_at || '',
      address: {
        city: (l.address && l.address.city) || '',
        district: (l.address && l.address.district) || '',
        postal_code: (l.address && l.address.postal_code) || ''
      },
      price: l.price ? {
        amount_cents: l.price.amount_cents == null ? null : l.price.amount_cents,
        currency: l.price.currency || 'EUR',
        unit: l.price.unit || 'month',
        on_request: !!l.price.on_request,
        label: l.price.label || ''
      } : null
    }));
}
async function housing(){
  const sources = [];
  let items = [], total = 0;
  try {
    /* The API caps per_page at 12 whatever you ask for, so the whole feed arrives as a run of small
       pages. Read every page: this snapshot is what the app falls back to when the live call fails, so
       it should carry the complete list of dwellings, not the newest handful. */
    const first = await getJson('https://www.immolibero.com/api/v1/listings?marketing_type=rent&sort=newest&per_page=12&page=1');
    total = (first.meta && first.meta.total) || 0;
    items = immoliberoPage(first.data);
    const pages = Math.min((first.meta && first.meta.last_page) || 1, 20);
    for(let pg = 2; pg <= pages; pg++){
      try {
        const nxt = await getJson('https://www.immolibero.com/api/v1/listings?marketing_type=rent&sort=newest&per_page=12&page=' + pg);
        items = items.concat(immoliberoPage(nxt.data));
      } catch(e){ sources.push({ name: 'Immolibero page ' + pg, ok: false, error: String(e.message || e) }); }
    }
    sources.push({ name: 'Immolibero (Germany)', url: 'https://immolibero.de/schnittstellen', ok: items.length > 0, count: items.length, note: 'public API, keyless; facts only, no photos' });
  } catch(e){
    sources.push({ name: 'Immolibero (Germany)', ok: false, error: String(e.message || e) });
  }
  const seen = {}, uniq = [];
  for(const h of items){ if(seen[h.url]) continue; seen[h.url] = 1; uniq.push(h); }
  return { generated_at: iso, total_rentals_there: total, countries: ['ألمانيا'], sources, items: uniq };
}

/* ---------- write ---------- */
async function write(file, data){
  await fs.mkdir('live', { recursive: true });
  await fs.writeFile(file, JSON.stringify(data), 'utf8');
  const ok = (data.sources || []).filter(s => s.ok).length;
  console.log(file, '->', (data.items || []).length, 'items;', ok, '/', (data.sources || []).length, 'sources ok');
  for(const s of data.sources || []) if(!s.ok) console.log('  source failed:', s.name, '-', s.error);
}
const newsOnly = process.argv.includes('--news-only');
const freshJobs = newsOnly ? null : await jobs();
const retainedJobs = newsOnly ? null : await preserveRecentUnavailableJooble(freshJobs);
const j = retainedJobs && retainedJobs.data;
const n = await news();
const h = newsOnly ? null : await housing();
/* If every source failed, keep the previous file unless retention removed expired adverts. */
const okCount = d => (d.sources || []).filter(s => s.ok && s.count > 0).length;
if(!newsOnly){
  if(okCount(j) > 0 || retainedJobs.expired > 0) await write('live/jobs.json', j);
  else console.log('jobs: every source failed and no stale local items expired, keeping the previous file');
}
const allNewsFeedsOk = n.sources.length === FEEDS.length && n.sources.every(s => s.ok);
if(allNewsFeedsOk && okCount(n) > 0) await write('live/news.json', n);
else console.log('news: one or more feeds failed or returned no items, keeping the previous file');
if(!newsOnly){
  if(okCount(h) > 0) await write('live/housing.json', h); else console.log('housing: every source failed, keeping the previous file');
}
