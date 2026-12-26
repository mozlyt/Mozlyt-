-- MOZLYT HQ hiring flow, round 1: positions, staff sign-in and contracts.
--   hq_positions   each position: department, who it reports to, purpose, duties, requirements, equipment,
--                  and which HQ screens the person in it may open (rights)
--   hq_members     (existing Members & Staff list) gains a sign-in account, a position and a status
--   hq_contracts   one employment contract per person at a time, with type, dates, pay and notice
-- Staff sign in to MOZLYT HQ with their own account and see My work, plus only the screens their position allows.
-- The owner (admin list) keeps full access. Additive: nothing changes for anyone until the owner invites someone.

-- ---------- positions ----------
create table if not exists public.hq_positions (
  id bigint generated always as identity primary key,
  title text not null check (char_length(btrim(title)) between 2 and 80),
  dept_id bigint references public.hq_departments(id) on delete set null,
  reports_to bigint references public.hq_positions(id) on delete set null,
  purpose text not null default '' check (char_length(purpose) <= 300),
  duties text not null default '' check (char_length(duties) <= 2000),
  requirements text not null default '' check (char_length(requirements) <= 2000),
  equipment text not null default '' check (char_length(equipment) <= 1000),
  rights text[] not null default '{}' check (rights <@ array['book', 'ord', 'fapp', 'papp']::text[]),
  active boolean not null default true,
  sort int not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (reports_to is distinct from id));
create unique index if not exists hq_positions_title_uniq on public.hq_positions (lower(btrim(title)));
alter table public.hq_positions enable row level security;
drop policy if exists hqp_admin on public.hq_positions;
create policy hqp_admin on public.hq_positions for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.hq_positions from anon;

-- ---------- people gain sign-in, position and status ----------
alter table public.hq_members add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.hq_members add column if not exists position_id bigint references public.hq_positions(id) on delete set null;
alter table public.hq_members add column if not exists status text not null default 'contact';
alter table public.hq_members add column if not exists invited_at timestamptz;
alter table public.hq_members add column if not exists joined_at timestamptz;
alter table public.hq_members add column if not exists left_at timestamptz;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'hq_members_status_chk') then
    alter table public.hq_members add constraint hq_members_status_chk check (status in ('contact', 'invited', 'active', 'suspended', 'left'));
  end if;
end $$;
create unique index if not exists hq_members_user_uniq on public.hq_members (user_id) where user_id is not null and status in ('invited', 'active', 'suspended');

-- ---------- contracts ----------
create table if not exists public.hq_contracts (
  id bigint generated always as identity primary key,
  member_id bigint not null references public.hq_members(id) on delete cascade,
  position_id bigint references public.hq_positions(id) on delete set null,
  kind text not null default 'permanent' check (kind in ('permanent', 'fixed_term', 'casual', 'internship')),
  start_date date not null,
  end_date date,
  probation_months int not null default 3 check (probation_months between 0 and 6),
  pay_amount numeric(12, 2) check (pay_amount is null or pay_amount >= 0),
  pay_currency text not null default 'GHS' check (pay_currency ~ '^[A-Z]{3}$'),
  pay_period text not null default 'month' check (pay_period in ('month', 'week', 'day', 'hour')),
  hours_per_week numeric(5, 1) check (hours_per_week is null or hours_per_week between 1 and 80),
  notice text not null default '' check (char_length(notice) <= 200),
  notes text not null default '' check (char_length(notes) <= 2000),
  status text not null default 'draft' check (status in ('draft', 'active', 'ended')),
  ended_on date,
  ended_reason text not null default '' check (char_length(ended_reason) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date),
  check (kind <> 'fixed_term' or end_date is not null));
create unique index if not exists hq_contracts_one_active on public.hq_contracts (member_id) where status = 'active';
create index if not exists hq_contracts_member_idx on public.hq_contracts (member_id);
alter table public.hq_contracts enable row level security;
drop policy if exists hqc_admin on public.hq_contracts;
create policy hqc_admin on public.hq_contracts for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.hq_contracts from anon;

-- ---------- who is signed in ----------
-- the active staff record of the signed-in person, if any (owner/admins are not staff)
create or replace function public.hq_me() returns bigint language sql stable security definer set search_path to '' as $$
  select m.id from public.hq_members m where m.user_id = auth.uid() and m.status = 'active' limit 1;
$$;
create or replace function public.hq_has_right(r text) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.hq_members m join public.hq_positions p on p.id = m.position_id
                 where m.user_id = auth.uid() and m.status = 'active' and p.active and r = any(p.rights));
