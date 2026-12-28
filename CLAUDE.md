# Life Tracker — project memory for Claude Code

A personal, gamified life tracker for one user (Rohit). ADHD-friendly by design.
Personal, non-commercial project. Not affiliated with any game publisher.

## Read these before any work
- `docs/SPEC.md` — what every screen does (source of truth for behaviour)
- `docs/RULES.md` — points, streaks, achievements (source of truth for numbers)
- `docs/DATA-MODEL.md` — tables, sync, Supabase schema, the widget, watch and icon bridges
- `docs/DESIGN.md` — the look: three worlds' tokens by day and night, layout, the pictures and how they play, icons, widgets, watch
- `design/new-look/` — the 153 approved pages, the same screens as HTML, films, and the programs the pictures are drawn with. `design/history/` is old and unused
- `docs/messages.json` — the short lines the mentor says, per theme; his other sentences are in `src/content/`
- `docs/FEATURE-PLANS-CALENDAR-SETTINGS.md`, `docs/FEATURE-WATCH-FACE.md` — plans, calendar and Settings; the watch face
- `docs/FEATURE-ROUND-4.md` — round 4: the day planner, the pop-up, the watch that buzzes, one number; it wins over everything older
- `docs/FEATURE-ROUND-2.md` — round 2, after testing on real devices; it wins over the two above
- `docs/PHASE-12.md` — the new look, the mentor, why things slip and the yearly wrap: its four documents win over everything older
- `docs/FEATURE-ROUND-3.md` — round 3, after testing phase 12: title bar, pop-up, Plans, "Only my own things", reminders, the watch face that follows him, the phone that hears the laptop. It wins over everything older; pictures in `design/round-3/`. Parts two and three: `docs/FEATURE-ROUND-3B.md` (full screen, icons, notifications) and `docs/FEATURE-COMICS.md` (manga, manhwa and comics on the Shelf)
- `docs/FEATURE-WATCH-INPUT.md` — the watch as a remote; `docs/COPY.md` — how the app and the three mentors talk; `docs/FIREBASE-SETUP.md` — what Rohit sets up himself
- `docs/PHASES.md` — how it was built, phase by phase; only build the phase you are asked to build
- `.claude/skills/` holds design skills for UI work (see its README). They guide the work; the project's own docs always win. Impeccable's hooks stay off and usage sharing stays off.
- UI changes are drawn and approved first. Build a new look only from a spec in `docs/`.
- No AI anywhere in the app. No game names, logos, characters or music.

## Stack (decided — don't change without asking)
- One Vite + React 19 + TypeScript app at the repo root. All UI lives in `src/`.
- Windows app: Tauri v2 (`src-tauri/`). Two windows: `main` and `panel` (the always-on-top floating panel, route `/panel`).
- Watch: a small Kotlin app (`android/wear`, Wear OS 6), which is also a remote, and six faces in Watch Face Format (two for each world), made by `scripts/watch-faces.mjs`.
- The phone hears the laptop while its app is closed: Edge Functions `wake`, `live`, `answer` and Firebase Cloud Messaging (free; the message carries no content). The app must work the same without it, and the build without `google-services.json`.
- Android app: Capacitor 8 (`android/`). Health Connect via `@capgo/capacitor-health`. Home-screen widgets in Kotlin with Jetpack Glance inside `android/`.
- Local-first data: Dexie (IndexedDB) in the app; sync to Supabase (Postgres + Auth + Realtime). Supabase Edge Functions in `supabase/functions/`, also for IGDB, HowLongToBeat and comic lookups (`comic-search`; its secret `COMIC_VINE_KEY` is optional).
- State: Zustand. Routing: React Router (hash router, works in Tauri and Capacitor).
- Styling: CSS variables per theme (`src/theme/`), plain CSS modules. Fonts bundled locally via `@fontsource` (Sansita Swashed, Bowlby One, Bodoni Moda; Figtree, Barlow, Jost), icons from Phosphor, so the app works offline. The pictures and films are in `art/`; each build carries only what its device needs.
- Tests: Vitest. The rules engine (`src/rules/`) must have unit tests for every rule in `docs/RULES.md`.
- Package manager: npm. Node 22+.

## Folder layout
```
src/
  app/            routes and screens: today, mentor/, tasks/, shelf/, us/, plans/, me/, why/, year/, settings/, wide/ (laptop), panel/ (pop-up)
  components/     shared UI (kit, rows, Page, Deck, Icon, Sheet, StepsEditor, ...)
  scenes/         the player of the pictures, the turn, the little secrets, Sunday's stones
  theme/          tokens.css (three worlds, day and night), theme store, vocabulary
  rules/          pure functions: streaks, points, day boundary, which picture when, the mentor, slips, the wrap (+ tests)
  data/           Dexie db, repositories, sync engine, Supabase client
  platform/       adapters: health (Capacitor), notifications, widgets bridge, desktop (Tauri)
  content/        sentences: the mentors, why things slip, the wrap, messages (docs/messages.json copied at build)
src-tauri/        Tauri app (Rust): windows, tray, global shortcut, autostart
art/              pictures and films of phone and laptop, the pop-up's round ones, wrap, widgets, watch (`watch/now` is never resaved)
android/          Capacitor Android project + Glance widgets + WidgetBridge plugin
  app/.../live/   what the phone does while its app is closed (Firebase, the clock's card)
  wear/           the watch app; watch-shared/ is compiled into both; watch-installer/ goes in the zip
supabase/         migrations/, functions/, tests/
```

