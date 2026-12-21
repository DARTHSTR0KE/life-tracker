# Design system — four themes

Visual reference: `design/` (final mockups, 390 px wide phone screens; widget and desktop panel boards). Match their layout, spacing and copy. Build every component once and theme it with CSS variables; switching theme must not change layout logic, only tokens, fonts, shapes and vocabulary.

## Shared rules
- Phone layout is the base (max content width 480 px, centred on desktop main window).
- Spacing scale: 4, 8, 12, 14, 16, 20, 24 px. Screen side padding: 20 px (Vice), 24 px (First Light).
- Touch targets ≥ 44 px. Text contrast ≥ 4.5:1.
- Bottom navigation, 5 tabs (labels from vocabulary), height ~70 px.
- Motion: reward pop (scale 0.9→1.05→1, 250 ms) and +XP float; disabled by Reduce motion.
- Icons: thin stroke line icons (Lucide is fine), never emoji.

## Phone in hand layout (Phase 1b) — the chosen look
The layout rules in `docs/DESIGN-PHONE-IN-HAND.md` apply to every screen; tokens, vocabulary and the rules here stay. In code:
- **One hero per screen.** `LockHero` (Vice sunset with original palms; First Light black with a light streak) on Today, Shop and Achievements; the cover on Books.
- **Character notification** (`Notification`): avatar, name, "now", one line from `docs/messages.json`, up to two actions (e.g. "Plank done", "Remind me in 10"). Snoozing only hides it in the app for 10 minutes.
- **Rings** (`Ring`): progress, tap-to-do (dashed with +) and done (solid with a tick). Used for habits, milestones and badges.
- **Plain lists** (`ListRow`, `List`): icon or avatar left, value right, thin bar for progress. Vice separates rows with space; First Light with 1 px rules. No bordered cards.
- **Box picker** (`BoxPicker`): small 2×2 tiles (~60 px) in the box layout, count on the right on the board, tick on the chosen tile in the sheet. Do first is always the loud tile.
- **Bottom sheets** (`Sheet`): New task, task detail, Add book, rewards. Handle bar, title, text "Cancel" or close icon.
- **Pills** (`Segmented`): Work / Personal / All, nudge style, rollover; selected pill is filled.
- **Settings** is a grouped phone settings list (rows with switches, number fields and time fields).
- Tokens added per theme: `--radius-tile/pill/sheet`, `--pill-*`, `--field-*`, `--notif-*`, `--tile-q1..q3-bg`, `--ring-*`, `--row-rule`, `--step-on-*`, `--hero-*`, `--primary-*`.
- Screenshot checks guard the look: `npm run test:visual` (Playwright, 390×844, both themes). After an intended visual change, update baselines with `npm run test:visual -- --update-snapshots` and commit them.

## Box layout (all surfaces) — overrides the mockups
Every 2×2 of the four boxes (Tasks board incl. the All view, New task picker, cap prompt, desktop panel, Android widgets) uses this layout. Important on top, urgent on the right:

|  | ← Not urgent | Urgent → |
|---|---|---|
| **Important** | Q2 · Plan it / Strategy | Q1 · Do first / Priority |
| **Not important** | Q4 · Park it / Cold storage | Q3 · Quick hit / Delegate |

- Reading order (for lists and chips that show boxes in a row): Q2, Q1, Q4, Q3. In code: `BOX_DISPLAY_ORDER` in `src/rules/tasks.ts`; never hard-code another order.
- Axis labels: since Phase 1b the compact picker carries one caption instead: "Top row matters more. Right side is due sooner." (vocabulary `boxCaption`).
- The mockups in `design/` show urgent on the left; this section wins over them.

