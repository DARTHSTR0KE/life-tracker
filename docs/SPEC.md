# Product spec

What the app does, screen by screen. How it looks is in `DESIGN.md`, the numbers are in `RULES.md`, the tables in `DATA-MODEL.md`. A number like [24] is the page of the approved design in `design/new-look/pages/`; a number like [r3-05] is a picture in `design/round-3/pages/` and wins over it. Every word the app says is in `COPY.md`.

## Who and why
One user with ADHD who wants daily habits, work tasks, books and games in one place, with game-style rewards that make finishing things feel good. Used on a Samsung Android phone (with a Galaxy Watch via Samsung Health) and a Windows laptop used mostly for work. Data syncs between both.

## Principles (everywhere)
1. **One card, one button.** What is now comes first; the rest is behind it or one tap away. Few words, no instructions on show.
2. **Make time visible.** How long, how much is left, when to leave; the day as a line on the laptop.
3. **Shrink the first step.** Steps are typed by hand, and only the next one shows.
4. **Someone asks.** A mentor plans the morning with him, asks how it goes and holds what was interrupted. Fixed rules and sentences, no AI.
5. **Reward at once.** Points land the moment something is ticked, with a short animation and sound (both optional).
6. **No shame.** Missed days are plain, never red. Nothing is called failed, overdue or late. Coming back is rewarded.
7. **Capture instantly.** A quick note on every device, sorting later.
8. **Calm.** At most six questions and notes a day, none in a meeting, while he sleeps, or while something for two is on. What he gave a time himself rings on top of that.
9. **No AI anywhere**, no paid services, no ads, no location, no accounts at game companies.

## Three worlds
**Vice Nights** (sunset bay), **Skyline** (the city from its roofs) and **First Light** (a harbour in brass and stone), each by day and by night. Same layout, same words for places and buttons in all three; the pictures, colours, fonts, corners, the progress line, the habit dials, badge names, the mentor and the currency word (pts, tokens, CR) change. The choice syncs. Day and night follow the sun in Mumbai, or stay as he sets them.

**Ro** and **Ar** are the couple in all three. The partner's real name comes from Settings and is used in notes, birthdays and reminders only; in pictures, plans and texts about her she is always Ar. The mentors are Dom Costa, Doc Ila and Colonel Rane.

## Places
On the phone a bar at the bottom: **Today, Tasks, +, Plans, Shelf**. The points at the top right open **You**. From 1000 px wide a menu at the top and the laptop's own Today and Tasks.

| Address | Screen |
|---|---|
| `/` | Today [24], [33], [50]; on the laptop the planner [r4-01] |
| `/day` | Your day on the phone: the planner [r4-03] |
| `/plan`, `/plan/:step` | The morning with the mentor [18] to [23] |
| `/focus/:taskId`, `/focus/book/:id` | The clock [25] to [31] |
| `/fits` | What still fits [32] |
| `/tasks`, `/tasks/new`, `/tasks/sort`, `/tasks/:id` | Tasks [37], Add a task [34] [35], Sorting notes [38], One task [39] |
| `/shelf`, `/shelf/all`, `/shelf/add`, `/shelf/find`, `/shelf/book/:id`, `/shelf/game/:id`, `/shelf/comic/:id` | Shelf [40] to [44], comics [r3-14] |
| `/us`, `/us/plans`, `/us/plans/new`, `/us/plan/:id` (`/edit`, `/bag`), `/us/live/:id`, `/us/been` | Plans [r3-07], Everything ahead, Add a plan, a plan [45] to [54], Been and done. The addresses keep the name from before, so old links and widgets go on working |
| `/us/days`, `/us/days/:id`, `/us/two`, `/us/notes`, `/us/ideas` | Birthdays, one day, The two of you [r3-07], Things about Ar [56], ideas from them |
| `/me`, `/me/treats`, `/me/badges`, `/me/time`, `/me/secrets` | You [57] to [61] |
| `/me/why`, `/why` | Why things slip [152], the talk on Sunday [147] to [151] |
| `/me/year`, `/year/2027`, `/year/example` | Your year, the yearly wrap [129] to [145] [153], its example |
| `/me/settings`, `/me/settings/:page` | Settings [62] to [70] |
| `/evening`, `/goodnight` | Still open today, Close the day [71] to [73] |
| `/quick-note`, `/panel` | Quick note [36], the pop-up on Windows |
| `/saved/:id` | What a plain reminder was about, after "Show it" (Only my own things) |

