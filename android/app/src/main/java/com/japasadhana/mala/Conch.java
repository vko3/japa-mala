package com.japasadhana.mala;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.util.Log;
import java.util.function.Consumer;

/**
 * Plays the shankh or the temple bell when a reminder comes, as an alarm sound of the app's own. Some phones (Oppo) start new apps with notifications
 * set to silent, and then the notification's own sound is never heard. The notification itself is posted by the reminder library,
 * which then tells Ring (one added line, see build-www.py). It stays quiet when the whole phone is on silent, vibrate or Do Not Disturb,
 * and during a call. With a watch, car or headphones on Bluetooth it still comes from the phone's own speaker, like a clock's alarm.
 * If the sound does not start or does not move on, the notification is shown again with a sound that the phone itself plays (loud).
 */
public class Conch extends Service {

    /** Reminders in these two categories have no sound of their own: the app plays it. 0 for any other category. */
    static int sound(String channel) {
        return "japa-shankh".equals(channel) ? R.raw.conch : "japa-bell".equals(channel) ? R.raw.bell : 0;
    }

    private static MediaPlayer playing;
    private static AudioManager focus;
    private static AudioFocusRequest asked;
    private int shown;

    static boolean may(Context c) {
        AudioManager a = c.getSystemService(AudioManager.class);
        int f = c.getSystemService(NotificationManager.class).getCurrentInterruptionFilter();
        boolean dnd = f != NotificationManager.INTERRUPTION_FILTER_ALL && f != NotificationManager.INTERRUPTION_FILTER_UNKNOWN;
        return a.getRingerMode() == AudioManager.RINGER_MODE_NORMAL && a.getMode() == AudioManager.MODE_NORMAL && !dnd;
    }

    /** The phone's own speaker, if a watch, a car or headphones on Bluetooth are connected too. Else null, and Android chooses. */
    private static AudioDeviceInfo speaker(AudioManager a) {
        AudioDeviceInfo own = null;
        boolean bt = false;
        for (AudioDeviceInfo d : a.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
            if (d.getType() == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER) own = d;
            bt |= blue(d.getType());
        }
        return bt ? own : null;
    }

    /** Bluetooth: calls, music, hearing aid, and the newer LE headset, speaker and broadcast (26, 27, 30), named only in newer versions of Android. */
    static boolean blue(int t) {
        return t == AudioDeviceInfo.TYPE_BLUETOOTH_SCO || t == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP || t == 23 || t == 26 || t == 27 || t == 30;
    }

    /** told: hears a second later where the sound is coming from (speaker, bt or other), or "" if it is not moving on. */
    static synchronized boolean play(Context c, int sound, Runnable done, Consumer<String> told) {
        stop();
        AudioManager a = c.getSystemService(AudioManager.class);
        MediaPlayer p = new MediaPlayer();
        try (AssetFileDescriptor f = c.getResources().openRawResourceFd(sound)) {
            p.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
            // only for the test of the second way: adb shell setprop log.tag.ConchFail DEBUG
            if (Log.isLoggable("ConchFail", Log.DEBUG)) throw new IllegalStateException("test");
            AudioDeviceInfo own = speaker(a);
            if (own != null) Log.i("Conch", "Bluetooth is connected, phone speaker chosen: " + p.setPreferredDevice(own));
            p.setWakeMode(c.getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            p.setDataSource(f.getFileDescriptor(), f.getStartOffset(), f.getLength());
            p.setOnCompletionListener(x -> {
                Log.i("Conch", "played to the end");
                stop();
                done.run();
            });
            p.setOnErrorListener((x, what, extra) -> {
                Log.w("Conch", "sound error " + what + " " + extra);
                stop();
                done.run();
                return true;
            });
            p.prepare();
            // other sound pauses for these seconds. The shankh plays even if the phone says no
            asked = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()).setOnAudioFocusChangeListener(x -> {}).build();
            focus = a;
            Log.i("Conch", "focus " + a.requestAudioFocus(asked));
            p.start();
            playing = p;
            Log.i("Conch", "playing");
            new Handler(Looper.getMainLooper()).postDelayed(() -> told.accept(where(p)), 1200);
            return true;
        } catch (Exception e) {
            Log.w("Conch", "could not play", e);
            p.release();
            quit();
            return false;
        }
    }

    private static synchronized String where(MediaPlayer p) {
        if (playing != p) return "other"; // over already, or a newer sound took its place
        AudioDeviceInfo d = p.getRoutedDevice();
        int at = p.getCurrentPosition(), t = d == null ? 0 : d.getType();
        Log.i("Conch", "at " + at + " ms, device " + t + (d == null ? "" : " " + d.getProductName()));
        return at <= 0 ? "" : t == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER || t == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER_SAFE ? "speaker" : blue(t) ? "bt" : "other";
    }

    private static void quit() {
        if (focus != null && asked != null) focus.abandonAudioFocusRequest(asked);
        asked = null;
    }

