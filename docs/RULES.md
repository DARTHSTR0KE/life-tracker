# Rules: points, streaks, achievements

All numbers here are the single source of truth. Implement them as pure functions in `src/rules/` with Vitest tests. Every number should live in one config object (`src/rules/config.ts`) so it can be tuned later.

## Points: one number
Since round 4 (`docs/FEATURE-ROUND-4.md` § 15) there is only one number. XP is shown nowhere.
- **Points** ("pts" in Vice Nights, "tokens" in Skyline, "CR" in First Light), spent on treats.
- **Level** = all points ever earned, 1,000 for each: `level = floor(earned / 1,000) + 1` (`levels.ts`). Spending never lowers it, Undo does. **The floor:** XP used to be counted apart and doubled at times, so `earned` is the larger of the points earned and the XP in the ledger (`balances` in `ledger.ts`). Nobody's level went down with the update; a fresh start clears that too, because it is only a sum.
- Every award writes one `ledger` row: `{ id (uuid, client-generated), ts, kind, xp_delta, pts_delta, ref_type, ref_id, note }`. New rows write `xp_delta` = `pts_delta` for awards and 0 for spending, so an older app still adds up right. Balances are sums of the ledger. Awards are idempotent: the same `(kind, ref_type, ref_id, day)` is never awarded twice.
- A double-XP hour that still ran at the update came back as its price (250 points), once (`payBackDoubleXp`).

## The day
- Time zone Asia/Kolkata. **The date changes at midnight**, like on the phone, and points, tasks, steps and pages go by it. "My day" (awake 9:00 am to 2:00 am) only says when he is up. **A day is settled** (full, freeze used, streak lost) when he sleeps, or at midnight without My day; until then nothing says that a streak is lost, and a badge never counts a day that is still open. **"Count for yesterday"**: between midnight and his sleep time a tick for push-ups, plank or pages can be for the day that just ended (one tick at a time). It gives that day's points and counts for that day's streak, exactly as if ticked before midnight. Steps have no choice: they are always counted by the calendar date. Ticks from a device that was off arrive later and are still right: that day gets the status they ask for, and a freeze it had used comes back, once. (Until round 2 the start of a day was a setting; `rolloverPast` keeps what was done under it where it was.)

## Daily habits
| Habit | Target | Source | Points |
|---|---|---|---|
| Walk | ≥ 10,000 steps | Health Connect (Samsung Health via Galaxy Watch); manual entry as fallback. "No step records" (nothing written today) is told apart from a real 0 and never counts as a synced read | 50 |
| Push-ups | daily set (tick) | manual tick | 30 |
| Plank | 1 minute (tick or built-in 60 s timer) | manual | 30 |
| Read | ≥ 10 pages (minimum, not a cap) | pages logged on the current book | 30 |

- **Extra reading:** each page above 10 in a day gives +2 points. Cap the extra at 50 pages/day (typo guard).
- Targets are editable in Settings; rewards stay the same.
- **Undo:** a habit tick can be undone any time before that day is settled. Undo never deletes ledger rows; it writes a reversing row (same amounts, negated). Right after each tick an Undo button shows for a few seconds. Lowering steps or pages reverses the awards that no longer apply (including the full-day bonus) the same way. Streak milestones and badges already unlocked are never taken back.

## Streak
- **Done day:** at least **3 of 4** habits complete → streak +1.
- **Full day:** all **4 of 4** → also +50 points ("full day bonus").
- **Missed day** (fewer than 3) when the day is settled:
  - If a **streak freeze** is held → one is consumed automatically; streak is kept (does not increase). Show it neutrally: "Freeze used — streak safe."
  - Else the streak ends. **It comes back** when the very next day is a good one and there was a streak before the missed day: the missed day is marked `repaired`, adds nothing to the count and pays no points. Once in 14 days (`comesBack` in `streak.ts`). Until then it says "Do three of four today and your 12 days are back."
- **Freezes are earned**, one for each week from Monday to Sunday with at least five good days, when its Sunday is settled (`earnsFreeze`). Held: at most 2 (3 after the 50-day milestone). They are not for sale.
- **Rest day** (Settings, none at first): one day of the week. Missed, it neither ends the streak nor adds to it, uses no freeze and needs no repair. Done, it counts like any other day. It holds from the day it was chosen; days before it stay as they were.
- **Start small again** (on at first): after three missed days in a row the targets are half as big, rounded up (10,000 steps → 5,000, 10 pages → 5, push-ups and plank too), until the next done day. A freeze, a repaired day or a rest day is not a missed day and doesn't start the count over. Only days from when it was switched on count (`smallAgainFrom` for whoever never touched it). **Points stay the same:** the habits pay as always, and extra pages still pay from the usual number of pages.

