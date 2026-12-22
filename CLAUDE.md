# Life Tracker — project memory for Claude Code

A personal, gamified life tracker for one user (Rohit). ADHD-friendly by design.
Personal, non-commercial project. Not affiliated with any game publisher.

## Read these before any work
- `docs/SPEC.md` — features and every screen (source of truth for behaviour)
- `docs/RULES.md` — points, XP, streaks, achievements (source of truth for numbers)
- `docs/DATA-MODEL.md` — tables, sync, Supabase schema
- `docs/DESIGN.md` — both themes' tokens, typography, components, ADHD UI rules
- `docs/PHASES.md` — build order; only build the phase you are asked to build
- `design/` — final screen mockups (HTML with inline styles). Use them as the visual reference for layout, copy and colours. Do not copy their markup or `<x-dc>` tags into the app.
- `docs/messages.json` — character lines per theme and moment
- `docs/DESIGN-PHONE-IN-HAND.md` + `design/phone-in-hand/` — the chosen look (Dec 2026). Overrides the layout of `docs/DESIGN.md` and the older mockups; tokens, vocabulary and rules stay.
- `docs/FEATURE-PIXEL-CHARACTERS.md` + `design/characters/` — the pixel characters Rio (Vice Nights) and Ash (First Light): sprites, modes, where they appear
- `docs/FEATURE-SPECIAL-DAYS.md` — date nights and other special days with the companion character (Mia / Noor)
- `design/widgets/` — more widget designs (4×4 day at a glance, 4×3 list, 4×2 next-up and week strip, 2×2s, 1×1s)
- `docs/NEXT-PHASES.md` — added Phase 1b (Phone in hand restyle, including the steps editor in `docs/FEATURE-BREAK-IT-UP.md`). No AI anywhere in the app.
- `docs/DESIGN-THEMES-V2.md` + `design/themes-v2/` — the four themes (Vice Nights, First Light redone, Skyline, Frontier), Dec 2026. Overrides the First Light look in `docs/DESIGN.md`.
- `docs/FEATURE-CHARACTERS-V2.md` + `design/characters-v2/` — the new vector characters, their moments and the couple scenes. Replace the pixel characters.
- **`docs/DESIGN-FINAL.md` + `design/final/` — the final look (22 Dec 2026, Phase 8). Overrides every older design doc and mockup above: three themes (no Frontier), Ro and Ar, new phone and laptop layouts, icons and widgets. `docs/RULES.md` stays as it is.**

## Stack (decided — don't change without asking)
- One Vite + React 19 + TypeScript app at the repo root. All UI lives in `src/`.
- Windows app: Tauri v2 (`src-tauri/`). Two windows: `main` and `panel` (the always-on-top floating panel, route `/panel`).
- Android app: Capacitor 8 (`android/`). Health Connect via `@capgo/capacitor-health`. Home-screen widgets in Kotlin with Jetpack Glance inside `android/`.
- Local-first data: Dexie (IndexedDB) in the app; sync to Supabase (Postgres + Auth + Realtime). Supabase Edge Functions in `supabase/functions/` for IGDB and HowLongToBeat lookups.
- State: Zustand. Routing: React Router (hash router, works in Tauri and Capacitor).
- Styling: CSS variables per theme (`src/theme/`), plain CSS modules. Fonts bundled locally via `@fontsource` (Anton, Inter, Rajdhani) so the app works offline.
- Tests: Vitest. The rules engine (`src/rules/`) must have unit tests for every rule in `docs/RULES.md`.
- Package manager: npm. Node 22+.

## Folder layout
```
src/
  app/            routes and screens (today, tasks, books, games, shop, achievements, settings, panel)
  components/     shared UI (Card, ProgressBar, Ring, QuadrantPicker, ...)
  theme/          vice.css, firstlight.css, theme store, theme vocabulary (labels per theme)
  rules/          pure functions: streaks, points, achievements, day boundary (+ tests)
  data/           Dexie db, repositories, sync engine, Supabase client
  platform/       adapters: health (Capacitor), notifications, widgets bridge, desktop (Tauri)
  content/        messages loader (docs/messages.json copied at build)
src-tauri/        Tauri app (Rust): windows, tray, global shortcut, autostart
android/          Capacitor Android project + Glance widgets + WidgetBridge plugin
supabase/         migrations/, functions/
```

## Conventions
- Indian English in all user-facing copy (colour, organise, programme). Currency ₹. Time zone Asia/Kolkata.
- Theme words come from `src/theme/vocabulary.ts`, never hard-coded in screens (e.g. "Jobs board" vs "Desk", "pts" vs "CR").
- All points/XP changes go through `rules/` and are written to the append-only `ledger` table. Never mutate a balance directly.
- No guilt copy: never red "failed" states, no countdowns-to-doom. Missed days are neutral; returning is rewarded.
- Every tap target ≥ 44 px. Respect "Reduce motion".
- Secrets only in `.env` (never committed). `.env.example` lists the keys.
- Keep functions small; prefer pure functions for logic. Write tests before wiring UI for any rule.

## Commands
- `npm run dev` — web app in the browser (fastest way to test UI)
- `npm test` — Vitest
- `npm run tauri dev` — Windows app (only on the laptop; in the cloud the Windows build runs in GitHub Actions)
- `npx cap sync android` — update the Android project (the APK itself is built by GitHub Actions; signing key setup in `docs/ANDROID-KEYSTORE.md`)

## Cloud sessions (how this project is usually worked on)
- Sessions run in Claude Code's cloud VM against the GitHub repo; the user reviews from a phone. There is no phone or Windows machine attached.
- Test UI with `npm run dev` / `npm run build` + the Vercel preview, and with Vitest. Android and Windows builds happen in GitHub Actions (`.github/workflows/`), not in the session.
- Keys come from environment variables. Required: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_PROJECT_REF`, `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`. If a required one is missing, say which and stop; never ask the user to paste secrets into chat.
- Optional: `SUPABASE_ACCESS_TOKEN` (only for the Supabase CLI). It is not needed: the **Supabase connector** (MCP) covers migrations, SQL, Edge Function deploys and Edge Function secrets for the project in `SUPABASE_PROJECT_REF`. Still keep every migration as a file in `supabase/migrations/` and every function in `supabase/functions/`, then apply/deploy that file with the connector. This replaces the "Supabase CLI" / `supabase secrets set` steps in `docs/PHASES.md`.
- Vercel is connected to the repo (project `life-tracker`) and already has `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; every pull request gets a preview link.
- Finish every task by pushing a branch and opening a pull request with a short "What to test on the phone" checklist in its description.

## Working style for this project
- Start every task by restating which phase and which "Done when" items you are working on.
- Show a short plan and wait for "go" before large changes.
- After finishing, list what to test manually on the phone/laptop, and commit with a clear message.
- If a dependency or API is uncertain (versions change), check its current docs before using it.
