# Design

How the app looks and moves. The approved pages are in `design/new-look/pages/` (153, numbered like [24]), the same screens as HTML with every size and colour in `design/new-look/screens/`, how things move in `design/new-look/films/`. Start with `design/new-look/README.md`. What round 3 changed is in `design/round-3/pages/` and, for the watch as a remote, in `design/round-3/watch-remote/` (open `index.html`); both win over the older pages. Names, tasks and numbers in the pictures are samples. Everything from before is in `design/history/`; nothing in the app uses it.

## The ideas
1. **Hand-drawn pictures fill the screen**, and the picture shows what is on.
2. **One card with one button**, and nothing behind it. What comes next is in the list below.
3. **Someone asks.** The mentor of the world speaks in short sentences on a card.
4. **Same layout in every world**, by day and by night. Only pictures, colours, fonts, corners, the progress line and the dials change.
5. Few words, nothing guilty about missed things.

## Tokens
Everything that differs per world and light is a CSS variable in `src/theme/tokens.css`. `<html>` has `data-theme` (`vice`, `skyline`, `firstlight`) and `data-light` (`day`, `night`). Screens never set their own colours, radii or fonts.

| | Vice Nights | Skyline | First Light |
|---|---|---|---|
| Big words (`--font-head`) | Sansita Swashed 700 | Bowlby One 400, × 0.80 | Bodoni Moda 600, × 1.02 |
| Everything you read (`--font-body`) | Figtree | Barlow, × 1.05 | Jost, × 1.05 |
| Text by day / soft (`--ink`, `--soft`) | #2C2140 / #5C4D62 | #15233A / #3F5168 | #1C2B2E / #43575B |
| Accent by day (`--acc`) | #B0264C | #B8231F | #7A5312 |
| Text by night / soft | #FFF8F0 / #FFD9C4 | #FFF8F0 / #CFDCF2 | #FFF8F0 / #F3DCB4 |
| Accent by night | #FFC08F | #FFCF4A | #F0C878 |
| Plain dark ground (`--ground`) | #3D1C57 | #1D315C | #1F3F45 |
| Card corners / buttons (`--r`, `--rb`) | 26 px / pill | 14 px / 12 px, ink outline and a hard shadow that is pressed in | 12 px / 10 px, a brass gradient |
| Line under the title | plain | a yellow label, turned 1.4 degrees | a small diamond in front |
| Progress of the task | a road, his car is where he is | a thread, a spider climbs along it | a scale with a red marker |
| A habit | a dial, done: a star | a web, done: a green hexagon | a bezel of ticks, done: gold |
| Icons (Phosphor, MIT) | duotone | bold | regular |
| Mentor | Dom Costa, plays pool | Doc Ila, an inventor | Colonel Rane, maps and tea |

- Text on the phone: title 38, card title 23, lines 17, small 15 to 16, never under 14. It follows the phone's text size, and "Bigger words" in Settings adds to it. Contrast at least 4.5 : 1, also over a picture.
- Tap targets at least 44 px (48 dp on widgets). Nothing is red.
- **Cards are glass** (`--gl` with a blur). While the picture moves they are 88% solid (`--gs`, set by `data-moving`), because a live blur over a film is too slow on a phone. The colours are tested over the pictures, not on an empty page.
- **Paper grain** (`art/grain.png`) lies over the picture only.
- **The six reasons** why something slipped have one colour each (`--why-…`), the same on the stones, the bars and in the wrap. Vice Nights: too big violet, came up coral, forgot teal, no mood ochre, no start blue, longer pink; the other worlds have their own six. Next to a colour there is always a word or a number.
- Fonts and icons are made by `npm run look:base` (`scripts/base-art.mjs`) from `@fontsource` and `@phosphor-icons/core`: only the weights and signs in use.
- Words come from `src/theme/vocabulary.ts` and `src/content/`; `COPY.md` has every one of them and says how the app and the three mentors talk. Places, titles and buttons are the same everywhere.

## Shared parts (`src/components/`)
`kit.tsx` (buttons, links, ticks, switches, steppers) with `ui.module.css`, `rows.tsx` (rows in a card), `Page.tsx` and `PageHead.tsx` (title, back arrow, the picture behind), `Deck.tsx` (the card stack), `HabitDial`, `BoxPicker` (the four boxes as a graph), `TimeField` (a time he types), `Icon`, `Segmented`, `Sheet`, `StepsEditor`, `Toast`, `UnlockMoment`. Use these before writing new ones.

