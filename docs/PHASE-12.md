# Phase 12: the new look, why things slip, and the yearly wrap

Designed with Rohit in December 2026 and approved page by page. This page says what belongs to it and in which order it is built. The rules are in four documents, the pictures in `design/new-look/`.

| Part | Document | What it is |
|---|---|---|
| A | `FEATURE-RECORD-AND-CLEAR.md` | What has to be written down from 1 January 2027, and two new choices in Start fresh |
| B | `FEATURE-NEW-LOOK.md` | Every screen on phone, laptop, pop-up, watch and widgets in the new look, with moving pictures |
| C | `FEATURE-NEW-LOOK.md` § 7 to 9 | Plans for one, two or friends, the mentor, the planner and the check-ins |
| D | `FEATURE-WHY-THINGS-SLIP.md` | One tap when something slips, five minutes on Sunday, one thing to try |
| E | `FEATURE-YEARLY-WRAP.md` | The story of the year, first on 31 December 2027 |

**Part A comes first and alone**, in its own pull request, in the look the app has today. It has to be on his phone and laptop before 1 January 2027: a day that was not written down can't be shown in the wrap.

Parts B to E are one second pull request, built in that order, with a commit for each step.

## What wins when two things disagree
1. These four documents.
2. The pages in `design/new-look/pages/` and the HTML in `design/new-look/screens/`. Names, times, tasks and numbers in them are samples.
3. The older documents (`SPEC.md`, `RULES.md`, `DESIGN.md`, `DATA-MODEL.md`). What they say about points, XP, streaks, sync, calendars and steps stays true unless a document of this phase says otherwise.

When all of it is built, `SPEC.md`, `DESIGN.md`, `RULES.md`, `DATA-MODEL.md` and `PHASES.md` are brought up to date, and the four documents above get their "Built" notes, like the phases before.

## Never
- No AI, no paid service, no map or traffic service.
- No game names, logos, characters or music. Everything in `art/` was drawn for this app.
- No change to what earns points and how much.
- Nothing on his real account is cleared by a session. He does that himself with Start fresh.
- `android/keystore/` is not touched. No secret appears in chat, in the code or in a pull request.
- His partner is called **Ar** everywhere in the pictures and in the text about the character. Her real name is only the setting "Partner's name", as today, and never part of a plan's title.

## Build minutes
GitHub's free allowance ran out on 23 December 2026: a round for a pull request took CI twice (for the push and for the pull request), Android, Windows and often the watch, about 15 to 30 US cents each time. Before anything else, in the pull request of part A:
- `ci.yml` runs once: on pull requests, and on pushes to `main` only. "Propose baselines" keeps working from the pull request.
- Every workflow gets `concurrency` with `cancel-in-progress` per branch, and skips changes that are only in `docs/`, `design/` or `*.md`.
- Android, Windows and watch builds run for a pull request only when it has the label `build`, for `main` as today, and by hand (`workflow_dispatch`).
- Test in the session first (`npm test`, `npm run typecheck`, `npm run build`, `npm run test:visual`), push when it is green, and not after every small step. Put the label on when a part is ready for his phone.

## Progress
- **Part A: built.** Facts of a day, slips, who goes along, the two switches of Start fresh, sleep from the watch, and the build minutes. `tries` and `travel_min` have a table and a column, and get their screens in parts C and D.
- **Step 8: built.** Fonts, colours, cards, buttons, icons (`scripts/base-art.mjs`), the picture player and the turn, the rules for which picture when (`src/rules/scene.ts`, `sun.ts`), the card stack (`src/rules/deck.ts`), Today on the phone and the laptop, "See the whole day", the bar and the laptop's menu.
- **Step 9: built.** All pages of the phone and the laptop, the first day (six screens), the pop-up [85]-[88] (`src/app/panel/`, sizes in `src/rules/panel.ts`, the window in `src-tauri/src/lib.rs`), the fifteen little secrets in the new pictures (`src/scenes/secretSpots.ts`, drawn by `design/new-look/source/draw/secret_art.py`), and the laptop's app icon.
- **Step 10: built.** Plans for one, two or friends (`src/app/plans/`, `src/rules/planKinds.ts`, `planTime.ts`); migration `phase12_plans`.
- **Step 11: built.** The mentor (`src/app/mentor/`, `src/rules/mentor.ts`, `mentorDay.ts`, words in `src/content/mentor.ts`); migration `phase12_mentor`; closing the day with the one question of `docs/FEATURE-WHY-THINGS-SLIP.md` § 1. When it asks: `useAsking.ts` says it for the pop-up; the watch and the phone get it in step 12 from the same place.
- **Step 12: built.** Notes that can be answered (`src/rules/notes.ts`, `src/data/noteActions.ts`, `Notes.kt`), the three new watch screens (`Asks.kt`, `AskView.kt`), the widgets (`src/rules/widgets.ts`, `Widgets.kt`, pictures from `scripts/widget-art.mjs`) and the twelve watch faces (`scripts/watch-faces.mjs`, pictures and fonts now in `art/watch/`). The watch app has to be put on once more with the installer.
- **Step 13: built.** The talk about the week at `/why` (`src/app/why/WhyScreen.tsx`), the twelve weeks at `/me/why` (`WhyPage.tsx`), counting in `src/rules/slipWeeks.ts`, the 18 ideas in `src/rules/tries.ts` (what each changes comes from `helpsOf`), the stones in `src/scenes/Stones.tsx` with new night pictures from `design/new-look/source/draw/sunday.py`. No migration was needed. Under Reminders, More: the weekday of the talk, or never.
- **Step 14: built.** The yearly wrap at `/year/2027` and its example at `/year/example` (`src/app/year/`), counted in `src/rules/year.ts`, its sentences in `src/content/year.ts`, "Your year" at `/me/year`. It opens by itself once from 18:00 on 31 December (`useWrap.ts`), and what he wished for stands on Today on 1 January. That he has opened it and his wish are a `day_facts` row of kind `year`; no migration was needed. The colours under the words come from `art/wrap/tones.json` (`design/new-look/source/draw/wrap_tones.py`).
- **Step 15: built.** What nothing uses any more is gone: the moving street, the old Ro and Ar, the old sheets and lists, four fonts, their words and tests. The older design folders are in `design/history/`, the drawings of the app icons in `design/icons/`. New screenshot tests for the new look (`e2e/visual.spec.ts`). The documents say how things are now.
- **Next:** he tests it on his phone and laptop, then merges.

