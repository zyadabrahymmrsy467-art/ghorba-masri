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
   Run: GEMINI_KEY_FILE=/path/to/key node scripts/refresh-world-news.mjs [--only=de-verbraucher] [--headlines-only] */
import fs from 'node:fs/promises';
import crypto from 'node:crypto';

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const MODEL_FALLBACK = 'gemini-3.6-flash';
const MAX_ITEMS_PER_SOURCE = 6; // one batched API call per source, never one call per headline
const MAX_PER_SOURCE = 6;      /* per feed */
const MAX_PER_COUNTRY = 10;    /* one block */
const MAX_MODEL_REQUESTS = 20; // hard per-run cap, including retries and fallback models
const CACHE_DAYS = 45;
const CARRY_FORWARD_DAYS = 7; // keep a quiet country visible briefly, using its real publication dates
const API = 'https://generativelanguage.googleapis.com/v1beta/models/';
const QUOTA_BILLING_RATE_LIMIT = /\b(?:402|403|429)\b|resource[\s_-]*exhausted|\bquota\b|rate[\s_-]*limit|\bbilling\b|payment required/i;
const HEADLINES_ONLY = process.argv.includes('--headlines-only');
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
const KEY = !HEADLINES_ONLY && process.env.GEMINI_KEY_FILE ? (await fs.readFile(process.env.GEMINI_KEY_FILE, 'utf8')).trim() : '';

const decode = s => String(s == null ? '' : s)
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
  .replace(/&amp;/g, '&').replace(/&[a-z]+;/gi, ' ').trim();

/* opinion, columns, live blogs and analysis never get summarised as if they were news */
const NOT_NEWS = /(opinion|opinione|editoriale|commento|column|editorial|live ?blog|liveblog|diretta|analysis|analisi|briefing|podcast|video|fotogallery|photo|رأي|مقال|مقالات|افتتاحية|تحليل|مباشر|بث مباشر|فيديو|صور|حوار)/i;

