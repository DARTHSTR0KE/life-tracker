# Data model and sync

## Approach
- **Local-first.** The app reads and writes Dexie (IndexedDB) tables instantly. A sync engine pushes an outbox to Supabase and pulls remote changes (Realtime subscription + pull on app open/resume).
- **Single user**, but every table has `user_id` and Row Level Security so only the signed-in user can see their rows.
- **Conflict rule:** last write wins by `updated_at` (client clock, UTC). The `ledger` is append-only and never conflicts (client-generated UUIDs; insert-ignore on duplicate).
- Soft delete with `deleted_at` so deletes sync.
- Auth: Supabase email one-time code (no password).

## Tables (Postgres, all with `id uuid primary key`, `user_id uuid not null references auth.users`, `created_at`, `updated_at`, `deleted_at`)

| Table | Key columns |
|---|---|
| `profiles` | `user_id` (pk), `settings jsonb` (theme, quiet hours, work hours, rollover time, nudge style, targets, reduce motion, sounds, treat factor, year book goal) |
| `habit_days` | `day date` (unique per user), `steps int`, `steps_source text` ('health_connect' \| 'manual'), `steps_synced_at timestamptz`, `pushups_done bool`, `plank_done bool`, `pages_read int`, `status text` ('open' \| 'done' \| 'full' \| 'frozen' \| 'missed' \| 'repaired') |
| `tasks` | `list text` ('work' \| 'personal'), `quadrant smallint` (1–4), `title text`, `estimate_min int`, `due_date date`, `status text` ('open' \| 'done' \| 'parked'), `sort_order real`, `completed_at timestamptz`, `actual_min int` |
| `task_steps` | `task_id uuid`, `title text`, `done bool`, `sort_order real`, `est_min int null` (optional rough time per step: 2/5/10/15/25; added in Phase 1b, local Dexie schema v2) |
| `brain_dump` | `text text`, `sorted_at timestamptz` (null = unsorted) |
| `focus_sessions` | `task_id uuid null`, `started_at`, `planned_min int`, `actual_min int`, `completed bool` |
| `books` | `title`, `author`, `isbn`, `ol_key`, `cover_url`, `pages_total int`, `status` ('want' \| 'reading' \| 'finished'), `current_page int`, `started_at`, `finished_at` |
| `reading_logs` | `book_id`, `day date`, `pages int` |
| `games` | `igdb_id int`, `title`, `cover_url`, `platform text` default 'PS5', `hltb_main_hours numeric`, `est_hours numeric`, `status` ('backlog' \| 'playing' \| 'finished'), `hours_logged numeric`, `finished_at` |
| `game_sessions` | `game_id`, `started_at`, `ended_at`, `minutes int` |
| `ledger` | `ts timestamptz`, `kind text`, `xp_delta int`, `pts_delta int`, `ref_type text`, `ref_id text`, `day date`, `note text`; unique (`user_id`, `kind`, `ref_type`, `ref_id`, `day`) |
| `inventory` | `freezes_held int`, `freeze_slots int`, `double_xp_until timestamptz` (one row per user) |
| `rewards` | `name`, `cost int`, `active bool`, `sort_order real` |
| `redemptions` | `reward_id`, `cost int`, `claimed_at` |
| `achievements` | `code text`, `unlocked_at`; unique (`user_id`, `code`) |

## Row Level Security (every table)
```sql
alter table <t> enable row level security;
create policy "own rows" on <t> for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

## Storage
- Bucket `characters` (private) — optional upload of the user's character images, path `<user_id>/<theme>/<slot>.png`. Off by default.

## Edge Functions
- `igdb-search` — input `{ q }`; gets a Twitch app token (client credentials, cached), queries IGDB `games` with cover and platforms; returns `[{ igdb_id, title, cover_url, year }]`. Secrets: `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET` (set with `supabase secrets set`).
- `hltb-lookup` — input `{ title }`; returns `{ main_hours | null }`. Unofficial source: always return null on any error.

## Android widget bridge
- Capacitor plugin `WidgetBridge` (Kotlin, in `android/`): `saveSnapshot(json)` writes to SharedPreferences and calls `GlanceAppWidget.updateAll`; `getPendingActions()` returns actions done from widgets; `clearPendingActions()`.
- Snapshot JSON: `{ theme, line, moment, now: { kind, id, title, sub }, streak, points, habitsDone, steps, stepsTarget, timer: { endsAt | null, label }, characterImagePath }`.
- Widget buttons write a pending action (`{ type: 'habit_done' | 'task_done' | 'timer_pause', id, ts }`) and update the snapshot optimistically. The app applies pending actions on next open/resume (through the rules engine, so ledger stays correct).
