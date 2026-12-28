# Round 4: a day he can move, a freer pop-up, a watch that buzzes

Comes on top of round 3 (`FEATURE-ROUND-3.md`, `-3B.md`, `FEATURE-COMICS.md`) and wins over them, over `SPEC.md` and over `RULES.md` where they differ. After his use of round 3 on 28 December and a study of the best planners. One push: everything here is built in this round.

> **Built (Dec 2026).** Where things are: `SPEC.md`, `RULES.md`, `DESIGN.md`, `DATA-MODEL.md`. What differs from this page:
> - § 1: below 1200 px the Now card goes under list and day. A trip or a plan for a whole day is one hour at its beginning. Next to a meeting a block shows only when it begins. On a date day or trip nothing offers to fit the rest in.
> - § 10: a time typed without am or pm is the next one that comes while he is up. The big time of a watch face has no "am"; everything in words has it.
> - § 7, 8: Tiny has a dot in place of the way-back bar. The card of a question always comes with the strip, also from Tiny and Open. After the update the pop-up starts once at the top right. On the phone a question by itself is a sheet over Today.
> - § 12: which mode the watch is in is read as well as Wear OS lets an app read it (Do not disturb is certain, Theatre and Bedtime are a best guess). "Keep reminding me" is there only for a task with a time.
> - § 14: the clock's card counts up for at most an hour past the end.
> - § 15: the level's floor is worked out from the ledger, it isn't stored. Finishing a game is paid by the story's length, whatever he plays it for.
> - § 16: a find waits a week in a picture where another secret stands at its place, and isn't in four of the phone's pictures (call, push-ups, packing, gym).
> - § 18: "Time to leave" is the start minus the time to get there; the ten minutes that were added before are gone.
> - § 19: on the laptop's Tasks only the first empty column shows Ro.

**What is where**
| | |
|---|---|
| `design/round-4/pages/` | how it looks, in the three worlds: `01-today-laptop`, `02-dragging`, `03-phone`, `04-pop-up`, `05-pop-up-add`, `06-watch`, `07-finds` |
| `design/round-4/try/` | how it behaves: open `index.html` in a browser. Laptop, phone, pop-up and watch share one made-up day. Its look is plain on purpose; the pages above win for the look |
| `design/round-4/trial/` | code that works already, with tests: `dayPlan.ts`, `finish.ts`, `clock12.ts` go to `src/rules/`; `DayPlan.tsx` and its CSS are the planner on made-up tasks; `add-screens.patch` is the look of the two add screens |
| `design/round-4/finds/` | twelve small drawings, § 16 |
| `docs/mentor-lines.json` | the mentor's lines, § 11 |

Three rules for all of it: nothing he does is refused, nothing moves without him seeing it, and everything has Undo for 10 seconds.

---

## 1. Today on the laptop is the planner
Replaces the day line, the "No time yet" card, "See the whole day" on the laptop and `/plan`'s last page there. Page 01, 02.

**Three columns.** Left the list, right the day, in the middle the picture with Ro, under him the Now card and the four habits. The list is 25% wide (340 to 430 px), the day 34% (420 to 620 px). Below 1200 px the habits go into the Now card's row; below 1000 px it is the phone's layout.

**The list.** An "Add a task" line (§ 4), then *No time yet* (today, without a time), *This week*, *Someday*. *This week* and *Someday* fold. Each row, in place, no other page: a tick; the name (a click edits it); ▷ take it up now (§ 5); − and + for the length (`LENGTHS`); **Set time**. A row whose time has passed is here again and says "was at 10:30 am". A click on the row's free space opens the task as before. "From before" stays its own group at the end, closed, uncounted.

**The day.** From the full hour before now to his sleep. What is done before now is one line, "2 done before". Tasks are filled, meetings only have a line round them and a tick, lunch is grey, what runs has a bar at its left. Short ones of up to 10 minutes right after each other are one block, "3 quick ones: …" (`stacks`); a click opens them.

