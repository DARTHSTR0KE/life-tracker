# Feature: app icons you can choose (22 Dec 2026)

> **Paused (Phase 7 fix):** one fixed icon for now, the Vice Nights everyday ring (`ring-vice`), on Android, Windows and the web. Switching is off and the picker in Settings is hidden (`APP_ICON_SWITCHING` in `src/rules/appIcon.ts`). On update, phones on another icon are moved back to the ring while the app is closed: the ring's launcher entry is turned on before any other is turned off, so there is never no icon and never two for long. The final icon comes in a later update; the design below is kept for then.

Mockups: `design/app-icons/IconConcepts`, `IconOccasions`, `IconHome` (`.dc.html`).
Every icon as SVG (200 × 200 viewBox): `design/app-icons/svg/{style}-{theme}.svg`,
theme = `vice` | `firstlight` | `skyline` | `frontier`. `build_icons.py` drew them (reference).

## The icons

- **Everyday styles** (each in all four themes): `ring` (progress ring around the 2×2 boxes),
  `companion` (the theme's character in the ring), `monogram` ("LT" in the theme's font).
- **Occasion styles** (each in all four themes): `date` (heart), `couple` (both characters and
  a heart), `movie` (popcorn), `bday` (cake, partner's birthday), `friend` (balloons),
  `anniv` (two rings), `streak` (100 flame), `diwali`, `holi`, `xmas`, `newyear`.
- `monochrome.svg`: the one-colour layer for Samsung / Android themed icons.

## Choosing

Settings → Look → **App icon**: a grid of every icon. The user can:
- **Pick one** to keep.
- **Follow my theme** (default): the chosen everyday style in the current theme's colours.
- **Surprise me daily**: a new icon each day, picked at random from the ones ticked in the grid
  (default: all everyday styles in all themes; occasion icons can be ticked too). Never the same
  icon two days running.
- **Occasion icons** switch (default on): on special days the occasion icon wins over the daily
  or picked one: date day (`couple` or `date`, user's choice), movie night from 17:00, partner's
  birthday, friends' birthdays, anniversaries (17 May, 18 Oct), streak milestones (100, 200, 365),
  and each festival only if ticked (Diwali, Holi, Christmas 24–25 Dec, New Year 31 Dec–1 Jan;
  festival dates come from a small table that can be edited). Next day it goes back.

## How it works

- **Android**: one `activity-alias` per icon in the manifest (all icons as adaptive icons with
  the monochrome layer); switch with `setComponentEnabledSetting(..., DONT_KILL_APP)` from a
  small Capacitor plugin. Change at most once a day, at the first app open after midnight or
  from the midnight WorkManager job, never while the app is in front. On some Samsung launchers
  the home-screen shortcut can move or need re-adding after a switch: show a one-time note in
  Settings when the user turns on "Surprise me daily".
- **Windows**: the window, taskbar and tray icon follow the same choice (Tauri `set_icon`);
  the installer/shortcut icon stays the everyday `ring` in Vice Nights.
- **Web**: the favicon follows the choice.
- The choice and the ticked list sync like other settings. The pick for the day is a pure
  function in `src/rules/appIcon.ts` (date, settings, special days, streak → icon id), with tests.
