# Final design (22 Dec 2026): Phase 8

This is the look and layout to build. It **overrides** `DESIGN.md`, `DESIGN-PHONE-IN-HAND.md`, `DESIGN-THEMES-V2.md`,
`FEATURE-CHARACTERS-V2.md` (drawings, names, where they appear), `FEATURE-APP-ICONS.md` and the widget layouts, wherever
they disagree. `RULES.md` does **not** change: same points, XP, boxes, caps and streaks. Pictures: `design/final/`
(start with its `README.md`). When words and a picture disagree, the words here win. All names, tasks, times and numbers
in the pictures are samples.

## 1. The ideas
1. **Three worlds:** Vice Nights (`vice`), Skyline (`skyline`), First Light (`firstlight`). Frontier is removed.
2. **One couple, Ro and Ar**, in all three, dressed for each world. Their lenses show what is going on.
3. **The day is a route.** On the phone it runs down the left edge; on the laptop it runs along the hours under a wide scene.
4. **Same layout in every world.** Only the scene, colours, fonts, corners, the route drawing and the timer dial change. You never relearn the app.
5. **One main thing per screen.** Few words, no instructions on show, nothing guilty about missed things.

## 2. Tokens
| | Vice Nights | Skyline | First Light |
|---|---|---|---|
| bg | #150F2B | #071A23 | #14100C |
| surface | #231B45 | #0F2F3C | #231C15 |
| surface-2 | #352A62 | #1B4A5B | #3A3026 |
| text | #FFF4E6 | #EAFBFF | #F4EEE4 |
| text-muted | #C6BCE3 | #A9D2DD | #CFC0AA |
| accent (things you can tap) | #FF6AA2 | #32D2EE | #E7A85A |
| ink (text on accent) | #22002B | #04161C | #1A120A |
| points | #FFB14E | #FF8C99 | #E7A85A |
| done | #5BE3B4 | #7BE8B0 | #9CC9A6 |
| headline font | Anton 400 | Saira 700, × 0.88 size | Rajdhani 700, × 1.12 size |
| big corner / small corner | 22 px / 12 px round | 14 px / 9 px cut, bottom right | 2 px, with two thin accent brackets on the main card |
| buttons | pill | slanted sides, 10 px | 2 px corners |
| check box | circle | square, 4 px | circle |
| habit ring | circle | hexagon | circle |
| progress bar | 8 px round | 10 blocks | 4 px line |

- Body font: Inter everywhere. Headlines are sentence case, never all caps, no letter-spacing.
- Text sizes, only these: 12, 13, 14, 15, 16 for text; 19–21 section title, 23–26 card title, 30–38 screen title, 44+ special moments.
- Spacing in steps of 4. Screen side padding 20–24. Tap targets at least 44 px. Text contrast at least 4.5:1.
- Accent colour is only for things you can tap and for "now". Points colour only for points. Done colour only for done.
- Text over a scene always has a dark fade behind it.
- Remove all screen-level font sizes, radii and colours that are not tokens.

## 3. Moving around
Five tabs, the same words in every theme: **Today, Tasks, Shelf, Us, Me**. The More tab goes away.

| Old place | New place |
|---|---|
| Today | Today |
| Tasks, new task, brain dump, Quick note | Tasks (Quick note keeps its own entry on Android) |
| Books, Games | Shelf (Now / Books / Games). Book and game details open from there |
| Special days, date plan, partner notes, plans | Us |
| Shop, Achievements, Settings, Time | Me |

Keep the old addresses working (`/books`, `/games`, `/shop`, `/special`, …) by sending them to the new place, because widgets,
notifications and shortcuts use them. **No feature may be lost.** Before removing an old screen, list what it does and where each thing went.

Theme words (`vocabulary.ts`) stay for character lines, badges and the currency amount, not for navigation, screen titles or buttons.

## 4. Phone screens (`design/final/screens/phone/`)
### Today
- **Scene** on top (250 px, behind the status bar): Ro doing what fits the moment (§ 8). Date, "4 left, about 2 hours", points balance (opens treats).
- **Every-day row:** steps, push-ups, plank, read, as rings. Tap to tick push-ups and plank, add pages, or see steps. Same rules and Undo as now.
- **The route:** things in time order. Finished things fold into "2 done this morning" (tap to open). The **Now** card has the title, step progress, next step, points and **Start**. Then what comes later with times; things with no time follow under "Whenever".
  - Vice Nights: a road curving out of the scene, with his car at now.
  - Skyline: a building; windows light up as things get done, and he climbs down a line at now.
  - First Light: a dashed map line with diamond stops and a watch at now.