Old addresses (`/books`, `/games`, `/shop`, `/achievements`, `/settings`, `/time`, `/more`, `/special`, `/plans`, `/partner`, `/capture`, `/live/:id`, `/us/days/:id/plan`) still open the right place: notifications, shortcuts and old links use them (`MOVED` in `src/app/App.tsx`). Deep links are `lifetracker://<address>`.

**First run** [12] to [17]: six screens (sign in, world, hours, habits, what the app may use, the mentor), each can be left out. Signing in on a new device brings the saved settings down and skips the rest.

### Today
- **The picture** fills the screen and shows what is on: work, a call, lunch, a walk, a game, the ferry, sleep. `src/rules/scene.ts` decides, for every device. When Done changes the picture, it turns in the world's own way.
- **One card with one button** in front: the task, plan, event, walk or book that is on, with its progress. Nothing stands behind it [r3-05]; a swipe brings the next one. In the list below: what comes next, by time (in the evening also the pages still to read), then the four habits. Late at night, when the next thing is for tomorrow, the card is "Good night".
- **Which task is first:** the one he pinned ("Do this now"), else the clock's, else what the mentor's morning chose, else by weight (`RULES.md`).
- **Undo after Done** [r3-05]: the card for something done has an Undo and stays 10 seconds (6 without one). It is there on phone, laptop, pop-up and watch, and gives back exactly what Done gave (`reopenTask`, `RULES.md`). It doesn't say what is next; the list below does.
- **The planner** [r4-01] [r4-03] (`/day` on the phone, Today itself on the laptop): his day by the clock, and what has no time yet beside it (on the phone under it). It says **Done around 6:25 pm** and what he wanted ("Done with the day by", My day).
  - What has no time, This week and Someday are three groups. A row goes into the day by dragging, by typing its time, or all at once with **Fit the rest in**. A block is dragged along the day, its lower edge is its length, dragged back on the list it has no time. On the phone a row is held for a moment first; a finger that scrolls never drags. What is in the way makes room and is shown so before he lets go. Everything is saved at once, with one Undo. Escape puts back what he holds.
  - Later than he wanted: **Move 2 to tomorrow** shows which ones and when he would be done then. Never what is starred, due or waited for. It is no slip, and nothing is asked.
  - Next to a meeting there is its tick: "I was there" or "Not for me" (only today, or every time). His calendar is never changed. What was before now is folded: "2 done before".
  - Lunch is a block like the others: moved, made longer, or taken off for that day.
- **Another one is on:** "Back to “Annual report”. You were at: the numbers on page 3", with *Go on*, on the Now card. One waits at a time.
- **Every day:** steps, push-ups, plank and read as dials. A tap ticks push-ups; plank offers Done or a 60-second timer; read opens the pages; steps shows the count, a manual entry and when the watch last synced. Everything has Undo. If Samsung Health shares nothing, a card explains how to turn it on. Between midnight and his sleep time "Count for yesterday" is under them.
- **A plan on the day** [50]: its card says when to leave, with "On my way"; "The rest can wait" folds the work away. A date day hides work.
- **Nothing left** [33]: the day is done and the app stops asking.
- **An empty list** shows Ro resting and one line, never "No tasks".
- On 1 January the wish from the yearly wrap stands here for a day.

### The mentor
**His lines** (`docs/mentor-lines.json`): the one used longest ago comes, and one question has one line on all devices. As a clock starts he says one for six seconds on the Now card and the strip; when another one was put away for it, that it waits. Once a day, as a task begins or in the morning, he remembers why it slipped in the last seven days (`src/rules/recall.ts`), and only what is still true.

**In the morning** (once when work starts and nothing is chosen, from +, and always at `/plan`), and he can stop after any step: how much of the day is free; everything out of his head; things of two minutes first; "What happens if this waits till tomorrow?" for at most two; one suggestion with its reason and "Another one"; the finish line (a rough version, one part finished, ready to send).

