package com.ghorbamasri.app

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

class SrcStatus(val source: String, val sourceName: String, val country: String, val lastOk: Long, val ok: Boolean)

/** Shared + imported jobs state, mirroring the web app's EXT.sb.SL jobs loader (own country first, then every page). */
object JobsRepo {
    val jobs = mutableStateListOf<Job>()
    var loadedAt by mutableStateOf(0L)
    var loading by mutableStateOf(false)
    var failed by mutableStateOf(false)
    var failAt = 0L
    var impFailed by mutableStateOf(false)
    var status = mutableStateListOf<SrcStatus>()
    /** Description-search hits: query to imported ids. */
    var descHits by mutableStateOf<Pair<String, Set<String>>?>(null)
    private var descTok = 0

    private const val CACHE_KEY = "sl_cache_jobs"

    fun load(scope: CoroutineScope, force: Boolean = false) {
        if (loading) return
        val fresh = loadedAt > 0 && System.currentTimeMillis() - loadedAt < 60000
        val recentFail = failed && System.currentTimeMillis() - failAt < 20000
        if (!force && (fresh || recentFail)) return
        loading = true
        scope.launch {
            val myC = App.profile?.country ?: ""
            val shared = withContext(Dispatchers.IO) { Api.sharedJobs() }
            if (shared == null) { failed = true; failAt = System.currentTimeMillis(); loading = false; return@launch }
            val all = ArrayList<Job>(shared)
            var impOk = true
            var firstShown = false
            if (myC.isNotEmpty()) {
                val p0 = withContext(Dispatchers.IO) { Api.importedJobs(myC, false, 0, 1000) }
                if (p0 != null && p0.size < 1000) {
                    all.addAll(p0)
                    all.sortByDescending { it.createdAt }
                    jobs.clear(); jobs.addAll(all)
                    loadedAt = System.currentTimeMillis(); failed = false
                    firstShown = true
                    val rest = withContext(Dispatchers.IO) { paged(myC, true) }
                    if (rest == null) impOk = false else all.addAll(rest)
                } else if (p0 == null) {
                    val rest = withContext(Dispatchers.IO) { paged("", false) }
                    if (rest == null) impOk = false else all.addAll(rest)
                } else {
                    all.addAll(p0)
                    val rest = withContext(Dispatchers.IO) { paged(myC, true) }
                    if (rest == null) impOk = false else all.addAll(rest)
                }
            } else {
                val rest = withContext(Dispatchers.IO) { paged("", false) }
                if (rest == null) impOk = false else all.addAll(rest)
            }
            val st = withContext(Dispatchers.IO) { Api.jobSourceStatus() }
            all.sortByDescending { it.createdAt }
            jobs.clear(); jobs.addAll(all)
            loadedAt = System.currentTimeMillis(); failed = false; impFailed = !impOk
            status.clear()
            st?.let { for (i in 0 until it.length()) { val o = it.getJSONObject(i)
                status.add(SrcStatus(o.optString("source"), o.optString("source_name"), o.optString("country"), parseTs(o.optString("last_ok")), o.optBoolean("ok"))) } }
            saveCache()
            loading = false
            if (!firstShown && jobs.isEmpty()) Unit
        }
    }

    private fun paged(country: String, neq: Boolean): List<Job>? {
        val out = ArrayList<Job>()
        var off = 0
        while (off < 8000) {
            val pg = Api.importedJobs(country, neq, off, 1000) ?: return if (off == 0) null else out
            out.addAll(pg)
            if (pg.size < 1000) break
            off += 1000
        }
        return out
    }

    private fun parseTs(s: String): Long = try {
        if (s.isEmpty() || s == "null") 0L else java.time.OffsetDateTime.parse(s).toInstant().toEpochMilli()
    } catch (e: Exception) { try { java.time.Instant.parse(s).toEpochMilli() } catch (e2: Exception) { 0L } }

    fun refresh(scope: CoroutineScope) { loadedAt = 0; load(scope, true) }

    fun ensure(scope: CoroutineScope) {
        if (jobs.isEmpty() && loadedAt == 0L && !loading) loadCache()
        load(scope)
    }

    /** Server-side description search, only when the user searches (descriptions are not in the list). */
    fun descSearch(scope: CoroutineScope, q: String) {
        val tok = ++descTok
        if (q.trim().isEmpty()) { descHits = null; return }
        scope.launch {
            val groups = Search.qGroups(q)
            val ids = withContext(Dispatchers.IO) { Api.descSearch(groups) }
            if (tok == descTok && ids != null) descHits = q to ids
        }
    }

    fun matchesQ(j: Job, q: String): Boolean {
        val hay = Search.normAr(j.title + " " + j.company + " " + j.country + " " + j.city + " " + j.field + " " + j.description)
        if (Search.qMatch(hay, Search.qGroups(q))) return true
        val dh = descHits
        return j.imported && dh != null && dh.first == q && dh.second.contains(j.id.removePrefix("imp-"))
    }

    private fun saveCache() {
        try {
            val a = JSONArray()
            jobs.take(600).forEach { j ->
                a.put(JSONObject().put("id", j.id).put("title", j.title).put("country", j.country).put("city", j.city).put("field", j.field)
                    .put("type", j.type).put("salary", j.salary).put("hours", j.hours).put("createdAt", j.createdAt).put("author", j.author)
                    .put("shared", j.shared).put("imported", j.imported).put("company", j.company).put("url", j.url).put("remote", j.remote)
                    .put("source", j.source).put("description", j.description).put("contact", j.contact).put("userId", j.userId)
                    .put("area", j.area).put("fetchedAt", j.fetchedAt))
            }
            App.sp.edit().putString(CACHE_KEY, a.toString()).apply()
        } catch (e: Exception) {}
    }
    private fun loadCache() {
        try {
            val a = JSONArray(App.sp.getString(CACHE_KEY, "[]"))
            val out = ArrayList<Job>()
            for (i in 0 until a.length()) { val o = a.getJSONObject(i)
                out.add(Job(o.optString("id"), o.optString("title"), o.optString("country"), o.optString("city"), o.optString("field"),
                    o.optString("type"), o.optString("salary"), o.optString("hours"), o.optLong("createdAt"), o.optString("author"),
                    o.optBoolean("shared"), o.optBoolean("imported"), o.optString("company"), o.optString("url"), o.optBoolean("remote"),
                    o.optString("source"), o.optString("description"), o.optString("contact"), o.optString("userId"), o.optString("area"),
                    null, null, o.optLong("fetchedAt"))) }
            if (out.isNotEmpty()) { jobs.clear(); jobs.addAll(out) }
        } catch (e: Exception) {}
    }

    /** New-in-country ids since last visit (job alerts badge), like the web app's jaNewList. */
    fun newInCountry(country: String): List<Job> {
        if (country.isEmpty()) return emptyList()
        val m = try { JSONObject(App.sp.getString("gh_jobseen_v1", "{}")) } catch (e: Exception) { JSONObject() }
        val seen = if (m.has(country)) m.optLong(country) else System.currentTimeMillis() - 86400000
        return jobs.filter { it.country == country && (if (it.fetchedAt > 0) it.fetchedAt else it.createdAt) > seen }
    }
    fun markSeen(country: String) {
        if (country.isEmpty()) return
        val m = try { JSONObject(App.sp.getString("gh_jobseen_v1", "{}")) } catch (e: Exception) { JSONObject() }
        m.put(country, System.currentTimeMillis())
        App.sp.edit().putString("gh_jobseen_v1", m.toString()).apply()
    }
}
