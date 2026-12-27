# Phase 9: plans and trips, Google Calendar, My day, and a cleaner Settings

> The look, "Add a plan" and the names of the Settings pages changed in Phase 12 (`FEATURE-NEW-LOOK.md` § 4 and § 7), which wins over this page.

Pictures and drawings: `design/history/plans/` (start with its `README.md`). Names, dates and numbers in them are samples. No AI, no paid
services, no Google sign-in inside the app, and plans and calendar events never earn or cost points.

> Changed by round 2 (`FEATURE-ROUND-2.md`): the date changes at midnight again, and "A new day starts at 03:00" is gone. My day only says when he is up.
> Read the lines about 03:00 below as history. Calendars now show their address, and an event can become a task.

## 1. My day
Rohit wakes at 9:00, works 11:00 to 23:00 on weekdays and sleeps at 2:00. Weekends are mostly at home, gaming. The app now knows this from one place.

| Setting | His value | Replaces |
|---|---|---|
| Wake, sleep | 09:00, 02:00 | quiet hours (now always sleep to wake; the switch "Quiet while I sleep" turns them off) |
| Work, work days | 11:00 to 23:00, Mon to Fri | work hours |
| Weekends | Gaming at home (other choices: Out and about, Reading) | new |
| A new day starts at | 03:00 | "Day rolls over at" |
| Bedtime reminder | 30 minutes before sleep | fixed 23:30 |

- Every time may cross midnight. Never compare clock times as plain numbers; use one tested helper.
- After the update, ask once on Today: "Is this your day?" with these values filled in, **Yes** and **Change**. Only then save them. Keep his other settings.
- Changing the day start must not lose, double or move habits already ticked, and must not break the streak. Test a change at 00:30, 02:30 and 10:00.
- Steps still count from midnight to midnight, like Samsung Health. Between 00:00 and 03:00, Today shows the steps of the day that is ending, and they must not drop to 0.
- What Ro does when nothing else is on: walk from waking to work, desk during work, games after work until sleep, asleep after that. On weekends the chosen weekend activity.
  What is really happening (focus timer, game timer, pages just logged, a live date day) still comes first.
- "Goodnight" and the wrap-up are offered from 2 hours before sleep, not from a fixed evening hour. The route on Today and the laptop rail run from wake to sleep.
- In `docs/RULES.md`: the bedtime reminder follows sleep time, and a game session is "late" (for the hidden "Night owl" badge) after sleep time instead of after 00:00. Amounts don't change. Badges already earned stay.
- Birthday reminders stay at 23:30, so he can wish at midnight.

## 2. Plans
One "Add a plan" sheet (`screens/add-plan-vice.png`), opened from +, Us and the month view.

| Kind | Choices | Scene | Lasts, if no end is given |
|---|---|---|---|
| Trip | flight, train, bus, car, ferry, two-wheeler | the vehicle | the day; with a way back, until then |
| Movie | | cinema | 3 hours |
| Show | concert, play, stand-up | show | 4 hours |
| Dinner | | dinner | 2 hours |
| Friends | | friends | 4 hours |
| Gym | can repeat weekly | gym | 90 minutes |
| Wedding | can be several days | wedding | the day |
| Comic con | can be several days | comic-con | the day |
| Date | opens the existing date day | date | as now |
| Other | | walk | 1 hour |

- Fields: what, kind, going by, start, end or way back, time, leave home at, place, with whom (me, Coony, friends or a name), calendar, bag list. Only what and when are needed; the rest sits behind "More".
- **With Coony:** the pair drawing, with Ar. Otherwise Ro alone.
- "Add or find anything" understands simple words: "flight to Goa 5 Feb 14:35", "movie tomorrow 9 pm". Plain word matching, tested, no AI.
- The existing movie night at home (together or apart) and date day keep working as they are.

**When it shows up**
| When | Today |
|---|---|
| Up to 7 days before | one quiet line, "Goa in 4 days" |
| The day before a trip | packing scene and the bag list card (`today-day-before`). Bag items tick off, sync and earn nothing |
| The day itself | the plan's scene and card come first (`today-travel-day`); tasks move below under "The rest can wait" on trips, weddings and comic con |
| Leave time | a reminder 30 minutes before "leave home at" |
| During the plan | its scene, on Today, the widgets and the laptop panel |
| Between the start and the way back | Ro walks, with a small line "In Goa until Monday" |
| Afterwards | gone, no questions |

- Order when several things are on: live date day or movie night, plan happening now, sleep, timers, then My day.
- Plans never cause guilt: habits still count, but no nudges while travelling, at a wedding or during a show. Offer the streak freeze rules as they are; don't change them.
- **Coming up** (`coming-up`): his plans and his calendar events together, by date.
- The three widgets show the plan's scene the day before and on the day.