**The clock** runs 20 minutes (his number). It shows the step, the time left, "Step done" or "Done", and always "I'm stuck" and "Something came up". Pause, +10 minutes and the steps are under More.
- It ends: "How's it going?" Another 20, stuck, done, something came up. After an hour the first answer is ten minutes off.
- Stuck: too big, boring, not good enough, lost the thread. Each has its own way out.
- Something came up: when it should come back, with three real moments of this day or **My own time** (a day and a time he types) [r3-04], and one line where he was. It is held until then.
- The last bit: three small ticks before it goes out. Then one next thing, or ten minutes off.
- When the day slips [32]: the old plan is gone and one small thing fits.

**When it asks:** at the end of a clock, when something held is due, or after a quiet hour, at most six times a day (`src/rules/mentor.ts`, `nextAsk`), with a buzz on the watch. At the end of a clock the watch offers "+15 min", "Done" and "Ask in 5 min". An answer on one device closes the question on all of them.

**One card, one place** [r4]. The question is the same card everywhere (`AskCard.tsx`): +5, +15, +30 and It's done, under them I'm stuck, Something else, Ask in 5 min. On the laptop exactly one place asks: with the app in front the Now card on Today, or the lower right on other pages; else the pop-up, whose ring glows for five seconds first, and which waits while he types (two minutes at most). A question moves along when he changes windows, half filled in answers too (`talk.ts`). On the phone it is a sheet over Today; waved away, it comes back in five minutes.

**Call the mentor:** a tap on Ro in the picture of Today or in the pop-up asks what he needs: pick one thing for me, I'm stuck, something came up, ten minutes off, my day slipped. A little secret under the finger wins. For keyboard and screen reader there is a button.

### Tasks
Three lists: **Today**, **This week**, **Someday**. The four boxes stay in the data and the rules: Today is box 1 (starred) and box 3 ("Also today"), This week box 2, Someday box 4, then parked. There is no limit. Where all four are shown they are a graph [r3-03]: what matters is further up, what is soon further right, so This week and Matters today above, Someday and Also today below (`BOXES_AS_GRAPH` in `src/components/BoxPicker.tsx`). All, Work or Personal; search finds tasks and notes.
- **Add a task** [r4-05]: type it, say roughly how long, then **Take it up now** (its clock starts, what is on waits), **Later today**, **This week** or **Someday**. "Done around 6:25 pm with this one" stands under it. Plain text works: "gym at 7 tomorrow", "call mum friday 6:00 pm", "~15 min", `330`; without am or pm it is the next one while he is up. With a day or a time the big button says "Add at 7:00 pm". Day, "Has to be done by", list, *Star it*, *Keep reminding me* and steps are under More. It writes `plan_day` and `plan_time`; "done by" is `due_date`. While he tries the idea "a time for everything", it also offers the first gap that is long enough.
- **Old ones go to Someday by themselves** after five days in From before without a touch, and Someday says for a week which (`RULES.md`).
- **Sorting notes:** one at a time, Today, This week, Someday, Something about Ar, or thrown away.
- **From before:** open tasks of earlier days, in their own group and in none of today's numbers. See `RULES.md`.
- **One task:** its steps (add, edit, a rough time, move, tick for 5 points), Start, Move it, It's done; under More: do it now, edit, box, done by, park, delete, time spent. A tap on the tick of something done today opens it again.

### Shelf
On the go with how far he is and a quick button, up next, "Find me one for tonight" (two questions and, once he has finished something, "like the last one or something else"; it uses the time until his sleep and what he liked lately; one suggestion from his own shelf), Add, and everything on the shelf with search, finished ones and year goals. **A book:** the page he is on, when he finishes at ten a day, "Read for 20 min", finished. **A game:** hours against how long it takes most people. All three lengths are looked up (the story, with extras, everything), he picks what he plays it for, and it says "37 hours to go. Around 13 June, the way you play now." Then "Stop me at" a limit for tonight (then it asks), Play, and under More add time, play log, finished. **After finishing** a game, a book or a series one sheet asks how it was: a mood and a pace, or nothing.

