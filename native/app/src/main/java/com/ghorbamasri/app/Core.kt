package com.ghorbamasri.app

import android.content.Context
import android.content.SharedPreferences
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import org.json.JSONArray
import org.json.JSONObject

/** Profile saved on the device (same fields as the web app's data.profile). */
data class Profile(
    val name: String, val country: String, val city: String,
    val homeGovernorate: String = "", val homeCity: String = "", val homeVillage: String = "",
    val jobField: String = "غير محدد", val lookingForJob: Boolean = false, val lookingForHousing: Boolean = false,
    val assistantLang: String = "ar"
)

object App {
    lateinit var sp: SharedPreferences
    lateinit var data: JSONObject
    lateinit var appCtx: Context
    var lang by mutableStateOf("ar")
    var theme by mutableStateOf("system") // system | dark | light
    var profile by mutableStateOf<Profile?>(null)
    var welcomed by mutableStateOf(false)

    fun init(ctx: Context) {
        appCtx = ctx
        sp = ctx.getSharedPreferences("ghorba", Context.MODE_PRIVATE)
        lang = sp.getString("gm_lang", "ar") ?: "ar"
        theme = sp.getString("ghorba-theme", "system") ?: "system"
        welcomed = sp.getBoolean("gm_welcomed", false)
        data = JSONObject(ctx.assets.open("data.json").bufferedReader().readText())
        I18n.init(ctx)
        Sb.load(); Store.load()
        val pj = sp.getString("profile", null)
        if (pj != null) try {
            val o = JSONObject(pj)
            profile = Profile(o.optString("name"), o.optString("country"), o.optString("city"), o.optString("homeGovernorate"),
                o.optString("homeCity"), o.optString("homeVillage"), o.optString("jobField", "غير محدد"),
                o.optBoolean("lookingForJob"), o.optBoolean("lookingForHousing"), o.optString("assistantLang", "ar"))
        } catch (e: Exception) {}
    }
    /** Read a bundled JSON asset, null when it is missing or broken. */
    fun asset(name: String): JSONObject? = try {
        JSONObject(appCtx.assets.open(name).bufferedReader().readText())
    } catch (e: Exception) { null }

    fun changeLang(l: String) { lang = l; sp.edit().putString("gm_lang", l).apply() }
    fun changeTheme(t: String) { theme = t; sp.edit().putString("ghorba-theme", t).apply() }
    fun setWelcomed() { welcomed = true; sp.edit().putBoolean("gm_welcomed", true).apply() }
    fun saveProfile(p: Profile) {
        profile = p
        val o = JSONObject().put("name", p.name).put("country", p.country).put("city", p.city).put("homeGovernorate", p.homeGovernorate)
            .put("homeCity", p.homeCity).put("homeVillage", p.homeVillage).put("jobField", p.jobField)
            .put("lookingForJob", p.lookingForJob).put("lookingForHousing", p.lookingForHousing).put("assistantLang", p.assistantLang)
        sp.edit().putString("profile", o.toString()).apply()
    }
    fun strings(key: String): List<String> {
        val a = data.getJSONArray(key); return (0 until a.length()).map { a.getString(it) }
    }

    /** Cities bundled for a country (from PCITIES), empty when the country is not covered. */
    fun citiesFor(country: String): List<String> {
        return try {
            val a = data.getJSONArray("PCITIES"); val out = LinkedHashSet<String>()
            for (i in 0 until a.length()) { val r = a.getJSONArray(i); if (r.getString(2) == country) out.add(r.getString(1)) }
            out.toList()
        } catch (e: Exception) { emptyList() }
    }
}

/** Same Arabic-to-English layer the web app uses (assets/i18n_en.json is copied from i18n-en.js). */
object I18n {
    private var D: Map<String, String> = emptyMap()
    private var RE: Regex? = null
    private val AR = Regex("[\\u0600-\\u06FF]")
    fun init(ctx: Context) {
        val o = JSONObject(ctx.assets.open("i18n_en.json").bufferedReader().readText())
        val m = HashMap<String, String>()
        val it = o.keys(); while (it.hasNext()) { val k = it.next(); m[k] = o.getString(k) }
        D = m
        val keys = m.keys.sortedByDescending { it.length }
        val sb = StringBuilder("(?<![\\u0600-\\u06FF])(?:")
        keys.forEachIndexed { i, k -> if (i > 0) sb.append('|'); sb.append(esc(k).replace(" ", "\\s+")) }
        sb.append(")(?![\\u0600-\\u06FF])")
        RE = try { Regex(sb.toString()) } catch (e: Exception) { null }
    }
    private fun esc(s: String) = s.replace(Regex("[.*+?^\${}()|\\[\\]\\\\]")) { "\\" + it.value }
    private val cache = HashMap<String, String>()
    fun tr(src: String): String {
        if (src.isEmpty() || !AR.containsMatchIn(src)) return src
        cache[src]?.let { return it }
        var s = src
        s = s.replace(Regex("انتهى\\s+منذ\\s*(\\d+)\\s*يوم"), "Expired $1 d ago")
        s = s.replace(Regex("منذ\\s*(\\d+)\\s*دقيقة"), "$1 min ago").replace(Regex("منذ\\s*(\\d+)\\s*ساعة"), "$1 h ago").replace(Regex("منذ\\s*(\\d+)\\s*يوم"), "$1 d ago")
        s = s.replace(Regex("متبقي\\s*(\\d+)\\s*يوم"), "$1 days left")
        s = s.replace(Regex("(\\d)\\s*م(?![\\u0600-\\u06FF])"), "$1 PM").replace(Regex("(\\d)\\s*ص(?![\\u0600-\\u06FF])"), "$1 AM")
        s = s.replace(Regex("يظهر\\s*([\\d.,]+)\\s*من\\s*([\\d.,]+)"), "Showing $1 of $2").replace(Regex("([\\d.,]+)\\s+من\\s+([\\d.,]+)(?![\\d])"), "$1 of $2")
        val re = RE
        if (re != null) s = re.replace(s) { D[it.value.replace(Regex("\\s+"), " ")] ?: it.value }
        s = s.replace("،", ",").replace("«", "\"").replace("»", "\"")
        cache[src] = s
        return s
    }
}

/** t("عربي") translates through the shared dictionary in English mode; t("عربي","English") uses the given text. */
fun t(ar: String, en: String? = null): String = if (App.lang == "en") (en ?: I18n.tr(ar)) else ar

/** Same relative-time wording as the web app's timeAgo. */
fun timeAgo(iso: String): String {
    val t = try { java.time.Instant.parse(iso.replace(Regex("\\+00:00$"), "Z")).toEpochMilli() } catch (e: Exception) { return "" }
    return timeAgo(t)
}
fun timeAgo(ts: Long): String {
    if (ts <= 0) return ""
    val m = (System.currentTimeMillis() - ts) / 60000
    if (m < 1) return "الآن"
    if (m < 60) return "منذ " + m + " دقيقة"
    val h = m / 60
    if (h < 24) return "منذ " + h + " ساعة"
    val d = h / 24
    if (d < 30) return "منذ " + d + " يوم"
    return java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(java.util.Date(ts))
}
fun fmtDate(ts: Long): String = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(java.util.Date(ts))
