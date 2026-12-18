# Feature: special days (date nights) and the companion character

Added 18 Dec 2026. On a day Rohit marks, a second pixel character, "your date", appears
next to Rio or Ash. Mockups: `design/characters/Date*.dc.html`; sprites `mia` (Vice Nights,
long or short hair) and `noor` (First Light) in `design/characters/sprites.json`. Both are
original designs; the name and look are the user's to set.

## Adding a special day

Settings > Special days > Add (and long-press a day in any date picker). Fields:

- What is it: Date night (default), Anniversary, Birthday, Other.
- Day, time, "With" (their name).
- Their look: long hair, short hair, or your own picture (stored on device only), plus an
  outfit colour (4 swatches from the theme).
- Quiet nudges from 7 pm (on by default for date nights), morning reminder with your own text
  (e.g. "Book the table" at 10 am), Every year (for birthdays and anniversaries).

## On the day

- Today: a chip under the date ("Date night with Mia, 8 pm" / "RENDEZVOUS WITH NOOR, 20:00"),
  pixel hearts drifting in the hero, and the two characters walking together.
- A "Tonight" list: the morning reminder, when nudges go quiet, the date itself.
- Tap the pair: the main character cheers, the companion does the `heart` pose with floating
  hearts, and the main character says a line (add date-day lines to `docs/messages.json`).
- From the quiet time: no nudges, and both characters stand together (`idle`).
- Widgets: a 4×2 "Date day" widget with both characters, and a 2×2 "Coming up" countdown
  in days (a countdown to something nice is fine; never to a deadline).
- Desktop panel: the companion sits next to the main character.

## Rules

- Special days change nothing in points, streaks or caps unless Rohit asks for a rule
  (for example a free streak freeze on date nights) — that would be added to `docs/RULES.md`.
- No guilt copy on these days either.

## Data

New table `special_days` (local Dexie + Supabase, same sync rules as other tables):
`id, user_id, kind (date|anniversary|birthday|other), date, time, with_name, look (long|short|custom),
outfit_colour, custom_image_ref (device-only, never synced), quiet_from, morning_reminder_text,
morning_reminder_time, repeat_yearly, created_at, updated_at, deleted_at`. Add it to
`docs/DATA-MODEL.md` when built.

## Done when

- [ ] A special day can be added, edited and deleted; yearly ones repeat.
- [ ] On that day the companion shows on Today, widgets and the panel in both themes.
- [ ] Tapping the pair plays the hearts; quiet time stops nudges.
- [ ] Your own picture stays on the device and never syncs.
- [ ] Reduce motion: still frames, no drifting hearts.
