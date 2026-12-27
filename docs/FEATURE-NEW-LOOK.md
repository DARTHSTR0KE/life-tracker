# Parts B and C: the new look

> **Built (Dec 2026).** Where things are: `DESIGN.md`, `SPEC.md`, and the table in `PHASE-12.md`. Left out: photos ("Add a photo" on [52], § 4 allows it). Differs from the pages: the clock [25] also has a back arrow and "More" (Pause, +10, steps); a held note has two buttons, "Get back in" and "Later"; on the laptop's day line things finished around the same time are one block, "3 done"; three small ticks before a thing goes out [30] only for work, with steps, or when it was to be "ready to send"; the laptop keeps "Still open today" as a Windows toast without a mentor picture.

Hand-drawn pictures that fill the screen, one card with one button, and a mentor who asks. It replaces how every screen looks. What the app can do today stays, unless § 11 says it goes.

## 1. Where to look
- `design/new-look/README.md`: what is in the folder.
- `design/new-look/pages/NNN.webp`: page NNN of the review document, all three worlds next to each other. `pages.json` lists number, name, what it says and the matching HTML.
- `design/new-look/screens/NNN-….html` with `look.css`: the same screens as real HTML and CSS, every world and every step. **Take sizes, colours, spacing and words from there.** Open them through a local web server from the root of the repo. The app gets its own clean components; don't paste this HTML into it.
- `design/new-look/films/`: how things move (turning to the next picture, finishing, the day line, the wrap).
- `design/new-look/planner/`: the mentor's rules as working code with tests (`engine.js`), every sentence (`ui.js`), and `play.html` to click through all of it.
- `art/`: the pictures the app uses. `art/scenes.json` lists them.

Page numbers below look like [24].

## 2. The three worlds
| | Vice Nights | Skyline | First Light |
|---|---|---|---|
| Big words | Sansita Swashed 700 | Bowlby One 400, size × 0.80 | Bodoni Moda 600, size × 1.02 |
| Everything you read | Figtree 500, 600, 700 | Barlow, size × 1.05 | Jost, size × 1.05 |
| Text by day / soft text | #2C2140 / #5C4D62 | #15233A / #3F5168 | #1C2B2E / #43575B |
| Accent by day | #B0264C | #B8231F | #7A5312 |
| Text by night / soft text | #FFF8F0 / #FFD9C4 | #FFF8F0 / #CFDCF2 | #FFF8F0 / #F3DCB4 |
| Accent by night | #FFC08F | #FFCF4A | #F0C878 |
| Plain dark ground | #3D1C57 | #1D315C | #1F3F45 |
| Wrap numbers / their outline | #FF6F9C / #241433 | #FFC93C / #101C33 | #E6B85C / #14272A |
| Card corners / buttons | 26 px / pill | 14 px / 12 px, ink outline and a hard shadow that is pressed in | 12 px / 10 px, a brass gradient |
| Line under the title | plain | a yellow label, turned 1.4 degrees | a small diamond in front |
| Progress of the task | a road, his car is where he is | a thread, a spider climbs along it | a scale with a red marker |
| A habit | a dial, done: a star | a web, done: a green hexagon | a bezel of ticks, done: gold |
| Icons (Phosphor, MIT) | duotone | bold | regular |
| Mentor | Dom Costa, plays pool | Doc Ila, an inventor | Colonel Rane, maps and tea |
| Currency word | pts | tokens | CR |

- Fonts come from `@fontsource`, bundled as today. Icons from `@phosphor-icons/core`, only the ones that are used.
- Text sizes on the phone: title 38, card title 23, lines 17, small 15 to 16, never under 14. They follow the phone's text size. Contrast at least 4.5 : 1, also over a picture.
- Cards are see-through (`--gl`) with a blur behind them. **No live blur over a moving picture on the phone:** while the picture moves, the card is 88% solid instead. Measure on a real page, not on an empty one.
- Paper grain: `art/grain.png`, a 512 px tile over the picture only, not over the cards, nothing to tap in it.
- Tokens stay in `src/theme/tokens.css`. Old tokens that nothing uses any more go.

