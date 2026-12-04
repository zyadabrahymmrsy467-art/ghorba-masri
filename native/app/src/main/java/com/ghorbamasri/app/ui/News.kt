package com.ghorbamasri.app.ui

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.ghorbamasri.app.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

/** News (أخبار بلدي): live RSS via rss2json like the web, plus on-device user items. */
object NewsRepo {
    class Feed(val key: String, val url: String, val scope: String, val gov: String, val country: String, val src: String, val raw: Boolean)
    class Item(val id: String, val kind: String, val scope: String, val country: String, val gov: String, val city: String, val village: String,
               val title: String, val content: String, val source: String, val ts: Long, val link: String, val live: Boolean, val mine: Boolean)

    var tab by mutableStateOf(App.sp.getString("ghorba_news_tab", "all") ?: "all")
    var country by mutableStateOf(App.sp.getString("ghorba_news_country", "") ?: "")
    val cache = mutableStateMapOf<String, Pair<Long, List<Item>>>()
    var loading by mutableStateOf(false)
    var error by mutableStateOf("")
    var lastAttempt = 0L
    var tick by mutableStateOf(0)
    private const val TTL = 10 * 60 * 1000L
    private const val PROXY = "https://api.rss2json.com/v1/api.json?rss_url="

    fun prefs(): JSONObject {
        val d = App.sp.getString("ghorba_news_prefs", null)
        if (d != null) try { return JSONObject(d) } catch (e: Exception) {}
        val p = App.profile
        return JSONObject().put("enabled", true).put("gov", p?.homeGovernorate ?: "").put("city", p?.homeCity ?: "").put("village", "")
    }
    fun savePrefs(o: JSONObject) { App.sp.edit().putString("ghorba_news_prefs", o.toString()).apply(); tick++ }

    fun chooseTab(v: String) { tab = v; App.sp.edit().putString("ghorba_news_tab", v).apply(); load(null, false) }
    fun chooseCountry(v: String) { country = v; App.sp.edit().putString("ghorba_news_country", v).apply(); load(null, false) }

    fun feeds(): List<Feed> {
        val p = prefs(); val out = ArrayList<Feed>()
        if (tab != "abroad") {
            out.add(Feed("eg-youm7-65", "https://www.youm7.com/rss/SectionRss?SectionID=65", "egypt", "", "", "اليوم السابع", true))
            out.add(Feed("eg-youm7-203", "https://www.youm7.com/rss/SectionRss?SectionID=203", "egypt", "", "", "اليوم السابع", true))
            out.add(Feed("eg-egyind", "https://www.egyptindependent.com/feed/", "egypt", "", "", "Egypt Independent", true))
            out.add(Feed("eg-dne", "https://www.dailynewsegypt.com/feed/", "egypt", "", "", "Daily News Egypt", true))
            val gov = p.optString("gov")
            if (p.optBoolean("enabled") && gov.isNotEmpty())
                out.add(Feed("gov-" + gov, "https://news.google.com/rss/search?q=" + java.net.URLEncoder.encode("محافظة $gov when:7d", "UTF-8") + "&hl=ar&gl=EG&ceid=EG:ar", "egypt", gov, "", "Google News", false))
        }
        if (tab != "egypt") {
            val c = country
            out.add(Feed("ab-" + c.ifEmpty { "all" }, "https://news.google.com/rss/search?q=" + java.net.URLEncoder.encode((if (c.isNotEmpty()) "المصريين في $c" else "المصريين بالخارج") + " when:7d", "UTF-8") + "&hl=ar&gl=EG&ceid=EG:ar", "abroad", "", c, "Google News", false))
        }
        return out
    }

