# Product spec

## Who and why
One user with ADHD who wants daily habits, work tasks, books and games in one place, with game-style rewards that make finishing things feel good. Used on a Samsung Android phone (with a Galaxy Watch via Samsung Health) and a Samsung Windows laptop used mostly for work. Data syncs between both.

## Principles (ADHD design — apply everywhere)
1. **One thing at a time.** Surfaces show a single NOW item first; the rest is smaller or one tap away.
2. **Make time visible.** Countdown rings, a work-day bar, "time left" instead of clock times.
3. **Shrink the first step.** "Break it up" turns a task into steps and shows only the first.
4. **Reward immediately.** Points/XP land the instant something is ticked, with a short animation and sound (both optional).
5. **No shame.** Missed days are neutral; freezes, repairs and a Comeback badge exist. Snooze (+10 min) is a normal option.
6. **Capture instantly.** Brain dump is one tap on phone, one shortcut (Ctrl+Shift+Space) on laptop. Sorting happens later.
7. **Low friction.** Tick from widgets and the panel without opening the app. Few decisions: the app picks the next task.
8. **Calm controls.** Quiet hours, nudge style (Gentle / Normal / Persistent), Reduce motion & sparkle.

## Themes
Four switchable themes, each with its own vocabulary (see `DESIGN-THEMES-V2.md`, `DESIGN.md` and `src/theme/vocabulary.ts`). All names and art are original.
- **Vice Nights**: a sunset palette with neon and bold condensed type. Five tabs.
- **First Light**: black and amber, with a cover-style Today. Four tabs plus More.
- **Skyline**: a night city in red and cyan, with "Patrol", "tokens" and "Rank". Four tabs plus More.
- **Frontier**: a black-and-white journal with "Chapter", "$" and "Honour". Four tabs plus More.
The picker in Settings shows all four with a live preview, and the choice syncs to other devices. A theme switch is instant and global (app, widgets, panel). Each theme has its own pair of characters (lead and companion), who appear in the moments listed in `FEATURE-CHARACTERS-V2.md`.

## Screens (all themes; names shown as Vice / First Light)
Reference mockups are in `design/` — file names in brackets. Since Phase 1b the layout follows `design/phone-in-hand/` and `docs/DESIGN-PHONE-IN-HAND.md`; the content below still applies, with the changes noted per screen.