## 3. The pictures
`art/phone/<world>/<day|night>/<name>.webp` and `.webm` (780 × 1688, for 390 × 844), `art/laptop/…` (1440 × 900). World folders: `vice`, `skyline`, `first-light`. A `.webm` is a loop that closes by itself, 15 frames a second, no sound. The `.webp` is the same picture standing still, exactly the frame at `stillAt` seconds in `scenes.json`.

**Playing them** (one component, `src/scenes/ScenePlayer`, used everywhere):
1. The still picture is there at once. The film loads behind it, starts at `stillAt`, and only then becomes visible, so nothing jumps.
2. It moves for 30 seconds after the last touch, then goes on to `stillAt` and stops there. A touch starts it again.
3. It stands still with Reduce motion or "Pictures move" off, in battery saver, when the window or screen is hidden, and behind an open sheet. If a film can't play, the still picture is enough and nobody sees an error.
4. Never more than one film at a time, two during a turn.
5. The picture is as wide as the screen and starts at the top. On a longer screen the colour of the floor goes on below it (take it from the last row of the picture). On the laptop it covers the window, anchored to the bottom, and the cards sit on the floor.
6. **Day or night:** day between sunrise and sunset in Mumbai, worked out on the device from the date, night otherwise. "Day and night" in [63] can also be Always day or Always night. `cinema_1`, `cinema_2`, `show` and `show_2` exist only at night.

**Turning to the next picture** [10], film `010`: when he presses Done and the picture changes. Vice Nights: his car drives across and brings the next one (`art/ui/cardrive.webp`). Skyline: he swings over, a white line cuts to the next one (`art/ui/swing.webp`). First Light: a camera closes and opens. 0.6 s. With Reduce motion a short fade. The arithmetic is in `source/screens/revwrap.py` (`big&&W==…`).

**What each app carries:** a build step copies only what that device needs: the phone `art/phone`, `art/ui`, `art/wrap`; Windows `art/laptop`, `art/ui`, `art/wrap`, all still pictures of `art/phone` and the films the pop-up needs; the web preview everything, loaded when needed and not kept in the service worker. Say in the pull request how big the installers became.

**More pictures later:** the drawing programs are in `design/new-look/source/draw/` (its `README.md` says how).

### Which picture when
`src/rules/scene.ts` stays the only place that decides, for the phone, the laptop, the pop-up, the widgets and the watch. He never picks a picture himself. First match wins:

| What is on | Picture |
|---|---|
| Date day is live, or a Day out for both | `date` |
| Movie night: both on one sofa / each at home / just him | `movie` / `apart` / `movie_1` |
| Cinema: just him or friends / both | `cinema_1` / `cinema_2` |
| Concert or show, comic con: just him or friends / both | `show`, `comic` / `show_2`, `comic_2` |
| Wedding: just him / both / friends | `wedding_1` / `wedding_2` / `wedding_3` |
| Dinner: just him / both / friends | `eat` / `dinner` / `friends` |
| Friends, or a Day out with friends | `friends` |
| Gym | `gym` |
| Trip by flight, train, bus, car, ferry, two-wheeler: just him or friends / both | `flight`, `train`, `bus`, `car`, `ferry`, `bike` / the same name with `_2` |
| Trip or Day out, just him, no way of going | `walk` |
| Goodnight was said, or he sleeps | `sleep` |
| A clock runs: a call ("call" is the first word) / packing ("pack" is, as on [9]) / anything else | `call` / `pack` / `work` |
| The mentor's morning, or he is asked something | `mentor` / `chai` |
| Game timer runs, pages logged in the last 30 minutes, push-ups or plank just open | `game`, `read`, `pushups` |
| A calendar event with a call or meeting word goes on | `call` |
| The evening before a trip, until the bag is packed | `pack` |
| Work day, nothing chosen yet | `plan` |
| Lunch, 45 minutes from the time in My day | `eat` |
| Everything of today is done | `rest` |
| Nothing special: before work / in work hours / after work with steps missing / after work / the last two hours before sleep | `coffee` / `work` / `steps` / `home` / `game` or `read`, whichever he did last |
| Weekend, nothing special | `walk` until noon, then the activity chosen in My day |