function parseFeed(payload){
  const raw = String(payload);
  if(raw.trimStart().startsWith('{')){
    const data = JSON.parse(raw);
    if(!Array.isArray(data.items)) return [];
    return data.items.slice(0, 40).flatMap(item => {
      const title = String(item?.title || '').trim();
      const link = String(item?.url || '').trim();
      const published = item?.publishedAt || item?.dateModified || '';
      const publicationMs = Date.parse(published);
      const publicationDate = Number.isFinite(publicationMs) ? new Date(publicationMs).toISOString() : null;
      const section = item?.section;
      const sectionName = typeof section === 'string' ? section : (section?.name || section?.slug || '');
      const cats = sectionName ? [String(sectionName)] : [];
      const desc = String(item?.summary || '').replace(/<[^>]+>/g, ' ').slice(0, 400);
      if(!title || !/^https:\/\//i.test(link)) return [];
      return [{ title, link, cats, desc, published_at: publicationDate }];
    });
  }
  const out = [];
  const blocks = raw.split(/<item[\s>]|<entry[\s>]/i).slice(1);
  for(const b of blocks.slice(0, 40)){
    const grab = re => { const m = b.match(re); return m ? decode(m[1]) : ''; };
    const title = grab(/<title[^>]*>([\s\S]*?)<\/title>/i);
    let link = grab(/<link[^>]*>([\s\S]*?)<\/link>/i);
    if(!link){ const m = b.match(/<link[^>]*href="([^"]+)"/i); if(m) link = decode(m[1]); }
    const cats = [...b.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)].map(m => decode(m[1]));
    const published = b.match(/<(pubDate|dc:date|published|date)\b[^>]*>([\s\S]*?)<\/\1\s*>/i);
    const publicationMs = published ? Date.parse(decode(published[2])) : NaN;
    const publicationDate = Number.isFinite(publicationMs) ? new Date(publicationMs).toISOString() : null;
    const desc = grab(/<description[^>]*>([\s\S]*?)<\/description>/i) || grab(/<summary[^>]*>([\s\S]*?)<\/summary>/i);
    if(!title || !/^https:\/\//i.test(link)) continue;
    out.push({ title, link, cats, desc: desc.replace(/<[^>]+>/g, ' ').slice(0, 400), published_at: publicationDate });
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

/* ---------- selection ---------- */
/* Ziad's test for this section: would an Egyptian living in that country act differently having read it?
   So the subject has to be residence, work, housing, cost of living, transport, health, schools or a rule
   that changes. An item is kept only when its headline carries a subject word and no block word: graphic
   crime, celebrity, sport, weather and festival pieces go, even when they touch money. */
function subject(src, title){
  const lang = (cfg.practical || {})[src.lang] || {};
  const keep = src.keep || lang.keep || [];
  const block = src.block || lang.block || [];
  if(!keep.length) return false;
  const t = ' ' + title.toLowerCase() + ' ';
  if(block.some(w => t.includes(w))) return false;
  return keep.some(w => t.includes(w));
}

/* Two outlets covering one event is one story. Headlines are compared as distinctive word sets: shared
   words plus overall overlap, so "Meloni in Bosnia, in visita al contingente" and "Meloni in Bosnia dai
   militari italiani" collapse while two unrelated stories that both mention a minister do not. */
const STOP = new Set(('della delle dello degli nella nelle negli sul sulla avec pour dans les des une aux van het een voor met och att med för på som ile için bir ve esta este como pero para entre desde hasta sobre según tras anche della sono stato stato wurde worden sowie dieser diese denen deren التي الذي اللاتي هذا هذه كان كانت وقد بعد قبل بين خلال حسب عند منذ حول').split(' '));
function toks(s){
  return new Set(String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 4 && !STOP.has(w)));
}
function sameEvent(a, b){
  let shared = 0;
  for(const t of a) if(b.has(t)) shared++;
  if(!shared) return false;
  const dice = 2 * shared / (a.size + b.size);
  return shared >= 3 || (shared >= 2 && dice >= 0.4);
}
/* the clearest version of an event: one that states a number, is not a fragment, comes from the outlet's
   practical section first, and already has a summary we paid for */
function quality(x){
  const digits = /\d/.test(x.title) ? 1 : 0;
  return digits * 2 + Math.min(x.title.length, 100) / 100 + (x.cached ? 0.6 : 0) - ((x.src.rank || 2) - 1) * 0.15;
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

/* The summary cache deliberately stores no source metadata. Keep the last published snapshot long enough
   to carry a quiet country's recent, dated stories without inventing or renewing their dates. */
let previousSnapshot = null;
if(!only.length && !HEADLINES_ONLY){
  try { previousSnapshot = JSON.parse(await fs.readFile('live/world-news.json', 'utf8')); }
  catch(e){ if(e.code !== 'ENOENT') console.log('world-news: prior snapshot unavailable for carry-forward'); }
}

const byCountry = {};
const report = [];
const fallbackResults = {};

/* phase one: read every feed and keep only items that pass the subject, country and shape filters */
for(const src of enabled){
  let items = [];
  try {
    const r = await fetch(src.url, { headers: { 'User-Agent': 'ghorba-masri/1.0 (+https://zyadabrahymmrsy467-art.github.io/ghorba-masri/)', 'Accept': 'application/json,application/rss+xml,application/xml,text/xml,*/*' } });
    if(!r.ok) throw new Error('http ' + r.status);
    items = parseFeed(await r.text());
  } catch(e){
    const row = { id: src.id, ok: false, error: String(e.message || e).slice(0, 80) };
    report.push(row);
    if(src.fallback_group){
      (fallbackResults[src.fallback_group] = fallbackResults[src.fallback_group] || []).push({ src, items: [], reportRow: row });
    }
    continue;
  }
  const seenT = new Set();
  const kept = items.filter(x => {
    if(NOT_NEWS.test(x.title) || x.cats.some(c => NOT_NEWS.test(c))) return false;
    /* a feed that is not filed under the country only counts when the headline names it */
    if(src.match && src.match.length && !src.match.some(w => x.title.includes(w))) return false;
    if(x.title.length < 25) return false;
    if(!subject(src, x.title)) return false;
    const k = x.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 28);
    if(seenT.has(k)) return false;
    seenT.add(k); return true;
  }).slice(0, MAX_PER_SOURCE);
  const row = { id: src.id, ok: true, fetched: items.length, kept: kept.length };
  report.push(row);
  if(src.fallback_group){
    (fallbackResults[src.fallback_group] = fallbackResults[src.fallback_group] || []).push({ src, items: kept, reportRow: row });
  }else{
    (byCountry[src.country] = byCountry[src.country] || []).push(...kept.map(x => Object.assign({}, x, { src })));
  }
}

/* Sources in the same fallback group are retried on every run, but only the highest-ranked
   source with eligible items supplies the country block. This keeps backups from blending into
   the primary feed's cards. */
for(const [group, candidates] of Object.entries(fallbackResults)){
  const ordered = candidates.slice().sort((a, b) => (a.src.rank || 2) - (b.src.rank || 2));
  const chosen = ordered.find(x => x.items.length > 0) || null;
  for(const candidate of ordered) if(candidate.reportRow) candidate.reportRow.selected = candidate === chosen;
  if(!chosen) continue;
  const { src, items } = chosen;
  (byCountry[src.country] = byCountry[src.country] || []).push(...items.map(x => Object.assign({}, x, { src })));
  console.log(' world-news: fallback group', group, 'selected', src.id, 'with', items.length, 'eligible item(s)');
}

/* phase two: one story per event, then the ten slots, then the summaries */
const countries = {};
const dupDropped = {};
for(const country of Object.keys(byCountry)){
  const groups = [];
  const list = byCountry[country].slice().sort((a, b) => (a.src.rank || 2) - (b.src.rank || 2));
  for(const x of list){
    x.tokens = toks(x.title);
    x.cached = !!cache.items[hash(x.title)];
    const hit = groups.find(g => sameEvent(g.tokens, x.tokens));
    if(!hit){ groups.push(x); continue; }
    if(quality(x) > quality(hit)){ hit.dup = hit.dup || []; hit.dup.push(hit.title); Object.assign(hit, x); }
    else { hit.dup = hit.dup || []; hit.dup.push(x.title); }
  }
  dupDropped[country] = groups.reduce((a, g) => a + ((g.dup || []).length), 0);
  const picked = groups.sort((a, b) => (a.src.rank || 2) - (b.src.rank || 2)).slice(0, MAX_PER_COUNTRY);

  const bySrc = {};
  for(const x of picked) (bySrc[x.src.id] = bySrc[x.src.id] || []).push(x);
  const out = [];
  for(const sid of Object.keys(bySrc)){
    const src = bySrc[sid][0].src;
    const fresh = bySrc[sid].filter(x => !cache.items[hash(x.title)]);
    if(!HEADLINES_ONLY && fresh.length){
      try {
        const s = await summarise(src, fresh);
        fresh.forEach((x, i) => { cache.items[hash(x.title)] = { s: cleanSummary(s[i] || ''), at: Date.now() }; });
      } catch(e){
        if(isQuotaBillingRateLimitError(e) || (e && e.code === 'MODEL_REQUEST_CAP')){
          console.error('world-news: Gemini quota/billing/rate-limit or request-cap stop; actual model requests:', modelRequests + '/' + MAX_MODEL_REQUESTS + '; aborting before writing either output file');
          throw e;
        }
        report.push({ id: sid, ok: false, error: 'summarise: ' + String(e.message || e).slice(0, 80) });
      }
    }
    for(const x of bySrc[sid]){
      out.push({ t: x.title, l: src.lang, u: x.link, s: src.name, a: HEADLINES_ONLY ? '' : cleanSummary((cache.items[hash(x.title)] || {}).s || ''), d: x.published_at });
    }
  }
  if(out.length) countries[country] = { items: out };
}

/* Keep an empty country block from flickering off when it has no new practical stories. Use only the
   prior published item, with its original source/date/link, and only while that publication date is
   within the short carry window. The article cache supplies summaries, not item metadata. */
const carriedCounts = {};
if(previousSnapshot && previousSnapshot.countries){
  const nowMs = Date.parse(iso);
  const carryCutoff = nowMs - CARRY_FORWARD_DAYS * 86400000;
  for(const [country, prior] of Object.entries(previousSnapshot.countries)){
    if((countries[country]?.items || []).length) continue;
    const recent = (prior.items || []).filter(x => {
      if(!x || !x.t || !x.s || !/^https:\/\//i.test(x.u || '')) return false;
      const published = Date.parse(x.d || '');
      return Number.isFinite(published) && published <= nowMs && published >= carryCutoff;
    }).sort((a, b) => Date.parse(b.d) - Date.parse(a.d)).slice(0, MAX_PER_COUNTRY);
    if(!recent.length) continue;
    countries[country] = { items: recent.map(x => {
      const cached = cleanSummary(cache.items[hash(x.t)]?.s || '');
      return { t:x.t, l:x.l, u:x.u, s:x.s, a:cached || cleanSummary(x.a || ''), d:x.d };
    })};
    carriedCounts[country] = recent.length;
  }
}

const data = {
  generated_at: iso,
  notice_ar: HEADLINES_ONLY
    ? 'العناوين الأصلية وروابط مصادرها فقط في هذا التحديث، من غير ملخص عربي.'
    : 'العناوين والتقارير ملك الناشرين المذكورين على كل بطاقة. إحنا بنلخص في كلامنا وبنحط لينك للمقال الأصلي، ومش بنعيد نشر نصهم.',
  notice_en: HEADLINES_ONLY
    ? 'Original headlines and source links only in this update, without Arabic summaries.'
    : 'The headlines and reports belong to the publishers named on each card. We summarise in our own words and link to the original article; we do not republish their text.',
  unavailable_ar: 'لسه مفيش عندنا مصدر أخبار موثوق لهذه الدولة. مش بنعرض headlines من غير مصدر يسمح بده.',
  unavailable_en: 'We do not have a trusted news source for this country yet. We do not show headlines from a publisher that has not allowed it.',
  countries
};

/* a scoped test run (--only=) must never overwrite the file the site serves: it writes a preview instead */
const OUT = only.length ? 'live/world-news.preview.json' : 'live/world-news.json';
await fs.writeFile(OUT, JSON.stringify(data), 'utf8');
if(!HEADLINES_ONLY) await fs.writeFile('live/world-news-cache.json', JSON.stringify(cache), 'utf8');
const n = Object.values(countries).reduce((a, c) => a + c.items.length, 0);
console.log('world-news:', Object.keys(countries).length, 'countries,', n, 'items,', HEADLINES_ONLY ? 'headline-only mode,' : 'translated mode,', 'actual model requests', modelRequests + '/' + MAX_MODEL_REQUESTS);
for(const r of report) console.log(' ', r.id, r.ok ? ('kept ' + r.kept + ' of ' + r.fetched + ' fetched' + (r.selected === true ? ' [selected]' : (r.selected === false ? ' [not selected]' : ''))) : ('FAILED ' + r.error));
for(const [country, count] of Object.entries(carriedCounts)) console.log('  carried forward', country, count, 'item(s) within', CARRY_FORWARD_DAYS, 'days');
for(const c of Object.keys(dupDropped)) console.log('  dupes dropped', c, dupDropped[c]);
