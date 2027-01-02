package com.japasadhana.mala;

import android.Manifest;
import android.app.Activity;
import android.app.ActivityManager;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.service.notification.StatusBarNotification;
import android.util.Log;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Two things the web part can't do: keep one backup file up to date in a place the person picked (Google Drive or any other), and the
 * Home screen widget. The place is remembered in its own file, which Android's backup leaves out, because it only works on this phone.
 */
@CapacitorPlugin(name = "Mala", permissions = @Permission(strings = { Manifest.permission.RECORD_AUDIO }, alias = "mic"))
public class MalaPlugin extends Plugin {

    static final String PREFS = "MalaLocal";
    private static final int KEEP = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
    private static final int MAX = 20 * 1024 * 1024;
    private final ExecutorService work = Executors.newSingleThreadExecutor();

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private ContentResolver files() {
        return getContext().getContentResolver();
    }

    /* ---------- counting by voice, Ear.java ---------- */

    @PluginMethod
    public void micCan(PluginCall call) {
        call.resolve(new JSObject().put("bg", Ear.background(getContext())));
    }

    /** Opens the microphone. With "stay" it goes on while another app is on the screen, if this version has that. */
    @PluginMethod
    public void micOn(PluginCall call) {
        if (Ear.allowed(getContext())) micOpen(call);
        else requestPermissionForAlias("mic", call, "micAnswer");
    }

    @PermissionCallback
    private void micAnswer(PluginCall call) {
        if (Ear.allowed(getContext())) micOpen(call);
        else call.reject("not allowed", "denied");
    }

    private void micOpen(PluginCall call) {
        boolean ok = Ear.open(
            new Ear.Page() {
                @Override
                public void sound(String data) {
                    notifyListeners("mic", new JSObject().put("d", data));
                }

                @Override
                public void silenced(boolean yes) {
                    notifyListeners("micQuiet", new JSObject().put("on", yes));
                }

                @Override
                public void ended(String why) {
                    notifyListeners("micEnd", new JSObject().put("why", why));
                }
            }
        );
        if (!ok) {
            call.reject("no microphone", "none");
            return;
        }
        boolean stay = call.getBoolean("stay", false) && Ear.background(getContext()) && Ear.stay(getContext(), call.getString("title", ""), call.getString("text", ""), call.getString("stop", ""));
        call.resolve(new JSObject().put("stay", stay));
    }

    @PluginMethod
    public void micSay(PluginCall call) {
        Ear.say(getContext(), call.getString("text", ""));
        call.resolve();
    }

    @PluginMethod
    public void micOff(PluginCall call) {
        Ear.close();
        Ear.leave(getContext());
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        Ear.close();
        Ear.leave(getContext());
    }

    /* ---------- backup file ---------- */

    @PluginMethod
    public void state(PluginCall call) {
        call.resolve(new JSObject().put("on", prefs().contains("uri")).put("name", prefs().getString("name", "")));
    }

