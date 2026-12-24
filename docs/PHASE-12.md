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
- **Next: part B, step 8** (the base and Today), on one new branch from `main`.
