-- Checks "Start fresh" and the refusing of old rows, on a throwaway database with pretend people.
-- Never on the real project. `supabase/tests/run.sh` makes one, runs all migrations and this file.
\set ON_ERROR_STOP on
\o /dev/null
insert into auth.users (id) values ('11111111-1111-4111-8111-111111111111'), ('22222222-2222-4222-8222-222222222222');

create function pg_temp.ok(what text, good boolean) returns void language plpgsql as $$
begin
  if good is not true then raise exception 'NOT OK: %', what; end if;
  raise notice 'ok: %', what;
end $$;
create function pg_temp.fill(me uuid, n text, at timestamptz) returns void language plpgsql as $$
begin
  insert into profiles (id, user_id, settings, created_at, updated_at) values (me, me, '{"theme":"skyline","nowPin":{"taskId":"x"},"targets":{"steps":8000}}', '1970-01-01', at);
  insert into inventory (id, user_id, freezes_held, freeze_slots, created_at, updated_at) values (me, me, 2, 3, '1970-01-01', at);
  insert into habit_days (id, user_id, day, steps, created_at, updated_at) values (md5(n || 'h')::uuid, me, '2026-12-20', 9000, at, at);
  insert into tasks (id, user_id, list, quadrant, title, status, created_at, updated_at) values (md5(n || 't')::uuid, me, 'work', 1, 'Old', 'open', at, at);
  insert into task_steps (id, user_id, task_id, title, created_at, updated_at) values (md5(n || 's')::uuid, me, md5(n || 't')::uuid, 'Step', at, at);
  insert into brain_dump (id, user_id, text, created_at, updated_at) values (md5(n || 'n')::uuid, me, 'Note', at, at);
  insert into focus_sessions (id, user_id, started_at, planned_min, created_at, updated_at) values (md5(n || 'f')::uuid, me, at, 25, at, at);
  insert into books (id, user_id, title, status, current_page, started_at, created_at, updated_at) values (md5(n || 'b')::uuid, me, 'Book', 'reading', 120, at, at, at);
  insert into reading_logs (id, user_id, day, pages, created_at, updated_at) values (md5(n || 'r')::uuid, me, '2026-12-20', 12, at, at);
  insert into games (id, user_id, title, status, hours_logged, created_at, updated_at) values (md5(n || 'g')::uuid, me, 'Game', 'finished', 40, at, at);
  insert into game_sessions (id, user_id, game_id, started_at, created_at, updated_at) values (md5(n || 'gs')::uuid, me, md5(n || 'g')::uuid, at, at, at);
  insert into ledger (id, user_id, ts, kind, pts_delta, ref_type, ref_id, day, created_at, updated_at) values (md5(n || 'l')::uuid, me, at, 'habit', 30, 'habit', 'walk', '2026-12-20', at, at);
  insert into rewards (id, user_id, name, cost, created_at, updated_at) values (md5(n || 'rw')::uuid, me, 'My treat', 500, at, at);
  insert into redemptions (id, user_id, reward_id, cost, claimed_at, created_at, updated_at) values (md5(n || 'rd')::uuid, me, md5(n || 'rw')::uuid, 500, at, at, at);
  insert into achievements (id, user_id, code, unlocked_at, created_at, updated_at) values (md5(n || 'a')::uuid, me, 'first', at, at, at);
  insert into secrets (id, user_id, code, found_at, created_at, updated_at) values (md5(n || 'se')::uuid, me, 'egg', at, at, at);
  insert into partner_notes (id, user_id, category, text, created_at, updated_at) values (md5(n || 'p')::uuid, me, 'likes', 'Tea', at, at);
  insert into special_days (id, user_id, kind, title, created_at, updated_at) values (md5(n || 'sd')::uuid, me, 'birthday', 'Birthday', at, at);
  insert into plans (id, user_id, title, start_date, created_at, updated_at) values (md5(n || 'pl')::uuid, me, 'Goa', '2027-01-02', at, at);
  insert into day_facts (id, user_id, day, kind, value, created_at, updated_at) values (md5(n || 'df')::uuid, me, '2026-12-20', 'world', 'skyline', at, at);
  insert into slips (id, user_id, task_id, day, title, list, created_at, updated_at) values (md5(n || 'sl')::uuid, me, md5(n || 't')::uuid, '2026-12-20', 'Old', 'work', at, at);
  insert into series (id, user_id, title, kind, source, source_id, chapter, chapters_out, source_out, weekday, created_at, updated_at) values (md5(n || 'c')::uuid, me, 'Kite School', 'manga', 'mangaupdates', '7', 86.5, 89, 89, 7, at, at);
  insert into series_logs (id, user_id, series_id, day, chapters, pages, created_at, updated_at) values (md5(n || 'cl')::uuid, me, md5(n || 'c')::uuid, '2026-12-20', 1, 5, at, at);
  insert into tries (id, user_id, idea, reason, started_on, ends_on, created_at, updated_at) values (md5(n || 'tr')::uuid, me, 'Two minutes', 'no_start', '2026-12-20', '2027-01-03', at, at);