Pages that aren't about now have a fixed picture: it is in their HTML (You `coffee`, Us `date`, Shelf `read`, Settings `home`, blurred).

## 4. The phone, page by page
Bottom bar on every main page: Today, Tasks, **+**, Us, Shelf. The points at the top right open **You**. The addresses of today keep working (`MOVED`).

| Pages | Address | What changes against today |
|---|---|---|
| [12] to [17] First day | first run | Six screens instead of three, each can be skipped. **Sign-in stays e-mail and password as it is**; only the look of [12] is new. [16] has notifications, steps and calendar |
| [18] to [23], [26] to [32] The mentor | `/plan`, `/ask` | § 8 |
| [24] Today | `/` | One card with one button, the next two peeking out behind it. Then what comes next, then the four habits. The route list goes; "See the whole day" on the second card opens the day as a list. "From before", "No time yet" and calendar events are in that list |
| [25] A short clock | `/focus/:taskId` | § 8. Replaces Focus |
| [33] Nothing left | `/` | when everything of today is done |
| [34], [35] Add a task | `/tasks/new` | Title, how long, today or later. Then it shows the first gap that is long enough, marked in the day; hold and drag to move it. "Not today" gives This week or Someday. List, steps, box and "done by" sit under More. Quick add still understands "gym at 7 tomorrow" |
| [36] Quick note | `/quick-note` | Sort it later, A task, About Ar |
| [37] to [39] Tasks, sorting, one task | `/tasks` | The same lists and rules in the new look. Work and Personal stay as a filter |
| [40] to [44] Shelf | `/shelf` | [42] "Stop me at": a limit for tonight that ends the game timer with a question. [43] two questions, then one suggestion from his shelf |
| [45] to [56] Us and plans | `/us/…` | § 7 |
| [57] to [61] You | `/me/…` | Treats, badges, your week, little secrets, settings, and from part D "Why things slip", from part E "Your year" |
| [62] to [70] Settings | `/me/settings/…` | Eight pages. Everything that can be set today must still have a place; put what the pages don't show under a last row "More" on the page it belongs to. Search stays |
| [71] to [73] Evening | `/goodnight` | Close the day, one question, good night with the heart from part A |

New settings: "Plan at most" 70% (50 to 90), lunch 13:30, "Ask me to close the day" 23:15 [64]; rest day and "Start small again" [65]; how often and where he is asked, clock length [66]; "Buzz for…" on the watch [69].

**Rest day** (none at first): a day of the week on which a missed day doesn't end the streak. It doesn't add to the streak either, unless it is a done day. **Start small again** (on at first): after three missed days in a row the four targets are half as big, rounded up, until the next done day. Points stay the same. Both are new rules for `RULES.md` with their own tests; they count from the day the setting was made.

**Where a page shows more than the app can know**, this is what counts:

| Page | Instead |
|---|---|
| [12] a link by e-mail | e-mail and password, as today |
| [42] "Everything in it, 45" | only if the hours lookup gives that number, otherwise the line is left out |
| [51] "Traffic is slow on Saturdays" | "{25} minutes to get there." There is no traffic or map service |
| [53] two times "Ready" | he taps both, on his own phone. Then ten seconds count down |
| [54] "Tickets and IDs, kept on this phone" | "Tickets booked", a tick, as today. No documents are kept |
| [55] "I ask for ideas three weeks before" | one more reminder for the partner's birthday, 21 days before: "Any ideas for a present?" |
| [58] Treats | his own treats, and under them the power-ups of today (freeze, repair, double-XP hour) |
| [59] "14 of 40" and the names | the badges and milestones of `RULES.md`, with new little drawings from the icon set |
| [61] "4 of 12" and the names | the fifteen secrets of today with their names and hints |
| [67] "Send notes after the client call" | "Make it a task" on an event, as today |
| [68] "Where I am" | left out. The app never asks for his location |

