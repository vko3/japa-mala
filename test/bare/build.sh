#!/bin/sh
# Makes /tmp/bare.apk with the Android tools of the GitHub machine
set -e
cd "$(dirname "$0")"; O=$(mktemp -d); B=$(ls -d "$ANDROID_HOME"/build-tools/*/ | sort -V | tail -1); J=$(ls -d "$ANDROID_HOME"/platforms/android-*/android.jar | sort -V | tail -1)
javac -source 8 -target 8 -nowarn -cp "$J" -d "$O" Main.java
"$B/d8" --min-api 26 --lib "$J" --output "$O" "$O"/test/bare/*.class
"$B/aapt2" link -o "$O/u.apk" -I "$J" --manifest AndroidManifest.xml
(cd "$O" && zip -qj u.apk classes.dex); "$B/zipalign" -f 4 "$O/u.apk" "$O/a.apk"
keytool -genkeypair -keystore "$O/k.jks" -storepass android -keypass android -alias a -keyalg RSA -dname CN=test -validity 30 2>/dev/null
"$B/apksigner" sign --ks "$O/k.jks" --ks-pass pass:android --out /tmp/bare.apk "$O/a.apk"; ls -l /tmp/bare.apk