**Manga, manhwa and comics** [r3-14] (`FEATURE-COMICS.md`). As many as he follows, on a card of their own, "New chapters", between "On the go" and "Up next"; without one the Shelf stays as it was. New ones first, then by their next day. **+1** marks the next chapter as read, fills the reading habit and has Undo. The page of one: what is next, "I’ve read up to", "Read 214", and under More its day, "Tell me when one is out", "Where I read it" (his own https address), the newest one out, the kind, put it aside, "It has ended, I’m through". Never a count of what he is behind. The app only keeps track: it shows no chapters. New ones are looked up when the app opens or comes to the front, at most every six hours; one he typed in goes on by one on its weekday, "should be out". Without the look-up everything else works.
- **Add:** one line. Books from Open Library, or by barcode (Android), or by hand. Games from IGDB (signed in), or by hand; the hours are looked up afterwards and can be typed.

### Plans [r3-07] [r3-08]
How many plans are ahead; **What's next**, the next plan with Ar, or the next at all; then Everything ahead, Birthdays (friends and family), Ideas for a day out, and **The two of you**: the day they are on, the next round day, the years, her birthday, and Things about Ar. The same date meaning the same thing twice is shown once, with his own words.
- **Add a plan** [47] [48]: what (cinema, movie night, dinner, day out, trip, concert or show, wedding, comic con, friends, gym, something else, or typed: "cinema Saturday 9 pm"), then **who's going**: just me, both of us, friends. The picture changes at once, and it remembers the last answer for each kind. A movie night also asks "Same sofa" or "Each at home". Under More: place, how long to get there, stops, tickets, bag, going by, calendar, every week.
- **A title never has a name in it.** Who goes is the column `who`, a heart in the lists and the picture.
- **Both of us** means: Ar is in the picture, the mentor is quiet while it is on, it counts as a day together, and a day out is a date day with everything that has (`special_days`).
- **The day** [51] [52]: when to leave the house, the stops, ticking them off, "End the day". A movie night each at home counts in from ten, so both press play in the same second.
- **Time to get there** (plans, and events from the calendar, for one that repeats each time): none, 15, 30, 45 min or 1 hour, set by hand. It stands hatched before it in the day; nothing is planned there. "Time to leave" rings when it begins, on phone and watch, in place of the five minutes before a meeting.
- **Same bag as last time:** a trip, a gym or another plan with a bag offers what was in the bag of the last one of its kind, nothing ticked.
- **A trip** [54]: leave by, tickets, packing; the evening before, the packing card is in front.
- **Everything ahead:** the month and the next plans, with calendar events. **Been and done** keeps the days that are over. No points for plans.
- **Calendar events** come from the phone's own calendars, the ones picked in Settings. They earn nothing; a small calendar mark shows where they are from. Tap one: when, where, which calendar, "Open in Calendar", "Make it a plan" and "Make it a task" (first for a work account). As a task it is there once, as the task: it moves when the event moves, unless he gave it another time; the event deleted, the task stays; the task deleted, the event is back. Life Tracker never changes them. What he said "Not for me, every time" to is listed in Settings, Calendars, with "Show again". A plan with the switch on gets one event in his calendar; moved or deleted there, the plan follows (deleted: the plan stays, the switch goes off). The laptop gets the events from the phone whenever the app is open there.
- **Days** (Birthdays and The two of you): birthdays, anniversaries and others, one-off or every year, with their own reminders. Days together count from 17 May 2026.
- **Things about Ar:** likes, loves, enjoys, gift ideas, notes; "Ideas from these" turns them into ideas for a day.

### You
Points to spend, good days this month, and the way to:
- **Treats:** his own rewards with a price, nothing else.
- **Badges:** streak milestones and badges with progress; hidden ones show as a mystery.
- **Your week:** where the hours went, the habits, time per task, his guesses against the clock, what got in the way, and the way to Why things slip.
- **Your year, Little secrets, Settings.**

