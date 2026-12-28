# The watch as a remote

Agreed with Rohit on 27 December 2026, all ten moments. The mock-up he tried and approved is `design/round-3/watch-remote/` (open `index.html`; it shows every screen, what the bezel does, and what changes on the phone). **It is the picture for this document**: same screens, same words, same order. What the mock-up can't show is here.

> **Built (Dec 2026).** Behaviour in `Flow.kt`, drawing in `RemoteView.kt`, what the phone sends in `src/rules/remote.ts`, what comes back in `src/rules/remoteAnswer.ts` and `src/data/remoteActions.ts` (`DATA-MODEL.md`, "The watch"). What differs:
> - Undo holds an answer back on the watch for up to 10 seconds, instead of taking it back on the phone.
> - The pictures behind the remote stand still; only the face moves.
> - Starting any clock ends any other, also in the app. The watch app itself opens the remote; its set-up page comes only while something is still to do.
> - "Someday" for a thought goes to To sort. A task from a calendar entry is linked to it only when it keeps the entry's own name.
> - Fewer push-ups than his number add up over the day and tick when he reaches it.
> - A forgotten book asks for the page in the morning. "Film starting?" follows the switch for asking on the watch.
> - The wrap shows up to three moments on the card about the two of them, then "And n more moments".
> - No game or book chosen: the watch says to pick one on the phone first.
> - While a film from the watch runs, and after Good night, the phone says only what he has to leave for.

The watch is a Galaxy Watch with Wear OS 6. The app stays small: Kotlin, `android/wear`, drawn like `AskView.kt`, no web view, no internet of its own. It understands no sentences and uses no AI: speech goes through the watch's own keyboard and microphone (`RemoteInput`), which gives back plain text.

## 1. Getting in
- **A tap on Ro on the watch face** opens the remote. This is the main way.
- Or the app itself, from the list of apps, a tile ("Life Tracker": the guess of now and "All"), or the top button pressed twice when he sets that in the watch's settings (Settings, Buttons). `WATCH-INSTALL.md` says how.
- While something runs, the same tap opens what runs.

## 2. The ring
Ten things stand in a ring; the bezel (or a finger) turns it, the picture behind changes with it, one button starts. Order: Game, Read, Film, Keep this, Say it, My day, Five minutes, Walk, Push-ups, Good night.

**It guesses first.** The one on top is, first match wins:
1. a date day or film with Ar is on → Keep this
2. a film in his plans starts in the next 20 minutes, or began less than 15 minutes ago → Film
3. from one hour before he sleeps until he wakes, and the day isn't closed → Good night
4. a work day in work hours: a task is chosen for now and none runs → My day; he said "Not now" to one today → Five minutes
5. he is out for steps (a walk is on, or 300 steps in the last 10 minutes) → Say it
6. in the evening, habits open and less than two hours left → Push-ups
7. in the evening → what he did last at home (Game or Read)
8. else → My day

A tap further or a turn is always possible. The guess comes from the phone's list with times (like the pictures), so the watch needs nobody for it.

## 3. My day
His open tasks for today and this week, and what stands in his calendar until tomorrow night. By time, the ones without a time after. At most 20 and 12.
- A task: **Start** (its clock runs, on every device) or **Done** (with Undo).
- A calendar entry: **Make it a task**. Its name: for a call or meeting "Get ready for …", else the entry's own. The bezel picks when, from up to four that fit: Now (as long as there is until the next entry, 20 minutes at most), the next two gaps today, tomorrow's first gap, worked out by the phone with the rules of Add a task (`fit.ts`). The calendar itself is never changed.
- A shared or work calendar counts too, as far as the phone may read it.

## 4. Five minutes
On the task that was chosen for now, or the first of today. A clock of five minutes, then a buzz: "That's five. Carry on, or stop here?" Carry on makes it a normal round. **Stop counts too**: it goes down as time on the task, and the task stays.

## 5. Keep this, with Ar
One tap: the minute is kept. Then "Say what it was" or "Fine". It is a note on that day (`day_facts`, kind `moment`: time, words or none), and comes back in the yearly wrap: the card about the two of them shows up to three moments with their words, the newest first, and counts the rest. On the watch only while he is with Ar, or when he turns to it. While "Only my own things" is on it reads "Keep this moment", with the picture `walk`.

