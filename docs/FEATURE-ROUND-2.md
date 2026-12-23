# Round 2: fixes and changes after Rohit's testing (Phase 11)

> 24 Dec 2026. From his test of pull request #13 on his own phone, laptop and Galaxy Watch6 Classic. Where this page differs from
> `FEATURE-PLANS-CALENDAR-SETTINGS.md`, `FEATURE-WATCH-FACE.md`, `RULES.md` or `SPEC.md`, this page wins. Update those files too.

Tested and fine, keep it that way: steps, task and dot on the watch, green dot, theme change to the watch, movie night face, phone away, trip and
dinner scenes, widgets, calendar both ways, laptop, icons, theme sync. Amounts of points, XP and streak rewards do not change anywhere here.

## 1. The date changes at midnight
The app's date is the calendar date, like his phone. "My day" (9:00 to 2:00) only says when he is up.
What went wrong: at 00:43 on Thu 24 Dec he added a task for 00:50 and it was saved for Wed 23, while his phone said the 24th.

- 00:30 on the 24th is the 24th everywhere, shown and saved: Today, date pickers, "Today" and "Tomorrow", tasks, plans, special days, calendar
  events, reading, steps, points, widgets, watch, panel, laptop.
- Remove the row "A new day starts at" and that line in "Is this your day?". New devices start at 0. Keep `rolloverPast`, so nothing already done moves.
  His own settings were changed online on 24 Dec to `rolloverMin: 0`, with the 3:00 start kept as past until 24 Dec 03:00. Do not undo that.
- These follow his hours and not the date: Ro is up until 2:00, quiet time, the bedtime reminder at 1:30, late gaming sessions, the watch road from
  9:00 to 2:00, and no "Goodnight" before 2:00.
- **Evening:** things planned between midnight and his sleep time show at the end of Today under "After midnight", with their date. On the watch they are
  already dots on the last part of the road, and the next one can be the next plan.
- **After midnight, until he sleeps:** Today shows the new date. The list for the new day is there as usual, and yesterday's open tasks are in "From before" (§ 5).
  The watch and widgets show the new date too.
- **Habits, "Count for yesterday":** between midnight and his sleep time, Push-ups, Plank and Pages have a small choice, "Count for yesterday" (off each night until he
  taps it, and it is for that tick only). Steps have none: they always go by the calendar date. A tick for yesterday gives yesterday's points and counts for
  yesterday's streak, exactly as if ticked before midnight. So a day is settled (full, freeze used, streak lost) at his sleep time and not at midnight, and nothing says that
  a streak is lost before that. Undo works the same. The same on the laptop and the panel. Widgets show the new date, so a tick in a widget counts for that date.
  Without "My day", settle at midnight.

Test: every minute between 23:55 and 02:05, both sides; ticking for yesterday from two devices; a phone that was off over midnight; a day is settled once.

## 2. The watch
- **Never "Free day" while something is open.** In this order: the next thing with a time ("Lunch, 13:00"); else "4 to do" (open tasks of today); else
  "All done" when something was done; else "Free day".
- **How many are left is always visible.** With a next thing, the number of open tasks of today also shows, small, close to the plan line ("4 left"). Find the
  place that keeps the face calm and the drawing's layout, in all three themes. Not on date days and movie nights.
- **Calendar events** from the calendars he shows in the app are on the watch like plans: as the next thing and as dots. Green when over. "Hide titles on the lock screen"
  makes them "Busy". The app's own plans are there once. No guests, no notes. All-day events have no dot and are not the next thing.
- Read the calendar in the phone's 15-minute job too, so a new meeting reaches the watch without opening the app.
- **Wrist down:** show the watch's battery percentage, small and dim, with the time and the next plan. From the face itself (`[BATTERY_PERCENT]`), in all twelve faces.
  Stay at or under 15% lit pixels and 10 MB.
- Untimed tasks have no dot, because they have no place on the road.
- Try to do this without a change to the watch app, because that needs his laptop. If it is needed, do it once and well, and say so clearly.

## 3. Adding a task asks when
Today the time field is at the bottom of New task and easy to miss: none of his tasks had a time.
- Right after the title and Work or Personal: **"When will you pick it up?"** Day: Today, Tomorrow, Pick a day, Not sure yet. Then the time as chips from his hours, each with
  its clock time (Morning, Afternoon, Evening, Late) and "Pick a time". The first free gap is suggested. He has to answer, and "Not sure yet" is one tap.
- It is a plan and not a promise: when the time passes nothing looks late. It sets `plan_day` and `plan_time`, so it is on the route and the watch.
- "Has to be done by" (`due_date`) is a separate field further down, empty at first. Now the sheet writes the same day in both.
- The same question when sorting a quick note, in Quick add when no time was typed (one line, can be skipped), and in "Make it a task" (§ 6), already filled in.
- Changing it later: tap the time on a task. Short, not a form.

## 4. Seven tasks per box
`RULES.tasks.capPerBox` is 7 (was 5), per box and per list. Everything that shows a box has room for 7: board, picker, panel, widgets, laptop. Update the texts and `RULES.md`.

