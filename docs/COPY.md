# Words: how the app talks

Written with Rohit on 27 December 2026. It covers every word he reads. Indian English, sentence case, no long dashes, no exclamation marks, nothing that says failed, late or should have.

> **Built (Dec 2026)** in `src/theme/vocabulary.ts`, `src/content/` and `docs/messages.json`; the watch's own in `android/wear/src/main/res/values/strings.xml`. The sentence about the streak that the reminder for habits had before is gone, as in the table below.

## 1. Two kinds of words
**The app** speaks in titles, buttons, lists, settings and reminders with a time. It is the same in all three worlds, plain, and it never jokes.
**The mentor** speaks in the headings of the planner, the check-ins, "I'm stuck", closing the day, Sunday's talk, and the second line of the card for something done. Each mentor has their own voice. Never put the mentor's words on a button.

Five rules for the app's words:
1. Say the thing first. "Edit the event reel is done", not "Operation closed".
2. A button starts with what it does, and names it: "Add at 11:00 am", "Hold it for me", "Start, 10 min".
3. One action has one name everywhere. It is always "Something came up", "I'm stuck", "Start", "Done", "Undo".
4. An empty place says what belongs there and gives one way to start.
5. If the line underneath says nothing new, leave it out.

Times are said in twelve hours, in small letters with a space: "3:30 pm", "11 am" over a line of hours, "1:00 to 1:30 pm", "11:30 am to 12:15 pm" (`src/rules/clock12.ts`; on the watch `Clock12.kt`). `src/app/clock12.test.tsx` looks for any other.

## 2. The three voices

| | Dom Costa, Vice Nights | Doc Ila, Skyline | Colonel Rane, First Light |
|---|---|---|---|
| Who | Ran a pool hall for forty years | Builds things that mostly work | Retired, still up at five |
| Sounds | Relaxed, unhurried, warm | Precise, curious, quick | Dry, polite, kind underneath |
| Does | Short sentences. Contractions. One picture from the table at most | Asks what we find out. Numbers. "Good to know." | Full words, no contractions. Understatement |
| Says | "Nice and easy." | "Then my estimate was off, not you." | "That will do nicely." |
| Never | Hype, slang he would not use, "champ", "boss" | Lectures, jargon | Orders, spy talk (operation, intel, cover, dossier, debrief) |

Nobody says "great job", "you've got this", "crush it" or "let's go".

## 3. The mentor's lines
**Since round 4** the lines for a clock that starts, the end of a round, back to something, a quiet hour, a call, stuck, something came up, ten minutes off, and "the other one waits" are in `docs/mentor-lines.json`, five to ten for each moment and world. The tables below hold for what isn't in there. A new line goes into that file. What he remembers of last time ("recall") is never said when it isn't true any more.

`docs/messages.json` is new (same shape; the lines are the mentor's now, no longer Ro's). In `src/content/mentor.ts` these change; what is not listed stays.

### When a round is over: heading of the question
| Moment | Dom | Doc Ila | The Colonel |
|---|---|---|---|
| More than an hour in one go | That's {t} straight. Up you get, ten minutes. | {t} in one go. Your brain needs water. | {t} without a pause. Ten minutes off, please. |

### "I'm stuck" (`WAY_OUT` becomes per world)
| | Dom | Doc Ila | The Colonel | Under it, everywhere | Button |
|---|---|---|---|---|---|
| Too big | What's the easiest shot on the table? | Which piece can you test on its own? | What is the smallest part of it? | Ten minutes on that, nothing else. | Start, 10 min |
| Boring | Loud music, ten minutes, clear what you can. | How much fits into ten minutes? Guess first. | Dull, yes. Ten minutes at full speed, then you may stop. | Then you may stop. (not for the Colonel, he said it) | Race, 10 min |
| Not good enough | Play a bad one on purpose. Nobody's watching. | Version one is meant to be bad. Make a bad one. | Write a poor one first. Mending is easier than starting. | Only you will see it. | Make a bad one, 10 min |
| Lost the thread | Where did you last have it? | What was the last step that worked? | Where did it last make sense? | Go back there and read on. Two minutes. | Start, 2 min |

### Why something slipped (`lessonOf`, first line)
| | Dom | Doc Ila | The Colonel |
|---|---|---|---|
| Took longer | So I counted wrong, not you. | Then my estimate was off, not you. | Then I misjudged it, not you. |
| Too big, no clear start | Then we take an easier shot first. | Then we test a smaller piece first. | Then we begin with less. |
| Something came up | It happens. Did I get to hold it? | Interruptions are data too. Did I get to hold it? | These things happen. Did you leave it with me? |
| Not in the mood | Fair enough. Was the first step too big? | Was the first step too big? | That happens. Was the first step too large? |
| Forgot | Then I was too quiet. | Then my reminder didn't work, not you. | Then I ought to have spoken up. |

The second line stays as it is today: it says what the app will do about it.

