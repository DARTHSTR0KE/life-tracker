#!/bin/bash
# Which picture is on the face? Looks for the one of art/watch/now that is most like each photo of the
# emulator, and says so when it isn't the one the phone had sent (plans.mjs).
#   which-picture.sh <pictures folder>
set -uo pipefail
IN=$1; NOW=$(cd "$(dirname "$0")/../.." && pwd)/art/watch/now; TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
command -v convert > /dev/null || sudo apt-get install -y -q imagemagick > /dev/null
# The part under the words, where he is, made small: letters and what moves count for little.
small() { convert "$1" -background black -flatten -resize 450x450! -crop 290x190+80+190 +repage -resize 58x38! -depth 8 "$2"; }

BAD=0; SEEN=0
for theme in vice skyline firstlight; do
  ls "$IN/$theme"-*.png > /dev/null 2>&1 || continue
  for p in $(ls "$NOW" | grep -E "^$theme-[a-z0-9_]+-(day|night)\.webp$"); do small "$NOW/$p" "$TMP/$p.png"; done
  while read -r photo wanted; do
    [ -f "$IN/$theme-$photo.png" ] || continue
    small "$IN/$theme-$photo.png" "$TMP/photo.png"
    found=$(for p in "$TMP/$theme"-*.webp.png; do
      echo "$(compare -metric RMSE "$TMP/photo.png" "$p" null: 2>&1 | sed 's/ .*//') $(basename "$p" .webp.png)"
    done | sort -g | head -1 | cut -d' ' -f2)
    SEEN=$((SEEN + 1))
    if [ "$found" = "$theme-$wanted" ]; then echo "── $theme-$photo shows $found"; else echo "── WRONG PICTURE: $theme-$photo shows $found, not $wanted"; BAD=$((BAD + 1)); fi
  done <<'T'
coffee coffee-day
work work-day
remote-face game-day
work-night work-night
game game-night
sleep sleep-night
date date-night
movie movie-night
apart apart-night
clock-read read-day
T
  rm -f "$TMP/$theme"-*
done
echo "── $((SEEN - BAD)) of $SEEN pictures are right"
[ "$BAD" = 0 ] && [ "$SEEN" -gt 0 ]