    /** Our own sound did not work: show the same reminder once more in a category whose sound the phone itself plays. */
    private static void loud(Context c, int id, Notification n) {
        try {
            boolean bell = "japa-bell".equals(n.getChannelId());
            NotificationManager m = c.getSystemService(NotificationManager.class);
            NotificationChannel old = m.getNotificationChannel(n.getChannelId()), ch = new NotificationChannel(bell ? "japa-bell-2" : "japa-conch-2", old == null ? "Reminders" : old.getName(), NotificationManager.IMPORTANCE_HIGH);
            ch.setSound(Uri.parse("android.resource://" + c.getPackageName() + "/raw/" + (bell ? "bell" : "conch")), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
            ch.enableVibration(true);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            m.createNotificationChannel(ch);
            Notification again = Notification.Builder.recoverBuilder(c, n).setChannelId(ch.getId()).setOnlyAlertOnce(false).build();
            m.cancel(id);
            m.notify(id, again);
            note(c, id, "phone2", false);
            Log.i("Conch", "shown again with the phone's own sound");
        } catch (RuntimeException e) {
            Log.w("Conch", "no second try", e);
            note(c, id, "failed", false);
        }
    }

    private static synchronized boolean busy() {
        return playing != null;
    }

    private static synchronized void stop() {
        if (playing != null) playing.release();
        playing = null;
        quit();
    }

    /** Writes down the last reminder of each kind (0 vrat, 1 daily, 2 second, 3 test), so Settings can say when it really came and if its sound played. */
    static synchronized void note(Context c, int id, String how, boolean fresh) {
        android.content.SharedPreferences p = c.getSharedPreferences("MalaLocal", Context.MODE_PRIVATE);
        String k = "rang" + id / 1000, old = p.getString(k, "0 ");
        p.edit().putString(k, (fresh ? System.currentTimeMillis() + "" : old.split(" ")[0]) + " " + how).commit();
    }

    /** Told by the reminder library right after it has shown a notification. */
    public static class Ring extends BroadcastReceiver {

        @Override
        @SuppressWarnings("deprecation")
        public void onReceive(Context c, Intent i) {
            Notification n = i.getParcelableExtra("notification");
            int id = i.getIntExtra("id", 0);
            NotificationManager m = c.getSystemService(NotificationManager.class);
            if (n == null || id == 0) return;
            boolean on = m.areNotificationsEnabled();
            note(c, id, !on ? "off" : sound(n.getChannelId()) == 0 ? "phone" : "wait", true);
            if (!on || sound(n.getChannelId()) == 0) return;
            if (m.getNotificationChannel(n.getChannelId()) == null || m.getNotificationChannel(n.getChannelId()).getImportance() == NotificationManager.IMPORTANCE_NONE) {
                note(c, id, "off", false);
                return;
            }
            if (!may(c)) {
                Log.i("Conch", "phone is quiet, no sound");
                note(c, id, "quiet", false);
                return;
            }
            try {
                c.startForegroundService(new Intent(c, Conch.class).putExtra("id", id).putExtra("notification", n));
            } catch (RuntimeException e) {
                // not allowed to start a service right now: play here, the phone gives a receiver a few seconds
                Log.w("Conch", "no service", e);
                PendingResult r = goAsync();
                boolean ok = play(c, sound(n.getChannelId()), r::finish, w -> after(c, id, n, w, "-2"));
                if (!ok) {
                    loud(c, id, n);
                    r.finish();
                }
            }
        }
    }

    /** Writes down where the sound came from. "-1" and "-2" at the end: Android did not let the app play it as an alarm service. */
    private static void after(Context c, int id, Notification n, String where, String how) {
        if (where.isEmpty()) {
            stop();
            loud(c, id, n);
        } else note(c, id, (c.getSystemService(AudioManager.class).getStreamVolume(AudioManager.STREAM_ALARM) == 0 ? "zero" : "played") + ":" + where + how, false);
    }

    @Override
    @SuppressWarnings("deprecation")
    public int onStartCommand(Intent i, int flags, int start) {
        Notification n = i.getParcelableExtra("notification");
        // the reminder itself is the service's notification, so nothing extra appears and nothing buzzes twice
        n.flags |= Notification.FLAG_ONLY_ALERT_ONCE;
        int id = i.getIntExtra("id", 1);
        // two reminders at once: let go of the first one before taking the next, or Android removes the first from the screen
        if (shown != 0 && shown != id) stopForeground(STOP_FOREGROUND_DETACH);
        shown = id;
        String how = "";
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) startForeground(id, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED);
            else startForeground(id, n);
        } catch (RuntimeException e) {
            Log.w("Conch", "not in the foreground", e);
            how = "-1";
        }
        // a sound that is already playing goes on to its end, once for both
        String h = how;
        Context c = getApplicationContext();
        if (busy()) note(this, id, "played", false);
        else if (!play(this, sound(n.getChannelId()), this::end, w -> {
            if (w.isEmpty()) end(); // lets go of the notification first, so that it can be shown again
            after(c, id, n, w, h);
        })) {
            end();
            loud(c, id, n);
        }
        return START_NOT_STICKY;
    }

    /** The sound is over. The reminder stays where it is until the person taps it or swipes it away. */
    private void end() {
        stopForeground(STOP_FOREGROUND_DETACH);
        stopSelf();
    }

    @Override
    public IBinder onBind(Intent i) {
        return null;
    }
}