end $$;
create function pg_temp.counts(me uuid) returns jsonb language plpgsql as $$
declare t text; n int; out jsonb := '{}';
begin
  foreach t in array array['profiles','habit_days','tasks','task_steps','brain_dump','focus_sessions','books','reading_logs','games','game_sessions','ledger','inventory','rewards','redemptions','achievements','partner_notes','special_days','plans','secrets','day_facts','slips','tries','series','series_logs'] loop
    execute format('select count(*) from public.%I where user_id = $1', t) into n using me;
    if n > 0 then out := out || jsonb_build_object(t, n); end if;
  end loop;
  return out;
end $$;

select pg_temp.fill('11111111-1111-4111-8111-111111111111', 'one', '2026-12-20 10:00+00');
select pg_temp.fill('22222222-2222-4222-8222-222222222222', 'two', '2026-12-20 10:00+00');

-- As the first person, the way the app does it.
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', false);
select count(*) as fresh_tables from lt_start_fresh();
reset role;
select pg_temp.ok('everything done is gone, the rest stays', pg_temp.counts('11111111-1111-4111-8111-111111111111')
  = '{"profiles":1,"books":1,"games":1,"series":1,"inventory":1,"rewards":1,"partner_notes":1,"special_days":1}');
select pg_temp.ok('a series keeps its chapter', (select (chapter, chapters_out, status) = (86.5, 89, 'following') from series where id = md5('onec')::uuid));
select pg_temp.ok('books and games start again', (select (status, current_page, started_at is null) = ('want', 0, true) from books where id = md5('oneb')::uuid)
  and (select (status, hours_logged) = ('backlog', 0::numeric) from games where id = md5('oneg')::uuid));
select pg_temp.ok('settings stay, without what points at a gone task', (select settings @> '{"theme":"skyline","targets":{"steps":8000},"nowPin":null}' from profiles where id = '11111111-1111-4111-8111-111111111111'));
select pg_temp.ok('no freezes left', (select (freezes_held, freeze_slots) = (0, 2) from inventory where id = '11111111-1111-4111-8111-111111111111'));
select pg_temp.ok('the other person is untouched', pg_temp.counts('22222222-2222-4222-8222-222222222222') = (select jsonb_object_agg(t, 1) from unnest(array['profiles','habit_days','tasks','task_steps','brain_dump','focus_sessions','books','reading_logs','games','game_sessions','ledger','inventory','rewards','redemptions','achievements','partner_notes','special_days','plans','secrets','day_facts','slips','tries','series','series_logs']) t));

