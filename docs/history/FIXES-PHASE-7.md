# Phase 7 fixes (22 Dec 2026)

Bugs found while testing pull request #11, with their causes. Phase 8 (`docs/DESIGN-FINAL.md`) needs these done first. It then replaces point 7 (icons), the look of point 5 and the layout of point 6. Where this says 4 themes, Frontier needs no work.

1. Onboarding shows Today through it in First Light, Skyline and Frontier.
   Cause: src/app/onboarding.module.css uses `background: var(--bg)`. That is solid only in Vice Nights; in the other themes it is a transparent glow.
   Fix: `background: var(--bg), var(--bg-solid)`, as base.css does. Check src/app/quickNote.module.css line 6 and src/app/panel/panel.module.css line 42 for the same fault. Add visual tests of all 3 onboarding steps in all 4 themes. Do not let the first-run permission pop-ups (useFirstRunPermissions) appear on top of onboarding; onboarding asks for them itself.

2. Opening the app from a widget traps you on Today.
   Cause: useAppLinks in src/app/NativeBridge.tsx has `[navigate]` as its dependency. With HashRouter, useNavigate returns a new function on every route change, so the effect runs again, App.getLaunchUrl() returns the same widget link, and the app goes back to Today.
   Fix: keep navigate in a ref, run the effect once, and use the launch URL only once per app start. New taps still arrive through appUrlOpen. Test: launch with lifetracker://today, go to Tasks, stay on Tasks; then a new widget tap still works. Check notification taps too.

3. Steps.
   a. The widget never shows new steps while the app is closed: StepsWorker saves to StepsStore, but no widget code reads it. After each background read, put the new number into the widget data (only for the same day, never lowering it) and redraw. When a stored steps reading is from an earlier day, show 0 for today.
   b. When Health Connect returns no step records, the app records 0 as a good read and says it synced. Tell "no records" (null) apart from a real 0, in both the app read and the background read. With no records today, show on Today and in Settings: "Samsung Health isn't sharing steps yet", with a button to the instructions: Samsung Health > Settings > Health Connect > allow it to write Steps; and Samsung Health > Settings > consents > "Consent to the processing of health and wellness data".
   c. In Steps check, add which apps wrote steps today and when the newest record ended, so we can see if Samsung Health writes at all. Put a time limit on each read so one stuck call cannot block all later ones (the `busy` flag in useHealthSteps). Read on open, on resume, and every 15 minutes. Keep manual entry.

4. Games.
   a. Allow up to 3 games "Playing" at once. Cause today: src/data/gamesRepo.ts moves the current game to the backlog when another starts. Each game has its own timer and total. Only one timer runs at a time: starting one stops and saves the other.
   b. "Add time" on each game: hours, minutes, and the day (Today, Yesterday, or pick a day). It is saved as a session, can be edited and undone, and follows the same points rules as timed play. Do not pay points twice, and do not change streaks for past days.
   c. Hours above the "time to beat" must not show as a finished game.

5. Today.
   a. A "Next date day" card with the day and the countdown. When none is planned, it reads "Add next date day" and suggests the next Sunday.
   b. "Add a plan" for trips and events: title, start, optional end, optional time and place. Show plans on Today, in the day list and in a month view. Add "Also add to my phone's calendar" (Android: open the calendar's new-event screen, filled in; Windows: an .ics file). Synced to Supabase with row-level security. No points.

6. Widgets.
   a. Remove these 12: quick add, streak, book and game, brain dump, level and points, movie night, steps, focus timer, now, up next, week strip, your day listed. Remove their receivers, layouts and unused art. Keep Day at a glance, Date day and Days together.
   b. Task and game names are missing on Day at a glance. Cause: PrimaryButton's inner box uses fillMaxSize inside a row, so the button takes the full width and the name gets none. Give the button its own width and let the name fill the rest.
   c. Show the book and game cover, title and status (Playing or Reading, with hours or page). The widget data has no cover today: download covers in the app, save small local copies, and pass file names. Show a plain cover when one is missing.
   d. No large empty area at any size. The full redesign comes in the next prompt, so keep this simple.

7. App icon: one fixed icon for now, the everyday ring in Vice Nights, on Android and Windows. Turn off all switching and hide the picker. On update, move phones that use another icon back to the default without leaving two icons or none. The final icon comes in the next prompt.

