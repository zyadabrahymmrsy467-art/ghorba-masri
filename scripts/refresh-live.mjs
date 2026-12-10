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
async function jobs(){
  const out = [], sources = [];
  for(const [name, fn] of [
    ['Arbeitnow', async () => arbeitnow((await getJson('https://www.arbeitnow.com/api/job-board-api')).data)],
    ['Remotive', async () => remotive((await getJson('https://remotive.com/api/remote-jobs?limit=80')).jobs)]
  ]){
    try { const items = await fn(); out.push(...items); sources.push({ name, ok: true, count: items.length }); }
    catch(e){ sources.push({ name, ok: false, error: String(e.message || e) }); }
  }
  const seen = {}, uniq = [];
  for(const j of out){ if(seen[j.url]) continue; seen[j.url] = 1; uniq.push(j); }
  uniq.sort((a, b) => Date.parse(b.posted_at) - Date.parse(a.posted_at));
  return { generated_at: iso, sources, items: uniq.slice(0, 200) };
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
/* If every source failed, keep the previous file rather than wiping the app's content. */
const okCount = d => (d.sources || []).filter(s => s.ok && s.count > 0).length;
if(okCount(j) > 0) await write('live/jobs.json', j); else console.log('jobs: every source failed, keeping the previous file');
if(okCount(n) > 0) await write('live/news.json', n); else console.log('news: every source failed, keeping the previous file');
