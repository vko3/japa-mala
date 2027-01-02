"""Copies the shared app into www/ and adds the Android layer and bundled fonts. Run before `npx cap sync android`."""
import os, re, shutil, sys
here = os.path.dirname(os.path.abspath(__file__)); src = os.path.join(here, 'app'); out = os.path.join(here, 'www')
shutil.rmtree(out, ignore_errors=True); shutil.copytree(src, out); os.makedirs(out + '/fonts')
nm = here + '/node_modules/'
css = []
def font(pkg, fam, sub, w, rng):
    f = f'{pkg}-{sub}-{w}-normal.woff2'; shutil.copy(f'{nm}@fontsource/{pkg}/files/{f}', out + '/fonts/' + f)
    css.append(f"@font-face{{font-family:'{fam}';font-style:normal;font-weight:{w};font-display:swap;src:url(fonts/{f}) format('woff2');unicode-range:{rng}}}")
DEV = 'U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF'
LAT = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212'
for w in (400, 500, 600, 700):
    font('mukta', 'Mukta', 'devanagari', w, DEV); font('mukta', 'Mukta', 'latin', w, LAT)
font('tiro-devanagari-hindi', 'Tiro Devanagari Hindi', 'devanagari', 400, DEV); font('tiro-devanagari-hindi', 'Tiro Devanagari Hindi', 'latin', 400, LAT)
open(out + '/fonts.css', 'w').write('\n'.join(css))
shutil.copy(nm + '@capacitor/core/dist/capacitor.js', out + '/capacitor.js'); shutil.copy(here + '/native.js', out + '/native.js')
h = open(out + '/index.html').read()
h, n = re.subn(r'<link rel="stylesheet" href="https://fonts\.googleapis[^>]*>', '<link rel="stylesheet" href="fonts.css">', h); assert n == 1
h = re.sub(r'<meta name="claude:search"[^>]*>\n', '', h)
a = '<script src="hindi.js">'; assert h.count(a) == 1; h = h.replace(a, '<script src="capacitor.js"></script><script src="native.js"></script>' + a)
# which build this is, under About, so two copies of the same version can be told apart
import subprocess
v = subprocess.run(['git', '-C', here, 'rev-parse', '--short=7', 'HEAD'], capture_output=True, text=True).stdout.strip() or 'local'
b = '<template id="about-t"><h2>Japa Mala</h2>'; assert h.count(b) == 1; h = h.replace(b, b + f'<p class="sm dim" data-notr>1.3.0, build {v}</p>')
d = subprocess.run(['git', '-C', here, 'log', '-1', '--format=%cd', '--date=format:%-d %b %Y'], capture_output=True, text=True).stdout.strip()
c = '>Japa Mala 1.3.0</p>'; assert h.count(c) == 1; h = h.replace(c, f'>Japa Mala 1.3.0, build {v}, {d}</p>')
open(out + '/index.html', 'w').write(h)
assert 'https://' not in re.sub(r'http://www\.w3\.org\S*|<a href="https://vko3\.github\.io/japa-mala-app/(privacy|terms)\.html"', '', h), 'the app must not load anything from the internet'
open(out + '/update.html', 'w').write('<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="margin:0;background:#0d2233;color:#fff;font:18px/1.5 sans-serif;padding:80px 24px"><h1 style="font-size:28px">One quick update is needed</h1><p>Japa Mala uses Android System WebView, and the one on this phone is too old. Open the Play Store, search for Android System WebView, update it, then open Japa Mala again. Your counts are safe.</p>')
# The reminder library shows the notification; this one added line then tells the app, which plays the shankh (Conch.java)
k = nm + '@capacitor/local-notifications/android/src/main/kotlin/com/capacitorjs/plugins/localnotifications/TimedNotificationPublisher.kt'
t = open(k).read(); line = '        notificationManager.notify(id, notification)\n'
if 'Conch' not in t:
    assert t.count(line) == 1, 'the reminder library changed, look at Conch.java again'
    open(k, 'w').write(t.replace(line, line + '        context.sendBroadcast(Intent().setClassName(context, "com.japasadhana.mala.Conch\\$Ring").addFlags(Intent.FLAG_RECEIVER_FOREGROUND).putExtra("id", id).putExtra("notification", notification))\n'))
# During Dhyan the app writes the session's end time ("quiet", MalaPlugin.quiet). A reminder due before that waits and comes at the end, even if the app was closed
t = open(k).read(); line = '        notification.`when` = System.currentTimeMillis()\n'
if 'DhyanHold' not in t:
    assert t.count(line) == 1, 'the reminder library changed, look at the Dhyan hold again'
    open(k, 'w').write(t.replace(line, '''        // DhyanHold
        val own = context.getSharedPreferences("MalaLocal", Context.MODE_PRIVATE)
        val nid = intent.getIntExtra(LocalNotificationManager.NOTIFICATION_INTENT_KEY, 0)
        val held = HashSet(own.getStringSet("held", emptySet<String>()) ?: emptySet<String>())
        val left = own.getLong("quiet", 0L) - System.currentTimeMillis()
        if (left > 0 && left < 3600000L) {
            var hf = PendingIntent.FLAG_CANCEL_CURRENT
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) hf = hf or PendingIntent.FLAG_MUTABLE
            val hp = PendingIntent.getBroadcast(context, nid + 500000, Intent(context, TimedNotificationPublisher::class.java).putExtras(intent), hf)
            val ham = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
            val hat = System.currentTimeMillis() + left + 500
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || ham.canScheduleExactAlarms()) ham.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, hat, hp) else ham.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, hat, hp)
            held.add(nid.toString())
            own.edit().putStringSet("held", held).commit()
            android.util.Log.i("Dhyan", "held " + nid)
            return
        }
        if (held.remove(nid.toString())) own.edit().putStringSet("held", held).commit()

''' + line))
# The daily reminder, the second one and the test are set the way a clock app sets an alarm. Oppo brought ordinary exact alarms a minute or two late (30 Dec 2026)
k = os.path.dirname(k) + '/LocalNotificationManager.kt'
t = open(k).read(); line = '            if (schedule.allowWhileIdle()) {\n                alarmManager.setExactAndAllowWhileIdle('
if 'AlarmClockInfo' not in t:
    assert t.count(line) == 1, 'the reminder library changed, look at the alarm clock line again'
    open(k, 'w').write(t.replace(line, '''            val nid = localNotification.id ?: 0
            if (nid in 1000..3999) {
                val show = PendingIntent.getActivity(context, 900000, context.packageManager.getLaunchIntentForPackage(context.packageName) ?: Intent(), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
                alarmManager.setAlarmClock(AlarmManager.AlarmClockInfo(trigger, show), pendingIntent)
            } else ''' + line.lstrip()))
print('www ready')
