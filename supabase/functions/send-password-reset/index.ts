// send-password-reset: sends the branded MOZLYT "Reset your password" email through Resend.
// Called by MZ.recover() in js/mz-api.js. The link opens mozlyt.com/seller.html?type=recovery&token_hash=... (or
// franchise.html, admin.html, provider.html or rider.html when those sign-ins ask), and the email also carries a 6-digit code for every sign-in page.
// Deployed with verify_jwt off (anyone may ask for a reset; the answer never says whether the account exists).
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { resetEmailHtml, resetEmailText } from './email.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
const recent = new Map<string, number>();

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return json({ ok: true });
    const now = Date.now();
    if ((recent.get(email) || 0) > now - 60000) return json({ ok: true });
    recent.set(email, now);
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const { data, error } = await admin.auth.admin.generateLink({ type: 'recovery', email });
    const th = data?.properties?.hashed_token;
    const code = String(data?.properties?.email_otp || '');
    const PAGES: Record<string, string> = { franchise: 'franchise.html', admin: 'admin.html', provider: 'provider.html', rider: 'rider.html' };
    const page = PAGES[String(body.page || '')] || 'seller.html';
    if (error || !th) return json({ ok: true });
    const rk = Deno.env.get('RESEND_API_KEY');
    if (!rk) { console.error('reset mail: RESEND_API_KEY is not set'); recent.delete(email); return json({ ok: false, reason: 'email_not_configured' }, 502); }
    const from = Deno.env.get('MAIL_FROM') || 'MOZLYT <info@mozlyt.com>';
    const link = page === 'seller.html' ? 'https://mozlyt.com/seller.html?type=recovery&token_hash=' + encodeURIComponent(th)
      : 'https://mozlyt.com/' + page + '?type=recovery&token_hash=' + encodeURIComponent(th);
    const html = resetEmailHtml(email, link, code);
    const text = resetEmailText(email, link, code);
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + rk, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to: [email], subject: 'Reset your MOZLYT password', html, text }) });
    if (!r.ok) { const t = await r.text().catch(() => ''); console.error('reset mail: Resend refused', r.status, t.slice(0, 300)); recent.delete(email); return json({ ok: false, reason: 'send_failed', status: r.status }, 502); }
    return json({ ok: true });
  } catch (e) {
    console.error('reset mail: error', String(e));
    return json({ ok: false }, 500);
  }
});
