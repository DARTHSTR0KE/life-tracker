# Design

How the app looks and moves. Pictures: `design/final/` (start with its `README.md`): screens, the cast, scenes, icons and widgets, with the drawing programs they came from in `design/final/source/`. When words and a picture disagree, the words here win. Names, tasks and numbers in the pictures are samples.

## The ideas
1. **Three worlds:** Vice Nights (`vice`), Skyline (`skyline`), First Light (`firstlight`).
2. **One couple, Ro and Ar**, dressed for each world. Their lenses show what is going on.
3. **The day is a route.** Down the left edge on the phone, along the hours under a wide scene on the laptop.
4. **Same layout in every world.** Only the scene, colours, fonts, corners, the route drawing and the timer dial change.
5. **One main thing per screen.** Few words, nothing guilty about missed things.

## Tokens
Everything that differs per world is a CSS variable in `src/theme/tokens.css`. Screens never set their own colours, radii or font sizes.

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

- Body font: Inter. Headlines are sentence case, never all capitals, no letter-spacing.
- Text sizes, only these: 12, 13, 14, 15, 16 for text; 19 to 21 section title, 23 to 26 card title, 30 to 38 screen title, 44 and up for special moments. They follow the phone's text size.
- Spacing in steps of 4. Side padding 20 to 24. Tap targets at least 44 px (48 dp on widgets). Text contrast at least 4.5:1.
- Accent only for things you can tap and for "now". Points colour only for points. Done colour only for done. Nothing is red.
- Text over a scene always has a dark fade behind it.
- Words come from `src/theme/vocabulary.ts`. Places, titles and buttons are the same everywhere; only the character lines (`docs/messages.json`), badge names and the currency differ per theme.

## Shared parts (`src/components/`)
`kit.tsx` (Heading, Btn, TextLink, IconBtn, Tick, Bar, SectionHead) with `ui.module.css`, `Icon` (our own line icons, 24 × 24), `ListRow`, `Segmented`, `Sheet`, `NumberSheet`, `StepsEditor`, `Toast`, `UnlockMoment`. Use these before writing new ones.

## Layout
- **Phone:** the scene is 250 px high behind the status bar, content below, five tabs at the bottom. Checked at 390 × 844 and 360 × 780 and with large text.
- **Laptop:** from 1000 px (`useWide()`), files in `src/app/wide/`. An 88 px rail, "Add or find anything" top right, three columns on Today and Me, four on Tasks.
- **Panel:** 360 px wide, up to 640 high, and a one-line form (`src/app/panel/`).
- **The route** (`src/scenes/dials.ts`): a road curving out of the scene with his car at now; a building whose windows light up, and he climbs down a line at now; a dashed map line with diamond stops and a watch at now.
- **The timer dial:** a speedometer, a web that fills, or a dive watch.

## Ro and Ar (`src/characters/`)
| World | Ro | Ar |
|---|---|---|
| Vice Nights | teal palm shirt, orange shorts, slides, square yellow glasses, wavy hair just below the ears | yellow sundress, sun hat, sandals, pink cat-eye glasses |
| Skyline | navy jacket, red hoodie, camera, jeans, round red glasses, messy hair to the ears | striped tee, dungarees, yellow high-tops, two buns, red six-sided glasses |
| First Light | white dinner jacket, bow tie, rose, round gold glasses, hair combed back | ivory suit, heels, long straight hair with a fringe, square gold glasses |

Same two people everywhere: same skin and hair colours; Ro has medium-length salt-and-pepper hair. The eyes live in the lenses: open, happy, wink, side, sleep, focus, wow, heart, star, tick, ring, play, sun. `figure()` and `face()` are pure functions that return SVG text; tests compare them with `design/final/cast/`.

**What Ro is doing** is one pure function, `src/rules/scene.ts`, first match wins: date day live, movie night live, goodnight said or quiet hours (asleep), focus timer (working), game timer (gaming), pages logged in the last 30 minutes (reading), date day or plan later today, else his usual day from My day (walking until work, at the desk, gaming until he sleeps, the chosen weekend activity). A plan going on comes right after the live screens. `nowScene` also says what plan has the scene. After a tick he cheers for two seconds. Today, Focus, Shelf, Me, Goodnight, the panel and the widgets all use it.

## Scenes (`src/scenes/`)
A scene is a list of flat pictures (layers). The browser only slides, turns or fades finished pictures: transform and opacity, nothing else. `worlds.ts` draws the streets, `rooms.ts` the rooms and couples, `ScenePlayer.tsx` plays them. The walk is a four-picture strip. Scenes stop when the window or screen is hidden, after 30 seconds without a touch, and in battery saver; with Reduce motion they are still pictures. `e2e/scenes.spec.ts` compares them with `design/final/scenes/`.

