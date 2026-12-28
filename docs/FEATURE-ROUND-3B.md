# Round 3, part two: full screen, icons, notifications

> **Built (Dec 2026).** Where things are: `DESIGN.md` (full screen, strip, icons), `SPEC.md` (notifications). What differs from this page:
> - § 15: the You page has two columns on the laptop, so that every row is in sight. While the strip is hidden behind the app, the mentor doesn't ask on the laptop.
> - § 17: the habits note offers two habits at most, also when three or four are open, the shortest first. "Start" for reading alone starts the book's clock. The card of the running clock has a round picture too.

Comes on top of `FEATURE-ROUND-3.md`, after his screenshots of 27 December, 23:21. It wins over `FEATURE-NEW-LOOK.md` (which said the phone's old icons stay: that was a mistake in the plan) and over the reminder table in `COPY.md`. Pages: `design/round-3/pages/11-full-screen.webp`, `12-icons.webp`, `13-notifications.webp`.

## 15. Full screen: the picture follows his head and feet
What went wrong: a wide picture is 1440 × 900 and stood on the window's lower edge. In a window wider than 16:10 the top is cut off, so on a full screen his head was behind the menu on every page, with empty floor under his feet.

`design/round-3/full-screen.patch` is the finished change (made on `claude/round-3` at `8e1819b`, with its test at eleven window sizes; use `git apply --3way`):
- `src/scenes/place.ts`: `placeOf(cards, w, h)` says how far down the picture sits (`--down`) and how much bigger it gets (`--lift`, only where it sits on the edge). In every wide picture the feet are at 528 and the tallest head at 126 of 900, so one rule does for all.
- The head comes first: at least 106 px from the top, clear of the menu. Then the feet, just above the cards. On a low window (1366 × 680) both don't fit, and his legs go behind the cards.
- A page with one card at the side shows the whole top of the drawing.
- The little secrets and the stones move with it. The film has the same class as the still picture, so nothing jumps when it starts.
- At 1440 × 900 nothing changes.

Also:
- The title bar: `scripts/title-bar.mjs` measured the top edge as it was cut before. Measure it as it is now, at 1920 × 1048, 1536 × 816 and 1440 × 900. If one colour per picture is further off than 8 steps in a channel in one of them, give the wide window its own column.
- Shelf, "On the go": three rows always fit without a scroll bar, also with real covers (as high as the row, `object-fit: cover`). No scroll bar ever shows inside a card at 1920 × 1048 or 1440 × 900.
- The strip hides while the app's own window is in front, and comes back when another window is in front or the app is minimised or closed. The pop-up he opened himself (shortcut, tray) stays. Focus changes that follow each other within 300 ms count once, so it never flickers.
- On the strip a sentence of the app is never cut with "…". "Everything for today is done" is "All done for today" there and on the widgets. A task's own title may wrap to two lines, then "…".

## 16. Icons: his face as he looks now
Everything is drawn, in `design/round-3/icons/`:
| | |
|---|---|
| `phone/background-<id>.webp`, `phone/foreground-<id>.webp` | the two layers of all 27 phone icons, 432 × 432 (108 dp at 4x), `<id>` as in `scripts/app-icons.mjs`: `vice`, `vice-date` … |
| `mark.svg` | his hair, glasses and beard in white: the monochrome layer (52 dp wide, in the middle of 108) and `ic_stat_notify` (24 dp, as a vector) |
| `laptop/app.png`, `laptop/app-small.png` | 1024 × 1024, without round corners: the second for 32 px and less |

- `scripts/app-icons.mjs` takes these instead of the SVGs: the ground now belongs to each icon (`appicon_<id>_bg`), no longer to the world. Copy the layers as they are, don't draw or press them again. The laptop, tray, `favicon.png` and `apple-touch-icon.png` come from the two laptop pictures with the same round corners as now. `appIconArt.json` and its test go with the new files. The old SVGs go.
- **The names of the aliases stay exactly as they are**, the retired ones too. `AppIconSwitcher` doesn't change.
- While "Only my own things" is on, a date day has the everyday icon.
- The installer: the pinned taskbar shortcut can have another name than the app. Go through every `.lnk` in `…\Quick Launch\User Pinned\TaskBar` with `LtShortcutIcon` (it already leaves shortcuts of other programs alone). The name of the `.ico` changes with the picture, as before.
- A phone may show the old icon until its launcher starts again. Say so in the checklist.

## 17. Notifications
- **Left** is the app's icon. Android takes it from the app itself, so it is always the everyday one of Vice Nights.
- **Right** is a small round picture of what it is about, no longer his head a second time: `art/round/<world>-<picture>-<light>.webp`, cut round with clear corners. `scripts/art-files.ts` now carries `round/` for the phone too, and `Notes.kt` opens it from the app's files. Not found: no picture.
- Which one, as `pic` in each note (a pure function next to `src/rules/notes.ts`, tested; day or night as the app shows it at that time, through `lightOf`):

| Note | Picture |
|---|---|
| task, ask, held, gap | `clockPicture(title)` |
| event, leave, eve | `planPicture`, else `call` for a call and `plan` for the rest |
| pack | `pack` |
| steps | `steps` |
| habits | the habit offered first: `read`, `pushups`, `steps` for a walk, else `home` |
| day, today, the evening one | `plan` |
| bedtime | `sleep` |
| talk, and anything the mentor says | `mentor` (its round picture is `chai`) |

- While "Only my own things" is on: `soloOf`, and `plan` for what doesn't say what it is.
- Android shows the buttons only on an opened notification. That can't be changed, so the first line alone has to be enough.

### Words
**Habits.** Only what still fits before the day closes (`NOTES.habits`, 45 minutes): the shortest first, as long as they fit together.
| | Title | Text | Buttons |
|---|---|---|---|
| Both fit | Two habits left | Push-ups and read. Twelve minutes for both. | Start both, Skip today |
| One of two fits | One habit still fits | Read. Twenty minutes. The rest can wait until tomorrow. | Start, Skip today |
| None fits | nothing is said | | |

"Walk and read. 120 minutes for both" at eleven at night must never come again. The button starts only what is offered. The phone works it out from the time it is when it rings, the same in `notes.ts` and `Notes.kt` (`notes.json`).

**In the evening.**
| | Title | Text |
|---|---|---|
| One task | One task still open | Send the invoice. Also Steps and Read. 3 older ones can move to tomorrow. |
| More | Four tasks still open | Edit the reel, Call the bank, Gym and 1 more. Also Read. |
| Only habits | Two habits still open | Push-ups and Plank. |
| One older | | … An older one can move to tomorrow. |

The mentor's line follows on a line of its own, as now. Closed, it shows only the first sentence. Buttons: **Go through them** (opens the evening page) and **Not tonight** (closes it, changes nothing). The same in `evening.ts` and `Evening.kt` (`evening.json`).

## Done when
- At 1920 × 1048, 1536 × 816, 1366 × 680 and 1440 × 900 no head is behind the menu, in three worlds, by day and by night, on Today, Tasks, Plans, Shelf, Me, the pages with one card and Add a task. Look at the screenshots.
- A film that starts, a page that changes and a window that is made bigger or smaller don't make the picture jump away from its place.
- No scroll bar on the Shelf with three real covers. The strip is gone while the app is in front.
- 27 icons, the themed one, the small white sign, desktop, taskbar, tray and browser all show the new Ro. No file of the old sunset is left.
- Each kind of note has its picture, tested in both languages of the code. The habits note never offers more than 45 minutes.
- `npm test`, the types, the screen tests and both builds pass.
