# Opens the new look test app on a virtual phone, takes pictures and checks that it stays open
P=com.japasadhana.mala.look
adb install -r android/app/build/outputs/apk/debug/app-debug.apk && adb logcat -c
adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null; sleep 25
adb exec-out screencap -p > look-1.png
adb forward tcp:9333 localabstract:webview_devtools_remote_$(adb shell pidof $P | tr -d '\r')
node test/look.mjs > look.txt 2>&1; cat look.txt
adb shell pidof $P && echo "still open" | tee -a look.txt
adb logcat -d | grep -E "FATAL|AndroidRuntime" | head -20 | tee -a look.txt
