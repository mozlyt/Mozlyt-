// staff-invite (MOZLYT HQ): the owner invites a person on Members & Staff to sign in to MOZLYT HQ.
// Only an HQ owner (admin list) can call it. It emails the person a MOZLYT-styled invitation from info@mozlyt.com.
//   New to MOZLYT: a one-time link to mozlyt.com/admin.html where they choose a password.
//   Already has a MOZLYT account (for example a seller account): an email saying they can now sign in to HQ with it.
// Body: { member_id }
import { createClient } from 'jsr:@supabase/supabase-js@2';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const URL_ = Deno.env.get('SUPABASE_URL')!;

function mail(heading: string, paras: string[], btn: string, link: string, foot: string) {
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light only"><title>' + esc(heading) + '</title></head>' +
    '<body style="margin:0;padding:0;background:#F4F7F5"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F7F5"><tr><td align="center" style="padding:28px 14px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px"><tr><td style="padding:0 6px 14px;font:700 24px/1 Georgia,\'Times New Roman\',serif;letter-spacing:.06em;color:#14663f">MOZLYT</td></tr>' +
    '<tr><td style="background:#ffffff;border:1px solid #DCE4DE;border-radius:16px;padding:28px 26px;font:16px/1.6 Arial,Helvetica,sans-serif;color:#0E2A47">' +
    '<h1 style="margin:0 0 12px;font:700 22px/1.3 Georgia,\'Times New Roman\',serif;color:#0E2A47">' + esc(heading) + '</h1>' +
    paras.map((p) => '<p style="margin:0 0 14px">' + p + '</p>').join('') +
    '<p style="margin:8px 0 18px"><a href="' + link + '" style="display:inline-block;background:#14663f;color:#ffffff;padding:13px 24px;border-radius:10px;text-decoration:none;font-weight:700">' + esc(btn) + '</a></p>' +
    '<p style="margin:0 0 14px;font-size:13px;color:#5b6b7c">If the button does not open, copy this address into your browser:<br><span style="word-break:break-all">' + link + '</span></p>' +
    '<p style="margin:0;font-size:13px;color:#5b6b7c">' + foot + '</p></td></tr>' +
    '<tr><td style="padding:16px 6px 0;font:12px/1.6 Arial,Helvetica,sans-serif;color:#7a8896">MOZLYT, Accra, Ghana. Need help? WhatsApp us on 053 872 9743.</td></tr></table></td></tr></table></body></html>';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const auth = req.headers.get('Authorization') || '';
    const asUser = createClient(URL_, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
    const { data: isAdmin } = await asUser.rpc('is_admin');
    if (isAdmin !== true) return json({ ok: false, error: 'Only the MOZLYT HQ owner can invite staff.' }, 403);
    const body = await req.json().catch(() => ({}));
    const memberId = Number(body.member_id);
    if (!memberId) return json({ ok: false, error: 'Choose a person to invite.' }, 400);
    const db = createClient(URL_, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const { data: m } = await db.from('hq_members').select('id,name,email,status,position_id').eq('id', memberId).maybeSingle();
    if (!m) return json({ ok: false, error: 'Person not found.' }, 404);
    const email = String(m.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, error: 'Add this person\'s email first.' }, 400);
    if (m.status === 'left') return json({ ok: false, error: 'This person has left. Add them again as a new person to invite them.' }, 400);
    let pos = '';
    if (m.position_id) { const { data: p } = await db.from('hq_positions').select('title').eq('id', m.position_id).maybeSingle(); pos = p?.title || ''; }

    let uid = (await db.rpc('hq_user_by_email', { p_email: email })).data as string | null;
    const existing = !!uid;
    let link = 'https://mozlyt.com/admin.html';
    if (!existing) {
      const { data, error } = await db.auth.admin.generateLink({ type: 'invite', email, options: { data: { full_name: m.name } } });
      const th = data?.properties?.hashed_token;
      if (error || !th || !data?.user?.id) return json({ ok: false, error: 'The invitation could not be made. Try again.' }, 502);
      uid = data.user.id;
      link = 'https://mozlyt.com/admin.html?type=invite&token_hash=' + encodeURIComponent(th);
    }
    const linked = await db.rpc('hq_invite_link', { p_member: memberId, p_user: uid });
    if (linked.error || linked.data?.ok === false) {
      if (!existing && uid) await db.auth.admin.deleteUser(uid); // undo the account made a moment ago
      return json({ ok: false, error: linked.data?.error || 'The invitation could not be saved.' }, 409);
    }
    const first = esc(String(m.name || '').split(' ')[0] || 'there');
    const role = pos ? ' as ' + esc(pos) : '';
    const html = existing
      ? mail('You can now sign in to MOZLYT HQ', ['Hello ' + first + ',', 'MOZLYT has added you to MOZLYT HQ' + role + '. Sign in with the email and password you already use for MOZLYT.'], 'Open MOZLYT HQ', link,
          'If you forgot your password, tap Forgot password on the sign-in page.')
      : mail('You’re invited to MOZLYT HQ', ['Hello ' + first + ',', 'MOZLYT has invited you to join MOZLYT HQ' + role + '. Tap the button below and choose your password. The link works once and expires in 24 hours.'], 'Accept and choose a password', link,
          'If you were not expecting this invitation, you can ignore this email.');
    const rk = (Deno.env.get('RESEND_API_KEY') || '').trim();
    if (!rk) return json({ ok: false, error: 'Email is not set up for MOZLYT, so the invitation was not sent.' }, 502);
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + rk, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: Deno.env.get('MAIL_FROM') || 'MOZLYT <info@mozlyt.com>', to: [email], subject: existing ? 'You can now sign in to MOZLYT HQ' : 'You’re invited to MOZLYT HQ', html }) });
    if (!r.ok) return json({ ok: false, error: 'The invitation email did not send. Try again in a minute.' }, 502);
    return json({ ok: true, existing });
  } catch (e) {
    console.error('staff-invite', String(e));
    return json({ ok: false, error: 'Something went wrong. Try again.' }, 500);
  }
});
