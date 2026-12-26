-- Rolled-back check of the HQ alerts migration on the real database. Run AFTER the migration text, in the same call.
-- It ends by raising an error that carries the results, so every change made here is undone.
do $t$
declare R jsonb := '[]'; adm uuid; other uuid; nadm int; c int; j jsonb; bid bigint; q0 bigint; q1 bigint; nid bigint; ok boolean;
begin
  select count(*) into nadm from public.mz_admin_ids();
  select a into adm from public.mz_admin_ids() a limit 1;
  select u.id into other from auth.users u where u.id not in (select * from public.mz_admin_ids()) limit 1;
  R := R || jsonb_build_object('t', 'at least one HQ admin found', 'ok', nadm > 0, 'i', nadm);
  R := R || jsonb_build_object('t', 'a non-admin account found for the checks', 'ok', other is not null);
  R := R || jsonb_build_object('t', 'notifications table has row security on', 'ok', (select relrowsecurity from pg_class where oid = 'public.mz_notifications'::regclass));
  R := R || jsonb_build_object('t', 'phone list has row security on', 'ok', (select relrowsecurity from pg_class where oid = 'public.mz_push_subscriptions'::regclass));
  R := R || jsonb_build_object('t', 'alert keys table is closed to signed-in users', 'ok', not has_table_privilege('authenticated', 'public.mz_push_settings', 'select'));
  R := R || jsonb_build_object('t', 'hook secret made inside the Vault', 'ok', (select hook_secret_id is not null from public.mz_push_settings where id = 1));
  R := R || jsonb_build_object('t', 'visitors cannot read notifications', 'ok', not has_function_privilege('anon', 'public.mz_notif_list(int)', 'execute'));
  R := R || jsonb_build_object('t', 'signed-in users cannot read the private key', 'ok', not has_function_privilege('authenticated', 'public.mz_push_secrets()', 'execute'));
  R := R || jsonb_build_object('t', 'signed-in users cannot write notifications directly', 'ok', not has_table_privilege('authenticated', 'public.mz_notifications', 'insert'));
  R := R || jsonb_build_object('t', 'tidy job scheduled', 'ok', exists (select 1 from cron.job where jobname = 'hq-notifications-tidy'));

  -- a new booking reaches every admin once
  insert into public.bookings (service, customer_name, area, preferred_date, time_slot) values ('Deep tissue massage', 'Test Ama', 'East Legon', current_date + 1, '10:00') returning id into bid;
  select count(*) into c from public.mz_notifications where src_tbl = 'bookings' and src_id = bid::text;
  R := R || jsonb_build_object('t', 'new booking writes one notification per admin', 'ok', c = nadm, 'i', c);
  R := R || jsonb_build_object('t', 'booking notification wording', 'ok', (select title = 'New booking #' || bid and body like 'Deep tissue massage · for Test Ama%East Legon' and link = 'book' from public.mz_notifications where src_tbl = 'bookings' and src_id = bid::text limit 1),
    'i', (select title || ' / ' || body from public.mz_notifications where src_tbl = 'bookings' and src_id = bid::text limit 1));
  perform public.mz_notify_admins('booking', 'again', 'again', 'book', 'normal', 'bookings', bid::text);
  select count(*) into c from public.mz_notifications where src_tbl = 'bookings' and src_id = bid::text;
  R := R || jsonb_build_object('t', 'the same event is never written twice', 'ok', c = nadm);

  insert into public.orders (items, customer_name, delivery_method) values ('[{"n":"Massage gun"},{"n":"Oil"}]', 'Test Kofi', 'Rider') returning id into bid;
  R := R || jsonb_build_object('t', 'new order wording', 'ok', exists (select 1 from public.mz_notifications where src_tbl = 'orders' and src_id = bid::text and title = 'New order #' || bid and body = 'from Test Kofi · 2 items · Rider' and link = 'ord'),
    'i', (select title || ' / ' || body from public.mz_notifications where src_tbl = 'orders' and src_id = bid::text limit 1));

  insert into public.franchise_applications (name, phone, email, location, status) values ('Test Esi', '0240000000', 'test@example.com', 'Kumasi', 'new') returning id into bid;
  R := R || jsonb_build_object('t', 'franchise request is high priority', 'ok', exists (select 1 from public.mz_notifications where src_tbl = 'franchise_applications' and src_id = bid::text and priority = 'high' and title = 'New franchise request' and body = 'Test Esi · Kumasi' and link = 'fapp'));
  insert into public.franchise_applications (name, phone, email, location, status) values ('Test Old', '0240000001', 'old@example.com', 'Accra', 'closed') returning id into bid;
  R := R || jsonb_build_object('t', 'a closed franchise request writes nothing', 'ok', not exists (select 1 from public.mz_notifications where src_tbl = 'franchise_applications' and src_id = bid::text));

  insert into public.subscription_payments (seller_id, plan, amount, reference, status, tier, kind) values (other, 'monthly', 150, 'TESTREF1', 'pending', 'standard', 'shop') returning id into bid;
  R := R || jsonb_build_object('t', 'pending payment asks to confirm', 'ok', exists (select 1 from public.mz_notifications where src_tbl = 'subscription_payments' and src_id = bid::text and title = 'Payment to confirm' and priority = 'high' and link = 'subs'),
    'i', (select body from public.mz_notifications where src_tbl = 'subscription_payments' and src_id = bid::text limit 1));

  R := R || jsonb_build_object('t', 'a bad screen name is refused', 'ok', (select false));
  begin insert into public.mz_notifications (recipient_id, title, link) values (adm, 'x', 'javascript:alert(1)'); exception when check_violation then R := jsonb_set(R, array[(jsonb_array_length(R) - 1)::text, 'ok'], 'true'); end;

  -- as an admin
  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  j := public.mz_notif_list(40);
  R := R || jsonb_build_object('t', 'admin sees own notifications', 'ok', jsonb_array_length(j->'items') >= 4 and (j->>'unread')::int >= 4, 'i', j->>'unread');
  select count(*) into c from public.mz_notifications;
  R := R || jsonb_build_object('t', 'admin reads only own rows directly', 'ok', c = (select count(*) from public.mz_notifications where recipient_id = adm));
  nid := (j->'items'->0->>'id')::bigint;
  j := public.mz_notif_read(array[nid]);
  R := R || jsonb_build_object('t', 'mark one as read', 'ok', (j->>'marked')::int = 1);
  j := public.mz_notif_read(null);
  R := R || jsonb_build_object('t', 'mark all as read', 'ok', (public.mz_notif_list(5)->>'unread')::int = 0);
  j := public.mz_push_subscribe('https://fcm.googleapis.com/fcm/send/test-endpoint-1', repeat('B', 87), repeat('a', 22), 'Android Chrome');
  R := R || jsonb_build_object('t', 'admin can turn on phone alerts', 'ok', (j->>'ok')::boolean, 'i', j);
  j := public.mz_push_subscribe('http://bad.example/x', repeat('B', 87), repeat('a', 22), 'x');
  R := R || jsonb_build_object('t', 'a non-https phone address is refused', 'ok', not (j->>'ok')::boolean);
  j := public.mz_push_status();
  R := R || jsonb_build_object('t', 'status shows one phone', 'ok', (j->>'devices')::int = 1);
  execute 'reset role';
  select count(*) into q0 from net.http_request_queue;
  execute 'set local role authenticated';
  j := public.mz_push_test();
  R := R || jsonb_build_object('t', 'test alert is written', 'ok', (j->>'ok')::boolean, 'i', j);
  execute 'reset role';
  select count(*) into q1 from net.http_request_queue;
  R := R || jsonb_build_object('t', 'a notification for a phone asks push-send to deliver it', 'ok', q1 = q0 + 1, 'i', q1 - q0);
  R := R || jsonb_build_object('t', 'push targets give the phone and wording', 'ok',
     (select (public.mz_push_targets(max(id))->>'title') = 'Test alert' and jsonb_array_length(public.mz_push_targets(max(id))->'subs') = 1 from public.mz_notifications where recipient_id = adm));
  execute 'set local role authenticated';
  j := public.mz_push_unsubscribe('https://fcm.googleapis.com/fcm/send/test-endpoint-1');
  R := R || jsonb_build_object('t', 'turn off on this phone', 'ok', (j->>'removed')::int = 1);
  execute 'reset role';

  -- as someone who is not an admin
  perform set_config('request.jwt.claims', json_build_object('sub', other, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  j := public.mz_push_subscribe('https://fcm.googleapis.com/fcm/send/test-endpoint-2', repeat('B', 87), repeat('a', 22), 'x');
  R := R || jsonb_build_object('t', 'non-admin cannot turn on HQ phone alerts', 'ok', not (j->>'ok')::boolean);
  j := public.mz_notif_list(40);
  R := R || jsonb_build_object('t', 'non-admin sees no HQ notifications', 'ok', jsonb_array_length(j->'items') = 0);
  select count(*) into c from public.mz_notifications;
  R := R || jsonb_build_object('t', 'non-admin reads no rows directly', 'ok', c = 0);
  j := public.mz_push_test();
  R := R || jsonb_build_object('t', 'non-admin cannot send a test alert', 'ok', not (j->>'ok')::boolean);
  execute 'reset role';

  raise exception 'RESULTS %', (select jsonb_build_object('passed', count(*) filter (where (x->>'ok')::boolean), 'total', count(*),
     'failed', coalesce(jsonb_agg(x) filter (where not coalesce((x->>'ok')::boolean, false)), '[]'), 'info', jsonb_agg(x->'i') filter (where x ? 'i')) from jsonb_array_elements(R) x);
end $t$;
