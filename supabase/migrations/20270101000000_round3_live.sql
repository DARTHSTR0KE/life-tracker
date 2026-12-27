-- Round 3, part G: the phone hears the laptop while its own app is closed (docs/FEATURE-ROUND-3.md § 12).
-- Additions only: three tables, one function and one trigger. No row is changed. An app from before
-- never looks at any of this and keeps syncing.

-- His phones. Each makes a random key for itself; only its hash is here, so nobody can read the key back.
create table public.devices (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null default 'phone' check (kind in ('phone')),
  -- Where Firebase reaches it. Null: it can't, and the phone looks by itself every 15 minutes.
  token text check (length(token) < 4096),
  key_hash text not null check (key_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default clock_timestamp(),
  seen_at timestamptz not null default clock_timestamp()
);

-- What widgets, reminders and watch need, made by the app that changed something (src/rules/widgets.ts).
-- One row per person, always the newest.
create table public.live (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  -- When it was made, by that device's clock (ms).
  made bigint not null,
  body text not null check (length(body) < 1000000),
  -- The same with "Only my own things" on. The phone takes the one that fits its own switch.
  mine text not null check (length(mine) < 1000000),
  -- For the function `wake`: who asked last, when something urgent was last asked for, and when it last sent.
  asked uuid,
  urgent_at timestamptz,
  woke_at timestamptz
);

-- Answers from a reminder, a widget or the watch while the phone's app was closed. The first app that is
-- open applies them, once.
create table public.answers (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  device uuid,
  -- { type, target, day }: src/data/widgetActions.ts.
  act jsonb not null,
  at timestamptz not null,
  applied_at timestamptz,
  -- Which installation applied it.
  applied_by uuid
);

create index devices_user on public.devices (user_id);
create index answers_user_at on public.answers (user_id, at);

-- Own rows only, as everywhere.
do $$
declare
  t text;
begin
  foreach t in array array['devices', 'live', 'answers'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own rows" on public.%I for all to authenticated
      using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    -- The functions `wake`, `live` and `answer`.
    execute format('grant select, insert, update on public.%I to service_role', t);
  end loop;
end;
$$;
-- An open app hears of an answer straight away. `live` is not in there: only a phone reads it.
alter publication supabase_realtime add table public.answers;

-- Takes everything that waits, for this installation, and gives it back: also what it took within the
-- last day, so nothing is lost when it closes in between (it knows by the id what it has done already).
-- `mine`: answers it holds itself and that may or may not have arrived here. Runs with his own rights.
create or replace function public.lt_take_answers(app uuid, mine jsonb default '[]')
returns setof public.answers
language plpgsql
security invoker
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null or app is null then
    raise exception 'Not signed in';
  end if;
  -- One at a time: two apps that open together must not both get the same one.
  perform pg_advisory_xact_lock(hashtextextended('lt_answers:' || me::text, 0));
  insert into public.answers (id, user_id, act, at)
    select (x ->> 'id')::uuid, me, x -> 'act', to_timestamp((x ->> 'ts')::bigint / 1000.0) from jsonb_array_elements(mine) x
    on conflict (id) do nothing;
  update public.answers a set applied_at = clock_timestamp(), applied_by = app where a.user_id = me and a.applied_at is null;
  delete from public.answers a where a.user_id = me and a.applied_at < clock_timestamp() - interval '60 days';
  return query select * from public.answers a
    where a.user_id = me and a.applied_by = app and a.applied_at > clock_timestamp() - interval '1 day' order by a.at, a.id;
end;
$$;
revoke all on function public.lt_take_answers(uuid, jsonb) from public, anon;
grant execute on function public.lt_take_answers(uuid, jsonb) to authenticated;

-- "Start fresh" clears these two as well: they are copies of what he did. In the same go, so all or nothing.
create or replace function public.lt_fresh_live()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from public.live l where l.user_id = new.user_id;
  delete from public.answers a where a.user_id = new.user_id;
  return null;
end;
$$;
revoke all on function public.lt_fresh_live() from public, anon;
create trigger lt_fresh_live after insert or update on public.fresh_starts
  for each row when (new.table_name = 'tasks') execute function public.lt_fresh_live();
