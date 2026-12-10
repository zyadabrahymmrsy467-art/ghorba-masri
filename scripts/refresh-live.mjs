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
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ').trim();
}
function cut(s, n){ s = String(s || ''); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; }

/* ---------- jobs ---------- */
function arbeitnow(list){
  return (list || []).map(j => ({
    id: 'arb-' + (j.slug || j.url || '').toString().slice(-40),
    source_name: 'Arbeitnow',
    country: 'ألمانيا',
    city: decode(j.location || ''),
    title: decode(j.title || ''),
    company: decode(j.company_name || ''),
    job_type: (j.job_types || []).map(decode).join(', ').slice(0, 60),
    salary: '',
    remote: !!j.remote,
    url: j.url || '',
    posted_at: j.created_at ? new Date(Number(j.created_at) * 1000).toISOString() : iso,
    fetched_at: iso
  })).filter(j => j.title && j.url);
}
function remotive(list){
  return (list || []).map(j => ({
    id: 'rem-' + j.id,
    source_name: 'Remotive',
    country: 'عن بعد',
    city: decode(j.candidate_required_location || ''),
    title: decode(j.title || ''),
    company: decode(j.company_name || ''),
    job_type: decode(j.job_type || ''),
    salary: decode(j.salary || '').slice(0, 60),
    remote: true,
    url: j.url || '',
    posted_at: j.publication_date ? new Date(j.publication_date).toISOString() : iso,
    fetched_at: iso
  })).filter(j => j.title && j.url);
}
/* Jooble: one free key per country (100 requests/day each). Keys come from the environment, never from this file:
   JOOBLE_KEYS='{"eg":"...","sa":"..."}' or JOOBLE_KEYS_FILE=/path/to/keys.json. Countries with no key are skipped. */
/* Jooble needs a non-empty keyword: an empty search is rejected with HTTP 400. One broad word per country is enough,
   it returns the newest listings for that country and the app shows them newest first. */
const JOOBLE_COUNTRIES = {
  eg: ['مصر', 'وظائف'], sa: ['السعودية', 'وظائف'], ae: ['الإمارات', 'وظائف'], de: ['ألمانيا', 'jobs'],
  fr: ['فرنسا', 'emploi'], it: ['إيطاليا', 'lavoro'], be: ['بلجيكا', 'jobs'], us: ['الولايات المتحدة', 'jobs'],
  au: ['أستراليا', 'jobs']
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
  for(const [name, fn] of [
    ['Arbeitnow', async () => arbeitnow((await getJson('https://www.arbeitnow.com/api/job-board-api')).data)],
    ['Remotive', async () => remotive((await getJson('https://remotive.com/api/remote-jobs?limit=80')).jobs)]
  ]){
    try { const items = await fn(); out.push(...items); sources.push({ name, ok: true, count: items.length }); }
    catch(e){ sources.push({ name, ok: false, error: String(e.message || e) }); }
  }
  const jo = await jooble(await joobleKeys());
  out.push(...jo.out);
  sources.push(...jo.sources);
  const seen = {}, uniq = [];
  for(const j of out){ if(seen[j.url]) continue; seen[j.url] = 1; uniq.push(j); }
  uniq.sort((a, b) => Date.parse(b.posted_at) - Date.parse(a.posted_at));
  return { generated_at: iso, sources, items: uniq.slice(0, 600) };
}

/* ---------- news ---------- */
const FEEDS = [
  { url: 'https://www.youm7.com/rss/SectionRss?SectionID=65', source: 'اليوم السابع' },
  { url: 'https://www.youm7.com/rss/SectionRss?SectionID=203', source: 'اليوم السابع' },
  { url: 'https://www.egyptindependent.com/feed/', source: 'Egypt Independent' },
  { url: 'https://www.dailynewsegypt.com/feed/', source: 'Daily News Egypt' }
];
function parseRss(xml, source){
  const items = [];
  const blocks = xml.split(/<item[\s>]/).slice(1);
  for(const b of blocks.slice(0, 15)){
    const grab = re => { const m = b.match(re); return m ? m[1] : ''; };
    const title = decode(grab(/<title>([\s\S]*?)<\/title>/));
    const link = decode(grab(/<link>([\s\S]*?)<\/link>/));
    const date = grab(/<pubDate>([\s\S]*?)<\/pubDate>/);
    const desc = decode(grab(/<description>([\s\S]*?)<\/description>/));
    if(!title || !link) continue;
    const ts = Date.parse(date);
    items.push({ title: cut(title, 160), link, source, summary: cut(desc, 220), ts: isNaN(ts) ? 0 : ts });
  }
  return items;
}
async function news(){
  const out = [], sources = [];
  for(const f of FEEDS){
    try { const items = parseRss(await getText(f.url), f.source); out.push(...items); sources.push({ name: f.source, url: f.url, ok: true, count: items.length }); }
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
function immoliberoPage(list){
  return (list || [])
    .filter(l => l && l.property_category !== 'commercial' && l.expose_url)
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
    const first = await getJson('https://www.immolibero.com/api/v1/listings?marketing_type=rent&sort=newest&per_page=50&page=1');
    total = (first.meta && first.meta.total) || 0;
    items = immoliberoPage(first.data);
    const pages = Math.min((first.meta && first.meta.last_page) || 1, 2);
    for(let pg = 2; pg <= pages; pg++){
      try {
        const nxt = await getJson('https://www.immolibero.com/api/v1/listings?marketing_type=rent&sort=newest&per_page=50&page=' + pg);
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
const j = await jobs();
const n = await news();
const h = await housing();
/* If every source failed, keep the previous file rather than wiping the app's content. */
const okCount = d => (d.sources || []).filter(s => s.ok && s.count > 0).length;
if(okCount(j) > 0) await write('live/jobs.json', j); else console.log('jobs: every source failed, keeping the previous file');
if(okCount(n) > 0) await write('live/news.json', n); else console.log('news: every source failed, keeping the previous file');
if(okCount(h) > 0) await write('live/housing.json', h); else console.log('housing: every source failed, keeping the previous file');
