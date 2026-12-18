# Phone in hand — the chosen design (Dec 2026)

These mockups replace the look of the older mockups in `design/` (the bordered-box layout).
The older files still show every screen and its content; use them for **what** a screen holds,
and these files for **how it looks**. Rules for the whole direction are in
`docs/DESIGN-PHONE-IN-HAND.md`.

| File | Screen | Theme |
| --- | --- | --- |
| `PhoneTodayV.dc.html` | Today as a lock screen | Vice Nights |
| `PhoneTasksV.dc.html` | Jobs board: 2x2 picker + one box's list | Vice Nights |
| `PhoneBooksV.dc.html` | Books as a "now playing" reader | Vice Nights |
| `PhoneAddV.dc.html` | New job sheet with steps you add | Vice Nights |
| `PhoneTodayD.dc.html` | Brief as a lock screen | First Light |
| `PhoneDeskD.dc.html` | Desk: 2x2 picker + one box's list | First Light |
| `PhoneBooksD.dc.html` | Intel as an "active file" reader | First Light |
| `PhoneAddD.dc.html` | New operation sheet with phases you add | First Light |

The live canvas (all options, comments) is the "Gamified tracker – design directions" design
artifact, page "New directions", row "1 · Phone in hand (chosen)".

Treat these as visual references: rebuild them as React components with the theme tokens and
vocabulary. Do not copy their markup or `<x-dc>` tags. Placeholders like `[Current book]` and
`[Your character]` stand for real data.
