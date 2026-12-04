package com.ghorbamasri.app

import androidx.compose.runtime.mutableStateListOf
import org.json.JSONArray
import org.json.JSONObject

class SavedItem(val id: String, val type: String, val itemId: String, val savedAt: Long)

/** Local (on-device) lists, same as the web app's IndexedDB stores. */
object Store {
    val saved = mutableStateListOf<SavedItem>()
    fun load() {
        saved.clear()
        try { val a = JSONArray(App.sp.getString("saved", "[]")); for (i in 0 until a.length()) { val o = a.getJSONObject(i); saved.add(SavedItem(o.getString("id"), o.getString("type"), o.getString("itemId"), o.optLong("savedAt"))) } } catch (e: Exception) {}
    }
    private fun persist() {
        val a = JSONArray(); saved.forEach { a.put(JSONObject().put("id", it.id).put("type", it.type).put("itemId", it.itemId).put("savedAt", it.savedAt)) }
        App.sp.edit().putString("saved", a.toString()).apply()
    }
    fun isSaved(type: String, id: String) = saved.any { it.type == type && it.itemId == id }
    /** Returns true when the item is now saved. */
    fun toggle(type: String, id: String): Boolean {
        val ex = saved.firstOrNull { it.type == type && it.itemId == id }
        if (ex != null) { saved.remove(ex); persist(); return false }
        saved.add(SavedItem(java.util.UUID.randomUUID().toString(), type, id, System.currentTimeMillis())); persist(); return true
    }
    fun unsave(id: String) { saved.removeAll { it.id == id }; persist() }
    fun addLog(key: String, o: JSONObject) {
        val a = try { JSONArray(App.sp.getString(key, "[]")) } catch (e: Exception) { JSONArray() }
        a.put(o); App.sp.edit().putString(key, a.toString()).apply()
    }
}