    private fun plainText(h: String): String {
        var s = h.replace(Regex("<[^>]+>"), " ").replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", "\"").replace("&#39;", "'").replace("&nbsp;", " ")
        return s.replace(Regex("\\s+"), " ").trim()
    }
    private fun safeUrl(u: String) = if (Regex("^https?://", RegexOption.IGNORE_CASE).matches(u)) u else ""

    private fun parseItems(d: JSONObject, f: Feed): List<Item> {
        val a = d.optJSONArray("items") ?: return emptyList()
        val out = ArrayList<Item>()
        for (i in 0 until minOf(a.length(), 10)) {
            val it = a.optJSONObject(i) ?: continue
            var title = plainText(it.optString("title")); var source = f.src
            if (!f.raw) { val k = title.lastIndexOf(" - "); if (k > 10) { source = title.substring(k + 3).trim().ifEmpty { source }; title = title.substring(0, k).trim() } }
            val ts = try { java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", java.util.Locale.US).apply { timeZone = java.util.TimeZone.getTimeZone("UTC") }.parse(it.optString("pubDate").replace(" ", "T"))?.time ?: 0L } catch (e: Exception) { 0L }
            val content = if (f.raw) plainText(it.optString("description")).take(180) else ""
            if (title.isEmpty()) continue
            out.add(Item(f.key + "-" + i, "news", f.scope, f.country, f.gov, "", "", title, content, source, ts, safeUrl(it.optString("link")), true, false))
        }
        return out
    }

    fun load(scope: kotlinx.coroutines.CoroutineScope?, force: Boolean) {
        if (loading) return
        val fs = feeds().filter { force || (cache[it.key]?.first ?: 0L) < System.currentTimeMillis() - TTL }
        if (fs.isEmpty()) return
        if (!force && System.currentTimeMillis() - lastAttempt < (if (fs.any { cache[it.key] == null }) 8000 else 30000)) return
        if (scope == null) return
        loading = true; lastAttempt = System.currentTimeMillis(); error = ""
        scope.launch {
            var okCount = 0
            for (f in fs) {
                val r = withContext(Dispatchers.IO) { httpGet(PROXY + java.net.URLEncoder.encode(f.url, "UTF-8")) }
                if (r != null) try {
                    val d = JSONObject(r)
                    if (d.optString("status") == "ok") { cache[f.key] = System.currentTimeMillis() to parseItems(d, f); okCount++; continue }
                } catch (e: Exception) {}
            }
            if (okCount < fs.size) error = if (okCount > 0) t("تعذر تحديث بعض المصادر.", "Some sources could not be updated.") else t("تعذر الاتصال بمصادر الأخبار. تأكد من الإنترنت.", "Could not reach the news sources. Check your connection.")
            loading = false; tick++
        }
    }

    // on-device user items
    fun userItems(): List<Item> {
        val a = try { JSONArray(App.sp.getString("ghorba_news", "[]")) } catch (e: Exception) { JSONArray() }
        val out = ArrayList<Item>()
        for (i in 0 until a.length()) {
            val o = a.optJSONObject(i) ?: continue
            out.add(Item(o.optString("id"), o.optString("kind", "news"), o.optString("scope", "egypt"), o.optString("country"), o.optString("gov"), o.optString("city"), o.optString("village"),
                o.optString("title"), o.optString("content"), o.optString("source"), o.optLong("createdAt"), "", false, true))
        }
        return out
    }
    fun addUser(o: JSONObject) {
        val a = try { JSONArray(App.sp.getString("ghorba_news", "[]")) } catch (e: Exception) { JSONArray() }
        o.put("id", "n" + System.currentTimeMillis().toString(36)); o.put("createdAt", System.currentTimeMillis())
        a.put(o); App.sp.edit().putString("ghorba_news", a.toString()).apply(); tick++
    }
    fun deleteUser(id: String) {
        val a = try { JSONArray(App.sp.getString("ghorba_news", "[]")) } catch (e: Exception) { JSONArray() }
        val out = JSONArray(); for (i in 0 until a.length()) if (a.optJSONObject(i)?.optString("id") != id) out.put(a.get(i))
        App.sp.edit().putString("ghorba_news", out.toString()).apply(); tick++
    }

    private fun matchesEgypt(n: Item): Boolean {
        val p = prefs()
        if (!p.optBoolean("enabled") || p.optString("gov").isEmpty()) return true
        if (n.gov.isEmpty()) return true
        if (n.gov != p.optString("gov")) return false
        if (p.optString("city").isNotEmpty() && n.city.isNotEmpty() && n.city != p.optString("city")) return false
        if (p.optString("village").isNotEmpty() && n.village.isNotEmpty() && n.village != p.optString("village")) return false
        return true
    }
    fun visible(): List<Item> {
        tick
        fun keep(n: Item): Boolean {
            if (tab == "egypt" && n.scope != "egypt") return false
            if (tab == "abroad" && n.scope != "abroad") return false
            if (n.scope == "egypt" && !matchesEgypt(n)) return false
            if (n.scope == "abroad" && country.isNotEmpty() && n.country != country) return false
            return true
        }
        val liveItems = ArrayList<Item>()
        feeds().forEach { f -> cache[f.key]?.second?.let { liveItems.addAll(it) } }
        val seen = HashSet<String>()
        val liveF = liveItems.filter { keep(it) && seen.add(it.title) }.sortedByDescending { it.ts }.take(40)
        val user = userItems().filter { keep(it) }
        return (liveF + user).sortedByDescending { it.ts }
    }
    fun statusText(): String {
        val times = feeds().mapNotNull { cache[it.key]?.first }
        return when {
            loading -> t("جارٍ التحديث...", "Updating...")
            times.isNotEmpty() -> t("آخر تحديث: ", "Last update: ") + timeAgo(times.min())
            else -> t("لم يتم التحديث بعد", "Not updated yet")
        }
    }
}

