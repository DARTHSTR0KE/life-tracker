# Round 3: what testing phase 12 brought up, and the watch that follows him

Agreed with Rohit on 27 December 2026, after he tested phase 12 on his phone, laptop and watch. The pictures are in `design/round-3/pages/`. They are screenshots of a trial version of the real app; the trial's code is `design/round-3/prototype.patch` (made on top of commit `b69d45a`). **Use the patch as a start, not as finished work**: it has no settings sync, few tests, and only what the pictures needed.

> **Built (Dec 2026).** Where things are: `SPEC.md`, `DESIGN.md`, `DATA-MODEL.md`. What differs from this page:
> - § 2: "Something came up" in the pop-up opens the big window's page for a time of his own. The strip has Undo for 10 seconds after Done. "Bigger words" makes the pop-up bigger too.
> - § 3: the boxes say what they are for; a number only when one is full ("Full, 5 of 5"). The laptop's Ctrl K has the same graph.
> - § 9: hiding also takes her name out of tasks, steps, notes, treats and calendar entries, hides "Remember this day" and the occasion icons of the app, and on the laptop "Ideas for a day out". "Until tomorrow" is when he gets up next. The page for all plans is called "Everything ahead".
> - § 10: the phone waits up to 5 seconds for the watch to say that it rang, then shows its note without a sound. In a meeting or before 9:30 a ring waits. It is not one of his six a day.
> - § 11: **two faces for each world, not one.** Google counts four bytes for every dot of what moves. All pictures are in both; one moves on ordinary days, the other on a day out or a film for two. What stands still to fit: the dog moves with half the frames by day (Skyline also at night), and in Skyline packing, push-ups and chai stand still at night.
> - § 11: a game that was forgotten counts as over after 3 hours in every picture, not only on the watch (it was 4).
> - § 12: the phone doesn't write `live` itself. `live` holds the snapshot twice, for a phone with and without "Only my own things". Without Firebase the phone looks every 15 minutes. The clock's card is for tasks and his book (the book without buttons).
> - § 13: **why the watch stayed silent on 27 December:** its questions were made by the phone's app, and only while that app was open. A clock started on the laptop reached the watch when the phone's app was opened next, and by then the question was older than 20 minutes and was dropped. § 12 is the cure; "Buzz my watch now" shows what else could stand in the way.

This document wins over older ones where they disagree. `docs/COPY.md` has every word. `docs/FEATURE-WATCH-INPUT.md` is the watch as a remote. `docs/FIREBASE-SETUP.md` is what he does himself.

| § | What | Picture |
|---|---|---|
| 1 | Title bar of the Windows app | `01-title-bar.webp` |
| 2 | Pop-up: the strip and the question | `02-pop-up.webp` |
| 3 | The four boxes | `03-boxes.webp` |
| 4, 5 | Type a time: Add a task, Something came up | `04-type-a-time.webp` |
| 6, 7 | One card on Today, Undo after Done | `05-undo.webp` |
| 8 | The dog | `06-dog.webp` |
| 9 | Us becomes Plans; Only my own things | `07-plans.webp`, `08-plans-laptop.webp` |
| 10 | Reminders for a task with a time | `09-watch-reminder.webp` |
| 11 | The watch face shows what the phone shows | `10-watch-faces.webp` |
| 12 | The phone hears about it while its app is closed | |
| 13 | "Buzz my watch now" | |
| 14 | Words | `docs/COPY.md` |

## 1. The title bar has the colour of the page
Keep the bar of Windows (snap layouts, double click, dragging, the screen reader all stay). Only its colours change, from Rust, for the window `main`: `DwmSetWindowAttribute` with `DWMWA_CAPTION_COLOR`, `DWMWA_TEXT_COLOR` and `DWMWA_BORDER_COLOR` (crate `windows`, feature `Win32_Graphics_Dwm`; Windows 11). The page tells Rust the colours: a command `title_bar(bg, ink)`, called when the world, day or night, or the picture on top changes, and once before the window is shown, so it never flashes white.

| | Day | Night |
|---|---|---|
| Vice Nights | `#fdf0e5`, words `#2c2140` | `#251840`, words `#fff8f0` |
| Skyline | `#f1f5f8`, words `#15233a` | `#13223d`, words `#fff8f0` |
| First Light | `#f7f3e9`, words `#1c2b2e` | `#16252c`, words `#fff8f0` |

