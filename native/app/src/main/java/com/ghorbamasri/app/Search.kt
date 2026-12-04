package com.ghorbamasri.app

import org.json.JSONObject

/** Ports of the web app's search helpers: Arabic normalisation, query translation groups, city aliases, listing language guess. */
object Search {
    fun normAr(s: String): String = s.lowercase().replace(Regex("[\\u064B-\\u0652\\u0640]"), "").replace(Regex("[أإآ]"), "ا").replace("ة", "ه").replace("ى", "ي")

    private val QT: Map<String, List<String>> by lazy {
        val m = LinkedHashMap<String, List<String>>()
        for (key in listOf("QT_RAW", "QT_CITIES")) {
            val o = App.data.getJSONObject(key); val it = o.keys()
            while (it.hasNext()) { val k = it.next(); val a = o.getJSONArray(k); m[normAr(k)] = (0 until a.length()).map { i -> normAr(a.getString(i)) } }
        }
        m
    }
    private val phrases: List<String> by lazy { QT.keys.filter { it.contains(' ') }.sortedByDescending { it.length } }

    fun qGroups(raw: String): List<List<String>> {
        var q = normAr(raw).replace(Regex("\\s+"), " ").trim(); if (q.isEmpty()) return emptyList()
        val groups = ArrayList<List<String>>()
        for (p in phrases) if (q.contains(p)) { groups.add(listOf(p) + QT[p]!!); q = q.replaceFirst(p, " ") }
        for (t in q.split(Regex("\\s+")).filter { it.isNotEmpty() }) {
            val alts = arrayListOf(t)
            val bare = if (t.length > 3 && t.startsWith("ال")) t.substring(2) else t
            for ((k, v) in QT) if (!k.contains(' ') && k.length >= 3 && (bare == k || (bare.length > k.length && bare.startsWith(k) && bare.length - k.length <= 3))) alts.addAll(v)
            groups.add(alts)
        }
        return groups
    }
    fun qMatch(hay: String, groups: List<List<String>>) = groups.all { g -> g.any { hay.contains(it) } }

    private val cityAlias: Map<String, List<String>> by lazy {
        val o = App.data.getJSONObject("CITY_ALIAS"); val m = HashMap<String, List<String>>(); val it = o.keys()
        while (it.hasNext()) { val k = it.next(); val a = o.getJSONArray(k); m[k] = (0 until a.length()).map { i -> a.getString(i) } }
        m
    }
    fun cityMatch(cityVal: String?, want: String): Boolean {
        val c = (cityVal ?: "").lowercase(); val w = want.lowercase()
        if (c.contains(w)) return true
        return (cityAlias[w] ?: emptyList()).any { c.contains(it) }
    }

    private fun rx(key: String): Regex {
        val o = App.data.getJSONObject(key)
        return Regex(o.getString("src"), if (o.getString("flags").contains("i")) setOf(RegexOption.IGNORE_CASE) else emptySet())
    }
    private val jlEn by lazy { rx("JL_EN") }
    private val jlLocal by lazy { rx("JL_LOCAL") }
    fun jobTitleLang(title: String): String {
        if (Regex("[\\u0600-\\u06FF]").containsMatchIn(title)) return "ar"
        val t2 = title.replace(Regex("\\(\\s*[mwdx*]\\s*[/|*]\\s*[mwdx*](?:\\s*[/|*]\\s*[mwdx*])?\\s*\\)", RegexOption.IGNORE_CASE), " ").replace(Regex("\\b[mwd]/[mwd](?:/[mwd])?\\b", RegexOption.IGNORE_CASE), " ")
        val loc = jlLocal.containsMatchIn(t2); val en = jlEn.containsMatchIn(t2)
        return if (en && !loc) "en" else if (loc && !en) "local" else ""
    }
}