## Four themes (Phase 4c) — how the code is organised
The look of each theme is in `docs/DESIGN-THEMES-V2.md`. The code works like this:
- `data-theme` on `<html>` picks the token file (`vice.css`, `firstlight.css`, `skyline.css`, `frontier.css`). `data-look` is `soft` for Vice and `sharp` for the other three. Component CSS selects on `[data-look]`, never on a theme id, and gets the theme's colours from tokens.
- Each token file also answers to `[data-preview='<theme>']`, so the theme picker draws each option with that theme's real tokens.
- `src/theme/layout.ts` (`LAYOUT[theme]`, read with `useLayout()`) holds the layout choices that differ by theme: bottom nav (`five` for Vice, `more` for the others), the Today hero (`sunset`, `cover`, `bar`, `chapter`), habits as rings or rows, the level segments, the title style and the status-bar colour. Screens read this and never check a theme id.
- Sharp-theme tokens: `--surface-solid`, `--nav-top`, `--notif-top`, `--primary-image`, `--primary-shadow`, `--section-*`, `--surface-line`, `--picture-filter`, `--sel-*` (the Selected look, applied with the global class `lt-selected`) and `--tile-q1-*`.
- Money is written with `money(v, n)` (for example "120 pts", "120 CR", "120 tokens", "$120"). `moneyShort` gives the short form for badges.
- First Light, Skyline and Frontier have four tabs plus **More** (`/more`: Shop, Achievements, Time, partner notes, Settings). Vice keeps its five tabs. All four themes share one app icon for now.
- Characters are drawn by `src/components/Character.tsx` from `src/characters/draw.ts`, an exact port of `design/characters-v2/chars_vec.py`. A test checks it against all 88 SVGs. `CAST` in `src/characters/cast.ts` names each theme's lead and companion.
- Moments 1–8 (`docs/FEATURE-CHARACTERS-V2.md`): the rules and poses are in `src/rules/moments.ts`, the scenes are in `MomentScene` (habit sheet, task cleared, pages) and `MomentCard` (greeting, welcome back, quiet hours), and the panel shows the break moment.

## Theme A — Vice Nights (`data-theme="vice"`)
Fonts: **Anton** (display, uppercase), **Inter** (body/UI).

| Token | Value | Use |
|---|---|---|
| `--sunset` | `linear-gradient(180deg,#4C5FCA 0%,#813DBB 24%,#CC46A0 48%,#F76685 68%,#FF885F 84%,#FFA948 100%)` | header panels, hero cards |
| `--bg` | `linear-gradient(172deg,#1F1F38 0%,#18182D 40%,#111222 75%,#0C0D1B 100%)` | screen background |
| `--surface` | `#18182D` | cards |
| `--surface-2` | `#252644` | stat chips, secondary cards |
| `--border` | `#38365D` | card borders |
| `--track` | `#2F2E52` | progress tracks |
| `--text` | `#FFF1DC` | primary text (cream) |
| `--text-muted` | `#F1B7BB` | secondary text |
| `--text-faint` | `#B586C3` | tertiary / inactive nav |
| `--accent` | `#E9639B` | primary buttons, active nav, progress |
| `--accent-2` | `#FFA948` | success/done, games |
| `--accent-3` | `#FEC497` | points values |
| `--ink` | `#1D002E` | text on accent buttons |
| `--q1` | sunset pink gradient `#CC46A0→#F76685` | Do first |
| `--q2` | border `#4C5FCA`, title `#9FAEF5` | Plan it |
| `--q3` | border/title `#FFA948` | Quick hit |
| `--q4` | dashed `#38365D`, title `#B586C3` | Park it |
Shapes: radius 12–16 px cards, pill buttons (22 px radius). Header panel has a slanted bottom edge (clip-path) and an original palm silhouette.

## Theme D — First Light (`data-theme="firstlight"`)
Fonts: **Rajdhani** (display/UI, wide letter-spacing 0.16–0.28em on labels), **Inter** (small body copy).

| Token | Value | Use |
|---|---|---|
| `--bg` | `#0B0B0C` | screen background |
| `--light-streak` | `linear-gradient(118deg, transparent 30%, rgba(237,231,220,.08) 48%, rgba(201,164,92,.12) 52%, transparent 70%)` | top-left decorative streak |
| `--surface` | `#141415` | cards |
| `--border` | `#222224` / `#2A2A2C` | rules, card borders |
| `--track` | `#2A2A2C` | progress tracks (2–4 px thin) |
| `--text` | `#EDE7DC` | primary text |
| `--text-muted` | `#9A948A` | secondary |
| `--text-faint` | `#858077` | inactive |
| `--accent` | `#C9A45C` | gold: active nav, key numbers, highlights (use sparingly) |
| `--q1` | `#C9A45C` | Priority |
| `--q2` | `#8FB3C9` | Strategy |
| `--q3` | `#D98C5F` | Delegate |
| `--q4` | `#3A3A3C` / text `#858077` | Cold storage |
Shapes: square corners (0–2 px), outlined buttons, 2 px gold left-border on highlighted cards, uppercase wide-tracked headings, numbered rows (01, 02…), clearance track 001→007.

