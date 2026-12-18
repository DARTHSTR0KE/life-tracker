# Design direction: Phone in hand

Chosen by Rohit on 18 Dec 2026. This file **overrides the layout and component styling** in
`docs/DESIGN.md` and the older mockups in `design/`. Colour tokens, fonts, theme vocabulary,
the box layout (Plan it | Do first on top, Park it | Quick hit below) and every rule in
`docs/RULES.md` stay exactly as they are.

Mockups: `design/phone-in-hand/` (see its README for the file list).

## The idea

The app feels like the phone a character holds in the game, not a dashboard of cards.
Each screen borrows something people already know from a phone: a lock screen, a
notification with action buttons, app icons with progress rings, a message list, a music
player. This replaces the uniform bordered boxes that made the old design feel generated.

## Rules

1. **No uniform card grid.** Never stack same-sized bordered boxes. Group things by what
   they are on a phone: a hero (lock-screen number), a notification, a row of rings, a list,
   a player.
2. **One hero per screen.** Today: the streak number, huge. Books: the cover and page
   scrubber. Tasks: the selected box's list. Everything else is quieter.
3. **Your character speaks through notifications.** The character line from
   `docs/messages.json` appears as a notification (avatar, name, "now", text) with one or two
   action buttons that do the thing straight away ("Push-ups done", "Remind me in 10").
   Vice Nights: cream notification on the dark ground. First Light: cream "secure message" slip,
   square corners, from "[Your handler]".
4. **Habits are app rings.** Four round progress rings (Vice) or thin gold rings (First Light),
   tap to complete or log. A done ring is a solid filled circle with a tick.
5. **Lists are lists.** Tasks, up-next books and queued items are plain rows with an icon or
   avatar on the left and a value on the right, separated by space (Vice) or 1 px rules
   (First Light). No boxes around each row.
6. **The 2x2 stays a 2x2, but small.** On Tasks, the four boxes are a compact picker (about
   60 px tall tiles) showing name and count; the chosen box's list fills the screen below.
   The caption "Top row matters more. Right side is due sooner." sits under it.
7. **Bottom sheets for adding.** New task opens as a sheet over the board (handle bar,
   Cancel), not a separate page.
8. **Theme shape language.** Vice Nights: rounded (pills, 16–28 px radius), sunset gradient
   only on the hero and the one primary button. First Light: square corners, 1 px rules, gold
   only for the primary action and progress.

## Screen by screen

| Screen | Vice Nights | First Light |
| --- | --- | --- |
| Today | Sunset lock screen: date, streak number as the clock, "days in a row", level/points pill. Character notification with actions. "Today's jobs" with 4 rings. Current game and book as media rows. | Black lock screen with light streak: date, streak number, "days under cover", clearance strip with CR. Handler's secure message. "Objectives" with 4 gold rings. Current game and book rows. |
| Tasks | "Jobs board", Work/Personal/All pills, 2x2 picker, selected box list (avatar rows, first step as preview, time), empty slots "Room for 3 more", brain-dump bar + pink "+" button. | "Desk", WORK/PERSONAL/ALL, 2x2 picker, selected box list with gold marker and phase bars, "Room for 3 more", field notes + add buttons. |
| New task | Sheet: title field, Work/Personal, "Which box?" picker, Steps you add yourself (character asks for a 2-minute first step, numbered steps with step 1 highlighted, "Type the next step" row), Today/Tomorrow/Pick a day, big "Add to Do first". | Same structure: "New operation", "Phases", "Add a phase", "Add to Priority". |
| Books | "Now reading" player: big cover, title, author, scrubber (page / total, finish date), +1 / +5 (primary) / Set page, today's pages line, Up next list. | "Active file": same, square controls, gold +5, "Queued files". |

Screens not yet mocked in this style (Games, Shop, Achievements, Settings, widgets, desktop
panel) keep their content from the older mockups and follow the rules above:

- **Games**: "now playing" player for the current game (cover, hours, trophies %, +30 min /
  +1 h / Finished), up-next list.
- **Shop**: wallet as the hero (points, ₹ treat budget), rewards as a list with Claim buttons,
  power-ups as a list.
- **Achievements**: next milestone as a lock-screen style hero, milestones as a row of rings,
  badges as a list.
- **Settings**: a phone settings list (grouped rows with switches and chevrons).
- **Android widgets**: lock-screen notification style (character + action), ring widget,
  timer strip.
- **Desktop panel**: a floating phone-sized notification stack: character message with
  Done / +10 min / Break it up, NOW task with ring timer, up next, brain dump.
