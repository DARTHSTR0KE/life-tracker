# Design: the four themes (Dec 2026)

Decided 21 Dec 2026. The app has **four themes**:

| Id | Name | Feel (menus it borrows from) | Status |
| --- | --- | --- | --- |
| `vice` | Vice Nights | GTA-style Miami sunset | Unchanged. Keep everything in `docs/DESIGN.md` and `docs/DESIGN-PHONE-IN-HAND.md`. |
| `firstlight` | First Light | 007 First Light menus | **Redone.** Replaces the old black-and-gold First Light look. |
| `skyline` | Skyline | Spider-Man pause menus | **New.** |
| `frontier` | Frontier | Red Dead Redemption 2 menus | **New.** |

Mockups (all eight screens per theme: Today, Tasks, always-on-top panel, Books, Games, Shop,
Achievements, Settings) are in `design/themes-v2/`:
`GFl*.dc.html` (First Light), `GSky*.dc.html` (Skyline), `GFro*.dc.html` (Frontier).
Use them for layout, colour and copy; don't copy their markup. `design/themes-v2/build_themes_v2.py`
is the script that drew them (reference only: exact colours, gradients and component variants per theme).
The small companion avatars in those mockups are placeholders: use the new characters from
`docs/FEATURE-CHARACTERS-V2.md` everywhere.

References the looks were taken from (Game UI Database): Spider-Man (id 173), RDR2 (id 34),
007 First Light (id 2432). **Original names and art only**: no game characters, logos,
fonts copied from the games, or game names anywhere in the app.

## Shared rules (all four themes)

- Same components and layouts as Phone in hand; only tokens, vocabulary and the few "variant"
  components below change per theme.
- Body text 15 px Inter (Lora in Frontier), sentence case. No tiny, widely tracked capitals for
  anything you need to read. Display headings may be uppercase where the theme says so.
- Strong contrast (≥ 4.5:1 for text), solid primary buttons, tap targets ≥ 44 px, Reduce motion respected.
- Each theme has its own **"selected item" look** (used for the current row in lists, the NOW step
  on the panel, the loud box tile and the active settings row). Implement it as one shared
  `Selected` style hook driven by tokens.
- Theme picker in Settings shows all four with a small preview. Default stays Vice Nights.

## First Light (redone)

Smoky amber light on near-black, translucent dark panels, clear sentence-case rows; the selected
row lights up amber with a glowing underline.

| Token | Value |
| --- | --- |
| `--bg` | `#0E0B09` with `radial-gradient(ellipse at 85% 5%, rgba(231,140,60,.38), transparent 55%)`, `radial-gradient(ellipse at 0% 95%, rgba(170,80,30,.28), transparent 50%)` |
| `--surface` | `rgba(30,26,23,.86)` (solid fallback `#1C1916`), border `#3A342D`, radius 2 px |
| `--surface-2` | `#29241F` |
| `--text` / muted | `#F1ECE4` / `#ABA296` |
| `--accent` (amber) | `#E7A85A`, ink on amber `#140E08` |
| `--q2` Strategy | `#8FB3C9` |
| Fonts | Rajdhani 700 uppercase for display; Rajdhani 600 for row labels and buttons; Inter for body |

