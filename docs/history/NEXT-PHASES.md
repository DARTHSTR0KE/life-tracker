# Update 24 Dec 2026: Phase 11, round 2

Fixes and changes after testing on the real phone, laptop and watch: `docs/FEATURE-ROUND-2.md`. Built on top of Phases 9 and 10, in one pull
request. Nothing is planned after it.

# Update 22 Dec 2026: Phases 9 and 10, built together

Phase 9 (plans, Google Calendar, My day, a cleaner Settings: `docs/FEATURE-PLANS-CALENDAR-SETTINGS.md`) and Phase 10 (the watch face
"Round trip": `docs/FEATURE-WATCH-FACE.md`) were built in one go on top of Phase 8, in one pull request. Nothing is planned after them.

# Update 22 Dec 2026: Phase 8, the final look

Runs after the Phase 7 fixes. Spec and "Done when" list: `docs/DESIGN-FINAL.md`. Pictures and drawings: `design/final/`.
It replaces the look, layout, characters, icons and widgets of all earlier phases, removes Frontier, and changes no points rules.

# Update 21 Dec 2026: four themes and new characters

Read `docs/DESIGN-THEMES-V2.md` and `docs/FEATURE-CHARACTERS-V2.md`. They change the plan below:

- New **Phase 4c — Four themes and new characters** runs right after Phase 4b (below).
- The pixel characters (Rio and Ash from `sprites.json`) are replaced by the vector characters
  in `design/characters-v2/`. Wherever this file or `docs/PHASES.md` says "pixel characters",
  read "the v2 characters".
- **Phase 5** (widgets) builds every widget in all four themes with the v2 characters.
- **Phase 7** builds Special days with the couple: the date-day and movie-night home screens,
  the special-day widgets and the random cute moments from `docs/FEATURE-CHARACTERS-V2.md`
  ("The couple"), plus the rest of Phase 7.

## Phase 4c — Four themes and new characters

Goal: the app has four themes (Vice Nights, First Light redone, Skyline, Frontier) and the new
vector characters with their single-character moments, on the phone, the web and the panel.

- Themes: add `skyline` and `frontier`, and restyle `firstlight`, following
  `docs/DESIGN-THEMES-V2.md` and the mockups in `design/themes-v2/`. Tokens in `src/theme/`,
  words in `src/theme/vocabulary.ts` (all four themes have every key). Vice Nights does not change.
- One shared "selected item" style, section header, screen title, primary/secondary button,
  toggle and message variants per theme, driven by tokens, not per-screen code.
- Theme picker in Settings with the four themes and a small preview; the choice syncs.
- `Character` component (`src/components/Character.tsx`) from `docs/FEATURE-CHARACTERS-V2.md`:
  8 characters, poses idle / wave / cheer / sleep / hold + props, mirror, CSS animations,
  Reduce motion. Replace `PixelCharacter` everywhere (Today, notifications, panel).
- Single-character moments (`design/characters-v2/Moment1–8`): morning greeting, habit done,
  task cleared, break time on the panel, pages logged, achievement, quiet hours, welcome back.
  New lines for each theme in `docs/messages.json`.
- Screenshot checks: Today, Tasks, Books and the panel in all four themes; new baselines drawn on CI.
- App icon / splash per theme where Phase 4 set them up.

Done when:
- [ ] All four themes switch from Settings and every screen and the panel follow their mockups.
- [ ] No screen hard-codes a theme word or colour; vocabulary tests cover all four themes.
- [ ] The eight characters render sharp at 46 px and 200 px and match the SVGs in `design/characters-v2/svg/`.
- [ ] The eight moments fire at the right time, can be skipped, and are still pictures with Reduce motion.
- [ ] All tests pass; APK, Windows installer and Vercel preview built; checked on the phone and laptop.

# Added phases (18 Dec 2026)

One phase was added after the plan in `docs/PHASES.md` was written. Run them in this order:

1. Phase 1 (core app) — merge first.
2. **Phase 1b — Phone in hand restyle** (below).
3. Phase 2 — Cloud sync.
4. Phases 3 to 7 as planned. Phase 7 builds the pixel characters Rio and Ash from
   `docs/FEATURE-PIXEL-CHARACTERS.md` (sprites in `design/characters/sprites.json`); Phases 3 and 5
   may show their still frames early.
   Phase 5 builds the widget set in `design/widgets/` as well as the original four. Special days
   (`docs/FEATURE-SPECIAL-DAYS.md`) come with Phase 7, after sync exists; Phase 7 also adds the
   character widgets (`design/characters/CharWidgets.dc.html`) and the date-day and birthday widgets. Phase 3's desktop panel and Phase 5's widgets use the Phone in
   hand rules, and the panel's "Break it up" button opens the task's steps editor.

When you build one of these phases, also fold it into `docs/PHASES.md` (insert it in order),
and fold the design rules into `docs/DESIGN.md` and the feature into `docs/SPEC.md`, so those
stay the single source of truth.

## Phase 1b — Phone in hand restyle

Goal: every screen built in Phase 0–1 looks like the chosen Phone in hand direction, in both
themes, with no change to behaviour or rules.

- Read `docs/DESIGN-PHONE-IN-HAND.md` and the mockups in `design/phone-in-hand/`.
- Restyle Today, Tasks (board, picker, list, task detail), New task (as a bottom sheet,
  with the steps editor from `docs/FEATURE-BREAK-IT-UP.md`: steps typed by hand, no AI), Books, Shop,
  Achievements and Settings. Keep components shared between themes; only tokens and
  vocabulary differ.
- Keep the box layout, caps, tap targets ≥ 44 px, Reduce motion, and every rule test passing.
- Add screenshot checks (Playwright or Vitest browser mode) of Today, Tasks and Books in both
  themes at 390×844, so later phases can't quietly break the look.

Done when:
- [x] Today, Tasks, New task and Books match the mockups closely in both themes.
- [x] Every item in the "Done when" list of `docs/FEATURE-BREAK-IT-UP.md` is ticked.
- [x] Shop, Achievements and Settings follow the rules in `docs/DESIGN-PHONE-IN-HAND.md`.
- [x] No uniform bordered card grids remain anywhere.
- [ ] All tests pass; the preview works on the phone. *(tests pass; phone check pending)*