### Where the old things are now (§ 10)
| Before | Now |
|---|---|
| Today: the route of the day | "See the whole day" on the second card (laptop: also a tap on the date) |
| Today: change a time by tapping it | the same, in the whole day |
| Today: From before, After midnight, The rest can wait, Coming up | the whole day |
| Today: packing card, travel card with Leave home, With, Back, Place, On my way, Bag list | on the card stack ("Pack for Alibaug", "On my way"), all of it in the whole day |
| Today: "Is this your day?" | the first card of the stack, until answered |
| Today: "Steps can't be read" | in the sheet behind Steps, and at the end of the whole day |
| Today: Count for yesterday | under the four habits, as before |
| Tab Me | the points at the top right |
| Laptop: rail | menu at the top; Ctrl K as before, its button is gone |
| Laptop: To sort, On the go, the date picture | Tasks, Shelf and Us, one key away (T, S and Ctrl K) |
| Me: shop, achievements, time, settings on one page | the page behind the points: Treats, Badges, Your week, Settings |
| New task sheet, quick add bar | "Add a task" behind the +; box, day, time, steps and repeat under "More" |
| Task sheet | one task, one page; the rarer things under "More" |
| Tasks: swipe to sort, "To sort" column | four answers on the page "To sort"; Someday on the laptop |
| Shelf: tabs, book and game sheets, two add sheets, Pick one | "On the shelf", a page for each book and game, one line to add, "Find me one" |
| Game: +1 hour | the game's page, More |
| Us: date-day sheet, plan sheet, movie sheet | "Add a plan" and the plan's page; stops are suggested one by one |
| Us: special day sheet | the day's page |
| Us: past date days | "Been and done" |
| Partner's name | Settings, Account |
| First run: three screens | six; "Send me a code instead" under the sign-in |
| Plan the day (sheet, laptop page) | the mentor's morning |
| Focus screen: Pause, +10, Break it up, Keep for later | the clock, under "More" and "Something came up" |
| Goodnight: Tomorrow, Someday, Leave it | the calendar sign at the end of each row of "Close the day" |
| Small moments when a screen opens | gone, the moving pictures are there instead |
| Little secrets in the moving street; Ro went out while one was there | in every picture of the day, indoors too, so he stays where he is |
| Hold the car, hold the watch | hold the car or the scale of the task that is on |
| Pop-up: Switch, Up next | tap the line "Then" |
| Pop-up: steps, other timer lengths, Break it up | tap the task |
| Pop-up: habits, work day, break | under "Then" |
| Pop-up: brain dump | "Jot something down", or Ctrl+Shift+Space |
| Pop-up: nudges by style, break reminder | the mentor's questions, "Water, and a stretch?" |
| Phone notifications: the morning line and the fixed nudges | notes that can be answered: before a task or plan, "Time to leave", "Still on …?", "How’s it going?" |
| Widgets: Today, Next, Focus, Date day | "Now", "Next plan" (large and small) |
| Widget: Days together | "Next plan" counts the days when nothing is planned |
| Widgets: Reading, Game | the Shelf; "Now" shows him at the book or the game of the moment |
| Ar's question in a bubble on a widget | the page "Us" |
| Watch: car parked with its lights off | it stands still at the moon until 9:00 |
