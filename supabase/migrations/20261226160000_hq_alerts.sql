-- MOZLYT HQ alerts. Additive: nothing changes for anyone until an HQ admin turns phone alerts on.
--   mz_notifications        saved notifications for HQ admins (one row per admin per event), read state kept on the server
--   mz_push_subscriptions   one row per phone that said yes to phone alerts; each person sees only their own
--   mz_push_settings        the alert keys: the public key goes to the app; the private key and the hook secret stay in the Vault
--   triggers                a new booking, order, sign-up, franchise request, Work with us application or payment
--                           writes a notification for each HQ admin, and each notification asks push-send to reach their phones
-- The existing email alert (notify-admin) keeps working as before.

-- ---------- saved notifications ----------
create table if not exists public.mz_notifications (
  id bigint generated always as identity primary key,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  kind text not null default 'general' check (char_length(kind) <= 40),
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '' check (char_length(body) <= 600),
  link text not null default '' check (link ~ '^[a-z0-9_-]{0,40}$'),
  priority text not null default 'normal' check (priority in ('normal', 'high')),
  src_tbl text,
  src_id text,
  read_at timestamptz,
  created_at timestamptz not null default now());
create unique index if not exists mz_notifications_src_uniq on public.mz_notifications(recipient_id, src_tbl, src_id) where src_tbl is not null;
create index if not exists mz_notifications_recipient_idx on public.mz_notifications(recipient_id, created_at desc);
alter table public.mz_notifications enable row level security;
drop policy if exists mz_notifications_own_read on public.mz_notifications;
create policy mz_notifications_own_read on public.mz_notifications for select to authenticated using (recipient_id = (select auth.uid()));
revoke all on public.mz_notifications from anon, authenticated;
grant select on public.mz_notifications to authenticated;

-- HQ admins: confirmed accounts whose email is on the admin list (same rule as is_admin)
create or replace function public.mz_admin_ids() returns setof uuid language sql stable security definer set search_path to '' as $$
  select u.id from auth.users u join public.admin_emails a on lower(a.email) = lower(u.email) where u.email_confirmed_at is not null;
$$;

create or replace function public.mz_notify_admins(kind_ text, title_ text, body_ text, link_ text, priority_ text, src_tbl_ text, src_id_ text)
 returns int language plpgsql security definer set search_path to '' as $$
declare n int;
begin
  insert into public.mz_notifications (recipient_id, kind, title, body, link, priority, src_tbl, src_id)
  select a, left(kind_, 40), left(coalesce(nullif(title_, ''), 'MOZLYT'), 160), left(coalesce(body_, ''), 600),
         case when coalesce(link_, '') ~ '^[a-z0-9_-]{0,40}$' then coalesce(link_, '') else '' end,
         case when priority_ = 'high' then 'high' else 'normal' end, src_tbl_, src_id_
    from public.mz_admin_ids() a
  on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

-- what each new row says, in plain words
create or replace function public.mz_alert_on_event() returns trigger language plpgsql security definer set search_path to '' as $$
declare r jsonb := to_jsonb(new); t text; b text; l text; k text; p text := 'normal';
  function_name text := tg_table_name;
  nm text; items int;
