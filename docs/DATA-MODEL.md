# Data model and sync

## Approach
- **Local-first.** The app reads and writes Dexie (IndexedDB) tables instantly. A sync engine (`src/data/sync/`) pushes an outbox to Supabase and pulls remote changes (Realtime subscription + pull on open, resume, back online and every minute).
- **Single user**, but every table has `user_id` and Row Level Security so only the signed-in user can see their rows.
- **Outbox:** every local write to a synced table marks the row `_dirty = 1` (indexed, device only, never sent). Push sends dirty rows and clears the flag only if the row did not change meanwhile. Rows written by sync itself are never marked, so nothing echoes back. Works offline: dirty rows simply wait.
- **Pull cursor:** the server stamps `server_at` on every accepted write; each device pulls `server_at > cursor` per table (with a 60 s overlap), so device clocks never decide what is fetched.
- **Conflict rule:** last write wins by `updated_at` (client clock, UTC) — the server skips an older update, and pulls apply the same rule. A settings change always counts as later than what it replaces, even if this device's clock is behind.
- **First sync of a device** (no `synced:<user>` mark in `meta`): pull first, and the saved online settings win, theme included. What a new install set up by itself never replaces them. The theme is saved only when you pick one (`src/data/theme.ts`).
- **Habit days merge field by field.** `habit_days.field_at` holds when each habit (`steps`, `pushups_done`, `plank_done`, `pages_read`) last changed. On a conflict each habit takes the value with the later change: a tick on either device counts, and an untick only wins if it is the later change to that same habit. A settled day (`done`/`full`/`frozen`/`missed`/`repaired`) never goes back to `open`; between two settled states the later write wins. Same logic in `src/data/sync/merge.ts` and the `lt_habit_merge` trigger.
- **Ledger** is append-only and never conflicts: insert-ignore on its key (`user_id, kind, ref_type, ref_id, day`), so the same award reached on two devices counts once. Achievements likewise (one per `code`).
- **Stable ids** for rows that must be the same on every device (`src/data/sync/ids.ts`): habit days from the date, ledger rows from their key, achievements from the code, reading logs from day + book, the two default rewards from their name. `profiles` and `inventory` are `'me'` locally and the user's id on the server.
- **Fresh-device defaults** (settings, empty inventory, default rewards) are stamped `updated_at = 1970-01-01`, so signing in on a new device never overwrites real data.
- Soft delete with `deleted_at` so deletes sync.
- Auth: Supabase email + password (the user is created in the Supabase dashboard with Auto Confirm, so no emails are needed); email one-time code as a fallback. No sign-up in the app. Signing out keeps the data on the device; it just stops syncing.
- Export / import (Settings > Account): one JSON file of every synced table; import merges with the same rules (never doubles points) and queues the rows for push.
- Local schema: `src/data/db.ts`, version 7. Each version upgrades the ones before it, and backups from any older version still import. A stored theme that no longer exists (`frontier`) opens as `vice` (`toTheme`), wherever it comes from.
- New columns have defaults, so a device still on an older version of the app can go on syncing.

## Tables (Postgres, all with `id uuid primary key`, `user_id uuid not null references auth.users`, `created_at`, `updated_at`, `deleted_at`, `server_at` (set by the server))
Migration: `supabase/migrations/20261218000000_phase2_sync.sql` (applied with the Supabase connector). `sort_order` columns are `double precision`. `profiles` and `inventory` use `id = user_id`.

