# Product spec

What the app does, screen by screen. How it looks is in `DESIGN.md`, the numbers are in `RULES.md`, the tables in `DATA-MODEL.md`.

**First run:** three short screens (look, targets, permissions), each skippable. The first one also has "I already have an account, sign in": your saved settings come down and the rest is skipped. In Settings every page stands alone: if one can’t open, the others still do.

## Who and why
One user with ADHD who wants daily habits, work tasks, books and games in one place, with game-style rewards that make finishing things feel good. Used on a Samsung Android phone (with a Galaxy Watch via Samsung Health) and a Windows laptop used mostly for work. Data syncs between both.

## Principles (everywhere)
1. **One main thing at a time.** What is now comes first; the rest is smaller or one tap away. Few words, no instructions on show.
2. **Make time visible.** The day is a route; timers are a dial; "time left" instead of clock times.
3. **Shrink the first step.** "Break it up" turns a task into steps you type yourself, and shows only the next one.
4. **Reward at once.** Points and XP land the moment something is ticked, with a short animation and sound (both optional).
5. **No shame.** Missed days are plain, never red. Nothing is called failed or overdue. Coming back is rewarded. +10 min is a normal choice.
6. **Capture instantly.** Quick add on every device, sorting later.
7. **Low friction.** Tick from widgets and the panel without opening the app.
8. **Calm controls.** Quiet hours, nudge style, Reduce motion.
9. **No AI anywhere**, no paid services, no ads, no accounts at game companies.

## Three worlds
**Vice Nights** (sunset bay), **Skyline** (night city) and **First Light** (black and gold). Same layout, same words for places and buttons in all three; only the scene, colours, fonts, corners, the route drawing, the timer dial, the character lines, badge names and the currency word (pts, tokens, CR) change. The choice syncs. **Ro** and **Ar** are the couple in all three, dressed for each. The partner's real name comes from Settings and is used in plans, notes and reminders; the character is always Ar.

## Places
Five tabs: **Today, Tasks, Shelf, Us, Me**. From 1000 px wide the tabs become a rail on the left and every place has a wide layout.

| Address | Screen |
|---|---|
| `/` | Today |
| `/focus/:taskId`, `/goodnight`, `/live/:id` | Focus, Goodnight, Date day or Movie night happening now (full screen, no tabs) |
| `/tasks`, `/tasks/new`, `/tasks?task=…&steps=1`, `/tasks?capture=1` | Tasks, New task, a task's sheet (and its steps), Quick add ready to type |
| `/shelf?tab=now\|books\|games` | Shelf |
| `/us`, `/us/days`, `/us/days/:id/plan`, `/us/plans`, `/us/notes` | Us, All special days, Date plan, Plans, Partner notes |
| `/me`, `/me/treats`, `/me/badges`, `/me/time`, `/me/secrets`, `/me/settings` | Me and what belongs to it |
| `/plan`, `/quick-note`, `/panel` | Plan the day, the Android Quick note, the floating panel |

Old addresses (`/books`, `/games`, `/shop`, `/achievements`, `/settings`, `/time`, `/more`, `/special`, `/plans`, `/partner`, `/capture`) still open the right place: notifications, shortcuts and old links use them (`MOVED` in `src/app/App.tsx`). Deep links are `lifetracker://<address>`.

### Today
- **The scene** on top: Ro doing what fits the moment (rules in `src/rules/scene.ts`), including the 14 scenes for trips and outings while a plan is on. The date, "4 left, about 2 hours", points (opens Me). Birthdays and anniversaries show under the date. Tap Ro for his line and the next small thing: do it now, or "Remind me in 10".
- **Every day:** steps, push-ups, plank and read as rings. Tap to tick push-ups; plank offers Done or a 60-second timer; read opens the page stepper; steps shows the count, a manual entry and when the watch last synced. Everything has Undo. If Samsung Health shares nothing, a card explains how to turn it on.
- **The route:** the day in time order. "2 done this morning" folds away what is finished. The **Now** card has the title, step progress, the next step, points and Start. Later things follow with their times (tasks with a time, plans, calendar events, date days, movie nights), then "Whenever" for things without one. Now is the task you pinned ("Do this now", Switch on the panel), else the timer's task, else the most important one. No time known: no time shown.
- **+** adds a task. Once a day in the morning it offers **Plan the day**. After 21:30 "Wrap up the day" opens Goodnight.
- **Date day:** work tasks are hidden and the couple is dressed and ready; Start opens the live screen. **Movie night** the same from its evening. Random cute moments of the couple (switch in Settings).
- **Plans:** the day before a trip, its card with the bag list is on top ("Alibaug is tomorrow. Time to pack."). On the day the card says when to leave home, with "On my way" and "Map"; "The rest can wait" folds away what is less important. The scene is the trip itself while he travels, the plan while it is on. While travelling there are no nudges. Rules in `src/rules/{planKinds,planTime,scene}.ts`.

