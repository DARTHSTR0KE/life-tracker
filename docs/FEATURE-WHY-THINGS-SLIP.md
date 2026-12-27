# Part D: why things slip

> **Built (Dec 2026):** `src/app/WhySlipped.tsx` (the question), `src/app/why/` (the talk and the page), `src/rules/slips.ts`, `slipWeeks.ts`, `tries.ts`, sentences in `src/content/why.ts`. Added to the pages: [149] has a chip "Something else", as § 2 asks; every reason has its own colour, on the stones and in the bars; the pages follow the real light, the stones are always in the evening. A new idea takes the place of the running one; kept ones stay on.

One tap when something slips, five minutes with the mentor on Sunday, and one thing to try for a week. The aim is that he can talk about what gets in the way and change one thing at a time. No AI: everything below is counting and fixed sentences. No points, no blame, nothing red.

Pages [146] to [152] in `design/new-look/`. What a slip is, the six reasons, the tables `slips` and `tries`: `FEATURE-RECORD-AND-CLEAR.md` § 2.

## 1. The moment it happens [146]
- In the evening (Close the day) for the biggest thing that slipped, and when he moves an open task to another day. Never more than one question in an evening; the others are written down without a reason and are not asked again.
- "What got in the way of {the pitch deck}?" The six answers, "It was too big" on top. The order never changes.
- If the same thing slips a second time: "What would have made it easier?" Smaller steps, More time for it, Someone to ask first, Skip this.
- The app does something with the answer straight away. Too big, no first step or Smaller steps: the next time it comes up, it asks for the first small piece. It took longer or More time: the next guess for it is his own time × 1.15. Something came up: it offers "Something came up" more visibly the next day. I forgot: one more question the next day, an hour after lunch. I didn't feel like it: it starts with ten minutes. Someone to ask first: it asks for a name and makes "Ask {name} about {task}" a two-minute thing.
- This replaces [72].

## 2. Sunday, five minutes [147] to [151]
**When:** Sundays at 18:30 if at least three things slipped in the seven days before; on another day of the week or never, in Settings, Reminders and focus. It comes as a notification and as a card on Today, on the phone and the laptop. "Not today" is fine and doesn't come back before next Sunday. Not while something for both of them is on: then an hour after it, or not at all if that is after 21:30.

1. [147] "{Eleven} things slipped this week. Want to look at why?" Each mentor has their own sentence. "Five minutes" or "Not today".
2. [148] "Mostly, {they were too big}". The reasons as stones (`wk_rocks`), up to four, the biggest first. A tap opens the list behind a stone. The button goes to the biggest one. If two are equally big, he picks.
3. [149] "What do these {five} have in common?" The list with how often each has moved, and three chips. The chips are what the app can see in at least half of them, the most common first; if fewer than three are true, the rest are filled up from this list in this order: No first step (`had_steps` is no), Over two hours (`est_min` 120 or more), Waiting for someone (the app can't see this one, so it only comes as a filler), After five in the evening (`plan_time`), Work, Not something I chose. One tap, or "Something else" with a line of his own.
4. [150] "Pick one thing to try until next Sunday." Three ideas that fit the reason, each with what the app will do by itself, and "Something of my own".
5. A week later [151]: "Did {cutting things up} help?" Last week and this week as stones, only that reason. Yes, keep it. A bit, try something else (goes to 4). No, stop it.

Under everything else he can stop at any point; what he has tapped so far is kept.

## 3. Things to try
`src/rules/tries.ts`, a fixed list. Each idea names the reasons it fits, the sentence, what the app does while it is on, and how to undo that. Three are offered: the two that fit and were not tried yet or helped before, then the next in the list. One runs at a time; "Yes, keep it" lets it run on and makes room for another.

| Reason | Ideas, and what the app does |
|---|---|
| It was too big | **Cut anything over an hour:** a new task over 60 minutes asks for its first step before it can be planned. **The big one before lunch:** the first suggestion of the day is the biggest one. **Two big things a day:** three becomes two |
| I didn't know where to start | **A first step for everything:** each new task asks for one line, "The first thing I do is…". **Start with two minutes:** every clock starts with two minutes, then goes on. **Ask someone first:** the question for a name comes with every task over an hour |
| Something came up | **Leave more room:** 70% becomes 55%. **One hour nobody gets:** an hour he picks is kept free and marked as busy in the day line. **Nothing after a meeting:** no big thing in the 30 minutes after an event |
| It took longer | **Add a third:** every guess counts × 1.33. **One thing at a time:** the next thing shows only after Done. **Stop at good enough:** the finish line is asked for everything over 30 minutes |
| I forgot about it | **Three things on the lock screen:** the morning notification lists the three. **Ask me twice more:** two more questions a day (8 instead of 6). **Give it a time:** a task for today can't be saved without one |
| I didn't feel like it | **Ten minutes first:** the clock starts with ten. **The dull one first:** the thing that has moved most often comes first. **A treat after it:** he picks one of his treats that comes with it, at its normal price |

"Something of my own" is a line of text. The app can only remind him of it in the morning and ask on Sunday.

## 4. All of it in one place [152]
You, "Why things slip": the last twelve weeks as stacked bars, a dashed line where something was changed, and below it what he tried with what came of it ("Helped. On since the dashed line"). A tap on a week shows that week. Title and sentence follow the numbers and stay honest: "Fewer things slip now" only when the average of the last four weeks is at least a quarter under that of the four before; otherwise "About the same", or "More slipped lately. Want to look at it on Sunday?" With less than three weeks of answers: "Comes together after three weeks."
"Your week" [60] shows this week's reasons.

**To talk about it:** a "Copy as text" button on this page puts the last twelve weeks into plain sentences (how many slipped, the reasons, what the big ones had in common, what he tried and whether it helped), so that he can take it into a conversation. Titles of tasks are only in it when he switches them on.

## 5. Counting
- A reason counts once for each time something slipped. Totals ("148 things slipped") count only the slips with a reason. If there are others, a small line says so: "And 12 without a reason."
- `before` and `after` in `tries` are the slips for that reason in the seven days before it started and in the last seven days.
- Weeks go from Sunday 18:30 to Sunday 18:30, so that the talk is about what he sees.
- Tasks he deleted still count. Undo of a move takes the slip away.

## 6. Done when
- [x] A task that slips asks once, in the evening or when it is moved, on one device only, and Skip is really the end of it.
- [x] The whole Sunday talk works with 3, 11 and 60 slips, with one reason only, with all six equally often, and with no reason ever given.
- [x] Every idea in § 3 changes what the app does while it is on, and everything is back as before when he stops it.
- [x] The second Sunday shows both weeks with the right numbers.
- [x] The words never say failed, overdue, late, should have, or give up.
- [x] Tests for all counting in § 5, also over New Year.