- What goes on it: tasks with a time today, plans, date days, movie nights. The time shown for Now comes from the running timer, else from the task's plan time and estimate. No time known: leave the time out.
- **+** adds a task. After 21:30 (or from the bedtime notification) a "Wrap up the day" row opens Goodnight. When it is a date day or movie night, the scene becomes the couple.
- Everything the old Today did must stay reachable: streak and level (tap the points), moments, freeze message, next date day, plans, notes from the partner list.

### Focus (`/focus/:taskId`, new; replaces the small focus bar)
Ro at his desk, title, the timer dial (speedometer / web / watch, from the running session), steps, **Pause**, **Step done**, "Keep for later" (stops the timer, saves the minutes, task stays open). Task with no steps: the button says **Done**. +10 min and Break it up sit behind a small menu. Uses `focus_sessions` as now.

### Tasks
The four boxes stay in the data and the rules. The screen shows them by time:

| Tab | Shows | Box |
|---|---|---|
| Today | "Matters today" | Do first (1) |
| Today | "Quick ones" | Quick hit (3) |
| This week | list | Plan it (2) |
| Someday | list, then parked | Park it (4) + parked |

- **To sort:** unsorted brain-dump notes as one card at a time. Swipe right = Today, left = Someday, up = This week, with three visible buttons doing the same. "Today" then asks "Matters" or "Quick". Work / Personal is asked with two small chips, last choice remembered.
- A small All / Work / Personal filter next to search. Points per task are the box's points. The 5-per-box cap and its friendly prompt stay.
- **Quick add** at the bottom understands simple text on the device (no AI): "gym at 7 tomorrow", "call mum friday 18:00", "~15 min". Show what it understood as chips you can change before saving.
- Task sheet, steps editor, pin as Now, move, park, time spent: keep, restyled. Search finds tasks and notes.

### Shelf
Ro reading in the scene. **Now:** the current books and up to 3 games together, each with cover, progress and a quick button (+20 p opens the page stepper with Undo; +1 hr adds play time with Undo). **Up next** covers, **Pick one** (a random pick from the list, with "Another" and "Start this"). Books and Games tabs hold everything the old screens had: search, barcode, timer, Finished it, stats, hours to beat.

### Us
Full-width couple scene, days together (from 17 May 2026), next date day with **Plan it** and **Movie night**, **Coming up** (date days, movie nights, trips and plans, birthdays, anniversaries), then links: Ideas for a day, partner notes, all special days, been and done. The partner's real name keeps coming from Settings (`partnerName`) in plans, notes and reminders. The *character* is called Ar.

### Me
Ro at home, points, day streak, level, the last 7 days (missed days are plain, never red), **Treats** (rewards; "All treats" opens the shop with freeze, repair, double-XP and add your own), badges, secrets found, Time, and **Settings** top right.

### Goodnight (new)
Ro asleep, what got done today, points today, streak. Anything open from Today is offered one by one: **Tomorrow** or **Someday**. Never "failed" or "overdue". **Goodnight** closes the day view; it changes no points.

### Date day and movie night, happening now
Full screen, no tabs, their own animation (§ 6). Date day: "Everything else can wait until tomorrow", the plan's next stop if there is one, **End the day**. Movie night: together (outside, one big screen) or **apart** (two rooms, one glow), minutes in, **End the film**. Start from the Us page, the day's Today screen or the notification. Reminders stay paused as they are now. Ending returns to normal. A back swipe shows the normal app with a small "Date day is on" chip to return.

### Also restyle
New task sheet, task sheet, steps editor, book and game details, add book / add game, date plan, special day sheet, partner notes, shop, badges, time, settings, account, onboarding (now three themes), quick note, toasts, notification cards, empty and error states. No mockup exists for these: use the tokens and parts above, and keep them plain.