$$;
-- what the signed-in person may do in HQ. An invited person becomes active the first time they sign in.
create or replace function public.hq_my_access() returns jsonb language plpgsql security definer set search_path to '' as $$
declare me uuid := auth.uid(); m public.hq_members; p public.hq_positions; c public.hq_contracts; dname text; boss text;
begin
  if me is null then return jsonb_build_object('admin', false); end if;
  if public.is_admin() then return jsonb_build_object('admin', true); end if;
  update public.hq_members set status = 'active', joined_at = coalesce(joined_at, now()) where user_id = me and status = 'invited';
  select * into m from public.hq_members where user_id = me and status in ('active', 'suspended') order by (status = 'active') desc limit 1;
  if m.id is null then return jsonb_build_object('admin', false); end if;
  if m.status = 'suspended' then return jsonb_build_object('admin', false, 'suspended', true); end if;
  select * into p from public.hq_positions where id = m.position_id;
  select name into dname from public.hq_departments where id = coalesce(p.dept_id, m.dept_id);
  select title into boss from public.hq_positions where id = p.reports_to;
  select * into c from public.hq_contracts where member_id = m.id and status = 'active';
  return jsonb_build_object('admin', false, 'member', jsonb_build_object('id', m.id, 'name', m.name, 'email', m.email, 'phone', m.phone, 'joined_at', m.joined_at,
      'department', dname, 'role', m.role),
    'position', case when p.id is null then null else jsonb_build_object('title', p.title, 'purpose', p.purpose, 'duties', p.duties, 'requirements', p.requirements,
      'equipment', p.equipment, 'reports_to', boss) end,
    'rights', case when p.active then to_jsonb(p.rights) else '[]'::jsonb end,
    'contract', case when c.id is null then null else jsonb_build_object('kind', c.kind, 'start_date', c.start_date, 'end_date', c.end_date, 'probation_months', c.probation_months,
      'pay_amount', c.pay_amount, 'pay_currency', c.pay_currency, 'pay_period', c.pay_period, 'hours_per_week', c.hours_per_week, 'notice', c.notice) end);
end $$;

-- ---------- what staff may open, by position ----------
drop policy if exists bookings_staff_read on public.bookings;
create policy bookings_staff_read on public.bookings for select to authenticated using (public.hq_has_right('book'));
drop policy if exists bookings_staff_upd on public.bookings;
create policy bookings_staff_upd on public.bookings for update to authenticated using (public.hq_has_right('book')) with check (public.hq_has_right('book'));
drop policy if exists orders_staff_read on public.orders;
create policy orders_staff_read on public.orders for select to authenticated using (public.hq_has_right('ord'));
drop policy if exists orders_staff_upd on public.orders;
create policy orders_staff_upd on public.orders for update to authenticated using (public.hq_has_right('ord')) with check (public.hq_has_right('ord'));
drop policy if exists fa_staff_read on public.franchise_applications;
create policy fa_staff_read on public.franchise_applications for select to authenticated using (public.hq_has_right('fapp'));
drop policy if exists pa_staff_read on public.provider_applications;
create policy pa_staff_read on public.provider_applications for select to authenticated using (public.hq_has_right('papp'));

-- staff see and move their own tasks; only the owner creates, reassigns or deletes tasks
create or replace function public.hq_my_tasks() returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'details', t.details, 'due', t.due, 'status', t.status, 'note', t.note, 'updated_at', t.updated_at)
         order by (t.status = 'done'), t.due nulls last, t.id desc), '[]'::jsonb)
  from public.hq_tasks t where t.member_id = public.hq_me() and public.hq_me() is not null;
