# Watch face: Round trip (Phase 10)

> Updated 22 Dec 2026, evening: the hours follow "My day" from Phase 9 (awake 9:00 to 2:00). The pictures in `design/watch/reference/` still show the car
> and dots on the old 7:00 to 23:00 road. Take the look from them and the angles and hours from this page. Built together with Phase 9.

A face for Rohit's **Galaxy Watch6 Classic** (round, Wear OS 6, One UI 8 Watch). The road round the edge is his day, the car is
now, and inside it Ro does what fits the hour. Look: `design/watch/` (start with its `README.md`). Personal use only: nothing goes
to Google Play, nothing costs money, no AI, and no change to points, XP or streaks (`docs/RULES.md`).

> Phase 12 drew it again (`design/new-look/watch/README.md`): the picture fills the circle, the road became a ring in each world's own way, and the watch can ask three things. Angles, dots, hours and how it gets to the watch are as here. The old drawings are in `design/history/watch/`.

> **Round 3 (`FEATURE-ROUND-3.md` § 11) wins over § 2 and everything here about twelve faces and swapping them:** the face shows the phone's picture in the phone's light, there are two faces for each world with the same pictures, and a tap on Ro opens the remote. The ring, its hours, the dots and the way to the watch are as here.

> Round 2 (`FEATURE-ROUND-2.md` § 2) added calendar events, how many tasks are left, and the battery with the wrist down.

## 1. What it shows
| Part | Behaviour |
|---|---|
| Road | 09:00 at the lower left (sun) to 02:00 at the lower right (moon): 300 degrees, clockwise. From 02:00 to 09:00 the car is parked at the end, lights off. |
| Car | Now. Moves with the minutes. Vice Nights: turquoise car. Skyline: train. First Light: silver car. |
| Green line | The part of the day that has passed. It says nothing about what got done. |
| Dots | Today's timed plans, tasks and calendar events (not the all-day ones). **Done: green. Next: large, with a hole. Later: small white. Passed and not done: small, muted, never red.** |
| Date, time, next plan | "Tue 22 Dec", "10:24", "Lunch, 13:00". Nothing with a time any more but tasks open: "4 to do". Nothing left: "All done". Nothing at all: "Free day". From 02:00: "Goodnight". |
| How many left | With a plan on the line, "4 left" small under it: today's open tasks, without the ones from before. Not on the date day and movie faces. |
| Steps | Bottom, between sun and moon. From the watch itself. |
| Ro | See § 2. |
| Wrist down | Black. Thin dashed road, one dot for now, dots still to come, time, next plan, and the watch's battery at the bottom, small. No Ro, no steps. At most 15% of the screen lit. |

12 or 24 hour time follows the watch.

## 2. What Ro does
| Time | Weekday | Saturday and Sunday |
|---|---|---|
| 09:00 to 11:00 | walk | walk |
| 11:00 to 23:00 | work | read until 13:00, then game |
| 23:00 to 02:00 | game | game |
| 02:00 to 09:00 | sleep | sleep |

