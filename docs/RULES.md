# Rules: points, XP, streaks, achievements

All numbers here are the single source of truth. Implement them as pure functions in `src/rules/` with Vitest tests. Every number should live in one config object (`src/rules/config.ts`) so it can be tuned later.

## Currencies
- **XP** — never spent. Drives level: `level = floor(XP / 1,000) + 1`. You start at Level 1; Level 2 at 1,000 XP, Level 3 at 2,000, then +1,000 per level (flat curve).
- **Points** (theme names: "pts" / "cash" in Vice Nights, "credits / CR" in First Light) — spendable in the Shop.
- Every award writes one `ledger` row: `{ id (uuid, client-generated), ts, kind, xp_delta, pts_delta, ref_type, ref_id, note }`. Balances are sums of the ledger. Awards are idempotent: the same `(kind, ref_type, ref_id, day)` is never awarded twice.
- Double-XP hour (Shop power-up): XP from any award during the 60 minutes after activation is ×2. Points unchanged.

## The day
- Time zone Asia/Kolkata. **The date changes at midnight**, like on the phone, and points, XP, tasks, steps and pages go by it. "My day" (awake 9:00 to 2:00) only says when he is up. **A day is settled** (full, freeze used, streak lost) when he sleeps, or at midnight without My day; until then nothing says that a streak is lost, and a badge never counts a day that is still open. **"Count for yesterday"**: between midnight and his sleep time a tick for push-ups, plank or pages can be for the day that just ended (one tick at a time). It gives that day's points and counts for that day's streak, exactly as if ticked before midnight. Steps have no choice: they are always counted by the calendar date. Ticks from a device that was off arrive later and are still right: that day gets the status they ask for, and a freeze it had used comes back, once. (Until round 2 the start of a day was a setting; `rolloverPast` keeps what was done under it where it was.)

## Daily habits
| Habit | Target | Source | XP | Points |
|---|---|---|---|---|
| Walk | ≥ 10,000 steps | Health Connect (Samsung Health via Galaxy Watch); manual entry as fallback. "No step records" (nothing written today) is told apart from a real 0 and never counts as a synced read | 50 | 50 |
| Push-ups | daily set (tick) | manual tick | 30 | 30 |
| Plank | 1 minute (tick or built-in 60 s timer) | manual | 30 | 30 |
| Read | ≥ 10 pages (minimum, not a cap) | pages logged on the current book | 30 | 30 |

- **Extra reading:** each page above 10 in a day gives +3 XP and +2 points. Cap the extra at 50 pages/day (typo guard).
- Targets are editable in Settings; rewards stay the same.
- **Undo:** a habit tick can be undone any time before that day is settled. Undo never deletes ledger rows; it writes a reversing row (same amounts, negated). Right after each tick an Undo button shows for a few seconds. Lowering steps or pages reverses the awards that no longer apply (including the full-day bonus) the same way. Streak milestones and badges already unlocked are never taken back.

## Streak
- **Done day:** at least **3 of 4** habits complete → streak +1.
- **Full day:** all **4 of 4** → also +50 points and +50 XP ("full day bonus").
- **Missed day** (fewer than 3) when the day is settled:
  - If a **streak freeze** is held → one is consumed automatically; streak is kept (does not increase). Show it neutrally: "Freeze used — streak safe."
  - Else the streak breaks to 0. Until the next day is settled the user may buy a **streak repair** to restore it.
- Freezes held: max 2 (3 after the 50-day milestone).
- **Rest day** (Settings, none at first): one day of the week. Missed, it neither ends the streak nor adds to it, uses no freeze and needs no repair. Done, it counts like any other day. It holds from the day it was chosen; days before it stay as they were.
- **Start small again** (on at first): after three missed days in a row the targets are half as big, rounded up (10,000 steps → 5,000, 10 pages → 5, push-ups and plank too), until the next done day. A freeze, a repaired day or a rest day is not a missed day and doesn't start the count over. Only days from when it was switched on count (`smallAgainFrom` for whoever never touched it). **Points stay the same:** the habits pay as always, and extra pages still pay from the usual number of pages.

## Tasks (work and personal)
- Two lists: **Work** and **Personal**. Every task must be put in one of four boxes when created:
  | Box | Meaning | Vice Nights name | First Light name | XP / Points on completion |
  |---|---|---|---|---|
  | Q1 | important & urgent | Do first | Priority | 40 / 40 |
  | Q2 | important, not urgent | Plan it | Strategy | 30 / 30 |
  | Q3 | urgent, not important | Quick hit | Delegate | 15 / 15 |
  | Q4 | neither | Park it | Cold storage | 5 / 5 |
- **Cap: 7 open tasks per box per list.** Adding an 8th shows a gentle prompt: finish one, move one to another box, or park one. Never block the brain dump. Leftovers take no place.
- **Leftovers ("From before")**: an open task whose day is before today. Its day is `plan_day`, else `due_date`, else, for a task in Today without either, the date it was added (`leftoverSince` in `src/rules/tasks.ts`). They count in none of today's numbers (left, minutes, panel, widgets, watch, reminder) and are in a quiet group with their own number, closed when there are more than 3. "Today" plans one for today and it counts again; if its box is full the usual question is asked. Finishing one gives its normal points. Something moved to Today gets today as its day.
- Subtask steps: +5 XP each when ticked (no points).
- **Clean desk (work):** when every Work task planned for or due today or earlier (not in Q4; the ones from before too) is done, +100 points and +50 XP, once per day.
- **Clear home (personal):** same rule for Personal, +50 points and +25 XP, once per day.
- Overdue tasks are never penalised. They simply stay at the top of their box.
- Estimate chips: 5 / 15 / 30 / 45 / 60+ minutes. Actual minutes come from focus timer sessions; show the estimate vs actual ratio in Settings over the last 30 tasks (time-blindness feedback).

