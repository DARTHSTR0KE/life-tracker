-- Checks devices, live and answers (docs/FEATURE-ROUND-3.md § 12) with the pretend people of
-- start_fresh.sql, on the same throwaway database. Never on the real project.
\set ON_ERROR_STOP on
\o /dev/null
create function pg_temp.ok(what text, good boolean) returns void language plpgsql as $$
begin
  if good is not true then raise exception 'NOT OK: %', what; end if;
  raise notice 'ok: %', what;
end $$;
create function pg_temp.refused(what text, sql text) returns void language plpgsql as $$
begin
  begin
    execute sql;
  exception when others then
    raise notice 'ok: % (%)', what, sqlstate;
    return;
  end;
  raise exception 'NOT OK: %', what;
end $$;
insert into auth.users (id) values ('33333333-3333-4333-8333-333333333333'), ('44444444-4444-4444-8444-444444444444');

set role authenticated;
select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', false);
insert into devices (id, key_hash, token) values ('aaaaaaaa-0000-4000-8000-000000000001', repeat('a', 64), 'made-up');
insert into live (made, body, mine) values (1000, '{"v":3}', '{"v":3}');
insert into answers (id, act, at) values
  ('bbbbbbbb-0000-4000-8000-000000000001', '{"type":"note","target":"walk","day":"2026-12-28"}', '2026-12-28 10:00+00'),
  ('bbbbbbbb-0000-4000-8000-000000000002', '{"type":"note","target":"hour:x","day":"2026-12-28"}', '2026-12-28 09:00+00');
select pg_temp.ok('the server says when it was made', (select abs(made - extract(epoch from clock_timestamp()) * 1000) < 60000 from live));
create temp table was as select made from live;
select pg_sleep(0.01);
update live set asked = 'dddddddd-0000-4000-8000-000000000001';
select pg_temp.ok('asking doesn''t make it newer', (select l.made = was.made from live l, was));
update live set made = 1, body = '{"v":3,"n":2}';
select pg_temp.ok('a new one is newer', (select l.made > was.made from live l, was));
select pg_temp.refused('a key itself is not taken, only a hash', $q$insert into devices (id, key_hash) values ('aaaaaaaa-0000-4000-8000-000000000009', 'my key')$q$);
select pg_temp.refused('nobody writes for someone else', $q$insert into live (user_id, made, body, mine) values ('44444444-4444-4444-8444-444444444444', 1, '{}', '{}')$q$);

select set_config('request.jwt.claim.sub', '44444444-4444-4444-8444-444444444444', false);
select pg_temp.ok('the other person sees none of it', (select count(*) from devices) + (select count(*) from live) + (select count(*) from answers) = 0);
select pg_temp.ok('and takes none of it', (select count(*) = 0 from lt_take_answers('cccccccc-0000-4000-8000-000000000004')));

select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', false);
select pg_temp.ok('the first app gets them, the oldest first', (select array_agg(act ->> 'target') = array['hour:x', 'walk'] from lt_take_answers('cccccccc-0000-4000-8000-000000000001')));
select pg_temp.ok('the second gets nothing', (select count(*) = 0 from lt_take_answers('cccccccc-0000-4000-8000-000000000002')));
select pg_temp.ok('the first may ask again', (select count(*) = 2 from lt_take_answers('cccccccc-0000-4000-8000-000000000001')));
select pg_temp.ok('one it holds itself, taken elsewhere already, does not come back', (select count(*) = 0 from lt_take_answers('cccccccc-0000-4000-8000-000000000002', '[{"id":"bbbbbbbb-0000-4000-8000-000000000001","act":{"type":"note","target":"walk","day":"2026-12-28"},"ts":1798452000000}]')));
select pg_temp.ok('one that never arrived does, with its time', (select array_agg(id::text || ' ' || (extract(epoch from at) * 1000)::bigint) = array['bbbbbbbb-0000-4000-8000-000000000003 1798452000123'] from lt_take_answers('cccccccc-0000-4000-8000-000000000002', '[{"id":"bbbbbbbb-0000-4000-8000-000000000003","act":{"type":"note","target":"walk","day":"2026-12-28"},"ts":1798452000123}]')));
insert into answers (id, act, at) values ('bbbbbbbb-0000-4000-8000-000000000003', '{}', now()) on conflict (id) do nothing;
select pg_temp.ok('and arriving late it is not new', (select count(*) = 1 from lt_take_answers('cccccccc-0000-4000-8000-000000000002')));

select count(*) from lt_start_fresh();
select pg_temp.ok('Start fresh clears the copies and keeps the phone', (select count(*) from live) + (select count(*) from answers) = 0 and (select count(*) = 1 from devices));
reset role;
select set_config('request.jwt.claim.sub', '', false);
set role anon;
select pg_temp.refused('without signing in: no phones', 'select * from devices');
select pg_temp.refused('no live', 'select * from live');
select pg_temp.refused('no answers', 'select * from answers');
select pg_temp.refused('no taking', $q$select * from lt_take_answers('cccccccc-0000-4000-8000-000000000001')$q$);
reset role;
