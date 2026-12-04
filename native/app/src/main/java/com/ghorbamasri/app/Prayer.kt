package com.ghorbamasri.app

import java.time.Instant
import java.time.ZoneId
import java.time.ZonedDateTime
import kotlin.math.*

class PCity(val key: String, val name: String, val country: String, val lat: Double, val lon: Double, val tz: String, val method: String)
class Method(val name: String, val fajr: Double, val isha: Double?, val ishaMin: Double?)
class NextPrayer(val key: String, val at: Long)

/** Straight port of the web app's prayer-time maths (same methods, same results). */
object Prayer {
    val order = listOf("fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha")
    val namesAr = mapOf("fajr" to "الفجر", "sunrise" to "الشروق", "dhuhr" to "الظهر", "asr" to "العصر", "maghrib" to "المغرب", "isha" to "العشاء")
    val namesEn = mapOf("fajr" to "Fajr", "sunrise" to "Sunrise", "dhuhr" to "Dhuhr", "asr" to "Asr", "maghrib" to "Maghrib", "isha" to "Isha")
    fun name(k: String) = (if (App.lang == "en") namesEn else namesAr)[k] ?: k

    val cities: List<PCity> by lazy {
        val a = App.data.getJSONArray("PCITIES")
        (0 until a.length()).map { val r = a.getJSONArray(it); PCity(r.getString(0), r.getString(1), r.getString(2), r.getDouble(3), r.getDouble(4), r.getString(5), r.getString(6)) }
    }
    val methods: Map<String, Method> by lazy {
        val o = App.data.getJSONObject("METHODS"); val m = HashMap<String, Method>()
        val it = o.keys(); while (it.hasNext()) { val k = it.next(); val j = o.getJSONObject(k)
            m[k] = Method(j.getString("name"), j.getDouble("fajr"), if (j.has("isha")) j.getDouble("isha") else null, if (j.has("ishaMin")) j.getDouble("ishaMin") else null) }
        m
    }

    fun normAr(s: String): String = s.lowercase().replace(Regex("[\\u064B-\\u0652\\u0640]"), "").replace(Regex("[أإآ]"), "ا").replace("ة", "ه").replace("ى", "ي").trim()
    fun cityFor(p: Profile?): PCity? {
        val saved = App.sp.getString("prayer_city", "") ?: ""
        cities.firstOrNull { it.key == saved }?.let { return it }
        val n = normAr(p?.city ?: ""); if (n.isEmpty()) return null
        return cities.firstOrNull { normAr(it.name) == n }
    }

