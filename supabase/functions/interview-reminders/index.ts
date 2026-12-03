// Interview reminder emails for ghorba-masri.
// For each job_applications row with status=interview and an interview_at within
// the next 24h, send ONE Arabic email (claimed atomically via reminder_sent_for so
// cron retries never duplicate), unless the user opted out.
const SB_URL = Deno.env.get('SUPABASE_URL')!;
const SRK = Deno.env.get('SB_SERVICE_KEY')!;
const GMAIL_USER = Deno.env.get('GMAIL_USER')!;
const GMAIL_PASS = Deno.env.get('GMAIL_APP_PASSWORD')!;
const APP_URL = 'https://zyadabrahymmrsy467-art.github.io/ghorba-masri/';

async function sb(method: string, path: string, body?: unknown, prefer = 'return=minimal') {
  const r = await fetch(SB_URL + path, {
    method,
    headers: { apikey: SRK, Authorization: 'Bearer ' + SRK, 'Content-Type': 'application/json', Prefer: prefer },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!r.ok) throw new Error('sb ' + method + ' ' + path + ' -> ' + r.status + ' ' + (await r.text()));
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
function esc(s: unknown) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function b64(s: string) { return btoa(unescape(encodeURIComponent(s))); }

function fmt(iso: string, tz: string | null) {
  const zone = tz || 'UTC';
  let s: string;
  try {
    s = new Date(iso).toLocaleString('ar-EG', { dateStyle: 'full', timeStyle: 'short', timeZone: zone });
  } catch (_) {
    s = new Date(iso).toLocaleString('ar-EG', { dateStyle: 'full', timeStyle: 'short', timeZone: 'UTC' });
    return s + ' (UTC)';
  }
  return tz ? s + ' (' + zone + ')' : s + ' (UTC)';
}

function buildEmail(a: any, unsubUrl: string) {
  const row = (k: string, v: string) => v ? '<div style="margin:4px 0;font-size:14px"><span style="color:#64748b">' + k + ':</span> ' + esc(v) + '</div>' : '';
  return '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:560px;margin:auto;color:#0f172a">' +
    '<h2 style="margin:0 0 6px">تذكير: عندك مقابلة بكرة 🗓️</h2>' +
    '<p style="color:#475569;font-size:14px;margin-top:0">فاضل أقل من يوم على مقابلتك:</p>' +
    '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;margin:10px 0">' +
    '<div style="font-weight:700;font-size:16px">' + esc(a.title) + '</div>' +
    row('الشركة', a.company || '') + row('المكان', [a.city, a.country].filter(Boolean).join('، ')) +
    '<div style="margin:8px 0 4px;font-size:15px"><b>الموعد:</b> ' + esc(fmt(a.interview_at, a.interview_tz)) + '</div>' +
    (a.notes ? '<div style="margin-top:8px;font-size:13px;color:#475569;white-space:pre-wrap"><b>ملاحظاتك:</b> ' + esc(a.notes) + '</div>' : '') +
    '</div>' +
    '<a href="' + APP_URL + '" style="display:block;text-align:center;background:#16a34a;color:#fff;text-decoration:none;padding:12px;border-radius:10px;font-weight:700;margin:16px 0">فتح متابعة طلباتي</a>' +
    '<p style="color:#94a3b8;font-size:12px;line-height:1.8">بتستلم الإيميل ده مرة واحدة قبل كل مقابلة سجّلتها في تطبيق غربة مصري. ' +
    '<a href="' + esc(unsubUrl) + '" style="color:#94a3b8">إيقاف تذكيرات المقابلات</a></p></div>';
}

async function smtpSend(to: string, subject: string, html: string) {
  const conn = await Deno.connectTls({ hostname: 'smtp.gmail.com', port: 465 });
  const enc = new TextEncoder(); const dec = new TextDecoder();
  const buf = new Uint8Array(8192);
  const read = async (): Promise<string> => {
    let out = '';
    for (;;) {
      const n = await conn.read(buf);
      if (n === null) throw new Error('smtp eof');
      out += dec.decode(buf.subarray(0, n));
      const lines = out.replace(/\r/g, '').split('\n').filter(Boolean);
      if (lines.length && /^\d{3} /.test(lines[lines.length - 1])) return out;
    }
  };
  const cmd = async (s: string, expect: string): Promise<string> => {
    await conn.write(enc.encode(s + '\r\n'));
    const r = await read();
    const last = r.replace(/\r/g, '').split('\n').filter(Boolean).pop() || '';
    if (!last.startsWith(expect)) throw new Error('smtp ' + s.slice(0, 12) + ' -> ' + last);
    return r;
  };
  await read();
  await cmd('EHLO ghorba-masri', '250');
  await cmd('AUTH LOGIN', '334');
  await cmd(btoa(GMAIL_USER), '334');
  await cmd(btoa(GMAIL_PASS), '235');
  await cmd('MAIL FROM:<' + GMAIL_USER + '>', '250');
  await cmd('RCPT TO:<' + to + '>', '250');
  await cmd('DATA', '354');
  const msg = [
    'From: =?UTF-8?B?' + b64('غربة مصري') + '?= <' + GMAIL_USER + '>',
    'To: <' + to + '>',
    'Subject: =?UTF-8?B?' + b64(subject) + '?=',
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    b64(html).replace(/.{76}/g, '$&\r\n'),
    '.',
  ].join('\r\n');
  await cmd(msg, '250');
  try { await cmd('QUIT', '221'); } catch (_) { /* closing anyway */ }
  conn.close();
}

Deno.serve(async (req) => {
  if ((req.headers.get('Authorization') || '') !== 'Bearer ' + SRK) return new Response('unauthorized', { status: 401 });
  try {
    const now = new Date();
    const until = new Date(now.getTime() + 24 * 3600e3);
    const apps = await sb('GET',
      '/rest/v1/job_applications?select=id,user_id,title,company,country,city,notes,interview_at,interview_tz' +
      '&status=eq.interview&interview_at=gt.' + encodeURIComponent(now.toISOString()) +
      '&interview_at=lte.' + encodeURIComponent(until.toISOString()), undefined, 'return=representation');
    let sent = 0, skipped = 0, failed = 0;
    for (const a of apps || []) {
      // opt-out / token (create the prefs row on first use so the opt-out link has a token)
      let prefs = await sb('GET', '/rest/v1/interview_reminder_prefs?select=enabled,unsub_token&user_id=eq.' + a.user_id);
      if (!prefs || !prefs.length) {
        await sb('POST', '/rest/v1/interview_reminder_prefs', { user_id: a.user_id }, 'resolution=ignore-duplicates,return=minimal');
        prefs = await sb('GET', '/rest/v1/interview_reminder_prefs?select=enabled,unsub_token&user_id=eq.' + a.user_id);
      }
      if (!prefs[0].enabled) { skipped++; continue; }
      // atomic claim: only one run can flip reminder_sent_for to this interview_at
      const claimed = await sb('PATCH',
        '/rest/v1/job_applications?id=eq.' + a.id + '&or=(reminder_sent_for.is.null,reminder_sent_for.neq.' + encodeURIComponent(a.interview_at) + ')',
        { reminder_sent_for: a.interview_at }, 'return=representation');
      if (!claimed || !claimed.length) { skipped++; continue; }
      const ur = await fetch(SB_URL + '/auth/v1/admin/users/' + a.user_id, { headers: { apikey: SRK, Authorization: 'Bearer ' + SRK } });
      const email = ur.ok ? (await ur.json()).email : null;
      if (!email) { failed++; await sb('PATCH', '/rest/v1/job_applications?id=eq.' + a.id, { reminder_sent_for: null }); continue; }
      try {
        await smtpSend(email, 'تذكير بمقابلتك بكرة: ' + a.title + ' — غربة مصري', buildEmail(a, APP_URL + '?unsubint=' + prefs[0].unsub_token));
        sent++;
        console.log('reminder sent', a.id);
      } catch (e) {
        failed++;
        console.error('send failed', a.id, String(e));
        await sb('PATCH', '/rest/v1/job_applications?id=eq.' + a.id, { reminder_sent_for: null }); // retry next run
      }
    }
    return Response.json({ candidates: (apps || []).length, sent, skipped, failed });
  } catch (e) {
    console.error(e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
});
