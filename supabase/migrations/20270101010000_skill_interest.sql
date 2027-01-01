-- Learners can ask to hear when a skill opens (1 Jan 2027, owner's request).
-- A learner who picks a skill that has no lessons yet taps "Tell me" on their training dashboard (or picked it when they
-- signed up). The row says who wants which skill, so MOZLYT HQ can tell them when the lessons open.
-- Each learner reads, adds and removes only their own rows; HQ admins read all of them.

begin;

create table if not exists public.skill_interest (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  skill text not null check (skill ~ '^[a-z]{2,20}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, skill)
);

alter table public.skill_interest enable row level security;

drop policy if exists skill_interest_own_sel on public.skill_interest;
create policy skill_interest_own_sel on public.skill_interest for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists skill_interest_own_ins on public.skill_interest;
create policy skill_interest_own_ins on public.skill_interest for insert to authenticated with check (user_id = auth.uid());
drop policy if exists skill_interest_own_del on public.skill_interest;
create policy skill_interest_own_del on public.skill_interest for delete to authenticated using (user_id = auth.uid());

grant select, insert, delete on public.skill_interest to authenticated;

commit;
