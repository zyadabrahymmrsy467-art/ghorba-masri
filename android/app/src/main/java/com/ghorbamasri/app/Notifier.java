package com.ghorbamasri.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;

/** Shows notifications for both in-app calls and FCM messages. */
final class Notifier {
    static final String CHANNEL_ID = "ghorba_notifications";
    static final String SITE_URL = "https://zyadabrahymmrsy467-art.github.io/ghorba-masri/";

    private Notifier() {}

    static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        try {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            NotificationChannel ch = new NotificationChannel(CHANNEL_ID,
                    c.getString(R.string.app_name), NotificationManager.IMPORTANCE_DEFAULT);
            ch.setShowBadge(true);
            nm.createNotificationChannel(ch);
        } catch (Throwable ignored) {}
    }

    /** url: only links on the app's own site are opened inside the app; anything else falls back to the site root. */
    static void show(Context c, String title, String body, String tag, String url) {
        try {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            ensureChannel(c);
            String target = SITE_URL;
            if (url != null && url.startsWith(SITE_URL)) target = url;
            Intent open = new Intent(c, MainActivity.class);
            open.setData(Uri.parse(target));
            open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            int id = (tag == null || tag.length() == 0) ? (int) (System.currentTimeMillis() & 0x7fffffff) : tag.hashCode();
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
            PendingIntent pending = PendingIntent.getActivity(c, id, open, flags);

            Notification.Builder b = (Build.VERSION.SDK_INT >= 26)
                    ? new Notification.Builder(c, CHANNEL_ID) : new Notification.Builder(c);
            String t = (title == null || title.length() == 0) ? c.getString(R.string.app_name) : title;
            String body2 = body == null ? "" : body;
            b.setContentTitle(t).setContentText(body2).setSmallIcon(R.drawable.ic_stat)
                    .setAutoCancel(true).setContentIntent(pending)
                    .setStyle(new Notification.BigTextStyle().bigText(body2));
            if (Build.VERSION.SDK_INT < 26) b.setPriority(Notification.PRIORITY_DEFAULT);
            nm.notify(id, b.build());
        } catch (Throwable ignored) {}
    }
}
