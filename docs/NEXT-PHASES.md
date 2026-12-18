# Added phases (18 Dec 2026)

Two phases were added after the plan in `docs/PHASES.md` was written. Run them in this order:

1. Phase 1 (core app) — merge first.
2. **Phase 1b — Phone in hand restyle** (below).
3. Phase 2 — Cloud sync.
4. **Phase 2b — Break it up** (below).
5. Phases 3 to 7 as planned. Phase 7 builds the pixel characters Rio and Ash from
   `docs/FEATURE-PIXEL-CHARACTERS.md` (sprites in `design/characters/sprites.json`); Phases 3 and 5
   may show their still frames early.
   Phase 5 builds the widget set in `design/widgets/` as well as the original four. Special days
   (`docs/FEATURE-SPECIAL-DAYS.md`) come with Phase 7, after sync exists; Phase 7 also adds the
   character widgets (`design/characters/CharWidgets.dc.html`) and the date-day and birthday widgets. Phase 3's desktop panel and Phase 5's widgets use the Phone in
   hand rules, and the panel's "Break it up" button calls the Phase 2b function.

When you build one of these phases, also fold it into `docs/PHASES.md` (insert it in order),
and fold the design rules into `docs/DESIGN.md` and the feature into `docs/SPEC.md`, so those
stay the single source of truth. Then delete this file in the same pull request once both
phases are folded in.

## Phase 1b — Phone in hand restyle

Goal: every screen built in Phase 0–1 looks like the chosen Phone in hand direction, in both
themes, with no change to behaviour or rules.

- Read `docs/DESIGN-PHONE-IN-HAND.md` and the mockups in `design/phone-in-hand/`.
- Restyle Today, Tasks (board, picker, list, task detail), New task (as a bottom sheet;
  the Break it up button can be a disabled placeholder until Phase 2b), Books, Shop,
  Achievements and Settings. Keep components shared between themes; only tokens and
  vocabulary differ.
- Keep the box layout, caps, tap targets ≥ 44 px, Reduce motion, and every rule test passing.
- Add screenshot checks (Playwright or Vitest browser mode) of Today, Tasks and Books in both
  themes at 390×844, so later phases can't quietly break the look.

Done when:
- [ ] Today, Tasks, New task and Books match the mockups closely in both themes.
- [ ] Shop, Achievements and Settings follow the rules in `docs/DESIGN-PHONE-IN-HAND.md`.
- [ ] No uniform bordered card grids remain anywhere.
- [ ] All tests pass; the preview works on the phone.

## Phase 2b — Break it up

Goal: automatic task breakdown, as specified in `docs/FEATURE-BREAK-IT-UP.md`.

Needs Phase 2 (sign-in), because the Edge Function only answers signed-in users.
Rohit adds `ANTHROPIC_API_KEY` as a Supabase Edge Function secret before this phase starts.

Done when: every item in the "Done when" list of `docs/FEATURE-BREAK-IT-UP.md` is ticked.
