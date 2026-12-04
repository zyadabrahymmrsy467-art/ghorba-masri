package com.ghorbamasri.app

import android.content.Context
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseOptions
import com.google.firebase.messaging.FirebaseMessaging
import com.ghorbamasri.app.ui.DocsRepo
import org.json.JSONArray
import org.json.JSONObject
import java.security.SecureRandom

/**
 * Firebase Cloud Messaging, the same flow the web app and the 1.4 wrapper used:
 * the token is registered with the server as an 'fcm:<token>' endpoint through push_upsert_fcm.
 * Everything here degrades quietly: no Play Services (Huawei without GMS), no config, no network
 * means no push, never a crash. Local document reminders keep working on their own.
 */
object Push {
    private const val PREFS = "ghorba_push"

    private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun playAvailable(c: Context): Boolean = try {
        GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(c) == ConnectionResult.SUCCESS
    } catch (e: Throwable) { false }

    fun configured(c: Context): Boolean = c.resources.getIdentifier("google_services", "raw", c.packageName) != 0

    fun init(c: Context): Boolean {
        try {
            if (FirebaseApp.getApps(c).isNotEmpty()) return true
            val id = c.resources.getIdentifier("google_services", "raw", c.packageName)
            if (id == 0) return false
            val txt = c.resources.openRawResource(id).use { it.readBytes() }.toString(Charsets.UTF_8)
            val root = JSONObject(txt)
            val info = root.getJSONObject("project_info")
            val clients = root.getJSONArray("client")
            var match: JSONObject? = null
            for (i in 0 until clients.length()) {
                val cl = clients.getJSONObject(i)
                if (c.packageName == cl.getJSONObject("client_info").getJSONObject("android_client_info").getString("package_name")) { match = cl; break }
            }
            val m = match ?: return false
            val opts = FirebaseOptions.Builder()
                .setApplicationId(m.getJSONObject("client_info").getString("mobilesdk_app_id"))
                .setApiKey(m.getJSONArray("api_key").getJSONObject(0).getString("current_key"))
                .setProjectId(info.getString("project_id"))
                .setGcmSenderId(info.getString("project_number"))
                .build()
            FirebaseApp.initializeApp(c.applicationContext, opts)
            return true
        } catch (e: Throwable) { return false }
    }

    fun token(c: Context): String = prefs(c).getString("token", "") ?: ""
    fun saveToken(c: Context, t: String) { prefs(c).edit().putString("token", t).apply() }

    /** Random per-install secret, the same role as the web push auth secret. */
    fun secret(c: Context): String {
        val p = prefs(c)
        var s = p.getString("secret", "") ?: ""
        if (s.length < 16) {
            val abc = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
            val r = SecureRandom(); val sb = StringBuilder()
            for (i in 0 until 32) sb.append(abc[r.nextInt(abc.length)])
            s = sb.toString(); p.edit().putString("secret", s).apply()
        }
        return s
    }

    /* ---- notification preferences, the same keys as the web app's gm_push object ---- */
    fun prefsJson(): JSONObject = try {
        val o = JSONObject(App.sp.getString("gm_push", "{}") ?: "{}")
        if (!o.has("on")) o.put("on", false)
        if (!o.has("jobs")) o.put("jobs", true)
        if (!o.has("interviews")) o.put("interviews", true)
        if (!o.has("docs")) o.put("docs", false)
        if (!o.has("city")) o.put("city", false)
        o
    } catch (e: Exception) {
        JSONObject().put("on", false).put("jobs", true).put("interviews", true).put("docs", false).put("city", false)
    }

    fun savePrefs(o: JSONObject) { App.sp.edit().putString("gm_push", o.toString()).apply() }
    fun on(): Boolean = prefsJson().optBoolean("on")
    fun setOn(v: Boolean) { val o = prefsJson(); o.put("on", v); savePrefs(o) }
    fun setOpt(k: String, v: Boolean) { val o = prefsJson(); o.put(k, v); savePrefs(o) }

    /** Usable push on this device right now. */
    fun usable(): Boolean = try { playAvailable(App.appCtx) && configured(App.appCtx) } catch (e: Throwable) { false }

    fun refreshToken() {
        val c = App.appCtx
        try {
            if (!playAvailable(c) || !init(c)) return
            FirebaseMessaging.getInstance().token.addOnCompleteListener { task ->
                try {
                    val t = if (task.isSuccessful) task.result else null
                    if (!t.isNullOrEmpty()) { saveToken(c, t); sync() }
                } catch (e: Throwable) {}
            }
        } catch (e: Throwable) {}
    }

    /** Registers or updates this device on the server. Safe to call on every start. */
    fun sync() {
        Thread {
            try {
                val c = App.appCtx
                val pr = prefsJson()
                if (!pr.optBoolean("on")) return@Thread
                if (!playAvailable(c) || !init(c)) return@Thread
                val tok = token(c)
                if (tok.isEmpty()) { refreshToken(); return@Thread }
                val sec = secret(c)
                val auth = Sb.token()
                val docs = JSONArray()
                if (pr.optBoolean("docs")) {
                    DocsRepo.load()
                    DocsRepo.docs.filter { it.expiry.isNotEmpty() }.forEach { docs.put(JSONObject().put("t", it.type).put("d", it.expiry)) }
                }
                val prof = App.profile
                val body = JSONObject()
                    .put("p_endpoint", "fcm:" + tok).put("p_p256dh", "fcm").put("p_auth", sec)
                    .put("p_country", prof?.country ?: JSONObject.NULL)
                    .put("p_lang", if (App.lang == "en") "en" else "ar")
                    .put("p_tz", java.util.TimeZone.getDefault().id)
                    .put("p_jobs", pr.optBoolean("jobs")).put("p_interviews", pr.optBoolean("interviews"))
                    .put("p_docs", pr.optBoolean("docs")).put("p_doc_items", docs)
                val r = Sb.fetch("/rest/v1/rpc/push_upsert_fcm", "POST", body, auth)
                if (r.ok && r.text.trim() == "true") {
                    Sb.fetch("/rest/v1/rpc/push_set_city", "POST", JSONObject()
                        .put("p_endpoint", "fcm:" + tok).put("p_auth", sec)
                        .put("p_city", prof?.city ?: JSONObject.NULL).put("p_on", pr.optBoolean("city")), auth)
                }
            } catch (e: Exception) {}
        }.start()
    }

    /** Turns push off on the server too, so the phone stops getting messages. */
    fun disable() {
        setOn(false)
        Thread {
            try {
                val c = App.appCtx
                val tok = token(c)
                if (tok.isNotEmpty()) Sb.fetch("/rest/v1/rpc/push_remove", "POST", JSONObject().put("p_endpoint", "fcm:" + tok).put("p_auth", secret(c)), Sb.token())
            } catch (e: Exception) {}
        }.start()
    }

    /** Test notification through the same function the web app uses. */
    fun test(onDone: (Boolean) -> Unit) {
        Thread {
            var ok = false
            try {
                val c = App.appCtx
                val tok = token(c)
                if (tok.isNotEmpty()) {
                    val r = Sb.fetch("/functions/v1/push-send", "POST", JSONObject()
                        .put("action", "test").put("endpoint", "fcm:" + tok).put("p_auth", secret(c)), null)
                    ok = r.ok
                }
            } catch (e: Exception) {}
            android.os.Handler(android.os.Looper.getMainLooper()).post { onDone(ok) }
        }.start()
    }
}
