package com.englishflow.mobile;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import org.json.JSONObject;
import java.time.ZoneId;
import java.util.Iterator;

public final class ReminderReceiver extends BroadcastReceiver {
    private static final String ACTION = "com.englishflow.mobile.STUDY_REMINDER";
    private static final String CHANNEL = "study-reminders-v1";
    private static final int NOTIFICATION_ID = 701;
    static SharedPreferences prefs(Context context) { return context.getSharedPreferences("studyReminder", Context.MODE_PRIVATE); }
    private static PendingIntent alarm(Context context) {
        return PendingIntent.getBroadcast(context, NOTIFICATION_ID, new Intent(context, ReminderReceiver.class).setAction(ACTION), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    static String permission(Context context) {
        if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return "denied";
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (!manager.areNotificationsEnabled()) return "blocked";
        NotificationChannel channel = manager.getNotificationChannel(CHANNEL);
        return channel != null && channel.getImportance() == NotificationManager.IMPORTANCE_NONE ? "blocked" : "granted";
    }
    static void createChannel(Context context) {
        NotificationChannel channel = new NotificationChannel(CHANNEL, "Nhắc ôn từ vựng", NotificationManager.IMPORTANCE_DEFAULT);
        channel.setDescription("Nhắc một lần mỗi ngày khi có từ đến hạn, trong khung giờ bạn chọn.");
        ((NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE)).createNotificationChannel(channel);
    }
    static boolean configure(Context context, boolean enabled, String time, String end) {
        if (!ReminderSchedule.valid(time,end)) return false;
        if (!prefs(context).edit().putBoolean("enabled",enabled).putString("time",time).putString("end",end).commit()) return false;
        if (enabled) createChannel(context);
        schedule(context);
        return true;
    }
    static synchronized void schedule(Context context) {
        SharedPreferences settings = prefs(context);
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        manager.cancel(alarm(context));
        settings.edit().putLong("nextAt",0).apply();
        if (!settings.getBoolean("enabled",false) || !"granted".equals(permission(context))) {
            ((NotificationManager)context.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(NOTIFICATION_ID);
            return;
        }
        String time = settings.getString("time","19:00"), end = settings.getString("end","21:00");
        if (!ReminderSchedule.valid(time,end)) return;
        long next = ReminderSchedule.next(System.currentTimeMillis(),time,ZoneId.systemDefault());
        // ponytail: one inexact daily alarm; add WorkManager only if a future task needs network-backed retries.
        manager.setWindow(AlarmManager.RTC_WAKEUP,next,10 * 60 * 1000,alarm(context));
        settings.edit().putLong("nextAt",next).apply();
    }
    static JSONObject status(Context context) {
        SharedPreferences settings = prefs(context);
        JSONObject result = new JSONObject();
        try {
            result.put("enabled",settings.getBoolean("enabled",false)).put("permission",permission(context))
                .put("scheduled",settings.getLong("nextAt",0)>System.currentTimeMillis() && "granted".equals(permission(context)))
                .put("time",settings.getString("time","19:00")).put("end",settings.getString("end","21:00"))
                .put("nextAt",settings.getLong("nextAt",0));
        } catch (org.json.JSONException ignored) { }
        return result;
    }
    private static int due(Context context,long now) throws org.json.JSONException {
        String raw = context.getSharedPreferences("englishflow",Context.MODE_PRIVATE).getString("studyState","");
        if (raw.isEmpty() || raw.length()>8_000_000) return 0;
        JSONObject saved = new JSONObject(raw).optJSONObject("saved");
        if (saved == null) return 0;
        int count = 0;
        Iterator<String> keys = saved.keys();
        while(keys.hasNext()) {
            JSONObject card = saved.optJSONObject(keys.next());
            if (card == null || card.optBoolean("suspended",false)) continue;
            String phase = card.optString("phase","");
            double at = card.optDouble("due",Double.NaN);
            if (("LEARNING".equals(phase)||"REVIEW".equals(phase)||"RELEARNING".equals(phase)) && Double.isFinite(at) && at >= 0 && at <= now) count++;
        }
        return count;
    }
    private static synchronized void deliver(Context context) {
        SharedPreferences settings = prefs(context);
        long now = System.currentTimeMillis();
        ZoneId zone = ZoneId.systemDefault();
        String time = settings.getString("time","19:00"), end = settings.getString("end","21:00");
        if (!settings.getBoolean("enabled",false) || !ReminderSchedule.valid(time,end) || !"granted".equals(permission(context)) || !ReminderSchedule.within(now,time,end,zone)) return;
        String day = ReminderSchedule.day(now,zone);
        if (day.equals(settings.getString("deliveredDay",""))) return;
        try {
            int due = due(context,now);
            if (due == 0) return;
            Intent open = new Intent(context,MainActivity.class).setAction("com.englishflow.mobile.OPEN_REVIEW")
                .putExtra("route","#review").addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent tap = PendingIntent.getActivity(context,NOTIFICATION_ID,open,PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            Notification notification = new Notification.Builder(context,CHANNEL).setSmallIcon(R.drawable.notification_icon)
                .setContentTitle("Đến giờ ôn từ vựng").setContentText("Bạn có " + due + " từ đến hạn. Chạm để mở hàng đợi ôn.")
                .setContentIntent(tap).setAutoCancel(true).setOnlyAlertOnce(true).setCategory(Notification.CATEGORY_REMINDER)
                .setVisibility(Notification.VISIBILITY_PRIVATE).build();
            if (!settings.edit().putString("deliveredDay",day).commit()) return;
            ((NotificationManager)context.getSystemService(Context.NOTIFICATION_SERVICE)).notify(NOTIFICATION_ID,notification);
        } catch (org.json.JSONException | RuntimeException ignored) { /* Preserve study state; retry next scheduled day. */ }
    }
    @Override public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!ACTION.equals(action) && !Intent.ACTION_BOOT_COMPLETED.equals(action) && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
            && !Intent.ACTION_TIMEZONE_CHANGED.equals(action) && !Intent.ACTION_TIME_CHANGED.equals(action)) return;
        PendingResult pending = goAsync();
        new Thread(() -> {try { if (ACTION.equals(action)) deliver(context); schedule(context); VocabularyWidget.refresh(context); } finally { pending.finish(); }},"englishflow-reminder").start();
    }
}
