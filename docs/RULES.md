# Rules: points, XP, streaks, achievements

All numbers here are the single source of truth. Implement them as pure functions in `src/rules/` with Vitest tests. Every number should live in one config object (`src/rules/config.ts`) so it can be tuned later.

## Currencies
- **XP** — never spent. Drives level: `level = floor(XP / 1,000) + 1`. You start at Level 1; Level 2 at 1,000 XP, Level 3 at 2,000, then +1,000 per level (flat curve).
- **Points** (theme names: "pts" / "cash" in Vice Nights, "credits / CR" in First Light) — spendable in the Shop.
- Every award writes one `ledger` row: `{ id (uuid, client-generated), ts, kind, xp_delta, pts_delta, ref_type, ref_id, note }`. Balances are sums of the ledger. Awards are idempotent: the same `(kind, ref_type, ref_id, day)` is never awarded twice.
- Double-XP hour (Shop power-up): XP from any award during the 60 minutes after activation is ×2. Points unchanged.

## The day
- Time zone Asia/Kolkata. **The day starts at 00:00 (midnight)**, the same day Samsung Health counts. A later start (up to 06:00, so late nights count as the previous day) can be chosen in Settings. Steps are always counted from midnight of the day's date, whatever the setting.

## Daily habits
| Habit | Target | Source | XP | Points |
|---|---|---|---|---|
| Walk | ≥ 10,000 steps | Health Connect (Samsung Health via Galaxy Watch); manual entry as fallback | 50 | 50 |
| Push-ups | daily set (tick) | manual tick | 30 | 30 |
| Plank | 1 minute (tick or built-in 60 s timer) | manual | 30 | 30 |
| Read | ≥ 10 pages (minimum, not a cap) | pages logged on the current book | 30 | 30 |

- **Extra reading:** each page above 10 in a day gives +3 XP and +2 points. Cap the extra at 50 pages/day (typo guard).
- Targets are editable in Settings; rewards stay the same.
- **Undo:** a habit tick can be undone any time before that day's rollover. Undo never deletes ledger rows; it writes a reversing row (same amounts, negated). Right after each tick an Undo button shows for a few seconds. Lowering steps or pages reverses the awards that no longer apply (including the full-day bonus) the same way. Streak milestones and badges already unlocked are never taken back.

## Streak
- **Done day:** at least **3 of 4** habits complete → streak +1.
- **Full day:** all **4 of 4** → also +50 points and +50 XP ("full day bonus").
- **Missed day** (fewer than 3) at day rollover:
  - If a **streak freeze** is held → one is consumed automatically; streak is kept (does not increase). Show it neutrally: "Freeze used — streak safe."
  - Else the streak breaks to 0. For 24 hours after rollover the user may buy a **streak repair** to restore it.
- Freezes held: max 2 (3 after the 50-day milestone).

## Tasks (work and personal)
- Two lists: **Work** and **Personal**. Every task must be put in one of four boxes when created:
  | Box | Meaning | Vice Nights name | First Light name | XP / Points on completion |
  |---|---|---|---|---|
  | Q1 | important & urgent | Do first | Priority | 40 / 40 |
  | Q2 | important, not urgent | Plan it | Strategy | 30 / 30 |
  | Q3 | urgent, not important | Quick hit | Delegate | 15 / 15 |
  | Q4 | neither | Park it | Cold storage | 5 / 5 |
- **Cap: 5 open tasks per box per list.** Adding a 6th shows a gentle prompt: finish one, move one to another box, or park one. Never block the brain dump.
- Subtask steps: +5 XP each when ticked (no points).
- **Clean desk (work):** when every Work task due today or earlier (not in Q4) is done, +100 points and +50 XP, once per day.
- **Clear home (personal):** same rule for Personal, +50 points and +25 XP, once per day.
- Overdue tasks are never penalised. They simply stay at the top of their box.
- Estimate chips: 5 / 15 / 30 / 45 / 60+ minutes. Actual minutes come from focus timer sessions; show the estimate vs actual ratio in Settings over the last 30 tasks (time-blindness feedback).

## Books
- Finishing a book: +500 points, +500 XP. (Pages are already rewarded through the reading habit.)

## Games
- Finishing a game: points = hours-to-beat × 40, rounded to the nearest 50, minimum 300, maximum 2,500. XP = same number.
  - Hours-to-beat = HowLongToBeat "main story" hours if found, otherwise the user's own estimate.