## Tasks (work and personal)
- Two lists: **Work** and **Personal**. Every task must be put in one of four boxes when created:
  | Box | Meaning | On the screen | Points on completion |
  |---|---|---|---|
  | Q1 | important & urgent | Today, starred | 40 |
  | Q2 | important, not urgent | This week | 30 |
  | Q3 | urgent, not important | Today, "Also today" | 15 up to 15 minutes, 25 above |
  | Q4 | neither | Someday | 5 |
- **There is no limit** for a list, a box or a day.
- **The star is his alone.** A new task for today is box 3, however long it is; only his star makes it box 1.
- **Old ones go to Someday by themselves** (`tuck.ts`): five days in From before without a touch, not starred, nothing due, not held, not from the calendar. It happens when the day is settled, writes no slip and changes no points. "3 came here this week" with *Bring them back* for a week (`day_facts`, kind `tucked`).
- **Leftovers ("From before")**: an open task whose day is before today. Its day is `plan_day`, else `due_date`, else, for a task in Today without either, the date it was added (`leftoverSince` in `src/rules/tasks.ts`). They count in none of today's numbers (left, minutes, panel, widgets, watch, reminder) and are in a quiet group with their own number, closed when there are more than 3. "Today" plans one for today and it counts again. Finishing one gives its normal points. Something moved to Today gets today as its day.
- Subtask steps: 5 points each when ticked.
- **Clean desk (work):** when every Work task planned for or due today or earlier (not in Q4; the ones from before too) is done, +100 points, once per day.
- **Clear home (personal):** same rule for Personal, +50 points, once per day.
- Overdue tasks are never penalised. They simply stay at the top of their box.
- Estimate chips: 5 / 15 / 30 / 45 / 60+ minutes. Actual minutes come from focus timer sessions; show the estimate against the actual time in Your week over the last 30 tasks (time-blindness feedback).

## Meetings (`src/rules/meetings.ts`)
- Every event with a time in the calendars he shows is part of his day, unless it is a task or a plan already. All-day events, declined ones and "One hour nobody gets" are not.
- **Two numbers, never one:** "11 to do, 6 meetings"; both done: "All done" (`countWords`; the same in Kotlin, both read `src/rules/count.fixture.json`).
- *I was there* gives **15 points**, once for each event and day (ledger kind `meeting`); taking the tick away takes them back. *Not for me*: gone from today, or each time it comes (undone in Settings, Calendars). Not ticked it goes quietly with its day: never in From before, never a slip.

## When he is done (`src/rules/finish.ts`)
`finishAt` counts what runs, every task for today with and without a time, meetings and lunch in between. A task without a length is 30 minutes, or what his past says. `canWait` names what could go to tomorrow when it is later than *Done with the day by*: never something starred, due today, or that somebody waits for, and one with a time only when nothing else is left.

## Books
- Finishing a book: +500 points. (Pages are already rewarded through the reading habit.)

## Manga, manhwa and comics (`src/rules/comics.ts`, `RULES.comic`)
- A chapter counts as **5 pages** for the reading habit, an issue of a comic as **10**. The limit for extra pages holds. Only +1 and "Read 214" count, for today or with "Count for yesterday" for yesterday; Undo takes back exactly what it gave. Setting a number gives nothing.
- +1 goes to the next whole chapter; half ones (12.5) exist.
- "It has ended, I’m through": 10 points for each chapter read here, at least 50, at most 500, once.
- It is no book: nothing for the year goal, First chapter, Bookworm or the pages of a book. Week and year say "31 chapters" on a line of their own and leave these pages out of the pages of books. In the week a page of a chapter is a minute, a page of a book two.
- Typed in, with a fixed day: one more is out on that weekday, only while he is up to date. Looked up: a higher number of the source counts, a lower one never, and what he set holds until the source has a higher one. Asked at most every 6 hours, 20 at a time.

## Games
- Finishing a game: points = hours-to-beat × 40, rounded to the nearest 50, minimum 300, maximum 2,500.
  - Hours-to-beat = HowLongToBeat "main story" hours if found, otherwise the user's own estimate. Playing it for more than the story (`games.aim`) changes the hours to go and the finish date, not the points.
