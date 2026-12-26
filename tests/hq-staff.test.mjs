// MOZLYT HQ staff guard: positions, staff sign-in and contracts stay owner-only where they should.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const ROOT = new URL('..', import.meta.url).pathname;
const read = f => readFileSync(ROOT + f, 'utf8');
const sql = read('supabase/migrations/20261226170000_hq_staff_base.sql');

test('positions and contracts keep row security on and are owner-only', () => {
  for (const t of ['hq_positions', 'hq_contracts']) {
    assert.match(sql, new RegExp('alter table public\\.' + t + ' enable row level security'));
    assert.match(sql, new RegExp('on public\\.' + t + ' for all to authenticated using \\(public\\.is_admin\\(\\)\\) with check \\(public\\.is_admin\\(\\)\\)'));
    assert.match(sql, new RegExp('revoke all on public\\.' + t + ' from anon'));
  }
});
test('a position can only open the four staff screens', () => {
  assert.match(sql, /rights <@ array\['book', 'ord', 'fapp', 'papp'\]::text\[\]/);
});
test('every security definer function pins an empty search path', () => {
  const defs = sql.match(/create or replace function[\s\S]*?\$\$/g) || [];
  assert.ok(defs.length >= 10);
  for (const d of defs) if (/security definer/.test(d)) assert.match(d, /set search_path to ''/, d.slice(0, 80));
});
test('linking a sign-in account is for the server only', () => {
  assert.match(sql, /revoke execute on function public\.hq_invite_link\(bigint, uuid\), public\.hq_user_by_email\(text\), public\.hq_touch\(\) from public, anon, authenticated;/);
  assert.doesNotMatch(sql, /hq_invite_link\(bigint, uuid\)[^;]*to authenticated/);
  assert.match(sql, /hq_invite_link[\s\S]*?admin_emails[\s\S]*?owner account/);
});
test('only the owner changes staff and contracts', () => {
  for (const f of ['hq_member_set', 'hq_contract_activate', 'hq_contract_end'])
    assert.match(sql, new RegExp('function public\\.' + f + '[\\s\\S]*?if not public\\.is_admin\\(\\) then return'));
});
test('staff can only start or send their own tasks for review', () => {
  assert.match(sql, /p_status not in \('in_progress', 'submitted'\)/);
  assert.match(sql, /where id = p_id and member_id = me and status <> 'done'/);
});
test('the invite function checks the owner and undoes a half-made account', () => {
  const f = read('supabase/functions/staff-invite/index.ts');
  assert.match(f, /rpc\('is_admin'\)/);
  assert.match(f, /deleteUser\(uid\)/);
  assert.match(f, /#14663f/);
  assert.match(f, /esc\(heading\)/);
});
test('admin.html loads the staff screens and keeps owner tabs owner-only', () => {
  const a = read('admin.html');
  assert.ok(a.indexOf('js/mz-staff.js') > a.indexOf('js/mz-push.js'));
  assert.match(a, /id="pane-mywork"/); assert.match(a, /id="pane-pos"/); assert.match(a, /id="pane-ctr"/);
  assert.match(a, /class="[^"]*mzs-owner[^"]*"[^>]*data-t="pos"|data-t="pos"[^>]*class="[^"]*mzs-owner/);
  assert.match(a, /MZStaff\.access\(\)/);
});
test('the staff screens escape what people type', () => {
  const s = read('js/mz-staff.js');
  assert.match(s, /function esc\(s\)/);
  assert.doesNotMatch(s, /innerHTML[^;]*\+ (p|c|m|t)\.(title|name|purpose|notes|details)(?!\))/);
});
test('the app cache moves on with this release', () => {
  assert.match(read('sw.js'), /var CACHE='mozlyt-v372';/);
});
