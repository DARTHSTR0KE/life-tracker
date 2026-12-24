# Feature: special days, date days and the couple characters

Updated 18 Dec 2026. Mockups: `design/characters/Date*.dc.html`, `SpecialDaysV.dc.html`;
sprites in `design/characters/sprites.json`; Rohit's dates in `seed/special-days.json`.

## Kinds of day

| Kind | Shape | Default reminders |
| --- | --- | --- |
| Date day | All day, usually a Sunday (movies, brunch, out) | Day before 18:00: finalise the plan and clear the day. Day before 21:00: once more, only if the plan isn't final. On the day 09:00. |
| Movie night | Evening, virtual (on a call) | Day before 20:00: pick a film together. On the day 17:00: share the link. |
| Partner's birthday | Yearly | 7 days before, evening before at 23:30, on the day |
| Partner's family birthdays | Yearly | 3 days before, evening before at 23:30 |
| Anniversary / day we met | Yearly, with year count ("1 year since we made it official") | 7 days before, on the day |
| Friend's birthday | Yearly | Evening before at 23:30, on the day 09:00 |

Every reminder can be changed per day. Quiet hours (22:30–07:30) still apply, with one exception: birthday reminders at 23:30 the evening before, so Rohit can wish at midnight.

## Partner's name

The partner is called **Coony** by default. Settings > Special days has a "Partner's name" row with Edit; the name is used everywhere (titles such as "Coony's birthday", "Date day with Coony", the character's name, notifications). Store it in settings, not in each special day; titles in the seed use `{partner}`.

## Date day flow

1. **Add** (Settings > Special days > Add a day): kind, day, how long (all day), with whom,
   their look (long or short hair, or your own picture, which stays on the device), reminders.
2. **Plan** (the day before): a plan screen with timed stops (brunch, movie with a "tickets
   booked" check, walk, dinner; add or remove stops) and a "Plan's final" button. The 21:00
   nudge only fires if the plan isn't final.
3. **Clear the day**: lists the jobs due that day with "Move all to Monday" (next day). It is
   offered in the day-before notification and on the plan screen. Moving is a normal task edit;
   no points change.
4. **On the day**: Today shows "Date day with [Name], all day", the plan with the next stop
   highlighted, "Jobs moved to Monday", and the couple on screen. Nudges stay quiet all day.

## The couple

On date days and movie nights the main character switches to the couple look: both wear
glasses and his hair is grey (`rio2`/`ash2` with `mia2`/`mias2`/`noor2`). When both are on
screen they play together:

- **Tag** (default): they chase each other along the hero.
- **Tap**: each tap plays the next one, about 2.8 s each: high five (sparkle), popcorn toss,
  selfie (flash), dance. Then back to tag.
- **Tick a habit**: high five. **All four habits**: dance. **Movie night**: two call tiles with
  screen glow and popcorn.
- **Evening**: they stand together, a heart above.

Lines per scene go in `docs/messages.json` (see the mockups for the first set).

## Widgets (mockup: `design/characters/DateWidgets.dc.html`)

- **Date day 4×2**: on the day, "Date day with Coony", the next stop of the plan, the couple high-fiving.
- **Coming up 2×2**: days until the next special day, the couple dancing.
- **Birthday 2×2**: on a birthday, the name and a "Send wishes" button (opens WhatsApp share with a short wish).
These are built with the other widgets in Android (Glance), using pre-rendered frames as in
`docs/FEATURE-PIXEL-CHARACTERS.md`.

## Rules

Special days change no points, streaks or caps. If Rohit wants a rule (for example a free streak
freeze on date days), add it to `docs/RULES.md` first.

## Data

Table `special_days` (Dexie + Supabase, same sync rules as other tables): `id, user_id, kind,
group, date or month/day, since_year, repeat_yearly, all_day, time, title, with_name, film,
reminders (json), plan (json list of stops), plan_final, started_at, created_at, updated_at,
deleted_at`. Seed from `seed/special-days.json` on first run if the table is empty. See
`docs/DATA-MODEL.md`. (The planned `look` and `custom_image_ref` columns were dropped: the v2
characters fix the partner per theme, Mia, Noor, Zara and Rose.)

## Built so far

- Phase 4: reminder plumbing in `src/rules/notify.ts`: `planReminders` (yearly and one-off days, `DEFAULT_REMINDERS` per kind, "only if the plan isn't final", the 23:30 birthday-eve quiet-hours exception), `remindersFromSeed` (reads `seed/special-days.json`'s reminder format) and `occurrences`. `src/app/NativeBridge.tsx` already passes a special-days list (empty until Phase 7 adds the table) into the phone's notification schedule.

- Phase 7 (Dec 2026): the table, sync and seed import (`src/data/specialDaysRepo.ts`); Settings → Special days (list by month from today, partner's name, add/edit/delete with Undo, a quick "+" on Today); the plan screen (`/special/:id/plan`: timed stops, tickets booked, add/remove stops, Plan's final, clear the day with Undo); Today's date-day home and movie-night card; the couple on Today, the desktop panel and three widgets (Date day 4×2, Movie night 2×2 with a live countdown, Days together 2×1); random cute moments; occasion app icons. Rules in `docs/RULES.md` "Special days". Special days give no points.
- Phase 7 fix: the Movie night widget was removed (Date day and Days together stay). Today gained a **Next date day** row (the day and "In N days", or "Add next date day" suggesting the next Sunday) and **Plans** for trips and events (`plans` table, `/plans` with a day list and month view, special days shown in the month, "Also add to my phone's calendar"). Plans give no points.

## Done when

- [x] Rohit's 20 days from the seed show in the list, in date order from today, yearly ones repeating.
- [x] Date day: day-before reminders fire at 18:00 (and 21:00 if not final); "Clear the day" moves that day's jobs.
- [x] The plan screen saves stops and "Plan's final" stops the 21:00 nudge.
- [x] Movie nights can be added with their own reminders.
- [x] On the day, the couple shows on Today, widgets and the panel; taps cycle the four scenes.
- [x] Reduce motion: still frames, no hearts, flashes or chases.