- Logging play sessions gives no points (avoid rewarding more gaming); it only fills the progress bar.
  - +30 min / +1 h add to hours logged and save a session for today, like Add time (Undo takes both back). They never start or change Night owl reformed. Hours from before this was saved have no day and stay as they are. The session timer adds its minutes when stopped; a forgotten timer counts at most 6 hours. One timer at a time: starting it on another game stops and saves the first.
  - **Up to 3 games Playing at once** (Phase 7 fix). Each has its own total and its own timer button; only one timer runs. A new game starts as Playing while fewer than 3 are; with 3 playing, "Play this now" waits until one moves to Up next or is finished.
  - **Add time** (each game): hours and minutes (up to 12 h) on Today, Yesterday or a picked day. It is saved as a session (anchored at 12:00 pm so it never counts as a late night) and can be edited, deleted or undone. Like timed play it pays nothing, so nothing is paid twice, and it never changes streaks for past days.
  - Hours beyond the hours-to-beat never show as finished: the bar stops at 92% and the line reads "N h played". Only **Finished it** finishes a game.
  - A session is **late** (for Night owl reformed) when it was still going after sleep time ("I sleep" in My day): started between sleep and waking (counts for the evening before), or started before sleep time and ended after it. Until My day is answered, sleep is 12:00 am and waking 5:00 am.
- **Bedtime:** 30 minutes before sleep time (11:30 pm until My day is answered), if a game session timer is running or today's habits are below 3 of 4, one gentle notification.
- **Start fresh:** points, level, streaks, freezes and badges begin again at zero. Nothing is given for days before it, not for steps either; today's steps count in full.
- **Still open today:** at 9:30 pm (he can change it or switch it off), one notification with today's open tasks, the open habits and how many are from before. Nothing of today open: no notification. Not on a date day, during a film or a show, on the way, or while he sleeps. It does not count in the daily limit.

## Treats
| Item | Cost | Effect |
|---|---|---|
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
| Code | Name (Vice Nights / First Light) | Condition | Points |
|---|---|---|---|
| comeback | Comeback kid / Back in the field | first done day right after a broken (not frozen) day | 200 |
| first_book | First chapter / First file closed | finish 1 book | 100 |
| bookworm | Bookworm / Well read | finish 10 books | 1,000 |
| million_steps | Million-step club / Long walk home | 1,000,000 lifetime steps | 2,000 |
| game_finisher | Garage full / Ops veteran | finish 5 games | 1,000 |
| clean_desk_20 | Clean desk ×20 | 20 clean-desk days | 800 |
| do_first_100 | Crusher / Priority closer | complete 100 Q1 tasks | 1,500 |
| early_bird | Early bird / First light | all 4 habits done before 12:00 pm on 10 days | 500 |
| night_owl_reformed (hidden) | Night owl reformed / Radio silence | 7 days in a row with no game session after 12:00 am | 700 |
| full_week (hidden) | Perfect week / Clean sweep | 7 full days (4/4) in a row | 700 |
- Hidden badges show as "Secret job · ???" / "CLASSIFIED" until earned.

## Undo after Done
`reopenTask` in `src/data/tasksRepo.ts`. The task is open again, and the ledger gets reversal rows for what Done gave for the task and for the cleared desk; nothing is deleted. Badges stay. Done again gives the same once more, so after Done, Undo, Done he has exactly what one Done gives. If the points were spent meanwhile it is the same as unticking a habit. The clock that ended with the task stays ended and its minutes count. A task that was deleted gives nothing, wherever its Done was tapped.

## From the watch
What he does there is applied by the same functions as a tap in the app, with the time it happened, once per id. Points come from here, never from the watch. Push-ups add up over the day and tick the habit when they reach his number; "That's five" counts as time on the task and earns nothing. Forgot to stop: after 3 hours of a game, 2 of reading, 2 of a walk or the film's length plus 30 minutes it asks; without an answer until he sleeps it ends at his usual length, and in the morning the phone asks (`FORGOT` in `src/rules/remote.ts`).

## The mentor
`src/rules/mentor.ts`, `mentorDay.ts`; the numbers are in `MENTOR` and `ASK` there. Nothing of it earns or costs points.
- **How much is free:** his hours minus events, lunch (45 min, or as he moved it that day) and breathing space. "Plan at most" 70% of it gets planned (50 to 90).
- **Weight of a task:** due today 40, someone waits 30, due tomorrow 25, waiting costs something 20, he cares about it 15, due within five days 10, moved again and again 5 a day up to 15. Three big things at most, and one sitting of small ones.
- **Real time:** his guess times his own average for finished tasks of that list (at least three, between 1 and 2), otherwise times 1.25.
- **The clock:** 20 minutes (his number). After 60 minutes in a row the first answer is ten minutes off.
- **When it asks:** at the end of a clock; when something held is due; after 60 minutes without anything, at least 45 after the last time. Not in an event or its ten minutes after, not outside work hours, not on a day off, not during something for both. Six times a day at most (his number). The notes on the phone count in the same number. A task with a time doesn't: it rings 10 minutes before and at the time (only at the time when less than 10 minutes were left, at once when its time passed up to 5 minutes ago), and in a meeting or before 9:30 am it waits. "How's it going?" at the end of a clock doesn't count either, only the one after a quiet hour. **Reminders** (`NOTES` in `src/rules/notes.ts`): a meeting 5 minutes before; "Keep reminding me" 3 times more, 10 minutes apart; "+15 min" gives the clock 15 more.

