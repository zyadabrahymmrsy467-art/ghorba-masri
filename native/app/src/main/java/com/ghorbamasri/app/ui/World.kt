package com.ghorbamasri.app.ui

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.ghorbamasri.app.*
import org.json.JSONArray
import org.json.JSONObject

/** "من كل العالم" feed: on-device posts by country, like the web's world store. */
object WorldRepo {
    val BASE = listOf("السعودية", "الإمارات", "الكويت", "قطر", "ألمانيا", "كندا")
    class Post(val o: JSONObject) {
        val id = o.optString("id"); val kind = o.optString("kind", "post"); val author = o.optString("author")
        val country = o.optString("country"); val city = o.optString("city"); val body = o.optString("body")
        var likes = o.optInt("likes"); var likedByMe = o.optBoolean("likedByMe"); val createdAt = o.optLong("createdAt")
        val mine get() = author.endsWith("(أنت)")
    }
    var country by mutableStateOf("")
    var tick by mutableStateOf(0)

    var seed: List<Post>? = null // preview/test override
    fun items(): List<Post> {
        tick
        seed?.let { return it.filter { p -> country.isEmpty() || p.country == country }.sortedByDescending { p -> p.createdAt } }
        val a = try { JSONArray(App.sp.getString("ghorba_world", "[]")) } catch (e: Exception) { JSONArray() }
        return (0 until a.length()).mapNotNull { a.optJSONObject(it) }.map { Post(it) }
            .filter { country.isEmpty() || it.country == country }.sortedByDescending { it.createdAt }
    }
    fun countries(): List<String> {
        val a = try { JSONArray(App.sp.getString("ghorba_world", "[]")) } catch (e: Exception) { JSONArray() }
        val extra = (0 until a.length()).mapNotNull { a.optJSONObject(it)?.optString("country") }.filter { it.isNotEmpty() && !BASE.contains(it) }.distinct()
        return BASE + extra
    }
    private fun persist(list: List<JSONObject>) {
        val a = JSONArray(); list.forEach { a.put(it) }
        App.sp.edit().putString("ghorba_world", a.toString()).apply(); tick++
    }
    private fun all(): MutableList<JSONObject> {
        val a = try { JSONArray(App.sp.getString("ghorba_world", "[]")) } catch (e: Exception) { JSONArray() }
        return (0 until a.length()).mapNotNull { a.optJSONObject(it) }.toMutableList()
    }
    fun add(kind: String, country: String, city: String, body: String) {
        val l = all()
        l.add(JSONObject().put("id", "w" + System.currentTimeMillis().toString(36)).put("kind", kind)
            .put("author", ((App.profile?.name ?: "").ifEmpty { "أنا" }) + " (أنت)").put("country", country).put("city", city)
            .put("body", body).put("likes", 0).put("likedByMe", false).put("createdAt", System.currentTimeMillis()))
        persist(l)
    }
    fun toggleLike(id: String) {
        val l = all()
        val w = l.firstOrNull { it.optString("id") == id } ?: return
        if (w.optBoolean("likedByMe")) { w.put("likes", maxOf(0, w.optInt("likes") - 1)); w.put("likedByMe", false) }
        else { w.put("likes", w.optInt("likes") + 1); w.put("likedByMe", true) }
        persist(l)
    }
    fun delete(id: String) = persist(all().filter { it.optString("id") != id })
}

@Composable
fun WorldScreen(scroll: Int = 0) {
    val p = LocalPal.current
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        GText(t("من كل العالم", "From around the world"), p.text, 23f, FontWeight.ExtraBold, Modifier.padding(bottom = 6.dp))
        GCard { GText(t("منشورات وأخبار من مصريين في دول مختلفة.", "Posts and news from Egyptians in different countries."), p.muted, 13f) }
        Btn(t("منشور جديد", "New post"), true, { Ui.show { WorldPostForm() } }, Modifier.padding(bottom = 10.dp), small = false)
        Chips(listOf(t("كل الدول", "All countries")) + WorldRepo.countries(), if (WorldRepo.country.isEmpty()) t("كل الدول", "All countries") else WorldRepo.country) {
            WorldRepo.country = if (it == t("كل الدول", "All countries")) "" else it
        }
        val list = WorldRepo.items()
        if (list.isEmpty()) Empty(t("لا توجد منشورات من هذه الدولة بعد.", "No posts from this country yet."))
        list.forEach { w -> WorldCard(w) }
    }
}

@Composable
fun WorldCard(w: WorldRepo.Post) {
    val p = LocalPal.current
    GCard {
        Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            GText(w.author, p.text, 14f, FontWeight.Bold, Modifier.weight(1f))
            Badge(if (w.kind == "news") t("خبر", "News") else t("منشور", "Post"))
        }
        Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            GIcon("pin", p.muted, 13.dp)
            GText(w.country + (if (w.city.isNotEmpty()) " - " + w.city else "") + " · " + timeAgo(w.createdAt), p.muted, 12f)
        }
        GText(w.body, p.text, 14f, lineHeight = 21f, modifier = Modifier.padding(top = 6.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(14.dp), modifier = Modifier.padding(top = 8.dp)) {
            Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp),
                modifier = Modifier.clickable { WorldRepo.toggleLike(w.id) }) {
                GIcon(if (w.likedByMe) "heartfill" else "heart", if (w.likedByMe) p.primary else p.muted, 16.dp)
                GText("${w.likes}", p.muted, 13f)
            }
            GText(if (Store.isSaved("world", w.id)) t("إلغاء الحفظ") else t("حفظ"), p.muted, 13f, modifier = Modifier.clickable {
                val now = Store.toggle("world", w.id); Ui.toast(if (now) "تم الحفظ" else "تم إلغاء الحفظ", if (now) "Saved" else "Unsaved")
            })
            if (w.mine) GText(t("حذف", "Delete"), p.danger, 13f, modifier = Modifier.clickable { WorldRepo.delete(w.id); Ui.toast("تم الحذف", "Deleted") })
        }
    }
}

@Composable
fun WorldPostForm() {
    val p = LocalPal.current
    val def = if (WorldRepo.country.isNotEmpty()) WorldRepo.country else if (WorldRepo.BASE.contains(App.profile?.country)) App.profile!!.country else ""
    var country by remember { mutableStateOf(def) }
    var city by remember { mutableStateOf("") }
    var kind by remember { mutableStateOf("post") }
    var body by remember { mutableStateOf("") }
    ModalTitle(t("منشور جديد", "New post"))
    GText(t("سيُحفظ على جهازك فقط.", "Saved on this device only."), p.muted, 12f, modifier = Modifier.padding(bottom = 8.dp))
    Field(t("الدولة", "Country")) { TextBox(country, { country = it.take(30) }) }
    Field(t("المدينة (اختياري)", "City (optional)")) { TextBox(city, { city = it.take(30) }) }
    Field(t("النوع", "Type")) { GSelect(kind, listOf("post", "news"), { kind = it }) { k -> if (k == "news") t("خبر", "News") else t("منشور", "Post") } }
    Field(t("النص", "Text")) { TextBox(body, { body = it.take(500) }) }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
        Btn(t("نشر", "Publish"), true, {
            if (body.trim().isEmpty() || country.trim().isEmpty()) return@Btn
            WorldRepo.add(kind, country.trim(), city.trim(), body.trim())
            WorldRepo.country = ""; Ui.close(); Ui.toast("تم النشر", "Published")
        })
        Btn(t("إلغاء", "Cancel"), false, { Ui.close() })
    }
}