These are the colours of the top edge of the rooms. A street has a sky of its own there: a small script reads the top row of each picture in `art/laptop/` with the fade on it and writes the colours to a file, so the bar always melts into the picture. On Windows 10 the call does nothing; there the window is set to light or dark (`set_theme`).

## 2. The pop-up
**The strip** loses the big face, the head on the corner and the line under the words. In their place: a small round picture (58 px) of what he is doing now, with the time that has passed as a ring round it. The pictures are in `art/round/<world>-<scene>-<day|night>.webp`; there is one for every scene (`mentor` uses `chai`). It follows day and night like the app: light paper by day (`#fff6ee`, `#f7fafd`, `#fbf5e6`), the dark one at night. Height 76 px plus its shadow. `scripts/art-files.ts` has to carry `round/` for Windows and the web, not for the phone.

**The question** was cut off because the window's height is counted from the number of buttons, and in First Light four of them need two rows. From now on:
- Answers stand in a grid of two columns. Order: Keep going, It's done, I'm stuck, Something came up. After more than an hour, "Ten minutes off" stands first, across both.
- **The window is measured, not counted.** The card is laid out at the window's width out of sight, its height is taken, the window is set, then the card is shown. The same for every card the pop-up can show, in all three worlds and with "Bigger words". `panelBox` stays only as the first guess.
- A test opens every kind of card in every world and checks that nothing is cut off and no button is under 44 px.

## 3. The four boxes are a graph
What matters more is further up, what is sooner is further right. So the top right is first and the bottom left is last. The same order everywhere the four boxes are shown: the pop-up, Add a task under "More", the box that is full, the quick note.

| | not now | soon |
|---|---|---|
| matters | **This week**, Plan a time | **Matters today**, Do these first (a line in the accent colour round it) |
| less | **Someday**, No rush | **Quick ones**, Small and soon |

The numbers of the boxes in the data do not change.

## 4. Add a task: a time he types
Under the list where the new task fits: −5, the time, +5. A tap on the time lets him type it. It takes `9`, `930`, `9:30`, `21.15`; anything else goes back to what it was. The row in the list moves along. A time in the past means tomorrow, and says so. The button says "Add at 11:00". On the phone the number keys open.

## 5. Something came up: a time of his own
After the three suggestions a fourth: **My own time**. It opens Today, Tomorrow, Pick a day, and a time, starting at the next quarter of an hour that is at least half an hour away. The same on the laptop's page and in the pop-up. The watch keeps its list (`FEATURE-WATCH-INPUT.md` § 8).

## 6. Today shows one card
He likes it with one card and nothing behind it. The edges of the cards behind go, on phone and laptop. The order of the cards and what they do stay; what is next is in the list below, as now.

## 7. Undo after Done
`completeTask` had no way back.
- `reopenTask(id)` in `src/data/tasksRepo.ts` (written, with tests, in the patch): the task is open again, the ledger gets reversal rows for the task and for the cleared desk. Nothing is deleted. Badges stay. Undo of an Undo works.
- The card for something done has an **Undo** with a line round it and stays 10 seconds (6 without an Undo). On phone, laptop, pop-up and watch.
- Under Tasks, a tap on the tick of something done today opens it again: "Open again.", with its own Undo.
- If points were spent meanwhile: the same as unticking a habit today.
- The clock that ended with the task stays ended; its minutes count.

## 8. The dog
A black Labrador with a blue vest and a yellow edge, in all three worlds, by day and by night. New files, already in their places: `art/phone/*/*/steps.*`, `art/phone/*/day/wr_hero.*`, `art/laptop/*/*/steps.*`, `art/wrap/*/lights.webp`, `art/wrap/*/lights-front.webp`, `art/wrap/layers.json`. The widgets have no dog. Compare the pages with the new pictures and accept the new screenshots.

