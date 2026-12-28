# Build phases

This project is built mostly in **Claude Code cloud sessions** (claude.ai/code or the Claude app's Code tab) against the GitHub repo. The user reviews from a phone. So:
- The web app must always build and deploy a preview (Vercel, connected to the repo) so it can be tested in the phone browser.
- Android APKs and the Windows installer are built by **GitHub Actions**, not on the user's machine. Each phase that touches them adds or updates the workflow.
- Never commit secrets. Cloud sessions read keys from the cloud environment's variables; GitHub Actions read them from repository secrets.

This is the history of how it was built; how things are today is in `SPEC.md`, `DESIGN.md` and `DATA-MODEL.md`. The briefs that older phases name are in `history/`, and their mockups in `design/` outside `design/final/`.

Build one phase at a time. At the start of a phase, restate its goal and "Done when" list, propose a plan, wait for "go". At the end, give a manual test list and commit.

## Phase 0 — Project skeleton
Goal: empty but running app with both themes switchable.
- Vite + React + TS app at repo root, React Router (hash), Zustand, Vitest, @fontsource fonts.
- `src/theme/` with both token sets + vocabulary; a theme toggle.
- Bottom navigation with the 5 tabs and placeholder screens.
- `.gitignore`, `.env.example`, npm scripts from CLAUDE.md.
- `vercel.json` (SPA build output `dist`) so the user can connect the repo to Vercel for preview links.
- GitHub Actions workflow `ci.yml`: install, typecheck, test, build on every push and PR.
Done when: CI is green; the Vercel preview link opens on the phone; tabs switch; theme toggle swaps look and words.

## Phase 1 — Core app (local only)
Goal: the full daily loop works in the browser with local data.
- Dexie tables from DATA-MODEL.md (local only for now).
- `src/rules/` implementing all of RULES.md with Vitest tests (day rollover at 04:00, 3-of-4 streak, full-day bonus, freezes, repair window, extra pages, task points by box, 5-per-box cap, clean desk, game finish formula, levels, achievements).
- Screens: Today, Tasks (board + New task + task detail with steps and focus timer), Shop (rewards, power-ups, custom rewards), Achievements, Settings (theme, habit targets, nudge settings, day rollover, reduce motion).
- Brain dump capture + sort.
- Steps: manual entry for now.
- Reward animations and character line strip (placeholder silhouette).
Done when: in the browser you can tick habits, see points/XP/streak change correctly, add tasks into each of the 4 boxes (6th is blocked with the prompt), complete them, buy a freeze, claim a reward, see an achievement unlock, switch themes; all rule tests pass.

## Phase 1b — Phone in hand restyle
Goal: every Phase 0–1 screen looks like the chosen Phone in hand direction (`docs/DESIGN-PHONE-IN-HAND.md`, `design/phone-in-hand/`) in both themes, with no change to rules.
- Shared components, themed by tokens only: lock-screen hero, character notification with actions, habit rings, plain list rows, compact 2×2 box picker, pill switches, bottom sheets.
- Today, Tasks (board, picker, list, task sheet), New task as a bottom sheet with the steps editor from `docs/FEATURE-BREAK-IT-UP.md` (steps typed by hand, no AI), Books as a "now reading" player with a manual Add book form, Shop, Achievements, Settings.
- `task_steps.est_min` (optional 2/5/10/15/25 min per step), local Dexie schema v2.
- Screenshot checks: Playwright, 390×844, both themes (`npm run test:visual`, baselines in `e2e/__screenshots__/`, CI job `visual`).
Done when: Today, Tasks, New task and Books match the mockups in both themes; the steps editor's "Done when" list is ticked; Shop, Achievements and Settings follow the Phone in hand rules; no uniform bordered card grids remain; all tests pass; the preview works on the phone.

## Phase 2 — Cloud sync
Goal: same data on any device.
- Supabase project tables + RLS: write the SQL migration as a file in `supabase/migrations/`, then apply it with the **Supabase connector** (MCP `apply_migration`) to the project in `SUPABASE_PROJECT_REF`. No Supabase CLI and no `SUPABASE_ACCESS_TOKEN` needed. Check the result with the connector (`list_tables`, `get_advisors` for RLS/security).
- Sign-in screen (email + password, email code as fallback), sync engine (outbox push, realtime pull, last-write-wins, ledger insert-ignore).
- Export/import JSON in Settings.
Done when: sign in on two browsers; a change in one appears in the other within seconds; offline changes sync when back online; no duplicate points.
Built (Dec 2026): migration `supabase/migrations/20261218000000_phase2_sync.sql`; sync engine in `src/data/sync/` (outbox flag, server_at pull cursor, Realtime, newest wins, habit ticks merged field by field, ledger insert-ignore, stable ids); local Dexie schema v3; Settings > Account. Sign-in is email + password (user created in the Supabase dashboard with Auto Confirm); the email code is a fallback and needs `{{ .Token }}` in the "Magic Link" and "Confirm signup" email templates (Authentication > Emails).

## Phase 3 — Windows app + floating panel
Goal: installable Windows app with the always-on-top panel.
- Tauri v2 in `src-tauri/`, main window + `panel` window (always on top, frameless, transparent, skip taskbar, draggable, remembers position).
- Panel UI: expanded + pill states, NOW task, countdown ring, Done / +10 min / Break it up, Up next, brain dump input, work-day bar, break reminder.
- Global shortcut Ctrl+Shift+Space, tray menu, autostart, Windows notifications, quiet hours.
- GitHub Actions workflow `windows.yml` (windows-latest runner, tauri-action) that builds the installer and attaches it to a GitHub Release named `windows-latest` on every push to `main`.
Done when: the installer from the `windows-latest` release installs on the laptop; after a restart the panel appears by itself above all windows; the shortcut opens brain dump; ticking a task on the panel shows up on the phone browser/app via sync.
Built (Dec 2026): Tauri v2 app in `src-tauri/` (windows `main` + `panel`, tray, Ctrl+Shift+Space, autostart on by default, toasts, window-state, single instance; closing the app window hides it to the tray). The panel is the web route `#/panel`, served to the panel window from `panel.html` (also opens in a browser for testing). Panel logic is pure in `src/rules/panel.ts` (NOW and Up next, work-day bar, break reminder, quiet hours, nudge caps), desktop calls in `src/platform/desktop.ts`. Only the main window runs the sync engine; the panel hands its writes over (BroadcastChannel). The panel shows the theme's pixel character (Rio / Ash) as a still frame from `design/characters/sprites.json` (`PixelCharacter`). `windows.yml` publishes the installer as the pre-release `windows-preview` on every pull request and as `windows-latest` on every push to `main`; it needs the repository secrets `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for sync. The installer is unsigned (SmartScreen: More info → Run anyway).

## Phase 4 — Android app + Samsung Health steps
Goal: the app on the phone with real steps.
- Capacitor 8 Android project; app icon/splash per theme; deep links `lifetracker://`.
- `@capgo/capacitor-health`: request Steps read permission, read today's steps (aggregate), on open/resume and every 15 min (background where allowed). Trim manifest to Steps only.
- Local notifications (morning, nudges, bedtime 23:30) respecting quiet hours and nudge style.
- GitHub Actions workflow `android.yml` (ubuntu runner, JDK 21, Android SDK): build web, `npx cap sync android`, `./gradlew assembleRelease`, sign with a **fixed keystore stored in repository secrets** (so each new APK installs over the old one), attach `life-tracker.apk` to a GitHub Release named `android-latest` on every push to `main`. Give the user exact steps to create the keystore once (can be done in a cloud session) and the 4 secrets to add.
- ISBN barcode scanning for books can wait for Phase 6.
Done when: the APK from the `android-latest` release installs on the Samsung phone straight from the phone browser; steps match Samsung Health within ~15 min; notifications arrive; data syncs with the laptop.

Built (Dec 2026): Capacitor 8 project in `android/` (app id `com.lifetracker.app`, min Android 8 / API 26), original vector app icon and a neutral dark splash (per-theme icons moved to Phase 7), deep links `lifetracker://capture|today|tasks?…` (`src/platform/native.ts`). Steps: `@capgo/capacitor-health` 8.x reads today's total from the 04:00 rollover (India time) on open, on resume and every 15 min while open; our own plugin `StepsBackground` + WorkManager job `StepsWorker` (Kotlin, `android/app/src/main/java/com/lifetracker/app/`) reads every 15 min in the background when "read in the background" is allowed, and the app applies that reading on next open (`applyHealthSteps`: never lowers steps; a manual entry stays until the watch passes it). The manifest keeps only `READ_STEPS` and `READ_HEALTH_DATA_IN_BACKGROUND` (all other health permissions removed). Notifications: pure planner `src/rules/notify.ts` (morning 08:30, nudges in fixed daily slots 90 min apart capped by style, bedtime 23:30 only under 3/4 habits or with a game running, timed reminders with the birthday-eve 23:30 quiet-hours exception for Phase 7), handed to Android by `src/platform/notifications.ts`; rebuilt whenever data changes (`src/app/NativeBridge.tsx`). Settings shows Health Connect and notification rows on Android only. `android.yml` publishes `life-tracker.apk` as the pre-release `android-preview` on every pull request and `android-latest` on every push to `main`. Signing: the fixed keystore committed at `android/keystore/release.jks` with its password in `android.yml` (no signing secrets); it must never be deleted or changed (`docs/ANDROID-KEYSTORE.md`).

## Phase 4b — Additions (Dec 2026)
Steps with tick boxes on the panel; the box picker (and Work/Personal) before saving from the brain dump or Quick note; a bigger (360×640), draggable panel that remembers its place; time tracking per task with a Time view; Coony notes (Likes, Loves, Enjoys, Gift ideas, Notes); the Android "Quick note" entry (launcher, home-screen shortcut, side button, lock screen) and the digital-assistant hook so holding the side button opens it. Details in `docs/SPEC.md` § 11; tables in `docs/DATA-MODEL.md`.

## Phase 4c — Four themes and new characters (Dec 2026)
Built: Vice Nights unchanged; First Light redone; Skyline and Frontier added (tokens in `src/theme/*.css`, words in `vocabulary.ts`, layout choices in `src/theme/layout.ts`). The theme picker shows all four with live previews and syncs. The vector `Character` component replaces `PixelCharacter`: 8 characters, 5 poses, 7 props, mirroring, CSS animations, and still under Reduce motion. Moments 1–8 are built (greeting, habit done, task cleared, break, pages, achievement, quiet hours, welcome back). The couple scenes wait for Phase 7. The More tab is used in First Light, Skyline and Frontier. There is one app icon for now. Screenshot checks run in all four themes, with baselines drawn on CI.

## Phase 5 — Android home-screen widgets
Goal: the four widgets from DESIGN.md.
- `WidgetBridge` Capacitor plugin (snapshot + pending actions), Glance widgets: Large 4×2, Steps 2×2, Brain dump 2×2, Timer 4×1, themed.
- WorkManager refresh every 15 min to rotate lines; immediate update when the app changes data.
- Done buttons on widgets apply through the rules engine on next app open/resume.
Done when: all four widgets can be added from the home screen; they follow the theme; ticking Done on the widget updates points after opening the app; brain dump + opens capture.

Built (Dec 2026): 12 Glance widgets in all four themes with the v2 characters: the original four plus Day at a glance 4×4, Your day 4×3, Up next 4×2, Week strip 4×2, Level 2×2, Book and game 2×2, Streak 1×1 and Quick add 1×1 (`android/app/src/main/java/com/lifetracker/app/widgets/`). The app writes one snapshot (`src/rules/widgets.ts`, colours read from the theme tokens by `src/theme/widgetPalette.ts`) whenever data changes (`src/app/useWidgets.ts`); a WorkManager job redraws every 15 min to rotate lines. Done taps are queued and applied through the rules engine on open/resume (`src/data/widgetActions.ts`). Character PNGs come from `npm run widgets:art`. The Timer widget counts down live (a Chronometer) with Stop. Kotlin unit tests (`app/src/test`) run in `android.yml`. Couple and special-day widgets: Phase 7. **Phase 7 fix:** twelve of these widgets were removed; Day at a glance (with book and game covers), Date day and Days together remain (`docs/SPEC.md` §9).
Also in this phase: the day starts at 00:00 by default (was 04:00; still changeable in Settings) and steps are read from midnight to match Samsung Health; Settings has a Steps check (permission, last read, raw Health Connect number, a direct second read, the background job and any error).

## Phase 6 — Books and games data
Goal: real covers and data.
- Open Library search + cover; ISBN barcode scan (camera) on Android.
- Supabase Edge Functions `igdb-search` and `hltb-lookup`: source in `supabase/functions/`, deployed with the Supabase connector (`deploy_edge_function`); `TWITCH_CLIENT_ID` / `TWITCH_CLIENT_SECRET` set as Edge Function secrets via the connector. Game search and add; finish reward uses hours-to-beat.
- Game session timer + bedtime nudge.
Done when: you can add a real book by search or barcode and a real PS5 game by search, see covers, finish one of each and receive the right points.

**Built (Dec 2026), together with the app icon picker (`docs/FEATURE-APP-ICONS.md`):** Open Library search and ISBN scan (ML Kit code scanner), IGDB search and HowLongToBeat lookup as Edge Functions (deployed; the two Twitch secrets are entered in the Supabase dashboard), the Games player with the session timer, finish rewards through the ledger, and the app icon picker with `src/rules/appIcon.ts` on Android, Windows and the web. Also fixed: Night owl reformed now counts sessions that run past 00:00 (the midnight day start had turned it off).

## Phase 7 — Characters, polish and ADHD tuning
Goal: the finished feel.
- Character image slots (pick from device, store locally; optional Supabase Storage sync), messages.json lines by moment, widget/panel use the right pose.
- Estimate-vs-actual stats, sounds toggle, reduce motion everywhere, empty states, error states, onboarding (3 screens: theme, habits, permissions).
- Performance pass, accessibility pass (contrast, 44 px targets, screen reader labels).
Done when: a full day of real use feels smooth on both devices; all "Done when" items from earlier phases still pass.

**Built (Dec 2026):** Special days with the couple (`docs/FEATURE-SPECIAL-DAYS.md` "Built so far"), occasion app icons for date days, movie nights and birthdays, estimate vs actual on the Time screen, the Sounds switch (soft Web Audio tones for points and unlocks, `src/platform/sounds.ts`), Reduce motion everywhere (the global rule plus still couple scenes), an error card when a screen breaks (`src/components/ErrorBoundary.tsx`), empty states on the new screens, first-run onboarding in three screens (theme, habits, permissions; once per device, never with existing data), lazy-loaded screens (Today loads first), and an accessibility pass (axe, WCAG 2.2 AA, clean on the main screens in all four themes; contrast fixes on Skyline's red hero and Frontier's covers). The "character image slots" item was dropped: the v2 characters replace it. Widgets use the system font.

Phase 7 fixes (PR #11, Dec 2026): onboarding drawn on a solid background in every theme (and the quick note and panel), with screenshot tests of all 3 steps in all 4 themes; the first-run permission pop-ups wait until onboarding is done; a widget launch link is used once per app start (no more being sent back to Today); steps: "no records" told apart from 0 with a "Samsung Health isn't sharing steps yet" card, 20 s time limit per read, the widget updated from background reads, and the Steps check lists which apps wrote steps; games: up to 3 Playing and Add time; Today: Next date day and Plans (day list, month view, add to phone calendar); widgets cut to three with covers; one fixed app icon.

## Phase 8 — The final look (Dec 2026)
Goal: every screen on phone and laptop, the characters, icons and widgets in one final look, with nothing lost and no change to points.
Built: three worlds (Frontier is gone; a phone on it opens in Vice Nights); five plain tabs (Today, Tasks, Shelf, Us, Me); the day as a route; Focus, Goodnight, live Date day and Movie night, Plan the day; quick add that understands plain text; wide layouts with Ctrl K and keys; the new floating panel; Ro and Ar and moving scenes drawn by the app; 27 phone icons and Ro's face on the laptop; three moving widgets; fifteen little secrets. Database: `plan_day`, `plan_time`, `apart`, `ideas`, `secrets`.
Done when: the screens match `design/final` in all three themes; every old feature has a place (table in the pull request); points, streaks and rules tests are unchanged.

## Phase 9 — Plans, Google Calendar, My day and a cleaner Settings
Build `docs/FEATURE-PLANS-CALENDAR-SETTINGS.md` with the drawings in `design/plans/`. Its "Done when" list is this phase's list. Built together with Phase 10, on top of Phase 8.

**Built (Dec 2026):** My day (`src/rules/myDay.ts`) is the one place for his hours; changing the day start waits until the old and the new rule agree, so nothing is lost or counted twice. Settings is a front page and small pages (`src/app/settings/`). 14 trip and outing scenes in three worlds, alone and with Ar (`src/scenes/plans.ts`), on Today, the live screens and the widgets. Plans: the sheet, the bag list, the day before, the day itself, Coming up. Google Calendar through Android's own calendar (`PhoneCalendars.kt`, `src/rules/calendarLink.ts`); the laptop gets the events from the phone when the app is opened there. Database: only added columns and tables.

## Phase 10 — Watch face
Build `docs/FEATURE-WATCH-FACE.md` with the artwork in `design/watch/`. Its "Done when" list is this phase's list. Built together with Phase 9.

**Built (Dec 2026):** the watch app (`android/wear`), twelve faces from one template (`scripts/watch-faces.mjs`), the phone side (`android/app/.../watch/`), Settings, Watch, and `life-tracker-watch.zip` with a Windows installer in the same release as the phone app. Checks in `.github/workflows/watch.yml`, with a real Wear OS 6 system in an emulator (`scripts/watch-test/emulator.sh`); its pictures go to the branch `screenshots/watch/<branch>`. How it fits together: `DATA-MODEL.md` "The watch".

## Phase 11 — Round 2, after testing on real devices
Build `docs/FEATURE-ROUND-2.md`. Its "Done when" list is this phase's list.

**Built (Dec 2026):** the date changes at midnight, with "Count for yesterday" on habits until he sleeps; seven tasks per box, and what is from earlier days in its own group, "From before", outside every number; New task asks "When will you pick it up?"; every calendar shows its address and is there once, and "Make it a task" on events; the watch shows calendar events, how many are left and its battery with the wrist down; one reminder at 21:30 with what is still open; Start fresh on all devices; cute moments wait while a plan or date has the scene; one-offs in the laptop's street are there once. Database: three columns on `tasks` and `calendar_events`, `fresh_starts` and `lt_start_fresh`, only additions. The watch app changed, so it has to be installed once more from the laptop.

## Phase 12 — The new look, the mentor, why things slip and the yearly wrap
Build `docs/PHASE-12.md` with its four documents and the pages in `design/new-look/`. Their "Done when" lists are this phase's list. Two pull requests: part A (what has to be written down from 1 January 2027) first and alone, then parts B to E.

**Built (Dec 2026):** the picture fills the screen and follows the day, by day and by night, on the phone, the laptop, the pop-up, the widgets and the watch (`src/scenes/ScenePlayer.tsx`, `src/rules/scene.ts`, `art/`); one card with one button; plans for one, two or friends; the mentor's morning, the short clock, stuck, something came up, closing the day, and when it asks (`src/rules/mentor.ts`); notes that can be answered, four new widgets, twelve new watch faces and three questions on the watch; one tap when something slips, five minutes on Sunday and 18 ideas to try; the yearly wrap with an example to watch now. What the old screens could do has a place in the table of `docs/PHASE-12.md`. The old street, the old Ro and Ar and their drawings are gone. Database: `day_facts`, `slips`, `tries` and new columns on `tasks`, `plans` and `special_days`, only additions. The watch app changed, so it has to be installed once more from the laptop.

## Phase 13 — Round 3, after testing phase 12
Build `docs/FEATURE-ROUND-3.md`, `docs/FEATURE-WATCH-INPUT.md` and `docs/COPY.md` with the pictures in `design/round-3/`. Their "Done when" lists are this phase's list, and those of parts two and three, `docs/FEATURE-ROUND-3B.md` and `docs/FEATURE-COMICS.md`. One pull request.

**Built (Dec 2026):** the title bar in the page's colour, a pop-up that is measured, the four boxes as a graph, typed times, one card on Today, Undo after Done; the dog, Us became Plans, "Only my own things"; new words, each mentor in their own voice; a task with a time rings twice, on phone and watch; the watch face shows the phone's picture in its light (six faces instead of twelve); the watch as a remote with ten moments; the phone hears the laptop while its app is closed, and "Buzz my watch now". Database: `devices`, `live`, `answers` with their functions and triggers, only additions; three Edge Functions. The watch app changed, so it has to be installed once more from the laptop. What differs from the plan stands at the top of the two documents.

**Parts two and three, built (Dec 2026):** wide windows cut the picture by his head and feet; the strip hides while the app is in front; his new face on every icon, and an installer that also renews pinned shortcuts; a round picture in every notification, and a habits note that only offers what still fits; manga, manhwa and comics on the Shelf. Database: `series`, `series_logs`, only additions; the Edge Function `comic-search`.

## Phase 14 — Round 4, after testing round 3
Build `docs/FEATURE-ROUND-4.md` with the pictures and the try-out in `design/round-4/`. Its "Done when" list is this phase's list. In the same pull request as round 3.

**Built (Dec 2026):** the day as hours he can move tasks in (`src/rules/dayPlan.ts`, `planner.ts`, `src/app/day/`), "Done around", no limit of seven; a second task put on without losing the first; meetings that count, ring and can be ticked; twelve hours everywhere (`clock12.ts`, `Clock12.kt`); the watch that buzzes by itself and reports it, the phone that rings when the watch can't, the check page and the Now Bar; the pop-up in three sizes at any edge of any screen, and one question in one place only; points only, earned freezes; one line of the mentor on all devices, what he remembers of last time; a find a month; three lengths of a game; the time to get there; the same bag. Database: one migration, `20270103000000_round4.sql`, only additions; the Edge Function `hltb-lookup` returns three lengths. What differs from the plan is at its top.
