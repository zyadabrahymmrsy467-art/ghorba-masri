/* News of the country the reader lives in, summarised in Arabic.
   What this does and does not do:
   - It reads a published news feed, keeps the headline, the link and the outlet, and writes a SHORT Arabic
     summary in our own words. It never reproduces the outlet's sentences and never translates them.
   - Every item carries the outlet name, the original headline in its own language and a link to the article.
   - Items that are opinion, columns, editorials, live blogs or analysis are dropped before the model sees them,
     by category or tag where the feed provides one and by title otherwise.
   - If the model cannot summarise an item cleanly, the item keeps its original headline and link and gets no
     Arabic text at all. No invented text, ever.
   - Summaries are cached by headline hash, so the same headline is never paid for twice.
   The kill switch is world-news-sources.json: set "enabled": false on a source. No code change needed.
   Run: GEMINI_KEY_FILE=/path/to/key node scripts/refresh-world-news.mjs [--only=it-ansa,de-tagesschau] */
import fs from 'node:fs/promises';
import crypto from 'node:crypto';

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const MODEL_FALLBACK = 'gemini-3.6-flash';
const MAX_ITEMS_PER_SOURCE = 6; // one batched API call per source, never one call per headline
const MAX_MODEL_REQUESTS = 20; // hard per-run cap, including retries and fallback models
const CACHE_DAYS = 45;
const API = 'https://generativelanguage.googleapis.com/v1beta/models/';
const QUOTA_BILLING_RATE_LIMIT = /\b(?:402|403|429)\b|resource[\s_-]*exhausted|\bquota\b|rate[\s_-]*limit|\bbilling\b|payment required/i;
let modelRequests = 0;
function modelRequestCapError(){
  const error = new Error('Gemini per-run request cap reached (' + MAX_MODEL_REQUESTS + '); refusing further requests');
  error.code = 'MODEL_REQUEST_CAP';
  return error;
}
function isQuotaBillingRateLimitError(error){
  return QUOTA_BILLING_RATE_LIMIT.test(String(error && (error.message || error) || ''));
}

const iso = new Date().toISOString();
const KEY = process.env.GEMINI_KEY_FILE ? (await fs.readFile(process.env.GEMINI_KEY_FILE, 'utf8')).trim() : '';

const decode = s => String(s == null ? '' : s)
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
  .replace(/&amp;/g, '&').replace(/&[a-z]+;/gi, ' ').trim();

/* opinion, columns, live blogs and analysis never get summarised as if they were news */
const NOT_NEWS = /(opinion|opinione|editoriale|commento|column|editorial|live ?blog|liveblog|diretta|analysis|analisi|briefing|podcast|video|fotogallery|photo|رأي|مقال|مقالات|افتتاحية|تحليل|مباشر|بث مباشر|فيديو|صور|حوار)/i;

function parseFeed(xml){
  const out = [];
  const blocks = String(xml).split(/<item[\s>]|<entry[\s>]/i).slice(1);
  for(const b of blocks.slice(0, 40)){
    const grab = re => { const m = b.match(re); return m ? decode(m[1]) : ''; };
    const title = grab(/<title[^>]*>([\s\S]*?)<\/title>/i);
    let link = grab(/<link[^>]*>([\s\S]*?)<\/link>/i);
    if(!link){ const m = b.match(/<link[^>]*href="([^"]+)"/i); if(m) link = decode(m[1]); }
    const cats = [...b.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)].map(m => decode(m[1]));
    const desc = grab(/<description[^>]*>([\s\S]*?)<\/description>/i) || grab(/<summary[^>]*>([\s\S]*?)<\/summary>/i);
    if(!title || !/^https:\/\//i.test(link)) continue;
    out.push({ title, link, cats, desc: desc.replace(/<[^>]+>/g, ' ').slice(0, 400) });
  }
  return out;
}

function hash(t){ return crypto.createHash('sha1').update(t).digest('hex').slice(0, 20); }

async function callGemini(prompt, model){
  if(modelRequests >= MAX_MODEL_REQUESTS) throw modelRequestCapError();
  modelRequests++;
  const r = await fetch(API + encodeURIComponent(model) + ':generateContent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
    })
  });
  if(!r.ok) throw new Error('gemini ' + r.status + ' ' + (await r.text()).slice(0, 160));
  const j = await r.json();
  const txt = j?.candidates?.[0]?.content?.parts?.map(p => p.text).join('') || '';
  return txt;
}

