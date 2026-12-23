-- Round 2 (Phase 11), "Make it a task" on a calendar event. Three new, empty columns; nothing
-- existing changes, and an app from before this keeps working.

-- The event the task was made from: the app's own id for it, the same after the event moves.
alter table public.tasks add column calendar_event text;
-- When that event was, as last seen ("2026-12-23 15:00"). While the task is still there too, it
-- moves with the event; once he gave it another time it stays.
alter table public.tasks add column calendar_event_at text;
-- The same id on the events the phone sends.
alter table public.calendar_events add column link text;

-- calendar_state.calendars may now have each calendar's e-mail address, so that the laptop can
-- show which is which. Only his own account can read the row (see "own rows").
