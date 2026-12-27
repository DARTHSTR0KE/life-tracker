# Part A: write it down from 1 January, and clear the test data

> **Built (Dec 2026)** in pull request 16: `src/rules/dayFacts.ts`, `slips.ts`, `who.ts`, `src/data/factsRepo.ts`, `slipsRepo.ts`, migration `phase12_record`. The question of § 2 got its new look in part C (`src/app/WhySlipped.tsx`).

Two small things in the look the app has today. No screen changes its place. Has to be installed on phone and laptop before 1 January 2027.

## 1. What is missing for the wrap and for "why things slip"
Most of the wrap can be worked out from what the app already keeps: `tasks.completed_at`, `habit_days`, `reading_logs`, `books`, `games`, `game_sessions` (with #15 also "+30 min" and "+1 h"), `focus_sessions`, `special_days`, `plans`, `ledger`. This is not kept yet:

| What | When it is written | For |
|---|---|---|
| The world of the day | whenever the app or the panel comes to the front, and when he changes the world. The last one of a day counts | The world you lived in most |
| How many push-ups | when push-ups are ticked: the number that is his target at that moment | Push-ups |
| How long the plank was, in seconds | when plank is ticked: the timer's time, or 60 for a plain tick. The longest of the day counts | Longest plank |
| When he went to sleep | the time of "Goodnight". With his permission also the start of the night's sleep from Health Connect, which then wins | Sleep |
| A heart for the day | one tap on Goodnight, "Remember this day" (heart, off at first, can be undone) | One day to remember |
| Why something slipped | § 2 | Why things slip, What got in the way |
| Who goes along | § 3 | Days with Ar |

**Table `day_facts`:** `day date`, `kind text`, `value text`, plus the usual columns. Unique (`user_id`, `day`, `kind`), id from `day` and `kind` (`src/data/sync/ids.ts`), last write wins per row. Kinds: `world` (`vice`, `skyline`, `firstlight`), `pushups` (a number), `plank_s` (a number), `asleep` (an ISO time), `asleep_from` (`goodnight` or `health`), `heart` (`1`, or `0` after an undo). `day` follows the app's own day rules; `asleep` belongs to the evening it ends (01:20 on the 5th belongs to the 4th), like `eveningOf` in `src/rules/myDay.ts`.
- Undo of a tick removes the fact again (`deleted_at`).
- Push-ups get a number in Settings, Habits and steps: "Push-ups a day", 20 at first. It changes no points.
- Sleep from Health Connect: check what the installed version of `@capgo/capacitor-health` can read. Ask for the permission only from a new row in Settings, Habits and steps ("Sleep from my watch"), after one plain sentence, never at the start. Without it "Goodnight" is enough. If it can't be read simply, leave it out and say so.

## 2. Why something slipped
A task **slips** when its day was today or earlier (`leftoverSince` in `src/rules/tasks.ts`) and he moves it to another day, to Someday, or closes the day while it is still open. A task moved on the same day it was planned for a later time that day has not slipped. Calendar events, habits, parked tasks and tasks without a day never slip.

**Where he is asked, in this part:** on Goodnight and on "Still open today" (`/evening`). When he taps Tomorrow, Someday or Pick a day for a task, a row appears under it: "What got in the way?" with six chips and "Skip". One tap and it is gone. Nothing waits for an answer.

| Code | Words |
|---|---|
| `too_big` | It was too big |
| `no_start` | I didn't know where to start |
| `came_up` | Something came up |
| `longer` | It took longer |
| `forgot` | I forgot about it |
| `no_mood` | I didn't feel like it |

If the same task slips a second time, one more row: "What would have made it easier?" `smaller` Smaller steps, `more_time` More time for it, `ask_first` Someone to ask first, or Skip.

**Table `slips`:** `task_id uuid`, `day date` (the day it was meant for), `reason text null`, `easier text null`, `nth int` (the how-manieth time for this task), and how the task was at that moment: `title text`, `list text`, `est_min int`, `had_steps bool`, `plan_time text`, `moved_to text` (a date, `someday`, or null). One row for each time it slips: unique (`user_id`, `task_id`, `day`). It is written when he moves the task, with `reason` null until he taps one. Undo of the move removes the row. A task that is deleted keeps its rows. Slips change no points, no XP and no streak, and nothing about them is ever red.

**Table `tries`** is made now and used in part D: `idea text`, `reason text`, `own_words text null`, `started_on date`, `ends_on date`, `verdict text null` (`keep`, `else`, `stop`), `before int null`, `after int null`.

## 3. Who goes along
New column `who text` on `plans` and on `special_days`: `me`, `both`, `friends`, null = not said. Null is read like this: date day and movie night are `both`; everything else is `both` when the partner's name is in `with_name`, `friends` for the kind `friends`, otherwise `me`. In this part the plan sheet's "who with" (under More) becomes three buttons: Just me, Both of us, Friends. What he typed there before stays. New column `travel_min int null` on `plans`, used in part C.

## 4. Start fresh gets two more choices
`docs/FEATURE-ROUND-2.md` § 9 stays as it is. His test data has to go before the year starts, but not everything he entered. So the page `FreshPage.tsx`, `src/data/sync/fresh.ts` and `lt_start_fresh` learn:

1. **"Keep my hours and pages"** (code `progress`), a switch under "Books and games", on when the page opens. On: `books` keep `status`, `current_page`, `started_at`; `games` keep `status`, `hours_logged`. The play log and the reading log still go, so the new year counts from zero. Off: as today, back to the beginning.
2. **Special days and partner notes become two switches**: "Special days" (`special`) and "Notes about {name}" (`notes`), each off at first. Before, one switch cleared both. An older app that still sends `special` clears only the special days.

Also: `day_facts`, `slips` and `tries` are cleared with everything else he did and get the `lt_a_refuse_old` trigger and the `grant delete`, like the other tables. The page's words say so in plain language ("Tasks, steps, notes and plans…").

The new SQL is a new migration that replaces `lt_start_fresh` with `create or replace`. Additions only. The tests of `supabase/tests/run.sh` and `src/data/fresh.test.ts` get the new cases: hours and page kept, notes cleared without special days, a device that was off, an older app.

**What Rohit wants cleared, so that the page can be checked against it.** He does it himself, once, after installing part A on both devices.

| Goes | Stays |
|---|---|
| All tasks, steps, notes to sort, focus times | All special days: the birthdays, the day they met and the anniversary that came with the app, and the date day on 10 January 2027 |
| Points, XP, streaks, badges, secrets, treats he took | Both games **with their hours** |
| Habit days, play log, reading log | The book **with its page** |
| Plans | Settings, his hours, calendars, treats |
| The notes about his partner | Google Calendar, which is never touched |

With the switches: "Keep my hours and pages" on, "Notes about {name}" on, all others off. **No session runs Start fresh on his account or deletes a row of it, also not with SQL.** A session may read counts (`select count(*)`) to write him a list of what will go and what will stay.

## 5. Done when
- [x] The migrations only add things, and an app from before keeps syncing.
- [x] Opening the app in Skyline and later in First Light leaves one `world` row for the day, `firstlight`, on both devices.
- [x] Ticking and undoing push-ups and plank writes and removes the fact.
- [x] Goodnight at 01:20 on 5 January counts for 4 January.
- [x] Moving an open task to tomorrow asks once, can be skipped, and gives one `slips` row also when done on two devices.
- [x] Start fresh in the tests keeps hours and page, clears the notes, keeps the special days, and nothing old comes back from another device.
- [x] All tests pass as if it were 23:59 on 31 December 2026 and 00:01 on 1 January 2027 (`TEST_NOW`).
- [x] The backup file has the new tables, and an older backup still imports.