function summarisePrompt(source, items){
  const lines = items.map((x, i) => (i + 1) + '. [' + source.lang + '] ' + x.title).join('\n');
  return `You are summarising news headlines for an Arabic app that helps Egyptians living abroad.

For each numbered headline below, write a factual summary in Modern Standard Arabic, at most TWO short sentences, using only the facts stated in the headline. Rules:
- Facts only. No opinion, no colour, no adjectives of judgement, no speculation, no quotes.
- Do not translate the headline word for word. Report what it says in your own words.
- Return an empty string ONLY when the headline is an opinion piece, a column, a live blog, a question, a rumour with no stated fact, or so vague that no fact can be stated. A headline that names a source (a ministry, an agency, a named official, a news agency) states a fact and must be summarised.
- Do not add facts that are not in the headline.

Return ONLY JSON: {"items":[{"i":1,"s":"..."}]}

Headlines:
${lines}`;
}

/* A summary is only used if it is Arabic and clean: a model that slips a Georgian or Cyrillic letter into an
   Arabic word produces text a reader cannot trust, so that item falls back to its original headline and link. */
function cleanSummary(s){
  const t = String(s || '').trim();
  if(t.length < 20) return '';
  if(!/[\u0600-\u06FF]/.test(t)) return '';
  if(/[\u0370-\u03FF\u0400-\u04FF\u0530-\u058F\u10A0-\u10FF\u0590-\u05FF\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/.test(t)) return '';
  if(/\?{2,}|\uFFFD/.test(t)) return '';
  return t;
}

async function summarise(source, items){
  if(!KEY) throw new Error('no GEMINI_KEY_FILE');
  const prompt = summarisePrompt(source, items);
  let txt, lastErr;
  for(const model of [MODEL, MODEL, MODEL_FALLBACK, MODEL_FALLBACK]){
    try { txt = await callGemini(prompt, model); lastErr = null; break; }
    catch(e){
      lastErr = e;
      if(e && e.code === 'MODEL_REQUEST_CAP') break;
      if(isQuotaBillingRateLimitError(e)) break;   /* never retry a tier/usage limit through another model */
      await new Promise(r => setTimeout(r, 1500));
    }
  }
  if(lastErr) throw lastErr;
  /* a malformed model answer is not a reason to lose the source: the items stay, with their original
     headline and link and no Arabic, and the next run tries them again */
  let data = { items: [] };
  try { data = JSON.parse(txt); }
  catch(e){
    const m = String(txt).match(/\{[\s\S]*\}/);
    if(m){ try { data = JSON.parse(m[0]); } catch(e2){ data = { items: [] }; } }
  }
  const map = {};
  for(const row of (data.items || [])) if(row && row.i) map[Number(row.i)] = String(row.s || '').trim();
  /* lenient pass: a long answer sometimes comes back with a stray comma or a truncated tail, and losing
     every summary in the batch for that is not acceptable */
  if(!Object.keys(map).length){
    const re = /"i"\s*:\s*(\d+)[\s\S]{0,40}?"s"\s*:\s*"((?:[^"\\]|\\.)*)"/g;
    let m;
    while((m = re.exec(txt))){
      try { map[Number(m[1])] = JSON.parse('"' + m[2] + '"').trim(); } catch(e){ map[Number(m[1])] = m[2].trim(); }
    }
  }
  return items.map((x, i) => map[i + 1] || '');
}

/* ---------- run ---------- */
const cfg = JSON.parse(await fs.readFile('world-news-sources.json', 'utf8'));
const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const enabled = (cfg.sources || []).filter(s => s.enabled && (!only.length || only.includes(s.id)));

let cache = {};
try { cache = JSON.parse(await fs.readFile('live/world-news-cache.json', 'utf8')); } catch(e){ cache = { version: 1, items: {} }; }
cache.items = cache.items || {};
const cutoff = Date.now() - CACHE_DAYS * 86400000;
for(const k of Object.keys(cache.items)) if((cache.items[k].at || 0) < cutoff || !cache.items[k].s) delete cache.items[k];   /* an empty summary is a miss, not a result: retry it next run */

const countries = {};
const report = [];

