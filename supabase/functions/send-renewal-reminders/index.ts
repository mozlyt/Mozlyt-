// send-renewal-reminders (MOZLYT): renewal reminders for shops and franchises, and friendly free-trial emails.
// The emails are in emails.ts (shared MOZLYT layout).
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { renewalEmail, tipEmail, PAY } from './emails.ts';

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });

async function mail(key: string, from: string, to: string, subject: string, html: string, text: string) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key.trim(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, html, text }),
  });
  return r.ok;
}

Deno.serve(async () => {
  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const rk = Deno.env.get('RESEND_API_KEY');
  const from = Deno.env.get('MAIL_FROM') || 'MOZLYT <info@mozlyt.com>';
  if (!rk) return json({ sent: 0, reason: 'email_not_configured' });

  const now = Date.now();
  const horizon = new Date(now + 8 * 864e5).toISOString();
  const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const dleft = (iso: string) => Math.ceil((new Date(iso).getTime() - now) / 864e5);
  let sent = 0;

  // shops and trainees with a shop
  const { data: sellers } = await admin.from('profiles').select('id,email,full_name,plan,sub_expires_at,renewal_notified_for,cancel_requested,status,franchise,account_type')
    .not('sub_expires_at', 'is', null).gt('sub_expires_at', new Date(now).toISOString()).lte('sub_expires_at', horizon);
  for (const p of sellers || []) {
    if (!p.email || p.franchise || p.cancel_requested || p.status === 'paused') continue;
    if (p.account_type === 'trainee') continue;
    const trial = !p.plan;
    const d = dleft(p.sub_expires_at);
    if (d > (trial ? 2 : 7)) continue;
    if (p.renewal_notified_for && new Date(p.renewal_notified_for).getTime() === new Date(p.sub_expires_at).getTime()) continue;
    const subject = trial ? 'Your MOZLYT free trial ends ' + (d <= 1 ? 'soon' : 'in ' + d + ' days') : 'Renew your MOZLYT subscription';
    const m = renewalEmail(subject, p.full_name, 'MOZLYT shop', d, fmt(p.sub_expires_at), trial ? PAY : 'https://mozlyt.com/seller.html#sub', trial);
    if (await mail(rk, from, p.email, subject, m.html, m.text)) {
      await admin.from('profiles').update({ renewal_notified_for: p.sub_expires_at }).eq('id', p.id);
      sent++;
    }
  }

  // friendly trial tips (day 1, day 3) and a soft note after the trial ends
  const since = new Date(now - 12 * 864e5).toISOString();
  const { data: trials } = await admin.from('profiles').select('id,email,full_name,plan,store_slug,created_at,sub_expires_at,cancel_requested,status,franchise,account_type')
    .is('plan', null).eq('account_type', 'seller').gt('created_at', since);
  for (const p of trials || []) {
    if (!p.email || p.franchise || p.cancel_requested || p.status === 'paused' || !p.sub_expires_at) continue;
    const age = Math.floor((now - new Date(p.created_at).getTime()) / 864e5);
    const over = Math.floor((now - new Date(p.sub_expires_at).getTime()) / 864e5);
    let k = '';
    if (age >= 1 && age <= 2 && over < 0) k = 'tip1';
    else if (age >= 3 && age <= 4 && over < 0) k = 'tip3';
    else if (over >= 1 && over <= 3) k = 'ended';
    if (!k) continue;
    const lg = await admin.from('admin_alert_log').insert({ tbl: 'trial_' + k, row_id: p.id });
    if (lg.error) continue;
    const m = tipEmail(k, p.full_name, p.store_slug);
    if (await mail(rk, from, p.email, m.s, m.html, m.text)) sent++;
    else await admin.from('admin_alert_log').delete().eq('tbl', 'trial_' + k).eq('row_id', p.id);
  }

  // franchises
  const { data: frs } = await admin.from('profiles').select('id,email,full_name,franchise_plan,franchise_expires_at,franchise_notified_for,franchise_paused')
    .eq('franchise', true).not('franchise_expires_at', 'is', null).gt('franchise_expires_at', new Date(now).toISOString()).lte('franchise_expires_at', horizon);
  for (const p of frs || []) {
    if (!p.email || p.franchise_paused) continue;
    const trial = p.franchise_plan === 'trial';
    const d = dleft(p.franchise_expires_at);
    if (d > (trial ? 2 : 7)) continue;
    if (p.franchise_notified_for && new Date(p.franchise_notified_for).getTime() === new Date(p.franchise_expires_at).getTime()) continue;
    const subject = trial ? 'Your MOZLYT franchise trial ends ' + (d <= 1 ? 'soon' : 'in ' + d + ' days') : 'Renew your MOZLYT franchise';
    const m = renewalEmail(subject, p.full_name, 'MOZLYT franchise', d, fmt(p.franchise_expires_at), 'https://mozlyt.com/franchise.html', trial);
    if (await mail(rk, from, p.email, subject, m.html, m.text)) {
      await admin.from('profiles').update({ franchise_notified_for: p.franchise_expires_at }).eq('id', p.id);
      sent++;
    }
  }
  return json({ sent });
});
