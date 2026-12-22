-- Phase 7: special days (birthdays, anniversaries, date days, movie nights).
-- Same shape and sync rules as the other tables: own rows only (RLS), last write wins by
-- updated_at, server_at stamped by the server for pulls, soft deletes, realtime.
-- Special days change no points, streaks or caps (docs/FEATURE-SPECIAL-DAYS.md).

create table public.special_days (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('date_day', 'movie_night', 'birthday', 'anniversary', 'other')),
  "group" text check ("group" in ('partner', 'family', 'friend', 'anniversary')),
  -- A one-off date, or month + day for yearly ones.
  date date,
  month smallint check (month between 1 and 12),
  day smallint check (day between 1 and 31),
  since_year smallint,
  repeat_yearly boolean not null default false,
  all_day boolean not null default true,
  -- "HH:MM" India time (movie nights).
  time text,
  title text not null,
  with_name text,
  film text,
  -- [{ daysBefore, time, onlyIfPlanNotFinal?, note? }] or null for the kind's defaults.
  reminders jsonb,
  -- [{ id, time, title, place, tickets? }]
  plan jsonb not null default '[]'::jsonb,
  plan_final boolean not null default false,
  -- When "Start movie night" was pressed (reminders pause for 3 hours on every device).
  started_at timestamptz,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp()
);

alter table public.special_days enable row level security;
create policy "own rows" on public.special_days for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.special_days from anon;
grant select, insert, update on public.special_days to authenticated;
create index special_days_user_server_at on public.special_days (user_id, server_at);
create trigger lt_stamp before insert or update on public.special_days
  for each row execute function public.lt_stamp_lww();
alter publication supabase_realtime add table public.special_days;
