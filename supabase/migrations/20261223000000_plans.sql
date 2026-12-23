-- Plans: trips and events on one or more days ("Goa trip 22–24 Mar", "Concert 7:30 pm").
-- Same shape and sync rules as the other tables: own rows only (RLS), last write wins by
-- updated_at, server_at stamped by the server for pulls, soft deletes, realtime. No points.

create table public.plans (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  start_date date not null,
  end_date date,
  -- "HH:MM" India time, or null for all day.
  time text,
  place text,
  created_at timestamptz not null, updated_at timestamptz not null, deleted_at timestamptz,
  server_at timestamptz not null default clock_timestamp(),
  check (end_date is null or end_date >= start_date)
);

alter table public.plans enable row level security;
create policy "own rows" on public.plans for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.plans from anon;
grant select, insert, update on public.plans to authenticated;
create index plans_user_server_at on public.plans (user_id, server_at);
create trigger lt_stamp before insert or update on public.plans
  for each row execute function public.lt_stamp_lww();
alter publication supabase_realtime add table public.plans;
