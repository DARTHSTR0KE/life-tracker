# Feature: pixel characters (Rio and Ash)

Added 18 Dec 2026. Two original pixel characters, one per theme, that live on the screens,
widgets and desktop panel. They are the default characters; the Settings option to use your
own images stays (your images replace the pixel art for the Main, Win and Nudge moments).

- **Rio** (Vice Nights): roller skates, pink bomber jacket, cream tee, shades.
- **Ash** (First Light): ivory dinner jacket, bow tie, gold cufflinks.

Both are original designs, not based on any game character. Names are placeholders; make
them editable in Settings.

## Source of truth

- `design/characters/sprites.json`: every frame (15 × 22 pixels, one string per row), the
  palettes and the animation timings. Render from this file; never redraw by hand.
- `design/characters/*.dc.html`: mockups of the character sheets, Today with a character,
  and the widgets. Visual reference only.
- Live canvas: "Gamified tracker – design directions", page "Pixel characters".

## Rendering

- Draw on a `<canvas>` (or as SVG rects) with image smoothing off, at whole-number scales only:
  ×2 avatars and small widgets, ×3 widgets, ×4 app screens, ×8 hero. Never scale by fractions.
- One shared `PixelCharacter` component (`src/components/`) takes `character`, `mode`, `scale`.
  Modes: `idle`, `walk`, `cheer`, `wave`, `sleep`, `hop`. Timings come from `sprites.json`.
- Reduce motion: show the first frame of the mode, no walking, no hops, no confetti, static
  "z" for sleep.
- Android widgets (Glance) can't animate freely: pre-render each frame to PNG at ×2/×3 during
  the build (a script in `scripts/`), show `idleA` normally, `cheer` for a few seconds after a
  widget tap, `sleep` after 23:30. The walk on the 4×2 widget can switch between 2 frames on each
  widget update; no continuous animation.

## When each mode plays

| Moment | Mode | Where |
| --- | --- | --- |
| Nothing happening | `walk` along the hero's bottom edge, pausing in `idle` | Today, Tasks header |
| You tap the character | `hop` + a line from `docs/messages.json` | anywhere it shows |
| Tap 5 times within 3 s | a short dance (cheer + wave alternating), once a day | anywhere |
| Habit or task done | `cheer` with pixel confetti, then back to `walk` | Today, panel, widget |
| Nudge time | walks to the next open habit ring, then `wave` | Today |
| After 23:30 | `sleep`; the screen dims slightly | everywhere |
| Missed day | sits (`idle`) by the first ring; cheers when you return. Never sad or angry | Today |
| Drag the character onto a task | starts that task's focus timer; the character sits on the timer bar | Tasks |
| Desktop panel | sits on the panel's top edge; same modes | panel |

The character's speech uses the notification card ("Rio, now: …"), with lines from
`docs/messages.json` per theme and moment.

## Built so far

- Phase 3: `src/content/sprites.ts` reads `sprites.json`; `src/components/PixelCharacter.tsx` draws a
  frame as SVG rects (crisp edges, whole-number scales) and takes `character`, `mode`, `scale`. It
  shows each mode's first frame for now. The desktop panel shows Rio or Ash (by theme) as a still
  `idle` frame. Phase 7 adds the animation, timings, taps and the other surfaces.

## Done when

- [ ] Rio and Ash render pixel-sharp at ×2, ×3, ×4 and ×8, matching the sheets.
- [ ] All six modes play with the timings in `sprites.json`; Reduce motion shows still frames.
- [ ] Tap, cheer, nudge and late-night behaviours work on Today as in the "tap to play" mockups.
- [ ] Widgets show the character in the right pose.
- [ ] Settings: rename the character, switch it off, or use your own images instead.
- [ ] No tap target smaller than 44 px; tapping the character never blocks other buttons.
