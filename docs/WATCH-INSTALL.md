# Putting Life Tracker on the watch

You do this **once**, from the Windows laptop. Android can't install a watch app from the phone without Google Play. After that,
new faces and pictures come to the watch through the phone app. Only a change to the watch app itself needs the laptop again, and
the pull request says so when that happens, and Settings, Watch on the phone too. **Round 3 is such a time**: the watch is a remote now, so do the steps below once more. It installs over the old one.

**You need:** a Galaxy Watch with Wear OS 6 (One UI 8 Watch), the laptop, both on the same Wi-Fi, and about five minutes.

## Steps
1. On the phone, install the newest Life Tracker over the one you have, and open it once.
2. On the laptop, download the watch zip:
   - test version: https://github.com/DARTHSTR0KE/life-tracker/releases/download/android-preview/life-tracker-watch.zip
   - after merging: https://github.com/DARTHSTR0KE/life-tracker/releases/download/android-latest/life-tracker-watch.zip

3. Right-click the zip, choose **Extract All**, and open the new folder.
4. On the watch: **Settings, About watch, Software information**. Tap **Software version** 5 times.
5. Back in Settings, at the very bottom: **Developer options**. Turn on **ADB debugging**, then open **Wireless debugging** and turn it on.
6. Tap **Pair new device**. The watch shows a code and an address like `192.168.1.20:37123`. Leave that screen open.
7. On the laptop, open **Install on watch**. If Windows warns you, choose **More info**, then **Run anyway**. Type the address, the port
   (the number after the colon) and the code.
8. It may ask for one more number: the other port, on the Wireless debugging screen itself.
9. On the watch, Life Tracker opens. If it asks, tap **Show it**, then **Allow**. Your face is there.
10. When the laptop says **Done**, turn **Wireless debugging** off again. It saves battery.

## Getting to the remote quickly
- **Tap Ro on the watch face.** That is the main way.
- Or press the top button (Home) twice. Set it on the watch: **Settings, Buttons** (the name differs a little: Buttons and gestures, or Advanced features, Customise keys), then **Double press**, then **Life Tracker**.
- Or a tile: hold the screen on any tile, **Add tiles**, **Life Tracker**.

## Does it buzz?
On the phone: Settings, Watch, **Buzz my watch now**. Each line gets a tick, or says what to do.

## If something doesn't work
| What you see | What to do |
|---|---|
| "Please unpack the zip first" | You opened it inside the zip. Use Extract All, then open it from the new folder. |
| "The code was not right" | The code is new each time. Tap Pair new device again and type the new one. |
| "The watch did not answer" | Same Wi-Fi on both, not a guest Wi-Fi. On the watch: Settings, Connections, Wi-Fi must be on. Keep its screen on. |
| "did not find each other" | Restart the watch, turn Wireless debugging off and on, start again. |
| "an older system" | The face needs Wear OS 6. Update the watch (Settings, Software update), then start again. |
| "from somewhere else" | On the watch, hold the Life Tracker icon, tap Uninstall, start again. Nothing is lost: everything is on the phone. |
| You tapped No on the watch | Hold your watch face, swipe to **Round trip** and tap it. |
| No plans on the face | Open Life Tracker on the phone. Then You, Settings, Watch: **Send to my watch**. |

You can start **Install on watch** again as often as you like. It installs over the old one.

## For whoever works on it
`android/watch-installer/` is the folder in the zip (`scripts/watch-zip.sh` packs it), `scripts/watch-test/installer.ps1` tests it on a clean
Windows with a pretend watch (`.github/workflows/watch.yml`).
