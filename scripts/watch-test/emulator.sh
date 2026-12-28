#!/bin/bash
# A Wear OS 6 watch in GitHub Actions (docs/FEATURE-WATCH-FACE.md § 6): installs the watch app, gives it
# plans and faces as the phone would, sets the clock and takes pictures.
#   emulator.sh <watch app apk (debug)> <pictures folder>
# Needs a started emulator (adb) and the faces of scripts/watch-faces.mjs.
set -uo pipefail
APK=$1; OUT=$2; ROOT=$(cd "$(dirname "$0")/../.." && pwd); FACES=$ROOT/android/app/src/main/assets/watch
PKG=com.lifetracker.app; TMP=$(mktemp -d); mkdir -p "$OUT"
say() { echo "── $*"; }
sh_() { timeout 60 adb shell "$@" < /dev/null; }

say "The watch: $(sh_ getprop ro.build.fingerprint), API $(sh_ getprop ro.build.version.sdk), $(sh_ wm size)"
adb install -r "$APK" || exit 1
sh_ pm grant $PKG android.permission.POST_NOTIFICATIONS
sh_ pm grant $PKG com.google.wear.permission.SET_PUSHED_WATCH_FACE_AS_ACTIVE || say "The permission could not be given"
sh_ settings put global auto_time 0; sh_ settings put global ambient_enabled 1; sh_ settings put system screen_off_timeout 600000
sh_ settings put system time_12_24 24; sh_ dumpsys battery unplug
timeout 20 adb root; sleep 3; adb wait-for-device; say "I am $(sh_ whoami), it is $(sh_ date)"

# The clock. Which of these a watch allows depends on its build.
clock() {
  local ms; ms=$(( ($(date -d "$1:05+05:30" +%s) + WEEK * 604800) * 1000 ))
  sh_ "cmd alarm set-time $ms" > "$TMP/clock" 2>&1
  local now; now=$(( $(sh_ date +%s) * 1000 ))
  if [ $(( now > ms ? now - ms : ms - now )) -gt 90000 ]; then
    sh_ "cmd time_detector set_auto_detection_enabled false; cmd time_detector suggest_manual_time --elapsed_realtime \$(cut -d. -f1 /proc/uptime)000 --unix_epoch_time $ms" >> "$TMP/clock" 2>&1
    now=$(( $(sh_ date +%s) * 1000 ))
  fi
  if [ $(( now > ms ? now - ms : ms - now )) -gt 90000 ]; then
    sh_ "su 0 date @$((ms / 1000))" >> "$TMP/clock" 2>&1; now=$(( $(sh_ date +%s) * 1000 ))
  fi
  if [ $(( now > ms ? now - ms : ms - now )) -gt 90000 ]; then say "The clock stays at $(sh_ date): $(tr '\n' ' ' < "$TMP/clock")"; return 1; fi
}

