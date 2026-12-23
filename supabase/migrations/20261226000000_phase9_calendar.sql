-- Phase 9, Google Calendar through the phone. Two new tables, nothing existing changes.
-- The phone reads its own calendars and sends what the laptop needs to show: title, times, place,
-- which calendar. There is no column for guests, notes, links or attachments, on purpose.
-- Rows are really deleted (not soft-deleted) when an event goes or its calendar is switched off.

create table public.calendar_events (
  id uuid not null,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  -- The app's own short key for the calendar, its name ("Personal", "Work") and colour (#rrggbb).
  calendar text not null,
  calendar_name text not null,
  colour text,
  title text not null,
  -- All-day events: midnight UTC of the first day, and of the day after the last.
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,
  place text,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.calendar_events enable row level security;
create policy "own rows" on public.calendar_events for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.calendar_events from anon;
grant select, insert, update, delete on public.calendar_events to authenticated;

-- One row per person: when the phone last sent its events, and which calendars it has
-- ([{ key, name, colour, where, on, write, birthdays }], never an e-mail address).
create table public.calendar_state (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  sent_at timestamptz not null,
  calendars jsonb not null default '[]'
);
alter table public.calendar_state enable row level security;
create policy "own rows" on public.calendar_state for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.calendar_state from anon;
grant select, insert, update, delete on public.calendar_state to authenticated;
-- The laptop hears "the phone sent something" from this row, then reads the events once.
alter publication supabase_realtime add table public.calendar_state;
