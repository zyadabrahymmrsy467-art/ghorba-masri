package com.ghorbamasri.app

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import com.ghorbamasri.app.ui.DocsRepo
import com.ghorbamasri.app.ui.docInfo
import com.ghorbamasri.app.ui.docTypeName
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Local reminders for documents close to expiry, like the web app's Notification API flow
 * (checked once when the app opens, one notification per document per day).
 */
object DocNotif {
    private const val CH = "ghorba_docs"

    fun enabled(): Boolean = App.sp.getBoolean("gm_doc_notif", false)
    fun setEnabled(v: Boolean) { App.sp.edit().putBoolean("gm_doc_notif", v).apply() }

    fun granted(ctx: Context): Boolean =
        Build.VERSION.SDK_INT < 33 || ctx.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    fun check(ctx: Context) {
        try {
            if (!enabled() || !granted(ctx)) return
            DocsRepo.load()
            val today = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
            val last = try { JSONObject(App.sp.getString("gm_notif_last", "{}") ?: "{}") } catch (e: Exception) { JSONObject() }
            var changed = false
            DocsRepo.urgent().forEach { d ->
                if (last.optString(d.id) == today) return@forEach
                val i = docInfo(d.expiry)
                val name = d.name.ifEmpty { docTypeName(d.type) }
                val title = t("غربة مصري: ", "Ghorba Masri: ") + name + (if ((i.n ?: 0) < 0) t(" منتهي", " expired") else t(" ينتهي قريبًا", " expires soon"))
                post(ctx, title, i.text + " (" + docTypeName(d.type) + ")")
                last.put(d.id, today); changed = true
            }
            if (changed) App.sp.edit().putString("gm_notif_last", last.toString()).apply()
        } catch (e: Exception) {}
    }

    private fun post(ctx: Context, title: String, body: String) {
        val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val b = if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(NotificationChannel(CH, t("تنبيهات المستندات", "Document reminders"), NotificationManager.IMPORTANCE_DEFAULT))
            Notification.Builder(ctx, CH)
        } else @Suppress("DEPRECATION") Notification.Builder(ctx)
        b.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle(title).setContentText(body).setAutoCancel(true)
        nm.notify((title + body).hashCode(), b.build())
    }
}

/** Notifications delivered by Firebase (new jobs, interview reminders, document expiry). */
object PushNotif {
    private const val CH = "ghorba_push"

    fun show(ctx: Context, title: String?, body: String?, tag: String?, url: String?) {
        try {
            if (Build.VERSION.SDK_INT >= 33 && ctx.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
            val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val b = if (Build.VERSION.SDK_INT >= 26) {
                nm.createNotificationChannel(NotificationChannel(CH, t("إشعارات غربة مصري", "Ghorba Masri notifications"), NotificationManager.IMPORTANCE_DEFAULT))
                Notification.Builder(ctx, CH)
            } else @Suppress("DEPRECATION") Notification.Builder(ctx)
            val id = if (tag.isNullOrEmpty()) (System.currentTimeMillis() and 0x7fffffff).toInt() else tag.hashCode()
            val open = android.content.Intent(ctx, MainActivity::class.java)
            open.putExtra("push_url", url ?: "")
            open.flags = android.content.Intent.FLAG_ACTIVITY_NEW_TASK or android.content.Intent.FLAG_ACTIVITY_CLEAR_TOP or android.content.Intent.FLAG_ACTIVITY_SINGLE_TOP
            val pi = android.app.PendingIntent.getActivity(ctx, id, open, android.app.PendingIntent.FLAG_UPDATE_CURRENT or android.app.PendingIntent.FLAG_IMMUTABLE)
            val ttl = if (title.isNullOrEmpty()) t("غربة مصري") else title
            b.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle(ttl).setContentText(body ?: "")
                .setStyle(Notification.BigTextStyle().bigText(body ?: "")).setAutoCancel(true).setContentIntent(pi)
            nm.notify(id, b.build())
        } catch (e: Exception) {}
    }
}