    /** Opens Android's own save screen, where the person picks Google Drive or another place. */
    @PluginMethod
    public void create(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, call.getString("name", "Japa Mala backup.json"));
        startActivityForResult(call, i, "created");
    }

    @ActivityCallback
    private void created(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri uri = picked(result);
        if (uri == null) {
            call.resolve(new JSObject().put("cancelled", true));
            return;
        }
        remember(uri);
        call.resolve(new JSObject().put("cancelled", false));
    }

    /** Opens a backup. If the file can also be written, it becomes the one that is kept up to date. */
    @PluginMethod
    public void open(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES, new String[] { "application/json", "text/plain", "application/octet-stream" });
        startActivityForResult(call, i, "opened");
    }

    @ActivityCallback
    private void opened(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri uri = picked(result);
        if (uri == null) {
            call.resolve(new JSObject().put("cancelled", true));
            return;
        }
        work.execute(() -> {
            try {
                call.resolve(new JSObject().put("cancelled", false).put("text", read(uri)).put("uri", uri.toString()));
            } catch (Exception e) {
                call.reject("unreadable", e);
            }
        });
    }

    /** Called once the opened file has proved to be a real backup. */
    @PluginMethod
    public void link(PluginCall call) {
        Uri uri = Uri.parse(call.getString("uri", ""));
        call.resolve(new JSObject().put("on", canWrite(uri) && remember(uri)));
    }

    @PluginMethod
    public void write(PluginCall call) {
        String at = prefs().getString("uri", null), text = call.getString("text", "");
        if (at == null || text.isEmpty()) {
            call.reject("off");
            return;
        }
        work.execute(() -> {
            try {
                Uri uri = Uri.parse(at);
                byte[] b = text.getBytes(StandardCharsets.UTF_8);
                try (OutputStream o = out(uri)) {
                    o.write(b);
                }
                call.resolve();
            } catch (Exception e) {
                call.reject("not saved", e);
            }
        });
    }

    @PluginMethod
    public void off(PluginCall call) {
        forget(null);
        call.resolve();
    }

    private Uri picked(ActivityResult r) {
        return r.getResultCode() == Activity.RESULT_OK && r.getData() != null ? r.getData().getData() : null;
    }

    private boolean remember(Uri uri) {
        try {
            files().takePersistableUriPermission(uri, KEEP);
        } catch (SecurityException e) {
            return false; // the place gives access for this moment only
        }
        forget(uri);
        prefs().edit().putString("uri", uri.toString()).putString("name", name(uri)).apply();
        return true;
    }

    private void forget(Uri but) {
        String old = prefs().getString("uri", null);
        prefs().edit().remove("uri").remove("name").apply();
        if (old != null && (but == null || !old.equals(but.toString()))) try {
            files().releasePersistableUriPermission(Uri.parse(old), KEEP);
        } catch (SecurityException e) {
            // already gone
        }
    }

    private boolean canWrite(Uri uri) {
        return getContext().checkCallingOrSelfUriPermission(uri, Intent.FLAG_GRANT_WRITE_URI_PERMISSION) == android.content.pm.PackageManager.PERMISSION_GRANTED;
    }

    private String name(Uri uri) {
        try (Cursor c = files().query(uri, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            return c != null && c.moveToFirst() && !c.isNull(0) ? c.getString(0) : "";
        } catch (Exception e) {
            return "";
        }
    }

    /** "wt" empties the file first. Without it a shorter backup would leave old text at the end, so a place that has neither mode fails. */
    private OutputStream out(Uri uri) throws IOException {
        for (String mode : new String[] { "wt", "rwt" }) {
            try {
                OutputStream o = files().openOutputStream(uri, mode);
                if (o != null) return o;
            } catch (IllegalArgumentException | UnsupportedOperationException e) {
                // try the next one
            }
        }
        throw new IOException("can't be written");
    }

    private String read(Uri uri) throws IOException {
        try (InputStream in = files().openInputStream(uri)) {
            if (in == null) throw new IOException("empty");
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            for (int n; (n = in.read(b)) > 0; ) {
                o.write(b, 0, n);
                if (o.size() > MAX) throw new IOException("too large");
            }
            return new String(o.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    /* ---------- what could keep a reminder quiet ---------- */

    /** When the last reminder of each kind came and what became of its sound: {"1": {"at": ..., "how": "played"}}. */
    private JSObject rang() {
        JSObject o = new JSObject();
        for (int i = 0; i < 4; i++) {
            String[] s = prefs().getString("rang" + i, "").split(" ");
            if (s.length == 2) o.put("" + i, new JSObject().put("at", Long.parseLong(s[0])).put("how", s[1]));
        }
        return o;
    }

    @PluginMethod
    public void rang(PluginCall call) {
        call.resolve(rang());
    }

    /** Makers whose phones stop apps in the background unless the person allows it. */
    private static final String STRICT = "oppo|realme|oneplus|xiaomi|redmi|poco|vivo|iqoo|huawei|honor|tecno|infinix|itel|samsung";

    @PluginMethod
    public void guard(PluginCall call) {
        Context c = getContext();
        NotificationManager n = c.getSystemService(NotificationManager.class);
        NotificationChannel ch = n.getNotificationChannel(call.getString("channel", ""));
        AudioManager a = c.getSystemService(AudioManager.class);
        int filter = n.getCurrentInterruptionFilter();
        boolean strict = (Build.MANUFACTURER + " " + Build.BRAND).toLowerCase(Locale.ROOT).matches(".*(" + STRICT + ").*");
        boolean bt = false;
        for (AudioDeviceInfo d : a.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
            if (Conch.blue(d.getType())) bt = true;
        }
        JSArray came = new JSArray();
        for (StatusBarNotification s : n.getActiveNotifications()) came.put(new JSObject().put("id", s.getId()).put("at", s.getPostTime()));
        call.resolve(
            new JSObject()
                .put("bt", bt)
                .put("came", came)
                .put("rang", rang())
                .put("numbers", prefs().getString("numbers", ""))
                .put("notify", n.areNotificationsEnabled())
                // where the app can play the sound by itself, only a category turned off matters
                .put("channel", ch == null || (still(c, ch) ? ch.getImportance() != NotificationManager.IMPORTANCE_NONE : ch.getImportance() >= NotificationManager.IMPORTANCE_DEFAULT && ch.getSound() != null))
                .put("own", ours(c, ch))
                .put("alarm", Build.VERSION.SDK_INT < Build.VERSION_CODES.S || c.getSystemService(AlarmManager.class).canScheduleExactAlarms())
                .put("quiet", a.getRingerMode() != AudioManager.RINGER_MODE_NORMAL || (a.getStreamVolume(AudioManager.STREAM_NOTIFICATION) == 0 && !(ours(c, ch) && a.getStreamVolume(AudioManager.STREAM_ALARM) > 0)))
                .put("dnd", filter != NotificationManager.INTERRUPTION_FILTER_ALL && filter != NotificationManager.INTERRUPTION_FILTER_UNKNOWN)
                .put("free", c.getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(c.getPackageName()))
                .put("strict", strict)
                // ColorOS (Oppo, realme, OnePlus) has its own "Set as silent" switch for each app, and new apps can start with it on. Android's own answers may still say all is well
                .put("oppo", (Build.MANUFACTURER + " " + Build.BRAND).toLowerCase(Locale.ROOT).matches(".*(oppo|realme|oneplus).*"))
                .put("muted", (n.getImportance() >= 0 && n.getImportance() < NotificationManager.IMPORTANCE_DEFAULT) || (ch != null && !ch.shouldVibrate()))
                // the person or the phone has stopped this app in the background: then Android holds back every alarm
                .put("held", Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && c.getSystemService(ActivityManager.class).isBackgroundRestricted())
        );
    }

    /** The app plays the sound by itself if the phone does not. */
    private static boolean ours(Context c, NotificationChannel ch) {
        return ch != null && Conch.sound(ch.getId()) != 0 && Conch.allowed(c);
    }

    private static boolean still(Context c, NotificationChannel ch) {
        return ours(c, ch) || ch.getId().equals("japa-still");
    }

    /** A category that shows and vibrates but has no sound. The reminder library can only make ones with a sound. */
    @PluginMethod
    public void category(PluginCall call) {
        NotificationChannel ch = new NotificationChannel(call.getString("id", "japa-still"), call.getString("name", "Reminders"), NotificationManager.IMPORTANCE_HIGH);
        ch.setSound(null, null);
        ch.enableVibration(true);
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        getContext().getSystemService(NotificationManager.class).createNotificationChannel(ch);
        call.resolve();
    }

    /**
     * Our own reminders wait until this time, while a Dhyan session runs. 0 means the session is over, and any that waited come now.
     * It is a time and not a switch, so nobody can forget to turn reminders on again, and a closed app changes nothing.
     */
    @PluginMethod
    public void quiet(PluginCall call) {
        long until = call.getLong("until", 0L);
        prefs().edit().putLong("quiet", until).commit();
        if (until == 0) {
            Context c = getContext();
            for (String id : new java.util.HashSet<>(prefs().getStringSet("held", new java.util.HashSet<>()))) {
                Intent i = new Intent().setClassName(c, "com.capacitorjs.plugins.localnotifications.TimedNotificationPublisher");
                int flags = PendingIntent.FLAG_NO_CREATE | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ? PendingIntent.FLAG_MUTABLE : 0);
                PendingIntent p = PendingIntent.getBroadcast(c, Integer.parseInt(id) + 500000, i, flags);
                if (p == null) continue;
                c.getSystemService(AlarmManager.class).cancel(p);
                try {
                    p.send();
                } catch (PendingIntent.CanceledException e) {
                    Log.w("Dhyan", "could not show " + id, e);
                }
            }
        }
        call.resolve();
    }

    private Ringtone ringing;

    /** Plays the reminder's own sound the way the phone plays it for a notification, so the same volume and the same speaker count. */
    @PluginMethod
    public void play(PluginCall call) {
        Context c = getContext();
        AudioManager a = c.getSystemService(AudioManager.class);
        NotificationChannel ch = c.getSystemService(NotificationManager.class).getNotificationChannel(call.getString("channel", ""));
        // as a reminder does: the phone's way, and the app's own only if this phone keeps the category silent
        if (ours(c, ch) && (ch.getSound() == null || ch.getImportance() < NotificationManager.IMPORTANCE_DEFAULT || a.getStreamVolume(AudioManager.STREAM_NOTIFICATION) == 0)) {
            boolean ok = Conch.may(c) && Conch.play(c, Conch.sound(ch.getId()), () -> {}, w -> {});
            call.resolve(
                new JSObject()
                    .put("sound", true)
                    .put("own", true)
                    .put("quiet", !ok)
                    .put("volume", a.getStreamVolume(AudioManager.STREAM_ALARM))
                    .put("max", a.getStreamMaxVolume(AudioManager.STREAM_ALARM))
            );
            return;
        }
        Uri sound = ch == null ? null : ch.getSound();
        if (ringing != null) ringing.stop();
        ringing = sound == null ? null : RingtoneManager.getRingtone(c, sound);
        if (ringing != null) {
            ringing.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
            ringing.play();
        }
        call.resolve(
            new JSObject()
                .put("sound", ringing != null)
                .put("quiet", a.getRingerMode() != AudioManager.RINGER_MODE_NORMAL)
                .put("volume", a.getStreamVolume(AudioManager.STREAM_NOTIFICATION))
                .put("max", a.getStreamMaxVolume(AudioManager.STREAM_NOTIFICATION))
        );
    }

    /** Opens the phone's own page for one of the things above. */
    @PluginMethod
    public void fix(PluginCall call) {
        String pkg = getContext().getPackageName(), what = call.getString("what", "");
        Uri me = Uri.fromParts("package", pkg, null);
        Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, me);
        if (what.equals("notify")) i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, pkg);
        if (what.equals("channel")) i = new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, pkg).putExtra(Settings.EXTRA_CHANNEL_ID, call.getString("channel", ""));
        if (what.equals("alarm") && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) i = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, me);
        if (what.equals("sound")) i = new Intent(Settings.ACTION_SOUND_SETTINGS);
        try {
            getActivity().startActivity(i);
        } catch (android.content.ActivityNotFoundException e) {
            getActivity().startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, me));
        }
        call.resolve();
    }

    /* ---------- widget ---------- */

    /** What the widget shows, prepared by the app. */
    @PluginMethod
    public void widget(PluginCall call) {
        prefs().edit().putString("widget", call.getString("data", "")).apply();
        MalaWidget.refresh(getContext());
        call.resolve();
    }

    /** Asks the Home screen to add the widget. Some launchers don't allow it, and then the person adds it by hand. */
    @PluginMethod
    public void pin(PluginCall call) {
        AppWidgetManager m = AppWidgetManager.getInstance(getContext());
        boolean asked = m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new ComponentName(getContext(), MalaWidget.class), null, null);
        call.resolve(new JSObject().put("asked", asked));
    }

    @PluginMethod
    public void info(PluginCall call) {
        call.resolve(new JSObject().put("phone", Build.MANUFACTURER + " " + Build.MODEL).put("android", Build.VERSION.RELEASE).put("version", BuildInfo.version(getContext())));
    }

    @Override
    protected void handleOnDestroy() {
        work.shutdown();
    }

    private static final class BuildInfo {

        static String version(Context c) {
            try {
                return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName;
            } catch (Exception e) {
                return "";
            }
        }
    }
}