## 5. Laptop (`design/final/screens/laptop/`)
- The laptop layout starts at 1000 px wide; below that the phone layout is used. The Windows main window opens at 1280 × 820, smallest 380 × 640, and remembers its size.
- Left rail (88 px) with the same five places and settings. Top right: **Add or find anything** (Ctrl K): finds tasks, books, games, days and settings, and adds tasks with the same quick-add text.
- **Today:** wide scene with Ro standing at the current time; under it the hours 08 to 22 with today's things hanging from their times (earlier or later things widen the range; clashes stack). Then three columns: Now with dial and steps / every day, whenever, to sort / next date day, on the go.
- **Tasks:** four columns: To sort, Today, This week, Someday. Drag between them, or keys N new, T today, W this week, S someday, Space done, F focus, arrows to move, ? for the list.
- **Shelf, Us, Me:** as in the pictures; Me follows the same three-column idea.
- **Plan the day** (offered once each morning, skippable, also on the phone as a sheet): 1 sort new notes, 2 pick up to three things that matter, 3 give them times (suggested gaps inside work hours). **Wrap up** in the evening is Goodnight.
- **Floating panel** (`screens/panel/`): 360 px wide, height fits its content up to 640. Scene, Now with time left, Pause, Step done, two next things. The tiny version is one line with Ro's face. Keep everything it does today: pinned Now, Switch, steps, +10 min, brain dump box, break reminder, drag, hide 30 min, Ctrl+Shift+Space.

## 6. Ro and Ar (`design/final/cast/`, `scenes/`)
| Theme | Ro | Ar |
|---|---|---|
| Vice Nights | teal palm shirt, orange shorts, slides, square yellow glasses, wavy hair just below the ears | yellow sundress, sun hat, sandals, pink cat-eye glasses |
| Skyline | navy jacket, red hoodie, camera, jeans, round red glasses, messy hair to the ears | striped tee, dungarees, yellow high-tops, two buns, red six-sided glasses |
| First Light | white dinner jacket, bow tie, rose, round gold glasses, hair combed back | ivory suit, heels, long straight hair with a fringe, square gold glasses |

- Same two people everywhere: same skin and hair colours. Ro: medium-length **salt and pepper** hair (black with grey and white streaks). Medium build.
- **Names are Ro and Ar in every theme.** Delete the older names, drawings, pixel sprites and v2 characters from `src/`, `public/`, Android and tests.
- The eyes live in the lenses: open, happy, wink, side, sleep, focus, wow, heart, star, tick, ring (timer), play, sun.
- **How to build:** port `source/core.py`, `lens.py` (eyes, poses, lens colours), `look.py`, `final.py` to TypeScript in `src/characters/` as pure functions that return SVG; `world.py` and `rooms.py` to `src/scenes/`. Compare the output with the SVGs in `cast/` and `scenes/` in tests (ignore generated ids; allow tiny rounding). Do not redraw by eye.
- **Movement must be cheap.** The far, middle and near layers, the walker, and the small extras are separate elements moved only with CSS transform and opacity, not one big animated SVG. The walk is a 4-frame strip with `steps(4)`. Aim for 60 fps and under 5% CPU on the laptop panel. Stop when the screen or window is hidden, after 30 seconds without touch (settle to a still), in battery saver, and with Reduce motion (always a good still picture).

**What he does (one pure function `src/rules/scene.ts`, with tests), first match wins:** date day live → movie night live → goodnight said, or quiet hours → asleep · focus timer running → working · game timer running → gaming · pages logged in the last 30 min → reading · date day today → the couple dressed and ready · else walking. After a tick he cheers for 2 seconds. Used by: Today (phone and laptop), widgets, panel, focus, Shelf, Me, goodnight, notifications (still picture).

**Little secrets** (`overview-secrets.png`): 5 per world, 15 in all, worked out from the date, time and what you did; found by tapping them; kept with a count on Me. No points, never needed for anything. Build these first: painted egg, spider on a thread, briefcase, the visitor at 2 in the morning, dog on a jet ski, photo of the day. The rest can follow in the same pull request if they stay simple.
No game logos, names, characters or music anywhere.

## 7. App icons (`design/final/icons/`)
**Phone, "Little world":** three scenes, one per theme. The sun changes on special days.

| File ending | When |
|---|---|
| (none) | every day |
| `-date` | date day; anniversaries (17 May, 18 Oct) |
| `-movie` | movie night, from 17:00 |
| `-birthday` | partner's and friends' birthdays |
| `-milestone` | streak of 100, 200, 365 |
| `-diwali`, `-holi`, `-christmas` (24–25 Dec), `-newyear` (31 Dec–1 Jan) | that day |

