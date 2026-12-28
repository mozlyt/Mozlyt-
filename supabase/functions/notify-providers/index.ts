// notify-providers (MOZLYT): emails service providers about new bookings (provider_notifications not yet emailed).
// The email is in emails.ts (shared MOZLYT layout).
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { providerBookingEmail } from './emails.ts';

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  const rk = Deno.env.get('RESEND_API_KEY');
  if (!rk) return json({ sent: 0, reason: 'email_not_configured' });
  const from = Deno.env.get('MAIL_FROM') || 'MOZLYT <info@mozlyt.com>';
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const b = await req.json().catch(() => ({}));
  let q = admin.from('provider_notifications').select('id,provider_id,title,body,service').eq('emailed', false).order('id').limit(50);
  if (b.booking_id) q = q.eq('booking_id', Number(b.booking_id));
  const { data: rows } = await q;
  let sent = 0;
  for (const n of rows || []) {
    const { data: a } = await admin.from('provider_applications').select('email,name').eq('user_id', n.provider_id).maybeSingle();
    if (!a?.email) continue;
    const { html, text } = providerBookingEmail(a.name || '', n.service || '', n.body || '');
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + rk, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to: [a.email], subject: n.title, html, text }) });
    if (r.ok) { await admin.from('provider_notifications').update({ emailed: true }).eq('id', n.id); sent++; }
  }
  return json({ sent });
});
