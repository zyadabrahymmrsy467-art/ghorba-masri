/* Remote jobs open to residents of the countries we serve, from the Himalayas public API.
   Keyless and free. Licence (himalayas.app/terms, section 113): use is allowed in commercial apps,
   provided every job keeps its applicationLink and Himalayas is credited with a visible link.
   This writes live/remote.json only; jobs.json is untouched. */
import fs from 'node:fs/promises';

const API = 'https://himalayas.app/jobs/api';
const MAX = 3000;
const PER_COUNTRY = 40;
const COUNTRIES = {
  'الكويت': 'Kuwait', 'قطر': 'Qatar', 'بريطانيا': 'United Kingdom', 'إسبانيا': 'Spain',
  'هولندا': 'Netherlands', 'اليونان': 'Greece', 'ألمانيا': 'Germany', 'فرنسا': 'France',
  'إيطاليا': 'Italy', 'بلجيكا': 'Belgium', 'مصر': 'Egypt', 'السعودية': 'Saudi Arabia',
  'الإمارات': 'United Arab Emirates', 'أستراليا': 'Australia', 'الولايات المتحدة': 'United States'
};

async function page(offset){
  const r = await fetch(API + '?limit=20&offset=' + offset, {headers:{'User-Agent':'ghorba-masri/1.0 (+https://zyadabrahymmrsy467-art.github.io/ghorba-masri/)'}});
  if(!r.ok) throw new Error('himalayas ' + r.status);
  return r.json();
}

const out = {};
let pulled = 0, offset = 0;
while(offset < MAX){
  let d;
  try { d = await page(offset); } catch(e){ console.log('remote: page failed -', String(e.message||e)); break; }
  const jobs = d.jobs || [];
  if(!jobs.length) break;
  pulled += jobs.length;
  for(const j of jobs){
    const where = j.locationRestrictions || [];
    if(!j.applicationLink || !j.guid) continue;               /* the licence needs both */
    for(const [ar, en] of Object.entries(COUNTRIES)){
      if(!where.includes(en)) continue;
      const arr = out[ar] = out[ar] || [];
      if(arr.length >= PER_COUNTRY) continue;
      if(arr.some(x => x.u === j.guid)) continue;
      arr.push({t: String(j.title||'').slice(0,140), c: String(j.companyName||'').slice(0,80), u: j.guid, a: j.applicationLink, p: j.pubDate || 0});
    }
  }
  offset += 20;
}

const payload = {
  generated_at: new Date().toISOString(),
  source: {name: 'Himalayas', url: 'https://himalayas.app', licence: 'https://himalayas.app/terms#api'},
  note: 'Remote roles restricted to residents of each country. Not local vacancies.',
  countries: out
};
await fs.writeFile('live/remote.json', JSON.stringify(payload));
const counts = Object.entries(out).map(([k,v]) => k + ' ' + v.length).join(', ');
console.log('remote: pulled ' + pulled + ' listings; ' + counts);
