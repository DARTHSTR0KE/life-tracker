# Design

How the app looks and moves. The approved pages are in `design/new-look/pages/` (153, numbered like [24]), the same screens as HTML with every size and colour in `design/new-look/screens/`, how things move in `design/new-look/films/`. Start with `design/new-look/README.md`. Names, tasks and numbers in the pictures are samples. Everything from before is in `design/history/`; nothing in the app uses it, apart from the drawings of the phone icons in `design/icons/`.

## The ideas
1. **Hand-drawn pictures fill the screen**, and the picture shows what is on.
2. **One card with one button.** What comes next peeks out behind it.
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
- Words come from `src/theme/vocabulary.ts` and `src/content/`. Places, titles and buttons are the same everywhere.

## Shared parts (`src/components/`)
`kit.tsx` (buttons, links, ticks, switches, steppers) with `ui.module.css`, `rows.tsx` (rows in a card), `Page.tsx` and `PageHead.tsx` (title, back arrow, the picture behind), `Deck.tsx` (the card stack), `HabitDial`, `Icon`, `Segmented`, `Sheet`, `StepsEditor`, `Toast`, `UnlockMoment`. Use these before writing new ones.

## Layout
- **Phone:** the picture is as wide as the screen and starts at the top; on a longer screen the colour of its floor goes on below it, on a shorter one it moves up a little so that no card cuts through a face or feet. Cards 14 px from the edge, text 24 px. Checked at 390 × 844, 360 × 780 and with large text. The phone's own clock and battery at the top are dark over a light picture and light over a dark one, also over the yearly wrap (`src/platform/systemBars.ts`).
- **Laptop** from 1000 px (`useWide()`): the picture covers the window, anchored to the bottom; margins 48 px, the menu at the top in the middle. Its own Today, Tasks, Shelf and Us, the other pages as a column. Checked at 1440 × 900 and 1280 × 820.
- **The pop-up:** 390 px wide or the strip (`src/app/panel/`, sizes in `src/rules/panel.ts`, the window in `src-tauri/src/lib.rs`).
- **The day line** (laptop): `src/rules/dayLine.ts`, drawn by `src/app/wide/DayLine.tsx`. Things finished around the same time are one block, "3 done".

## The pictures
`art/phone/<world>/<day|night>/<name>.webp` and `.webm` (780 × 1688 for 390 × 844), `art/laptop/…` (1440 × 900). A `.webm` is a silent loop that closes by itself, 15 frames a second; the `.webp` is its frame at `stillAt` seconds. `art/scenes.json` lists them all, with what moves on the laptop. World folders: `vice`, `skyline`, `first-light`. In the app a name is a `PictureName` (`src/scenes/pictures.ts`).

**Which picture when** is one pure function, `pictureNow` in `src/rules/scene.ts`, first match wins: a day or film for two, a plan by kind and who goes, sleep, a clock (a call, or work), being asked, a game, reading, push-ups, a meeting in the calendar, the evening before a trip, planning, lunch, all done, then his usual day. The phone, the laptop, the pop-up and the widgets all use it; the watch has its own hours (`src/rules/watchHours.ts`). Pages that are not about now have a fixed picture. Day or night comes from the sun in Mumbai (`src/rules/sun.ts`); cinema and shows exist only at night.

**Playing the pictures** (`src/scenes/ScenePlayer.tsx`; each screen says its picture with `backdrop.ts`, one player at the bottom of the app shows it):
1. The still picture is there at once. The film loads behind it, starts at `stillAt` and only then becomes visible, so nothing jumps.
2. It moves for 30 seconds after the last touch, then goes on to `stillAt` and stops there.
3. It stands still with Reduce motion or "Pictures move" off, in battery saver, when the window or screen is hidden, and behind an open sheet. If a film can't play, the still picture is enough.
4. One film at a time, two during a turn.

**The turn** (`Turn.tsx`), when Done changes the picture: his car drives across (Vice Nights), he swings over (Skyline), a camera closes and opens (First Light). 0.6 s; with Reduce motion a short fade.

**What each app carries:** the build copies only what the device needs (`ART=phone`, `ART=windows`, else everything; `vite.config.ts`).

**Drawing more:** the programs are in `design/new-look/source/draw/`, its `README.md` says how. Same two people everywhere: Ro is 180 cm, Ar 170, checked against `design/new-look/cast-1.webp`.

## The little secrets
Fifteen small drawings (`art/ui/secret-*`, from `secret_art.py`), laid on where a picture has room: `src/scenes/secretSpots.ts` has the place for every picture, `SecretLayer.tsx` draws them. Some are part of a picture already; there only a tap area is needed. Only what is drawn can be tapped. `e2e/secrets.spec.ts` finds all fifteen.

## Sunday's stones
[148] to [150]: the picture `wk_rocks` without stones, and the stones laid on top (`src/scenes/Stones.tsx`), one file per place, reason and light (`sunday.py`). The biggest reason gets the biggest stone; the number is drawn by the app.

