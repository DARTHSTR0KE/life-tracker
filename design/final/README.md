# design/final: the look to build (Dec 2026)

The spec was `docs/history/DESIGN-FINAL.md`; how it was built is in `docs/DESIGN.md`. These files are the pictures and drawings behind it. They replace every
older mockup in `design/` (older folders stay for history only).

| Folder | What it holds |
|---|---|
| `overview-*.png` | Start here: Ro and Ar, icons, activities, date-day widget states, secrets |
| `screens/phone/` | 9 screens × 3 themes, 390 × 844. `.png` = what it must look like, `.html` = exact sizes, colours, copy |
| `screens/laptop/` | Today × 3 themes, plus Tasks, Shelf, Us and Plan the day in one theme each, 1440 × 900. Build all of them in all three themes |
| `screens/panel/` | Floating panel (open and tiny) × 3 themes |
| `widgets/` | Today 4×4 and 4×2, and the six states of the Date day widget, × 3 themes |
| `cast/` | Ro and Ar as SVG: every pose and every mood, in each theme's outfit |
| `scenes/` | The worlds and rooms as animated SVG. CSS classes inside show which parts move and how |
| `icons/phone/` | Android adaptive layers: `background-{theme}`, `foreground-{theme}[-occasion]`, `monochrome`. `preview-*` shows the result |
| `icons/laptop/` | `icon.svg` (32 px and up) and `icon-small.svg` (16, 20 and 24 px) |
| `source/` | The Python that drew all of it. Reference for porting, never shipped or run by the app |

Theme ids: `vice` (Vice Nights), `skyline` (Skyline), `firstlight` (First Light). In `source/` they are `vice`, `sky`, `fl`,
and the six dressed figures still use working ids: `rio`, `kai`, `ash` = Ro; `mia`, `zara`, `noor` = Ar. Do not carry those names into the app.

Names, times, tasks, book and game titles in the pictures are sample data.