**Photos** [52]: "Add a photo" keeps a copy of at most 1600 px on the phone and in a private bucket `photos` (own rows only), at most ten a day. Shown on the day in "Been and done". If this turns out to be more than a small piece of work, leave the button out and say so.

## 5. The laptop [76] to [84]
The picture fills the window. Menu at the top in the middle (Today, Tasks, Us, Shelf), points and "Add a task" at the right. No rail.
- **The day line** [127], film `127`: his hours from wake to sleep on one line, blocks as wide as they are long. The sun travels along the top at the current time, sets at sunset, and the moon takes over. The thin line under it shows where he is. No head on it.
- At the desk the pictures move (`laptopMoves` in `scenes.json`); outside they stand still.
- Ctrl K, N, T, W, S, Space, F, arrows and ? stay as they are. Drag on [78] and [80].
- It opens at 1280 × 820. From 1000 px wide this layout, under it the phone's.

## 6. Pop-up, widgets, notifications, watch
**Pop-up** [85] to [88]: open 390 px wide, or the small strip. Now and then Ro says something: after an hour, "Water, and a stretch?" with "Ten minutes off" and "Keep going". The mentor asks and holds things here (§ 8). Place, size, shortcut and tray menu stay.

**Widgets** [74]: Now with a tick (4 × 2), the next plan (2 × 2), the four habits (2 × 2), quick note (4 × 1). The pictures are cut from the still pictures; the widgets for work, reading, gaming and sleeping may move with the eight frames in `art/widgets/<world>/<name>-<day|night>-1.webp` to `-8.webp` (780 × 494). The widgets he has on his home screen now must turn into the closest new one by themselves: keep the receivers' names. Rules for ticks, midnight and battery saver stay.

