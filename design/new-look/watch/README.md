# The watch face in the new look

What it does stays as in `docs/FEATURE-WATCH-FACE.md` (road from 9:00 to 2:00, angles, dots, next plan, how many left, steps, wrist down). Only the drawing is new. `reference/` shows the finished faces (480 px); where they and this text differ, this text wins.

> The pictures, parts and fonts the faces are made of are in `art/watch/` since step 12 (the everyday ones at 400 px).

- `scenes/<world>-<scene>-NN.webp`: the picture now fills the whole circle, 450 × 450, under the ring. The light or dark fade behind the words is already in it.

| Scene | Frames, frames a second | Words | When |
|---|---|---|---|
| `walk` | 42, 8 | dark | 9:00 to 11:00 |
| `work` | 18, 3 | dark | work hours by day |
| `evening` | 18, 3 | light | work hours after sunset |
| `read` | 18, 3 | dark | weekend until 13:00 |
| `game` | 18, 3 | light | late evening, weekend from 13:00 |
| `sleep` | 12, 3 | light | asleep |
| `date` / `datenight` | 42, 8 | dark / light | date day before / after sunset |
| `movie`, `apart` | 18, 3 / 12, 3 | light | movie night |

- Words: dark is #241433, #15233A, #1C2B2E (Vice Nights, Skyline, First Light), light is #FFF8F0. Date: 19 px, 700. Time: 68 × the size factor of the world (1, 0.80, 1.02). Next plan: 20.5 px, 700. Steps: 20 px, 700, white. Fonts in `fonts/` (the time fonts hold only digits and the colon).
- `parts/<world>-ring.png` (480 px): the ring with sun and moon. What has passed is an arc on radius 205 of 225: Vice Nights #FFC08F, 10 wide, round ends, under the dashes. Skyline #FFCF4A, 5 wide. First Light: the ticks turn gold; `firstlight-ring-passed.png` has all of them in gold, or use an arc with dashes.
- `parts/<world>-ride.png` (96 × 144, centre at 48,96, pointing up): his car, the spider, the red marker. No parked version: at the end of the road it stands still.
- Dots as before: done #5CE0A4, next a ring in #FFC23D, later white, each with a rim in the colour of the ring (#2A1145, #0E1C38, #17262A).
- **Memory:** at most 100 MB per face. The everyday face has 126 frames; at 450 px that is about 100 MB, so make its pictures 400 px (80 MB). Google's check in CI decides. Still over: every second frame of `walk`, at half the speed.
- No Ro with the wrist down, and at most 15% lit.

**New screens** (pages 91 to 93, HTML in `../screens/`): the clock and "How's it going?" with two round buttons, "Back into it" with "Two minutes" and "Later", "Leave now" with a tick and a clock. The mentors' heads are in `art/ui/`.