| Table | Key columns |
|---|---|
| `profiles` | `user_id` (pk), `settings jsonb` (theme, quiet hours, work hours, rollover time, nudge style, targets, reduce motion, sounds, treat factor, year book goal, `partnerName` (default "Coony"), `nowPin` `{taskId, at}` or null: the task you pinned as NOW on the panel and Today, `appIcon` `{followTheme, specialDays}`, `calendar` `{show, newPlans, scene, hideTitles}`) |
| `habit_days` | `day date` (unique per user), `steps int`, `steps_source text` ('health_connect' \| 'manual'), `steps_synced_at timestamptz`, `pushups_done bool`, `plank_done bool`, `pages_read int`, `status text` ('open' \| 'done' \| 'full' \| 'frozen' \| 'missed' \| 'repaired'), `field_at jsonb` (per-habit change time, for the field-by-field merge) |
| `tasks` | `list text` ('work' \| 'personal'), `quadrant smallint` (1–4), `title text`, `estimate_min int`, `due_date date`, `status text` ('open' \| 'done' \| 'parked'), `sort_order real`, `completed_at timestamptz`, `actual_min int`, `plan_day date` and `plan_time text` ('HH:MM'): its place on that day's route. `calendar_event text` and `calendar_event_at text`: the calendar event it was made from ("Make it a task") and when that was as last seen; migration `20261227000000_phase11_event_task.sql`, local Dexie schema v10 |
| `task_steps` | `task_id uuid`, `title text`, `done bool`, `sort_order real`, `est_min int null` (optional rough time per step: 2/5/10/15/25; added in Phase 1b, local Dexie schema v2) |
| `brain_dump` | `text text`, `sorted_at timestamptz` (null = unsorted) |
| `focus_sessions` | `task_id uuid null`, `started_at`, `planned_min int` (+10 min adds 10), `actual_min int` (set on stop: wall time, at most 30 min past the planned end; null while running), `completed bool`. These are the time tracking: time per task / day / week is summed from them (`src/rules/time.ts`, a session counts on the app day it started) |
| `books` | `title`, `author`, `isbn`, `ol_key`, `cover_url`, `pages_total int`, `status` ('want' \| 'reading' \| 'finished'), `current_page int`, `started_at`, `finished_at` |
| `reading_logs` | `book_id`, `day date`, `pages int` |
| `games` | `igdb_id int`, `title`, `cover_url`, `platform text` default 'PS5', `hltb_main_hours numeric`, `est_hours numeric`, `status` ('backlog' \| 'playing' \| 'finished'; up to 3 'playing'), `hours_logged numeric`, `finished_at` |
| `game_sessions` | `game_id`, `started_at`, `ended_at`, `minutes int`. Timed sessions, and "Add time" sessions (started 12:00 IST on the chosen day; editing or deleting one moves `hours_logged` by the difference) |
| `ledger` | `ts timestamptz`, `kind text`, `xp_delta int`, `pts_delta int`, `ref_type text`, `ref_id text`, `day date`, `note text`; unique (`user_id`, `kind`, `ref_type`, `ref_id`, `day`) |
| `inventory` | `freezes_held int`, `freeze_slots int`, `double_xp_until timestamptz` (one row per user) |
| `rewards` | `name`, `cost int`, `active bool`, `sort_order real` |
| `redemptions` | `reward_id`, `cost int`, `claimed_at` |
| `achievements` | `code text`, `unlocked_at`; unique (`user_id`, `code`) |
| `partner_notes` | `category text` ('likes' \| 'loves' \| 'enjoys' \| 'gifts' \| 'notes' \| 'ideas'), `text text`. Phase 4b; migration `20261221000000_phase4b_partner_notes.sql`; local Dexie schema v4 |
| `special_days` | `kind text` ('date_day' \| 'movie_night' \| 'birthday' \| 'anniversary' \| 'other'), `group text` ('partner' \| 'family' \| 'friend' \| 'anniversary', null), `date date` (one-off) or `month`/`day` smallint (yearly), `since_year int`, `repeat_yearly bool`, `all_day bool`, `time text` (movie night start, 'HH:MM'), `title text` (`{partner}` is filled from Settings), `with_name text`, `film text`, `reminders jsonb` (null = the kind's defaults), `plan jsonb` (stops `{id, time, title, place, tickets}`), `plan_final bool`, `started_at timestamptz` (it is happening now), `apart bool` (movie night in two places). Phase 7; migration `20261222000000_phase7_special_days.sql`; local Dexie schema v5. Seeded on first run from `seed/special-days.json` with stable ids (seed timestamps, so real edits win) |
| `plans` | `title text`, `start_date date`, `end_date date` (null = one day), `time text` ('HH:MM', null = all day), `end_time text`, `place text`, `kind text` (`src/rules/planKinds.ts`; null = an older plan, read as 'other'), `going_by text`, `leave_at text`, `with_name text` (`{partner}` is filled from Settings), `repeat_weekly bool`, `bag jsonb` (null = no list, else `[{id, title, done}]`), `left_at timestamptz` ("On my way"), `calendar text` (which calendar it goes to; 'default' = the phone picks) and `calendar_event text` (the event the phone made; `from:…` = made from a calendar event). No points. Migrations `20261223000000_plans.sql` and `20261225000000_phase9_plans.sql`; local Dexie schema v6 and v8 |
| `calendar_events` | `id text`, `calendar`, `calendar_name`, `colour`, `title`, `starts_at`, `ends_at`, `all_day bool`, `place`. What the phone read from the calendars he picked, yesterday to 60 days ahead. `link text`: the event's own id that stays when it moves (for one of a series, the one of that day). `calendar_name` can be the calendar's e-mail address when that is its name. Never guests or notes. Key (`user_id`, `id`). Not synced like the rest and really deleted when gone: `src/data/calendarSync.ts`. Migration `20261226000000_phase9_calendar.sql`; local Dexie schema v9 (a copy, not in backups) |
| `calendar_state` | one row per user: `sent_at timestamptz`, `calendars jsonb` (`{key, name, address, colour, where, on, write, work, device, birthdays, was}`; `address` is the calendar's e-mail address, only for his own screens and never in "Report a problem"; `was`: the keys the holidays had when each account's copy was apart). In realtime: when it changes the laptop reads the events again |
| `secrets` | `code text`, `found_at timestamptz`; unique (`user_id`, `code`). The little secrets found, insert-only. Phase 8; migration `20261224000000_phase8_final_look.sql`, which also adds `plan_day`, `plan_time`, `apart` and `'ideas'`; local Dexie schema v7 |

## Row Level Security (every table)
```sql
alter table <t> enable row level security;
create policy "own rows" on <t> for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
```
`anon` has no access; `authenticated` may select, insert and update (no hard deletes, except the phone's own calendar copy). Every table but `calendar_events` is in the `supabase_realtime` publication.

## Storage
- Bucket `characters` (private) — optional upload of the user's character images, path `<user_id>/<theme>/<slot>.png`. The app does not use it.

## Edge Functions
Source in `supabase/functions/`, deployed with the Supabase connector. Both need a signed-in user (JWT checked), so nobody else can spend the Twitch quota.
- `igdb-search` — POST `{ q, platform?: 'ps5' | 'any' }` (PS5 by default); gets a Twitch app token (client credentials, cached), queries IGDB `games` (main games only) with cover and platforms; returns `{ results: [{ igdbId, title, year, coverUrl, platforms }] }`, or `{ error: 'not_configured' }` (503) without the secrets. Secrets: `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET` (Edge Function secrets, entered in the Supabase dashboard).
- `hltb-lookup` — POST `{ q }`; returns `{ hours, title }` (main story, to the nearest half hour) or `{ hours: null, reason }`. HowLongToBeat has no official API: the function reads the search the website uses, and answers `hours: null` on any error, so the app asks for the hours by hand.
- Open Library needs no function: the app calls `search.json` and `api/books?bibkeys=ISBN:…&jscmd=data` directly; covers come from `covers.openlibrary.org`.

## App icon (phone only)
The app sends `AppIcon.setPlan({ entries: [{ fromMs, id }] })` (now, movie night 17:00, tomorrow 00:00), kept in SharedPreferences `lt-appicon`. `AppIconSwitcher` applies it from `MainActivity.onStop` and the 15-minute widget worker, never while the app is in front and at most once a day: the new `<activity-alias>` goes on first, then every other one off, so the app always has an icon. Names only older versions used stay in the manifest, off (`RETIRED` in `scripts/app-icons.mjs`). `src/rules/appIconArt.json` holds a hash of each drawing; a test fails if the pictures are out of date.

## Health Connect steps (Phase 4, device only)
- `habit_days.steps_source = 'health_connect'` and `steps_synced_at` (last successful read) are set by `applyHealthSteps`. A reading never lowers steps; a manual value stays until a reading passes it.
- The background job stores its last reading in the SharedPreferences file `lt-steps` (`steps`, `startMs` = midnight of the day it covers, `readAt`, `rolloverMin`, and `error`/`errorAt` from its last failed run, shown in the Steps check). Phase 7 fix: `steps` is null with `noRecords = true` when Health Connect has no step records today (not a 0). After each background read, `WidgetStore.applySteps` puts the count into the widget snapshot (same day only, never lower) and redraws.

## Google Calendar (phone only)
`android/app/src/main/java/com/lifetracker/app/PhoneCalendars.kt` uses Android's calendar provider; no Google sign-in and no web API. READ_CALENDAR and WRITE_CALENDAR are asked from Settings > Calendar or the first time a plan is to go there, always after a plain sentence. Events the app makes carry its package name and the plan's link (`CUSTOM_APP_PACKAGE`, `CUSTOM_APP_URI`); every change and delete first checks both, so nothing else can be touched. `src/rules/calendarLink.ts` compares the plan, the event and what both were last time (`meta` `calendar:links`) and decides what follows what. The app reads on open, on resume, every 15 minutes, when Android says the calendar changed, and after every plan. The 15-minute widget worker takes events that are gone off the widgets.

## Android widget bridge
- Capacitor plugin `WidgetBridge` (Kotlin, `android/.../widgets/WidgetBridgePlugin.kt`): `saveSnapshot({json})` writes to SharedPreferences `lt-widgets` and redraws every widget; `pendingActions()` returns the taps waiting; `clearActions({ids})`.
- Snapshot JSON (`src/rules/widgets.ts`, `v: 2`; an older one is ignored until the app opens): theme and palette, the habits with text and progress, `days` (today and tomorrow: the tasks to show, or the empty line, so it is right after midnight), the book and the game with their covers, `scene` and `date` (lists of moments from `src/rules/widgetMoments.ts`, up to 30 days ahead; the last one that has begun counts), `since` (what the days together count from), `evening` (the evening reminders of the next seven days: when, that day's open tasks, the ones from before and the closing line).
  - A cover is a local file that `CoverStore` downloads and shrinks to 160 px; until then the drawn cover shows.
  - `WidgetModel.kt` reads it without any Android code and is tested on the same snapshots the app writes (`widgets.fixtures.test.ts`; `UPDATE_WIDGET_FIXTURES=1` writes them again).
- Widget buttons queue a pending action (`{ id, type: 'habit_done' | 'task_done', target, day, ts }`) and update the snapshot optimistically. The app applies them on open/resume through the repositories (`src/data/widgetActions.ts`: `updateToday`, `completeTask`; `timer_stop` from widgets before Phase 8 still works), so the ledger stays the only way points change; each id is applied once, a tick from another day is dropped.

## The watch (phone and watch only)
- The snapshot has a `watch` part (`src/rules/watch.ts`): theme, `days` (today and tomorrow, each with the timed plans: id, title, `at`, `doneAt`, `until`, `route`), `faces` (which kind of face from when, 30 days ahead), `road` and `words`. `settings.liveEnded` remembers a date or film that was ended by hand, so it doesn't start again from its planned time.
- Phone: `android/app/.../watch/WatchLink.kt` puts it in the DataItem `/plans` when a snapshot is saved, after a tick on a widget and every 15 minutes, and sends the faces the watch lacks over a channel `/face/<name>/<hash>` (token, size, APK). The same plans twice are not a change, so nothing is sent. Everything there may fail without the rest noticing.
- Watch: `android/wear` keeps the last plans and at most two faces, puts the right one on (Watch Face Push), sets one exact alarm for the next change (or for another try after 2, 4, 8 minutes and so on, when Wear OS got stuck in a change), and answers `/watch-state` (which face, is it showing, which faces it has). Two data sources feed the face with everything that changes until the end of tomorrow: `NextPlanSource` and `DotsSource`. A tap on the plan goes to a receiver (`OpenOnPhone`), because Wear OS blocks a watch face from opening a screen of another app.
- `android/watch-shared/src/.../WatchModel.kt` is compiled into both apps: what is next, the dots, the angles, which face when. No Android code in it; tested on the JSON the app really writes (`src/rules/watch.fixtures.test.ts`).
- Nothing about the watch is stored in Supabase.
