# Watch face artwork: Round trip

The spec is `docs/FEATURE-WATCH-FACE.md`. All names, plans, times and numbers in the pictures are samples.

- `reference/<theme>-<scene>.png`: what the finished face should look like, 480 px. Themes: vice, skyline, firstlight. Scenes: walk, work,
  read, game, sleep, date, movie (together), apart (movie night apart), wrist-down. In these every passed dot is green; on the real face only finished plans are.
- `scenes/<theme>-<scene>-NN.webp`: the frames, 367 px square, with the dark fade for the words already in them. A loop is 3 seconds:
  walk and date have 24 frames (8 a second), the others 12 (4 a second). They loop cleanly.
- `parts/<theme>-ring.png`: road, dashes, rims, sun and moon, with a see-through middle (480 px). `-ride.png` and `-ride-parked.png`: car or train, pointing up,
  96 × 144, centre at 48,96. `shoe.png`: the steps icon.
- `fonts/`: TTF copies of the app's open-licensed fonts. The time fonts hold only digits and the colon.
- `source/`: the drawing scripts (they need the files in `design/final/source/`).
