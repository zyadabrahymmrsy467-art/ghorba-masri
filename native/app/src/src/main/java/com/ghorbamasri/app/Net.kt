package com.ghorbamasri.app

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

class Res(val ok: Boolean, val status: Int, val text: String) {
    val json: Any? get() = try { val t = text.trim(); if (t.startsWith("[")) JSONArray(t) else if (t.startsWith("{")) JSONObject(t) else null } catch (e: Exception) { null }
    val obj: JSONObject? get() = json as? JSONObject
    val arr: JSONArray? get() = json as? JSONArray
}

class Session(val accessToken: String, val refreshToken: String, val expiresAt: Long, val userId: String, val name: String)

/** Supabase REST/auth client with the saved session (same endpoints as the web app). */
object Sb {
    var session by mutableStateOf<Session?>(null)
    fun load() {
        val j = App.sp.getString("ghorba_sb_session", null) ?: return
        try { val o = JSONObject(j); session = Session(o.getString("access_token"), o.optString("refresh_token"), o.optLong("expires_at"), o.optString("user_id"), o.optString("name", "عضو")) } catch (e: Exception) {}
    }
    fun save(s: Session?) {
        session = s
        val e = App.sp.edit()
        if (s == null) e.remove("ghorba_sb_session") else e.putString("ghorba_sb_session", JSONObject().put("access_token", s.accessToken).put("refresh_token", s.refreshToken).put("expires_at", s.expiresAt).put("user_id", s.userId).put("name", s.name).toString())
        e.apply()
    }
    fun fetch(path: String, method: String = "GET", body: JSONObject? = null, token: String? = null, headers: Map<String, String> = emptyMap()): Res = try {
        val c = URL(Config.SB_URL + path).openConnection() as HttpURLConnection
        c.connectTimeout = 12000; c.readTimeout = 25000; c.requestMethod = method
        c.setRequestProperty("apikey", Config.SB_ANON); c.setRequestProperty("Content-Type", "application/json")
        c.setRequestProperty("Authorization", "Bearer " + (token ?: Config.SB_ANON))
        headers.forEach { (k, v) -> c.setRequestProperty(k, v) }
        if (body != null) { c.doOutput = true; c.outputStream.use { it.write(body.toString().toByteArray()) } }
        val code = c.responseCode
        val txt = (if (code in 200..299) c.inputStream else c.errorStream)?.bufferedReader()?.readText() ?: ""
        Res(code in 200..299, code, txt)
    } catch (e: Exception) { Res(false, 0, "") }

    /** Valid access token, refreshed when it is about to expire. */
    fun token(): String? {
        val s = session ?: return null
        if (s.expiresAt - 60 > System.currentTimeMillis() / 1000) return s.accessToken
        val r = fetch("/auth/v1/token?grant_type=refresh_token", "POST", JSONObject().put("refresh_token", s.refreshToken))
        val o = r.obj
        if (r.ok && o != null && o.has("access_token")) {
            val ns = Session(o.getString("access_token"), o.optString("refresh_token", s.refreshToken), o.optLong("expires_at", System.currentTimeMillis() / 1000 + o.optLong("expires_in", 3600)), s.userId, s.name)
            save(ns); return ns.accessToken
        }
        if (r.status == 400 || r.status == 401) { save(null); return null }
        return s.accessToken
    }
    fun err(r: Res): String {
        val m = r.text
        return when {
            m.contains("rate_limit") -> "طلبات كثيرة في وقت قصير. انتظر قليلًا ثم حاول مرة أخرى."
            m.contains("check constraint") -> "أحد الحقول أقصر أو أطول من المسموح. راجع البيانات وحاول مرة أخرى."
            r.status == 401 -> "انتهت جلستك. سجّل الدخول مرة أخرى."
            r.status == 409 -> "سبق أن أبلغت عن هذا المحتوى."
            m.contains("already") || m.contains("registered") -> "هذا البريد مسجّل بالفعل. جرّب تسجيل الدخول."
            m.contains("Invalid login") || m.contains("invalid_credentials") -> "البريد أو كلمة المرور غير صحيحة."
            m.contains("email_not_confirmed") -> "بريدك لم يُؤكد بعد. افتح رسالة التأكيد في بريدك."
            m.contains("weak_password") || m.contains("Password should") -> "كلمة المرور ضعيفة. استخدم 8 أحرف على الأقل."
            m.contains("over_request_rate_limit") || r.status == 429 -> "محاولات كثيرة. انتظر قليلًا."
            r.status == 0 -> "لا يوجد اتصال بالإنترنت"
            else -> "حدث خطأ. حاول مرة أخرى."
        }
    }
}
