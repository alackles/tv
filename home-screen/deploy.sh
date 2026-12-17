#!/usr/bin/env bash
# Put Windowsill on the TV: build and install the app, then push web/.
#   ./deploy.sh             build, install, push the page
#   ./deploy.sh --web-only  just push the page (after editing web/ or config.json)
# Starts nothing. The running app notices the new page (web/STAMP) the next
# time it comes to the front, and reloads.
set -euo pipefail
cd "$(dirname "$0")"

PKG=com.alackles.windowsill
DEST=/sdcard/Android/data/$PKG/files/web

if [ -z "${ANDROID_SERIAL:-}" ]; then
    ANDROID_SERIAL=$(adb devices | awk 'NR>1 && $2=="device" {print $1; exit}')
    export ANDROID_SERIAL
fi
[ -n "$ANDROID_SERIAL" ] || { echo "The TV isn't connected (adb devices lists nothing)." >&2; exit 1; }

if [ "${1:-}" != "--web-only" ]; then
    app/build.sh
    adb install -r app/build/windowsill.apk
fi

# Push to a fresh folder, then swap it in, so the app never sees half a page.
adb shell "mkdir -p $(dirname "$DEST") && rm -rf $DEST.new"
adb push -q web "$DEST.new"
adb shell "rm -rf $DEST.old; [ -d $DEST ] && mv $DEST $DEST.old; mv $DEST.new $DEST && rm -rf $DEST.old && date +%s > $DEST/STAMP"
echo "pushed web/ to $ANDROID_SERIAL:$DEST"