### Settings
A front page and small pages: **How it looks**, **My day**, **Every day**, **Reminders and focus**, **Calendars**, **This phone** (or laptop), **Watch**, **Only my own things**, **Start fresh**. What the design does not show is under "More" on the page it belongs to. On the laptop the list stays on the left. "Add or find anything" finds every setting by its old and new name (`src/app/settings/pages.ts`).
- **My day:** awake 9:00 am to 2:00 am, work 11:00 am to 11:00 pm, on a bar to drag; lunch, weekends, "Plan at most" 70%, "Ask me to close the day" 11:15 pm. Everything that depends on the hours follows it (`src/rules/myDay.ts`).
- **Every day:** the targets, a rest day, Start small again, sleep from the watch.
- **Reminders and focus:** how often and where he is asked, never before 9:30 am, quiet in meetings, the clock's length, "When the watch can’t" (the phone rings instead and says why), "Meetings, 5 minutes before", "Show the running clock", the talk on Sunday, still open today, bedtime, special days.
- **This phone:** what Android allows it, also "Let it run in the background"; without that the laptop reaches it later.
- **Only my own things** (Off, For 30 minutes, For 1 hour, Until tomorrow), for when he shows the app to someone. Quick way: hold Plans in the bar for a second. Below.
- **Start fresh** clears everything he did, on all devices and online. One page says what goes and what stays, with a switch each to clear settings and hours, special days, notes about the partner, books and games, and his own treats too. **Keep my hours and pages** is on when the page opens: books and games that stay keep their page, hours and status; the play log and the reading log still go. A backup file is saved first; without it, or without a connection when signed in, nothing is cleared. Then he types FRESH. The way back is that file, with Import. Google Calendar is never touched.

### Only my own things
It hides everything about the two of them, on this device only. It hides, it doesn't lock; nothing is changed, deleted or synced. When its time is over, all is back the next time the app is opened or comes back into sight, never while someone looks at it (`src/rules/onlyMine.ts`, `src/data/onlyMine.ts`).
- Not there: The two of you, Things about Ar, Ideas for a day out, hearts, days together, her birthday, anniversaries, their badges, secrets and wrap pictures, "Partner's name" in Settings, "Remember this day". An old link goes to Plans.
- Plans with her stay, as plain plans: "Date day" is "Day out", "Movie night" is "Film", and her name goes out of every title, task, step, note, treat and calendar entry on screen (`plainTitle`). Pictures show only him (`soloOf`).
- Reminders about the two of them come at their time and say only "Something you saved is tomorrow"; a tap shows it after "Show it".
- Widgets, app icon and watch follow the phone, the pop-up follows the laptop.
- Every screen reads its rows through the hooks in `src/data/hooks.ts`, which hand them out as anyone may see them. `src/app/onlyMine.test.tsx` opens every page, widget and watch screen with it on and looks for her: a new page has to be added there.

### Evening
- **Still open today** (`/evening`, from the reminder at 9:30 pm): each open task with "Do it now", "In 30 minutes", "Tomorrow" and "Pick a day", the habits, and From before.
- **Close the day** [71]: tick what got done; whatever is left gets a time; what is held is listed. Then one question for the biggest thing that slipped, then **Good night** with a heart for a day to remember. It changes no points.

### Why things slip
- **The moment it happens** [146]: moving an open task to another day, or closing the day, asks once "What got in the way?" with six answers. Skip is the end of it, and there is never more than one question in an evening. A second time it also asks what would have made it easier. The answer changes something straight away, for example how long the app thinks that task takes.
- **Sunday, five minutes** [147] to [151] (6:30 pm, another day or never): if three things slipped, the mentor offers to look at why. The reasons as stones, what the things behind the biggest one have in common, one idea to try for a week, and a week later "Did it help?".
- **18 ideas** (`src/rules/tries.ts`), each with what the app does by itself while it is on. Stopped, everything is as before.
- **All of it in one place** [152]: twelve weeks as bars, what he tried and what came of it, and "Copy as text" (names of tasks only when he switches them on).

### The yearly wrap
Seventeen pictures he taps through. It opens by itself once, from 6:00 pm on 31 December, and stays under You, Your year. It plays in the world he lived in most. What is not worth telling is left out. Two posters to keep: one with his numbers, one for Ar with only their days. **See an example** shows all of it with made-up numbers in any of the three worlds. Nothing from before 2027 is in it.

