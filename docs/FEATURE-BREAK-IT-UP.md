# Feature: Break it up (automatic task breakdown)

Asked for by Rohit on 18 Dec 2026. Vocabulary: "Break it up" / "steps" in Vice Nights,
"Split it" / "phases" in First Light (add both to `src/theme/vocabulary.ts`).

## What it does

When adding or opening a task, one tap asks Claude to split it into small, concrete steps.
Your character "replies" with the steps; you can edit, reorder, delete or redo them before
saving. This is the ADHD "first step only" idea from the spec, done for you.

## Where it appears

- **New task sheet** (`design/phone-in-hand/PhoneAddV.dc.html`, `PhoneAddD.dc.html`):
  a "Break it up" button beside the Steps heading. After a result: "Break it up again".
- **Task detail sheet**: same button, for tasks added without steps.
- **Desktop panel** (Phase 3): the existing "Break it up" button calls the same function.
- **Automatic suggestion** (setting, on by default): when a new task's estimate is 30 min or
  more and it has no steps, show a small prompt "Want me to break this up?" instead of calling
  on its own.

## Rules for the steps

- 3 to 6 steps. Each starts with a verb and is under 60 characters.
- Each step has a time estimate; none longer than 25 minutes.
- Step 1 must be tiny (5 minutes or less) and physical: "Open…", "Find…", "Write the first
  line…". It is the only step shown on Today, widgets and the panel.
- Use Indian English. No filler steps like "Plan" or "Get started".
- The sum of the estimates replaces the task's estimate only if the task had none.
- Each completed step gives +5 XP (already in `docs/RULES.md`). Steps never change box
  points or caps.

## How it works

```
App (signed in) ──POST {title, notes?, box, list}──▶ Supabase Edge Function `break-it-up`
                                                     │ checks the user's JWT
                                                     │ checks the daily limit
                                                     ▼
                                    Anthropic Messages API (model: claude-haiku-5-5)
                                                     │ returns JSON steps
App ◀──── {steps:[{text, minutes}], first_step_index:0} ┘
```

- Edge Function `supabase/functions/break-it-up/`, deployed with the **Supabase connector**
  (`deploy_edge_function`), like the IGDB functions.
- The API key lives only in the Edge Function secret `ANTHROPIC_API_KEY`. It is never in the
  app, the repo, `.env` files for the client, or chat. Rohit adds it himself in
  Supabase > Edge Functions > Secrets.
- Model: `claude-haiku-5-5` (fast and cheap). Check the current Anthropic API docs for the
  request format and model name before coding; ask for the answer as strict JSON (or use a
  tool definition so the response is structured) and validate it with a schema before
  returning it. On invalid output, retry once, then return an error.
- Only the task title, optional notes, box and Work/Personal are sent. Nothing else from the
  database.
- Limit: 40 calls per user per day, tracked in a small `ai_usage` table (add it to the
  migrations and to `docs/DATA-MODEL.md`). Over the limit: friendly message, add steps by hand.
- Offline or error: the sheet keeps working; show "Couldn't break it up right now. Add steps
  yourself, or try again." with the manual "Add step" row. Never block saving the task.
- Settings: "Break it up suggestions" switch (on/off), and a line saying task titles are sent
  to Anthropic's API to make the steps.

## Prompt (starting point)

System: You split one task into small steps for a person with ADHD. Reply only with JSON:
{"steps":[{"text":"...","minutes":n}]}. 3 to 6 steps. Each step starts with a verb, is under
60 characters and takes 25 minutes or less. The first step takes 5 minutes or less and is a
small physical action that gets things moving. Use Indian English. No filler steps.

User: Task: "<title>". Notes: "<notes or none>". Box: <Do first|Plan it|Quick hit|Park it>.
Type: <Work|Personal>.

## Done when

- [ ] Tapping Break it up on a new task shows 3–6 steps within about 3 seconds, step 1 tiny.
- [ ] Steps can be edited, reordered, deleted, added and redone before saving.
- [ ] Only step 1 shows on Today and widgets; ticking it shows step 2.
- [ ] Works in both themes with their own words.
- [ ] Offline, or with the API key missing, the sheet still saves the task and shows the
      friendly message.
- [ ] The 41st call in a day is refused politely.
- [ ] The API key is not in the client bundle (search the built `dist/` for it).
- [ ] Unit tests for the response validator and the daily limit.