### Small ones
| Moment | Dom | Doc Ila | The Colonel |
|---|---|---|---|
| After a break | Break's over when you say so. | Restart whenever you like. | At ease. Back when you are ready. |
| A part is finished | Good enough for today. The rest is tomorrow's game. | One part works. The rest tomorrow. | That part is done. The rest can wait until tomorrow. |
| Nothing asks for today | Empty table. Enjoy it. | Nothing scheduled. An experiment in doing nothing. | Nothing on the list. How civilised. |
| Two big things done | Two big ones. That's a day. | Two for two. We stop while it works. | Two done. That is a day's work. |

## 4. The app's words, before and after
| Where | Now | New |
|---|---|---|
| Card for something done, first line | Edit the event reel: operation closed. / off the board. / case closed. | **Edit the event reel, done** |
| the same, second line | +140 CR. 28 m on this. Next up: … | {mentor's line} +140 CR |
| the same | "Next up: Pack for Alibaug" while the card above says "Next: Reply to Pritika" | leave it out: the card already says what is next, and the two disagreed |
| A habit done | Push-ups done. 2 of 4 today | Push-ups, done. / 2 of 4 today. {mentor's line} |
| Add a task | Put it there | **Take it up now**, Later today, This week, Someday; with a time **Add at 11:00 am** |
| the planner | See the whole day | Done around 6:25 pm / You wanted 8:00 pm. It fits |
| the same, too much | (missing) | Move 2 to tomorrow / Then you are done around 3:55 pm |
| Another one is on | (missing) | Back to “Annual report” / You were at: the numbers on page 3 / Go on |
| "Today is full" | There is no gap left for 30 minutes | No free 30 minutes left today. When then? |
| Undo of done | (missing) | Open again. |
| No time yet, empty | Everything has its time. | Nothing left without a time. |
| Week, empty day | No clock ran | You didn't use the clock that day. |
| Time, empty | No timers yet. Start one from a task. | Nothing here yet. Press Start on a task and it counts. |
| Plans, empty | Nothing for the two of you yet | Nothing planned yet |
| Sort, empty | Anything you jot down waits here until you say where it goes. | Nothing to sort. What you jot down waits here. |
| Settings, title line | Everything can wait | leave it out |
| Start fresh | Nothing here is a punishment. A clean board can be nice. | Your books, games and special days stay. |
| Steps don't come | If steps stay still: in Health Connect, let Samsung Health write steps and let this app read them, also in the background. | Steps not moving? In Health Connect, let Samsung Health write steps and Life Tracker read them. |
| Watch, no watch | No watch with this phone right now. Once it is connected in the Galaxy Wearable app, it shows up here. | No watch near. Connect it in Galaxy Wearable and it shows up here. |
| Sign in went wrong | That didn't work. Try again in a minute. | That didn't work. Check the address, or try again in a minute. |
| Server | Couldn't reach the server. Trying again soon. | Can't reach your account right now. Your changes are safe here and go up by themselves. |
| Me, Settings | Sign in to sync your things | Sign in, so your phone, laptop and watch show the same day |

### Reminders
The app says them, not the mentor: the lock screen has room for facts only.
| | Title | Text | Buttons |
|---|---|---|---|
| Task, 10 minutes before | Call the bank in 10 minutes | First step: find the letter. 15 minutes. | Start now, Move 1 hour |
| Task, at the time | Call the bank, now | the same | Start now, Move 1 hour |
| Task whose time fell into a meeting | Call the bank, from 3:00 pm | the same | Start now, Move 1 hour |
| Three at the same minute | Call the bank, Gym and Send the deck, now | Three things at 3:00 pm. | Open the day, Got it |
| Meeting, 5 minutes before | Design review in 5 minutes | From your calendar. | I'm there |
| Held | Back to the annual report? | You were at: the numbers on page 3 | Get back in, Later |
| Call that ran over | Still on the client call? | It was meant to end at 3:00 pm. | It's over, 30 more minutes |
| A free half hour | Free until 4:00 pm | Water the plants takes 5 minutes. | Do it now, Tomorrow |
| Steps | 1,400 steps to go | A 15 minute walk does it, with time to spare before dinner. | I'm walking |
| Leave | Leave in 15 minutes | Dinner is 25 minutes away. | On my way |
| Two habits left | Two habits left | Push-ups and reading. Twelve minutes for both. | Start both, Skip today |
| New chapters, in the evening | Chapter 214 is out | The Last Ferryman. About five minutes. | Read it, Later |
| A free half hour, no small task | Free until 4:00 pm | Chapter 214 of The Last Ferryman takes about five minutes. | Read it, Not now |
| While "Only my own things" is on | Something you saved is tomorrow | Open the app to see it. | Open |

**Why the phone rings and not the watch** (first line, `src/content/watchWords.ts`): Your watch is charging. Your watch is in Theatre mode. Your watch is in Bedtime mode. Your watch is on Do not disturb. Your watch may not show notifications. Your watch is out of reach. Your watch didn't answer.

## 5. When a new sentence is needed
Write it plainly first. Read it aloud. Cut a third. If it is the mentor's, check § 2: could one of the other two have said it the same way? Then it is not theirs yet. Every new line goes into `src/content/` or `src/theme/vocabulary.ts`, never into a screen.
