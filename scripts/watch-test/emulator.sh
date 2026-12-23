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
sh_ pm grant $PKG com.google.wear.permission.SET_PUSHED_WATCH_FACE_AS_ACTIVE || say "The permission could not be given"
sh_ settings put global auto_time 0; sh_ settings put global ambient_enabled 1; sh_ settings put system screen_off_timeout 600000
sh_ svc power stayon true
timeout 20 adb root; sleep 3; adb wait-for-device; say "I am $(sh_ whoami), it is $(sh_ date)"

# The clock. Which of these a watch allows depends on its build.
clock() {
  local ms; ms=$(( $(date -d "$1:05+05:30" +%s) * 1000 ))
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
  node - "$1" "$FACES" "$ROOT" > "$TMP/lt-watch.xml" <<'JS'
const { execFileSync } = require('node:child_process');
const [theme, faces, root] = process.argv.slice(2);
const plans = execFileSync('node', [`${root}/scripts/watch-test/plans.mjs`, theme], { encoding: 'utf8' });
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
home() { sh_ input keyevent KEYCODE_WAKEUP; sh_ input keyevent KEYCODE_HOME; sleep 4; }
shot() { timeout 30 adb exec-out screencap -p > "$OUT/$1.png"; say "$1: $(sh_ date '+%a %H:%M'), $(stat -c %s "$OUT/$1.png") bytes, face $(sh_ dumpsys package packages 2>/dev/null | grep -o 'watchfacepush\.[a-z]*' | sort -u | tr '\n' ' ')"; }

for theme in ${THEMES:-vice skyline firstlight}; do
  say "$theme"
  while read -r when name; do
    clock "$when" || true
    feed "$theme"
    open_app
    [ "$theme-$name" = vice-walk ] && shot app-first
    home
    shot "$theme-$name"
    if [ "$name" = work ]; then sh_ input keyevent KEYCODE_SLEEP; sleep 5; shot "$theme-down"; sh_ input keyevent KEYCODE_WAKEUP; sleep 1; fi
  done <<'T'
2026-12-22T09:40 walk
2026-12-22T14:30 work
2026-12-27T12:00 read
2026-12-23T00:40 game
2026-12-23T04:00 sleep
2026-12-24T18:10 date
2026-12-25T21:20 movie
2026-12-26T21:20 apart
T
done
adb logcat -d -s LifeTracker:V WatchFacePush:V AndroidRuntime:E | tail -80 > "$OUT/log.txt"
adb logcat -d | grep -i "watchface\|lifetracker\|complication" | tail -400 >> "$OUT/log.txt"
[ "$(find "$OUT" -name '*.png' -size +3k | wc -l)" -ge 9 ] || { say "Too few pictures"; exit 1; }
