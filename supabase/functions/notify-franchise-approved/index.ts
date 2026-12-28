// notify-franchise-approved (MOZLYT): emails an applicant once HQ approves their franchise application.
// The email is in emails.ts (shared MOZLYT layout).
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { approvedEmail } from './emails.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: u } = await admin.auth.getUser(token);
    const email = (u?.user?.email || '').toLowerCase();
    if (!email) return json({ sent: false, reason: 'login' }, 401);
    const { data: adm } = await admin.from('admin_emails').select('email').ilike('email', email).maybeSingle();
    if (!adm) return json({ sent: false, reason: 'not_admin' }, 403);

    const body = await req.json().catch(() => ({}));
    const { data: app } = await admin.from('franchise_applications').select('id,name,email,status,user_id').eq('id', Number(body.application_id)).maybeSingle();
    if (!app || app.status !== 'approved') return json({ sent: false, reason: 'not_approved' });
    const to = app.email || (app.user_id ? (await admin.auth.admin.getUserById(app.user_id)).data.user?.email : '');
    if (!to) return json({ sent: false, reason: 'no_email' });

    const rk = Deno.env.get('RESEND_API_KEY');
    if (!rk) return json({ sent: false, reason: 'email_not_configured' });
    const from = Deno.env.get('MAIL_FROM') || 'MOZLYT <info@mozlyt.com>';
    const { data: bs } = await admin.from('billing_settings').select('pay_instructions').eq('id', 1).maybeSingle();
    const pay = String(bs?.pay_instructions || '').trim();
    const { html, text } = approvedEmail(app.name || '', pay);
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + rk, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to: [to], subject: 'Your MOZLYT franchise is approved: next step', html, text }) });
    return json({ sent: r.ok, reason: r.ok ? 'ok' : 'send_failed' });
  } catch (_e) {
    return json({ sent: false, reason: 'error' });
  }
});