begin
  begin
    if function_name = 'bookings' then
      k := 'booking'; l := 'book'; t := 'New booking #' || new.id;
      b := concat_ws(' · ', nullif(r->>'service', ''), 'for ' || nullif(r->>'customer_name', ''),
             nullif(concat_ws(' ', nullif(r->>'preferred_date', ''), nullif(r->>'time_slot', '')), ''), nullif(coalesce(r->>'area', r->>'place'), ''));
    elsif function_name = 'orders' then
      k := 'order'; l := 'ord'; t := 'New order #' || new.id;
      items := case when jsonb_typeof(r->'items') = 'array' then jsonb_array_length(r->'items') else null end;
      b := concat_ws(' · ', 'from ' || nullif(r->>'customer_name', ''), case when items is not null then items || case when items = 1 then ' item' else ' items' end end,
             nullif(r->>'delivery_method', ''));
    elsif function_name = 'profiles' then
      k := 'signup'; l := 'sell'; t := 'New sign-up';
      nm := coalesce(nullif(r->>'store_name', ''), nullif(r->>'full_name', ''), 'Someone');
      b := nm || ' joined MOZLYT' || case when (r->>'franchise')::boolean then ' as a franchise' when nullif(r->>'account_type', '') is not null then ' as ' || (r->>'account_type') else '' end;
    elsif function_name = 'franchise_applications' then
      if r->>'status' is distinct from 'new' then return new; end if;
      k := 'franchise_request'; l := 'fapp'; p := 'high'; t := 'New franchise request';
      b := concat_ws(' · ', nullif(r->>'name', ''), nullif(coalesce(nullif(r->>'location', ''), r->>'country'), '')) ;
    elsif function_name = 'provider_applications' then
      if r->>'status' is distinct from 'new' then return new; end if;
      k := 'provider_application'; l := 'papp'; t := 'New Work with us application';
      b := concat_ws(' · ', nullif(r->>'name', ''), nullif(coalesce(nullif(r->>'location', ''), r->>'country'), ''));
    elsif function_name = 'subscription_payments' then
      k := 'payment'; l := 'subs';
      if r->>'status' = 'pending' then t := 'Payment to confirm'; p := 'high'; else t := 'New payment recorded'; end if;
      b := concat_ws(' · ', nullif(coalesce(nullif(r->>'item', ''), nullif(r->>'plan', ''), r->>'kind'), ''),
             nullif(r->>'amount', ''), 'ref ' || nullif(r->>'reference', ''));
    else
      return new;
    end if;
    perform public.mz_notify_admins(k, t, coalesce(nullif(b, ''), 'Open MOZLYT HQ to see it.'), l, p, function_name, r->>'id');
  exception when others then raise warning 'HQ alert not written for % %: %', tg_table_name, r->>'id', sqlerrm; -- an alert never blocks the work
  end;
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['bookings', 'orders', 'profiles', 'franchise_applications', 'provider_applications', 'subscription_payments'] loop
    execute format('drop trigger if exists z_hq_notify on public.%I', t);
    execute format('create trigger z_hq_notify after insert on public.%I for each row execute function public.mz_alert_on_event()', t);
  end loop;
end $$;

-- what the app calls
create or replace function public.mz_notif_list(p_limit int default 40) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object(
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'kind', n.kind, 'title', n.title, 'body', n.body, 'link', n.link,
                 'priority', n.priority, 'read', n.read_at is not null, 'at', n.created_at) order by n.created_at desc)
               from (select * from public.mz_notifications where recipient_id = auth.uid() order by created_at desc limit least(greatest(coalesce(p_limit, 40), 1), 100)) n), '[]'::jsonb),
    'unread', (select count(*) from public.mz_notifications where recipient_id = auth.uid() and read_at is null));
$$;
create or replace function public.mz_notif_read(p_ids bigint[] default null) returns jsonb language sql security definer set search_path to '' as $$
  with u as (update public.mz_notifications set read_at = now()
              where recipient_id = auth.uid() and read_at is null and (p_ids is null or id = any(p_ids)) returning 1)
  select jsonb_build_object('ok', true, 'marked', (select count(*) from u));
$$;

-- ---------- phone alerts ----------
create table if not exists public.mz_push_subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) between 20 and 200),
  auth_key text not null check (char_length(auth_key) between 8 and 100),
  device text not null default '' check (char_length(device) <= 120),
  created_at timestamptz not null default now(),
  last_ok_at timestamptz,
  failures int not null default 0);
create index if not exists mz_push_subscriptions_user_idx on public.mz_push_subscriptions(user_id);
alter table public.mz_push_subscriptions enable row level security;
drop policy if exists mz_push_own_read on public.mz_push_subscriptions;
create policy mz_push_own_read on public.mz_push_subscriptions for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.mz_push_subscriptions from anon, authenticated;
grant select on public.mz_push_subscriptions to authenticated;

