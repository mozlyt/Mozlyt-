// notify-admin (MOZLYT): emails info@mozlyt.com when a booking, order, sign-up, franchise request, Work with us application
// or payment arrives. Called by the database trigger tg_admin_alert. Each event is emailed once (admin_alert_log).
// The email is in MOZLYT's own style, with plain labels and a button that opens the right HQ screen.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

type Row = Record<string, unknown>;
const EV: Record<string, { label: string; tab: string; fields: [string, string][] }> = {
  bookings: { label: 'New booking', tab: 'book', fields: [['service', 'Service'], ['customer_name', 'Customer'], ['customer_phone', 'Phone'], ['preferred_date', 'Date'], ['time_slot', 'Time'], ['area', 'Area'], ['place', 'Place'], ['guests', 'Guests'], ['amount', 'Amount'], ['notes', 'Notes']] },
  orders: { label: 'New order', tab: 'ord', fields: [['customer_name', 'Customer'], ['customer_phone', 'Phone'], ['customer_email', 'Email'], ['items', 'Items'], ['total', 'Total'], ['delivery_method', 'Delivery'], ['address', 'Address'], ['notes', 'Notes']] },
  profiles: { label: 'New sign-up', tab: 'sell', fields: [['full_name', 'Name'], ['store_name', 'Shop'], ['email', 'Email'], ['phone', 'Phone'], ['account_type', 'Account type']] },
  franchise_applications: { label: 'New franchise request', tab: 'fapp', fields: [['name', 'Name'], ['phone', 'Phone'], ['email', 'Email'], ['location', 'Location'], ['country', 'Country'], ['message', 'Message']] },
  provider_applications: { label: 'New Work with us application', tab: 'papp', fields: [['name', 'Name'], ['phone', 'Phone'], ['email', 'Email'], ['location', 'Location'], ['services', 'Services'], ['message', 'Message']] },
  subscription_payments: { label: 'New payment to confirm', tab: 'subs', fields: [['item', 'For'], ['plan', 'Plan'], ['amount', 'Amount'], ['reference', 'Reference'], ['status', 'Status']] },
};
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function show(k: string, v: unknown): string {
  if (k === 'items' && Array.isArray(v)) return v.length + (v.length === 1 ? ' item' : ' items');
  if (Array.isArray(v)) return v.map(String).join(', ');
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}
function email(label: string, tab: string, rows: string): string {
  const link = 'https://mozlyt.com/admin.html#go=' + tab;
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light only"><title>' + esc(label) + '</title></head>' +
    '<body style="margin:0;padding:0;background:#F4F7F5"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F7F5"><tr><td align="center" style="padding:28px 14px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">' +
    '<tr><td style="padding:0 6px 14px;font:700 24px/1 Georgia,\'Times New Roman\',serif;letter-spacing:.06em;color:#14663f">MOZLYT <span style="font:600 12px/1 Arial,Helvetica,sans-serif;letter-spacing:.08em;color:#5b6b7c">HQ</span></td></tr>' +
    '<tr><td style="background:#ffffff;border:1px solid #DCE4DE;border-radius:16px;padding:26px;font:16px/1.6 Arial,Helvetica,sans-serif;color:#0E2A47">' +
    '<h1 style="margin:0 0 14px;font:700 22px/1.3 Georgia,\'Times New Roman\',serif;color:#0E2A47">' + esc(label) + '</h1>' +
    '<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;font-size:15px">' + rows + '</table>' +
    '<p style="margin:20px 0 0"><a href="' + link + '" style="display:inline-block;background:#14663f;color:#ffffff;padding:13px 24px;border-radius:10px;text-decoration:none;font-weight:700">Open in MOZLYT HQ</a></p>' +
    '</td></tr><tr><td style="padding:16px 6px 0;font:12px/1.6 Arial,Helvetica,sans-serif;color:#7a8896">You get this email because you look after MOZLYT HQ. Turn on phone alerts in HQ, under Alerts &amp; notifications, to hear about it sooner.</td></tr>' +
    '</table></td></tr></table></body></html>';
}

Deno.serve(async (req) => {
  const h = { 'content-type': 'application/json' };
  try {
    const { t, id } = await req.json();
    const ev = EV[t];
    if (!ev || !id) return new Response(JSON.stringify({ ok: false, error: 'bad input' }), { status: 400, headers: h });
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const lg = await sb.from('admin_alert_log').insert({ tbl: t, row_id: String(id) });
    if (lg.error) return new Response(JSON.stringify({ ok: true, skipped: 'already sent' }), { headers: h });
    const { data } = await sb.from(t).select('*').eq('id', id).maybeSingle();
    if (!data) return new Response(JSON.stringify({ ok: false, error: 'row not found' }), { status: 404, headers: h });
    const row = data as Row;
    const rows = ev.fields.filter(([k]) => row[k] !== undefined && row[k] !== null && row[k] !== '' && !(Array.isArray(row[k]) && !(row[k] as unknown[]).length))
      .map(([k, l]) => '<tr><td style="padding:6px 14px 6px 0;color:#5b6b7c;vertical-align:top;white-space:nowrap">' + esc(l) + '</td><td style="padding:6px 0;vertical-align:top"><b>' + esc(show(k, row[k])) + '</b></td></tr>').join('');
    const title = ev.label + (t === 'bookings' || t === 'orders' ? ' #' + id : '');
    const key = (Deno.env.get('RESEND_API_KEY') || '').trim();
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: Deno.env.get('MAIL_FROM') || 'MOZLYT <info@mozlyt.com>', to: ['info@mozlyt.com'], subject: title, html: email(title, ev.tab, rows) }) });
    return new Response(JSON.stringify({ ok: r.ok, status: r.status }), { headers: h });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e) }), { status: 500, headers: h });
  }
});