## 5. Leftovers don't count today
A leftover is an open task whose day is before today: `plan_day`, else `due_date`, else, for a task without either that sits in Today, the day it was added.
- Not in today's numbers: "left" and minutes on Today, laptop, panel, widgets, the watch, the reminder's main number, and not in the 7 per box.
- They are in a quiet group under today's list, **"From before"**, with their own number. Never red, never "overdue". Closed when there are more than 3.
- On each: "Today" (it is planned for today and counts), "Pick a day", "Someday". And for all at once: "Bring all to today" and "Move all to Someday".
- Finishing one gives its normal points. Moving a leftover into a full box asks the usual question.
- The bonus for a clear Work or Personal list stays as it is: older tasks still have to be done for it.

## 6. A calendar event becomes a task
In the sheet of an event (phone and laptop, from Today, Coming up and the month) there is "Make it a plan". Add **"Make it a task"**. For a work account it is the main button.
- It opens New task, filled in: title, Work or Personal, day, time, rough time from the event's length. He picks the box.
- From then on it is there once, as the task. Link it with an additive column. The event in Google never changes.
- Event moved in Google: the open task moves too, unless he changed its time himself. Event deleted: the task stays. Task deleted: the event is back.
- Repeating events: only the one he tapped. Never automatic.

## 7. The evening reminder
At **21:30**, one notification with what is still open today. In Reminders and focus: a switch and the time, on at first.
- "Still open today: 4 tasks" and the first names, open habits, and at the end "and 3 from before". Friendly, never guilty. New lines in `messages.json` for each theme.
- Nothing open: no notification. Not on a date day, during a film, a show or on the way.
- It does not count in the daily nudge limit, and no other nudge comes within 90 minutes of it. The bedtime reminder stays.
- The words are right at 21:30 also when the app is closed and things were ticked in a widget: build them when it fires.
- A tap opens the list, where each has "Do it now", "Tomorrow", "Pick a day". On the laptop it works like the other nudges there.

## 8. Which calendar is which
On his phone the list said "Personal", "Personal 2", "Personal 3", "Personal 4", because every Gmail address became "Personal".
- Each row has the calendar's own name, and its e-mail address below. If the name is the address, only the address. The same in "New plans go to", in the event's sheet and on the laptop.
- "Holidays in India" is there once. He has it from three accounts with different owner ids (`en.indian#holiday@…`, `en-in.indian#…`, `en-gb.indian#…`): compare the region.
- Calendars that exist only on the phone (Device calendar, My calendar, Samsung Calendar, Contacts' important dates) are in a closed group, "Other calendars on this phone", off at first.
- What he has switched on and picked must stay that way: keep the keys, or carry the choice over.
- The addresses may go to his own account online, so that the laptop can show them. Nowhere else, and not in "Report a problem".

## 9. Start fresh
In Settings, About: **"Start fresh"**. The present "Reset local data" only clears the device, and the sync brings everything back. Replace it.
- It clears everything he did, on all his devices and online: tasks, steps, notes, plans, points, XP, streaks, badges, secrets, treats bought, focus and game time, habits and reading.
- It keeps, each with a switch he can turn on to clear it too: settings and his hours, special days and what he noted about his partner, books and games on the shelf (with their progress cleared), his own treats.
- One page says plainly what goes and what stays. A backup file is saved first, and without it nothing is cleared. Then he types FRESH and taps the button. No undo except that file, which "Restore" can read.
- It never touches Google Calendar. Plans that the app put there stay there, and the page says so.
- Another device that was off must not bring old things back: keep a "fresh since" moment in the account, and drop or refuse anything older on every device, also from an old backup of the queue.
- Steps start again from today's number. No points for steps of the past.
- **Never run this on his account.** Test it only with pretend data and the fake server.

## 10. Small things
- A cute moment ("Selfie time") may not play while a plan, a date or a trip owns the scene. Two tests in `src/app/plans/plans.test.tsx` fail on days when one plays: that is this bug. Test with a fixed clock.
- Laptop, Vice Nights, the wide scene repeats the egg tower, flamingos and alligator. Each once.

## Done when
- [x] A task added at 00:43 for 00:50 is saved and shown for the date on his phone. Nothing done before moved.
- [x] Push-ups at 00:30 with "Count for yesterday" keep yesterday's streak, once. A day is settled at his sleep time.
- [ ] The watch shows meetings, "4 to do" and "4 left", and never "Free day" while something is open. Battery with the wrist down. *(built and tested in the code and on the drawn faces; needs the watch)*
- [x] New task asks when, near the top. Seven per box. Leftovers are apart and not counted.
- [x] A meeting becomes a task in two taps, is there once, and Google is unchanged. *(with pretend events)*
- [ ] 21:30 lists what is open, is right with the app closed, and is silent when there is nothing. *(the words and the times are tested; needs the phone)*
- [ ] Every calendar shows its address, holidays once, and his choices are kept. *(tested with calendars like his; needs the phone)*
- [x] Start fresh clears all devices in the tests, also one that was off, and saves a backup first.
- [ ] All tests pass on any date and at any time of day. The new version installs over the old one with its data. *(the tests pass at 00:30, 02:30, 11:41 with a cute moment, 13:30, 21:30 and 23:50, on six dates; installing over needs the phone)*