create table if not exists public.mz_push_settings (
  id smallint primary key default 1 check (id = 1),
  public_key text,
  private_secret_id uuid,
  hook_secret_id uuid,
  function_url text not null check (function_url ~ '^https://'),
  updated_at timestamptz not null default now());
alter table public.mz_push_settings enable row level security;
revoke all on public.mz_push_settings from anon, authenticated;
insert into public.mz_push_settings (id, function_url)
  values (1, 'https://ziaoopnwhmmrtnmeotia.supabase.co/functions/v1/push-send') on conflict (id) do nothing;
-- the hook secret is made here, inside the Vault, and is never shown to anyone
do $$ begin
  if (select hook_secret_id from public.mz_push_settings where id = 1) is null then
    update public.mz_push_settings set hook_secret_id = vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'mozlyt_push_hook',
      'Shared secret between the database and the push-send function') where id = 1;
  end if;
end $$;

create or replace function public.mz_push_public_key() returns text language sql stable security definer set search_path to '' as $$
  select public_key from public.mz_push_settings where id = 1;
$$;
create or replace function public.mz_push_subscribe(endpoint_ text, p256dh_ text, auth_ text, device_ text default '')
 returns jsonb language plpgsql security definer set search_path to '' as $$
declare me uuid := auth.uid();
begin
  if me is null or not public.is_admin() then return jsonb_build_object('ok', false, 'error', 'Only MOZLYT HQ admins can get phone alerts.'); end if;
  if endpoint_ is null or endpoint_ !~ '^https://' or char_length(endpoint_) > 1000 then return jsonb_build_object('ok', false, 'error', 'This phone gave an address HQ cannot use.'); end if;
  insert into public.mz_push_subscriptions (user_id, endpoint, p256dh, auth_key, device)
  values (me, endpoint_, p256dh_, auth_, left(coalesce(device_, ''), 120))
  on conflict (endpoint) do update set user_id = me, p256dh = excluded.p256dh, auth_key = excluded.auth_key, device = excluded.device, failures = 0;
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.mz_push_unsubscribe(endpoint_ text) returns jsonb language sql security definer set search_path to '' as $$
  with d as (delete from public.mz_push_subscriptions where endpoint = endpoint_ and user_id = auth.uid() returning 1)
  select jsonb_build_object('ok', true, 'removed', (select count(*) from d));
$$;
create or replace function public.mz_push_status() returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('devices', (select count(*) from public.mz_push_subscriptions where user_id = auth.uid()),
                            'ready', (select public_key is not null from public.mz_push_settings where id = 1));
$$;
create or replace function public.mz_push_test() returns jsonb language plpgsql security definer set search_path to '' as $$
declare me uuid := auth.uid();
begin
  if me is null or not public.is_admin() then return jsonb_build_object('ok', false, 'error', 'Only MOZLYT HQ admins can send a test alert.'); end if;
  if not exists (select 1 from public.mz_push_subscriptions where user_id = me) then return jsonb_build_object('ok', false, 'error', 'Turn on alerts on this phone first.'); end if;
  insert into public.mz_notifications (recipient_id, kind, title, body, link)
  values (me, 'test', 'Test alert', 'Phone alerts work. MOZLYT HQ will tell you here when something needs you.', 'alerts');
  return jsonb_build_object('ok', true);
end $$;

-- for the push-send function only (service role)
create or replace function public.mz_push_secrets() returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('public', s.public_key,
    'private', (select decrypted_secret from vault.decrypted_secrets where id = s.private_secret_id),
    'hook', (select decrypted_secret from vault.decrypted_secrets where id = s.hook_secret_id))
  from public.mz_push_settings s where s.id = 1;
$$;
create or replace function public.mz_push_set_keys(public_ text, private_ text) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if (select public_key from public.mz_push_settings where id = 1) is not null then return jsonb_build_object('ok', false, 'error', 'Keys already made.'); end if;
  update public.mz_push_settings set public_key = public_, private_secret_id = vault.create_secret(private_, 'mozlyt_push_vapid_private', 'Private key for MOZLYT phone alerts'),
    updated_at = now() where id = 1;
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.mz_push_targets(nid bigint) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('title', n.title, 'body', n.body, 'link', n.link, 'priority', n.priority,
    'subs', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth_key))
                        from public.mz_push_subscriptions s where s.user_id = n.recipient_id), '[]'::jsonb))
  from public.mz_notifications n where n.id = nid;
