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
  jobs: boolean; interviews: boolean; docs: boolean; city: string | null; city_alerts: boolean; last_city_at: string; last_city_push_at: string | null; doc_items: { t: string; d: string }[]; doc_sent: Record<string, string>; last_job_at: string };

// ---- Android (FCM HTTP v1). Service account JSON is a function secret named FCM_SERVICE_ACCOUNT. ----
let fcmCache: { token: string; exp: number } | null = null;
const b64url = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function fcmAccessToken(sa: { client_email: string; private_key: string; token_uri?: string }): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (fcmCache && fcmCache.exp - 60 > now) return fcmCache.token;
  const enc = new TextEncoder();
  const head = b64url(enc.encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const claim = b64url(enc.encode(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: sa.token_uri || 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })));
  const pem = sa.private_key.replace(/-----[A-Z ]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(head + '.' + claim));
  const r = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + head + '.' + claim + '.' + b64url(sig) });
  const j = await r.json();
  if (!r.ok || !j.access_token) throw new Error('fcm oauth ' + r.status);
  fcmCache = { token: j.access_token, exp: now + (j.expires_in || 3600) };
  return j.access_token;
}
// returns false when the token is dead and the row was removed
async function pushFcm(sub: Sub, payload: Record<string, unknown>): Promise<boolean> {
  const raw = Deno.env.get('FCM_SERVICE_ACCOUNT');
  if (!raw) { console.error('FCM_SERVICE_ACCOUNT not set, skipping android push'); return true; }
  try {
    const sa = JSON.parse(raw);
    const data: Record<string, string> = {};
    for (const [k, v] of Object.entries(payload)) if (v !== undefined && v !== null) data[k] = String(v);
    const r = await fetch('https://fcm.googleapis.com/v1/projects/' + sa.project_id + '/messages:send', {
      method: 'POST', headers: { Authorization: 'Bearer ' + await fcmAccessToken(sa), 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: { token: sub.endpoint.slice(4), data, android: { priority: 'HIGH', ttl: '43200s' } } }),
    });
    if (r.ok) return true;
    const txt = await r.text();
    const dead = r.status === 404 || txt.includes('UNREGISTERED') || (r.status === 400 && txt.includes('registration token'));
    if (dead) { await sb('DELETE', '/rest/v1/push_subs?id=eq.' + sub.id); return false; }
    console.error('fcm push failed', r.status, txt.slice(0, 160));
    return true;
  } catch (e) {
    console.error('fcm push error', String((e as Error).message || e).slice(0, 120));
    return true;
  }
}

// returns false when the endpoint is dead and the row was removed
async function push(sub: Sub, payload: Record<string, unknown>): Promise<boolean> {
  if (sub.endpoint.startsWith('fcm:')) return await pushFcm(sub, payload);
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
  const stat = { subs: subs.length, jobs: 0, interviews: 0, docs: 0, city: 0 };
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

  // 4. new places (approved) and new member-posted jobs in the subscriber's city: one grouped push, at most one per 6 hours, none in quiet hours, never for own posts
  for (const s of subs) {
    if (!s.city_alerts || !s.city) continue;
    const h = localHour(s.tz); if (h >= 22 || h < 8) continue;
    if (s.last_city_push_at && Date.now() - Date.parse(s.last_city_push_at) < 6 * 3600e3) continue;
    const q = '&city=eq.' + encodeURIComponent(s.city);
    const places = (await sb('GET', '/rest/v1/places?select=id,name,user_id&status=eq.approved' + q + '&approved_at=gt.' + encodeURIComponent(s.last_city_at) + '&limit=50')) || [];
    const jobs = (await sb('GET', '/rest/v1/jobs?select=id,title,user_id' + q + '&created_at=gt.' + encodeURIComponent(s.last_city_at) + '&limit=50')) || [];
    const np = places.filter((x: { user_id: string | null }) => !s.user_id || x.user_id !== s.user_id);
    const nj = jobs.filter((x: { user_id: string | null }) => !s.user_id || x.user_id !== s.user_id);
    if (!np.length && !nj.length) { continue; }
    const en = s.lang === 'en';
    const parts: string[] = [];
    if (np.length) parts.push(en ? np.length + (np.length === 1 ? ' new place' : ' new places') : np.length === 1 ? 'مكان جديد' : np.length + ' أماكن جديدة');
    if (nj.length) parts.push(en ? nj.length + (nj.length === 1 ? ' new job' : ' new jobs') : nj.length === 1 ? 'وظيفة جديدة' : nj.length + ' وظائف جديدة');
    const first = np.length ? np[0].name : nj[0].title;
    const ok = await push(s, { title: (en ? 'New in ' : 'جديد في ') + s.city, body: parts.join(en ? ' and ' : ' و') + ': ' + String(first).slice(0, 60), url: APP_URL + (np.length ? '?go=map' : '?go=jobs'), tag: 'city', lang: s.lang });
    if (ok) { stat.city++; await sb('PATCH', '/rest/v1/push_subs?id=eq.' + s.id, { last_city_at: nowIso, last_city_push_at: nowIso }); }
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