### Focus
Ro at his desk, the task, the timer dial, the steps, **Pause**, **Step done** (or **Done** without steps), and "Keep for later", which stops the timer, keeps the minutes and leaves the task open. +10 min and Break it up sit in a small menu. While a timer runs elsewhere, a small chip sits above the tabs.

### Tasks
The four boxes stay in the data and the rules; the screen shows them by time: **Today** ("Matters today" is box 1, "Quick ones" box 3), **This week** (box 2), **Someday** (box 4, then parked). Seven per box, with a friendly prompt when one is full: finish, move or park one, or choose another box.
- **To sort:** notes you jotted down, one card at a time. Swipe or tap: Today, This week, Someday. Today then asks "Matters" or "Quick", and Today and This week ask when he will pick it up; Work or Personal is remembered.
- **From before:** open tasks of earlier days, in a quiet group under today's list, also on Today and on the laptop. See `RULES.md`.
- **Quick add** at the bottom understands plain text on the device: "gym at 7 tomorrow", "call mum friday 18:00", "~15 min". It shows what it understood as chips you can change (`src/rules/quickAdd.ts`). With no time typed, one line of times (or days, for This week) can be tapped or skipped. "by friday" is the day it has to be done by.
- Filter: All, Work, Personal. Search finds tasks and notes.
- **New task:** title, list, **When will you pick it up?**, box, rough time, steps, "Has to be done by". The question has to be answered: Today, Tomorrow, Pick a day or Not sure yet, then a time from his hours (Morning, Afternoon, Evening, Late, each with its clock time), the first free gap picked for him, "Pick a time" or "Any time" (`WhenPicker`, `src/rules/when.ts`). It is a plan, not a promise: when the time passes nothing looks late. It writes `plan_day` and `plan_time`; "Has to be done by" is `due_date`, empty at first. Tap a time on the route or in the task sheet to change it.
- **Task sheet:** done, start, do this now, edit, steps, when, done by, move, park, delete, time spent.
- **Steps** are typed by hand: add, edit, a rough time (2, 5, 10, 15, 25 min), drag or move, swipe away, tick (+5 XP).

### Shelf
Ro reading. **Now:** the current books and up to three games, each with cover, progress and a quick button (pages, or +1 hr, with Undo). **Up next** covers and **Pick one** (a random pick: "Another" or "Start this"). **Books** and **Games** hold the lists, search, finished ones, year goals and Add. A book's sheet: page stepper, set page, done-by date, Finished it. A game's sheet: hours against hours to beat, +30 min, +1 hr, add time on a day, session timer, play log, Finished it.
- **Add a book:** Open Library search, barcode scan (Android), or by hand. **Add a game:** IGDB search (signed in), or by hand; hours to beat are looked up afterwards and can be typed.