### The little secrets
Five in each world, fifteen in all, worked out from the date, the time and what he did (`src/rules/secrets.ts`). Found by tapping them in the picture on Today (the secret station and scan mode by holding the car or the scale of the task that is on, the lasers while the shelf looks something up); You counts them and gives a hint. They give no points and nothing ever needs them. Every one has a place in every picture of an ordinary day (`src/scenes/secretSpots.ts`). **One find a month** besides them: the kite in January to the star lantern in December, the same in all worlds, a little further along each week. Little secrets shows the twelve, with the month for each one found.

## Laptop
- **Today** [r4-01]: the picture fills the window, the menu is at the top. Three columns: what to place, the Now card with the four habits, his day. Under 1200 px the Now card goes below the two. The keys: arrows move a block, Delete takes it off the day.
- **Plan your day** [78]: tick up to three and they drop into the day. **Tasks** [80]: three lists side by side, drag between them.
- **Add or find anything** (Ctrl K) finds tasks, books, games, days and settings, and adds tasks with the same plain text: Enter does what its line says, Ctrl Enter takes it up now. Keys: N new, T today, W this week, S someday, Space done, F the clock, arrows to move, ? for the list.
- The main window opens at 1280 × 820 and remembers its size. Closing it hides it to the tray. Its title bar has the colour of the page [r3-01].

### The pop-up (Windows) [r4-04] [r4-05]
Always on top, never the focus: a click in it doesn't bring the app in front. **Tiny** is a round picture with a ring and the minutes left (a dot when something waits), **Small** a strip with pause, Done and **…**, **Open** 376 px with the picture, what is on, Done, +15 min and Help me, the way back, the add line and the next four with ▷. A tap makes it the next size up; the last size is remembered. The window takes the height of what it shows, measured each time. Within 24 px of an edge it sits at 8 px from it and opens away from it; its place is kept for each screen (`src/rules/popup.ts`, `src-tauri/src/popup.rs`).
- **… Size and hiding:** the three sizes; *See-through when I don't use it* (80 % after 10 seconds); *Not seen when I share my screen* (on at first, then also not in his own screenshots; only there when Windows can); *Hide it* for 30 minutes, until 5 minutes before the next event, or today. The tray brings it back.
- **Ctrl Shift Space** opens the add line, **Ctrl Shift L** shows and hides it. Both can be changed or off in Settings, This laptop, which also says when another program has a key.
- **All answers of the mentor stay in it** (the next chapter). Only these open the app: Open the app, a plan's day, a film, the steps editor, closing the day, Sunday's talk. *Open the app* never changes its page.

## Phone extras
- **Widgets** [74]: **Now** with a tick (4 × 2), **Next plan** (2 × 2 and larger), **Your habits** (2 × 2), **Quick note** (4 × 1). A tick shows at once and is counted, through the rules, when the app next opens. Only push-ups, plank and the task shown can be ticked. The widgets from before turned into the nearest new one by themselves.
- **Quick note:** its own launcher entry, a long-press shortcut, and the digital assistant slot (Samsung side button).
- **App icon:** follows the world and special days (two switches). The laptop always shows Ro's face.
- **The clock that runs** stands as a quiet card among the notifications: the task, the time left, Done, Something came up. No sound. Past its end it counts up ("+3 min"), for an hour at most. On Android 16 it is a live notification, so on a Galaxy with One UI 8 it stands in the Now Bar and on the lock screen. A switch under Reminders.
- **While the app is closed** the phone hears what he does on the laptop within a minute or so, and widgets, reminders and watch follow (`DATA-MODEL.md`, "The phone hears the laptop"). What he answers there meanwhile is done by whichever app is open first, once.