If several match: date, movie, partner's birthday, friend's birthday, anniversary, milestone, festival. Settings has two switches only: "Follow my theme" (on) and "Change on special days" (on). The icon grid, styles, Surprise me daily and festival ticks go away. That is 27 icons in place of the old ones.
- Real adaptive icons: `background-{theme}` and `foreground-{theme}[-…]` are drawn for the full 108 dp layer (viewBox −27 −27 162 162), so **no inset**. `monochrome.svg` for themed icons.
- Change only while the app is closed, at most once a day, and never leave the phone with two icons or none. Phones on any old icon must move to the new one on update: keep the old alias names long enough to do this safely, and test the change of alias list.
- **Laptop: the face, always.** `icons/laptop/icon.svg` for 32 px and up, `icon-small.svg` for 16, 20, 24. Rebuild `icon.ico` (all sizes), PNGs, window, taskbar and tray icon and the installer. Remove `set_app_icon` switching. The web favicon is the face too.

## 8. Widgets (`design/final/widgets/`)
Only three: **Today** (4×4, and a 4×2 form when made smaller), **Date day** (4×2, and 2×2 cropped to the couple with the count) and **Days together** (2×1 and 1×1: heart and number, on the theme's surface).
- **Today 4×4:** moving scene, habit rings (push-ups and plank tick on the widget), the Now task with a tick box, then the game and the book with cover, title, status and progress. **4×2:** full scene with the task and tick box on top.
- **Date day** is one full picture with words on top, and picks its state itself: 1 booked (countdown), 2 nothing booked (home scene, days together), 3 now and then Ar leans in with "Free on Sunday?" (about one refresh in six, daytime only; tap opens Add date day), 4 date day happening, 5 movie night together, 6 movie night apart.
- **Movement on Android:** widgets can only flip through ready-made pictures. Use a `ViewFlipper` in a layout XML with `android:autoStart="true"` and `android:flipInterval`, wrapped with Glance's `AndroidRemoteViews` (as the timer countdown already is), and pictures as drawable resources. Render the frames from the scenes with `npm run widgets:art`: 4 to 8 frames per state, WebP, about 650 px wide. Loop only what loops cleanly: the walk, road dashes, twinkling lights, hearts, screen glow, breathing, steam. The rest of the scene stays still. Give each 15-minute refresh a different stretch of the street. Keep all widget pictures together under 8 MB. When battery saver or "remove animations" is on, show one frame.
- Fill the whole widget at every size, system corner radius, text over a fade, 48 dp tap areas, no old day's data after midnight.

## 9. Data changes (migration + Dexie version + sync tables + backup)
| Change | Why |
|---|---|
| `tasks.plan_day date null`, `tasks.plan_time text null` ('HH:MM') | the route, plan the day |
| `special_days.apart bool not null default false` | movie night apart |
| `partner_notes.category` also allows `'ideas'` | ideas for a day |
| `secrets` table: `code text`, `found_at timestamptz`, unique (`user_id`, `code`), RLS as every table | secrets found |
| `settings.appIcon` → `{ followTheme, specialDays }`; `settings.theme` `'frontier'` → `'vice'` when read, from local storage, sync, widgets and backups | icons, Frontier removed |

Old rows and old backups must still load. A device on the old version must not break sync.

## 10. Done when
- [ ] Only three themes exist; a phone that was on Frontier opens in Vice Nights.
- [ ] Every phone screen in § 4 matches its picture in all three themes at 390 × 844, and works at 360 × 780 and with large system text.
- [ ] Every laptop screen in § 5 works in all three themes at 1440 × 900, 1280 × 720 and 1000 px wide.
- [ ] The list of old features shows where each one is now, with nothing missing.
- [ ] Ro and Ar match the drawings; no old names or drawings remain in the app.
- [ ] Scenes are smooth, stop when hidden, and are still pictures with Reduce motion.
- [ ] Phone icon follows the theme and special days; the laptop icon is the face everywhere, sharp at 16 px.
- [ ] Three widgets, moving, no blank areas, names and covers showing.
- [ ] Points and streaks are unchanged: every rules test passes without edits to its numbers.
- [ ] Tests, lint, accessibility checks and visual baselines pass; Android, Windows and Vercel builds are green.