### Us
The couple, days together, the next date day with **Plan it** and **Movie night**, **Coming up** (date days, movie nights, plans, birthdays, anniversaries), and links to ideas for a day, partner notes, all special days, and been and done.
- **Special days:** date day, movie night (together or apart), birthday, anniversary, other; one-off or every year, own reminders. Seeded once from `seed/special-days.json`.
- **Date plan:** stops with time, place and "tickets booked", "Plan's final", and "Clear the day" (moves that day's tasks to the next, with Undo).
- **Live:** Date day ("Everything else can wait until tomorrow", the next stop, End the day) and Movie night (together or apart, minutes in, End the film). Going back shows the app with a small chip to return. Reminders pause.
- **Coming up** (`/us/plans`): the next plan as a picture, then plans and calendar events by date, and a month view. **Add a plan** understands plain words ("Ferry to Alibaug tomorrow 8:15"): what kind (trip, movie, show, dinner, friends, date, beach, trek, match, gym, other), going by (flight, train, bus, car, ferry, two-wheeler), when, "Add to Google Calendar", "Start a bag list", and under More: place, who with, leave home at; every week for the gym. A date opens the date day instead. No points for plans.
- **Calendar events** come from the phone's own calendars, the ones picked in Settings. They have no box and earn nothing; a small calendar mark shows where they are from. Tap one: when, where, which calendar (its name and e-mail address), "Open in Calendar", "Make it a plan" and "Make it a task" (first for a work account). As a task it is there once, as the task: it moves when the event moves, unless he gave it another time; the event deleted, the task stays; the task deleted, the event is back. Life Tracker never changes them. A plan with the switch on gets one event in his calendar; moved or deleted there, the plan follows (deleted: the plan stays, the switch goes off). The laptop gets the events from the phone whenever the app is open there.
- **Partner notes:** likes, loves, enjoys, gift ideas, notes, ideas for a day.

### Me
Ro at home, points, day streak, level, the last seven days, the next treats, badges, little secrets, time, and Settings at the top right.
- **Treats:** your own rewards with a price (claim, edit, add), and power-ups: streak freeze, streak repair, double-XP hour.
- **Badges:** streak milestones and badges with progress; hidden ones show as a mystery.
- **Time:** minutes per task by day or week, and estimate against actual.
- **Settings:** a front page (account, one yellow line when something needs you, then the pages with their current values) and small pages: **Look**, **My day**, **Habits and steps**, **Reminders and focus**, **Calendar**, **This phone** or **This laptop**; at the bottom Back up, Report a problem and About. On the laptop the list stays on the left. "Add or find anything" finds every setting by its old and new name, and old links open the right page (`src/app/settings/pages.ts`). Partner name, special days and notes are in Us; Time is in Me.
- **Start fresh** (About, `src/app/settings/FreshPage.tsx`): clears everything he did, on all devices and online. One page says what goes and what stays, with a switch each to clear settings and hours, special days, notes about the partner, books and games, and his own treats too. **Keep my hours and pages** is on when the page opens: books and games that stay keep their page, hours and status; the play log and the reading log still go. A backup file is saved first (Android's "save as", the laptop's, or a download he confirms); without it, or without a connection when signed in, nothing is cleared. Then he types FRESH. The way back is that file, with Import. Google Calendar is never touched. The step count starts again from today's number, and days before it count for nothing.
- **My day:** awake 9:00 to 2:00, work 11:00 to 23:00, on a bar to drag or as times to type. Everything that depends on the hours follows it (`src/rules/myDay.ts`). Someone who used the app before is asked once, "Is this your day?".

### Goodnight
Ro asleep, what got done today, points today, the streak. What is still open from Today is offered one by one: Tomorrow or Someday. **Goodnight** closes the day view. It changes no points. **Remember this day** (a heart) marks the evening for the yearly wrap.

Right after he moves something that slipped, here and on "Still open today", one line asks **What got in the way?** with six answers and Skip; from the second time on also "What would have made it easier?". Nothing waits for an answer, moving several at once asks nothing, and Undo takes it back. What is still open at Goodnight is written down as slipped (`src/rules/slips.ts`).

### Plan the day
Three small steps, each skippable: sort new notes, pick up to three things that matter, give them times (gaps inside work hours are suggested).

### The little secrets
Five in each world, fifteen in all, worked out from the date, the time and what you did (`src/rules/secrets.ts`). Found by tapping them in the picture on Today (the secret station and scan mode by holding the car or the scale of the task that is on, the lasers while the shelf looks something up); You counts them and gives a hint. They give no points and nothing ever needs them. Every one has a place in every picture of an ordinary day (`src/scenes/secretSpots.ts`), indoors and outdoors.

## Laptop
- Rail with the five places and Settings. **Add or find anything** (Ctrl K) finds tasks, books, games, days and settings, and adds tasks with the same quick-add text.
- **Today:** a wide scene with Ro standing at the current time, his hours (9:00 to 2:00, from My day) under it with the day's things hanging from them, then three columns: Now; every day, whenever, to sort; next date day and on the go.
- **Tasks:** To sort, Today, This week, Someday side by side. Drag between them, or keys: N new, T today, W this week, S someday, Space done, F focus, arrows to move, ? for the list.
- The main window opens at 1280 × 820 and remembers its size. Closing it hides it to the tray.

### Floating panel (Windows)
Always on top, 360 px wide, as tall as it needs up to 640; the tiny version is one line with Ro's face. Drag it anywhere; it remembers the place and starts with Windows (a switch in Settings).
- The scene, **Now** with the time left, Pause, Step done, +10 min, its steps, Switch (pick another task), two next things, a box to jot something down, the work-day bar.
- **Ctrl+Shift+Space** shows it ready to type. × hides it for 30 minutes. Tray menu: show panel, open app, pause nudges for an hour, quit.
- After 50 minutes of focus (a setting) Ro suggests a break. It never blocks.

## Phone extras
- **Widgets:** Today (4×4, and 4×2 when smaller), Date day (4×2 and 2×2), Days together (2×1 and 1×1). See `DESIGN.md` "Widgets". A tick on a widget shows at once and is counted, through the rules, when the app next opens. Only push-ups, plank and the task shown can be ticked.
- **Quick note:** its own launcher entry, a long-press shortcut, and the digital assistant slot (Samsung side button). One line, then add it to tasks or to partner notes.
- **Watch:** the face **Round trip** on a Galaxy Watch (Wear OS 6). The road round the edge is the day from 9:00 to 2:00, the car is now, the dots are the timed plans, tasks and calendar events, under the next one it says how many tasks are left, and inside it Ro does what fits the hour. It follows the theme and changes by itself on date days and movie nights. Tapping the next plan opens it on the phone. Settings, Watch: which watch, which face, when plans were last sent, "Send to my watch"; not shown on the laptop. With nothing timed any more it says how many are to do, and never "Free day" while something is open. Calendar events of the picked calendars are on it like plans. With the wrist down: time, next plan and the watch's battery. Putting it on the first time: `WATCH-INSTALL.md`.
- **App icon:** follows the theme and special days (two switches). The laptop always shows Ro's face.

## Notifications
Planned ahead by `src/rules/notify.ts` and rebuilt on open, resume and every change. A morning line at 08:30, or when he wakes if that is later; nudges at fixed slots, at most every 90 minutes and capped by nudge style (3, 6 or 10 a day): in work hours only while a work task is open, in the evening only while a habit is open; bedtime 30 minutes before he sleeps (1:30); special days as in `RULES.md`. Quiet hours hold everything except bedtime and the 23:30 birthday reminder. On the laptop the panel sends them as toasts.

**Still open today** (21:30, `src/rules/evening.ts`): what is open is put into words when it fires, so what was ticked in a widget with the app closed is not in it. On the phone Android does that itself (`Evening.kt`, from the widgets' snapshot). A tap opens `/evening`: each open task with "Do it now", "Tomorrow" and "Pick a day", the habits, and From before.

## Data sources
- Sleep, only when he switches on "Sleep from my watch" (Settings, Habits and steps): when he fell asleep, from Health Connect, read on open and resume. Without it the tap on Goodnight counts.
- Steps: Health Connect (Samsung Health writes the watch's steps there), read on open, on resume and every 15 minutes, also in the background. A reading never lowers the count. A manual count is allowed.
- Books: Open Library (no key). Games: IGDB through the Edge Function `igdb-search`; hours to beat through `hltb-lookup` (unofficial: any failure means you type the hours).

## Out of scope
iPhone, PlayStation account linking, social features, real payments, anything with AI. Settings carries the line: "Personal, non-commercial project. Not affiliated with any game publisher."
