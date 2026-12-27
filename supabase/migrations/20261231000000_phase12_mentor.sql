-- Phase 12, part C: the mentor (docs/FEATURE-NEW-LOOK.md § 8). Only new columns, all empty.

-- What happens if it waits: 'stuck' (someone waits), 'costs', 'matters' (nobody notices, but he cares), 'nothing'.
alter table public.tasks add column wait text;
alter table public.tasks add column wait_who text;
-- The finish line he chose: 'rough', 'part' or 'send'.
alter table public.tasks add column enough text;
-- "Something came up": when it comes back, and where he was.
alter table public.tasks add column hold_at timestamptz;
alter table public.tasks add column hold_line text;