**Dragging** (`drop` in `dayPlan.ts`, tested):
- From the list to the day, along the day, and back to the list (its time is gone). Steps of 15 minutes, 5 with Shift. While he holds it, the block says its times.
- The length is the task's own; 30 minutes only when it has none. The lower edge drags the length, in steps of 5.
- What he drops stays where he dropped it. Other tasks that are in the way move, as little as they have to. **While he still holds it they are shown at their new place with a dashed line.** Meetings, plans and lunch are never moved by something else. Dropped on a meeting, it lands at the nearer end.
- Nothing lands before now or after his sleep. A task that has no room any more goes back to the list, and the message says so.
- Esc puts it back. No overlapping: one thing at a time.
- Without a mouse: the block has focus, arrows move it by 15 (Shift: 5), Delete takes its time away, and Set time does all of it with the keyboard.

**Set time** (`read12`): "330", "3:30", "3.30pm", "3p", "15:30". Without am or pm it is the next one that comes while he is up. The time it understood stands above the field while he types; Enter sets it.

**Fit the rest in** (`fitAll`): everything from *No time yet* into the first free places, starred ones first, then the order of the list. One Undo for all.

**Lunch** is a block of its own each day at the usual time from My day. Moved, made longer or taken off, it is so for that day only (`day_facts`, kind `lunch`, value `HH:MM/min` or `off`). `busy.ts`, the mentor's day, scenes, widgets and the watch read that first.

The mentor's morning stays at `/plan`; its last page is this page.

## 2. When he is done, instead of how much
`finishAt` and `canWait` in `finish.ts`, tested.
- At the top of the day: **"Done around 9:40 pm"**, under it "You wanted 8:00 pm", or "You wanted 8:00 pm. It fits". Plain ink, never red, no "too much".
- *You wanted* is new in My day: **Done with the day by**, first the end of work.
- It counts what runs, all tasks for today with and without a time, meetings and lunch in between. A task without a length counts as 30 minutes, or what his past says (`real`).
- When it is later than he wanted: **Move 2 to tomorrow**. It opens a card with the names and lengths and "Then you are done around 7:50 pm". A tap on one keeps it. Then "Move 2" or "Leave it". Never offered: starred ones, due today, somebody waits, with a time he set himself while others would do.
- It asks no "What got in the way?" for these.
- The same line on the phone's Today and on the page of a new task ("Done around 9:40 pm with this one").

## 3. No limit, and what counts
- **The limit of seven goes**: `capPerBox`, `canAddToBox`, `BoxFullError`, `BoxFullSheet`, `useBoxFull`, the `full` and `note` answers of `captureTarget`, their texts and tests. Lists scroll. A quick note is always saved as a task.
- **The star is his alone.** A new task for today goes to box 3, however long it is, unless he stars it (box 1). Box 3 is called **Also today**. Points in box 3: 15 up to 15 minutes, 25 above. Existing tasks stay where they are.
- **Meetings are part of today.** Every timed event of the calendars he shows, that is not already a task or a plan. They stand in the day and in "What comes next", with a tick.
  - The line under the date: **"11 to do, 6 meetings"**; done with both: "All done". Two numbers, never one total. The same on phone, laptop, pop-up, widgets, watch and in the evening note.
  - A tick opens: **I was there** (15 points, once per event and day; ledger `meeting`) or **Not for me** (gone from today; for one that repeats: *Only today* or *Every time*, undone in Settings, Calendars). Life Tracker never changes the calendar.
  - Not ticked, it goes quietly when its day ends. Never in From before, never asked about, never in "Why things slip". All-day events and declined ones don't count.
  - Kept in `day_facts` (kinds `met:<event key>`, `notme:<event key>`), so it syncs without a new table; *Every time* in settings.
- **Old ones go to Someday by themselves.** In From before for five days without a touch, not starred, no "done by", not held, not from the calendar: into Someday when the day is settled. Someday says once "3 came here this week" with **Bring them back**, and Sunday's talk mentions it. No points change.