@Composable
fun NewsScreen(scroll: Int = 0) {
    val p = LocalPal.current
    val scope = rememberCoroutineScope()
    LaunchedEffect(Unit) { NewsRepo.load(scope, false) }
    val tk = NewsRepo.tick
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        GText(t("أخبار بلدي", "Home news"), p.text, 23f, FontWeight.ExtraBold, Modifier.padding(bottom = 6.dp))
        GCard {
            GText(t("الأخبار الحية تُجلب من مصادر خارجية عبر خدمة RSS وقد تتأخر أو تتعطل. اضغط «فتح المصدر» لقراءة الخبر كاملًا من موقعه.", "Live news is fetched from external sources over RSS and may lag or fail. Tap 'Open source' to read the full story."), p.muted, 13f)
        }
        Chips(listOf(t("الكل", "All"), t("أخبار مصر", "Egypt news"), t("أخبار المصريين بالخارج", "Egyptians abroad")),
            when (NewsRepo.tab) { "egypt" -> t("أخبار مصر", "Egypt news"); "abroad" -> t("أخبار المصريين بالخارج", "Egyptians abroad"); else -> t("الكل", "All") }) { label ->
            NewsRepo.chooseTab(when (label) { t("أخبار مصر", "Egypt news") -> "egypt"; t("أخبار المصريين بالخارج", "Egyptians abroad") -> "abroad"; else -> "all" })
        }
        if (NewsRepo.tab != "egypt") {
            Field(t("دولة المصريين بالخارج", "Egyptians-abroad country")) {
                val cs = App.data.getJSONArray("COUNTRIES")
                val opts = listOf("") + (0 until cs.length()).map { cs.getString(it) }.filter { it != "مصر" }
                GSelect(NewsRepo.country, opts, { NewsRepo.chooseCountry(it) }) { if (it.isEmpty()) t("كل الدول", "All countries") else it }
            }
        }
        if (NewsRepo.tab != "abroad") NewsPrefsCard()
        Row(Modifier.fillMaxWidth().padding(vertical = 8.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
            GText(NewsRepo.statusText() + (if (NewsRepo.error.isNotEmpty()) " — " + NewsRepo.error else ""), p.muted, 12f, modifier = Modifier.weight(1f))
            Btn(t("تحديث الآن", "Refresh now"), false, { NewsRepo.load(scope, true) })
        }
        Btn("+ " + t("إضافة محتوى", "Add content"), false, { Ui.show { AddNewsForm() } }, Modifier.padding(bottom = 10.dp))
        val items = NewsRepo.visible()
        if (items.isEmpty()) Empty(if (NewsRepo.loading) t("جارٍ تحميل الأخبار...", "Loading news...") else t("لا توجد أخبار لعرضها.", "No news to show."))
        items.forEach { NewsCard(it) }
    }
}

