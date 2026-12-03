// Web Push sender for ghorba-masri: new jobs in the user's country, interview reminders, document expiry.
// Cron calls it with the service key; a device can also ask for a test push by proving its own auth secret.
import webpush from 'npm:web-push@3.6.7';

const SB_URL = Deno.env.get('SUPABASE_URL')!;
const SRK = Deno.env.get('SB_SERVICE_KEY')!;
const APP_URL = 'https://zyadabrahymmrsy467-art.github.io/ghorba-masri/';
webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') || APP_URL, Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!);

async function sb(method: string, path: string, body?: unknown) {
  const r = await fetch(SB_URL + path, {
    method,
    headers: { apikey: SRK, Authorization: 'Bearer ' + SRK, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!r.ok) throw new Error('sb ' + method + ' ' + path + ' -> ' + r.status + ' ' + (await r.text()));
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

type Sub = { id: string; user_id: string | null; endpoint: string; p256dh: string; auth: string; country: string | null; lang: string; tz: string | null;
  jobs: boolean; interviews: boolean; docs: boolean; doc_items: { t: string; d: string }[]; doc_sent: Record<string, string>; last_job_at: string };

// returns false when the endpoint is dead and the row was removed
async function push(sub: Sub, payload: Record<string, unknown>): Promise<boolean> {
  try {
    await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify(payload), { TTL: 60 * 60 * 12, urgency: 'normal' });
    return true;
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode;
    if (code === 404 || code === 410) { await sb('DELETE', '/rest/v1/push_subs?id=eq.' + sub.id); return false; }
    console.error('push failed', code, String((e as Error).message || e).slice(0, 120));
    return true;
  }
}

function localHour(tz: string | null): number {
  try { return parseInt(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: tz || 'Africa/Cairo' }).format(new Date()), 10) % 24; } catch (_) { return 12; }
}
function localDate(tz: string | null): string {
  try { return new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'Africa/Cairo' }).format(new Date()); } catch (_) { return new Date().toISOString().slice(0, 10); }
}
function daysBetween(a: string, b: string) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }

const T = {
  ar: {
    jobsTitle: (n: number, c: string) => n === 1 ? 'وظيفة جديدة في ' + c : n + ' وظائف جديدة في ' + c,
    int24: 'مقابلتك بكرة', int2: 'مقابلتك بعد ساعتين تقريبًا',
    doc: (t: string, n: number) => n <= 0 ? t + ' انتهى النهارده' : n === 1 ? t + ' ينتهي بكرة' : t + ' ينتهي بعد ' + n + ' يوم',
    docTitle: 'تنبيه مستند', docBody: 'افتح المستندات وراجع إجراءات التجديد.', test: 'التنبيهات شغالة', testBody: 'هتوصلك تنبيهات غربة مصري على الجهاز ده.',
  },
  en: {
    jobsTitle: (n: number, c: string) => n === 1 ? 'New job in ' + c : n + ' new jobs in ' + c,
    int24: 'Your interview is tomorrow', int2: 'Your interview is in about 2 hours',
    doc: (t: string, n: number) => n <= 0 ? t + ' expires today' : n === 1 ? t + ' expires tomorrow' : t + ' expires in ' + n + ' days',
    docTitle: 'Document reminder', docBody: 'Open Documents and check the renewal steps.', test: 'Notifications are on', testBody: 'Ghorba Masri alerts will reach this device.',
  },
} as const;