### 1. Today / Briefing  [Main.dc.html, FirstLight.dc.html]
- Header: date, level badge (tap → Achievements), streak, points, freezes held, XP bar.
- Missions / Objectives: the 4 habits with progress. Steps show "synced from watch N min ago". Push-ups and plank have a one-tap Done. Reading shows pages today/10.
- Rule line: "3 keep streak · 4 = bonus".
- Current read + Now playing cards (tap → Books / Games).
- Shop teaser (A) / requisition-ready card (D).
- Character strip at top of screen on first open of the day (morning line), dismissible.
- **Phone in hand (Phase 1b):** lock-screen hero with date, big streak number and a level pill (level, XP to next, points; tap → Achievements). Under it the character notification: a moment line after a win, otherwise a nudge for the next open habit or the first open step, with one action ("Plank done", "+5 pages", "Step done") and "Remind me in 10" (hides it for 10 min). Then the four habit rings ("1 of 4 done"), the rule line, the 60 s plank timer, and a list: the first open step of the top task (tick it to see the next), now playing, current book.
- **Phase 7 fix:** a **Next date day** row ("Next date day · In 3 days", or "Add next date day · How about Sun, 27 Dec?"), and **Plans** (trips and events: title, start, optional end, time and place; no points), with a day list and a month view at `/plans` and "Also add to my phone's calendar" (Android opens the calendar's new-event screen filled in; Windows and web save an `.ics` file). Every playing game shows in the list. With no step records today, a card says "Samsung Health isn't sharing steps yet" with a "How to turn it on" sheet.
- **Pinned NOW (Dec 2026):** if you picked a task as NOW (panel or task sheet), that row shows it instead: its first open step, or the task itself with a Done tick when it has no open steps, marked "· Your pick" / "· Your call". The character's action follows it. Tapping the row opens the task.

### 2. Jobs board / Desk  [TasksA.dc.html, DeskD.dc.html]
- Work | Personal | All switch.
- 2×2 grid of the four boxes in the **box layout** from `DESIGN.md`: important on top, urgent on the right — top-left Plan it / Strategy, top-right Do first / Priority, bottom-left Park it / Cold storage, bottom-right Quick hit / Delegate. Axis labels: "← Not urgent" (left), "Urgent →" (right). Each box lists up to 5 tasks with estimate and due label; shows "Max 5". The All view uses the same grid.
- Tap a task → detail sheet: steps, start focus timer, move to another box, mark done, park.
- Task sheet: **"Do this now"** / "Make this the active operation" pins the task as NOW on the panel and on Today. On the pinned task the button reads "Back to the usual order" / "Resume standard order" and removes the pin.
- Brain dump bar: "N unsorted notes · Sort". Sorting turns a note into a task (goes through New job) or deletes it.
- Floating + → New job.
- **Phone in hand (Phase 1b):** the 2×2 is a compact picker (counts per box) with the caption "Top row matters more. Right side is due sooner."; tapping a box shows its tasks as a list under it ("1 of 5 · +40 pts each", "Room for N more" slots). Each row shows the first open step ("First step: …"). The task detail and New job are bottom sheets.

> **Box layout overrides the mockups.** `design/TasksA`, `DeskD`, `AddTaskA`, `AddTaskD` (and any panel/widget board) show urgent on the left. The app uses the box layout in `DESIGN.md` (urgent on the right) on every surface, including the desktop panel and Android widgets.

### 3. New job / New operation  [AddTaskA.dc.html, AddTaskD.dc.html]
Order of fields (keep it fast):
1. Title (keyboard opens immediately).
2. Work / Personal.
3. **Which box?** 2×2 picker (required), same box layout as the board. Helper text: "Does it matter in a week? Does it need doing today?"
4. Rough time: 5 / 15 / 30 / 45 / 60+ min.
5. Break it up: optional steps, typed by hand (no AI). Empty state asks for a 2-minute first step. Each step can have a rough time (2 / 5 / 10 / 15 / 25 min); tap a step to edit its text or time, move it up/down or drag the grip to reorder, swipe left or tap the bin to remove. The same editor is in the task sheet for existing tasks. See `docs/FEATURE-BREAK-IT-UP.md`.
6. When: Today / Tomorrow / Pick a day.
7. Save button text reflects the box ("Add to Do first").
If the chosen box already has 5 open tasks, show the cap prompt (finish / move / park one, or put it in another box) before saving. Any list of boxes in the prompt follows the box layout order.

### 4. Library / Intel (books)  [Books.dc.html, Intel.dc.html]
- Current book card with cover, page progress, projected finish date at 10 pages/day.
- Today's pages: 10 segments; +1, +5, Set page.
- Stats: books finished this year / year goal (default 12), pages this month.
- Up next list, Finished list (+500 earned).
- Add book: search Open Library by title/author, or scan the ISBN barcode with the phone camera; manual entry fallback.
- **Phase 7 fix:** up to 3 games Playing, each with its own player (compact when there are several), timer and **Add time** (hours, minutes, Today / Yesterday / pick a day; edit or undo from the Play log). The options sheet has Move to Up next and Play this now.
- **Built (Phase 6):** the add sheet opens on search (covers, author, year, pages). On Android a scan button uses Google's code scanner (no camera permission); the ISBN is looked up on Open Library, and an unknown one keeps the ISBN and asks for the title. "Type it in instead" is always there. The empty state shows the theme's character holding a book.
- **Phone in hand (Phase 1b):** a "Now reading" player: cover (placeholder with the title until covers arrive), title, author, a scrubber with "p. X" and "N pages, done by <date>", big +5 between +1 and Set page (each with Undo), today's line ("Today: 6 of 10 pages. 4 more ticks the habit."), "Finished it · +500" once the last page is reached. Up next list (tap → start reading or remove), Finished list (collapsed). Until Phase 6, Add book is a manual form: title, author, pages. The first book added becomes the current one.

### 5. Garage / Ops (games)  [GamesA.dc.html, OpsD.dc.html]
- Now playing: cover (IGDB), hours logged vs hours-to-beat (HowLongToBeat), +30 min / +1 h / Finished.
- Optional session timer (start/stop) — feeds the bedtime nudge.
- Up next, Finished lists with points earned.
- Add game: search IGDB (via Supabase Edge Function), platform default PS5 ("every platform" box for others). No PlayStation account linking.
- **Built (Phase 6):** a "Now playing" player like Books: cover from IGDB, hours logged against hours-to-beat, +30m, +1 h (each with Undo) and the session timer, "finish pays N" and **Finished it**, Up next and Finished lists with points. HowLongToBeat hours are fetched after the game is added; if that fails (it isn't an official API), "Hours to beat not set · Set" lets you type them. Adding a game never waits for it. Search needs you signed in; without sign-in or a connection you type the game in.

### 6. Shop / Q-Lab  [ShopA.dc.html, QLab.dc.html]
- Balance and "≈ ₹ treat budget".
- Real rewards (claim → confirmation → ledger entry), progress bar toward the next one, "+ Add your own reward".
- Power-ups: freeze, repair, double-XP hour.
- Links to Achievements and Settings.
- **Phone in hand (Phase 1b):** the wallet is the hero (points, this week, ₹ treat budget); rewards and power-ups are plain lists with Claim / price buttons; tap a reward to edit it.

### 7. Hall of Fame / Commendations  [AchievementsA.dc.html, AchievementsD.dc.html]
- Next milestone card with progress; grid of 8 streak milestones; badge list with progress bars; hidden badges.
- **Phone in hand (Phase 1b):** next milestone as a lock-screen hero ("Day 6 of 7"); milestones as a row of rings; badges as a list with a small ring each.

### 8. Settings / Configuration  [SettingsA.dc.html, SettingsD.dc.html]
- Theme picker. Character images: 3 slots per theme (Main, Win pose, Nudge pose) — images picked from device, stored locally only (app data dir), synced as files to Supabase Storage only if the user turns that on.
- Focus & nudges: nudge style, quiet hours (default 22:30–07:30), focus timer (default 25 min), break reminder (default 50 min), work hours (default 10:00–19:00, for the work-day bar), day start time (default 00:00, midnight), Reduce motion & sparkle, sounds on/off.
- Daily habits: targets, Health Connect status + "Open Health Connect settings".
- Estimate accuracy (estimate vs actual over last 30 tasks).
- **Special days (Phase 7):** Settings > People & time > Special days: the partner's name, "Next: …", a list by month from today with kind tags and reminder lines, and Add a day (kind, name with `{partner}`, day, time and film for movie nights, whose birthday, every year, reminders). Date days open a plan screen. Settings > Focus & nudges has a Cute moments switch. See `docs/FEATURE-SPECIAL-DAYS.md`.
- **Estimate vs actual (Phase 7)** lives on the Time screen (Settings > People & time).
- Account: sign in/out (Supabase email + password, email code as fallback), export all data as JSON, import.
- **Cloud sync (Phase 2):** Settings > Account shows "Sign in" (a sheet with a Password | Email code switch: email + password by default; the email code is the fallback). There is no sign-up in the app: the account is created in the Supabase dashboard. Once signed in it shows the email, the sync state ("Synced just now", "Syncing…", "Offline · N changes waiting", "Couldn't reach the server · trying again soon" — never red) with "Sync now", and "Sign out" (data stays on the device). The app works fully without signing in. Export downloads one JSON file; import merges a file in without ever doubling points. A theme switched on one device follows on the other.
- **Phone in hand (Phase 1b):** a grouped phone settings list (switches, number and time fields, pills); testing aids (sample days, reset) in their own group.
- Footer disclaimer: "Personal, non-commercial project. Not affiliated with or endorsed by any game publisher. Theme styles are inspired by, not taken from, the games they reference."

### 8b. App icon (Settings → Look)  [design/app-icons/, docs/FEATURE-APP-ICONS.md]
> **Paused (Phase 7 fix):** one fixed icon for now, the Vice Nights everyday ring, on Android, Windows and the web. Switching is off and this picker is hidden (`APP_ICON_SWITCHING` in `src/rules/appIcon.ts`). Phones on another icon move back to the ring while the app is closed. The final icon comes later; what follows is the earlier design.
- Today's icon at the top, then **Follow my theme** (with Ring / Character / Monogram), **Keep one** and **Surprise me daily** as a stacked list.
- A grid of every icon (Everyday, then Occasions). Tap to keep one; in Surprise me daily, tap to tick or untick it for the mix.
- **Occasion icons** switch (on), date-day icon (both of you / just the heart) and festival ticks (Diwali, Holi, Christmas, New Year; none ticked at first).
- Android: a one-time note about the home-screen shortcut when Surprise me daily is on. The icon changes while the app is closed, at most once a day.
- Windows: the window, taskbar and tray icon follow; the installer and shortcut keep the Vice Nights ring. Web: the favicon follows.

### 9. Android home-screen widgets  [WidgetsA.dc.html, WidgetsD.dc.html]
> **Phase 7 fix:** only three widgets remain; the other twelve (Large/Now, Steps, Brain dump, Focus timer, Your day listed, Up next, Week strip, Level and points, Book and game, Streak, Quick add, Movie night) were removed. A full redesign comes next.
- **Day at a glance 4×4:** date, streak, character, points and level; the four habit rings; up next with Done (the button has its own width, so the name always shows); then the book and game, each with its cover, title and Reading / Playing status (page or hours), filling the rest of the height. Covers: the app passes each cover's web address and a file name; the phone downloads it, shrinks it to 160 px and keeps it; a plain cover with the first letter shows until then. A snapshot from an earlier day shows today empty (0 steps).
- **Date day 4×2** and **Days together 2×1** (Phase 7, `FEATURE-SPECIAL-DAYS.md`).
- **Steps while the app is closed:** each background read (every 15 min) puts the new count into the widget data, only for the same day and never lower, and redraws.
- **Done on a widget** ticks it on the widget straight away and queues the tap; the points come when the app next opens or resumes, through the rules engine and the ledger (never directly). Only push-ups and plank can be ticked from a widget (steps come from the watch; pages are counted in the app: the widget offers "Log pages" instead). A tick from a day that has passed is dropped.
- Themed by the current theme (all four) with its v2 character. Updated whenever data changes in the app, plus every 15 minutes (WorkManager) to rotate lines.
- NOW item = first unfinished habit in order (steps excluded if auto-synced) during morning/evening; during work hours = top Q1 work task.

### 10. Desktop floating panel (Windows)  [OverlayA.dc.html, OverlayD.dc.html]
- Separate Tauri window: always on top, frameless, transparent corners, not in the taskbar, draggable, remembers position, starts with Windows (autostart, can be turned off).
- **Expanded (≈360×640 since Phase 4b; was 320×520):** character + line; NOW task with countdown ring and step label; Done / +10 min / Break it up; Up next (2); brain dump input; work-day bar ("3 h 20 m left · break in 18 min").
- **Pill (≈360×56):** task name, timer, tick. Toggle with the – button or double-click.
- × hides for 30 minutes, then the pill returns.
- Global shortcut **Ctrl+Shift+Space**: show panel and focus the brain dump input.
- Tray icon menu: Show panel, Open app, Pause nudges 1 h, Quit.
- Break reminder after 50 min of continuous focus; hyperfocus check is a suggestion, never blocks.
- Windows toast notifications for nudges (respect quiet hours).
- **Built in Phase 3 (Phone in hand):**
  - Top to bottom: drag bar ("Always on top · drag to move" / "Field comms · live") with – (pill) and × (hide 30 min); the theme's pixel character (Rio / Ash, still frame) with a speech bubble; the NOW card (countdown ring, "Now · Do first", title, "Step 1 of 3 · …"); Done / +10 min / Break it up; Up next (2); brain dump field; work-day bar ("Work day · 3 h 20 m left", "Break in 18 m" while focusing).
  - NOW: during work hours the top open work task (Do first, Plan it, Quick hit, Park it; then due date) with its first open step; with no work task, the first open habit. Outside work hours: the first open habit (push-ups, plank, read, walk), then the top personal task. Up next: the following two tasks of the same list.
  - Done ticks the shown step (+5 XP) and, once every step is done, completes the task (box points, clean desk). On a habit it ticks push-ups or plank, adds 5 pages, or opens Today to enter steps.
  - The ring starts a focus timer (Settings focus length) and then counts down; +10 min adds ten minutes to a running timer or starts a 10-minute one. Break it up opens that task's steps editor in the main window (`#/tasks?task=<id>&steps=1`).
  - Two fixed window sizes: expanded 360×640, pill 360×56 (Phase 4b; 320×520 before) (resized once per change, never to fit content). Pill: character, task, timer, expand, tick. Double-click the bar toggles.
  - **Choose NOW (Dec 2026).** NOW is the first task in the usual order (above) until you pick another:
    - Tap any Up next row (each a 44 px row; "Do now" / "Engage" shows on hover) to make it NOW; the old NOW goes back into Up next in its usual place.
    - "Switch" / "Reassign" on the NOW card lists your open tasks (up to 8): the current list first, each in box order (Do first first), with each task's box and first open step. Pick one to make it NOW; "Back to the usual order" removes the pin.
    - "Do this now" in the main app's task sheet does the same.
    - The pick beats work hours and habits, shows "· Your pick" / "· Your call" on the NOW label, and stays until that task is done, parked or deleted, or you pick another. Then NOW falls back to the usual order (top Do first task). It is stored as `settings.nowPin` in the profile, so it syncs to the phone (Today shows the same task).
    - Rule: `pinnedTask`, `panelPlan`, `todayNow`, `switchChoices` in `src/rules/panel.ts` (tests in `panel.test.ts`).
  - When the NOW task has no estimate and no timer is running, the ring is replaced by timer chips (10 / 25 / 45 min) that start a focus timer for it. With an estimate, the ring shows "~15" and starts the Settings focus length. Habits show no ring.
  - Break reminder: after the break minutes (default 50) of continuous focus (sessions less than 5 min apart count as one run), the character suggests a break ("Take 5" ends the timer, "Keep going" dismisses), plus one toast. Never blocks.
  - Nudge toasts come from the panel: a work task during work hours or a habit in the evening, at most every 90 min, capped per day by nudge style, never in quiet hours, not in the first 15 min after the panel opens, and not while "Pause nudges 1 h" is on.
  - Closing the app window hides it to the tray. A start with Windows opens only the panel; starting by hand opens the app too. Settings > Desktop (Windows app only): Start with Windows switch, Show panel.

### 11. Phase 4b additions (Dec 2026)
- **Panel: steps of NOW.** When the NOW task has steps, the expanded panel lists them under Done / +10 min / Break it up with tick boxes ("Steps · 1/3"), done ones struck through. Ticking marks that step done (+5 XP through the ledger; unticking takes it back) and syncs. Up to 8 are shown, keeping the first open step in view; "+N more" opens the steps editor. Rule: `panelSteps` in `src/rules/panel.ts`.
- **Panel size and dragging.** Expanded 360×640, pill 360×56. Drag the header bar (or the pill) to move it anywhere: pressing alone does nothing, so double-click and the buttons still work; moving the pointer a few px starts the window move (`startPanelDrag` in `src/platform/desktop.ts`). The position is remembered after every move.
- **Box picker when adding.** Typing into the brain dump (panel or phone) or Quick note → "Add to my tasks" shows the 2×2 box picker (Do first / Plan it / Quick hit / Park it) and Work / Personal before saving it as a task. It starts on Park it and on Work during work hours, Personal otherwise; Save without picking, or "Skip · Park it", saves to Park it. If the box you picked is full it says so and nothing is saved yet; if Park it is full on a skip, the line goes to the brain dump to sort later, so nothing typed is lost. Rules: `src/rules/capture.ts`.
- **Time tracking.** Every focus timer is a focus session: its start, every +10 min (added to the planned time) and its stop. A timer left running counts at most 30 min past its planned end. The task sheet shows the total ("1 h 5 m on the clock", links to the Time view). Settings > People & time > Time on the clock / Time logged: Day or Week, previous / next, total, a bar per day in the week (weeks start Monday, days roll over at the app's rollover time), and time per task (with session counts; focus without a task has its own row). Rules: `src/rules/time.ts`.
- **Coony notes.** Settings > People & time: "Partner's name" (default Coony, used everywhere) and "{name} notes": add a note to Likes, Loves, Enjoys, Gift ideas or Notes; edit (text or group) with the pencil, delete with the bin. Synced (`partner_notes`).
- **Quick note (Android).** A separate launcher entry "Quick note" (its own icon) opens straight into a one-line screen with "Add to my tasks" (→ box picker) and "Add to Coony notes" (→ pick the group). Done returns you to where you were. Also: long-press the app icon → Quick note (drag it to the home screen to pin it); Samsung side button "Double press → Open app → Quick note"; lock-screen shortcut → Quick note. Route `#/quick-note`, deep link `lifetracker://quick-note`.
- **Side-button hold (Android).** The Quick note activity handles `android.intent.action.ASSIST`, which is what makes an app selectable as the default digital assistant (Settings → Apps → Default apps → Digital assistant app). With Life Tracker chosen there, and the side button set to "Press and hold → Digital assistant", holding it opens Quick note. The launcher entry stays as the fallback.

## Notifications
- Phone: local notifications (morning line at user's first unlock time is not detectable → use a fixed 08:30 default), nudges (max every 90 min, only within work hours or for habits in evening), bedtime nudge 23:30 (see RULES).
- Laptop: toasts from the panel app.
- **Built in Phase 4 (Android):** the schedule is planned ahead by `src/rules/notify.ts` and rebuilt on open, resume and every data change, because a scheduled notification can't check anything when it fires. Nudges have fixed daily slots (an hour into work hours, then every 90 min; the evening window runs from the end of work to quiet hours), the first N slots by nudge style; a work slot fires only while a work task is open (about the pinned NOW or the top Do first task's first step), an evening slot only while a habit is open. Bedtime (23:30) and birthday reminders at 23:30 the evening before ring even in quiet hours; nothing else does. Tapping a notification opens the matching screen. First start asks once for notifications and then for Steps in Health Connect; Settings has the rows to do it later.
- Nudge style: Gentle = max 3/day; Normal = max 6/day; Persistent = max 10/day.

## Data sources
- Steps: Health Connect (Samsung Health writes the Galaxy Watch steps there). Read today's aggregated steps on app open, on resume, and every 15 min (in the app, and in the background on Android). Each read has a 20 s time limit so one stuck call can't block the next. When there are no step records today the app says so (not "synced, 0"); Settings → Steps check lists which apps wrote steps today and when the newest record ended. Manual override allowed.
- Books: Open Library search and covers APIs (no key).
- Games: IGDB via Twitch credentials (server side only, Edge Function `igdb-search`); HowLongToBeat via community library in Edge Function `hltb-lookup` (unofficial — wrap in try/catch, fall back to manual hours).

## Out of scope (for now)
iPhone, PlayStation account linking, social features, real payments or ordering food from apps.
