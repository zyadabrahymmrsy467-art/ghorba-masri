// Daily job-alert emails for ghorba-masri.
// Reads job_alert_subs, finds imported_jobs newer than last_sent_at, sends an
// Arabic digest via Gmail SMTP (implicit TLS), then stamps last_sent_at.
const SB_URL = Deno.env.get('SUPABASE_URL')!;
const SRK = Deno.env.get('SB_SERVICE_KEY')!;
const GMAIL_USER = Deno.env.get('GMAIL_USER')!;
const GMAIL_PASS = Deno.env.get('GMAIL_APP_PASSWORD')!;
const APP_URL = 'https://zyadabrahymmrsy467-art.github.io/ghorba-masri/';
const MAX_JOBS = 12;
const WELCOME_DAYS = 14;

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

function esc(s: unknown) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function b64(s: string) { return btoa(unescape(encodeURIComponent(s))); }

function buildEmail(country: string, jobs: any[], unsubUrl: string) {
  const rows = jobs.map((j) =>
    '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;margin:10px 0">' +
    '<div style="font-weight:700;font-size:15px">' + esc(j.title) + '</div>' +
    '<div style="color:#475569;font-size:13px;margin-top:4px">' + esc(j.company || 'شركة غير مذكورة') +
    (j.city ? ' • ' + esc(j.city) : '') + (j.salary ? ' • ' + esc(j.salary) : '') + '</div>' +
    '<a href="' + esc(j.url || APP_URL) + '" style="display:inline-block;margin-top:8px;color:#1d4ed8;font-size:13px">فتح الإعلان الأصلي ←</a>' +
    '</div>').join('');
  return '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:560px;margin:auto;color:#0f172a">' +
    '<h2 style="margin:0 0 6px">وظايف جديدة في ' + esc(country) + ' 🔔</h2>' +
    '<p style="color:#475569;font-size:14px;margin-top:0">دي أحدث الوظايف اللي نزلت على تطبيق غربة مصري في ' + esc(country) + ':</p>' +
    rows +
    '<a href="' + APP_URL + '" style="display:block;text-align:center;background:#16a34a;color:#fff;text-decoration:none;padding:12px;border-radius:10px;font-weight:700;margin:16px 0">فتح التطبيق لكل الوظايف</a>' +
    '<p style="color:#94a3b8;font-size:12px;line-height:1.8">التقديم بيتم على موقع مصدر الإعلان الأصلي. بتستلم الإيميل ده لأنك فعّلت تنبيهات الوظايف في تطبيق غربة مصري. ' +
    '<a href="' + esc(unsubUrl) + '" style="color:#94a3b8">إيقاف التنبيهات</a></p></div>';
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
  const auth = req.headers.get('Authorization') || '';
  if (auth !== 'Bearer ' + SRK) return new Response('unauthorized', { status: 401 });
  try {
    const subs = await sb('GET', '/rest/v1/job_alert_subs?select=id,email,country,created_at,last_sent_at,unsub_token');
    const now = new Date();
    let sent = 0;
    for (const sub of subs || []) {
      const since = sub.last_sent_at || new Date(now.getTime() - WELCOME_DAYS * 864e5).toISOString();
      const jobs = await sb('GET',
        '/rest/v1/imported_jobs?select=title,company,city,salary,url,fetched_at' +
        '&country=eq.' + encodeURIComponent(sub.country) +
        '&fetched_at=gt.' + encodeURIComponent(since) +
        '&order=fetched_at.desc&limit=' + MAX_JOBS);
      if (jobs && jobs.length) {
        const unsub = APP_URL + '?unsub=' + sub.unsub_token;
        try {
          await smtpSend(sub.email, 'وظايف جديدة في ' + sub.country + ' — غربة مصري', buildEmail(sub.country, jobs, unsub));
          sent++;
          console.log('sent to', sub.email, sub.country, jobs.length);
        } catch (e) {
          console.error('send failed', sub.email, String(e));
          continue; // leave last_sent_at so the next run retries
        }
      }
      await sb('PATCH', '/rest/v1/job_alert_subs?id=eq.' + sub.id, { last_sent_at: now.toISOString() });
    }
    return Response.json({ subscribers: (subs || []).length, sent });
  } catch (e) {
    console.error(e);
    return Response.json({ error: String(e) }, { status: 500 });
  }
});