## 9. "Us" becomes "Plans", and "Only my own things"
### Plans
The third place is called **Plans** everywhere (bar, laptop menu, search, Settings, widgets, the texts of reminders), with the calendar icon instead of the heart. The addresses in the code (`/us/…`) stay, so links and widgets of before go on working.
- Under the title: "6 plans ahead".
- **What's next**: the next plan with Ar; when there is none, the next plan at all.
- Then a list: Everything ahead (number), Birthdays ("Pritika, 19 days"), Ideas for a day out, **The two of you** ("Day 219").
- **Birthdays** has the friends and family only. **The two of you** (`/us/two`) has everything about both: the day, the next round day, the years, birthdays of hers, and Things about Ar.
- Two days with the same date that mean the same ("One year", "1 year since we made it official") are shown once, with his own words.
- Laptop: the third card has Birthdays and The two of you.

### Only my own things
For when he shows the app to someone, for half an hour or an evening. It hides what has to do with a relationship, on this device only. **It hides, it doesn't lock, and nothing is changed or deleted.**

- In Settings, above Start fresh: **Only my own things**, Off / For 30 minutes / For 1 hour / Until tomorrow. While it is off, the line "For when you show the app to someone" stands under it; while it is on that line is gone, and it says "Until 20:05".
- The quick way: hold **Plans** in the bar (laptop: in the menu) for a second. It turns on for an hour, with a small buzz and the card "Only your own things, until 20:05". Hold it again: "Everything is back". The laptop's search finds it too. Hint under the setting: "Quick way: hold Plans for a second."
- **When the time is over it comes back only the next time the app is opened** (or comes back from out of sight), never while someone is looking at it. The rules are in `src/rules/onlyMine.ts` in the patch, with tests.
- It is never synced. The widgets and the watch follow the phone. The pop-up follows the laptop.

While it is on:
| What | Then |
|---|---|
| The two of you, Things about Ar, Ideas for a day out | not there, also not in the search, not by an old link (it goes to Plans) |
| Plans with Ar | stay, as ordinary plans: "Date day" is "Day out", "Movie night" is "Film", and her name goes out of a title he typed ("Dinner with …" is "Dinner"), see `plainTitle` |
| Pictures | only him: `soloOf`. Everywhere: Today, pages, pop-up, widgets, watch, app icon |
| Hearts, days together, round days, her birthday, anniversaries, their dots in the month | not there |
| Add a plan: who comes along | "Just me" or "With others". What is saved in an older plan is not touched |
| Quick note, To sort: "About Ar" | not there |
| Where the time went | "Together" reads "Out" |
| The live page of a day or film | the plan's title instead of "Day 219", "The film is on", no second person |
| Reminders about her birthday, the special days, date days and films at home | they come at their time and say only "Something you saved is tomorrow" (or "today"). A tap opens the app and shows that one thing after "Show it" |
| Widget "days together" | shows the next plan |
| Badges, little secrets, the yearly wrap | those about the two of them are left out; the numbers under them count only what is shown |
| Settings | "Partner's name" is not there |

A test goes through every page, widget and watch screen with it on and looks for: Ar, the partner's name, together, two of you, date day, movie night, anniversary, a heart. None may be found.

In the names Android shows for widgets and shortcuts, nothing may point to it either, since they can't change: "Next plan" with "What you have planned next".

## 10. A task with a time rings
What went wrong: it rang only 10 minutes before, and only if the phone knew of the task by then. A task made 5 minutes before its time never rang.
- It rings **10 minutes before and at the time**. Made or moved when less than 10 minutes are left: only at the time. Made for a time that has just passed (up to 5 minutes): at once.
- Not for a task whose clock already runs, or that is done.
- The two are one notification: the second replaces the first. The words are in `COPY.md`.
- "Move 1 hour" moves the task and both rings.
- **Also on the watch** (kind `task`, screen in `09-watch-reminder.webp`): the mentor, the task, "in 10 minutes" or "now", and two round buttons with a word under each: Start, In 1 hour. Start begins the clock and shows it. A setting under Watch, "Tasks with a time", on from the start.
- When the watch is near and shows it, the phone stays quiet (one buzz, not two). When it isn't, the phone rings.
- Tests with the clock at 12, 9 and 1 minute before, and after.

## 11. The watch face shows what the phone shows
Today the face picks a picture by the clock of the week, so he "worked" on the phone and played on the watch, at night colours by day. From now on the phone says what is on.

