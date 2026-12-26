-- Rolled-back check of the hiring flow round 1 migration on the real database. Run AFTER the migration text, in the same call.
do $t$
declare R jsonb := '[]'; adm uuid; other uuid; p1 bigint; p2 bigint; m bigint; tk bigint; c1 bigint; c2 bigint; j jsonb; n int; bk bigint; ok boolean;
begin
  select a into adm from public.mz_admin_ids() a limit 1;
  select u.id into other from auth.users u where u.id not in (select * from public.mz_admin_ids()) and u.email_confirmed_at is not null limit 1;
  R := R || jsonb_build_object('t', 'owner and a non-owner account found', 'ok', adm is not null and other is not null);
  R := R || jsonb_build_object('t', 'positions and contracts keep row security on', 'ok', (select bool_and(relrowsecurity) from pg_class where oid in ('public.hq_positions'::regclass, 'public.hq_contracts'::regclass)));
  R := R || jsonb_build_object('t', 'visitors cannot read positions or contracts', 'ok', not has_table_privilege('anon', 'public.hq_positions', 'select') and not has_table_privilege('anon', 'public.hq_contracts', 'select'));
  R := R || jsonb_build_object('t', 'visitors cannot ask what they may do', 'ok', not has_function_privilege('anon', 'public.hq_my_access()', 'execute'));
  R := R || jsonb_build_object('t', 'signed-in users cannot link accounts themselves', 'ok', not has_function_privilege('authenticated', 'public.hq_invite_link(bigint, uuid)', 'execute') and not has_function_privilege('authenticated', 'public.hq_user_by_email(text)', 'execute'));

  insert into public.hq_positions (title, rights, duties) values ('Test dispatch officer', '{book}', 'Match bookings') returning id into p1;
  insert into public.hq_positions (title, reports_to) values ('Test assistant', p1) returning id into p2;
  R := R || jsonb_build_object('t', 'an unknown screen right is refused', 'ok', false);
  begin insert into public.hq_positions (title, rights) values ('Test bad', '{cfg}'); exception when check_violation then R := jsonb_set(R, array[(jsonb_array_length(R) - 1)::text, 'ok'], 'true'); end;
  R := R || jsonb_build_object('t', 'two positions cannot share a name', 'ok', false);
  begin insert into public.hq_positions (title) values ('test DISPATCH officer'); exception when unique_violation then R := jsonb_set(R, array[(jsonb_array_length(R) - 1)::text, 'ok'], 'true'); end;

  insert into public.hq_members (name, email, role, dept_id) values ('Test Kojo', 'kojo@example.com', 'member', (select min(id) from public.hq_departments)) returning id into m;
  R := R || jsonb_build_object('t', 'a new person starts with no sign-in', 'ok', (select status = 'contact' from public.hq_members where id = m));
  j := public.hq_invite_link(m, adm);
  R := R || jsonb_build_object('t', 'an owner account cannot be made staff', 'ok', not (j->>'ok')::boolean);
  j := public.hq_invite_link(m, other);
  R := R || jsonb_build_object('t', 'invitation links the sign-in account', 'ok', (j->>'ok')::boolean and (select status = 'invited' and user_id = other from public.hq_members where id = m));

  -- owner gives the position
  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  j := public.hq_member_set(m, p1, null);
  R := R || jsonb_build_object('t', 'owner gives a position', 'ok', (j->>'ok')::boolean);
  R := R || jsonb_build_object('t', 'owner sees positions', 'ok', (select count(*) from public.hq_positions where title like 'Test %') = 2);
  j := public.hq_my_access();
  R := R || jsonb_build_object('t', 'owner is told they are the owner', 'ok', (j->>'admin')::boolean);
  execute 'reset role';
  insert into public.hq_tasks (title, member_id, status) values ('Test call 3 providers', m, 'open') returning id into tk;
  insert into public.bookings (service, customer_name) values ('Test massage', 'Test Ama') returning id into bk;

  -- the staff member signs in
  perform set_config('request.jwt.claims', json_build_object('sub', other, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  j := public.hq_my_access();
  R := R || jsonb_build_object('t', 'first sign-in makes the invited person active', 'ok', j->'member'->>'name' = 'Test Kojo' and j->'member'->>'joined_at' is not null, 'i', j);
  R := R || jsonb_build_object('t', 'staff are told their position and screens', 'ok', j->'position'->>'title' = 'Test dispatch officer' and j->'rights' = '["book"]'::jsonb);
  R := R || jsonb_build_object('t', 'staff can open bookings when their position allows', 'ok', public.hq_has_right('book') and (select count(*) from public.bookings) = (select count(*) from public.bookings where true));
  select count(*) into n from public.bookings;
  R := R || jsonb_build_object('t', 'staff see all bookings', 'ok', n >= 1, 'i', n);
  select count(*) into n from public.franchise_applications where user_id is distinct from other;
  R := R || jsonb_build_object('t', 'staff without that screen see no franchise requests', 'ok', n = 0);
  select count(*) into n from public.hq_positions;
  R := R || jsonb_build_object('t', 'staff cannot read the position list directly', 'ok', n = 0);
  update public.bookings set internal_note = 'Test note by staff' where id = bk;
  get diagnostics n = row_count;
  R := R || jsonb_build_object('t', 'staff can update a booking', 'ok', n = 1);
  j := public.hq_member_set(m, p2, 'active');
  R := R || jsonb_build_object('t', 'staff cannot change staff', 'ok', not (j->>'ok')::boolean);
  j := public.hq_my_tasks();
  R := R || jsonb_build_object('t', 'staff see their own tasks', 'ok', jsonb_array_length(j) = 1 and j->0->>'title' = 'Test call 3 providers');
  j := public.hq_my_task_update(tk, 'done', null);
  R := R || jsonb_build_object('t', 'staff cannot mark their own task done', 'ok', not (j->>'ok')::boolean);
  j := public.hq_my_task_update(tk, 'in_progress', null);
  R := R || jsonb_build_object('t', 'staff can start a task', 'ok', (j->>'ok')::boolean);
  j := public.hq_my_task_update(tk, 'submitted', 'Called all three');
  R := R || jsonb_build_object('t', 'staff can send a task for review', 'ok', (j->>'ok')::boolean);
  execute 'reset role';
  R := R || jsonb_build_object('t', 'the owner is told a task is waiting for review', 'ok', exists (select 1 from public.mz_notifications where recipient_id = adm and title = 'Task sent for review' and body = 'Test Kojo · Test call 3 providers' and link = 't-tasks'));

  -- contracts
  R := R || jsonb_build_object('t', 'a fixed-term contract needs an end date', 'ok', false);
  begin insert into public.hq_contracts (member_id, kind, start_date) values (m, 'fixed_term', current_date); exception when check_violation then R := jsonb_set(R, array[(jsonb_array_length(R) - 1)::text, 'ok'], 'true'); end;
  insert into public.hq_contracts (member_id, position_id, kind, start_date, pay_amount, pay_period) values (m, p1, 'permanent', current_date - 30, 2500, 'month') returning id into c1;
  insert into public.hq_contracts (member_id, position_id, kind, start_date, end_date, pay_amount) values (m, p2, 'fixed_term', current_date, current_date + 180, 3000) returning id into c2;
  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  j := public.hq_contract_activate(c1);
  R := R || jsonb_build_object('t', 'owner starts a contract', 'ok', (j->>'ok')::boolean and (select status = 'active' from public.hq_contracts where id = c1));
  j := public.hq_contract_activate(c2);
  R := R || jsonb_build_object('t', 'a new contract ends the old one the day before', 'ok', (j->>'ok')::boolean and (select status = 'ended' and ended_on = current_date - 1 from public.hq_contracts where id = c1) and (select status = 'active' from public.hq_contracts where id = c2));
  R := R || jsonb_build_object('t', 'starting a contract moves the person to its position', 'ok', (select position_id = p2 from public.hq_members where id = m));
  j := public.hq_contract_end(c2, current_date, '');
  R := R || jsonb_build_object('t', 'ending a contract needs a reason', 'ok', not (j->>'ok')::boolean);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', other, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  j := public.hq_my_access();
  R := R || jsonb_build_object('t', 'staff see their own contract', 'ok', j->'contract'->>'kind' = 'fixed_term' and (j->'contract'->>'pay_amount')::numeric = 3000);
  R := R || jsonb_build_object('t', 'the new position has no booking screen', 'ok', j->'rights' = '[]'::jsonb and not public.hq_has_right('book'));
  select count(*) into n from public.hq_contracts;
  R := R || jsonb_build_object('t', 'staff cannot read contracts directly', 'ok', n = 0);
  j := public.hq_contract_activate(c2);
  R := R || jsonb_build_object('t', 'staff cannot start contracts', 'ok', not (j->>'ok')::boolean);
  execute 'reset role';

  -- suspend and leave
  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  j := public.hq_member_set(m, p1, 'suspended');
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', other, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  j := public.hq_my_access();
  R := R || jsonb_build_object('t', 'a suspended person cannot work in HQ', 'ok', (j->>'suspended')::boolean and j->'member' is null and not public.hq_has_right('book') and public.hq_me() is null);
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  j := public.hq_member_set(m, null, 'left');
  R := R || jsonb_build_object('t', 'marking as left ends the active contract', 'ok', (j->>'ok')::boolean and (select status = 'ended' and ended_reason = 'Left MOZLYT' from public.hq_contracts where id = c2));
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', other, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  j := public.hq_my_access();
  R := R || jsonb_build_object('t', 'a person who left cannot sign in to HQ', 'ok', j->'member' is null and not coalesce((j->>'suspended')::boolean, false));
  execute 'reset role';

  raise exception 'RESULTS %', (select jsonb_build_object('passed', count(*) filter (where (x->>'ok')::boolean), 'total', count(*),
     'failed', coalesce(jsonb_agg(x - 'i') filter (where not coalesce((x->>'ok')::boolean, false)), '[]')) from jsonb_array_elements(R) x);
end $t$;
