package com.japasadhana.mala;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.util.Log;

/**
 * Plays the shankh or the temple bell when a reminder comes, as an alarm sound of the app's own. Some phones (Oppo) start new apps with notifications
 * set to silent, and then the notification's own sound is never heard. The notification itself is posted by the reminder library,
 * which then tells Ring (one added line, see build-www.py). It stays quiet when the whole phone is on silent, vibrate or Do Not Disturb,
 * and during a call.
 */
public class Conch extends Service {

    /** Reminders in these two categories have no sound of their own: the app plays it. 0 for any other category. */
    static int sound(String channel) {
        return "japa-shankh".equals(channel) ? R.raw.conch : "japa-bell".equals(channel) ? R.raw.bell : 0;
    }

    private static MediaPlayer playing;
    private int shown;

    static boolean may(Context c) {
        AudioManager a = c.getSystemService(AudioManager.class);
        int f = c.getSystemService(NotificationManager.class).getCurrentInterruptionFilter();
        boolean dnd = f != NotificationManager.INTERRUPTION_FILTER_ALL && f != NotificationManager.INTERRUPTION_FILTER_UNKNOWN;
        return a.getRingerMode() == AudioManager.RINGER_MODE_NORMAL && a.getMode() == AudioManager.MODE_NORMAL && !dnd;
    }

    static synchronized boolean play(Context c, int sound, Runnable done) {
        stop();
        MediaPlayer p = new MediaPlayer();
        try (AssetFileDescriptor f = c.getResources().openRawResourceFd(sound)) {
            p.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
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
            p.start();
            playing = p;
            Log.i("Conch", "playing");
            return true;
        } catch (Exception e) {
            Log.w("Conch", "could not play", e);
            p.release();
            return false;
        }
    }

    private static synchronized boolean busy() {
        return playing != null;
    }

    private static synchronized void stop() {
        if (playing != null) playing.release();
        playing = null;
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
                boolean ok = play(c, sound(n.getChannelId()), r::finish);
                note(c, id, ok ? "played" : "failed", false);
                if (!ok) r.finish();
            }
        }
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
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) startForeground(id, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED);
            else startForeground(id, n);
        } catch (RuntimeException e) {
            Log.w("Conch", "not in the foreground", e);
        }
        // a sound that is already playing goes on to its end, once for both
        boolean ok = busy() || play(this, sound(n.getChannelId()), this::end);
        note(this, id, !ok ? "failed" : getSystemService(AudioManager.class).getStreamVolume(AudioManager.STREAM_ALARM) == 0 ? "zero" : "played", false);
        if (!ok) end();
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