-- A device that was off sends what it still has. No error, and nothing comes back.
set role authenticated;
insert into tasks (id, user_id, list, quadrant, title, status, created_at, updated_at) values
  (md5('onet')::uuid, '11111111-1111-4111-8111-111111111111', 'work', 1, 'Old', 'done', '2026-12-20 10:00+00', now() + interval '1 minute'),
  (md5('new')::uuid, '11111111-1111-4111-8111-111111111111', 'work', 1, 'New', 'open', clock_timestamp(), clock_timestamp())
  on conflict (id) do update set title = excluded.title, status = excluded.status, updated_at = excluded.updated_at, created_at = excluded.created_at;
insert into books (id, user_id, title, status, current_page, created_at, updated_at) values (md5('oneb')::uuid, '11111111-1111-4111-8111-111111111111', 'Book', 'reading', 130, '2026-12-20 10:00+00', now() + interval '1 minute')
  on conflict (id) do update set status = excluded.status, current_page = excluded.current_page, created_at = excluded.created_at, updated_at = excluded.updated_at;
insert into ledger (id, user_id, ts, kind, pts_delta, ref_type, ref_id, day, created_at, updated_at) values (md5('onel')::uuid, '11111111-1111-4111-8111-111111111111', '2026-12-20 10:00+00', 'habit', 30, 'habit', 'walk', '2026-12-20', '2026-12-20 10:00+00', '2026-12-20 10:00+00') on conflict (id) do update set ts = excluded.ts;
insert into special_days (id, user_id, kind, title, created_at, updated_at) values (md5('late')::uuid, '11111111-1111-4111-8111-111111111111', 'birthday', 'Kept kind, made offline before', '2026-12-20 10:00+00', '2026-12-20 10:00+00');
insert into series (id, user_id, title, chapter, created_at, updated_at) values (md5('onec')::uuid, '11111111-1111-4111-8111-111111111111', 'Kite School', 87, '2026-12-20 10:00+00', now() + interval '1 minute')
  on conflict (id) do update set chapter = excluded.chapter, created_at = excluded.created_at, updated_at = excluded.updated_at;
insert into series_logs (id, user_id, series_id, day, created_at, updated_at) values (md5('onecl')::uuid, '11111111-1111-4111-8111-111111111111', md5('onec')::uuid, '2026-12-20', '2026-12-20 10:00+00', now() + interval '1 minute');
select pg_temp.ok('a chapter read offline before still counts for the series, its old log does not come back', (select chapter = 87 from series) and (select count(*) = 0 from series_logs));
select pg_temp.ok('old rows are refused, new ones taken', (select array_agg(title) = array['New'] from tasks) and (select count(*) = 0 from ledger) and (select current_page = 0 from books));
select pg_temp.ok('what he kept still takes older rows', (select count(*) = 2 from special_days));
select pg_temp.ok('he sees only his own', (select count(*) = 1 from profiles) and (select count(distinct user_id) = 1 from fresh_starts));

-- What he will do himself: keep the hours and pages, clear the notes, keep the special days.
reset role;
delete from books where id = md5('oneb')::uuid; delete from games where id = md5('oneg')::uuid;
insert into books (id, user_id, title, status, current_page, started_at, created_at, updated_at) values (md5('oneb')::uuid, '11111111-1111-4111-8111-111111111111', 'Book', 'reading', 120, '2026-12-01', clock_timestamp(), clock_timestamp());
insert into games (id, user_id, title, status, hours_logged, created_at, updated_at) values (md5('oneg')::uuid, '11111111-1111-4111-8111-111111111111', 'Game', 'playing', 40, clock_timestamp(), clock_timestamp());
insert into reading_logs (id, user_id, day, pages, created_at, updated_at) values (md5('log')::uuid, '11111111-1111-4111-8111-111111111111', '2026-12-28', 5, clock_timestamp(), clock_timestamp());
insert into day_facts (id, user_id, day, kind, value, created_at, updated_at) values (md5('onedf')::uuid, '11111111-1111-4111-8111-111111111111', '2026-12-28', 'heart', '1', clock_timestamp(), clock_timestamp());
set role authenticated;
select count(*) as fresh_tables from lt_start_fresh(array['notes', 'progress']);
select pg_temp.ok('hours and page are kept, the logs go', (select (status, current_page, started_at is not null) = ('reading', 120, true) from books) and (select (status, hours_logged) = ('playing', 40::numeric) from games) and (select count(*) = 0 from reading_logs));
select pg_temp.ok('the notes go without the special days', (select count(*) = 0 from partner_notes) and (select count(*) = 2 from special_days));
select pg_temp.ok('what was written down about the days goes', (select count(*) = 0 from day_facts) and (select count(*) = 0 from slips) and (select count(*) = 0 from tries));
-- A device that was off still has its old page and an old fact.
insert into books (id, user_id, title, status, current_page, created_at, updated_at) values (md5('oneb')::uuid, '11111111-1111-4111-8111-111111111111', 'Book', 'want', 3, '2026-12-20 10:00+00', now() + interval '1 minute')
  on conflict (id) do update set status = excluded.status, current_page = excluded.current_page, created_at = excluded.created_at, updated_at = excluded.updated_at;
