# Round 3 (27 December 2026)

What belongs to `docs/FEATURE-ROUND-3.md`, `docs/FEATURE-WATCH-INPUT.md` and `docs/COPY.md`.

- `pages/`: the approved pictures, 01 to 10. Screenshots of a trial version; names, times and numbers in them are samples.
- `prototype.patch`: that trial version, on top of commit `b69d45a` (`git apply design/round-3/prototype.patch`). A start, not finished: the strip reads its pictures from `/proto/` (use `art/round/`), "until tomorrow" is simply nine o'clock, titles and pictures are only made plain on some pages, and seven older tests still expect the names, the order of the boxes and the answers of before.
- `watch-remote/`: the mock-up of the watch as a remote. Serve the folder and open `index.html`.
- `source/`: the programs for the watch pictures (`wnow_export.py` makes `art/watch/now/`), the rings (`ringday.py`), the whole faces (`wday.py`) and the reminder (`wrem.py`). They need the drawing programs in `design/new-look/source/draw/` and paths of the machine they were made on; they are here to read. `act.py` there has the dog's vest now.
