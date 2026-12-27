-- Phase 12, part C: plans for one, two or friends (docs/FEATURE-NEW-LOOK.md § 7). Only new columns.

-- What happens on a plan, stop by stop, like the plan of a date day: [{id, time, title, place, tickets, done}].
alter table public.plans add column stops jsonb;
-- Tickets booked; null: not asked.
alter table public.plans add column tickets boolean;
-- Minutes on the way to the first stop of a date day or a movie night.
alter table public.special_days add column travel_min int;