# What the phone sends, straight into the watch app's own storage (a debug build allows it).
feed() {
  node - "$1" "$FACES" "$ROOT" "$WEEK" > "$TMP/lt-watch.xml" <<'JS'
const { execFileSync } = require('node:child_process');
const [theme, faces, root, week] = process.argv.slice(2);
const plans = execFileSync('node', [`${root}/scripts/watch-test/plans.mjs`, theme, week], { encoding: 'utf8' });
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\n/g, '&#10;');
const rows = require(`${faces}/faces.json`).faces.map((f) => `<string name="face-${f.name}">${esc(`${f.hash}\n${f.token}`)}</string>`);
console.log(`<?xml version='1.0' encoding='utf-8' standalone='yes' ?>\n<map>\n<string name="plans">${esc(plans)}</string>\n<long name="plansAt" value="${Date.now()}" />\n${rows.join('\n')}\n</map>`);
JS
  sh_ am force-stop $PKG
  adb push -q "$TMP/lt-watch.xml" /data/local/tmp/ ; sh_ mkdir -p /data/local/tmp/faces; adb push -q "$FACES"/*.apk /data/local/tmp/faces/
  sh_ "chmod -R a+rX /data/local/tmp/faces /data/local/tmp/lt-watch.xml; run-as $PKG sh -c 'mkdir -p shared_prefs files/faces; cp /data/local/tmp/lt-watch.xml shared_prefs/lt-watch.xml; cp /data/local/tmp/faces/$1*.apk files/faces/'" || say "The plans could not be given"
}
# Opening the watch app puts the right face on.
open_app() { sh_ am start -W -n $PKG/.wear.MainActivity > /dev/null; sleep "${1:-6}"; }
# On the face itself, Home opens the list of apps.
home() { sh_ input keyevent KEYCODE_WAKEUP; sh_ dumpsys window | grep mCurrentFocus | grep -q "$PKG" && sh_ input keyevent KEYCODE_HOME; sleep 4; }
shot() { timeout 30 adb exec-out screencap -p > "$OUT/$1.png"; say "$1: $(sh_ date +%a_%H:%M), $(stat -c %s "$OUT/$1.png") bytes, face $(sh_ dumpsys package packages 2>/dev/null | grep -o 'watchfacepush\.[a-z]*' | sort -u | tr '\n' ' ')"; }

# The remote (docs/FEATURE-WATCH-INPUT.md): a tap on Ro, the bezel, its buttons (measured on a screen of 450, asked for by share of the real one).
SIDE=$(sh_ wm size | grep -o '[0-9]*x' | tail -1 | tr -d x); SIDE=${SIDE:-450}
at() { sh_ input tap $(($1 * SIDE / 450)) $(($2 * SIDE / 450)); sleep "${3:-2}"; }
front() { sh_ dumpsys window | grep mCurrentFocus | grep -q "$1"; }
bezel() { local i; for i in $(seq "$1"); do sh_ input rotaryencoder scroll --axis SCROLL,"$2" > /dev/null 2>&1; done; sleep 2; }
said() { sh_ "run-as $PKG cat shared_prefs/lt-remote.xml" | grep -o '&quot;a\\*&quot;:\\*&quot;[a-z]*\|"a\\*":\\*"[a-z]*' | grep -o '[a-z]*$' | tr '\n' ' '; }
remote() {
  at 227 300 4
  if front RemoteActivity; then say "$1: a tap on Ro opens the remote"; else say "A TAP ON RO DID NOT OPEN THE REMOTE: $(sh_ dumpsys window | grep mCurrentFocus)"; WRONG=1; open_app 4; fi
  shot "$1-remote"
  [ "$1" = vice ] || { home; return; }
  bezel 1 -1; shot "$1-remote-bezel"
  sh_ input swipe $((225 * SIDE / 450)) $((300 * SIDE / 450)) $((225 * SIDE / 450)) $((180 * SIDE / 450)) 400; sleep 2; shot "$1-remote-finger"
  # From the tile: a game, straight away.
  sh_ am start -W -n $PKG/.wear.RemoteActivity --es go game > /dev/null; sleep 3; shot "$1-remote-game"
  sh_ input keyevent KEYCODE_SLEEP; sleep 6; shot "$1-remote-down"; sh_ input keyevent KEYCODE_WAKEUP; sleep 2
  home; shot "$1-remote-face"
  sh_ am start -W -n $PKG/.wear.RemoteActivity > /dev/null; sleep 3; at 281 369 2; shot "$1-remote-stopped"; at 281 369 2
  say "It said: $(said)"
  sh_ am broadcast -a com.google.android.wearable.app.DEBUG_SURFACE --es operation add-tile --ecn component $PKG/.wear.RemoteTile > /dev/null; sleep 6
  sh_ am broadcast -a com.google.android.wearable.app.DEBUG_SYSUI --es operation show-tile --ei index 0 > /dev/null; sleep 5; shot "$1-tile"
  home
}

# A reminder with the app closed (docs/FEATURE-ROUND-4.md § 12): nobody opens anything, the alarm alone has to wake it, buzz and tell the phone.
rings() {
  clock 2026-12-22T09:28 || true
  sleep 4; feed "$1"
  # Opened once, as after an update, then closed: what is left is the alarm.
  open_app 6; home; sh_ input keyevent KEYCODE_SLEEP
  sh_ cmd alarm set-time $(( ($(date -d "2026-12-22T09:29:30+05:30" +%s) + WEEK * 604800) * 1000 )) > /dev/null 2>&1; sleep 6
  sh_ am kill $PKG; sleep 2
  say "Closed: $(sh_ pidof $PKG || echo 'it does not run'), $(sh_ date +%H:%M:%S), alarms: $(sh_ dumpsys alarm | grep -c "wear.AskReceiver")"
  sleep 34
  local told; told=$(sh_ "run-as $PKG cat shared_prefs/lt-remote.xml" | grep -o 'rang:task:bank:now\|silent:task:bank:now:[a-z]*' | head -1)
  sh_ dumpsys vibrator_manager 2>/dev/null | grep "$PKG" | tail -2 | cut -c1-260
  shot "$1-rang"
  if [ "$told" = rang:task:bank:now ]; then say "The reminder rang with the app closed: $told"; else say "THE REMINDER DID NOT RING WITH THE APP CLOSED: ${told:-nothing}"; WRONG=1; fi
  sh_ input keyevent KEYCODE_WAKEUP
}

# Each theme a week later: the clock of a watch does not go back.
WEEK=-1
adb logcat -G 16M
# The face that is on the watch, without waiting for it longer than it takes to try again after a change that got stuck.
face_is() {
  local i; for i in $(seq 32); do
    sh_ dumpsys package packages 2>/dev/null | grep -q "Package \[$PKG.watchfacepush.$1\]" && { [ "$i" -gt 2 ] && say "$1 took $((i * 6)) s"; return 0; }
    sleep 6
  done
  say "WRONG FACE: $1 is not on the watch"; WRONG=1
}

WRONG=0
for theme in ${THEMES:-vice skyline firstlight}; do
  WEEK=$((WEEK + 1))
  say "$theme"
  [ "$theme" = vice ] && rings "$theme"
  # The plans go over once. From then on only the clock moves, and the watch does the rest, as on his wrist.
  clock 2026-12-22T09:40 || true
  sleep 8; feed "$theme"; open_app 12
  [ "$theme" = vice ] && shot app-first
  home
  while read -r when name; do
    # He is out on Thursday from 17:00. Nobody touches the watch, and nothing but the time changes.
    if [ "$name" = date ]; then clock "${when%T*}T16:59" || true; face_is "$theme"; sleep 60; face_is "${theme}special"; say "$theme: the face for two came by itself, $(sh_ date +%H:%M:%S)"; fi
    clock "$when" || true
    sleep 9; case $name in date|movie|apart) face_is "${theme}special"; sleep 5;; *) face_is "$theme";; esac; home
    shot "$theme-$name"
    if [ "$name" = work ]; then
      sh_ input tap 227 172; sleep 3; shot "$theme-tapped"; home
      remote "$theme"
      sh_ input keyevent KEYCODE_SLEEP; sleep 5; shot "$theme-down-at-once"; sleep 62; shot "$theme-down"; sh_ input keyevent KEYCODE_WAKEUP; sleep 1
    fi
  done <<'T'
2026-12-22T09:40 coffee
2026-12-22T14:30 work
2026-12-22T19:20 work-night
2026-12-23T00:40 game
2026-12-23T04:00 sleep
2026-12-24T18:10 date
2026-12-25T21:20 movie
2026-12-26T21:20 apart
2026-12-27T12:00 clock-read
T
done
adb logcat -d > "$TMP/all.txt"; gzip -c "$TMP/all.txt" > "$OUT/log.gz"
grep -q "OpenOnPhone" "$TMP/all.txt" && say "A tap on the plan goes to the phone"  || say "The tap on the plan did nothing"
grep "LifeTracker\|AndroidRuntime" "$TMP/all.txt" | tail -200 > "$OUT/log.txt"
[ "$(find "$OUT" -name '*.png' -size +3k | wc -l)" -ge 9 ] || { say "Too few pictures"; exit 1; }
if grep -q "AndroidRuntime: Process: $PKG," "$TMP/all.txt"; then say "The watch app stopped by itself:"; grep -A1 "AndroidRuntime: Process: $PKG," "$TMP/all.txt" | cut -c1-300 | tail -8; exit 1; fi
[ "$WRONG" = 0 ] || { say "A face did not come on, or the reminder did not ring"; exit 1; }
"$ROOT/scripts/watch-test/which-picture.sh" "$OUT" || { say "The face shows another picture than the phone said"; exit 1; }
say "All well"
