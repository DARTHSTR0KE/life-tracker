# Part E: the yearly wrap

> **Built (Dec 2026):** `src/app/year/`, `src/rules/year.ts`, `src/content/year.ts`, limits in `RULES.wrap`. Differs from this page: bars are coloured from 80% of the highest, as page [131] draws it; [133] says "slipped before" and "after" with "Both numbers are four weeks."; more than four reasons give one small extra line on [132]; on the laptop "Save this picture" asks where to; the example plays in the world he picks.

A story of the year in seventeen pictures that he taps through, about a minute and a half. Pages [128] to [145] and [153]; the films `design/new-look/films/wrap-vice.mp4`, `wrap-skyline.mp4` and `wrap-first-light.mp4` show every movement and its timing. The numbers in them are made up. The film's own code, with every delay, is `design/new-look/source/screens/ui11.py` and `revwrap.py`.

## 1. When
- The first one is about 1 January to 31 December 2027. It opens by itself the first time he opens the app from 18:00 on 31 December, unless something for both of them is on. The numbers are final once 1 January begins; before that it says "so far" on the first picture.
- After that it stays under You, "Your year". Every year has its own.
- Until then "Your year" shows how the year is coming along in one line ("212 days in, 143 with something finished. Opens on 31 December.") and **"See an example"**: the whole wrap with the made-up numbers of the pages, clearly marked "Example" at the top. This is also how it is tested, in each of the three worlds.
- Something from 2026 never counts.

## 2. The world it plays in
Every day counts for the world of that day (`day_facts`, kind `world`). The world with the most days is the one the whole wrap plays in, on every device, whatever the app looks like at that moment. Equal: the one used last. No days at all: the current one. The poster for Ar uses the same world.

## 3. The pictures
Left out if there is nothing to tell. The strip at the top has one part for each picture that is left, and the first picture says how many there are.

| # | Page | Picture | What it says | Needs at least |
|---|---|---|---|---|
| 1 | 129 | `wr_open`, day | "That was your year" and the number of pictures. Start | |
| 2 | 153 | the same walk (`walk`, day) in all three worlds, in strips | days in the winner, "So this is the world your wrap plays in.", the other two below. The strips start equally wide and move to 214, 104 and 72 units, the widest first. Only two worlds used: 250 and 140. Only one: no strips, "Every day in {world}" | 1 day |
| 3 | 130 | `art/wrap/…/lights`, night | days with something finished (a task, a habit, a page, a game or a book). A window for each day, a floor for each month, January at the bottom. "{August} is your brightest floor." | 10 days |
| 4 | 131 | `work`, day | tasks finished. The hours from wake to sleep as bars, the ones over 85% of the highest in colour. "Most of them after five. Tuesday was your day." | 10 tasks |
| 5 | 132 | `art/wrap/…/rocks-ro` and the stones | slips with a reason; up to four reasons, the biggest stone for the most common | 5 slips |
| 6 | 133 | `wr_slabs`, day | what helped: the idea he kept with the biggest drop, slips a month before and after. "What helped: {smaller steps}". Without one that helped, this picture is left out | 1 kept idea with 4 weeks on each side |
| 7 | 134 | `steps`, night | how often he came back: the first day with something finished after three or more days in a row without | 1 |
| 8 | 135 | `wr_map`, day | kilometres on foot: all steps ÷ 1,400. "{2.9 million} steps. That is Mumbai to {Goa}, {three and a half} times." | 100 km |
| 9 | 136 | `pushups`, night | push-ups added up, on how many days, the longest plank | 1 |
| 10 | 137 | `sleep`, night | nights asleep by one. The month with the fewest and the one with the most | 20 nights known |
| 11 | 138 | `game`, night | hours of play, the two games with the most and their covers, which one is finished, the month with the most | 1 hour |
| 12 | 139 | `art/wrap/…/books` | books finished and pages. When he reads most, from the time the pages were logged | 1 book or 100 pages |
| 13 | 140 | four small pictures on strings | days out together (`who` = both, without movie nights), movie nights, how many each at home. The four kinds he did most, with their pictures and how often | 1 |
| 14 | 141 | `date`, day (or the picture of that day's plan) | one day with a heart (kind `heart`): the one with a plan for both, else the one with the most done. No heart: the day out with the most stops. Its date, "You gave this day a heart.", its stops in a sentence | 1 |
| 15 | 142 | `wr_hero`, day | the name of the year, § 4 | |
| 16 | 143 | `chai`, night | "More of what next year?" Days out, Early nights, Finished things, Nothing, it was good. The answer is kept in the settings of that year and shown on 1 January as a line on Today | |
| 17 | 144 | the poster | "Save this picture" and "Make one for Ar", § 5 | |

Sentences and comparisons are a small table in `src/content/`, chosen by rule, no AI. Distances from Mumbai by road, for picture 8, rounded: Alibaug 95, Pune 150, Goa 590, Bengaluru 980, Delhi 1,420, Kolkata 1,960. Take the one that gives a number between one and six. Never a sentence that puts him down: low numbers are said plainly, without "only".

**Real numbers in the pictures:** `art/wrap/layers.json` has every place in 390 × 844 units, `design/new-look/wrap-layers.html` is a working example. The lit windows, the numbers on the stones and the pile of books are drawn by the app. "2027" in `wr_open` is part of the picture; for later years it has to be drawn again (`source/draw/`).

## 4. The name of the year
First match wins. Two sentences each: the name, and why.

| Name | When |
|---|---|
| The one who comes back | he came back 12 times or more |
| The walker | 3 million steps or more |
| The one with the books | 12 books or more |
| Out and about | 40 days out together or more |
| The finisher | 400 tasks or more |
| The steady one | 200 done days or more |
| The early sleeper | asleep by one on two of three nights |
| The player | 200 hours of play or more |
| The one who tried things | 6 ideas tried or more |
| The one who began | otherwise |

The limits are in `src/rules/config.ts`.

## 5. The poster
1080 × 1920, drawn on the device: the hero picture, the year, the name, six numbers. "Save this picture" puts it into the gallery on the phone and the Downloads folder on the laptop. **"Make one for Ar"** has only what they did together: days out, movie nights, the kinds of days, days together since 17 May 2026 and the day with the heart. Nothing about work, slips, sleep or points. Nothing is sent anywhere by itself.

## 6. How it moves and how he moves through it
- He goes on by himself: a tap on the right side goes on, on the left side back, holding stops it, × closes it. Nothing goes on by itself. It remembers where he stopped.
- Between two pictures of the same part (The year, Work, You, Shelf, Together, Next year) it slides; into a new part the world's own turn plays ([10], 0.6 s).
- Numbers count up, bars grow, windows light up once. With Reduce motion everything is there at once.
- On the laptop [145]: the picture on the right half, words on the left, arrow keys, a click or Esc.
- A screen reader reads each picture as one sentence.
- Works offline with what is on the device.

## 7. Done when
- [x] The example looks and moves like the three films, on phone and laptop.
- [x] A test builds a pretend year of 365 days and checks each number of § 3 by hand-worked results; also a year with one day, a year that starts in November, and a leap year.
- [x] Changing the world in December doesn't change the world of the wrap.
- [x] Two devices show the same numbers.
- [x] Nothing from before 1 January 2027 is in it, also not the hours his games had before.
- [x] Ar's poster has none of his own numbers.
- [x] It opens once, on 31 December, and not during a date.
