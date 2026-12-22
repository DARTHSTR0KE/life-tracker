# Feature: the characters, v2 (polished vector)

Decided 21 Dec 2026. **Replaces the pixel characters** in `docs/FEATURE-PIXEL-CHARACTERS.md`
and `design/characters/sprites.json` (keep those files for history; stop using them once this is built).
Moments and couple scenes from `docs/FEATURE-SPECIAL-DAYS.md` still apply, drawn with these characters.

Mockups in `design/characters-v2/`:
- `Vec*.dc.html`: one sheet per theme (both characters, waving, together, small sizes).
- `Moment1–8.dc.html`: character moments inside the app.
- `PairDate`, `PairMovie`, `PairWidgets`, `PairMoments`: date-day and movie-night home screens, special-day widgets, random cute moments.
- `svg/`: every character in every pose as a ready SVG (`{name}-{pose}.svg`, 200 × 320 viewBox) and `characters.css` (blink, breathe, wave).
- `chars_vec.py`: the script that drew them, built from parts (head, face, hair, glasses, arms, legs, outfit, props). Use it as the reference for the React component's parts and coordinates.

## The eight characters (all original)

Every theme has a **companion** (every day) and a **partner** (date days, movie nights, cute
moments). Both wear glasses; the men have grey hair. The partner's name in the app is the
partner's name from Settings (default Coony); the character names below are internal ids.

| Theme | Companion | Partner |
| --- | --- | --- |
| Vice Nights | **Rio**: open teal resort shirt with pink and orange flowers over a cream tee, gold chain, cream chinos, white trainers, dark frames | **Mia**: long wavy dark hair with a pink streak, pink frames, gold hoops, pink cropped over-shirt, cream top, high-waist jeans, white trainers |
| First Light | **Ash**: black-tie (dinner jacket, satin lapels, bow tie, pocket square, amber cufflinks), swept grey hair, thin amber frames | **Noor**: long dark hair worn loose, floor-length champagne-gold evening gown, gold pendant, warm brown frames |
| Skyline | **Kai**: slate-blue hoodie with red drawstrings, backpack strap, jeans, red trainers, tousled grey hair, cyan frames | **Zara**: long straight black hair, headphones round the neck, light denim jacket, red tee, black jeans, white trainers, dark frames |
| Frontier | **Cole** (1890s): wide-brim hat, brown frock coat, burgundy waistcoat with gold watch chain, cravat, grey trousers, riding boots, grey hair and beard, round brass spectacles | **Rose** (1890s): high-collar cream blouse with cameo brooch, green fitted bodice with puffed sleeves, long full skirt, hair in a bun with a long braid, round spectacles |

## Building them

- One React component, `Character` (`src/components/Character.tsx`), renders SVG from parts:
  `<Character id="ash" pose="idle" prop="mug" size={160} mirror />`.
  Parts and coordinates follow `chars_vec.py`; the exported SVGs in `svg/` are the visual target
  (screenshot tests should match them closely). No bitmaps, so it stays sharp at every size.
- Poses: `idle` (blinks every ~4 s, breathes), `wave` (right arm waves), `cheer` (both arms up),
  `sleep` (eyes closed), `hold` with a prop: `book`, `trophy`, `mug`, `bag`, `phone`, `popcorn`, `flower`.
  `mirror` flips the partner so the two face each other.
- Animations are CSS (`characters.css`); Reduce motion turns them all off and shows the still pose.
- Theme → characters: `vice` Rio + Mia, `firstlight` Ash + Noor, `skyline` Kai + Zara, `frontier` Cole + Rose.
- Replace `PixelCharacter` everywhere it is used (Today, character notification, panel). The round
  avatar crop is the head and shoulders of the `idle` pose.
- Widget sizes: the characters must read at 46–60 px wide (see the "Widget size" row on the sheets).

## Character moments (single character), `Moment1–8`

| Moment | When | What happens |
| --- | --- | --- |
| Morning greeting | First open of the day | Companion leans out of the Today hero, waves, speech bubble suggests the first thing (tap → go there) |
| Habit done | A habit is ticked | Celebration sheet: `cheer` pose, confetti, points; closes itself after 3 s; Undo |
| Task cleared | A task is completed | Message slides up: `cheer`, time spent, points, what's next |
| Break time | Panel break reminder (every 50 min of focus) | Companion with `mug`; Start 5 min break / Skip once |
| Pages logged | Pages added to the current book | Companion with `book`, speech bubble, XP badge |
| Achievement | An achievement unlocks | Modal with `trophy`, the reward, Collect |
| Quiet hours | During quiet hours | Companion `sleep` with z's; reminders paused text |
| Welcome back | First open after a missed day | Small card: `wave` and a friendly line plus the return bonus from RULES.md; never guilt |

Lines come from `docs/messages.json` (add lines per theme for the new moments, in the theme's voice).

## The couple (needs Special days, so built with Phase 7)

- **Date day home**: Today's hero becomes the couple scene (partner leans on his shoulder, hearts
  rise, theme backdrop), "Date day with {partner} · N days together", then the day's plan. Work is hidden.
- **Movie night home**: dark room lit by a flickering screen, both holding `popcorn`, the film and
  time, "Start movie night" (pauses reminders for 3 hours), "Change time".
- **Special-day widgets**: the evening before a date day "Date day tomorrow · finalise the plan"
  with the couple swaying; on a movie night a countdown widget with the couple; a small
  "N days together" widget. Widgets return to the normal ones afterwards.
- **Random cute moments** (about 4 s, on Today): high five, selfie (camera flash), slow dance
  (evenings), a flower, peek-a-boo from behind the Today card, twirl (date days).
  Rules: only once a partner is set; at most one a day at random, up to three on date days and
  movie nights; never during quiet hours or while a reminder shows; tap to skip; on/off in
  Settings; Reduce motion shows a still picture instead.
- "Days together" counts from the "made it official" anniversary in Special days.