### Pictures
`art/watch/now/` has 43 scenes (every name of `PICTURES` in `src/rules/scene.ts`; `mentor` uses `chai`), by day and by night, for each world: `<world>-<scene>-<light>.webp`, 400 × 400, the fade for the words already in it. What moves has frames `…-00.webp` on, cut to a box; `now.json` has number, lights, frames, rate, loops and the box of each world and light. A frame covers its box completely, and frame 00 is the still picture, so starting and stopping never jumps. Nothing else in the picture moves (the wobble of the lines is off), which is why it needs so little.

The colours are cut down to 16 bit (RGB565), without loss from there: Google counts such pictures at 2 bytes a dot instead of 4. **Don't resave them, not even without loss at another size.**

| for one world | at 4 bytes | at 2 bytes |
|---|---|---|
| 82 still pictures | 50 MB | 25 MB |
| movement of an ordinary day (`moves: every day`) | 50 to 61 MB | 25 to 31 MB |
| movement of special days (`moves: special days`) | 26 to 29 MB | 13 to 14 MB |

The limit is 100 MB while it is on, 10 MB with the wrist down. All of it together fits at 2 bytes, so **one face for each world is enough**, and the nine faces for date days and films go, with everything that swaps them. Check with Google's validator, and with `memory-footprint` from github.com/google/watchface (both with and without `--estimate-optimization`). If the validator turns out to count 4 bytes: keep two faces for each world (every day, special days), all stills in both, and leave out movement in this order until it fits: the dog by day every second frame, then by night the gym, packing, push-ups, chai.

### How the face knows
- `pictureNow()` is the only place that decides, as on the phone. The phone works it out for every five minutes from now to 36 hours ahead (a pure function; what runs now ends when its clock ends, a game after 3 hours at the latest) and sends the list of changes: `now: [{ from, n, night }]` in the watch part (`src/rules/watch.ts`). Day and night come from `lightOf` and his setting (Follows the sun, Always day, Always night).
- On the watch a third source, `PictureSource`, gives it to the face as `RANGED_VALUE`: value = 2 × number + (night ? 1 : 0), as a timeline like the other two, so the face changes by itself while nothing wakes up. Text and title carry the next plan and "4 left".
- In the face that is the lowest `ComplicationSlot`, as large as the face. Inside: `Condition`s on `[COMPLICATION.RANGED_VALUE_VALUE]` choose the still picture and, on top of it, the `PartAnimatedImage` with its box. **Everything that depends on day or night has to be in this slot**, because only there can the number be read: the ring, the road behind the car, date, time (as `PartText` with 12 and 24 hours), the plan line, steps.
- `DotsSource` and `NextPlanSource` know the light from the same list and draw in its colours.
- Nothing known (first start, two days without the phone): the picture by the clock, as before, with the new pictures, and day or night by the sun.
- A new list goes to the watch only when it differs from the last one. Ask the face to update (`requestUpdate`) only then.
- If the format or the validator refuses a part of this, take the nearest way that passes and say so. Not negotiable: same scene as the phone, light by day.
- A tap on Ro opens the remote (`FEATURE-WATCH-INPUT.md`); a tap on the plan opens it on the phone, as now. He moves when the wrist comes up.

### Colours by day
The ring is in `art/watch/parts/<world>-ring-day.png` and `-ring-night.png`.
| | ring | road, passed | words, steps | dot done |
|---|---|---|---|---|
| Vice Nights | `#f7d9b8` | `#d8336f` | `#241433` | `#1f9a72` |
| Skyline | `#dfe9f6` | `#d8342c` | `#15233a` | `#1f9a72` |
| First Light | `#f2e8d2` | `#a06a1c` | `#1c2b2e` | `#1f9a72` |

Next: a yellow ring `#ffc23d` round ink. Later: white with an ink line. At night everything as it is today. With the wrist down everything as it is today.

### Room and size
Each face is about 9 to 10 MB. `MAX_BYTES` in `PhoneListener.kt` becomes 24 MB. The phone sends only the face of the world he uses. `KNOWS` goes up by one: the watch app has to be put on once more with the installer, and Settings, Watch says so.

## 12. The phone hears about it while its app is closed
When he starts something on the laptop, the phone's app is usually closed, so widgets, reminders and watch learn of it hours later. Firebase Cloud Messaging wakes the phone. It is free and needs no card. **No task, name or time ever goes through Google: the message says only that something changed.**