## Watch
The face **Round trip** on a Galaxy Watch (Wear OS 6) [r3-10]. The ring round the edge is the day from 9:00 am to 2:00 am, his car (the spider, the red marker) is now, the dots are the timed plans, tasks and calendar events. **Inside it is the same picture as on the phone, in the same light**; after two days without the phone, a picture by the clock. It follows the world. Tapping the next plan opens it on the phone, tapping Ro opens the remote. With nothing timed any more it says how many are to do. With the wrist down: time, next plan and the watch's battery.
- **The remote** (`FEATURE-WATCH-INPUT.md`, `design/round-3/watch-remote/`): ten things in a ring, turned with the bezel, the one he most likely wants on top. Game, Read, Film, Keep this, Say it, My day, Five minutes, Walk, Push-ups, Good night. It works with the phone away; everything arrives later, once.
- **It asks** [91] to [93]: "How's it going?" at the end of a clock, "Back into it" when something held is due, "Time to leave" before a plan somewhere else, and a task with a time, 10 minutes before and at the time [r3-09]. A buzz and two round buttons; the answer goes to the phone. Each has a switch in Settings, Watch.
- Settings, Watch: which watch, which face, when plans were last sent, "Send to my watch", and **Buzz my watch now**: a test the whole way to the wrist, with one line for each step and what to do when one is missing. **The last five**: when, what, and whether it buzzed or why the phone rang. Not shown on the laptop. Putting it on: `WATCH-INSTALL.md`.
- **Make sure it reaches me** (Settings, This phone; `src/rules/reach.ts`): notifications, exact alarms, battery, Samsung's "Never sleeping apps", live notifications, and whether the watch may buzz now. Only what is missing is shown, each with a button to the right page, and "Send me a test" to phone and watch. It opens by itself once after the update and when something breaks later.

## Notifications [75]
Each one names the thing, says why now, and can be answered there. Nothing useful to say: nothing is sent. `src/rules/notes.ts` plans them, rebuilt on open, resume and every change; the words are in `COPY.md`. At most six a day (his number; reminders of plans, special days and tasks with a time don't count), never before 9:30 am, in a meeting, while he sleeps, or while something for both of them is on.
- **A task with a time rings 10 minutes before and at the time**; made less than 10 minutes before, only at the time. It is one notification. When the watch buzzed, the phone stays quiet; when it couldn't, the phone rings and says why in the first line. Tasks at the same minute are one note and one buzz with all names. "Keep reminding me" on a task: three times more, 10 minutes apart, until he answers.
- **A meeting from his calendar rings 5 minutes before**, with "I'm there"; with a time to get there it is "Time to leave" at that time instead. A task that falls into a meeting rings after it: "Call the bank, from 3:00 pm".
- A clock ended; something held is due; an event is over; a gap for something small; steps missing with time for a walk; leave in 15 minutes; pack tonight; the day before a plan; habits left. Also the talk on Sunday, birthdays, anniversaries, movie nights, and bedtime 30 minutes before he sleeps.
- **New chapters:** one note for all of them, only for the series he switched it on for, at 7:30 pm or when work is over. A free half hour without a small task offers one chapter instead.
- **Its picture:** each note has a small round picture of what it is about, by day or at night (`src/rules/notePicture.ts`, `art/round`). The habits note offers the shortest first, two at most and never more than 45 minutes; its button starts only those.
- **Still open today** (9:30 pm, `src/rules/evening.ts`): what is open is put into words when it fires, so what was ticked in a widget with the app closed is not in it. On the phone Android does that itself (`Evening.kt`, from the widgets' snapshot).
- Answered with the app closed, a tap on a button is kept and counted when the app next opens. On the laptop the pop-up asks, and "Still open today" is a Windows toast.

## Data sources
- Sleep, only when he switches on "Sleep from my watch" (Settings, Every day): when he fell asleep, from Health Connect, read on open and resume. Without it the tap on Good night counts.
- Steps: Health Connect (Samsung Health writes the watch's steps there), read on open, on resume and every 15 minutes, also in the background. A reading never lowers the count. A manual count is allowed.
- Books: Open Library (no key). Games: IGDB through the Edge Function `igdb-search`; hours through `hltb-lookup` (unofficial: any failure means he types the hours).

## Out of scope
iPhone, PlayStation account linking, social features, real payments, photos, traffic and maps, anything with AI. Settings carries the line: "Personal, non-commercial project. Not affiliated with any game publisher."