insert into day_facts (id, user_id, day, kind, value, created_at, updated_at) values (md5('onedf')::uuid, '11111111-1111-4111-8111-111111111111', '2026-12-28', 'heart', '1', '2026-12-20 10:00+00', now() + interval '1 minute');
insert into partner_notes (id, user_id, category, text, created_at, updated_at) values (md5('onep')::uuid, '11111111-1111-4111-8111-111111111111', 'likes', 'Tea', '2026-12-20 10:00+00', now());
select pg_temp.ok('nothing old comes back', (select current_page = 120 from books) and (select count(*) = 0 from day_facts) and (select count(*) = 0 from partner_notes));
insert into partner_notes (id, user_id, category, text, created_at, updated_at) values (md5('newp')::uuid, '11111111-1111-4111-8111-111111111111', 'likes', 'Coffee', clock_timestamp(), clock_timestamp());

-- An app from before sends only what it knows: 'special' no longer takes the notes along.
select count(*) as fresh_tables from lt_start_fresh(array['special']);
select pg_temp.ok('an older app clears only the special days', (select count(*) = 0 from special_days) and (select count(*) = 1 from partner_notes));
-- And its plans, without the new columns, are taken.
insert into plans (id, user_id, title, start_date, created_at, updated_at) values (md5('oldapp')::uuid, '11111111-1111-4111-8111-111111111111', 'Pune', '2027-01-02', clock_timestamp(), clock_timestamp());
select pg_temp.ok('an older app keeps syncing', (select who is null and travel_min is null from plans));

-- Again, with everything.
select count(*) as fresh_tables from lt_start_fresh(array['settings', 'special', 'notes', 'shelf', 'treats']);
reset role;
select pg_temp.ok('with all switches only the empty shell is left', pg_temp.counts('11111111-1111-4111-8111-111111111111') = '{"profiles":1,"inventory":1}');
select pg_temp.ok('with the shelf the series go too, and old ones are refused', exists (select 1 from fresh_starts where user_id = '11111111-1111-4111-8111-111111111111' and table_name = 'series'));
select pg_temp.ok('settings as they came, the look stays', (select settings = '{"theme":"skyline"}' from profiles where id = '11111111-1111-4111-8111-111111111111'));

-- Refused: not signed in, or a choice it doesn't know.
do $$ begin
  perform set_config('request.jwt.claim.sub', '', false);
  set local role authenticated;
  begin perform lt_start_fresh(); raise exception 'NOT OK: no one signed in'; exception when others then if sqlerrm not like 'Not signed in%' then raise; end if; end;
  perform set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', false);
  begin perform lt_start_fresh(array['all']); raise exception 'NOT OK: unknown choice'; exception when others then if sqlerrm not like 'Unknown choice%' then raise; end if; end;
end $$;
select pg_temp.ok('a refused call clears nothing', (select count(*) = 1 from tasks where user_id = '22222222-2222-4222-8222-222222222222'));
select pg_temp.ok('anon may not call it', not has_function_privilege('anon', 'lt_start_fresh(text[])', 'execute'));