- **Selected**: amber text, 2 px amber bottom border, glow `radial-gradient(ellipse 45% 70% at 55% 100%, rgba(231,168,90,.4), transparent 70%)`.
- **Primary button**: `#2A231C` fill, amber text, amber 2 px bottom border with the same glow. Secondary: faint fill, 1 px bottom rule.
- **Section header**: 7 px amber square + uppercase Rajdhani 21 px.
- **Screen title**: small "Section /" label above an uppercase title.
- **Toggles**: small square switch with amber knob and the word On/Off.
- **Message / modal**: dark panel with a 6 px top bar (like the game's dialog boxes).
- Nav: active tab amber with a 6 px amber square above it.
- Vocabulary: unchanged (Brief, Desk, Intel, Ops, Q-Lab, Commendations, Configuration, CR, "days under cover", Clearance 004 of 007, Objectives; boxes Priority / Strategy / Delegate / Cold storage).

## Skyline (new)

Dark teal glass panels on a faint grid; cyan for actions and selection; a red top bar; yellow for points.

| Token | Value |
| --- | --- |
| `--bg` | `#0A1A22` + `radial-gradient(ellipse at 80% 0%, rgba(50,210,238,.18), transparent 55%)` + 32 px grid of `rgba(50,210,238,.05)` lines |
| `--surface` | `rgba(16,48,58,.88)` (solid `#10303A`), border `#2A6474`, inset top line `rgba(50,210,238,.55)` |
| `--surface-2` | `#174250` |
| `--text` / muted | `#EAFBFF` / `#9CC3CD` |
| `--accent` (cyan) | `#32D2EE`, ink on cyan `#04202A` |
| `--accent-2` (hero red) | `#D3283F` |
| `--points` (yellow) | `#F2C230` |
| Fonts | Saira 700 for display (sentence case); Inter body |

- **Top bar**: every main screen starts with a red bar holding the screen title and "Rank 12 · 1,500 / 2,650 XP" with a thin cyan XP line. Today's hero is the same red block with the streak number.
- **Selected**: cyan corner brackets on a faint cyan fill.
- **Primary button**: solid cyan, dark text, 2 px radius. Secondary: cyan 1 px outline.
- **Section header**: cyan title followed by a thin line.
- Messages: a strip with cyan rules above and below (like the game's tutorial prompts). "NEW" tags in yellow.
- Nav: dark bar with a 2 px red top line; active tab cyan.
- Vocabulary: today **Patrol**, habits **Rounds**, tasks tab **Cases** / screen **Case file**, books **Reading**, games **Games**, shop **Gear lab**, achievements **Headlines**, settings **Settings**, points **tokens**, streak "**nights on patrol**", level **Rank**, new task **New case**. Boxes: Do first **Emergency**, Plan it **Big case**, Quick hit **Quick save**, Park it **Cold case**. Nav: Patrol, Cases, Reading, Games, More.

## Frontier (new)

Black with a faint grain, slab headings with a white rule, grey translucent rows, a red outline on the selected row, black-and-white pictures, warm gold for money.

| Token | Value |
| --- | --- |
| `--bg` | `#0E0E0E` + `radial-gradient(ellipse at 50% 30%, rgba(255,255,255,.05), transparent 65%)` + `repeating-linear-gradient(115deg, rgba(255,255,255,.018) 0 1px, transparent 1px 7px)` |
| `--surface` | `rgba(255,255,255,.055)` (solid `#1B1B1B`), no border |
| `--surface-2` | `#262626` |
| `--text` / muted | `#F2EFE9` / `#AAA39A` |
| `--accent` (red) | `#C4262E`, ink white |
| `--accent-2` (orange icons) | `#D9822B` |
| `--points` (gold) | `#E0BF7A` |
| Fonts | Zilla Slab 700 uppercase for display; Lora for body |

- **Selected**: 2 px red outline (inset) on a slightly lighter row.
- **Primary button**: solid red, white text. Secondary: faint fill + 1 px grey border.
- **Section header**: uppercase slab title with a 2 px white rule under it.
- Pictures (covers, hero) shown in black and white with `filter: grayscale(1)` where we control them.
- Points shown as dollars (`$1,840`).
- Vocabulary: today **Journal**, habits **Chores**, tasks **Ledger**, books **Library**, games **Saloon**, shop **General store**, achievements **Honours**, settings **Camp**, points **dollars** (`$`), streak "**days on the trail**", level **Honour**, new task **New entry**. Boxes: Do first **Today's job**, Plan it **Long ride**, Quick hit **Odd job**, Park it **Saddlebag**. Nav: Journal, Ledger, Library, Saloon, More. Today's hero reads "Chapter 23".

## Panel (Windows, all themes)

360 × 640, draggable header, the NOW card with timer ring and steps, Done / +10 min / Switch, Up
next, brain dump. Header per theme: First Light dark with a 6 px top bar; Skyline red; Frontier
dark with a white rule under it. The selected (current) step uses the theme's Selected style.
