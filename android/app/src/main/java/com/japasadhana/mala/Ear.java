package com.japasadhana.mala;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.AudioRecordingConfiguration;
import android.media.MediaRecorder;
import android.os.Build;
import android.os.IBinder;
import android.util.Base64;
import android.util.Log;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Arrays;

/**
 * The microphone for counting by voice. Sound goes straight to the app's own page in pieces of 64 ms, which works out the chants, and is then gone.
 * Nothing is written down and nothing is sent. The web part's own microphone is not used on Android, because it can't be kept open behind another app.
 * CAMCORDER is the kind of sound the web part's microphone takes, without the phone's own clean-up, so lessons from before still fit.
 *
 * As a service it keeps listening while another app such as Maps is on the screen, with a notification that has a Stop button. That part alone
 * needs Google's approval. To leave it out of a version, remove the two parts marked "listening with another app open" in AndroidManifest.xml. The app
 * notices, stops listening when it is left, and its words change too.
 */
public class Ear extends Service {

    interface Page {
        void sound(String data);
        void silenced(boolean yes);
        void ended(String why);
    }

    static final int RATE = 16000, ID = 7108;
    private static final String CHANNEL = "japa-voice", STOP = "stop";
    private static Page page;
    private static Thread thread;
    private static volatile AudioRecord rec;
    private static Ear service;
    private static String title = "", text = "", stop = "";

    /** This version of the app may listen while another app is open. */
    static boolean background(Context c) {
        try {
            PackageInfo p = c.getPackageManager().getPackageInfo(c.getPackageName(), PackageManager.GET_PERMISSIONS);
            return p.requestedPermissions != null && Arrays.asList(p.requestedPermissions).contains("android.permission.FOREGROUND_SERVICE_MICROPHONE");
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }

    static boolean allowed(Context c) {
        return c.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
    }

    /** Opens the microphone. Gives false when this phone has none or another app won't let go of it. */
    @SuppressLint("MissingPermission") // the plugin asks for it first
    static synchronized boolean open(Context c, Page to) {
        close();
        AudioRecord r;
        try {
            int min = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
            r = new AudioRecord(MediaRecorder.AudioSource.CAMCORDER, RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(min, RATE * 2));
            if (r.getState() != AudioRecord.STATE_INITIALIZED) {
                r.release();
                return false;
            }
            r.startRecording();
            if (r.getRecordingState() != AudioRecord.RECORDSTATE_RECORDING) {
                r.release();
                return false;
            }
        } catch (RuntimeException e) {
            Log.w("Ear", "no microphone", e);
            return false;
        }
        rec = r;
        page = to;
        File test = (c.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0 ? new File(c.getFilesDir(), "mic.raw") : null;
        thread = new Thread(() -> run(r, to, test), "ear");
        thread.start();
        return true;
    }

    /** test: only in a test build. Virtual phones on a server have a silent microphone, so test/drive.mjs leaves a chant in this file and it is heard instead. */
    private static void run(AudioRecord r, Page to, File test) {
        InputStream say = null;
        byte[] b = new byte[2048];
        boolean quiet = false;
        for (int i = 0; rec == r; i++) {
            int n = 0;
            while (n < b.length && rec == r) {
                int k = r.read(b, n, b.length - n);
                if (k <= 0) {
                    n = -1;
                    break;
                }
                n += k;
            }
            if (rec != r) break;
            if (n < 0) {
                to.ended("taken");
                break;
            }
            if (test != null) try {
                if (say == null && test.exists()) {
                    say = new FileInputStream(test);
                    test.delete();
                }
                if (say != null && say.read(b) <= 0) {
                    say.close();
                    say = null;
                }
            } catch (IOException e) {
                say = null;
            }
            to.sound(Base64.encodeToString(b, Base64.NO_WRAP));
            // a call or a voice search takes the microphone for a while, and Android then gives silence
            if (i % 16 == 0 && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                AudioRecordingConfiguration c = r.getActiveRecordingConfiguration();
                boolean q = c != null && c.isClientSilenced();
                if (q != quiet) to.silenced(quiet = q);
            }
        }
        try {
            r.stop();
        } catch (IllegalStateException e) {
            // already stopped
        }
        r.release();
    }

    static synchronized void close() {
        rec = null; // its thread sees this and lets go of the microphone
        page = null;
        Thread t = thread;
        thread = null;
        if (t != null && t != Thread.currentThread()) try {
            t.join(400);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    /* ---------- with another app open ---------- */

    /** Only while the app is on the screen: Android does not let an app start listening from behind. */
    static boolean stay(Context c, String title, String text, String stop) {
        Ear.title = title;
        Ear.text = text;
        Ear.stop = stop;
        try {
            NotificationChannel ch = new NotificationChannel(CHANNEL, title, NotificationManager.IMPORTANCE_LOW);
            ch.setShowBadge(false);
            c.getSystemService(NotificationManager.class).createNotificationChannel(ch);
            c.startForegroundService(new Intent(c, Ear.class));
            return true;
        } catch (RuntimeException e) {
            Log.w("Ear", "only while the app is open", e);
            return false;
        }
    }

    static void say(Context c, String text) {
        if (service == null || text.equals(Ear.text)) return;
        Ear.text = text;
        c.getSystemService(NotificationManager.class).notify(ID, service.note());
    }

    static void leave(Context c) {
        if (service != null) {
            service.stopForeground(STOP_FOREGROUND_REMOVE);
            service.stopSelf();
        }
    }

    private Notification note() {
        int fixed = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        Intent app = getPackageManager().getLaunchIntentForPackage(getPackageName());
        Notification.Builder b = new Notification.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_mic)
            .setContentTitle(title)
            .setContentText(text)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .setCategory(Notification.CATEGORY_SERVICE)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .addAction(new Notification.Action.Builder(null, stop, PendingIntent.getService(this, ID, new Intent(this, Ear.class).setAction(STOP), fixed)).build());
        if (app != null) b.setContentIntent(PendingIntent.getActivity(this, ID, app, fixed));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        return b.build();
    }

    @Override
    public int onStartCommand(Intent i, int flags, int start) {
        if (i != null && STOP.equals(i.getAction())) {
            stopNow("stop");
            return START_NOT_STICKY;
        }
        service = this;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) startForeground(ID, note(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
            else startForeground(ID, note());
        } catch (RuntimeException e) {
            Log.w("Ear", "not in the foreground", e);
            stopNow("taken");
            return START_NOT_STICKY;
        }
        if (rec == null) stopNow("stop"); // it was stopped again before Android got this far
        return START_NOT_STICKY;
    }

    private void stopNow(String why) {
        Page p = page;
        close();
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
        if (p != null) p.ended(why);
    }

    /** The app was swiped away: nothing may go on listening. */
    @Override
    public void onTaskRemoved(Intent i) {
        stopNow("stop");
    }

    @Override
    public void onDestroy() {
        if (service == this) service = null;
    }

    @Override
    public IBinder onBind(Intent i) {
        return null;
    }
}
