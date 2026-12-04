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
    val imported: Boolean, val company: String, val url: String, val remote: Boolean, val source: String,
    val description: String = "", val contact: String = "", val userId: String = "", val area: String = "",
    val lat: Double? = null, val lon: Double? = null, val fetchedAt: Long = 0
) {
    val mine: Boolean get() = Sb.session != null && userId.isNotEmpty() && userId == Sb.session!!.userId
}
class Housing(
    val id: String, val title: String, val country: String, val city: String, val kind: String, val price: String,
    val photos: List<String>, val rooms: Int?, val sizeM2: Int?, val availableFrom: String, val furnished: String,
    val author: String, val byTeam: Boolean, val createdAt: Long,
    val description: String = "", val contact: String = "", val userId: String = "", val area: String = "",
    val phone: String = "", val lat: Double? = null, val lon: Double? = null
) {
    val mine: Boolean get() = Sb.session != null && userId.isNotEmpty() && userId == Sb.session!!.userId
}

object Api {
    private fun get(path: String, token: String? = null): String? = try {
        val c = URL(Config.SB_URL + path).openConnection() as HttpURLConnection
        c.connectTimeout = 15000; c.readTimeout = 25000
        c.setRequestProperty("apikey", Config.SB_ANON); c.setRequestProperty("Authorization", "Bearer " + (token ?: Config.SB_ANON))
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
    private fun dbl(o: JSONObject, k: String): Double? = if (o.isNull(k)) null else o.optDouble(k)

    /** User-posted shared jobs (newest first). Null on failure. */
    fun sharedJobs(): List<Job>? {
        val r = get("/rest/v1/jobs?select=" + JOBS_COLS + "&order=created_at.desc&limit=100") ?: return null
        val out = ArrayList<Job>()
        val a = JSONArray(r)
        for (i in 0 until a.length()) { val o = a.getJSONObject(i)
            out.add(Job(o.str("id"), o.str("title"), o.str("country"), o.str("city"), o.str("field"), o.str("job_type"), o.str("salary"), o.str("hours"),
                ts(o.str("created_at")), author(o), true, false, "", "", false, "",
                o.str("description"), o.str("contact"), o.str("user_id"), o.str("area"), dbl(o, "lat"), dbl(o, "lon"))) }
        return out
    }
    /** One page of imported jobs. [country] with neq=false = only that country, neq=true = every other country. Null on failure. */
    fun importedJobs(country: String, neq: Boolean, offset: Int, limit: Int): List<Job>? {
        var q = "/rest/v1/imported_jobs?select=" + IMP_COLS + "&order=posted_at.desc.nullslast,id.asc&limit=" + limit + "&offset=" + offset
        if (country.isNotEmpty()) q += "&country=" + (if (neq) "neq." else "eq.") + enc(country)
        val s = get(q) ?: return null
        val out = ArrayList<Job>()
        val b = JSONArray(s)
        for (i in 0 until b.length()) { val o = b.getJSONObject(i)
            val posted = ts(o.str("posted_at")); val fetched = ts(o.str("fetched_at"))
            out.add(Job("imp-" + o.str("id"), o.str("title"), o.str("country"), o.str("city"), "", o.str("job_type"), o.str("salary"), "",
                if (posted > 0) posted else fetched, "", true, true, o.str("company"), o.str("url"), o.optBoolean("remote"), o.str("source_name"),
                "", "", "", "", null, null, fetched)) }
        return out
    }
    /** Full description of one imported job (fetched only when opened, like the web app). */
    fun importedDesc(id: String): String? {
        val s = get("/rest/v1/imported_jobs?id=eq." + enc(id) + "&select=description") ?: return null
        val a = JSONArray(s); return if (a.length() > 0) a.getJSONObject(0).str("description") else ""
    }
    /** Imported-source freshness rows (job_source_status). Null on failure. */
    fun jobSourceStatus(): JSONArray? {
        val s = get("/rest/v1/job_source_status?select=source,source_name,country,last_ok,ok") ?: return null
        return try { JSONArray(s) } catch (e: Exception) { null }
    }
    /** Server-side description search for imported jobs (qGroups ilike, like the web app). Returns matching ids. */
    fun descSearch(groups: List<List<String>>): Set<String>? {
        val clean = groups.map { g -> g.map { it.replace(Regex("[^\\p{L}\\p{N} \\-]"), "").trim() }.filter { it.length >= 2 } }.filter { it.isNotEmpty() }
        if (clean.isEmpty()) return emptySet()
        val cols = listOf("title", "company", "city", "country", "description")
        val andv = "(" + clean.joinToString(",") { g -> "or(" + g.joinToString(",") { a -> cols.joinToString(",") { c -> c + ".ilike.*" + a + "*" } } + ")" } + ")"
        val s = get("/rest/v1/imported_jobs?select=id&and=" + enc(andv) + "&limit=1000") ?: return null
        val out = HashSet<String>()
        val a = JSONArray(s); for (i in 0 until a.length()) out.add(a.getJSONObject(i).str("id"))
        return out
    }
    /** Shared housing (newest first). Phone numbers come only with a session token, like the web app. Null on failure. */
    fun housing(token: String? = null): List<Housing>? {
        val cols = if (token != null) HOUSING_COLS else HOUSING_COLS.replace(",phone", "")
        val r = get("/rest/v1/housing?select=" + cols + "&order=created_at.desc&limit=100", token) ?: return null
        val a = JSONArray(r); val out = ArrayList<Housing>()
        for (i in 0 until a.length()) { val o = a.getJSONObject(i)
            val ph = ArrayList<String>(); o.optJSONArray("photos")?.let { p -> for (j in 0 until p.length()) (p.opt(j) as? String)?.let { ph.add(it) } }
            out.add(Housing(o.str("id"), o.str("title"), o.str("country"), o.str("city"), o.str("kind"), o.str("price"), ph,
                if (o.isNull("rooms")) null else o.optInt("rooms"), if (o.isNull("size_m2")) null else o.optInt("size_m2"),
                o.str("available_from"), o.str("furnished"), author(o), o.optBoolean("by_team"), ts(o.str("created_at")),
                o.str("description"), o.str("contact"), o.str("user_id"), o.str("area"), o.str("phone"), dbl(o, "lat"), dbl(o, "lon"))) }
        return out
    }

    /** Uploads one resized photo to the housing-photos bucket; returns its storage path or null. */
    fun uploadPhoto(bytes: ByteArray, mime: String, token: String, uid: String): String? {
        val ext = if (mime == "image/webp") "webp" else "jpg"
        val name = uid + "/" + java.lang.Long.toString(System.currentTimeMillis(), 36) + Integer.toHexString((Math.random() * 0xffffff).toInt()) + "." + ext
        return try {
            val c = URL(Config.SB_URL + "/storage/v1/object/housing-photos/" + name).openConnection() as HttpURLConnection
            c.connectTimeout = 15000; c.readTimeout = 60000; c.requestMethod = "POST"; c.doOutput = true
            c.setRequestProperty("apikey", Config.SB_ANON); c.setRequestProperty("Authorization", "Bearer " + token)
            c.setRequestProperty("Content-Type", mime); c.setRequestProperty("x-upsert", "false"); c.setRequestProperty("cache-control", "max-age=31536000")
            c.outputStream.use { it.write(bytes) }
            if (c.responseCode in 200..299) name else null
        } catch (e: Exception) { null }
    }
    fun removePhotos(paths: List<String>, token: String) {
        try {
            val c = URL(Config.SB_URL + "/storage/v1/object/housing-photos").openConnection() as HttpURLConnection
            c.connectTimeout = 15000; c.readTimeout = 25000; c.requestMethod = "DELETE"; c.doOutput = true
            c.setRequestProperty("apikey", Config.SB_ANON); c.setRequestProperty("Authorization", "Bearer " + token)
            c.setRequestProperty("Content-Type", "application/json")
            val a = JSONArray(); paths.forEach { a.put(it) }
            c.outputStream.use { it.write(JSONObject().put("prefixes", a).toString().toByteArray()) }
            c.responseCode
        } catch (e: Exception) {}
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