$$;
create or replace function public.hq_my_task_update(p_id bigint, p_status text, p_note text default null) returns jsonb language plpgsql security definer set search_path to '' as $$
declare me bigint := public.hq_me(); n int;
begin
  if me is null then return jsonb_build_object('ok', false, 'error', 'Only MOZLYT staff can update their tasks.'); end if;
  if p_status not in ('in_progress', 'submitted') then return jsonb_build_object('ok', false, 'error', 'You can start a task or send it for review.'); end if;
  update public.hq_tasks set status = p_status, note = coalesce(left(nullif(btrim(p_note), ''), 1000), note), updated_at = now()
   where id = p_id and member_id = me and status <> 'done';
  get diagnostics n = row_count;
  if n = 0 then return jsonb_build_object('ok', false, 'error', 'That task is not yours or is already done.'); end if;
  if p_status = 'submitted' then
    perform public.mz_notify_admins('task', 'Task sent for review', (select m.name || ' · ' || t.title from public.hq_tasks t join public.hq_members m on m.id = t.member_id where t.id = p_id),
      't-tasks', 'normal', 'hq_tasks', p_id::text || ':' || extract(epoch from now())::bigint::text);
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- the owner's actions ----------
-- give a person a position (and so their HQ screens), suspend or restore their sign-in, or mark them as left
create or replace function public.hq_member_set(p_member bigint, p_position bigint, p_status text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare m public.hq_members;
begin
  if not public.is_admin() then return jsonb_build_object('ok', false, 'error', 'Only the owner can change staff.'); end if;
  select * into m from public.hq_members where id = p_member;
  if m.id is null then return jsonb_build_object('ok', false, 'error', 'Person not found.'); end if;
  if p_position is not null and not exists (select 1 from public.hq_positions where id = p_position) then return jsonb_build_object('ok', false, 'error', 'Position not found.'); end if;
  if p_status is not null and p_status not in ('active', 'suspended', 'left') then return jsonb_build_object('ok', false, 'error', 'Unknown status.'); end if;
  if p_status = 'active' and m.user_id is null then return jsonb_build_object('ok', false, 'error', 'Invite this person to sign in first.'); end if;
  update public.hq_members set position_id = coalesce(p_position, position_id),
    status = coalesce(p_status, status), left_at = case when p_status = 'left' then now() when p_status is not null then null else left_at end
   where id = p_member;
  if p_status = 'left' then
    update public.hq_contracts set status = 'ended', ended_on = coalesce(ended_on, current_date), ended_reason = coalesce(nullif(ended_reason, ''), 'Left MOZLYT'), updated_at = now()
     where member_id = p_member and status = 'active';
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- start a contract: the person's earlier active contract ends the day before the new one starts
create or replace function public.hq_contract_activate(p_id bigint) returns jsonb language plpgsql security definer set search_path to '' as $$
declare c public.hq_contracts;
begin
  if not public.is_admin() then return jsonb_build_object('ok', false, 'error', 'Only the owner can start a contract.'); end if;
  select * into c from public.hq_contracts where id = p_id;
  if c.id is null or c.status <> 'draft' then return jsonb_build_object('ok', false, 'error', 'Only a draft contract can be started.'); end if;
  update public.hq_contracts set status = 'ended', ended_on = greatest(start_date, c.start_date - 1), ended_reason = 'Replaced by a new contract', updated_at = now()
   where member_id = c.member_id and status = 'active';
  update public.hq_contracts set status = 'active', updated_at = now() where id = p_id;
  if c.position_id is not null then update public.hq_members set position_id = c.position_id where id = c.member_id; end if;
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.hq_contract_end(p_id bigint, p_on date, p_reason text) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not public.is_admin() then return jsonb_build_object('ok', false, 'error', 'Only the owner can end a contract.'); end if;
  if nullif(btrim(coalesce(p_reason, '')), '') is null then return jsonb_build_object('ok', false, 'error', 'Give a reason for ending the contract.'); end if;
  update public.hq_contracts set status = 'ended', ended_on = coalesce(p_on, current_date), ended_reason = left(btrim(p_reason), 300), updated_at = now()
   where id = p_id and status = 'active';
  if not found then return jsonb_build_object('ok', false, 'error', 'Only an active contract can be ended.'); end if;
  return jsonb_build_object('ok', true);
end $$;

-- the staff-invite server function links a person to a sign-in account (service role only)
create or replace function public.hq_invite_link(p_member bigint, p_user uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if exists (select 1 from public.hq_members where user_id = p_user and id <> p_member and status in ('invited', 'active', 'suspended')) then
    return jsonb_build_object('ok', false, 'error', 'That email already belongs to another staff member.'); end if;
  if exists (select 1 from public.admin_emails a join auth.users u on lower(u.email) = lower(a.email) where u.id = p_user) then
    return jsonb_build_object('ok', false, 'error', 'That email is an owner account. Use another email for staff.'); end if;
  update public.hq_members set user_id = p_user, status = case when status = 'active' then 'active' else 'invited' end, invited_at = now(), left_at = null where id = p_member;
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.hq_user_by_email(p_email text) returns uuid language sql stable security definer set search_path to '' as $$
  select id from auth.users where lower(email) = lower(btrim(p_email)) limit 1;
$$;

-- keep updated_at honest
create or replace function public.hq_touch() returns trigger language plpgsql set search_path to '' as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists hq_positions_touch on public.hq_positions;
create trigger hq_positions_touch before update on public.hq_positions for each row execute function public.hq_touch();
drop trigger if exists hq_contracts_touch on public.hq_contracts;
create trigger hq_contracts_touch before update on public.hq_contracts for each row execute function public.hq_touch();

-- ---------- who may call what ----------
revoke execute on function public.hq_invite_link(bigint, uuid), public.hq_user_by_email(text), public.hq_touch() from public, anon, authenticated;
grant execute on function public.hq_invite_link(bigint, uuid), public.hq_user_by_email(text) to service_role;
revoke execute on function public.hq_me(), public.hq_has_right(text), public.hq_my_access(), public.hq_my_tasks(), public.hq_my_task_update(bigint, text, text),
  public.hq_member_set(bigint, bigint, text), public.hq_contract_activate(bigint), public.hq_contract_end(bigint, date, text) from public, anon;
grant execute on function public.hq_me(), public.hq_has_right(text), public.hq_my_access(), public.hq_my_tasks(), public.hq_my_task_update(bigint, text, text),
  public.hq_member_set(bigint, bigint, text), public.hq_contract_activate(bigint), public.hq_contract_end(bigint, date, text) to authenticated;
