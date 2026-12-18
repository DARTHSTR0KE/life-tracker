# Design system — two themes

Visual reference: `design/` (final mockups, 390 px wide phone screens; widget and desktop panel boards). Match their layout, spacing and copy. Build every component once and theme it with CSS variables; switching theme must not change layout logic, only tokens, fonts, shapes and vocabulary.

## Shared rules
- Phone layout is the base (max content width 480 px, centred on desktop main window).
- Spacing scale: 4, 8, 12, 14, 16, 20, 24 px. Screen side padding: 20 px (Vice), 24 px (First Light).
- Touch targets ≥ 44 px. Text contrast ≥ 4.5:1.
- Bottom navigation, 5 tabs (labels from vocabulary), height ~70 px.
- Motion: reward pop (scale 0.9→1.05→1, 250 ms) and +XP float; disabled by Reduce motion.
- Icons: thin stroke line icons (Lucide is fine), never emoji.

## Box layout (all surfaces) — overrides the mockups
Every 2×2 of the four boxes (Tasks board incl. the All view, New task picker, cap prompt, desktop panel, Android widgets) uses this layout. Important on top, urgent on the right:

|  | ← Not urgent | Urgent → |
|---|---|---|
| **Important** | Q2 · Plan it / Strategy | Q1 · Do first / Priority |
| **Not important** | Q4 · Park it / Cold storage | Q3 · Quick hit / Delegate |

- Reading order (for lists and chips that show boxes in a row): Q2, Q1, Q4, Q3. In code: `BOX_DISPLAY_ORDER` in `src/rules/tasks.ts`; never hard-code another order.
- Axis labels: "← Not urgent" on the left, "Urgent →" on the right.
- The mockups in `design/` show urgent on the left; this section wins over them.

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
- Images are user-supplied (Settings), per theme, 3 poses: `main`, `win`, `nudge`. If none is set, show a neutral silhouette placeholder in theme colours.
- Speech: Vice = cream bubble with dark text; First Light = quote with gold left rule.
- Lines come from `docs/messages.json` by theme and moment; pick at random, avoid repeating the last 5.

## Desktop panel
- 320 px wide. Expanded and pill states as in `design/OverlayA.dc.html` / `OverlayD.dc.html` (any box grid or box list uses the box layout above). Rounded 18 px (Vice) or square (First Light). Drop shadow so it reads above any window.

## Android widgets
- Built with Jetpack Glance; mirror `design/WidgetsA.dc.html` / `WidgetsD.dc.html` (any box grid uses the box layout above). Use the theme's background (Vice: `#111222` at 92% over wallpaper; First Light: `#0B0B0C` at 94% with `#2A2A2C` border), accent and fonts as close as Glance allows (system font fallback is acceptable).