**The way**
1. Each phone keeps its address: table `devices` (`id, user_id, kind, token, key_hash, seen_at`), row level security as on the other tables. The device makes a random key for itself; only its hash is stored.
2. A device that changes something (a clock starts, pauses, ends; a task gets, changes or loses a time; a plan starts; what `pictureNow` says changes) writes one row `live` for the user: the watch part, the notes ahead and the widget snapshot, made by the same pure functions as today, then calls the Edge Function `wake`.
3. `wake` checks who calls, waits 2 seconds to join quick changes, and sends a data message `{ "t": "live" }` to the user's other phones (HTTP v1 API, with the service account from the secret `FCM_SERVICE_ACCOUNT`).
4. The phone's `FirebaseMessagingService` starts an expedited job. The job fetches `live` with the device's key (Edge Function `live`), puts it where the app puts it (widgets, `Notes.kt`, watch), and is done. No web view is started. The next time the app opens it works everything out again, as today.
5. Answers go the other way: a tap on a reminder, a widget or the watch goes into the queue as today **and** to the Edge Function `answer`, table `answers` (`id, user_id, device, act, at, applied_at`). The first app that is open (often the laptop) applies it. Each answer has an id and counts once, wherever it is applied first.

**How often.** Google slows down phones that get many urgent messages without showing anything. So urgent (high priority) only when a clock starts, pauses or ends, and then something is shown: **a quiet card on the phone for the clock that runs** (task, time left as a bar, Done, Something came up), no sound, gone when it ends. It is a new choice under Reminders: "Show the running clock", on. Everything else is sent with normal priority, at most once in 5 minutes.

**When he hasn't set it up, or it is offline:** all of this is skipped quietly and everything works as today. The build must not need `google-services.json`: without it the Google plugin is left out. The file is in `android/app/google-services.json` when it is there; it holds no secret. `FCM_SERVICE_ACCOUNT` is a secret and only ever in Supabase.

**Battery.** Settings, This phone: a line "Let it run in the background", which shows whether Android restricts the app and opens the right page.

## 13. "Buzz my watch now"
Under Settings, Watch. It sends a test through the same way as a real question and shows how far it got, one line each with a tick or what to do:
1. The watch is near. (else: Bring it closer, or open Galaxy Wearable.)
2. The watch app is new enough. (else: Put it on from the laptop, like the first time.)
3. The watch may show notifications and full screens. (else: On the watch: Settings, Apps, Life Tracker, Notifications.)
4. Do not disturb and bedtime are off on the watch.
5. It buzzed.
6. The phone hears the laptop (Firebase is set up). (else: It works while the app is open.)

He tested the questions on 27 December and the watch stayed silent, with everything switched on in his settings. Find out why with this and by reading the code: `useNotes.ts`, `useWidgets.ts` (runs only while the app is open), `WatchLink.sync`, `Asks.kt`. Likely: the clock was started on the laptop. Write what it was in the pull request.

## 14. Small things found on the way
- The card for something done said "Next up: Pack for Alibaug" while Today said "Next: Reply to Pritika". Both must ask `src/rules/deck.ts`; the card doesn't say it any more.
- Tests that change with this round: the names Us and Special days, the order of the boxes, the answers of the pop-up.
- `CLAUDE.md`, `SPEC.md`, `DESIGN.md`, `DATA-MODEL.md`, `WATCH-INSTALL.md` are brought up to date at the end.

## Done when
1. The title bar has the page's colour in all six cases, without a white flash at the start.
2. No card of the pop-up is cut off in any world, also with bigger words.
3. The four boxes have one order everywhere.
4. A typed time works in Add a task and in Something came up.
5. Done can be undone from the card and under Tasks, and the points are right after Done, Undo, Done.
6. The search for words and pictures of the two of them finds nothing while "Only my own things" is on, and everything is back after.
7. A task made 1 minute before its time rings on the phone and on the watch.
8. Face and phone show the same scene and the same light: tested for every scene and both lights by comparing the numbers, and by drawing the faces in a browser.
9. Starting a task on the laptop with the phone's app closed: the watch shows it within a minute (checked by him; the session checks the functions with a made-up device).
10. All tests pass, and nothing in what earns points has changed.