**Notifications** [75]. Each one names the thing, says why now, and can be answered there. Nothing useful to say: nothing is sent. Not more than six a day (his number in [66]; reminders of plans and birthdays don't count), never before 9:30, never in a meeting, while he sleeps, or while something for both of them is on.

| When | Title and text | Buttons |
|---|---|---|
| 10 minutes before a task with a time | "{task} in 10 minutes" "First step: {step}. You kept {90 minutes} for it." | Start now, Move 1 hour |
| A clock ended, or a quiet hour (§ 8) | "How's it going?" "{20 min} on {the report}." | Good, Stuck, Done |
| Something held is due | "I'm holding {the report}" "You were at: {line}." | Get back in, Later |
| An event ended 10 minutes ago and he has not moved on | "Still on the {client call}?" "It was meant to end at {14:45}." | Done, 30 more min |
| A gap of 20 minutes or more in work hours and something small has waited three days | "Free until {17:30}" "{Call the plumber} takes {10 minutes}. It has waited longest." | Do it now, Tomorrow |
| Between 18:00 and 21:00, 500 to 4,000 steps missing, and a gap for it (100 steps a minute) | "{1,400} steps to go" "A {15} minute walk does it, with time to spare before {dinner}." | I'm walking |
| 15 minutes before he has to leave | "Leave in 15 minutes" "{Dinner} is {25} minutes away." | On my way |
| 18:40 the evening before a trip | "Pack for {Alibaug} tonight?" "{8} things on the list. You leave at {10:20} on {Saturday}." | Tonight, Tomorrow |
| 18:00 the day before a plan with a time to leave | "{Day out} on {Saturday}" "Leave the house at {10:20}." | Got it |
| 45 minutes before he closes the day, one or two habits open | "{Two} habits left" "{Push-ups and plank}. {Four} minutes for both." With a streak over 3 also "Day {23} of your streak is safe." | Start both, Skip today |

"Still open today" at 21:30, birthdays, anniversaries and movie night stay. The fixed nudge slots and their lines in `messages.json` ("The board's waiting…") go. On the phone Ro's head is the picture, on the laptop and the watch the mentor.

**Watch** [89] to [93]: `design/new-look/watch/README.md` has the new face, frame by frame, for the template in `scripts/watch-faces.mjs`. Angles, dots, texts and the way it gets to the watch stay as in `FEATURE-WATCH-FACE.md`. New in the watch app: "How's it going?" [91], "Back into it" [92] and "Time to leave" [93]. A buzz, a line and two round buttons, answered on the watch and sent to the phone. Take the simplest thing that buzzes reliably on Wear OS 6 (a notification with two actions; the drawn screen opens on a tap). Off for each in [69].

## 7. Plans [45] to [56]
One "Add a plan" for everything:
1. **What** [47]: Cinema, Movie night, Dinner, Day out, Trip, Concert or show, Wedding, Comic con, Friends, Gym, Something else. Or typed ("cinema Saturday 9 pm"), understood on the device as today.
2. **Who's going, and when** [48]: Just me, Both of us, Friends. The picture changes at once: Ar walks in, or the circle dances. It remembers the last answer for each kind. First answers: cinema, movie night, dinner and day out both; wedding, comic con, gym, trip, show and something else just me; friends friends.
3. Only for a movie night: **Same sofa** or **Each at home** [49].
4. Under More: place, "How long to get there?", stops, tickets, bag, going by, calendar, every week.

- **A title never has a name in it.** "Cinema", not "Cinema with …". Who goes is the column `who` and shows as a heart [46] and in the picture. Old titles stay as he wrote them.
- **Both of us** means: Ar is in the picture, it is on the Us page, it counts as a day together in the wrap, the mentor is quiet while it is on, and a Day out for both is a date day with everything a date day has (`special_days`, no second way to make one). A movie night stays a `movie_night`.
- While it is on [52]: the app is quiet, stops can be ticked, photos added, "End the day" ends it.
- Each at home [53]: a countdown from ten, so both press play in the same second.
- [51] says when to leave the house: first stop minus `travel_min` minus 10 minutes.
- [55] counts days together from 17 May 2026, as today.

## 8. The mentor
No AI. The rules are `design/new-look/planner/engine.js`; move them to `src/rules/` as pure TypeScript functions with the tests of `test.js` and more. The sentences are in `ui.js` (`SAY`, `V`); they go to the content files, per world where they differ.

**In the morning** (Today shows it once when work starts and nothing is chosen; also from +, and always at `/plan`). He can stop after any step.
1. [18] How much of the day is free: his hours minus events, lunch and breathing space. 70% of it gets planned, never more.
2. [19] Everything out of his head, with a guess how long. Tasks of today and notes to sort are already on it.
3. [20] Things of two minutes come first, one at a time. A call asks what he wants to say.
4. [21] For at most two things without a date: "What happens if this waits till tomorrow?" Someone is stuck, It costs me something, Nobody notices but I care, Nothing happens.
5. [22] One suggestion with its reason. "Another one" is always there. Three big things at most, one sitting of small ones.
6. [23] The finish line before the start: a rough version, one part finished, or ready to send.

**Weight:** due today 40, someone waits 30, due tomorrow 25, waiting costs something 20, he cares about it 15, due within five days 10, moved again and again 5 a day up to 15. **Real time:** his guess times his own average for finished tasks of that list (at least three of them, between 1 and 2), otherwise times 1.25.

**During the day.** [25] The clock runs 20 minutes (his number in [66]). "I'm stuck" and "Something came up" are always one tap away.
- [26] It ends: "How's it going?" Another 20, stuck, done, something came up. After an hour the first answer is ten minutes off.
- [27] Stuck: too big (the smallest part, ten minutes), boring (a ten-minute race), not good enough (a bad version on purpose, ten minutes), lost the thread (back to the last clear line, two minutes).
- [28] Something came up: he says when it should come back, with real moments of this day (in 30 minutes, after the review, before I stop, tomorrow), and one line where he was. [29] It comes back at that time with the line.
- [30] The last bit: three small ticks before it goes out, when it is due today, someone waits, or the finish line was "ready to send".
- [31] Done: one next thing, or ten minutes off. [32] When the day slips: no red, the old plan is gone, one small thing that fits.

**When it asks** (`nextAsk`): at the end of a clock; when something held is due; or after 60 minutes without anything, at least 45 minutes after the last time. Not in an event or its ten minutes after, not outside work hours, not on a day off, not during something for both. Six times a day at most. It asks on the pop-up and with a buzz on the watch; on the phone only when both are away (nothing from them for ten minutes). An answer on one device closes the question on all of them.

**Kept in the database:** `tasks.wait text`, `tasks.wait_who text`, `tasks.enough text`, `tasks.hold_at timestamptz`, `tasks.hold_line text`. How often he was asked today is a `day_facts` row `asks`. The running clock is the open `focus_sessions` row, as today.

**In the evening** [71]: tick what got done; the rest gets a time; what is held is listed. Then one question [146] for the biggest thing that slipped (part D), then good night [73].

## 9. Words
Indian English. Short sentences, plain verbs, he is spoken to directly. The pages have the words; new ones follow them. Nothing is called failed, overdue or late. No long dashes, no exclamation marks except where a page has one. "Ar" is the character's name in every text about her; the partner's name from Settings is used only in notes, birthdays and reminders, as today.

## 10. What has to go on working
Sync, offline use, backup and import from every older version, points, XP, badges, freezes, the fifteen little secrets (their drawings: tower, ufo, jet, gator, flamingo, spider, swing, mini, polas, pizza, case, lasers, bow, coupe in `art/ui/`; same codes, same rules, found by tapping. Some are already part of a picture, like the egg tower in the Vice Nights street or the visitor behind the bedroom window: there a tap area is enough. The others are laid on where the picture has room), calendars and "Make it a task", "Count for yesterday", From before, special days, app icons, the watch, Start fresh, Report a problem, screen readers, large text.

**App icons:** the 27 little worlds on the phone stay. The laptop's face becomes the new Ro (`art/icons/ro-face-vice.png`, on the ground it has now), with a new file name, so Windows shows it.

## 11. What goes
The moving street made of layers and its art (`src/scenes/worlds.ts`, `rooms.ts`, `travel.ts`, `outings.ts`, `stage.ts`…), the old Ro and Ar (`src/characters/`), the route drawings and the old timer dials, the cute moments' old drawings (the moments themselves go too: the pictures do this now), the laptop's rail, fixed nudge slots. Delete what nothing uses any more, with its tests, in the last step of part C. `design/final/` and the older design folders move to `design/history/`.

## 12. Done when
- [x] Each page in the list of § 4, 5 and 6 looks like its picture in all three worlds, by day and by night. The visual tests compare the app with `design/new-look/pages` side by side, and someone has looked at every one.
- [x] Nothing jumps when a picture starts or stops moving, and it rests after 30 seconds.
- [x] The picture follows the day through a whole pretend Thursday [9], on phone, laptop, pop-up, widget and watch alike.
- [x] A plan of each kind can be made for each "who", and no title has a name in it.
- [x] The mentor's rules pass their tests, and a day can be planned, interrupted, picked up again and closed without a dead end.
- [x] Nothing of § 10 got lost: a table in the pull request says where each old feature is now.
- [ ] Installed over the version before, on phone, laptop and watch, with all data. *(he does this himself)*
- [ ] A first look at Today takes under 2 seconds on the phone, and scrolling stays smooth while the picture moves. *(measured in a browser only, the phone is his to check)*