## Conventions
- Indian English in all user-facing copy (colour, organise, programme). Currency ₹. Time zone Asia/Kolkata.
- Words that differ per theme (badges, the mentor's name, the currency: "pts", "tokens", "CR") come from `src/theme/vocabulary.ts`, never hard-coded in screens. Places, titles and buttons are the same in every theme.
- One number: points; XP is shown nowhere. All changes go through `rules/` and are written to the append-only `ledger` table. Never mutate a balance directly.
- The date changes at midnight. "My day" only says when he is up; a day is settled when he sleeps (`src/rules/myDay.ts`).
- Never call `lt_start_fresh` on the real account, not even to test. Its checks: `src/data/fresh.test.ts` and `supabase/tests/run.sh` (a throwaway Postgres).
- **The repository is public.** Nothing personal from his account goes into code, tests, logs, screenshots or pull requests, only made-up examples; no secret anywhere in it. The `live` snapshot and Firebase messages: `docs/DATA-MODEL.md`.
- Screens read their rows through the hooks in `src/data/hooks.ts`, so "Only my own things" works everywhere. A new page, widget or watch screen is added to `src/app/onlyMine.test.tsx`.
- `useSnapshot`, `useNotes` and `useRemote` hand out a function: call it once when things are quiet, never while drawing.
- In pictures and texts about her the partner is always Ar; her real name (Settings) only in notes, birthdays and reminders, never in a plan's title.
- No guilt copy: never red "failed" states, no countdowns-to-doom. Missed days are neutral; returning is rewarded.
- Every tap target ≥ 44 px. Respect "Reduce motion".
- Secrets only in `.env` (never committed). `.env.example` lists the keys.
- Keep functions small; prefer pure functions for logic. Write tests before wiring UI for any rule.

## Commands
- `npm run dev` — web app in the browser (fastest way to test UI)
- `npm test` — Vitest; `TEST_NOW=2026-12-24T00:30 npm test` runs it as if it were then (Indian time)
- `npm run test:visual` — Playwright: every screen in three worlds, the little secrets; `SIDE=1` puts each screen next to its approved page
- `npm run look:base`, `npm run icons:art`, `npm run widgets:art`, `npm run watch:icons`, `npm run watch:art`, `node scripts/title-bar.mjs` — make the fonts and icons, the app icons, the widgets' small drawings, the remote's icons and pictures, and the title bar's colours again
- `node scripts/watch-faces.mjs --xml && node scripts/watch-preview.mjs <folder>` — draw the watch faces in a browser and check the wrist-down light
- `npm run tauri dev` — Windows app (only on the laptop; in the cloud the Windows build runs in GitHub Actions)
- `npx cap sync android` — update the Android project (the APK itself is built by GitHub Actions; signing keys in `docs/ANDROID-KEYSTORE.md`; never touch either of them)

## Cloud sessions (how this project is usually worked on)
- Sessions run in Claude Code's cloud VM against the GitHub repo; the user reviews from a phone. There is no phone or Windows machine attached.
- Test UI with `npm run dev` / `npm run build` + the Vercel preview, and with Vitest. Android and Windows builds happen in GitHub Actions (`.github/workflows/`), not in the session. Build minutes are limited: test here first, push seldom, and put the label `build` on a pull request only when it is ready for his phone (`docs/PHASE-12.md`).
- Keys come from environment variables. Required: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_PROJECT_REF`, `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`. If a required one is missing, say which and stop; never ask the user to paste secrets into chat.
- Optional: `SUPABASE_ACCESS_TOKEN` (only for the Supabase CLI). It is not needed: the **Supabase connector** (MCP) covers migrations, SQL, Edge Function deploys and Edge Function secrets for the project in `SUPABASE_PROJECT_REF`. Still keep every migration as a file in `supabase/migrations/` and every function in `supabase/functions/`, then apply/deploy that file with the connector. This replaces the "Supabase CLI" / `supabase secrets set` steps in `docs/PHASES.md`.
- Vercel is connected to the repo (project `life-tracker`) and already has `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; every pull request gets a preview link.
- Finish every task by pushing a branch and opening a pull request with a short "What to test on the phone" checklist in its description.

## Working style for this project
- Start every task by restating which phase and which "Done when" items you are working on.
- Show a short plan and wait for "go" before large changes.
- After finishing, list what to test manually on the phone/laptop, and commit with a clear message.
- If a dependency or API is uncertain (versions change), check its current docs before using it.