**Trips and outings** (`travel.ts`, `outings.ts`, `plans.ts`): 14 scenes in three worlds, alone and with Ar, drawn from `design/plans/scenes/` with the app's own Ro and Ar.

A secret in a scene is a layer with `secret`; only what is drawn can be tapped, never the layer's box. One on the moving street also gets its place, so it stands on the screen when nothing moves. `e2e/secrets.spec.ts` finds all fifteen.

## App icons
**Phone, "Little world":** three scenes, one per theme, whose sun changes on special days: 27 icons (`design/final/icons/phone`). File endings and when: none (every day), `-date` (date day, anniversaries), `-movie` (movie night, from 17:00), `-birthday`, `-milestone` (streak of 100, 200, 365), `-diwali`, `-holi`, `-christmas` (24 and 25 Dec), `-newyear` (31 Dec and 1 Jan). If several match: date, movie, partner's birthday, friend's birthday, anniversary, milestone, festival. Two switches in Settings, This phone: "Follows my theme" and "Changes on special days".
- `src/rules/appIcon.ts` picks; the phone switches only while the app is closed and at most once a day (`AppIconSwitcher.kt`).
- `npm run icons:art` draws the icons and writes the list of launcher names in `AndroidManifest.xml`. Names only older versions used stay there, off: never delete one while a phone might still be on it.

**Laptop and web: Ro's face, always**: `art/icons/ro-face-vice.png` on the sunset of the phone's Vice Nights icon, closer for 16, 20 and 24 px (`npm run icons:art`). Windows remembers icons by file name, so the installer (`src-tauri/windows/hooks.nsh`) points the shortcuts at `ro-face-<hash>.ico`, a new name for every new picture, and the app sets the taskbar icon itself. `scripts/check-windows-icons.ps1` checks both on the build machine.

## Widgets
Three, built with Jetpack Glance (`android/app/src/main/java/com/lifetracker/app/widgets/`). `src/rules/widgets.ts` writes everything they need for today and tomorrow; `WidgetModel.kt` works out what to show at this moment, so they are right while the app is closed.
- **Today 4×4:** the scene, the four rings (push-ups and plank tick here), Now with a tick box, the game and the book. Shorter: without the game and book. **4×2:** the whole widget is the scene with the task on top.
- **Date day 4×2 and 2×2:** counts down to the next date day, movie night or anniversary; with nothing booked the days together; now and then (one refresh in six, daytime) Ar leans in with "Free on Sunday?"; and the live date day and movie night, together or apart.
- **Days together 2×1 and 1×1:** a heart and the number.
- **Movement:** a widget can only flip through ready-made pictures. `npm run widgets:art` renders eight per scene: one whole picture and seven with only what changed, which a `ViewFlipper` (`res/layout/widget_scene*.xml`) lays over it. Each 15-minute refresh shows another stretch of the street. The trips and outings (`src/scenes/plans.ts`) have three pictures each, as every one is on show for a day or two. All pictures together stay under 8 MB, and the plan scenes under 5 MB more (a test checks). In battery saver, or with "Remove animations" on, they stand still.
- The phone's own corner radius, text over a fade, 48 dp taps, no empty areas, no old day's numbers after midnight. Headlines are drawn in the theme's font; other text uses the phone's own.

## Watch face
`design/watch/` has the artwork and `docs/FEATURE-WATCH-FACE.md` the rules. `scripts/watch-faces.mjs` makes the twelve faces (three worlds: everyday, date day, movie night, movie night apart) from one template in Watch Face Format 4 and has Google's validator check each one. Road, car, line and scenes are in the face; the dots and the next plan come from the watch app (`DotsDrawing.kt`, `Sources.kt`). `src/rules/watchHours.ts` is the one place for the road's hours and angles.
- `node scripts/watch-faces.mjs --xml && node scripts/watch-preview.mjs <folder>` draws every face at every hour in a browser and fails when more than 15% is lit with the wrist down.
- `scripts/watch-test/emulator.sh` (in GitHub Actions) puts the faces on a real Wear OS 6 system, moves its clock through the day and takes pictures. Trust those over the browser: the shape of the dots' area, for one, only went wrong there.
- After a change to the artwork or the template the phone sends the new face by itself. The laptop is only needed again after a change in `android/wear` or `android/watch-shared`.

## Checking a change
`npm run test:visual` (Playwright, 390 × 844 and 1440 × 900, three themes; pictures in `e2e/__screenshots__`). Look at a changed picture before updating it with `-- --update-snapshots`.