@Composable
fun NewsPrefsCard() {
    val p = LocalPal.current
    val pr = NewsRepo.prefs()
    var open by remember { mutableStateOf(!(pr.optBoolean("enabled") && pr.optString("gov").isNotEmpty())) }
    GCard {
        Row(Modifier.fillMaxWidth().clickable { open = !open }, horizontalArrangement = Arrangement.SpaceBetween) {
            GText(t("تخصيص أخبار مصر لمنطقتي", "Customize Egypt news for my area") + (if (pr.optBoolean("enabled") && pr.optString("gov").isNotEmpty()) " (" + pr.optString("gov") + ")" else ""), p.text, 14f, FontWeight.Bold)
            GIcon("chev-down", p.muted, 16.dp)
        }
        if (open) {
            Spacer(Modifier.height(8.dp))
            var gov by remember { mutableStateOf(pr.optString("gov")) }
            var city by remember { mutableStateOf(pr.optString("city")) }
            var village by remember { mutableStateOf(pr.optString("village")) }
            var enabled by remember { mutableStateOf(pr.optBoolean("enabled")) }
            Field(t("المحافظة", "Governorate")) {
                val gs = App.data.getJSONArray("EGYPT_GOVERNORATES")
                GSelect(gov, listOf("") + (0 until gs.length()).map { gs.getString(it) }, { gov = it }) { if (it.isEmpty()) t("بدون تحديد", "Not set") else it }
            }
            Field(t("المدينة أو المركز (اختياري)", "City (optional)")) { TextBox(city, { city = it.take(40) }) }
            Field(t("القرية أو المنطقة (اختياري)", "Village (optional)")) { TextBox(village, { village = it.take(40) }) }
            Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 8.dp)) {
                androidx.compose.material3.Checkbox(checked = enabled, onCheckedChange = { enabled = it }); GText(t("تفعيل التخصيص", "Enable customization"), p.text, 14f)
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Btn(t("حفظ التخصيص", "Save"), true, {
                    NewsRepo.savePrefs(JSONObject().put("enabled", enabled).put("gov", gov).put("city", city.trim()).put("village", village.trim()))
                    Ui.toast("تم حفظ التخصيص", "Customization saved"); NewsRepo.load(null, false)
                })
                Btn(t("مسح وإخفاء", "Clear and hide"), false, {
                    NewsRepo.savePrefs(JSONObject().put("enabled", false).put("gov", "").put("city", "").put("village", ""))
                    Ui.toast("تم إخفاء التخصيص", "Customization cleared")
                })
            }
        }
    }
}

@Composable
fun NewsCard(n: NewsRepo.Item) {
    val p = LocalPal.current
    GCard {
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Badge(when (n.kind) { "alert" -> t("تنبيه مهم", "Important alert"); "post" -> t("منشور مستخدم", "User post"); else -> t("خبر", "News") })
            if (n.live) Badge(t("مصدر مباشر", "Live source"))
        }
        GText(n.title, p.text, 15f, FontWeight.Bold, Modifier.padding(top = 6.dp))
        if (n.content.isNotEmpty()) GText(n.content, p.text, 14f, lineHeight = 21f, modifier = Modifier.padding(top = 4.dp))
        val whenS = if (n.ts > 0) timeAgo(n.ts) else ""
        val place = if (n.scope == "abroad") n.country else listOf(n.gov, n.city, n.village).filter { it.isNotEmpty() }.joinToString(" - ")
        GText((if (n.source.isNotEmpty()) t("المصدر: ", "Source: ") + n.source else "") + (if (n.source.isNotEmpty() && whenS.isNotEmpty()) " — " else "") + whenS + (if (place.isNotEmpty()) " · " + place else ""), p.muted, 12f, modifier = Modifier.padding(top = 4.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
            if (n.link.isNotEmpty()) Btn(t("فتح المصدر", "Open source"), false, { openUrl(n.link) })
            if (!n.live) Btn(if (Store.isSaved("news", n.id)) t("إلغاء الحفظ") else t("حفظ"), false, {
                val now = Store.toggle("news", n.id); Ui.toast(if (now) "تم الحفظ" else "تم إلغاء الحفظ", if (now) "Saved" else "Unsaved")
            })
            if (n.mine) Btn(t("حذف", "Delete"), false, { NewsRepo.deleteUser(n.id); Store.unsave(Store.saved.firstOrNull { it.type == "news" && it.itemId == n.id }?.id ?: ""); Ui.toast("تم الحذف", "Deleted") })
        }
    }
}