## 4. Adding
One line everywhere: the list on the laptop, Ctrl K, the pop-up, the page behind + on the phone. `parseQuickAdd` learns: a bare number at the end is minutes ("Call Asha 15"), when there is no other length or time in the line; "for 30 min".
- **Phone (+)**, page 03: the name, the length, then **Take it up now**, and under it **Later today**, **This week**, **Someday**. One tap saves. A day, done by, work or personal, star, steps and "Keep reminding me" are under More. With a time or a day in the line the button says "Add at 7:00 pm". "Find me a time" is gone: Later today puts it on the list, and *Fit the rest in* finds the time.
- **Laptop list:** Enter adds it to No time yet and the line is empty for the next. Ctrl Enter takes it up now.
- **Pop-up**, page 05: the same line, Take it up now, and the three others. Enter is later today, Ctrl Enter is now. `CapturePicker` goes. Work or personal is chosen by the hours, as before.

## 5. Take it up now, and back again
- It starts the task's clock at once, with its own length (else his clock length). What is on is paused, never lost: its minutes are written, its time left is kept (`focusPaused` gets `line` and `at`).
- **The way back is big and plain**: "Back to “Annual report”. You were at: the numbers on page 3" with *Go on*. It stands on the Now card on phone and laptop, in the pop-up under what is on, and on the watch after Done. The line is what he typed, else the open step, else "the start".
- One waits at a time. When he takes up a third, the first goes to No time yet with "was at …".
- After Done on the second one, the first thing offered is the way back, before anything new.
- At the end of the day an unfinished one is an open task like any other.

## 6. The clock goes on past its end
At zero it counts up, quietly: "3 min over". No colour, no sound of its own; the extra minutes count as focused time, at most `overrunMaxMin`. "How's it going?" comes at zero as before. The ring stays full.

## 7. The pop-up
Page 04, 05 and the model. It replaces `Strip`, `OpenPanel`, `MentorBox`, `TaskView`, `ThenView` where they differ.

**Three sizes**, the last one is remembered:
- **Tiny:** the round picture with its ring, and the minutes left under it. A tap makes it small. A dot on the ring when something waits for him.
- **Small:** the strip with picture, time, title, pause, Done, and **…**
- **Open:** the picture (dragging it moves the pop-up), what is on, Done, +15 min, Help me; the way back; the add line; the next four of the day with ▷; "Move things in the app". No dragging of tasks in here.

**…** opens *Size and hiding*: the three sizes; **See-through when I don't use it** (80% after 10 seconds without the mouse, full at once when it comes near); **Not seen when I share my screen** (`set_content_protected`, on at first; it is then not in his own screenshots either, say so under the switch; if Windows refuses it, the switch isn't there); **Hide it**: 30 minutes, Until my call (named after the next event, back 5 minutes before it), Today. × is the same as 30 minutes. The Life Tracker button in the tray brings it back.

**Edges.** Within 24 px of an edge of the work area it sits at 8 px from it. It opens away from the edge it is at: at the bottom upwards, at the right leftwards. The place is kept for each screen; a screen that is gone puts it back on the main one. The size is measured before it is shown, as in round 3.

**Ctrl Shift Space** opens the add line as before. **Ctrl Shift L** shows and hides it; both can be changed or switched off in Settings, This laptop. A key that another program has: say which one didn't work.

**The mentor is always there.** A tap on Ro's picture asks "What do you need?" (`call`): *Pick one thing for me*, *I'm stuck*, *Something came up*, *Ten minutes off*, *My day slipped, fit it in again*. Also on the phone and the laptop: a tap on Ro in the picture of Today. A little secret under the finger wins. For keyboard and screen readers there is a real button, "Call the mentor".

**At the end of a clock:** **+5**, **+15** (the main one), **+30**, **It's done**, and under them *I'm stuck*, *Something else*, *Ask in 5 min*. After an hour in one go *Ten minutes off* is the first.

**All answers stay in the pop-up.** Stuck, its four ways out, something came up with its times and his own time, picking another task, the last look with its three ticks, "Shall we pick one thing?" with the suggestion itself. `openInMain` stays only for: Open the app, a plan's day or a film, the steps editor, closing the day, Sunday's talk.