    private const val D2R = PI / 180; private const val R2D = 180 / PI
    private fun dsin(d: Double) = sin(d * D2R); private fun dcos(d: Double) = cos(d * D2R); private fun dtan(d: Double) = tan(d * D2R)
    private fun darcsin(x: Double) = asin(x) * R2D; private fun darccos(x: Double) = acos(x) * R2D
    private fun darctan2(y: Double, x: Double) = atan2(y, x) * R2D; private fun darccot(x: Double) = atan(1 / x) * R2D
    private fun fixAngle(a: Double) = a - 360 * floor(a / 360); private fun fixHour(a: Double) = a - 24 * floor(a / 24)
    private fun julian(y0: Int, m0: Int, d: Int): Double {
        var y = y0; var m = m0
        if (m <= 2) { y -= 1; m += 12 }
        val A = floor(y / 100.0); val B = 2 - A + floor(A / 4)
        return floor(365.25 * (y + 4716)) + floor(30.6001 * (m + 1)) + d + B - 1524.5
    }
    private fun sunPos(jd: Double): Pair<Double, Double> {
        val D = jd - 2451545.0
        val g = fixAngle(357.529 + 0.98560028 * D); val q = fixAngle(280.459 + 0.98564736 * D)
        val L = fixAngle(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g))
        val e = 23.439 - 0.00000036 * D
        val RA = darctan2(dcos(e) * dsin(L), dcos(L)) / 15
        return Pair(darcsin(dsin(e) * dsin(L)), q / 15 - fixHour(RA))
    }
    private val dflt = mapOf("fajr" to 5.0, "sunrise" to 6.0, "dhuhr" to 12.0, "asr" to 13.0, "sunset" to 18.0, "maghrib" to 18.0, "isha" to 18.0)

    private fun hours(y: Int, m: Int, d: Int, lat: Double, lon: Double, P: Method, hanafi: Boolean): Map<String, Double> {
        val jd = julian(y, m, d) - lon / (15 * 24)
        fun mid(t: Double) = fixHour(12 - sunPos(jd + t).second)
        fun angleTime(angle: Double, t: Double, ccw: Boolean): Double {
            val decl = sunPos(jd + t).first
            val v = (-dsin(angle) - dsin(decl) * dsin(lat)) / (dcos(decl) * dcos(lat))
            if (v < -1 || v > 1) return Double.NaN
            return mid(t) + (if (ccw) -1 else 1) * darccos(v) / 15
        }
        fun asrT(t: Double): Double {
            val decl = sunPos(jd + t).first
            val factor = if (hanafi) 2 else 1
            return angleTime(-darccot(factor + dtan(abs(lat - decl))), t, false)
        }
        val rs = 0.833
        var tm = dflt
        for (i in 0 until 2) {
            val n = mapOf(
                "fajr" to angleTime(P.fajr, tm["fajr"]!! / 24, true), "sunrise" to angleTime(rs, tm["sunrise"]!! / 24, true),
                "dhuhr" to mid(tm["dhuhr"]!! / 24), "asr" to asrT(tm["asr"]!! / 24), "sunset" to angleTime(rs, tm["sunset"]!! / 24, false),
                "maghrib" to angleTime(rs, tm["maghrib"]!! / 24, false), "isha" to angleTime(P.isha ?: 18.0, tm["isha"]!! / 24, false))
            tm = n.mapValues { if (it.value.isNaN()) dflt[it.key]!! else it.value }
        }
        return tm
    }
    private fun calcDay(y: Int, m: Int, d: Int, lat: Double, lon: Double, off: Double, P: Method, hanafi: Boolean): MutableMap<String, Double> {
        val jd = julian(y, m, d) - lon / (15 * 24)
        fun mid(t: Double) = fixHour(12 - sunPos(jd + t).second)
        fun raw(angle: Double, t: Double, ccw: Boolean): Double {
            val decl = sunPos(jd + t).first
            val v = (-dsin(angle) - dsin(decl) * dsin(lat)) / (dcos(decl) * dcos(lat))
            if (v < -1 || v > 1) return Double.NaN
            return mid(t) + (if (ccw) -1 else 1) * darccos(v) / 15
        }
        val base = hours(y, m, d, lat, lon, P, hanafi)
        val shift = off - lon / 15
        val out = HashMap<String, Double>(); base.forEach { (k, v) -> out[k] = v + shift }
        out["dhuhr"] = out["dhuhr"]!! + 1.0 / 60
        val fRaw = raw(P.fajr, out["fajr"]!! / 24 - shift / 24, true)
        val iRaw = if (P.ishaMin != null) Double.NaN else raw(P.isha ?: 18.0, out["isha"]!! / 24 - shift / 24, false)
        if (P.ishaMin != null) out["isha"] = out["maghrib"]!! + P.ishaMin / 60
        val night = fixHour(out["sunrise"]!! + 24 - out["sunset"]!!)
        if (fRaw.isNaN()) out["fajr"] = out["sunrise"]!! - (P.fajr / 60) * night
        if (P.ishaMin == null && iRaw.isNaN()) out["isha"] = out["sunset"]!! + ((P.isha ?: 18.0) / 60) * night
        return out
    }
    fun tzOff(tz: String, utcMs: Long): Double = ZoneId.of(tz).rules.getOffset(Instant.ofEpochMilli(utcMs)).totalSeconds / 3600.0
    /** Prayer instants (epoch ms) for a civil day in the city's time zone. */
    /** Selected calc options from prefs, like the web's X.prefs.method/asr. */
    fun methodFor(c: PCity): String = (App.sp.getString("prayer_method", "") ?: "").ifEmpty { c.method }.ifEmpty { "mwl" }
    fun hanafi(): Boolean = App.sp.getString("prayer_asr", "") == "hanafi"
    fun day(c: PCity, y: Int, m: Int, d: Int, method: String): Map<String, Long> {
        val off = tzOff(c.tz, java.time.LocalDateTime.of(y, m, d, 12, 0).toInstant(java.time.ZoneOffset.UTC).toEpochMilli() - 3 * 3600000L)
        val P = methods[method] ?: methods["mwl"]!!
        val tm = calcDay(y, m, d, c.lat, c.lon, off, P, hanafi())
        val midnight = java.time.LocalDateTime.of(y, m, d, 0, 0).toInstant(java.time.ZoneOffset.UTC).toEpochMilli()
        return order.associateWith { k -> val hrs = Math.round(tm[k]!! * 60) / 60.0; midnight + ((hrs - off) * 3600000).toLong() }
    }
    fun next(c: PCity, now: Long): NextPrayer {
        val method = methodFor(c)
        val z = ZonedDateTime.ofInstant(Instant.ofEpochMilli(now), ZoneId.of(c.tz))
        val today = day(c, z.year, z.monthValue, z.dayOfMonth, method)
        for (k in listOf("fajr", "dhuhr", "asr", "maghrib", "isha")) if (today[k]!! > now) return NextPrayer(k, today[k]!!)
        val tm = z.plusDays(1)
        return NextPrayer("fajr", day(c, tm.year, tm.monthValue, tm.dayOfMonth, method)["fajr"]!!)
    }
    fun fmt12(ms: Long, tz: String): String {
        val z = ZonedDateTime.ofInstant(Instant.ofEpochMilli(ms), ZoneId.of(tz))
        val h = z.hour; val mm = "%02d".format(z.minute)
        return "${if (h % 12 == 0) 12 else h % 12}:$mm " + (if (h >= 12) "م" else "ص")
    }
    fun countdown(ms0: Long): String { val ms = max(0L, ms0); val s = ms / 1000; return "%02d:%02d:%02d".format(s / 3600, s % 3600 / 60, s % 60) }

    val KAABA_LAT = 21.422487; val KAABA_LON = 39.826206
    fun qiblaBearing(lat: Double, lon: Double): Double {
        val f1 = lat * D2R; val f2 = KAABA_LAT * D2R; val dl = (KAABA_LON - lon) * D2R
        return fixAngle(atan2(sin(dl), cos(f1) * tan(f2) - sin(f1) * cos(dl)) * R2D)
    }
    fun distKm(lat: Double, lon: Double): Double {
        val R = 6371.0; val f1 = lat * D2R; val f2 = KAABA_LAT * D2R; val dp = f2 - f1; val dl = (KAABA_LON - lon) * D2R
        val a = sin(dp / 2).pow(2) + cos(f1) * cos(f2) * sin(dl / 2).pow(2)
        return 2 * R * asin(sqrt(a))
    }
    fun compassWord(b: Double): String {
        val ar = listOf("شمال", "شمال شرق", "شرق", "جنوب شرق", "جنوب", "جنوب غرب", "غرب", "شمال غرب")
        val en = listOf("N", "NE", "E", "SE", "S", "SW", "W", "NW")
        return (if (App.lang == "en") en else ar)[(Math.round(b / 45) % 8).toInt()]
    }

    /** City prefs, like the web's X.prefs.cityKey/custom. */
    fun customCity(): PCity? {
        val s = App.sp.getString("prayer_custom", "") ?: ""
        if (s.isEmpty()) return null
        return try { val o = org.json.JSONObject(s); PCity("custom", o.getString("name"), "", o.getDouble("lat"), o.getDouble("lon"), o.getString("tz"), o.optString("method", "mwl")) } catch (e: Exception) { null }
    }
    fun selectedCity(p: Profile?): PCity? {
        val saved = App.sp.getString("prayer_city", "") ?: ""
        if (saved == "custom") customCity()?.let { return it }
        cities.firstOrNull { it.key == saved }?.let { return it }
        val n = normAr(p?.city ?: ""); if (n.isEmpty()) return null
        return cities.firstOrNull { normAr(it.name) == n }
    }
    fun selectCity(c: PCity) {
        App.sp.edit().putString("prayer_city", c.key).apply()
        if (c.key != "custom") App.sp.edit().putString("prayer_custom", "").apply()
    }
}
