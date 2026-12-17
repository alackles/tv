#!/usr/bin/env bash
# Put Windowsill on the TV: build and install the app, then push web/.
#   ./deploy.sh             build, install, push the page
#   ./deploy.sh --web-only  just push the page (after editing web/ or config.json)
# Starts nothing, except on a fresh install, where the app must run once to
# get its files folder (it's opened, then Home is pressed). The running app notices the new page (web/STAMP) the next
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
    # Installing kills Windowsill, so the TV falls back to Google's home
    # underneath. Put Windowsill back, but only if that's what's showing.
    if adb shell dumpsys activity activities | grep -m1 topResumedActivity | grep -q 'launcherx/.home.HomeActivity'; then
        adb shell am start -n $PKG/.MainActivity >/dev/null
    fi
fi

# The app's files dir only exists once the app has run (Android makes it
# then, owned by the app). Creating it from the shell gives it the wrong owner.
if ! adb shell "[ -d $(dirname "$DEST") ]"; then
    adb shell am start -W -n $PKG/.MainActivity >/dev/null
    adb shell input keyevent KEYCODE_HOME
fi

# Push to a fresh folder, then swap it in, so the app never sees half a page.
# Folders are made with the shell's mkdir first: adb push's own mkdir also
# chowns, which Android's shared-storage layer refuses.
DIRS=$(cd web && find . -mindepth 1 -type d | sed "s|^\.|$DEST.new|" | tr '\n' ' ')
adb shell "rm -rf $DEST.new && mkdir -p $DEST.new $DIRS"
adb push -q web/. "$DEST.new/"
adb shell "rm -rf $DEST.old; [ -d $DEST ] && mv $DEST $DEST.old; mv $DEST.new $DEST && rm -rf $DEST.old && date +%s > $DEST/STAMP"
echo "pushed web/ to $ANDROID_SERIAL:$DEST"
