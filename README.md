# Japa Mala for Android

`app/` is the shared app (same files as the web version). `native.js` adds phone storage, reminders, location, sharing and the back button. `build-www.py` joins them into `www/` and bundles the fonts, so nothing loads from the internet.

## Build

Needs Node 24, Python 3, JDK 21 and Android Studio (or the Android SDK).

    npm ci
    python3 build-www.py
    npx cap sync android
    cd android && ./gradlew assembleDebug bundleRelease

`.github/workflows/build.yml` does the same on GitHub and leaves a test APK and an unsigned bundle to download.

## Sign

    keytool -genkeypair -v -keystore android/japa-upload.jks -alias japa -keyalg RSA -keysize 2048 -validity 10000

Copy `android/keystore.properties.example` to `android/keystore.properties`, fill it in, and run `bundleRelease` again. Keep the key and its password safe and out of GitHub.

For each update raise `versionCode` in `android/app/build.gradle`.
