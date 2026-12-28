// notify-admin (MOZLYT): emails info@mozlyt.com when a booking, order, sign-up, franchise request, Work with us application
// or payment arrives. Called by the database trigger tg_admin_alert. Each event is emailed once (admin_alert_log).
// The email uses the shared MOZLYT layout (emails.ts, mz-email.ts): details in a box and a button that opens the right HQ screen.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { alertEmail } from './emails.ts';

type Row = Record<string, unknown>;
const EV: Record<string, { label: string; tab: string; fields: [string, string][] }> = {
  bookings: { label: 'New booking', tab: 'book', fields: [['service', 'Service'], ['customer_name', 'Customer'], ['customer_phone', 'Phone'], ['preferred_date', 'Date'], ['time_slot', 'Time'], ['area', 'Area'], ['place', 'Place'], ['guests', 'Guests'], ['amount', 'Amount'], ['notes', 'Notes']] },
  orders: { label: 'New order', tab: 'ord', fields: [['customer_name', 'Customer'], ['customer_phone', 'Phone'], ['customer_email', 'Email'], ['items', 'Items'], ['total', 'Total'], ['delivery_method', 'Delivery'], ['address', 'Address'], ['notes', 'Notes']] },
  profiles: { label: 'New sign-up', tab: 'sell', fields: [['full_name', 'Name'], ['store_name', 'Shop'], ['email', 'Email'], ['phone', 'Phone'], ['account_type', 'Account type']] },
  franchise_applications: { label: 'New franchise request', tab: 'fapp', fields: [['name', 'Name'], ['phone', 'Phone'], ['email', 'Email'], ['location', 'Location'], ['country', 'Country'], ['message', 'Message']] },
  provider_applications: { label: 'New Work with us application', tab: 'papp', fields: [['name', 'Name'], ['phone', 'Phone'], ['email', 'Email'], ['location', 'Location'], ['services', 'Services'], ['message', 'Message']] },
  subscription_payments: { label: 'New payment to confirm', tab: 'subs', fields: [['item', 'For'], ['plan', 'Plan'], ['amount', 'Amount'], ['reference', 'Reference'], ['status', 'Status']] },
};
function show(k: string, v: unknown): string {
  if (k === 'items' && Array.isArray(v)) return v.length + (v.length === 1 ? ' item' : ' items');
  if (Array.isArray(v)) return v.map(String).join(', ');
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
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
      .map(([k, l]) => [l, show(k, row[k])] as [string, string]);
    const title = ev.label + (t === 'bookings' || t === 'orders' ? ' #' + id : '');
    const key = (Deno.env.get('RESEND_API_KEY') || '').trim();
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: Deno.env.get('MAIL_FROM') || 'MOZLYT <info@mozlyt.com>', to: ['info@mozlyt.com'], subject: title, ...alertEmail(title, ev.tab, rows) }) });
    return new Response(JSON.stringify({ ok: r.ok, status: r.status }), { headers: h });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e) }), { status: 500, headers: h });
  }
});
