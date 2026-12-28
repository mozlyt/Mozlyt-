// MOZLYT HQ alerts guard: saved notifications, phone alerts and the branded HQ alert email stay safe and wired up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const ROOT = new URL('..', import.meta.url).pathname;
const read = f => readFileSync(ROOT + f, 'utf8');
const sql = read('supabase/migrations/20261226160000_hq_alerts.sql');

test('new tables keep row security on and stay closed to direct writes', () => {
  for (const t of ['mz_notifications', 'mz_push_subscriptions', 'mz_push_settings']) {
    assert.match(sql, new RegExp('alter table public\\.' + t + ' enable row level security'));
    assert.match(sql, new RegExp('revoke all on public\\.' + t + ' from anon, authenticated'));
  }
  assert.doesNotMatch(sql, /grant (insert|update|delete)[^;]*mz_/);
});
test('every security definer function pins an empty search path', () => {
  const defs = sql.match(/create or replace function[\s\S]*?\$\$/g) || [];
  assert.ok(defs.length >= 15);
  for (const d of defs) if (/security definer/.test(d)) assert.match(d, /set search_path to ''/, d.slice(0, 80));
});
test('the private key and the push helpers are for the server only', () => {
  assert.match(sql, /grant execute on function public\.mz_push_secrets\(\), public\.mz_push_set_keys\(text, text\), public\.mz_push_targets\(bigint\), public\.mz_push_result\(bigint, boolean, boolean\) to service_role;/);
  assert.doesNotMatch(sql, /mz_push_secrets\(\)[^;]*to authenticated/);
});
test('only HQ admins can turn on phone alerts or send a test', () => {
  assert.match(sql, /mz_push_subscribe[\s\S]*?not public\.is_admin\(\)/);
  assert.match(sql, /mz_push_test[\s\S]*?not public\.is_admin\(\)/);
});
test('an alert never blocks the booking, order or payment it is about', () => {
  assert.match(sql, /mz_alert_on_event[\s\S]*?exception when others then raise warning/);
  assert.match(sql, /mz_push_on_notification[\s\S]*?exception when others then raise warning/);
});
test('the service worker shows MOZLYT alerts and only opens HQ screens', () => {
  const sw = read('sw.js');
  assert.match(sw, /addEventListener\('push'/);
  assert.match(sw, /\^\[a-z0-9_-\]\{1,40\}\$/);
  assert.match(sw, /'\/admin\.html'\+\(link\?'#go='\+link:''\)/);
  assert.match(sw, /icon:'\/img\/app-hq-192\.png',badge:'\/img\/badge-96\.png'/);
});
test('admin.html loads the alerts screen before the bell', () => {
  const a = read('admin.html');
  assert.ok(a.indexOf('js/mz-push.js') > 0 && a.indexOf('js/mz-push.js') < a.indexOf('js/mz-bell.js'));
  assert.match(a, /id="mzPushCard"/); assert.match(a, /id="mzNList"/);
});
test('the alerts screen opens only HQ screen names', () => {
  const p = read('js/mz-push.js');
  assert.match(p, /var SCREEN = \/\^\[a-z0-9_-\]\{1,40\}\$\//);
  assert.doesNotMatch(p, /innerHTML[^;]*\+ n\.(title|body)(?!\))/);
});
test('the HQ alert email is in MOZLYT style and links to the right HQ screen', () => {
  // Dec 28: the email moved to the shared MOZLYT layout (emails.ts + mz-email.ts); rowsPanel escapes every value.
  const f = read('supabase/functions/notify-admin/index.ts'), e = read('supabase/functions/notify-admin/emails.ts'), l = read('supabase/functions/notify-admin/mz-email.ts');
  assert.match(l, /#0F4C3A/); assert.match(e, /Open in MOZLYT HQ/); assert.match(e, /admin\.html#go=/);
  assert.match(f, /show\(k, row\[k\]\)/); assert.match(l, /\$\{esc\(v\)\}/);
});
