package com.ghorbamasri.app

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.LruCache
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.time.Instant

class Job(
    val id: String, val title: String, val country: String, val city: String, val field: String, val type: String,
    val salary: String, val hours: String, val createdAt: Long, val author: String, val shared: Boolean,
    val imported: Boolean, val company: String, val url: String, val remote: Boolean, val source: String
)
class Housing(
    val id: String, val title: String, val country: String, val city: String, val kind: String, val price: String,
    val photos: List<String>, val rooms: Int?, val sizeM2: Int?, val availableFrom: String, val furnished: String,
    val author: String, val byTeam: Boolean, val createdAt: Long
)

object Api {
    private fun get(path: String): String? = try {
        val c = URL(Config.SB_URL + path).openConnection() as HttpURLConnection
        c.connectTimeout = 15000; c.readTimeout = 25000
        c.setRequestProperty("apikey", Config.SB_ANON); c.setRequestProperty("Authorization", "Bearer " + Config.SB_ANON)
        if (c.responseCode in 200..299) c.inputStream.bufferedReader().readText() else null
    } catch (e: Exception) { null }

    private fun ts(s: String?): Long = try { if (s.isNullOrEmpty() || s == "null") 0L else Instant.parse(s.replace(Regex("\\+00:00$"), "Z")).toEpochMilli() } catch (e: Exception) {
        try { java.time.OffsetDateTime.parse(s).toInstant().toEpochMilli() } catch (e2: Exception) { 0L } }
    private fun JSONObject.str(k: String): String = if (isNull(k)) "" else optString(k, "")
    private fun enc(s: String) = URLEncoder.encode(s, "UTF-8")

    private const val JOBS_COLS = "id,title,country,city,area,field,job_type,salary,hours,description,contact,lat,lon,created_at,user_id,profiles(display_name)"
    private const val HOUSING_COLS = "id,title,country,city,area,kind,price,description,contact,photos,rooms,size_m2,available_from,furnished,by_team,lat,lon,created_at,user_id,profiles(display_name)"
    private const val IMP_COLS = "id,source_name,country,city,title,company,job_type,salary,remote,url,posted_at,fetched_at"

    private fun author(o: JSONObject): String {
        val p = o.optJSONObject("profiles"); return p?.str("display_name")?.ifEmpty { "عضو" } ?: "عضو"
    }
    /** Shared jobs + imported jobs for [country] first (like the web app), newest first. */
    fun jobs(country: String): List<Job>? {
        val out = ArrayList<Job>()
        val r = get("/rest/v1/jobs?select=" + JOBS_COLS + "&order=created_at.desc&limit=100") ?: return null
        val a = JSONArray(r)
        for (i in 0 until a.length()) { val o = a.getJSONObject(i)
            out.add(Job(o.str("id"), o.str("title"), o.str("country"), o.str("city"), o.str("field"), o.str("job_type"), o.str("salary"), o.str("hours"),
                ts(o.str("created_at")), author(o), true, false, "", "", false, "")) }
        val q = "/rest/v1/imported_jobs?select=" + IMP_COLS + (if (country.isNotEmpty()) "&country=eq." + enc(country) else "") + "&order=posted_at.desc.nullslast,id.asc&limit=300"
        get(q)?.let { s -> val b = JSONArray(s)
            for (i in 0 until b.length()) { val o = b.getJSONObject(i)
                out.add(Job("imp-" + o.str("id"), o.str("title"), o.str("country"), o.str("city"), "", o.str("job_type"), o.str("salary"), "",
                    ts(o.str("posted_at")).let { if (it > 0) it else ts(o.str("fetched_at")) }, "", true, true, o.str("company"), o.str("url"), o.optBoolean("remote"), o.str("source_name"))) } }
        out.sortByDescending { it.createdAt }
        return out
    }
    fun housing(): List<Housing>? {
        val r = get("/rest/v1/housing?select=" + HOUSING_COLS + "&order=created_at.desc&limit=100") ?: return null
        val a = JSONArray(r); val out = ArrayList<Housing>()
        for (i in 0 until a.length()) { val o = a.getJSONObject(i)
            val ph = ArrayList<String>(); o.optJSONArray("photos")?.let { p -> for (j in 0 until p.length()) (p.opt(j) as? String)?.let { ph.add(it) } }
            out.add(Housing(o.str("id"), o.str("title"), o.str("country"), o.str("city"), o.str("kind"), o.str("price"), ph,
                if (o.isNull("rooms")) null else o.optInt("rooms"), if (o.isNull("size_m2")) null else o.optInt("size_m2"),
                o.str("available_from"), o.str("furnished"), author(o), o.optBoolean("by_team"), ts(o.str("created_at")))) }
        return out
    }

    fun photoUrl(p: String) = Config.SB_URL + "/storage/v1/object/public/housing-photos/" + p.split("/").joinToString("/") { enc(it).replace("+", "%20") }

    private val bmpCache = object : LruCache<String, Bitmap>(24 * 1024 * 1024) { override fun sizeOf(k: String, v: Bitmap) = v.byteCount }
    fun bitmap(url: String): Bitmap? {
        bmpCache.get(url)?.let { return it }
        return try {
            val c = URL(url).openConnection() as HttpURLConnection; c.connectTimeout = 15000; c.readTimeout = 25000
            val bytes = c.inputStream.readBytes()
            val o = BitmapFactory.Options(); o.inJustDecodeBounds = true; BitmapFactory.decodeByteArray(bytes, 0, bytes.size, o)
            var s = 1; while (o.outWidth / s > 1000) s *= 2
            val o2 = BitmapFactory.Options(); o2.inSampleSize = s
            BitmapFactory.decodeByteArray(bytes, 0, bytes.size, o2)?.also { bmpCache.put(url, it) }
        } catch (e: Exception) { null }
    }
}