async function runAll() {
  const subs: Sub[] = (await sb('GET', '/rest/v1/push_subs?select=*')) || [];
  const stat = { subs: subs.length, jobs: 0, interviews: 0, docs: 0 };
  const nowIso = new Date().toISOString();

  // 1. new jobs in the subscriber's country
  for (const s of subs) {
    if (!s.jobs || !s.country) continue;
    const h = localHour(s.tz);
    if (h >= 22 || h < 8) continue; // quiet hours, the same jobs go out in the morning run
    const jobs = await sb('GET', '/rest/v1/imported_jobs?select=title,company,city,url,fetched_at&country=eq.' + encodeURIComponent(s.country) +
      '&fetched_at=gt.' + encodeURIComponent(s.last_job_at) + '&order=fetched_at.desc&limit=30');
    if (!jobs || !jobs.length) continue;
    const L = T[s.lang === 'en' ? 'en' : 'ar'];
    const first = jobs[0];
    const ok = await push(s, { title: L.jobsTitle(jobs.length, s.country), body: [first.title, first.company].filter(Boolean).join(' - '), url: APP_URL + '?go=jobs', tag: 'jobs', lang: s.lang });
    if (ok) { stat.jobs++; await sb('PATCH', '/rest/v1/push_subs?id=eq.' + s.id, { last_job_at: nowIso }); }
  }

  // 2. interview reminders (about 24h and about 2h ahead), only for signed-in subscribers
  const byUser = new Map<string, Sub[]>();
  subs.filter((s) => s.interviews && s.user_id).forEach((s) => byUser.set(s.user_id!, (byUser.get(s.user_id!) || []).concat(s)));
  if (byUser.size) {
    const now = Date.now();
    const apps = await sb('GET', '/rest/v1/job_applications?select=id,user_id,title,company,interview_at,push_rem_24,push_rem_2&interview_at=gt.' + encodeURIComponent(nowIso) +
      '&interview_at=lt.' + encodeURIComponent(new Date(now + 26 * 3600e3).toISOString()));
    for (const a of apps || []) {
      const us = byUser.get(a.user_id); if (!us) continue;
      const ms = Date.parse(a.interview_at) - now;
      const stage = ms <= 2.6 * 3600e3 ? 2 : (ms <= 25 * 3600e3 ? 24 : 0);
      if (!stage) continue;
      const col = stage === 2 ? 'push_rem_2' : 'push_rem_24';
      if (a[col] === a.interview_at) continue;
      if (stage === 2 && a.push_rem_24 !== a.interview_at && ms > 2.6 * 3600e3) continue;
      let any = false;
      for (const s of us) {
        const L = T[s.lang === 'en' ? 'en' : 'ar'];
        const when = new Date(a.interview_at).toLocaleTimeString(s.lang === 'en' ? 'en-GB' : 'ar-EG', { hour: '2-digit', minute: '2-digit', timeZone: s.tz || 'Africa/Cairo' });
        if (await push(s, { title: stage === 2 ? L.int2 : L.int24, body: [a.title, a.company].filter(Boolean).join(' - ') + ' (' + when + ')', url: APP_URL + '?go=apps', tag: 'int-' + a.id + '-' + stage, lang: s.lang })) any = true;
      }
      if (any) { stat.interviews++; await sb('PATCH', '/rest/v1/job_applications?id=eq.' + a.id, { [col]: a.interview_at }); }
    }
  }

  // 3. document expiry (only for devices that opted in to sharing expiry dates), at 30 / 7 / 1 / 0 days
  for (const s of subs) {
    if (!s.docs || !s.doc_items || !s.doc_items.length) continue;
    const h = localHour(s.tz); if (h < 8 || h >= 22) continue;
    const today = localDate(s.tz); const sent = Object.assign({}, s.doc_sent || {}); let changed = false;
    for (const it of s.doc_items) {
      const n = daysBetween(today, it.d);
      if (![30, 7, 1, 0].includes(n)) continue;
      const key = it.d + '|' + n; if (sent[key]) continue;
      const L = T[s.lang === 'en' ? 'en' : 'ar'];
      const ok = await push(s, { title: L.docTitle, body: L.doc(it.t || (s.lang === 'en' ? 'Document' : 'مستند'), n) + '. ' + L.docBody, url: APP_URL + '?go=docs', tag: 'doc-' + key, lang: s.lang });
      if (!ok) break;
      sent[key] = today; changed = true; stat.docs++;
    }
    if (changed) {
      for (const k of Object.keys(sent)) if (sent[k] < new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10)) delete sent[k];
      await sb('PATCH', '/rest/v1/push_subs?id=eq.' + s.id, { doc_sent: sent });
    }
  }
  return stat;
}

Deno.serve(async (req) => {
  const auth = req.headers.get('Authorization') || '';
  if (auth === 'Bearer ' + SRK) {
    try { return Response.json(await runAll()); } catch (e) { console.error(e); return Response.json({ error: String(e) }, { status: 500 }); }
  }
  // device-owned test push: caller must know the subscription's own auth secret
  if (req.method === 'POST') {
    try {
      const b = await req.json();
      if (b && b.action === 'test' && typeof b.endpoint === 'string' && typeof b.auth === 'string') {
        const rows: Sub[] = await sb('GET', '/rest/v1/push_subs?select=*&endpoint=eq.' + encodeURIComponent(b.endpoint) + '&auth=eq.' + encodeURIComponent(b.auth));
        if (!rows || !rows.length) return new Response('not found', { status: 404 });
        const s = rows[0]; const L = T[s.lang === 'en' ? 'en' : 'ar'];
        const ok = await push(s, { title: L.test, body: L.testBody, url: APP_URL, tag: 'test', lang: s.lang });
        return Response.json({ ok });
      }
    } catch (_) { /* fall through */ }
  }
  return new Response('unauthorized', { status: 401 });
});