## The yearly wrap (`src/app/year/`)
Films from `art/phone` and layers from `art/wrap` (`layers.json` has every place in units of 390 × 844): lit windows, numbers on the stones and the pile of books are drawn by the app. `films.ts` says which film a card has, `WrapPicture.tsx` puts the layers together, `WrapWords.tsx` the words. The colours under the words come from the pictures themselves (`art/wrap/tones.json`, made by `wrap_tones.py`). The poster is drawn on a canvas (`poster.ts`). "2027" in the first picture is drawn: for another year change it in `wrap.py`.

## App icons
**Phone, "Little world":** three scenes, one per theme, whose sun changes on special days: 27 icons (`design/icons/phone`). File endings and when: none (every day), `-date` (date day, anniversaries), `-movie` (movie night, from 17:00), `-birthday`, `-milestone` (streak of 100, 200, 365), `-diwali`, `-holi`, `-christmas` (24 and 25 Dec), `-newyear` (31 Dec and 1 Jan). If several match: date, movie, partner's birthday, friend's birthday, anniversary, milestone, festival. Two switches in Settings, This phone: "Follows my theme" and "Changes on special days".
- `src/rules/appIcon.ts` picks; the phone switches only while the app is closed and at most once a day (`AppIconSwitcher.kt`).
- `npm run icons:art` draws the icons and writes the list of launcher names in `AndroidManifest.xml`. Names only older versions used stay there, off: never delete one while a phone might still be on it.

**Laptop and web: Ro's face, always**: `art/icons/ro-face-vice.png` on the sunset of the phone's Vice Nights icon, closer for 16, 20 and 24 px (`npm run icons:art`). Windows remembers icons by file name, so the installer (`src-tauri/windows/hooks.nsh`) points the shortcuts at `ro-face-<hash>.ico`, a new name for every new picture, and the app sets the taskbar icon itself. `scripts/check-windows-icons.ps1` checks both on the build machine.

## Widgets
Four, built with Jetpack Glance (`android/app/src/main/java/com/lifetracker/app/widgets/`) [74]. `src/rules/widgets.ts` writes everything they need for today and tomorrow; `WidgetModel.kt` works out what to show at this moment, so they are right while the app is closed.
- **Now 4 × 2:** the picture of the moment, what is on, how long it still takes, and a tick. **Next plan 2 × 2** and larger: the picture of the plan and when; with nothing planned the days together. **Your habits 2 × 2:** the four dials, push-ups and plank tick here. **Quick note 4 × 1.**
- **Movement:** a widget can only flip through ready-made pictures. Work, reading, gaming and sleeping have eight frames each (`art/widgets`), the others stand still. In battery saver, or with "Remove animations" on, all of them do.
- The pictures are cut from `art/phone` while Android builds (`android/app/build.gradle`); `npm run widgets:art` draws the small signs and the four previews.
- The receivers keep the names they had before, so a widget that is already on the home screen turns into its new one.
- The phone's own corner radius, text over a fade, 48 dp taps, no empty areas, no old day's numbers after midnight. Headlines are drawn in the world's font; other text uses the phone's own.

## Watch
`design/new-look/watch/README.md` has the face, `docs/FEATURE-WATCH-FACE.md` the rules; pictures, parts and fonts are in `art/watch/`. `scripts/watch-faces.mjs` makes the twelve faces (three worlds: everyday, date day, movie night, movie night apart) from one template in Watch Face Format 4 and has Google's validator check each one. Ring, marker, line and pictures are in the face; the dots and the next plan come from the watch app (`DotsDrawing.kt`, `Sources.kt`). `src/rules/watchHours.ts` is the one place for the ring's hours and angles.
- The three questions [91] to [93] are the watch app's own: a notification that buzzes, and on a tap the drawn screen (`Asks.kt`, `AskView.kt`).
- `node scripts/watch-faces.mjs --xml && node scripts/watch-preview.mjs <folder>` draws every face at every hour in a browser and fails when more than 15% is lit with the wrist down.
- `scripts/watch-test/emulator.sh` (in GitHub Actions) puts the faces on a real Wear OS 6 system, moves its clock through the day and takes pictures. Trust those over the browser.
- After a change to the artwork or the template the phone sends the new face by itself. The laptop is only needed again after a change in `android/wear` or `android/watch-shared`.

## Checking a change
- `npm run test:visual` (Playwright): every screen in three worlds against `e2e/__screenshots__`, and the fifteen secrets. The pictures behind most pages are left out of the comparison (`e2e/no-pictures.css`), so a new drawing does not change all of them. The baselines are from GitHub's machine: when a change is meant, take the new ones from the branch `screenshots/<branch>` that the check proposes, and look at them first.
- `SIDE=1 npm run test:visual` puts each screen next to its approved page (`test-results/side/`).