- **Date day** (from the plan's start until it ends, the same times the Date day widget uses): `date`, both of them.
- **Movie night:** `movie` when together, `apart` when apart.
- Keep these hours as named constants in one place.
- Each scene plays when the wrist comes up (3 loops, about 9 seconds), then rests on its first frame. A tap on Ro plays it again.
  Nothing animates with the wrist down.
- A tap on the next plan opens the app on the phone at that task, if this can be done simply. Otherwise leave it out and say so.

## 3. Geometry (450 × 450 units, centre 225,225; the pictures are made for 480 px)
Angles are clock angles: 0 at the top, clockwise. `angle(hour) = 210 + (clamp(h, 9, 26) - 9) / 17 * 300`, where `h` is the hour, plus 24 from 00:00 to 02:00.

| Part | Place |
|---|---|
| Scene | square 53,53 to 397,397. It sits **under** the ring picture, which covers its corners |
| Ring picture | full screen, transparent hole of radius 172 |
| Passed line | circle of radius 200, from 217 degrees to the car (at most 490), 7 wide, #5CE0A4, round ends |
| Dots, on radius 200 | normal: radius 8 with a 3-unit rim in the road colour. Next: radius 12, 3-unit rim, hole of radius 5 |
| Car | centre on radius 200 at `angle(now)`, turned by that angle + 90. In the 96 × 144 picture the centre is at 48,96 |
| Parked car | at 490 degrees (which is 130), turned by 220 |
| Date | centre 225, baseline 90, Inter 600, 23 |
| Time | centre 225. Vice: Anton 84, baseline 178. Skyline: Saira 700, 77, baseline 174. First Light: Rajdhani 700, 98, baseline 174 |
| Next plan | centre 225, baseline 209, Inter 600, 24, one line, cut with "…" at 190 units |
| How many left | the plan moves up to baseline 206; "4 left" centre 225, baseline 225, Inter 600, 17, white |
| Steps | shoe at 190,420 and number centred on 243, baseline 429, Inter 600, 24 |
| Wrist down | time centre 225, baseline 238 (Vice 116, Skyline 93, First Light 118, #CFC9DE), next plan baseline 288, 25, #8F88A6. Battery: outline at 183,415 (20 × 12) and percentage centred on 239, baseline 429, 21, #7A7391 |

| Colour | Vice Nights | Skyline | First Light |
|---|---|---|---|
| road | #2A1A4E | #0B2C3B | #221A14 |
| dashes and rims | #FFC98A | #3FB9D6 | #E7A85A |
| date and next dot | #FFC23D | #FF8C93 | #FFF1DC |
| wrist-down dashes | #FF6FA8 | #45D7F5 | #F0B45F |

## 4. How to build it
Check each API in its current docs before using it. Facts below were checked on 22 Dec 2026.

**Three pieces, all inside `android/`:**
1. **`:wear`**, a small native Kotlin watch app. Same `applicationId` (`com.lifetracker.app`) and the **same release key** as the
   phone app, because the Data Layer only connects apps whose package name and signature match. minSdk 36, `uses-feature android.hardware.type.watch`.
2. **Watch faces** in Watch Face Format (XML, version 4, `hasCode="false"`, minSdk 33 or higher). One APK each. Package names must be
   `com.lifetracker.app.watchfacepush.<name>`.
3. **Phone side** in `:app`: sends today's plans and the right face to the watch.

**Faces.** Complication data can't switch an animated scene, so special days are separate faces: for each theme `<theme>`,
`<theme>date`, `<theme>movie` and `<theme>apart` (12 in all, generated from one template by a script, not written by hand).
The everyday face picks its scene from the hour and the day of the week with conditions in the XML.
- Sign all faces with **one separate key** (`android/keystore/watchface.jks`, made once in this phase, committed like the first one, its own
  password in `android.yml`, described in `docs/ANDROID-KEYSTORE.md`). Google requires it to differ from the app's key.
  **Never touch `android/keystore/release.jks`.**
- In CI: build the faces, run Google's `validator-push-cli` on each with package `com.lifetracker.app`, and put the APKs and
  their tokens in the phone app's assets. A face that fails validation fails the build.
- Memory limits: 100 MB in use, 10 MB with the wrist down. Run Google's memory check in CI. If a face is over, use fewer frames before smaller pictures.

**Getting a face onto the watch** (Watch Face Push, Wear OS 6):
- The phone sends the one face it needs, with its token, over `ChannelClient`. The watch app adds or updates it. One slot only, so
  a change of theme or a special day **replaces** the face. Send again only when the face really changed.
- The watch app also ships the everyday Vice Nights face as its default, so there is a face before the phone has spoken.
- Permissions: `PUSH_WATCH_FACES`, and `SET_PUSHED_WATCH_FACE_AS_ACTIVE`, which can be asked for and used **only once**. Explain it on
  the watch in one plain sentence first. If it is refused, show how to pick the face by hand (hold the watch face, choose Round trip).
- Special days: the phone sends the list of coming changes in advance (as `AppIconPlan` already does for icons) and the faces they
  need, so the watch can switch on time while the phone app is closed. Keep at most two faces waiting on the watch.

**Plans on the face.** The snapshot in `src/rules/widgets.ts` carries tasks without all their times. Add a small `watch` part to it, built by a pure, tested
function in `src/rules/`: for today and tomorrow, each timed plan's id, title, start and whether it is done, plus the words for the empty
states. The phone puts it in a `DataItem` whenever the snapshot is saved and from the 15-minute worker. The watch keeps the last one and
never shows the old day's plans once a new day has started (when he sleeps, 02:00). The part also has `counts` (the open tasks of each date, from its
midnight) and `say` (the words with {n}). The worker reads the calendar by itself and puts the events in (`WidgetModel.withEvents`). Two complication sources in `:wear` feed the face:
1. **Next plan**, `SHORT_TEXT` or `LONG_TEXT`, with a timeline so it moves on by itself when a plan starts.
2. **Dots**, one transparent full-size picture (`SMALL_IMAGE` with an ambient version, or `PHOTO_IMAGE`) drawn by the watch app,
   sent as compressed PNG data. It must not catch taps meant for Ro. If a picture turns out not to work well, use up to six
   `RANGED_VALUE` slots turned to the right angle. A face can have eight slots at most.

Both are the face's default sources and not customisable. List the twelve faces in the sources' `SAFE_WATCH_FACES`, so the watch
doesn't ask for permission.

**Fallback.** If the push doesn't work on this watch, the same face APKs must also install directly from the laptop and appear in the watch's own
list. Then only the automatic change of theme is lost. The installer below offers this.

**Phone settings.** Me, Settings, new group **Watch**: whether a watch and the watch app are found, which face is on it, when plans were last
sent, and one button, "Send to my watch". Hidden on the laptop. If no watch is found, one plain line and no error.

## 5. Installing it the first time (Rohit is not technical)
Android can't install a watch app from the phone without Google Play, so the first install is from the Windows laptop over Wi-Fi.
- CI publishes `life-tracker-watch.zip` next to the phone APK in the same release. Inside: `Install on watch.cmd`, the watch APK, the everyday faces, and a short
  `Read me.txt` with the same steps.
- The script asks for the address, port and code shown on the watch, one at a time in plain words, downloads Google's platform-tools (adb) from
  Google if missing, pairs, connects and installs. Every error says what to do next. It ends with "Done. You can turn Wireless debugging off now."
- Reinstalling must keep working over the old version. After the first time, new faces and pictures arrive through the phone app.
  Only a change to the watch app itself needs the laptop again; say so in the pull request when that happens.
- Write the steps in `docs/WATCH-INSTALL.md`: turn on Developer options (Settings, About watch, Software information, tap Software version 5 times), then ADB
  debugging and Wireless debugging, same Wi-Fi as the laptop, "Pair new device", run the script.

## 6. Testing without a watch
- Unit tests: road angles, scene by hour and weekday, dot states, 00:00 to 03:00, special-day changes, snapshot parsing.
- Validator and memory check in CI for all twelve faces.
- Try a Wear OS 6 emulator in GitHub Actions: install, set the clock and take pictures of each theme at 09:40, 14:30 (weekday),
  12:00 (Sunday), 00:40, 04:00, a date day, a movie night and wrist down. Compare them with `design/watch/reference/` and put them on the screenshots branch. If the
  emulator can't be made to work after a fair try, say so plainly; don't claim the look was checked.
- Measure the lit part of each wrist-down picture. Over 15% fails.

## 7. Done when
- [x] The face looks like `design/watch/reference/` in all three themes and all eight scenes. *(compared on a real Wear OS 6 system in an emulator)*
- [x] The car, line and dots are at the right angle at any minute, and nothing on the road or in the words is red or guilty.
- [ ] Changing the theme on the phone changes the watch face, with no taps on the watch. *(the watch side works on the emulator; from phone to watch needs the watch)*
- [ ] A date day and a movie night switch by themselves, start and end, with the phone app closed. *(on the emulator the date face came by itself five seconds after 17:00; needs the watch)*
- [ ] Plans added, moved or ticked on the phone or laptop reach the watch within about 15 minutes, at once when the phone app is open. *(needs the watch)*
- [x] Between 00:00 and 02:00 the car keeps moving on the same road; once he sleeps nothing is left from the day before.
- [ ] Phone away or off: time, steps, Ro and the last plans for today still work. *(needs the watch)*
- [x] Wrist down: 15% or less lit, no movement. *(measured on the drawn faces with the battery: 12.0%, 7.7% and 8.6%)*
- [ ] The laptop installer works from a clean Windows, and the phone app still installs over the old one with its data. *(tested on a clean Windows with a pretend watch; needs the laptop, the watch and the phone)*
- [x] All old tests pass. No change to points, streaks, widgets or icons.
