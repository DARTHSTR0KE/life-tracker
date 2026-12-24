-- Phase 9, plans and trips. Additions only, all of them empty by default: an app from before this
-- keeps adding and changing plans, and sends back what it doesn't know.

-- 'trip', 'movie', 'show', 'dinner', 'friends', 'gym', 'wedding', 'comic_con', 'other'. Empty: from
-- before kinds existed; the app reads the kind from the title.
alter table public.plans add column kind text;
-- Trips: 'flight', 'train', 'bus', 'car', 'ferry', 'two_wheeler'.
alter table public.plans add column going_by text;
-- "HH:MM" India time: the way back of a trip, or when it ends.
alter table public.plans add column end_time text;
-- "HH:MM": leave home at.
alter table public.plans add column leave_at text;
-- Who with: empty is just me, '{partner}', 'friends' or a name.
alter table public.plans add column with_name text;
-- Gym: every week on this weekday.
alter table public.plans add column repeat_weekly boolean;
-- The bag list: [{ id, title, done }]. Empty: no list.
alter table public.plans add column bag jsonb;
-- "On my way" was tapped.
alter table public.plans add column left_at timestamptz;
-- Which phone calendar it goes to (the app's own short key for it) and the event the app made there.
alter table public.plans add column calendar text;
alter table public.plans add column calendar_event text;
