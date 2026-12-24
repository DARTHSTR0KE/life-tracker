# The new look, approved in December 2026

Read `docs/PHASE-12.md` first. Names, tasks, films, books, times and points in the pictures are made up.

| Folder or file | What it is |
|---|---|
| `pages/001.webp` to `153.webp` | The review document as pictures: each screen in all three worlds, with its number |
| `pages.json` | For each page: number, name, part, what it says, what a tap does, device, HTML and picture |
| `screens/NNN-name.html` | The same screens as real HTML, each world in a row, each step of a tap in a column. `look.css` has all the styles, `fonts.css` the fonts |
| `films/` | Short films: turning to the next picture, finishing, Today, the clock, who goes along, the laptop, the day line, and the whole wrap in each world |
| `planner/` | The mentor's rules (`engine.js`), example data, every sentence and step (`ui.js`), tests. Run `node test.js`. `play.html` is the whole conversation to click through |
| `watch/` | The watch face: frames, rings, markers, fonts and reference pictures, with its own `README.md` |
| `wrap-layers.html` | How the wrap's pictures are put together with real numbers |
| `cast-1.webp`, `cast-2.webp` | Everyone at the right height. One line is 10 cm. Ro is 180 cm, Ar is 170 |
| `fonts/` | The fonts of the HTML. The app takes the same ones from `@fontsource` |
| `source/draw/` | The programs that draw every picture |
| `source/screens/` | The programs that made the pages and films. For reference; they expect folders that are not here |

To look at the HTML: `npx http-server . -p 8123` in the root of the repo, then `http://localhost:8123/design/new-look/screens/024-today.html`. The pictures come from `art/`.

**Page numbers:** the wrap is 128 to 145 and 153. Page 72 was replaced by 146. "You have not seen this one yet" on some pages was a note for the review.

**In the real app the pictures have no paper grain in them;** `art/grain.png` lies on top. In the pages it is part of the picture.