$$;
create or replace function public.mz_push_result(sub_id bigint, ok boolean, gone boolean) returns void language plpgsql security definer set search_path to '' as $$
begin
  if gone then delete from public.mz_push_subscriptions where id = sub_id;
  elsif ok then update public.mz_push_subscriptions set last_ok_at = now(), failures = 0 where id = sub_id;
  else update public.mz_push_subscriptions set failures = failures + 1 where id = sub_id; end if;
end $$;

-- every new notification asks for a push to that person's phones
create or replace function public.mz_push_on_notification() returns trigger language plpgsql security definer set search_path to '' as $$
declare s public.mz_push_settings; hook text;
begin
  begin
    if not exists (select 1 from public.mz_push_subscriptions where user_id = new.recipient_id) then return new; end if;
    select * into s from public.mz_push_settings where id = 1;
    select decrypted_secret into hook from vault.decrypted_secrets where id = s.hook_secret_id;
    perform net.http_post(url := s.function_url, body := jsonb_build_object('id', new.id),
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-hook', hook), timeout_milliseconds := 10000);
  exception when others then raise warning 'push not sent for notification %: %', new.id, sqlerrm;
  end;
  return new;
end $$;
drop trigger if exists mz_push_on_notification on public.mz_notifications;
create trigger mz_push_on_notification after insert on public.mz_notifications for each row execute function public.mz_push_on_notification();

-- make the key pair once; push-send does this on its first call
create or replace function public.mz_push_setup() returns jsonb language plpgsql security definer set search_path to '' as $$
declare s public.mz_push_settings; hook text;
begin
  if not public.is_admin() then return jsonb_build_object('ok', false, 'error', 'Only MOZLYT HQ admins can set up phone alerts.'); end if;
  select * into s from public.mz_push_settings where id = 1;
  if s.public_key is not null then return jsonb_build_object('ok', true, 'ready', true); end if;
  select decrypted_secret into hook from vault.decrypted_secrets where id = s.hook_secret_id;
  perform net.http_post(url := s.function_url, body := jsonb_build_object('setup', true),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-hook', hook), timeout_milliseconds := 10000);
  return jsonb_build_object('ok', true, 'ready', false);
end $$;

-- old read notifications are cleared after 90 days, unread ones after a year
do $$ begin
  perform cron.unschedule('hq-notifications-tidy') where exists (select 1 from cron.job where jobname = 'hq-notifications-tidy');
  perform cron.schedule('hq-notifications-tidy', '20 3 * * *',
    $c$delete from public.mz_notifications where (read_at is not null and created_at < now() - interval '90 days') or created_at < now() - interval '365 days'$c$);
end $$;

-- who may call what
revoke execute on function public.mz_admin_ids(), public.mz_notify_admins(text, text, text, text, text, text, text), public.mz_alert_on_event(),
  public.mz_push_secrets(), public.mz_push_set_keys(text, text), public.mz_push_targets(bigint), public.mz_push_result(bigint, boolean, boolean),
  public.mz_push_on_notification() from public, anon, authenticated;
grant execute on function public.mz_push_secrets(), public.mz_push_set_keys(text, text), public.mz_push_targets(bigint), public.mz_push_result(bigint, boolean, boolean) to service_role;
revoke execute on function public.mz_notif_list(int), public.mz_notif_read(bigint[]), public.mz_push_public_key(), public.mz_push_subscribe(text, text, text, text),
  public.mz_push_unsubscribe(text), public.mz_push_status(), public.mz_push_test(), public.mz_push_setup() from public, anon;
grant execute on function public.mz_notif_list(int), public.mz_notif_read(bigint[]), public.mz_push_public_key(), public.mz_push_subscribe(text, text, text, text),
  public.mz_push_unsubscribe(text), public.mz_push_status(), public.mz_push_test(), public.mz_push_setup() to authenticated;