@Composable
fun AddNewsForm() {
    val p = LocalPal.current
    var kind by remember { mutableStateOf("news") }
    var scope by remember { mutableStateOf(if (NewsRepo.tab == "abroad") "abroad" else "egypt") }
    var country by remember { mutableStateOf(NewsRepo.country) }
    var gov by remember { mutableStateOf("") }
    var city by remember { mutableStateOf("") }
    var village by remember { mutableStateOf("") }
    var title by remember { mutableStateOf("") }
    var content by remember { mutableStateOf("") }
    var source by remember { mutableStateOf("") }
    ModalTitle(t("إضافة محتوى", "Add content"))
    GText(t("سيُحفظ على جهازك فقط، ويظهر بعلامة نوعه.", "Saved on this device only, shown with its type badge."), p.muted, 12f, modifier = Modifier.padding(bottom = 8.dp))
    Field(t("النوع", "Type")) { GSelect(kind, listOf("news", "post", "alert"), { kind = it }) { k -> when (k) { "post" -> t("منشور", "Post"); "alert" -> t("تنبيه مهم", "Important alert"); else -> t("خبر", "News") } } }
    Field(t("القسم", "Section")) { GSelect(scope, listOf("egypt", "abroad"), { scope = it }) { s -> if (s == "abroad") t("أخبار المصريين بالخارج", "Egyptians abroad") else t("أخبار مصر", "Egypt news") } }
    if (scope == "abroad") Field(t("الدولة (للمصريين بالخارج)", "Country")) { TextBox(country, { country = it.take(30) }) }
    if (scope == "egypt") Field(t("المحافظة (لأخبار مصر، اختياري)", "Governorate (optional)")) {
        val gs = App.data.getJSONArray("EGYPT_GOVERNORATES")
        GSelect(gov, listOf("") + (0 until gs.length()).map { gs.getString(it) }, { gov = it }) { if (it.isEmpty()) t("عامة", "General") else it }
    }
    Field(t("المدينة (اختياري)", "City (optional)")) { TextBox(city, { city = it.take(40) }) }
    Field(t("القرية أو المنطقة (اختياري)", "Village (optional)")) { TextBox(village, { village = it.take(40) }) }
    Field(t("العنوان", "Title")) { TextBox(title, { title = it.take(120) }) }
    Field(t("التفاصيل", "Details")) { TextBox(content, { content = it.take(600) }) }
    Field(t("المصدر (اختياري)", "Source (optional)")) { TextBox(source, { source = it.take(80) }) }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
        Btn(t("نشر", "Publish"), true, {
            if (title.trim().isEmpty()) return@Btn
            NewsRepo.addUser(JSONObject().put("kind", kind).put("scope", scope).put("country", if (scope == "abroad") country.trim() else "")
                .put("gov", if (scope == "egypt") gov else "").put("city", city.trim()).put("village", village.trim())
                .put("title", title.trim()).put("content", content.trim()).put("source", source.trim()))
            Ui.close(); Ui.toast("تم النشر", "Published")
        })
        Btn(t("إلغاء", "Cancel"), false, { Ui.close() })
    }
}