- Logging play sessions gives no points (avoid rewarding more gaming); it only fills the progress bar.
  - +30 min / +1 h add to hours logged (with Undo). The session timer adds its minutes when stopped; a forgotten timer counts at most 6 hours. One timer at a time: starting it on another game stops the first.
  - A session is **late** (for Night owl reformed) when it was still going after 00:00: started between 00:00 and 05:00 (counts for the evening before), or started before midnight and ended after it.
- **Bedtime nudge:** at 23:30, if a game session timer is running or today's habits are below 3 of 4, send one gentle notification.

## Shop
| Item | Cost | Effect |
|---|---|---|
| Streak freeze | 300 | +1 freeze held (max 2, or 3 after day 50) |
| Streak repair | 800 | restores a streak broken in the last 24 h |
| Double-XP hour | 250 | ×2 XP for 60 minutes |
| Good food order (default reward) | 600 | logged redemption; the user orders the food |
| New game (default reward) | 4,000 | logged redemption |
- Users can add, edit and remove their own rewards (name + cost).
- "Treat budget" display: ₹ = points × 0.5 (configurable).

## Achievements
Award once; each writes a ledger row and shows a full-screen moment (skippable, respects Reduce motion).

### Streak milestones
| Days | 7 | 14 | 30 | 50 | 75 | 100 | 200 | 365 |
|---|---|---|---|---|---|---|---|---|
| Points | 100 | 200 | 500 | 1,000 | 1,500 | 2,500 | 5,000 | 10,000 |
- Day 50 also unlocks the third freeze slot.

### Badges
| Code | Name (Vice / First Light) | Condition | Points |
|---|---|---|---|
| comeback | Comeback kid / Back in the field | first done day right after a broken (not frozen) day | 200 |
| first_book | First chapter / First file closed | finish 1 book | 100 |
| bookworm | Bookworm / Well read | finish 10 books | 1,000 |
| million_steps | Million-step club / Long walk home | 1,000,000 lifetime steps | 2,000 |
| game_finisher | Garage full / Ops veteran | finish 5 games | 1,000 |
| clean_desk_20 | Clean desk ×20 | 20 clean-desk days | 800 |
| do_first_100 | Crusher / Priority closer | complete 100 Q1 tasks | 1,500 |
| early_bird | Early bird / First light | all 4 habits done before 12:00 on 10 days | 500 |
| night_owl_reformed (hidden) | Night owl reformed / Radio silence | 7 days in a row with no game session after 00:00 | 700 |
| full_week (hidden) | Perfect week / Clean sweep | 7 full days (4/4) in a row | 700 |
- Hidden badges show as "Secret job · ???" / "CLASSIFIED" until earned.

## Character moments (which line set to show)
`morning` (first open of the day), `nudge` (a task or habit pending, at most every 90 min, never in quiet hours), `win` (task/habit done), `full_day`, `miss` (after a missed or frozen day — kind, never blaming), `late` (after 22:30), `comeback`. Lines are in `docs/messages.json`.

## App icon (docs/FEATURE-APP-ICONS.md, Phase 6)
The pick is a pure function, `iconFor` in `src/rules/appIcon.ts` (date, settings, special days, streak → icon id `{style}-{theme}`).
- **Follow my theme** (default): the chosen everyday style (ring, character, monogram) in the current theme. **Keep one**: that icon. **Surprise me daily**: from the ticked icons (default: all 12 everyday icons), the same on every device, never the same two days running.
- **Occasion icons** (default on) win for that day, in the current theme's colours (or the kept icon's theme), in this order: date day (couple or heart, your choice), movie night from 17:00, partner's birthday, a friend's birthday, anniversaries (17 May, 18 Oct), the day a streak reaches 100, 200 or 365, and each festival only if ticked: Diwali and Holi from the table in `appIcon.ts` (2026–2030; add a year when it runs out; Holi shows on both Holika Dahan and Rangwali Holi, since sources differ by a day), Christmas 24–25 Dec, New Year 31 Dec–1 Jan (the icon shows the year it welcomes, drawn for 2027–2031 in `NEW_YEAR_YEARS`; add years when it runs out). The next day it goes back.
- Date day, movie night and birthdays come from Special days (Phase 7); until then only anniversaries, streak milestones and ticked festivals bring occasion icons.
- Android switches at most once a day, only while the app is closed; switching to an occasion icon (movie night at 17:00) may be the day's second switch.