**How a question comes.** The ring glows for 5 seconds, then the card comes. It never takes the keyboard. While he types it waits until 10 seconds without a key or click, at most 2 minutes (`GetLastInputInfo`; only the time since the last input is read, never what he types). Not while the pop-up is being dragged or he writes in it.

## 8. The pop-up and the app are one
- **There is always exactly one place on the laptop that asks.** App in front: the question stands in the Now card on Today, and on other pages as the same card at the lower right. App not in front: the pop-up. This ends "the mentor doesn't ask while the strip is hidden" from round 3 § 15. An open question moves along when he changes windows, half filled in answers too.
- What he picks, pauses, moves or answers in one shows in the other within a second, without loading a page.
- *Open the app* brings the window to where it was. It never changes its page, except when he asks for something that has one.
- A click in the pop-up doesn't bring the app in front, and the pop-up stays on top without taking the focus.

## 9. The phone
Page 03. The bar at the bottom stays: Today, Tasks, +, Plans, Shelf.
- **Today:** the same picture and card. New: the line "11 to do, 6 meetings"; the way back under the card's button; in *What comes next* the first line is "Done around 9:40 pm".
- **Your day** (`/day`, a tap on What comes next; replaces See the whole day): above the day, below the list, the same component as on the laptop. **Hold a row for a quarter of a second, then drag it up**; blocks in the day drag at once. A short tick in the hand at each step (`navigator.vibrate`, off with reduced motion). Near the edge the day scrolls along. *Set time* and − + in the opened row do the same without dragging. Scrolling with the finger never drags by mistake.
- **Tasks:** the three lists with the same rows. On the laptop the three columns, no limit.
- *Something came up*, *stuck* and the end of a clock have the same answers as the pop-up.

## 10. Twelve hours
Everywhere he reads a time: "3:30 pm", "11 am" on a line of hours, "1:00 to 1:30 pm", "11:30 am to 12:15 pm" (`say12`, `hour12`, `span12`). Phone, laptop, pop-up, widgets, notes, tray, wrap, exports he reads, watch app and faces (`hourFormat="12"`, whatever the phone says).
- He may type both ways everywhere.
- **Kept as HH:MM** in the database, in notes, in the snapshot and in backups. Only what is shown changes. The time zone stays Asia/Kolkata.
- Kotlin has the same function in `watch-shared`, with the same test cases as `clock12.test.ts`.
- `COPY.md`, `messages.json` and the example of the wrap follow. A test looks through every screen, note and widget for a time in 24 hours.

## 11. The mentor's lines
`docs/mentor-lines.json`, copied at build like `messages.json`; the single sentences in `src/content/mentor.ts` for these moments go.
- **Never the same twice in a row:** the line used longest ago comes, for each moment and world. Kept on the device. Same line on all devices for one question: it goes with the question.
- `start`: when a clock starts, for 6 seconds on the Now card and the strip. `waits`: when something is paused for something else. `call`: when he taps Ro.
- `recall`: at most once a day, only at the start of a task or in the morning, only for a task that slipped in the last 7 days with that reason. One that isn't true any more is never said.
- What the mentor says about a list longer than an hour, quick ones, finishing and the rest stays as in `COPY.md`.

## 12. The watch buzzes, and says so
**What was wrong** (seen in his data on 28 December): the watch asked four times and told the phone "asked", and he felt nothing.
- `Asks.buzz` ends quietly when it may not notify, and "asked" is sent all the same.
- It leaves the buzz to the notification channel, and to a full-screen intent, which Wear OS doesn't support. A vibration from the background without attributes is dropped by Android.

**The way now**, the same for questions, tasks with a time, time to leave, meetings and the test:
1. At its time the alarm's receiver holds a short wake lock and **vibrates itself**: `VibrationAttributes.USAGE_ALARM`, three short pulses for a question, two for a task or meeting, one long one for the end. The channel gets a new id (Android doesn't let an app change an old one) with importance high and no vibration of its own, so it never buzzes twice. The old channel is deleted.
2. An alarm vibration goes through Do not disturb, so the watch asks first (`quiet`, theatre mode, bedtime, on the charger, notifications off, questions switched off): then no buzz.
3. **It reports what happened**, for every kind: `rang:<key>` or `silent:<key>:<why>`. "asked" is sent only after a real buzz.
4. **The phone waits 20 seconds.** No `rang`, or a `silent`: the phone rings itself, and its second line says why: "Your watch is in Bedtime mode." This works with the app closed (`Notes.kt`; `rang` already does it for tasks) and is there also when "A note on this phone" is off: a new switch, **When the watch can't**, on at first.
5. The question goes to the watch as a data item, not a one-off message, so that it arrives after a gap.