## Vocabulary (`src/theme/vocabulary.ts`)
| Key | Vice Nights | First Light |
|---|---|---|
| today | Today / "Today's jobs" | Brief / "Today's mission" |
| habits | Missions | Objectives |
| tasks tab / screen | Tasks / "Jobs board" | Desk / "Desk" |
| new task | New job | New operation |
| books | Books / "The Library" | Intel |
| games | Games / "The Garage" | Ops |
| shop | Shop / "The Shop" | Q-Lab |
| achievements | Hall of Fame | Commendations |
| settings | Settings | Configuration |
| points | pts / cash | CR / credits |
| streak | streak | cover |
| freeze | streak freeze | cover kit |
| repair | streak repair | extraction |
| done button | DONE | CONFIRM / CLEARED |
| brain dump | Brain dump | Field notes |
| level | Level | Clearance |
| boxes | Do first, Plan it, Quick hit, Park it | Priority, Strategy, Delegate, Cold storage |

## Characters
- Since Phase 4c the vector characters in `docs/FEATURE-CHARACTERS-V2.md` replace the pixel sprites and the user-supplied images. They come in 5 poses (idle, wave, cheer, sleep, hold) and 7 props, can be mirrored, and stay still under Reduce motion.
- Speech: Vice = cream bubble with dark text; First Light = quote with gold left rule.
- Lines come from `docs/messages.json` by theme and moment; pick at random, avoid repeating the last 5.

## Desktop panel
- 320 px wide. Expanded and pill states as in `design/OverlayA.dc.html` / `OverlayD.dc.html` (any box grid or box list uses the box layout above). Rounded 18 px (Vice) or square (First Light). Drop shadow so it reads above any window.
- Phone in hand (Phase 3, `src/app/panel/`): one hero, the NOW card (Vice: sunset gradient with a dark ring; First Light: #141415 with a 2 px gold left rule and a thin gold ring). The character sits left of its line at ×3 (×2 in the pill), drawn by `PixelCharacter` from `sprites.json`, with no smoothing. Vice: cream speech bubble. First Light: the line with a gold left rule. Done is the one primary button (Vice pink; First Light cream). Up next is a plain list with 1 px rules. The work-day bar is the sunset gradient (Vice) or a 2 px gold line (First Light).
- Two fixed sizes (`PANEL_SIZE` in `src/rules/panel.ts`): expanded 320×520, pill 320×56. The Windows window is exactly that size and the panel fills it, so there is no drop shadow on Windows (only in the browser view). The window never follows its content (that looped on Windows); it changes size once per state change (`panelTransition`): growing resizes first and then draws, shrinking draws first and then resizes. If the expanded content is taller than 520, the middle (line, NOW, buttons, Up next) scrolls while the header, brain dump and work-day bar stay put. Screenshot checks: `vice-panel`, `vice-panel-pill`, `firstlight-panel`, `firstlight-panel-pill`.

## Android widgets
- Built with Jetpack Glance (`android/app/src/main/java/com/lifetracker/app/widgets/`); mirror `design/WidgetsA.dc.html` / `WidgetsD.dc.html` and `design/widgets/` (any box grid uses the box layout above).
- **Colours** come from the theme's own token file: `src/theme/widgetPalette.ts` reads the CSS (`--bg-solid`, `--surface-solid`, `--surface-2`, `--text`, `--text-muted`, `--text-faint`, `--accent`, `--widget-header`, `--points-ink`, `--primary-*`, `--row-rule`) and sends them with the snapshot, so widgets never drift from the app. A test checks every role in all four themes.
- **Shape**: Vice (soft) has round corners (22 dp) and a cream speech bubble; the sharp themes have square corners, a 3 dp header line in `--widget-header` (First Light amber, Skyline red, Frontier white) and the line with an accent rule.
- **Words** come from `vocabulary.ts` (`widgets` block plus the usual words: Confirm vs Done, CR vs pts…). System font (Glance can't load ours).
- **Characters**: each theme's character as PNGs (idle, wave, cheer, sleep and a round avatar), rendered from `src/characters/draw.ts` by `npm run widgets:art`; a test fails if they fall behind the drawing. Pose: sleep in quiet hours, cheer after all four, wave on a fresh morning, idle otherwise. The couple waits for Phase 7.
- Rings are drawn into small bitmaps (filled with a tick when done); bars are Glance progress bars; buttons are ≥ 44 dp tall.