## Books
- Finishing a book: +500 points, +500 XP. (Pages are already rewarded through the reading habit.)

## Games
- Finishing a game: points = hours-to-beat × 40, rounded to the nearest 50, minimum 300, maximum 2,500. XP = same number.
  - Hours-to-beat = HowLongToBeat "main story" hours if found, otherwise the user's own estimate.
- Logging play sessions gives no points (avoid rewarding more gaming); it only fills the progress bar.
  - +30 min / +1 h add to hours logged and save a session for today, like Add time (Undo takes both back). They never start or change Night owl reformed. Hours from before this was saved have no day and stay as they are. The session timer adds its minutes when stopped; a forgotten timer counts at most 6 hours. One timer at a time: starting it on another game stops and saves the first.
  - **Up to 3 games Playing at once** (Phase 7 fix). Each has its own total and its own timer button; only one timer runs. A new game starts as Playing while fewer than 3 are; with 3 playing, "Play this now" waits until one moves to Up next or is finished.
  - **Add time** (each game): hours and minutes (up to 12 h) on Today, Yesterday or a picked day. It is saved as a session (anchored at 12:00 so it never counts as a late night) and can be edited, deleted or undone. Like timed play it pays nothing, so nothing is paid twice, and it never changes streaks for past days.
  - Hours beyond the hours-to-beat never show as finished: the bar stops at 92% and the line reads "N h played". Only **Finished it** finishes a game.
  - A session is **late** (for Night owl reformed) when it was still going after sleep time ("I sleep" in My day): started between sleep and waking (counts for the evening before), or started before sleep time and ended after it. Until My day is answered, sleep is 00:00 and waking 05:00.
- **Bedtime nudge:** 30 minutes before sleep time (23:30 until My day is answered), if a game session timer is running or today's habits are below 3 of 4, send one gentle notification.
- **Start fresh:** points, XP, streaks, freezes and badges begin again at zero. Nothing is given for days before it, not for steps either; today's steps count in full.
- **Still open today:** at 21:30 (he can change it or switch it off), one notification with today's open tasks, the open habits and how many are from before. Nothing of today open: no notification. Not on a date day, during a film or a show, on the way, or while he sleeps. It does not count in the daily limit, and no nudge comes within 90 minutes of it. The bedtime nudge stays.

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
`morning` (first open of the day), `nudge` (a task or habit pending, at most every 90 min, never in quiet hours), `win` (task/habit done), `full_day`, `miss` (after a missed or frozen day — kind, never blaming), `late` (after 22:30), `evening` (the last line of "Still open today"), `comeback`. Lines are in `docs/messages.json`.

## App icon
`iconFor` in `src/rules/appIcon.ts`; the pictures and the order are in `docs/DESIGN.md` "App icons". Milestones are streaks of 100, 200 and 365. Diwali and Holi come from the table in `appIcon.ts` (2026 to 2030; add a year when it runs out; Holi shows on both Holika Dahan and Rangwali Holi, since sources differ by a day). The plan the phone follows while the app is closed also uses tomorrow's special days. It switches at most once a day, only while the app is closed; an occasion icon (movie night at 17:00) may be the day's second switch.

## Special days
Pure functions in `src/rules/specialDays.ts`, `src/rules/cuteMoments.ts` and `src/rules/widgetMoments.ts`.
- **No points.** Special days never write to the ledger and change no streaks, caps or balances. "Clear the day" moves tasks with a normal task edit (due date +1 day), so no points change either.
- **Reminders** (`DEFAULT_REMINDERS` in `src/rules/notify.ts`): date day the day before at 18:00, again at 21:00 only if the plan isn't final, on the day 09:00; movie night the day before 20:00 (pick a film), on the day 17:00; partner's birthday 7 days before, the evening before at 23:30, on the day 08:00; friend's birthday the evening before 23:30, on the day 09:00; anniversary 7 days before and on the day. Quiet hours hold every reminder except a birthday's 23:30 one, so you can wish at midnight.
- **Date days are quiet**: no habit nudges and no bedtime reminder that day; Today hides work (no NOW task). Habits still count.
- **Movie night**: "Start movie night" pauses reminders for 3 hours (`MOVIE_PAUSE_MIN = 180`), except a birthday's 23:30 one.
- **Anniversaries** show the years from `since_year` ("1 year since we made it official"). **Days together** count from the "made it official" anniversary (17 May 2026): 224 on 27 Dec 2026.
- **Cute moments** on Today: only once a partner's name is set and the switch is on; at most one a day, three on date days and movie nights, at stable random times between 10:00 and 21:30 (the same on every device); never in quiet hours, while a reminder card shows, or while a date, a film, a plan or a trip has the scene; about 4 s, tap to skip. Selfie 12:00–17:00, slow dance from 18:00, high five after 3 habits, twirl on date days, flower and peek-a-boo any time.
- **Widgets**: the Date day widget counts down to the next date day, movie night or anniversary, says so on the day, and shows the live scene while it is happening.

## Estimate vs actual (Phase 7)
`estimateAccuracy` in `src/rules/time.ts`: the last 30 finished tasks with an estimate and an actual (typed `actual_min`, else timed focus minutes). Shows total planned vs taken, how many came within 25% of the estimate, and one neutral line ("Tasks take about 1.5× your estimate"; within 10% overall: "Your estimates are about right"). No points, no scoring.