## 6. Game, book, film, walk
- **Game**: the one he plays now (the last one with a session; two or more within 14 days: the bezel picks). The clock runs up. Pause, Stop. Turning the bezel while it runs sets a time to stop, in quarters of an hour; then it buzzes: "You wanted to stop here", Stop or +15.
- **Read**: the same, and at the end "I'm on page", turned from the page he was on. Pages count as in the app.
- **Film**: if one is in his plans, the watch asks by itself: "Film starting?" While it runs nothing buzzes, on the phone neither. At the end: how was it, no to five hearts, and nothing if he doesn't want.
- **Walk**: the clock runs up; the steps come from the watch as always.

**Forgot to stop?** After 3 hours of a game, 2 of reading, the film's length plus 30 minutes, 2 hours of a walk: "Still playing? Since 9:10 pm." Yes asks again after an hour. No: "I stopped at", turned with the bezel, starting at the last time he moved the wrist or used the watch. No answer by the time he sleeps: it is stopped at the usual length and stands on the phone with a question in the morning.

## 7. Push-ups and the plank
Count with the bezel or a finger, Save. Then the plank: his usual length runs down, eyes on the floor, three soft buzzes at the end. Both tick the habits as in the app. The bezel on the plank's screen changes the length, in tens.

## 8. Something came up
On the clock of a task: the hand. "Back" with the bezel: in 5, 15, 30 minutes, 1 hour, after lunch, before I stop, tomorrow. The clock stops, the watch says what it holds, and at that time asks "Back into it?", with the line he left on the phone, if any. Get back in, or Later (15 minutes).

## 9. Say a thought
The microphone opens at once. What he said is shown, with a day under it that the bezel changes: Today, the next six days by name, Someday. A day he said himself is found by the same rules as Quick add (`quickAdd.ts`, on the phone; the watch has only the names of the days and "today" and "tomorrow"). Save, or Say it again. It becomes a task; without a day it goes to To sort.

## 10. Good night
"Remember this day?" with a heart he may tap, then the moon closes the day, as Goodnight on the phone does, without the question about what slipped (that waits on the phone for the morning, once). After that nothing buzzes until he wakes.

## 11. How it works underneath
- **To the watch**: the watch part (`src/rules/watch.ts`) gets `remote`: `{ guess: [{ from, k }], tasks, events, slots, game, book, film, plank, came }`, only what the screens need. Names of at most 60 letters. At most 40 KB all together.
- **From the watch**: every tap that counts is an answer with its own id and the time it happened: `start`, `pause`, `stop` (with from and to), `done`, `undo`, `task` (text, day, time, from which event), `pages`, `count`, `plank`, `rate`, `moment`, `hold`, `night`. They go through the queue that is there (`/answer/<id>`, `noteActions.ts`) and are applied by the same functions as a tap in the app. The points come from the rules, never from the watch.
- **The watch keeps everything itself** until the phone has said it arrived, also through a restart. He may leave the phone at home for a day.
- **Two clocks can't run.** If one runs elsewhere, starting another on the watch ends it, as in the app. If both were started while apart, the later start wins and the earlier ends there.
- **Undo** stands on every "saved" screen, for 10 seconds, and does the same as in the app.
- A clock on the watch survives when the app closes: it is worked out from its start, with an ongoing activity, so the watch's own clock icon brings it back.
- The buzz: `ASK` two short, `END` one long, `TICK` a light one for each step of the bezel.
- With the wrist down: the time, what runs and for how long, in the quiet colours; nothing moves.
- By day the screens with a picture have the light veil and dark words, at night the dark one, from the same list as the face. Screens without a picture keep the dark colour of the world.
- Every tap target at least 48 dp. Every round button has a word under it or is said by TalkBack. Everything the bezel does, two small arrows or a swipe do too.

## 12. Words
From `docs/COPY.md`. On the watch the mentor speaks only where his picture is: when a round is over, "Back into it?", "Still playing?", and when a task with a time rings.

## Done when
1. Every screen of the mock-up is there, in three worlds, by day and by night, and drawn next to the mock-up's in the pull request.
2. For each of the ten moments a test plays the taps and compares what is in the database with the same done in the app.
3. Everything done with the phone away arrives once, in the right order, with the right times, also when it is sent twice.
4. The guesses have a test each, and the forgotten clocks too.
5. Nothing on the watch needs the internet.