## Why things slip
`src/rules/slips.ts`, `slipWeeks.ts`, `tries.ts`. No points, nothing red.
- An open task moved from its day to a later one, or still open when he closes the day, is a slip: one per task and day. Undo takes it away. Tasks he deleted still count.
- **The first time is only counted.** From the second time the same task slips it asks what got in the way; one question in an evening at most, and none when nothing slipped before. The answers work at once: too big or no first step, it asks for the first small piece next time; it took longer, the next guess is his own time × 1.15; no mood, it starts with ten minutes; someone to ask, a two-minute "Ask … about …".
- Weeks go from Sunday 6:30 pm to Sunday 6:30 pm. The talk is offered with three slips or more in the seven days before.
- "Fewer things slip now" only when the last four weeks are at least a quarter under the four before. With less than three weeks of answers nothing is said.
- An idea runs for a week, one at a time; kept ones stay on. What each changes: `helpsOf`. "Did it help" compares that reason in the seven days before it with the last seven.

## The yearly wrap
`src/rules/year.ts`; every limit is in `RULES.wrap` (`src/rules/config.ts`). The first is 2027, and nothing from before counts. Pictures without enough behind them are left out. The world is the one with the most days, on every device. The name of the year is the first of these that fits: came back 12 times, 3 million steps, 12 books, 40 days out together, 400 tasks, 200 done days, asleep by one on two of three nights, 200 hours of play, 6 ideas tried, otherwise "The one who began".

## App icon
`iconFor` in `src/rules/appIcon.ts`; the pictures and the order are in `docs/DESIGN.md` "App icons". Milestones are streaks of 100, 200 and 365. Diwali and Holi come from the table in `appIcon.ts` (2026 to 2030; add a year when it runs out; Holi shows on both Holika Dahan and Rangwali Holi, since sources differ by a day). The plan the phone follows while the app is closed also uses tomorrow's special days. It switches at most once a day, only while the app is closed; an occasion icon (movie night at 5:00 pm) may be the day's second switch.

## Special days
Pure functions in `src/rules/specialDays.ts` and `src/rules/widgetMoments.ts`.
- **No points.** Special days never write to the ledger and change no streaks, caps or balances. "Clear the day" moves tasks with a normal task edit (due date +1 day), so no points change either.
- **Reminders** (`DEFAULT_REMINDERS` in `src/rules/notify.ts`): date day the day before at 6:00 pm, again at 9:00 pm only if the plan isn't final, on the day 9:00 am; movie night the day before 8:00 pm (pick a film), on the day 5:00 pm; partner's birthday 21 days before ("Any ideas for a present?"), 7 days before, the evening before at 11:30 pm, on the day 8:00 am; friend's birthday the evening before 11:30 pm, on the day 9:00 am; anniversary 7 days before and on the day. Quiet hours hold every reminder except a birthday's 11:30 pm one, so you can wish at midnight.
- **Date days are quiet**: no questions, no notes about work or habits and no bedtime reminder that day; Today hides work. Habits still count.
- **Movie night**: "Start movie night" pauses reminders for 3 hours (`MOVIE_PAUSE_MIN = 180`), except a birthday's 11:30 pm one.
- **Anniversaries** show the years from `since_year` ("1 year since we made it official"). **Days together** count from the "made it official" anniversary (17 May 2026): 224 on 27 Dec 2026.
- **Widgets**: "Next plan" counts down to the next plan, date day, movie night or anniversary, says so on the day, and shows its picture while it is happening.

## Estimate vs actual (Phase 7)
`estimateAccuracy` in `src/rules/time.ts`: the last 30 finished tasks with an estimate and an actual (typed `actual_min`, else timed focus minutes). Shows total planned vs taken, how many came within 25% of the estimate, and one neutral line ("Tasks take about 1.5× your estimate"; within 10% overall: "Your estimates are about right"). No points, no scoring.
