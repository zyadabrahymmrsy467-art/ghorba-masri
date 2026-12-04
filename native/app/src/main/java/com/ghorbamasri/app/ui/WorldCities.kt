package com.ghorbamasri.app.ui

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/**
 * Every city the app knows, country by country, biggest city first.
 * Bundled from GeoNames (all cities over 15,000 people, 73 countries, ~29k cities),
 * with the Arabic names the app already had applied where they match.
 */
object WorldCities {
    private var data: JSONObject? = null

    fun load(ctx: Context) {
        if (data != null) return
        data = try { JSONObject(ctx.assets.open("cities_world.json").bufferedReader().readText()) } catch (e: Exception) { JSONObject() }
    }

    fun citiesOf(country: String): JSONArray? {
        val d = data ?: return null
        return d.optJSONArray(country)
    }

    /** Pairs of (what to show, what to store as the city) for a country, filtered by the search box. */
    fun search(country: String, q: String, limit: Int = 60): List<Pair<String, String>> {
        val arr = citiesOf(country) ?: return emptyList()
        val needle = norm(q)
        val out = ArrayList<Pair<String, String>>()
        for (i in 0 until arr.length()) {
            val p = arr.optJSONArray(i) ?: continue
            val a = p.optString(0); val e = p.optString(1)
            if (e.isEmpty() && a.isEmpty()) continue
            val display = if (a.isNotEmpty()) a else e
            if (needle.isNotEmpty() && !norm(display).contains(needle) && !norm(e).contains(needle)) continue
            out.add(display to (if (a.isNotEmpty()) a else e))
            if (out.size >= limit) break
        }
        return out
    }

    fun count(country: String): Int = citiesOf(country)?.length() ?: 0

    /** Arabic-aware normalisation: strips accents and Arabic diacritics so search matches what people type. */
    fun norm(s: String): String {
        val plain = java.text.Normalizer.normalize(s, java.text.Normalizer.Form.NFKD)
        val b = StringBuilder()
        for (raw in plain) {
            if (raw in '\u064B'..'\u065F' || raw == '\u0670') continue
            val ch = when (raw) {
                'أ', 'إ', 'آ', 'ٱ' -> 'ا'
                'ة' -> 'ه'
                'ى' -> 'ي'
                'ؤ' -> 'و'
                'ئ' -> 'ي'
                else -> raw
            }
            if (ch.isLetterOrDigit()) b.append(ch.lowercaseChar())
        }
        return b.toString()
    }
}
