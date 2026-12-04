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

/** Shared housing state, mirroring the web app's EXT.sb.SL housing loader. */
object HousingRepo {
    val items = mutableStateListOf<Housing>()
    var loadedAt by mutableStateOf(0L)
    var loading by mutableStateOf(false)
    var failed by mutableStateOf(false)
    var failAt = 0L
    private const val CACHE_KEY = "sl_cache_housing"

    fun load(scope: CoroutineScope, force: Boolean = false) {
        if (loading) return
        val fresh = loadedAt > 0 && System.currentTimeMillis() - loadedAt < 60000
        val recentFail = failed && System.currentTimeMillis() - failAt < 20000
        if (!force && (fresh || recentFail)) return
        loading = true
        scope.launch {
            val t = withContext(Dispatchers.IO) { Sb.token() }
            val list = withContext(Dispatchers.IO) { Api.housing(t) }
            if (list == null) { failed = true; failAt = System.currentTimeMillis(); loading = false; return@launch }
            items.clear(); items.addAll(list)
            loadedAt = System.currentTimeMillis(); failed = false
            saveCache()
            loading = false
        }
    }
    fun refresh(scope: CoroutineScope) { loadedAt = 0; load(scope, true) }
    fun ensure(scope: CoroutineScope) {
        if (items.isEmpty() && loadedAt == 0L && !loading) loadCache()
        load(scope)
    }
    private fun saveCache() {
        try {
            val a = JSONArray()
            items.take(100).forEach { h ->
                val o = JSONObject().put("id", h.id).put("title", h.title).put("country", h.country).put("city", h.city).put("kind", h.kind)
                    .put("price", h.price).put("availableFrom", h.availableFrom).put("furnished", h.furnished).put("author", h.author)
                    .put("byTeam", h.byTeam).put("createdAt", h.createdAt).put("description", h.description).put("contact", h.contact)
                    .put("userId", h.userId).put("area", h.area).put("phone", h.phone)
                if (h.rooms != null) o.put("rooms", h.rooms); if (h.sizeM2 != null) o.put("sizeM2", h.sizeM2)
                val ph = JSONArray(); h.photos.forEach { ph.put(it) }; o.put("photos", ph)
                a.put(o)
            }
            App.sp.edit().putString(CACHE_KEY, a.toString()).apply()
        } catch (e: Exception) {}
    }
    private fun loadCache() {
        try {
            val a = JSONArray(App.sp.getString(CACHE_KEY, "[]"))
            val out = ArrayList<Housing>()
            for (i in 0 until a.length()) { val o = a.getJSONObject(i)
                val ph = ArrayList<String>(); o.optJSONArray("photos")?.let { p -> for (j in 0 until p.length()) ph.add(p.getString(j)) }
                out.add(Housing(o.optString("id"), o.optString("title"), o.optString("country"), o.optString("city"), o.optString("kind"),
                    o.optString("price"), ph, if (o.has("rooms")) o.optInt("rooms") else null, if (o.has("sizeM2")) o.optInt("sizeM2") else null,
                    o.optString("availableFrom"), o.optString("furnished"), o.optString("author"), o.optBoolean("byTeam"), o.optLong("createdAt"),
                    o.optString("description"), o.optString("contact"), o.optString("userId"), o.optString("area"), o.optString("phone")))
            }
            if (out.isNotEmpty()) { items.clear(); items.addAll(out) }
        } catch (e: Exception) {}
    }
}