## Layout
- **Phone:** the picture is as wide as the screen and starts at the top; on a longer screen the colour of its floor goes on below it, on a shorter one it moves up a little so that no card cuts through a face or feet. Cards 14 px from the edge, text 24 px. Checked at 390 × 844, 360 × 780 and with large text. The phone's own clock and battery at the top are dark over a light picture and light over a dark one, also over the yearly wrap (`src/platform/systemBars.ts`).
- **Laptop** from 1000 px (`useWide()`): the picture covers the window, anchored to the bottom; margins 48 px, the menu at the top in the middle. Its own Today, Tasks, Shelf and Plans, the other pages as a column. A window wider or lower than the drawing cuts the picture above and below so that his feet stand just over the cards and his head stays clear of the menu (`src/scenes/place.ts`). Checked at 1440 × 900, 1920 × 1048, 1536 × 816, 1366 × 680 and 1280 × 820. Long lists scroll without a bar.
- **The pop-up:** 92 px (tiny) or 376 px wide, with 8 px of air for its shadow (`src/app/panel/`, the window in `src-tauri/src/popup.rs`). The strip stays where it is and its card opens away from the edge (`data-up`, `data-left`). The round picture of the moment is 58 px (`art/round/`, also in the phone's notifications), with the time left as a ring. The window is measured, not counted. It is gone while the app's own window is in front. `e2e/pop-up.spec.ts` opens every card in every world, by day, by night and with Bigger words, and fails when something is cut off or a button is under 44 px.
- **The title bar of the Windows app** has the colour of the page's top edge (`src/theme/titleBar.ts`, `DesktopBridge.tsx`, the command `title_bar` in `src-tauri/src/lib.rs`). Rooms have one colour per world and light; for the pictures that look different up there `node scripts/title-bar.mjs` measures `art/laptop/` and writes `titleBar.json`. Run it again after a change to those pictures. Windows 10 only gets light or dark.
- **The planner:** the rules in `src/rules/planner.ts` (what goes where, what makes room, when he is done), the screen in `src/app/day/` (`DayPlan.tsx` draws and drags, `Planner.tsx` is everything around it). An hour is as high as fits, at least 58 px; five minutes are drawn higher than they are long so that they can be read, and quick ones next to each other are one block. `e2e/planner.spec.ts` drags in a real browser, with a mouse and with a finger.

## The pictures
`art/phone/<world>/<day|night>/<name>.webp` and `.webm` (780 × 1688 for 390 × 844), `art/laptop/…` (1440 × 900). A `.webm` is a silent loop that closes by itself, 15 frames a second; the `.webp` is its frame at `stillAt` seconds. `art/scenes.json` lists them all, with what moves on the laptop. World folders: `vice`, `skyline`, `first-light`. In the app a name is a `PictureName` (`src/scenes/pictures.ts`).

**Which picture when** is one pure function, `pictureNow` in `src/rules/scene.ts`, first match wins: a day or film for two, a plan by kind and who goes, sleep, a clock (a call, or work), being asked, a game, reading, a film or walk from the watch, push-ups, a meeting in the calendar, the evening before a trip, planning, lunch, all done, then his usual day. The phone, the laptop, the pop-up, the widgets and the watch all use it. While "Only my own things" is on, `soloOf` (`src/rules/onlyMine.ts`) turns every picture of two into one of him alone. Pages that are not about now have a fixed picture. Day or night comes from the sun in Mumbai (`src/rules/sun.ts`); cinema and shows exist only at night.

**Playing the pictures** (`src/scenes/ScenePlayer.tsx`; each screen says its picture with `backdrop.ts`, one player at the bottom of the app shows it):
1. The still picture is there at once. The film loads behind it, starts at `stillAt` and only then becomes visible, so nothing jumps.
2. It moves for 30 seconds after the last touch, then goes on to `stillAt` and stops there.
3. It stands still with Reduce motion or "Pictures move" off, in battery saver, when the window or screen is hidden, and behind an open sheet. If a film can't play, the still picture is enough.
4. One film at a time, two during a turn.

**The turn** (`Turn.tsx`), when Done changes the picture: his car drives across (Vice Nights), he swings over (Skyline), a camera closes and opens (First Light). 0.6 s; with Reduce motion a short fade.

**What each app carries:** the build copies only what the device needs (`ART=phone`, `ART=windows`, else everything; `vite.config.ts`).

**The dog** on a walk is a black Labrador with a blue vest and a yellow edge, in all three worlds. The widgets have none.

**Drawing more:** the programs are in `design/new-look/source/draw/`, its `README.md` says how. Same two people everywhere: Ro is 180 cm, Ar 170, checked against `design/new-look/cast-1.webp`.

## The little secrets
Fifteen small drawings (`art/ui/secret-*`, from `secret_art.py`), laid on where a picture has room: `src/scenes/secretSpots.ts` has the place for every picture, `SecretLayer.tsx` draws them. Some are part of a picture already; there only a tap area is needed. Only what is drawn can be tapped. `e2e/secrets.spec.ts` finds all fifteen.

**The twelve finds** (`art/ui/secret-find-01` to `-12`, made by `scripts/finds.mjs` from `design/round-4/finds`): one a month, its place moves each week. Where another secret stands at that place, the find waits a week in that picture; in the phone's pictures of a call, push-ups, packing and the gym there is no room for one.

## In the planner
Moves slide for 200 ms, ease out, and a block that is let go settles without a bounce; with less motion it fades in at its new place. The time to get somewhere is hatched. An empty list is Ro resting (`Resting.tsx`, the round picture) and one line.

## Sunday's stones
[148] to [150]: the picture `wk_rocks` without stones, and the stones laid on top (`src/scenes/Stones.tsx`), one file per place, reason and light (`sunday.py`). The biggest reason gets the biggest stone; the number is drawn by the app.

## The yearly wrap (`src/app/year/`)
Films from `art/phone` and layers from `art/wrap` (`layers.json` has every place in units of 390 × 844): lit windows, numbers on the stones and the pile of books are drawn by the app. `films.ts` says which film a card has, `WrapPicture.tsx` puts the layers together, `WrapWords.tsx` the words. The colours under the words come from the pictures themselves (`art/wrap/tones.json`, made by `wrap_tones.py`). The poster is drawn on a canvas (`poster.ts`). "2027" in the first picture is drawn: for another year change it in `wrap.py`.

## App icons
**Phone, "Little world":** three scenes, one per theme, whose sun changes on special days: 27 icons. The finished layers are in `design/round-3/icons` and are copied as they are, never drawn or pressed again; `mark.svg` (hair, glasses, beard) is the themed icon and the small one of a notification. File endings and when: none (every day), `-date` (date day, anniversaries), `-movie` (movie night, from 5:00 pm), `-birthday`, `-milestone` (streak of 100, 200, 365), `-diwali`, `-holi`, `-christmas` (24 and 25 Dec), `-newyear` (31 Dec and 1 Jan). If several match: date, movie, partner's birthday, friend's birthday, anniversary, milestone, festival. Two switches in Settings, This phone: "Follows my theme" and "Changes on special days".
- `src/rules/appIcon.ts` picks; the phone switches only while the app is closed and at most once a day (`AppIconSwitcher.kt`).
- `npm run icons:art` puts the icons in their places and writes the list of launcher names in `AndroidManifest.xml`. Names only older versions used stay there, off: never delete one while a phone might still be on it.

**Laptop and web: Ro's face, always**: `art/icons/ro-face-vice.png` on the sunset of the phone's Vice Nights icon, closer for 16, 20 and 24 px (`npm run icons:art`). Windows remembers icons by file name, so the installer (`src-tauri/windows/hooks.nsh`) points the shortcuts at `ro-face-<hash>.ico`, a new name for every new picture, and the app sets the taskbar icon itself. `scripts/check-windows-icons.ps1` checks both on the build machine.

## Widgets
Four, built with Jetpack Glance (`android/app/src/main/java/com/lifetracker/app/widgets/`) [74]. `src/rules/widgets.ts` writes everything they need for today and tomorrow; `WidgetModel.kt` works out what to show at this moment, so they are right while the app is closed.
- **Now 4 × 2:** the picture of the moment, what is on, how long it still takes, and a tick. **Next plan 2 × 2** and larger: the picture of the plan and when; with nothing planned the days together. **Your habits 2 × 2:** the four dials, push-ups and plank tick here. **Quick note 4 × 1.**
- **Movement:** a widget can only flip through ready-made pictures. Work, reading, gaming and sleeping have eight frames each (`art/widgets`), the others stand still. In battery saver, or with "Remove animations" on, all of them do.
- The pictures are cut from `art/phone` while Android builds (`android/app/build.gradle`); `npm run widgets:art` draws the small signs and the four previews.
- The receivers keep the names they had before, so a widget that is already on the home screen turns into its new one.
- The phone's own corner radius, text over a fade, 48 dp taps, no empty areas, no old day's numbers after midnight. Headlines are drawn in the world's font; other text uses the phone's own.

## Watch
The face [r3-10] is in `design/round-3/README.md` and `docs/FEATURE-ROUND-3.md` § 11, the ring and the idea in `docs/FEATURE-WATCH-FACE.md`.
- **The pictures** are in `art/watch/now/`: every scene of the phone, by day and by night, 400 × 400, with the frames of what moves cut to a box (`now.json`). They are cut down to 16 bit. **Don't resave them.** `parts/` has the ring by day and by night and his ride, `preview/` the pictures for the watch's own list, `fonts/` the fonts.
- **`scripts/watch-faces.mjs` makes six faces** from one template in Watch Face Format 4: two for each world, with the same pictures. Everything that moves does not fit into one, because Google counts four bytes for every dot of what moves: the everyday face moves what is on every day, the other one a day out or a film for two (`WatchKind`). `LEAVE_OUT` in the script says what stands still to fit: in the everyday faces the dog moves with half the frames by day; in Skyline also at night, and there packing, push-ups and chai stand still at night. The script counts it and Google's validator checks each face; `memory-footprint` from github.com/google/watchface measured at most 103,961,460 of 104,857,600 bytes (Skyline), 2.5 MB with the wrist down. Conditions that choose a picture are true for one picture only: a watch looks again when a condition changes, so "below 32" is missed when "below 31" was true before. The browser preview can't show that; the emulator can, and `scripts/watch-test/which-picture.sh` says whether each photo shows the picture that was sent.
- **How a face knows:** the lowest slot of the face gets one number from the watch app, 2 × the picture + 1 at night (`PictureSource` in `Sources.kt`, the numbers in `src/rules/watchPictures.ts`). Everything that depends on day or night is in this slot. Dots and next plan come from two more sources and use the same light. Nothing known: the picture by the clock (`src/rules/watchHours.ts`) and the sun.
- **The remote** (`RemoteView.kt`): round pictures cut from the phone's with `npm run watch:art`, icons with `npm run watch:icons`. By day a light veil and dark words, at night the dark one. Still pictures; with the wrist down the time, what runs and for how long. Everything the bezel does, two small arrows or a swipe do too; 48 dp at least.
- **What it asks** ([91] to [93], [r3-09]) is the watch app's own: a notification, a buzz it makes itself, and the drawn screen (`Asks.kt`, `Buzzer.kt`, `AskView.kt`). Three short buzzes are a question, two longer ones a task, a meeting or leaving, one long one is a clock of the remote that is over. The screen after a clock [r4-06] has "+15 min" and "Done" as words, "Ask in 5 min" below.
- `node scripts/watch-faces.mjs --xml && node scripts/watch-preview.mjs <folder>` draws every face in a browser and fails when more than 15% is lit with the wrist down (measured: 5.8% at most).
- `scripts/watch-test/emulator.sh` (in GitHub Actions) puts the faces on a real Wear OS 6 system, moves its clock through the day, taps through the remote and takes pictures. Trust those over the browser.
- After a change to the artwork or the template the phone sends the new face by itself. The laptop is only needed again after a change in `android/wear` or `android/watch-shared`; when the phone needs a newer watch app, `KNOWS` in `WatchModel.kt` goes up and Settings, Watch says so.

## Checking a change
- `npm run test:visual` (Playwright): every screen in three worlds against `e2e/__screenshots__`, the fifteen secrets, and every card of the pop-up. The pictures behind most pages are left out of the comparison (`e2e/no-pictures.css`), so a new drawing does not change all of them. The baselines are from GitHub's machine: when a change is meant, take the new ones from the branch `screenshots/<branch>` that the check proposes, and look at them first. On the laptop's Today only the middle between list and day shows the whole picture: the secrets stand there (`secretSpots.ts`), checked at 1536 × 816.
- `SIDE=1 npm run test:visual` puts each screen next to its approved page (`test-results/side/`).
