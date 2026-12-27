# Drawing the pictures

Python 3 with `cairocffi`, `numpy`, `opencv-python-headless`, `scipy`, `Pillow` and `shapely`, plus `rsvg-convert` and `ffmpeg`. The type in some pictures needs Sansita Swashed, Bowlby One, Bodoni Moda, Figtree, Barlow and Jost installed.

- `python3 export.py stills` and `python3 export.py loops` write everything in `art/phone` and `art/laptop`. Files that exist are skipped: delete one to draw it again.
- `python3 wrap_layers.py`, then `wrap_front.py`: `art/wrap/`; then `wrap_tones.py`: the colours under the words (`art/wrap/tones.json`). `python3 watch_export.py`: the watch pictures at 450 px; the app's are in `art/watch/scenes/`, the everyday ones at 400 px.
- `python3 sunday.py`: the evening with the stones of the week, without stones (`wk_rocks`), and the stones by themselves, one file for each place, reason and light.
- A picture is a function with `@scene(seconds, still)` that gets a canvas `s`. `s.t` runs from 0 to 1 and has to close as a loop. Colours come from the world (`s.acc`, `s.sky`, `s.ink`…), never fixed.
- `rig.py` and `act.py`: bodies, hands, walking. `sc2.py`, `sc3.py`, `pairs.py`, `mentor.py`, `wrap.py`: the pictures. `wide4.py`: the laptop versions. `props.py`: the objects, in real sizes (15 units are 1 cm on a body at scale 1).
- The heads are built from Open Peeps by Pablo Stanley (public domain, CC0), `lib/parts.json`. Everything else was drawn for this app.
- "2027" in `wr_open`: change `zip('2027', …)` in `wrap.py`.
