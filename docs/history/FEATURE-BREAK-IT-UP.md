# Feature: Break it up (steps you add yourself)

Decided 18 Dec 2026: **no automatic breakdown, no AI, no API key.** Rohit adds steps by hand.
"Break it up" is the name of the steps editor. Vocabulary: "Break it up" / "steps" in Vice
Nights, "Split it" / "phases" in First Light (`src/theme/vocabulary.ts`).

Mockups: `design/phone-in-hand/PhoneAddV.dc.html` and `PhoneAddD.dc.html`.

## How it works

- The New task sheet has a Steps section with an "Add a step" button and an empty
  "Type the next step" row at the bottom of the list. Enter adds the step and opens a new row.
- The character asks for a tiny first step ("What's the first 2-minute step?") the first time
  the list is empty. This is a fixed line from `docs/messages.json`, not generated.
- Each step has text and an optional time (2, 5, 10, 15, 25 min chips).
- Steps can be edited, dragged to reorder and swiped away, on the sheet and in task detail.
- Only the first open step shows on Today, the widgets and the desktop panel; ticking it shows
  the next one. Each step done is +5 XP (already in `docs/RULES.md`).
- Desktop panel: its "Break it up" button opens that task's steps editor in the main window.
- Works fully offline; steps sync like other task data.

## Done when

- [x] Steps can be added, edited, reordered and removed on a new task and on an existing one.
- [x] Only the first open step shows on Today; ticking it shows the next.
- [x] Each step done gives +5 XP through the ledger.
- [x] Works in both themes with their own words.
- [x] Nothing in the app calls an AI service.