for(const src of enabled){
  let items = [];
  try {
    const feedUrl = src.national_url || src.url;   /* the outlet's own national section where it has one */
    const r = await fetch(feedUrl, { headers: { 'User-Agent': 'ghorba-masri/1.0 (+https://zyadabrahymmrsy467-art.github.io/ghorba-masri/)', 'Accept': 'application/rss+xml,application/xml,text/xml,*/*' } });
    if(!r.ok) throw new Error('http ' + r.status);
    items = parseFeed(await r.text());
  } catch(e){
    report.push({ id: src.id, ok: false, error: String(e.message || e).slice(0, 80) });
    continue;
  }
  /* drop opinion / live / video etc. before anything reaches the model */
  /* drop opinion/live, drop fragments (a headline under 25 characters is usually a sub-headline of the
     story above it, not a story of its own), and drop repeats of the same story inside one source */
  const seenT = new Set();
  const kept = items.filter(x => {
    if(NOT_NEWS.test(x.title) || x.cats.some(c => NOT_NEWS.test(c))) return false;
    /* a general feed is only trusted when the headline names the country; a national section feed is
       already filed under the country, so it passes without the name */
    if(src.match && src.match.length && !src.match.some(w => x.title.includes(w))) return false;
    if(x.title.length < 25) return false;
    const k = x.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 28);
    if(seenT.has(k)) return false;
    seenT.add(k); return true;
  }).slice(0, MAX_ITEMS_PER_SOURCE);
  const fresh = kept.filter(x => !cache.items[hash(x.title)]);
  let summaries = new Map();
  for(const x of kept) if(cache.items[hash(x.title)]) summaries.set(hash(x.title), cache.items[hash(x.title)].s);

  if(fresh.length){
    try {
      const out = await summarise(src, fresh);
      fresh.forEach((x, i) => {
        const s = cleanSummary(out[i] || '');
        cache.items[hash(x.title)] = { s, at: Date.now() };
        summaries.set(hash(x.title), s);
      });
    } catch(e){
      if(isQuotaBillingRateLimitError(e) || (e && e.code === 'MODEL_REQUEST_CAP')){
        console.error('world-news: Gemini quota/billing/rate-limit or request-cap stop; actual model requests:', modelRequests + '/' + MAX_MODEL_REQUESTS + '; aborting before writing either output file');
        throw e;
      }
      report.push({ id: src.id, ok: false, error: 'summarise: ' + String(e.message || e).slice(0, 80) });
    }
  }

  const out = kept.map(x => ({
    t: x.title,            /* the outlet's own headline, in its own language */
    l: src.lang,
    u: x.link,
    s: src.name,
    a: cleanSummary(summaries.get(hash(x.title)) || '')   /* Arabic summary in our words; empty means show headline only */
  }));

  if(!out.length) continue;
  countries[src.country] = countries[src.country] || { items: [] };
  countries[src.country].items.push(...out);
  report.push({ id: src.id, ok: true, kept: out.length, summarised: out.filter(x => x.a).length, dropped: items.length - kept.length });
}

for(const c of Object.keys(countries)){
  const seen = {};
  countries[c].items = countries[c].items.filter(x => { if(seen[x.u]) return false; seen[x.u] = 1; return true; }).slice(0, 10);
}

const data = {
  generated_at: iso,
  notice_ar: 'العناوين والتقارير ملك الناشرين المذكورين على كل بطاقة. إحنا بنلخص في كلامنا وبنحط لينك للمقال الأصلي، ومش بنعيد نشر نصهم.',
  notice_en: 'The headlines and reports belong to the publishers named on each card. We summarise in our own words and link to the original article; we do not republish their text.',
  unavailable_ar: 'لسه مفيش عندنا مصدر أخبار موثوق لهذه الدولة. مش بنعرض headlines من غير مصدر يسمح بده.',
  unavailable_en: 'We do not have a trusted news source for this country yet. We do not show headlines from a publisher that has not allowed it.',
  countries
};

await fs.writeFile('live/world-news.json', JSON.stringify(data), 'utf8');
await fs.writeFile('live/world-news-cache.json', JSON.stringify(cache), 'utf8');
const n = Object.values(countries).reduce((a, c) => a + c.items.length, 0);
console.log('world-news:', Object.keys(countries).length, 'countries,', n, 'items,', 'actual model requests', modelRequests + '/' + MAX_MODEL_REQUESTS);
for(const r of report) console.log(' ', r.id, r.ok ? ('kept ' + r.kept + ', summarised ' + r.summarised + ', dropped ' + r.dropped) : ('FAILED ' + r.error));
