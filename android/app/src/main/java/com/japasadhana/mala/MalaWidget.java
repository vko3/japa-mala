package com.japasadhana.mala;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.time.ZoneId;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Today's count, sankalp, tithi and next Ekadashi or festival on the Home screen. Tapping it opens the app; it never counts by itself. */
public class MalaWidget extends AppWidgetProvider {

    private static final String NEW_DAY = "com.japasadhana.mala.NEW_DAY";

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) draw(c, m, id);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle size) {
        draw(c, m, id);
    }

    @Override
    public void onReceive(Context c, Intent i) {
        super.onReceive(c, i);
        String a = i.getAction();
        if (Intent.ACTION_TIME_CHANGED.equals(a) || Intent.ACTION_TIMEZONE_CHANGED.equals(a) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a) || NEW_DAY.equals(a)) refresh(c);
    }

    static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (int id : m.getAppWidgetIds(new ComponentName(c, MalaWidget.class))) draw(c, m, id);
    }

    private static void draw(Context c, AppWidgetManager m, int id) {
        boolean wide = m.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250) >= 220;
        RemoteViews v = new RemoteViews(c.getPackageName(), wide ? R.layout.widget_wide : R.layout.widget_small);
        Intent open = new Intent(c, MainActivity.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        v.setOnClickPendingIntent(R.id.w_root, PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        try {
            String saved = c.getSharedPreferences(MalaPlugin.PREFS, Context.MODE_PRIVATE).getString("widget", "");
            if (!saved.isEmpty()) fill(v, new JSONObject(saved), wide);
        } catch (JSONException | IllegalArgumentException e) {
            // the layout's own words stay: open the app
        }
        m.updateAppWidget(id, v);
        // draws itself again within ten minutes after midnight, or when the phone next wakes up
        long midnight = LocalDate.now().plusDays(1).atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli() + 1000;
        PendingIntent p = PendingIntent.getBroadcast(c, 1, new Intent(c, MalaWidget.class).setAction(NEW_DAY), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        c.getSystemService(AlarmManager.class).setWindow(AlarmManager.RTC, midnight, 600000, p);
    }

    private static void fill(RemoteViews v, JSONObject o, boolean wide) throws JSONException {
        String now = LocalDate.now().toString();
        boolean today = now.equals(o.getString("date")); // on a new day the count starts from 0 by itself
        v.setTextViewText(R.id.w_name, o.getString("name"));
        v.setTextViewText(R.id.w_count, today ? o.getString("count") : "0");
        v.setTextViewText(R.id.w_goal, o.getString(today ? "goal" : "goal0"));
        v.setInt(R.id.w_back, "setColorFilter", Color.parseColor(o.getString("bg")));
        byte[] png = Base64.decode(o.optString("symbol", ""), Base64.DEFAULT);
        Bitmap b = png.length > 0 ? BitmapFactory.decodeByteArray(png, 0, png.length) : null;
        if (b != null) v.setImageViewBitmap(R.id.w_symbol, b);
        if (!wide) return;
        String tithi = o.getJSONObject("tithi").optString(now, "");
        v.setTextViewText(R.id.w_tithi, tithi);
        v.setViewVisibility(R.id.w_tithi, tithi.isEmpty() ? View.GONE : View.VISIBLE);
        String next = "";
        JSONArray days = o.getJSONArray("days");
        for (int i = 0; i < days.length() && next.isEmpty(); i++) {
            JSONObject d = days.getJSONObject(i);
            int c = d.getString("date").compareTo(now);
            if (c >= 0) next = d.getString(c == 0 ? "today" : "text");
        }
        v.setTextViewText(R.id.w_next, next);
        v.setViewVisibility(R.id.w_next, next.isEmpty() ? View.GONE : View.VISIBLE);
    }
}
