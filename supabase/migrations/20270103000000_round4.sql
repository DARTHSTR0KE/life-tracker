-- Round 4 (docs/FEATURE-ROUND-4.md, Data). Only adds columns; no row is changed. An older app doesn't
-- know them and leaves them alone. Lunch, meetings and what went to Someday are day_facts.

-- "Keep reminding me": three times, ten minutes apart, when nothing is answered.
alter table public.tasks add column remind_again boolean not null default false;

-- The other two lengths of the look-up, and what he plays for: 'story', 'plus' or 'all'; null: the story.
alter table public.games add column plus_hours numeric(6,1);
alter table public.games add column all_hours numeric(6,1);
alter table public.games add column aim text;

-- How it was, in two taps when it is finished: 'light', 'tense', 'warm', 'sad', 'strange' and 'slow', 'steady', 'fast'.
alter table public.games add column mood text;
alter table public.games add column pace text;
alter table public.books add column mood text;
alter table public.books add column pace text;
