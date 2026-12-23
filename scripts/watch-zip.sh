#!/bin/bash
# Packs what the laptop needs to put the watch app on the watch (docs/WATCH-INSTALL.md).
#   scripts/watch-zip.sh <watch app apk> <zip>
set -euo pipefail
apk=$(realpath "$1"); zip=$(realpath -m "$2"); root=$(dirname "$(realpath "$0")")/..
dir=$(mktemp -d); trap 'rm -rf "$dir"' EXIT
cp -r "$root/android/watch-installer/." "$dir/"
cp "$apk" "$dir/files/life-tracker-watch.apk"
for theme in vice skyline firstlight; do cp "$root/android/watch-faces/$theme.apk" "$dir/files/face-$theme.apk"; done
# Notepad and cmd want Windows line ends.
sed -i 's/\r*$/\r/' "$dir"/*.cmd "$dir"/*.txt "$dir"/files/*.ps1
rm -f "$zip"; (cd "$dir" && zip -qr "$zip" .)
echo "$zip: $(du -h "$zip" | cut -f1)"