**What rings:**
- A task whose time falls in a meeting rings when the meeting ends, however long it was: "Call the bank, from 3:00 pm". (`until` dropped it after 20 minutes.) Three at the same time are one buzz with three names.
- **Meetings:** 5 minutes before, on the watch, else the phone. Title and "in 5 minutes", button *I'm there*. Not counted in the six a day, not while he is in the one before it that ends later. A switch in Settings, Reminders.
- The six a day are for "How's it going?" after a quiet hour and the app's own ideas. The end of a clock he started always rings.
- **Keep reminding me**, under More of a task: when nothing is answered, three times, 10 minutes apart. Off at first.

**Settings, Watch:** the last five, with what happened: "3:00 pm, Call the bank: buzzed", "4:10 pm: the watch was charging, the phone rang". *Buzz my watch now* takes exactly this way.

## 13. Make sure it reaches me
Settings, This phone, and once after this update: one page, one row for each, green tick or "Fix": notifications; exact alarms; battery "Unrestricted"; Samsung's *Never sleeping apps* (can't be read: opens the page, he ticks it himself); live updates (§ 14); watch connected; notifications allowed on the watch; the watch's modes. At the end *Send me a test* to both. Only what is missing is shown, and it never comes back by itself unless something breaks.

## 14. What is on now, in Samsung's Now Bar
`ClockCard.kt` asks for a live update on Android 16: `POST_PROMOTED_NOTIFICATIONS` in the manifest, `setRequestPromotedOngoing(true)`, `ProgressStyle` in the world's colour, a short text of the time left, Done and Something came up. No custom view, not colorised, the channel stays quiet. `canPostPromotedNotifications` false, or an older Android: the card stays as it is today. Past the end it counts up. Look up the current androidx version for it first.

## 15. The game, simpler
- **One number: points.** XP isn't shown anywhere any more. **Level = all points ever earned**, 1,000 for each; spending never lowers it, Undo does. An award that gave only XP gives that number as points; one that gave both gives its points. Nobody's level goes down with the update: the level he has is the floor.
- The `ledger` stays as it is. New rows write `xp_delta` = `pts_delta` for awards, 0 for spending. Badges that counted XP count points.
- **Double-XP hour goes.** One he holds comes back as its price in points, once.
- **Freezes are earned:** one for each week, Monday to Sunday, with at least five good days. Two at most, three after the 50-day badge. Not for sale. Those he has stay.
- **A streak comes back:** missed a day without a freeze, and the next day is a good day: the streak goes on, the missed day is marked, no points. Once in 14 days. "Do three of four today and your 12 days are back." *Streak repair* leaves the shop.
- Treats are only his own. Rest day and Start small again stay.
- **"What got in the way?"** is asked the second time the same task slips, not the first. The first is counted without a question. In the evening the one question is for a task that slipped before; if there is none, no question.
- *Why things slip*, twelve weeks: under More on Your week.
- *Still open today* gets **In 30 minutes** next to its buttons. Skipping it costs nothing and isn't counted.

`RULES.md` and every test follow. He starts fresh around 1 January: "Start fresh" clears the floor too.

## 16. One find a month
Twelve small drawings in `design/round-4/finds/`, one for each month, in all three worlds. The file's number is the month.
- It stands where the briefcase can stand (`CASE`), another of its places each week, never in the same one as the briefcase. Not in a picture without a place. `secretSpots.test.ts` checks every place.
- Found with a tap: "The kite. January's find." In *Little secrets* a row of twelve, those to come as "?", those missed stay open for next year. No points, never announced.
- Names: the kite, the balloon, the colours, the mango, the ice gola, the umbrella, the paper boat, the spinning top, the modak, the marigold, the diya, the star lantern.

