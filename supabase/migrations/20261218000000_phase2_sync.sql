-- Phase 2: cloud sync. Tables mirror the local Dexie tables (docs/DATA-MODEL.md).
-- Every row belongs to one user (RLS "own rows"). Sync rules live in the triggers below:
--   * server_at is set by the server on every write; clients pull by it (never by device clocks).
--   * Last write wins by updated_at (client clock): an older update is skipped.
--   * habit_days merge field by field using field_at (a tick on either device counts;
--     an untick only wins if it is the later change to that habit).
--   * ledger and achievements are insert-only; a duplicate key is ignored, never an error.

-- ---------- shared trigger functions ----------

create or replace function public.lt_stamp_lww()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return null; -- older write: keep the newer row
  end if;
  new.server_at := clock_timestamp();
  return new;
end;
$$;

create or replace function public.lt_habit_merge()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  f text;
  old_at text;
  new_at text;
  merged jsonb;
begin
  if tg_op = 'INSERT' then
    new.field_at := coalesce(new.field_at, '{}'::jsonb);
    new.server_at := clock_timestamp();
    return new;
  end if;

  merged := coalesce(old.field_at, '{}'::jsonb) || coalesce(new.field_at, '{}'::jsonb);
  foreach f in array array['steps', 'pushups_done', 'plank_done', 'pages_read'] loop
    old_at := coalesce(old.field_at ->> f, '');
    new_at := coalesce(new.field_at ->> f, '');
    if old_at collate "C" > new_at collate "C" then
      -- the stored value is the later change to this habit: keep it
      merged := jsonb_set(merged, array[f], to_jsonb(old_at));
      if f = 'steps' then
        new.steps := old.steps;
        new.steps_source := old.steps_source;
        new.steps_synced_at := old.steps_synced_at;
      elsif f = 'pushups_done' then
        new.pushups_done := old.pushups_done;
      elsif f = 'plank_done' then
        new.plank_done := old.plank_done;
      else
        new.pages_read := old.pages_read;
      end if;
    end if;
  end loop;
  new.field_at := merged;

  -- A settled day never goes back to open; between two settled states the later write wins.
  if new.status = 'open' and old.status <> 'open' then
    new.status := old.status;
  elsif old.status <> 'open' and new.updated_at < old.updated_at then
    new.status := old.status;
  end if;

  new.created_at := least(old.created_at, new.created_at);
  new.updated_at := greatest(old.updated_at, new.updated_at);
  new.deleted_at := case when new.updated_at = old.updated_at then old.deleted_at else new.deleted_at end;
  new.server_at := clock_timestamp();
  return new;
end;
$$;

-- ---------- tables ----------

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  user_id uuid not null unique default auth.uid() references auth.users on delete cascade,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp(),
  check (id = user_id)
);

create table public.habit_days (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  day date not null,
  steps int not null default 0,
  steps_source text not null default 'manual',
  steps_synced_at timestamptz,
  pushups_done boolean not null default false,
  plank_done boolean not null default false,
  pages_read int not null default 0,
  status text not null default 'open',
  field_at jsonb not null default '{}'::jsonb,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp(),
  unique (user_id, day)
);

create table public.tasks (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  list text not null,
  quadrant smallint not null check (quadrant between 1 and 4),
  title text not null,
  estimate_min int,
  due_date date,
  status text not null,
  sort_order double precision not null default 0,
  completed_at timestamptz,
  actual_min int,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp()
);

create table public.task_steps (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  task_id uuid not null,
  title text not null,
  done boolean not null default false,
  sort_order double precision not null default 0,
  est_min int,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp()
);

create table public.brain_dump (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  text text not null,
  sorted_at timestamptz,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp()
);

create table public.focus_sessions (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  task_id uuid,
  started_at timestamptz not null,
  planned_min int not null,
  actual_min int,
  completed boolean not null default false,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp()
);

create table public.books (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  author text,
  isbn text,
  ol_key text,
  cover_url text,
  pages_total int,
  status text not null,
  current_page int not null default 0,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp()
);

create table public.reading_logs (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  book_id uuid,
  day date not null,
  pages int not null default 0,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp()
);

create table public.games (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  igdb_id int,
  title text not null,
  cover_url text,
  platform text not null default 'PS5',
  hltb_main_hours numeric,
  est_hours numeric,
  status text not null,
  hours_logged numeric not null default 0,
  finished_at timestamptz,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp()
);

create table public.game_sessions (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  game_id uuid not null,
  started_at timestamptz not null,
  ended_at timestamptz,
  minutes int,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp()
);

create table public.ledger (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  ts timestamptz not null,
  kind text not null,
  xp_delta int not null default 0,
  pts_delta int not null default 0,
  ref_type text not null,
  ref_id text not null,
  day date not null,
  note text,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp(),
  unique (user_id, kind, ref_type, ref_id, day)
);

create table public.inventory (
  id uuid primary key references auth.users on delete cascade,
  user_id uuid not null unique default auth.uid() references auth.users on delete cascade,
  freezes_held int not null default 0,
  freeze_slots int not null default 2,
  double_xp_until timestamptz,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp(),
  check (id = user_id)
);

create table public.rewards (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  cost int not null,
  active boolean not null default true,
  sort_order double precision not null default 0,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp()
);

create table public.redemptions (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  reward_id uuid not null,
  cost int not null,
  claimed_at timestamptz not null,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp()
);

create table public.achievements (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  code text not null,
  unlocked_at timestamptz not null,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp(),
  unique (user_id, code)
);

-- ---------- insert-only tables: ignore duplicates instead of failing the batch ----------

create or replace function public.lt_ledger_insert_ignore()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.ledger l
    where l.user_id = new.user_id and l.kind = new.kind and l.ref_type = new.ref_type
      and l.ref_id = new.ref_id and l.day = new.day
  ) then
    return null;
  end if;
  new.server_at := clock_timestamp();
  return new;
end;
$$;

create or replace function public.lt_achievement_insert_ignore()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from public.achievements a where a.user_id = new.user_id and a.code = new.code) then
    return null;
  end if;
  new.server_at := clock_timestamp();
  return new;
end;
$$;

create or replace function public.lt_insert_only()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  return null; -- ledger rows and unlocks never change once written
end;
$$;

create trigger lt_ledger_insert before insert on public.ledger
  for each row execute function public.lt_ledger_insert_ignore();
create trigger lt_ledger_update before update on public.ledger
  for each row execute function public.lt_insert_only();
create trigger lt_achievements_insert before insert on public.achievements
  for each row execute function public.lt_achievement_insert_ignore();
create trigger lt_achievements_update before update on public.achievements
  for each row execute function public.lt_insert_only();

create trigger lt_habit_days_merge before insert or update on public.habit_days
  for each row execute function public.lt_habit_merge();

-- ---------- RLS, grants, triggers, indexes, realtime for every table ----------

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'habit_days', 'tasks', 'task_steps', 'brain_dump', 'focus_sessions', 'books',
    'reading_logs', 'games', 'game_sessions', 'ledger', 'inventory', 'rewards', 'redemptions',
    'achievements'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update on public.%I to authenticated', t);
    execute format('create index %I on public.%I (user_id, server_at)', t || '_user_server_at', t);
    if t not in ('ledger', 'achievements', 'habit_days') then
      execute format(
        'create trigger lt_stamp before insert or update on public.%I
           for each row execute function public.lt_stamp_lww()', t);
    end if;
    execute format('alter publication supabase_realtime add table public.%I', t);
  end loop;
end;
$$;