## 3. Google Calendar, through the phone
The phone already has his Google calendars. Read and write them with Android's calendar provider (`READ_CALENDAR`, `WRITE_CALENDAR`), not Google's web API.

- **Asking:** only when he opens Calendar in Settings or first switches on "Add to Google Calendar", with one plain sentence first. If refused, everything else works, and "Add to calendar" falls back to opening the calendar app as today.
- **Reading:** `CalendarContract.Instances`, from yesterday to 60 days ahead, from the calendars he picked. All on at first but birthdays and the ones that are only on the phone (round 2, see `FEATURE-ROUND-2.md`). Skip declined and cancelled events. Mind that all-day events are stored in UTC.
- Refresh on open, on resume, when the calendar changes, and from the 15-minute worker.
- **Laptop:** the phone sends the events to a new table `calendar_events` (row-level security like the others; additive migration). Only title, start, end, all-day, place, calendar name and colour. **Never guests, notes, links or attachments.** Switching a calendar off deletes its rows. The laptop only reads them and says when the phone last sent them.
- **On the day:** events sit in the route at their time with a small calendar mark. They can't be ticked and earn nothing. A tap opens a small sheet: times, place, "Open in Calendar", "Make it a plan" and, since round 2, "Make it a task".
- **Pick a scene by itself:** simple words in the title give an event a scene ("Flight to Delhi" the plane). Can be switched off.
- **Writing:** a plan with the switch on becomes one event in the chosen calendar. Keep the event's id on the plan. Editing or deleting the plan does the same to the event. If he changes the time in Google Calendar, the plan follows. If he deletes the event there, keep the plan and quietly unlink it.
- Never write to an event the app didn't create. Never show a plan and its own event twice.
- A plan made on the laptop is added to Google Calendar by the phone the next time it syncs; the laptop says "Your phone will add it".
- Lock screen and widgets: event titles are hidden there when "Hide titles on the lock screen" is on.

## 4. Settings
One long page becomes a front page and short pages (`screens/settings*.png`). On the laptop the list stays on the left.

| Page | Holds |
|---|---|
| Account strip, always first | signed in as, last sync, sign in or out, "Sync now" |
| One yellow line | only when something needs him: permission missing, not signed in, sync failing. The most important one only |
| Look | the three worlds as pictures, sounds, cute moments, less motion |
| My day | § 1, with the bar he can drag. Every line can also be typed; the bar works with the keyboard |
| Habits and steps | targets, steps working or not, "Check now". Technical details only behind "What is wrong?". Push-ups and plank are plain text, as they can't be changed |
| Reminders and focus | how often, bedtime, trips, special days, focus and break minutes |
| Calendar | § 3 |
| This phone / This laptop | permissions, app icon, widgets, quick note / start with Windows, floating panel |
| Bottom | Back up (export, import), Report a problem, About. The sample days are in About, under "For testing"; the reset became "Start fresh" in round 2 |

- Moved out of Settings: Coony's name, notes and special days go to **Us**; Time goes to **Me**. "Add or find anything" still finds every setting by its old and new name, and old links still land in the right place.
- Each row on the front page shows its current value. No row needs two lines of explanation.
- The front page fits one phone screen without scrolling at normal text size. Each page keeps its own error boundary, and Account always works.
- No setting is lost. List every old setting and its new home in the pull request.

## 5. Drawings
`design/plans/scenes/` has all 14 scenes in three worlds, alone and `-pair`, as moving SVGs. Port them into `src/scenes/` as pure functions like the existing
rooms and worlds, reusing the app's own Ro and Ar, not by pasting 84 files into the app. Three frames each for the widgets, as for the other scenes. Respect less motion.

## 6. Done when
- [x] At 00:30 it is still "today", Ro isn't asleep before 2:00, nothing nudges between 2:00 and 9:00, and the bedtime reminder comes at 1:30.
- [x] Changing the day start loses no habit, streak or point. Steps don't drop to 0 at midnight.
- [x] A trip shows a line a week before, packing the day before, the right vehicle on the day, and is gone afterwards.
- [x] All 14 scenes look like the pictures in all three worlds, alone and with Ar.
- [ ] A plan made in the app appears in Google Calendar; a change or deletion follows; nothing appears twice. *(tested with a pretend calendar; needs the phone)*
- [ ] An event made in Google Calendar appears in the app on the phone, then on the laptop. Repeating and all-day events are on the right day. *(tested with a pretend calendar; needs the phone and the laptop)*
- [x] The app never changes an event it didn't create, and never stores guests or notes.
- [x] Without calendar permission, everything else still works.
- [x] Settings matches the pictures on phone and laptop, and every old setting is still there or listed as moved.
- [ ] All old tests pass, with new tests for My day, plan timing, word matching and calendar syncing. The app installs over the old one and keeps its data. *(tests done; installing over the old one needs the phone)*
