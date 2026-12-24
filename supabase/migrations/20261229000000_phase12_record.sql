-- Phase 12, part A: written down from 1 January 2027 for the yearly wrap and "why things slip"
-- (docs/FEATURE-RECORD-AND-CLEAR.md). Additions only: three tables, three empty columns, and two more
-- choices for "Start fresh". No row is changed. An app from before keeps syncing: it never sends the
-- new columns, or sends back what it was given.

-- What a day was like: one value per day and kind ('world', 'pushups', 'plank_s', 'asleep',
-- 'asleep_from', 'heart'). The last write wins.
create table public.day_facts (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  kind text not null,
  value text not null,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp(),
  unique (user_id, day, kind)
);

-- Each time a task slipped: the day it was meant for, why (null until he taps a reason), and how the
-- task was at that moment. No link to tasks: a deleted task keeps its rows.
create table public.slips (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  task_id uuid not null,
  day date not null,
  -- 'too_big', 'no_start', 'came_up', 'longer', 'forgot', 'no_mood'
  reason text,
  -- 'smaller', 'more_time', 'ask_first'
  easier text,
  nth int not null default 1,
  title text not null,
  list text not null,
  est_min int,
  had_steps boolean not null default false,
  plan_time text,
  -- A date, 'someday', or null.
  moved_to text,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp(),
  unique (user_id, task_id, day)
);

-- One idea tried for a while against a reason.
create table public.tries (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  idea text not null,
  reason text not null,
  own_words text,
  started_on date not null,
  ends_on date not null,
  -- 'keep', 'else', 'stop'
  verdict text,
  before int,
  after int,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp()
);

-- Who goes along: 'me', 'both', 'friends'; null: not said (src/rules/who.ts reads it).
alter table public.plans add column who text;
alter table public.special_days add column who text;
-- Minutes on the way.
alter table public.plans add column travel_min int;

-- The same rules as every other table: own rows only, last write wins, old rows refused after a
-- fresh start, realtime. Only lt_start_fresh really deletes.
do $$
declare
  t text;
begin
  foreach t in array array['day_facts', 'slips', 'tries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own rows" on public.%I for all to authenticated
      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create index %I on public.%I (user_id, server_at)', t || '_user_server_at', t);
    execute format('create trigger lt_a_refuse_old before insert or update on public.%I
      for each row execute function public.lt_refuse_old()', t);
    execute format('create trigger lt_stamp before insert or update on public.%I
      for each row execute function public.lt_stamp_lww()', t);
    execute format('alter publication supabase_realtime add table public.%I', t);
  end loop;
end;
$$;

-- "Start fresh" with two more choices: 'notes' (what he wrote about his partner, no longer together
-- with 'special') and 'progress' (books and games keep their page and hours; the logs still go). An
-- older app that sends 'special' clears only the special days. The same as src/data/sync/fresh.ts.
create or replace function public.lt_start_fresh(also text[] default '{}')
returns table (table_name text, since timestamptz)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  at timestamptz;
  t text;
  gone text[] := array['habit_days', 'tasks', 'task_steps', 'brain_dump', 'focus_sessions', 'reading_logs',
    'game_sessions', 'ledger', 'inventory', 'redemptions', 'achievements', 'plans', 'secrets',
    'day_facts', 'slips', 'tries'];
  keep boolean := 'progress' = any (also);
begin
  if me is null then
    raise exception 'Not signed in';
  end if;
  if not (also <@ array['settings', 'special', 'notes', 'shelf', 'progress', 'treats']) then
    raise exception 'Unknown choice';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('lt_fresh:' || me::text, 0));
  -- Whole milliseconds: that is all a device can write.
  at := date_trunc('milliseconds', clock_timestamp());

  if 'special' = any (also) then gone := gone || array['special_days']; end if;
  if 'notes' = any (also) then gone := gone || array['partner_notes']; end if;
  if 'shelf' = any (also) then gone := gone || array['books', 'games']; end if;
  if 'treats' = any (also) then gone := gone || array['rewards']; end if;
  foreach t in array gone loop
    execute format('delete from public.%I where user_id = $1', t) using me;
  end loop;

  -- What stays but starts again counts as made now, so its old progress can't come back.
  foreach t in array gone || array['books', 'games'] || case when 'settings' = any (also) then array['profiles'] else array[]::text[] end loop
    insert into public.fresh_starts as f (user_id, table_name, since) values (me, t, at)
      on conflict on constraint fresh_starts_pkey do update set since = excluded.since;
  end loop;
  update public.books b set status = case when keep then b.status else 'want' end,
    current_page = case when keep then b.current_page else 0 end,
    started_at = case when keep then b.started_at end, finished_at = null,
    created_at = at, updated_at = greatest(at, b.updated_at) where b.user_id = me;
  update public.games g set status = case when keep then g.status else 'backlog' end,
    hours_logged = case when keep then g.hours_logged else 0 end, finished_at = null,
    created_at = at, updated_at = greatest(at, g.updated_at) where g.user_id = me;
  insert into public.inventory (id, user_id, freezes_held, freeze_slots, created_at, updated_at) values (me, me, 0, 2, at, at);

  if 'settings' = any (also) then
    -- Back to how it came. The look stays: it is what he sees while he does this.
    update public.profiles p set settings = jsonb_strip_nulls(jsonb_build_object('theme', p.settings -> 'theme')),
      created_at = at, updated_at = greatest(at, p.updated_at + interval '1 millisecond') where p.user_id = me;
  else
    -- What points at a task or an evening that is gone.
    update public.profiles p set settings = p.settings || '{"nowPin": null, "focusPaused": null, "goodnightDay": null, "liveEnded": null}'::jsonb,
      updated_at = greatest(at, p.updated_at + interval '1 millisecond') where p.user_id = me;
  end if;

  return query select f.table_name, f.since from public.fresh_starts f where f.user_id = me;
end;
$$;
revoke all on function public.lt_start_fresh(text[]) from public, anon;
grant execute on function public.lt_start_fresh(text[]) to authenticated;
