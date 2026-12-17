#!/usr/bin/env bash
# Build Windowsill's APK with the SDK's own tools, no Gradle:
#   aapt2 (resources + manifest) → javac → d8 (to Dalvik bytecode) → zipalign → apksigner.
# Output: build/windowsill.apk. The page (web/) is not inside it; deploy.sh pushes that.
set -euo pipefail
cd "$(dirname "$0")"

SDK=${ANDROID_HOME:-$HOME/.local/opt/android-sdk}
BT=$SDK/build-tools/35.0.1
JAR=$SDK/platforms/android-34/android.jar
KEY=.signing/windowsill.jks

rm -rf build && mkdir -p build/classes build/dex

# 1. Resources and manifest → an APK with no code yet.
"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml -o build/unaligned.apk build/res.zip

# 2. Java → .class (Java 8 language level, against Android 14's API).
javac -source 8 -target 8 -bootclasspath "$JAR" -Xlint:-options -d build/classes $(find src -name '*.java')

# 3. .class → classes.dex, added to the APK.
"$BT/d8" --release --min-api 34 --lib "$JAR" --output build/dex $(find build/classes -name '*.class')
(cd build/dex && zip -q ../unaligned.apk classes.dex)

# 4. Align, then sign. The key is made once and must be kept: Android only
#    accepts an update signed with the same key as the installed app.
"$BT/zipalign" -f 4 build/unaligned.apk build/aligned.apk
if [ ! -f "$KEY" ]; then
    mkdir -p .signing && chmod 700 .signing
    head -c 24 /dev/urandom | base64 > .signing/password && chmod 600 .signing/password
    keytool -genkeypair -keystore "$KEY" -storepass:file .signing/password -alias windowsill \
        -keyalg RSA -keysize 2048 -validity 36500 -dname "CN=Windowsill" >/dev/null
    echo "made a new signing key in $KEY"
fi
"$BT/apksigner" sign --ks "$KEY" --ks-pass file:.signing/password --out build/windowsill.apk build/aligned.apk
echo "built $(pwd)/build/windowsill.apk ($(du -h build/windowsill.apk | cut -f1))"