## 17. Shelf
- **Games:** three lengths from the look-up (`comp_main`, `comp_plus`, `comp_100`): *The story*, *And extras*, *Everything*. He picks what he plays for; hours left, the finish date and "Find me one" go by it. By hand as before.
- **Books and games, finished:** two taps, both can be skipped: *Mood* (light, tense, warm, sad, strange) and *Pace* (slow, steady, fast).
- **Find me one for tonight** also uses the time left until his sleep, and what he liked lately: the same mood as his last finished one with "more like that", or a different one.

## 18. Time to get there
- On an event or plan, *Time to get there*: none, 15, 30, 45 min, 1 hour. For an event that repeats, each time. He sets it by hand; no maps.
- It is a hatched block before it in the day: nothing is planned there and nothing pushes it. "Time to leave" rings at its start instead of the 5 minutes before.
- **Bag:** a new trip or gym of a kind he had before offers *Same bag as last time*.

## 19. Small ones
- Every move in the planner slides (200 ms, ease out); with reduced motion it fades. A dropped block settles, no bounce.
- An empty list shows Ro resting and one line, never "No tasks".
- **Remove `seed/special-days.json`** and its import: his days are in the database. `specialDays.test.ts` and `widgets.fixtures.test.ts` get made-up days, first run has none. Don't rewrite the history.

---

## Data
One migration, only adding: `tasks.remind_again bool`, `games.plus_hours`, `games.all_hours`, `games.aim text`, `books.mood`, `books.pace`, `games.mood`, `games.pace` (`plans.travel_min` is there already). Settings: `stop`, `travel` and `notMine` by event key, `popup` (per device: size, place, fade, share, keys), `watchFallback`, `meetingBuzz`. `day_facts`: `lunch`, `met:*`, `notme:*`, `tucked`. New columns and settings are read with a default, so that an app that isn't updated yet doesn't break. "Start fresh", backup, import, "Only my own things" and `onlyMine.test.tsx` cover all of it. RLS as everywhere.

## Order
Each step ends with green tests and its own commits.
1. Rules: `dayPlan`, `finish`, `clock12`, no limit, star, meetings, tuck, back to, earned freezes, points only. Migration.
2. Twelve hours everywhere.
3. The planner on the laptop, then on the phone. Adding. Take it up now.
4. The watch and the phone's fallback, meetings, the check page, the Now Bar.
5. The pop-up, then pop-up and app as one.
6. Lines, finds, Shelf, travel time, bags, small ones.
7. Docs, screenshots, checks of the whole.

## Done when
1. Dragging: every rule of § 1 has a test in `dayPlan.test.ts`; a Playwright test drags from list to day, along it and back, on the laptop with the mouse and on the phone by touch; scrolling the phone's list never drags.
2. A task can be added to a day with 30 others, from every place that adds.
3. The numbers "to do" and "meetings" are the same on phone, laptop, pop-up, widgets and watch for the same day (one function, a fixture both languages read).
4. "Done around" is right for a day with meetings, lunch, a running clock and tasks past midnight.
5. Taking up a second and a third task loses no minute and no task; the way back works after a restart of the app.
6. No screen, note, widget or watch text shows a time in 24 hours.
7. With app and pop-up open, each question is in exactly one place, also while he switches windows; no answer of the mentor opens the big window except the ones named in § 7.
8. The pop-up: three sizes, four edges, two screens, bigger words, three worlds: never cut off, never outside the work area.
9. The watch: tests for every reason of `silent`, for the 20 seconds, for a meeting longer than the task's time, for three at once. The emulator run shows `rang` after the alarm with the app closed. On the wrist only he can feel it: it is the first line of his list.
10. His level is not lower after the update; no text says XP; the shop sells only his treats.
11. No text anywhere says that a box or a day is full.
12. `npm test`, types, screen tests at 1920 × 1048, 1536 × 816, 1440 × 900 and 390 × 844 in three worlds, by day and by night, both builds.
