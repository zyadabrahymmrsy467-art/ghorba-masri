@file:OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
package com.ghorbamasri.app.ui

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.ghorbamasri.app.*
import org.json.JSONArray
import org.json.JSONObject

/* ---------- المزيد: شبكة بلاطات (نفس مجموعات الويب) ---------- */

@Composable
private fun MGroup(title: String, content: @Composable () -> Unit) {
    SectionHeader(title, null)
    content()
    Spacer(Modifier.height(4.dp))
}

private data class MT(val view: String, val icon: String, val ar: String, val en: String)

/** Tile geometry copied from the web's .more-tile / .more-ico CSS: 112 min height, 18 radius, 52 icon box, 28 icon, 14 label. */
@Composable
private fun MTile(tile: MT, go: (String) -> Unit) {
    val p = LocalPal.current
    val shape = RoundedCornerShape(18.dp)
    Column(Modifier.fillMaxWidth().heightIn(min = 112.dp).clip(shape).background(p.card).border(1.dp, p.cardBorder, shape)
            .clickable { go(tile.view) }.padding(horizontal = 10.dp, vertical = 16.dp),
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Box(Modifier.size(52.dp).clip(RoundedCornerShape(16.dp)).background(p.primarySoft), contentAlignment = Alignment.Center) {
            GIcon(tile.icon, p.primary, 28.dp)
        }
        GText(t(tile.ar, tile.en), p.text, 14f, FontWeight.Bold, align = TextAlign.Center, maxLines = 2)
    }
}

/** The web's .more-grid: two equal columns with 12px gaps, so every tile is the same width. */
@Composable
private fun MGrid(go: (String) -> Unit, tiles: List<MT>) {
    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        tiles.chunked(2).forEach { row ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                row.forEach { tile -> Box(Modifier.weight(1f)) { MTile(tile, go) } }
                if (row.size == 1) Spacer(Modifier.weight(1f))
            }
        }
    }
}

/** The web injects this card at the top of More (and Settings): language name, the pair, and a switch button. */
@Composable
private fun LangCard() {
    val p = LocalPal.current
    GCard {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                GText(t("اللغة", "Language"), p.text, 15f, FontWeight.Bold)
                GText(t("العربية / English", "English / العربية"), p.muted, 12.5f)
            }
            Btn(if (App.lang == "en") t("العربية", "Arabic") else "English", true, { App.changeLang(if (App.lang == "en") "ar" else "en") })
        }
    }
    Spacer(Modifier.height(14.dp))
}

@Composable
fun MoreScreen(go: (String) -> Unit, scroll: Int = 0) {
    val p = LocalPal.current
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        LangCard()
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 2.dp)) {
            GIcon("more", p.text, 24.dp)
            GText(t("المزيد", "More"), p.text, 23f, FontWeight.ExtraBold)
        }
        MGroup(t("أدلة وإرشاد", "Guides")) {
            MGrid(go, listOf(
                MT("svc", "guides", "أدلة الخدمات", "Service guides"),
                MT("lang", "docs", "تعلّم اللغة", "Learn the language"),
                MT("country", "country", "دليل الدولة", "Country guide"),
                MT("first30", "checklist", "أول 30 يوم", "First 30 days"),
                MT("scams", "scams", "احذر النصب", "Beware of scams"),
                MT("news", "news", "أخبار بلدي", "My country news"),
                MT("assistant", "assistant", "اسأل غربة مصري", "Ask Ghorba Masri"),
                MT("search", "advsearch", "بحث متقدم", "Advanced search"),
            ))
        }
        MGroup(t("أدواتي", "My tools")) {
            MGrid(go, listOf(
                MT("prayer", "prayer", "أوقات الصلاة والقبلة", "Prayer times and Qibla"),
                MT("docs", "docs", "مستنداتي", "My documents"),
                MT("apps", "apps", "متابعة طلباتي", "Track my applications"),
                MT("checklists", "checklist", "قوائم الإجراءات", "Procedure checklists"),
                MT("saved", "saved", "المحفوظات", "Saved"),
                MT("tools", "tools", "الأدوات والحاسبة", "Tools and calculator"),
            ))
        }
        MGroup(t("حسابي", "Account")) {
            val acc = mutableListOf(
                MT("profile", "user", "الملف الشخصي", "Profile"),
                MT("account", "user", "حسابي", "My account"),
                MT("support", "support", "الدعم والمساعدة", "Support and help"),
                MT("settings", "settings", "الإعدادات والخصوصية", "Settings and privacy"),
            )
            if (Sb.session != null && AdminRepo.isAdmin) acc.add(MT("admin", "settings", "لوحة الإدارة", "Admin dashboard"))
            MGrid(go, acc)
        }
    }
}

/* ---------- الإعدادات ---------- */

@Composable
fun SettingsScreen(scroll: Int = 0) {
    val p = LocalPal.current
    var showCity by remember { mutableStateOf(App.sp.getBoolean("gm_show_home_city", true)) }
    var showVillage by remember { mutableStateOf(App.sp.getBoolean("gm_show_village", false)) }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        GText(t("الإعدادات", "Settings"), p.text, 23f, FontWeight.ExtraBold, Modifier.padding(bottom = 8.dp))
        GCard {
            GText(t("المظهر", "Appearance"), p.text, 16f, FontWeight.Bold)
            Spacer(Modifier.height(4.dp))
            GText(t("الوضع الليلي", "Dark mode"), p.text2, 13f)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
                Btn(t("تلقائي", "Auto"), App.theme == "system", { App.changeTheme("system") })
                Btn(t("فاتح", "Light"), App.theme == "light", { App.changeTheme("light") })
                Btn(t("داكن", "Dark"), App.theme == "dark", { App.changeTheme("dark") })
            }
            Spacer(Modifier.height(6.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Btn("العربية", App.lang == "ar", { App.changeLang("ar") })
                Btn("English", App.lang == "en", { App.changeLang("en") })
            }
        }
        GCard {
            GText(t("الخصوصية", "Privacy"), p.text, 16f, FontWeight.Bold)
            Spacer(Modifier.height(4.dp))
            MCheck(showCity, { showCity = it; App.sp.edit().putBoolean("gm_show_home_city", it).apply() }, t("إظهار المدينة المصرية في الأخبار", "Show my Egyptian city in the news"))
            MCheck(showVillage, { showVillage = it; App.sp.edit().putBoolean("gm_show_village", it).apply() }, t("إظهار القرية/المنطقة في الأخبار", "Show my village or area in the news"))
            PrivacyLink()
        }
        PushCard()
        GCard {
            GText(t("البيانات", "Data"), p.text, 16f, FontWeight.Bold)
            GText(t("حذف الملف الشخصي يرجعك إلى شاشة البداية. المحفوظات والمستندات على جهازك تبقى كما هي.",
                "Deleting your profile takes you back to the welcome screen. Items saved on this device stay as they are."), p.text2, 12.5f, lineHeight = 19f, modifier = Modifier.padding(top = 6.dp, bottom = 10.dp))
            Btn(t("حذف الملف الشخصي", "Delete profile"), false, { Ui.show { MDeleteProfile { Nav.go?.invoke("home") } } })
        }
    }
}

@Composable
private fun MCheck(on: Boolean, toggle: (Boolean) -> Unit, label: String) {
    val p = LocalPal.current
    Row(Modifier.fillMaxWidth().clickable { toggle(!on) }.padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Box(Modifier.size(20.dp).clip(RoundedCornerShape(6.dp)).background(if (on) p.primary else p.soft)
            .border(1.dp, if (on) p.primary else p.border, RoundedCornerShape(6.dp)), contentAlignment = Alignment.Center) {
            if (on) GIcon("check", Color.White, 13.dp)
        }
        GText(label, p.text2, 12.5f)
    }
}

@Composable
private fun MDeleteProfile(onDone: () -> Unit) {
    val p = LocalPal.current
    ModalTitle(t("حذف الملف الشخصي؟", "Delete your profile?"))
    GText(t("سيُحذف اسمك ودولتك ومدينتك من هذا الجهاز، وترجع إلى شاشة البداية لتدخلها من جديد.",
        "Your name, country and city are removed from this device and you go back to the welcome screen to enter them again."), p.text2, 13.5f, lineHeight = 21f)
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 12.dp)) {
        Btn(t("حذف", "Delete"), true, {
            App.sp.edit().remove("profile").apply()
            App.profile = null
            Ui.close(); Ui.toast("تم حذف الملف الشخصي", "Profile deleted"); onDone()
        })
        Btn(t("إلغاء", "Cancel"), false, { Ui.close() })
    }
}

/* ---------- المحفوظات ---------- */

private val SAVE_TYPES = listOf("job" to ("وظيفة" to "Job"), "housing" to ("سكن" to "Housing"),
    "news" to ("خبر" to "News"), "post" to ("منشور" to "Post"), "world" to ("من العالم" to "From the world"))

private fun saveTypeName(k: String): String = SAVE_TYPES.firstOrNull { it.first == k }?.let { t(it.second.first, it.second.second) } ?: k

private fun newsItems(): List<NewsRepo.Item> = NewsRepo.cache.values.flatMap { it.second }.distinctBy { it.id }

@Composable
fun SavedScreen(go: (String) -> Unit, scroll: Int = 0) {
    val p = LocalPal.current
    var tab by remember { mutableStateOf("all") }
    val saved = Store.saved
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        GText(t("المحفوظات", "Saved"), p.text, 23f, FontWeight.ExtraBold, Modifier.padding(bottom = 8.dp))
        GCard { GText(t("كل ما حفظته يظهر هنا، ومحفوظ على جهازك فقط.", "Everything you saved appears here and stays on this device only."), p.text2, 12.5f, lineHeight = 20f) }
        val list = if (tab == "all") saved.toList() else saved.filter { it.type == tab }
        val items = listOf("all" to (t("الكل", "All") + " (" + saved.size + ")")) +
            SAVE_TYPES.map { it.first to (saveTypeName(it.first) + " (" + saved.count { s -> s.type == it.first } + ")") }
        FlowRow(Modifier.fillMaxWidth().padding(bottom = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items.forEach { (k, lab) ->
                val on = k == tab
                val shape = RoundedCornerShape(99.dp)
                Box(Modifier.clip(shape).background(if (on) p.primary else p.soft).border(1.dp, if (on) p.primary else p.border, shape)
                    .clickable { tab = k }.padding(horizontal = 12.dp, vertical = 6.dp)) {
                    GText(lab, if (on) Color.White else p.text2, 12.5f, if (on) FontWeight.Bold else FontWeight.Medium)
                }
            }
        }
        if (list.isEmpty()) Empty(t("لا يوجد محفوظات هنا بعد. اضغط \"حفظ\" على أي وظيفة أو سكن أو خبر أو منشور.",
            "Nothing saved here yet. Tap \"Save\" on any job, housing listing, news item or post."))
        list.sortedByDescending { it.savedAt }.forEach { s -> SavedRow(s, go) }
    }
}

@Composable
private fun SavedRow(s: SavedItem, go: (String) -> Unit) {
    val p = LocalPal.current
    var title = ""
    var sub = ""
    var openView = ""
    var onOpen: (() -> Unit)? = null
    when (s.type) {
        "job" -> {
            val j = JobsRepo.jobs.firstOrNull { it.id == s.itemId } ?: Feed.jobs?.firstOrNull { it.id == s.itemId }
            if (j != null) { title = j.title; sub = listOf(j.country, j.city, j.salary).filter { it.isNotEmpty() }.joinToString(" — "); onOpen = { Ui.show { JobDetail(j) } } }
            openView = "jobs"
        }
        "housing" -> {
            val h = HousingRepo.items.firstOrNull { it.id == s.itemId } ?: Feed.housing?.firstOrNull { it.id == s.itemId }
            if (h != null) { title = h.title; sub = listOf(h.country, h.city, h.price).filter { it.isNotEmpty() }.joinToString(" — "); onOpen = { Ui.show { HousingDetail(h) } } }
            openView = "housing"
        }
        "news" -> {
            val n = newsItems().firstOrNull { it.id == s.itemId }
            if (n != null) { title = n.title; sub = n.content }
            openView = "news"
        }
        "post" -> {
            val q = CityRepo.posts?.firstOrNull { it.id == s.itemId }
            if (q != null) { title = q.body; sub = q.name }
            openView = "cities"
        }
        "world" -> {
            val w = WorldRepo.items().firstOrNull { it.id == s.itemId }
            if (w != null) { title = w.body; sub = listOf(w.author, w.country).filter { it.isNotEmpty() }.joinToString(" — ") }
            openView = "world"
        }
    }
    if (title.isEmpty()) { title = t("العنصر غير متاح الآن", "Item not available now"); sub = t("افتح قسمه ليُحمَّل من جديد.", "Open its section so it loads again.") }
    GCard {
        Badge(saveTypeName(s.type), if (s.type == "job" || s.type == "housing") "verified" else "plain")
        GText(title.take(140), p.text, 14.5f, FontWeight.Bold, Modifier.padding(top = 6.dp), maxLines = 3)
        if (sub.isNotEmpty()) GText(sub.take(140), p.muted, 12f, modifier = Modifier.padding(top = 2.dp), maxLines = 3)
        FlowRow(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            val op = onOpen
            if (op != null) Btn(t("عرض", "Open"), true, op)
            else Btn(t("فتح القسم", "Open section"), true, { go(openView) })
            Btn(t("إزالة", "Remove"), false, { Store.unsave(s.id); Ui.toast("تمت الإزالة", "Removed") })
        }
    }
}

/* ---------- بحث متقدم ---------- */

private fun normAr(s: String): String = s.lowercase()
    .replace(Regex("[\\u064B-\\u0652\\u0640]"), "")
    .replace("أ", "ا").replace("إ", "ا").replace("آ", "ا")
    .replace("ة", "ه").replace("ى", "ي")

/** Same Arabic-to-foreign word groups the web app builds from QT_RAW / QT_CITIES. */
object Qt {
    private val map = HashMap<String, List<String>>()
    private var phrases: List<String> = emptyList()
    private var loaded = false
    fun init() {
        if (loaded) return
        loaded = true
        for (key in listOf("QT_RAW", "QT_CITIES")) {
            val o = App.data.optJSONObject(key) ?: continue
            val it = o.keys()
            while (it.hasNext()) {
                val k = it.next()
                val a = o.optJSONArray(k) ?: continue
                map[normAr(k)] = (0 until a.length()).map { normAr(a.optString(it)) }
            }
        }
        phrases = map.keys.filter { it.contains(' ') }.sortedByDescending { it.length }
    }
    fun groups(raw: String): List<List<String>> {
        init()
        var q = normAr(raw).replace(Regex("\\s+"), " ").trim()
        if (q.isEmpty()) return emptyList()
        val out = ArrayList<List<String>>()
        for (ph in phrases) if (q.contains(ph)) { out.add(listOf(ph) + (map[ph] ?: emptyList())); q = q.replace(ph, " ") }
        q.split(" ").filter { it.isNotEmpty() }.forEach { tk ->
            val alts = ArrayList<String>(); alts.add(tk)
            val bare = if (tk.length > 3 && tk.startsWith("ال")) tk.substring(2) else tk
            map.forEach { (k, v) ->
                if (!k.contains(' ') && k.length >= 3 && (bare == k || (bare.length > k.length && bare.startsWith(k) && bare.length - k.length <= 3))) alts.addAll(v)
            }
            out.add(alts)
        }
        return out
    }
    fun match(hay: String, groups: List<List<String>>) = groups.all { g -> g.any { hay.contains(it) } }
}

private class Hit(val type: String, val id: String, val title: String, val sub: String, val country: String, val city: String, val ts: Long)

private val SEARCH_PAGES = listOf(
    listOf("jobs", "الوظائف", "وظائف شغل عمل توظيف"), listOf("housing", "السكن", "سكن ايجار شقة اوضة"),
    listOf("cities", "المجتمع", "مجتمع مدينة منشورات اسئلة"), listOf("news", "أخبار بلدي", "اخبار"),
    listOf("assistant", "اسأل غربة مصري", "مساعد سؤال شات"), listOf("country", "دليل الدولة", "دولة ارقام طوارئ سفارة قنصلية"),
    listOf("first30", "أول 30 يوم", "اول شهر وصول وصلت"), listOf("saved", "المحفوظات", "محفوظ مفضلة"),
    listOf("tools", "الأدوات والحاسبة والمهام", "حاسبة مصروفات مهام ميزانية"), listOf("prayer", "أوقات الصلاة والقبلة", "صلاة اذان قبلة"),
    listOf("apps", "متابعة طلباتي", "طلبات تقديم مقابلة"), listOf("docs", "مستنداتي وتذكير الانتهاء", "مستندات جواز اقامة تاشيرة انتهاء"),
    listOf("checklists", "قوائم الإجراءات", "قوائم اجراءات"), listOf("scams", "احذر النصب", "نصب احتيال تحذير بلاغ"),
    listOf("account", "حسابي", "حساب حذف اسم"), listOf("profile", "الملف الشخصي", "ملف بيانات"),
    listOf("support", "الدعم والمساعدة", "دعم مساعدة مشكلة تواصل"), listOf("settings", "الإعدادات والخصوصية", "اعدادات خصوصية مظهر ليلي")
)

private fun tsOf(s: String): Long = try { java.time.Instant.parse(s.replace(Regex("\\+00:00$"), "Z")).toEpochMilli() } catch (e: Exception) { 0L }

private fun advItems(): List<Hit> {
    val out = ArrayList<Hit>()
    JobsRepo.jobs.forEach { j -> out.add(Hit("job", j.id, j.title, listOf(j.description, j.field, j.salary, j.type, j.company).joinToString(" "), j.country, j.city, j.createdAt)) }
    HousingRepo.items.forEach { h -> out.add(Hit("housing", h.id, h.title, listOf(h.description, h.kind, h.area, h.price).joinToString(" "), h.country, h.city, h.createdAt)) }
    CityRepo.posts?.forEach { q -> out.add(Hit("post", q.id, q.body, q.name, "", "", tsOf(q.createdAt))) }
    newsItems().forEach { n -> out.add(Hit("news", n.id, n.title, n.content, "", "", n.ts)) }
    WorldRepo.items().forEach { w -> out.add(Hit("world", w.id, w.body, w.author + " " + w.kind, w.country, w.city, w.createdAt)) }
    return out
}

private fun advResults(q: String, scope: String, country: String, city: String, savedOnly: Boolean, sortNew: Boolean): List<Hit> {
    val groups = if (q.trim().isEmpty()) emptyList() else Qt.groups(q)
    val cc = normAr(city.trim())
    val all = advItems()
    val out = ArrayList<Hit>()
    all.forEach { x ->
        if (scope != "all" && x.type != scope) return@forEach
        if (country.isNotEmpty() && x.country != country) return@forEach
        if (cc.isNotEmpty() && !normAr(x.city).contains(cc)) return@forEach
        if (savedOnly && !Store.isSaved(x.type, x.id)) return@forEach
        if (groups.isNotEmpty() && !Qt.match(normAr(listOf(x.title, x.sub, x.country, x.city).joinToString(" ")), groups)) return@forEach
        out.add(x)
    }
    if (groups.isNotEmpty() && !country.isNotEmpty() && cc.isEmpty() && !savedOnly) {
        SEARCH_PAGES.forEach { pg ->
            if (scope != "all" && scope != "page") return@forEach
            if (Qt.match(normAr(pg[1] + " " + pg[2]), groups)) out.add(Hit("page", pg[0], pg[1], pg[2], "", "", 0))
        }
    }
    if (sortNew) out.sortByDescending { it.ts }
    return out
}

@Composable
fun AdvSearchScreen(go: (String) -> Unit, scroll: Int = 0, q0: String = "") {
    val p = LocalPal.current
    var q by remember { mutableStateOf(q0) }
    var scope by remember { mutableStateOf("all") }
    var country by remember { mutableStateOf("") }
    var city by remember { mutableStateOf("") }
    var sortNew by remember { mutableStateOf(false) }
    var savedOnly by remember { mutableStateOf(false) }
    var ss by remember { mutableStateOf(advLoad("gm_ss")) }
    var hs by remember { mutableStateOf(advLoad("gm_sh")) }
    val res = advResults(q, scope, country, city, savedOnly, sortNew)
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        GText(t("بحث شامل", "Search everything"), p.text, 23f, FontWeight.ExtraBold, Modifier.padding(bottom = 8.dp))
        GCard {
            GText(t("كلمة البحث", "Search words"), p.text2, 12.5f, FontWeight.SemiBold)
            Spacer(Modifier.height(4.dp))
            TextBox(q, { q = it; if (it.trim().length >= 2) advRemember(it) }, hint = t("مثال: شقة، مهندس، برلين", "e.g. flat, engineer, Berlin"))
            Spacer(Modifier.height(8.dp))
            GText(t("النوع", "Type"), p.text2, 12.5f, FontWeight.SemiBold)
            Spacer(Modifier.height(4.dp))
            val scopes = listOf("all", "job", "housing", "post", "news", "world", "page")
            GSelect(scope, scopes, { scope = it }, display = { advScopeName(it) })
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Column(Modifier.weight(1f)) {
                    GText(t("الدولة", "Country"), p.text2, 12.5f, FontWeight.SemiBold)
                    Spacer(Modifier.height(4.dp))
                    TextBox(country, { country = it }, hint = t("أي دولة", "Any country"))
                }
                Column(Modifier.weight(1f)) {
                    GText(t("المدينة", "City"), p.text2, 12.5f, FontWeight.SemiBold)
                    Spacer(Modifier.height(4.dp))
                    TextBox(city, { city = it }, hint = t("أي مدينة", "Any city"))
                }
            }
            Spacer(Modifier.height(8.dp))
            GText(t("الترتيب", "Sort"), p.text2, 12.5f, FontWeight.SemiBold)
            Spacer(Modifier.height(4.dp))
            GSelect(if (sortNew) "new" else "rel", listOf("rel", "new"), { sortNew = it == "new" },
                display = { if (it == "new") t("الأحدث", "Newest") else t("الأنسب", "Best match") })
            MCheck(savedOnly, { savedOnly = it }, t("المحفوظات فقط", "Saved only"))
            FlowRow(Modifier.fillMaxWidth().padding(top = 6.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Btn(t("بحث", "Search"), true, { advRemember(q) })
                Btn(t("إعادة التعيين", "Reset"), false, { q = ""; scope = "all"; country = ""; city = ""; savedOnly = false; sortNew = false })
                Btn(t("حفظ هذا البحث", "Save this search"), false, {
                    val cur = JSONObject().put("q", q.trim()).put("scope", scope).put("country", country.trim()).put("city", city.trim())
                    if (q.trim().isEmpty() && country.trim().isEmpty() && city.trim().isEmpty() && scope == "all") { Ui.toast("اكتب كلمة بحث أو اختر فلتر أولًا", "Type a word or pick a filter first"); return@Btn }
                    val list = advLoad("gm_ss")
                    if (list.any { it.toString() == cur.toString() }) { Ui.toast("هذا البحث محفوظ بالفعل", "This search is already saved"); return@Btn }
                    if (list.size >= 15) { Ui.toast("وصلت للحد الأقصى (15 بحثًا محفوظًا). احذف بحثًا أولًا", "You reached the limit of 15 saved searches. Delete one first"); return@Btn }
                    val nl = JSONArray(); nl.put(cur); list.forEach { nl.put(it) }
                    advStore("gm_ss", nl); ss = advLoad("gm_ss"); Ui.toast("تم حفظ البحث", "Search saved")
                })
            }
        }
        if (ss.isNotEmpty()) {
            SectionHeader(t("عمليات بحث محفوظة", "Saved searches"), null)
            FlowRow(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                ss.forEachIndexed { i, o ->
                    val label = advLabel(o)
                    Row(Modifier.clip(RoundedCornerShape(99.dp)).background(p.soft).border(1.dp, p.border, RoundedCornerShape(99.dp)).padding(start = 12.dp, end = 6.dp, top = 5.dp, bottom = 5.dp), verticalAlignment = Alignment.CenterVertically) {
                        GText(label, p.text2, 12f, modifier = Modifier.clickable {
                            q = o.optString("q"); scope = o.optString("scope", "all"); country = o.optString("country"); city = o.optString("city")
                        })
                        GText("  ×", p.danger, 13f, FontWeight.Bold, Modifier.clickable {
                            val nl = JSONArray(); ss.forEachIndexed { j, x -> if (j != i) nl.put(x) }
                            advStore("gm_ss", nl); ss = advLoad("gm_ss")
                        })
                    }
                }
            }
        }
        if (hs.isNotEmpty()) {
            SectionHeader(t("آخر عمليات البحث", "Recent searches"), t("مسح", "Clear"), {
                advStore("gm_sh", JSONArray()); hs = advLoad("gm_sh")
            })
            FlowRow(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                hs.forEach { h ->
                    val word = h.optString("q")
                    Box(Modifier.clip(RoundedCornerShape(99.dp)).background(p.soft).border(1.dp, p.border, RoundedCornerShape(99.dp)).clickable { q = word }.padding(horizontal = 12.dp, vertical = 6.dp)) {
                        GText(word, p.text2, 12f)
                    }
                }
            }
            GText(t("يُحفظ السجل والمحفوظات على هذا الجهاز فقط.", "History and saved searches stay on this device only."), p.muted, 11.5f, modifier = Modifier.padding(top = 6.dp))
        }
        SectionHeader(t("النتائج", "Results") + " (" + res.size + ")", null)
        if (res.isEmpty()) Empty(t("لا توجد نتائج مطابقة.", "No matching results."))
        res.take(100).forEach { x -> AdvRow(x, go) }
        if (res.size > 100) GText(t("أول 100 نتيجة. ضيّق البحث لنتائج أدق.", "First 100 results. Narrow the search for better matches."), p.muted, 11.5f, align = TextAlign.Center, modifier = Modifier.fillMaxWidth())
    }
}

private fun advScopeName(k: String): String = when (k) {
    "job" -> t("وظائف", "Jobs")
    "housing" -> t("سكن", "Housing")
    "post" -> t("المجتمع", "Community")
    "news" -> t("أخبار", "News")
    "world" -> t("من العالم", "From the world")
    "page" -> t("أقسام التطبيق", "App sections")
    else -> t("الكل", "All")
}

private fun advLabel(o: JSONObject): String = listOf(o.optString("q"),
    if (o.optString("scope", "all") != "all") advScopeName(o.optString("scope")) else "",
    o.optString("country"), o.optString("city")).filter { it.isNotEmpty() }.joinToString(" · ")

private fun advLoad(key: String): List<JSONObject> = try {
    val a = JSONArray(App.sp.getString(key, "[]") ?: "[]")
    (0 until a.length()).mapNotNull { a.optJSONObject(it) }
} catch (e: Exception) { emptyList() }

private fun advStore(key: String, a: JSONArray) { App.sp.edit().putString(key, a.toString()).apply() }

private fun advRemember(q: String) {
    val s = q.trim(); if (s.length < 2) return
    val list = advLoad("gm_sh").filter { it.optString("q") != s }.map { it.optString("q") }
    val a = JSONArray(); a.put(JSONObject().put("q", s)); list.take(9).forEach { a.put(JSONObject().put("q", it)) }
    advStore("gm_sh", a)
}

@Composable
private fun AdvRow(x: Hit, go: (String) -> Unit) {
    val p = LocalPal.current
    GCard {
        Badge(if (x.type == "page") t("قسم", "Section") else saveTypeName(x.type), if (x.type == "page") "plain" else "verified")
        GText(x.title.take(140), p.text, 14.5f, FontWeight.Bold, Modifier.padding(top = 6.dp), maxLines = 3)
        val sub = listOf(x.country, x.city).filter { it.isNotEmpty() }.joinToString(" — ") +
            if (x.type == "news" || x.type == "post") " " + x.sub.take(100) else ""
        if (sub.isNotBlank()) GText(sub.trim(), p.muted, 12f, modifier = Modifier.padding(top = 2.dp), maxLines = 3)
        FlowRow(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            if (x.type == "page") Btn(t("فتح", "Open"), true, { go(x.id) })
            else {
                if (x.type == "job") Btn(t("التفاصيل", "Details"), true, {
                    val j = JobsRepo.jobs.firstOrNull { it.id == x.id } ?: Feed.jobs?.firstOrNull { it.id == x.id }
                    if (j != null) Ui.show { JobDetail(j) }
                })
                if (x.type == "housing") Btn(t("التفاصيل", "Details"), true, {
                    val h = HousingRepo.items.firstOrNull { it.id == x.id } ?: Feed.housing?.firstOrNull { it.id == x.id }
                    if (h != null) Ui.show { HousingDetail(h) }
                })
                Btn(if (Store.isSaved(x.type, x.id)) t("إلغاء الحفظ", "Unsave") else t("حفظ", "Save"), false, {
                    val now = Store.toggle(x.type, x.id); Ui.toast(if (now) "تم الحفظ" else "تم إلغاء الحفظ", if (now) "Saved" else "Unsaved")
                })
            }
        }
    }
}

/* ---------- الدعم والمساعدة ---------- */

private val FAQS = listOf(
    "هل المحتوى في التطبيق حقيقي؟" to "نعم. السكن والمجتمع ينشرها مستخدمون حقيقيون بحسابات مسجلة. الوظائف بعضها ينشره مستخدمون وبعضها مستورد من مواقع وظائف معروفة وعليه اسم المصدر ورابط الإعلان الأصلي. الأخبار عناوين حية من مواقع إخبارية. لا يوجد محتوى وهمي. وإذا لم يوجد محتوى بعد في قسم، ستجده فارغًا حتى ينشر أحد.",
    "أين تُحفظ بياناتي؟" to "المنشورات والإعلانات والحساب على خادم التطبيق (Supabase). أما المستندات والمصروفات والمهام والمحفوظات وإعدادات الصلاة فتُحفظ على جهازك فقط.",
    "كيف أحفظ وظيفة أو سكن أو خبر؟" to "اضغط زر \"حفظ\" في البطاقة، وتلاقيه بعدها في قسم المحفوظات. تقدر تزيله من هناك.",
    "كيف أبحث في كل الأقسام؟" to "افتح \"بحث متقدم\" من قائمة المزيد أو الرئيسية، واكتب كلمة البحث واختر النوع والدولة.",
    "المساعد بيرد إزاي؟" to "المساعد مساعد ذكاء اصطناعي (Google Gemini) بيرد على أسئلتك عن الإقامة والشغل والسكن وأرقام الطوارئ. ممكن يغلط، ومش نصيحة قانونية أو رسمية، فتحقق من السفارة والجهات الحكومية. سؤالك بيتبعت للخدمة عشان يترد عليه، فمتكتبش فيه بيانات شخصية زي الرقم القومي أو الجواز. عنده حد يومي للأسئلة لكل مستخدم.",
    "هل معلومات دليل الدولة رسمية؟" to "أرقام الطوارئ مأخوذة من مواقع حكومية رسمية ومكتوب مصدر كل رقم. باقي النصائح عامة للاسترشاد فقط، وتحقق دائمًا من السفارة والمصادر الحكومية قبل أي قرار.",
    "كيف أستخدم التطبيق بدون إنترنت؟" to "بعد أول فتح يفتح التطبيق بدون إنترنت ويعرض آخر نسخة محفوظة. النشر والأخبار الحية يحتاجان اتصالًا، ويمكن تثبيت التطبيق على الشاشة الرئيسية.",
    "كيف أحذف حسابي؟" to "من المزيد ← حسابي ← \"حذف حسابي وكل محتواي\". يُحذف الحساب وكل ما نشرته نهائيًا.",
    "كيف أتواصل معكم؟" to "من نموذج \"تواصل معنا\" أسفل هذه الصفحة. رسالتك تصل فعلًا إلى فريق التطبيق."
)

@Composable
fun SupportScreen(scroll: Int = 0) {
    val p = LocalPal.current
    var open by remember { mutableStateOf(-1) }
    var kind by remember { mutableStateOf("سؤال") }
    var body by remember { mutableStateOf("") }
    var contact by remember { mutableStateOf("") }
    var tick by remember { mutableStateOf(0) }
    val sent = remember(tick) {
        try {
            val a = JSONArray(App.sp.getString("feedback", "[]") ?: "[]")
            (0 until a.length()).mapNotNull { a.optJSONObject(it) }.sortedByDescending { it.optLong("createdAt") }
        } catch (e: Exception) { emptyList<JSONObject>() }
    }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        GText(t("الدعم والمساعدة", "Support and help"), p.text, 23f, FontWeight.ExtraBold, Modifier.padding(bottom = 4.dp))
        SectionHeader(t("أسئلة شائعة", "Frequently asked"), null)
        FAQS.forEachIndexed { i, f ->
            GCard(onClick = { open = if (open == i) -1 else i }) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    GText(t(f.first), p.text, 13.5f, FontWeight.Bold, Modifier.weight(1f))
                    GIcon("chev-down", p.muted, 14.dp)
                }
                if (open == i) GText(t(f.second), p.text2, 12.5f, lineHeight = 20f, modifier = Modifier.padding(top = 6.dp))
            }
        }
        SectionHeader(t("تواصل معنا", "Contact us"), null)
        GCard {
            GText(t("رسالتك تُرسل إلى فريق التطبيق. لا نردّ إلا إذا تركت وسيلة تواصل.", "Your message goes to the app team. We only reply if you leave a contact."), p.text2, 12.5f, lineHeight = 19f)
            Spacer(Modifier.height(8.dp))
            GText(t("النوع", "Type"), p.text2, 12.5f, FontWeight.SemiBold)
            Spacer(Modifier.height(4.dp))
            GSelect(kind, listOf("سؤال", "مشكلة", "اقتراح"), { kind = it }, display = { t(it, when (it) { "سؤال" -> "Question"; "مشكلة" -> "Problem"; else -> "Suggestion" }) })
            Spacer(Modifier.height(8.dp))
            GText(t("رسالتك", "Your message"), p.text2, 12.5f, FontWeight.SemiBold)
            Spacer(Modifier.height(4.dp))
            TextBox(body, { body = it.take(600) }, hint = t("اكتب رسالتك هنا", "Write your message here"))
            Spacer(Modifier.height(8.dp))
            GText(t("وسيلة تواصل (اختياري)", "Contact (optional)"), p.text2, 12.5f, FontWeight.SemiBold)
            Spacer(Modifier.height(4.dp))
            TextBox(contact, { contact = it.take(80) })
            Spacer(Modifier.height(10.dp))
            Btn(t("إرسال", "Send"), true, {
                if (body.trim().isEmpty()) { Ui.toast("اكتب رسالتك", "Write your message"); return@Btn }
                val a = try { JSONArray(App.sp.getString("feedback", "[]") ?: "[]") } catch (e: Exception) { JSONArray() }
                a.put(JSONObject().put("id", java.util.UUID.randomUUID().toString()).put("kind", kind).put("body", body.trim())
                    .put("contact", contact.trim()).put("createdAt", System.currentTimeMillis()))
                App.sp.edit().putString("feedback", a.toString()).apply()
                body = ""; contact = ""; tick++
                Ui.toast("تم إرسال رسالتك", "Your message was sent")
            })
        }
        if (sent.isNotEmpty()) {
            SectionHeader(t("رسائلك المرسلة", "Your messages") + " (" + sent.size + ")", null)
            sent.forEach { m ->
                GCard {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        Badge(t(m.optString("kind"), m.optString("kind")))
                        GText(timeAgo(m.optLong("createdAt")), p.muted, 11.5f)
                    }
                    GText(m.optString("body"), p.text, 13f, lineHeight = 20f, modifier = Modifier.padding(top = 6.dp))
                    Spacer(Modifier.height(6.dp))
                    Btn(t("حذف", "Delete"), false, {
                        val a = JSONArray()
                        sent.filter { it.optString("id") != m.optString("id") }.forEach { a.put(it) }
                        App.sp.edit().putString("feedback", a.toString()).apply(); tick++
                    })
                }
            }
        }
    }
}

/** Push notification card, the native version of the web app's inbox push card. */
@Composable
fun PushCard() {
    val p = LocalPal.current
    val ctx = androidx.compose.ui.platform.LocalContext.current
    var tick by remember { mutableStateOf(0) }
    val pr = remember(tick) { Push.prefsJson() }
    val on = pr.optBoolean("on")
    val usable = remember(tick) { Push.usable() }
    val hasReg = ctx as? androidx.activity.result.ActivityResultRegistryOwner != null
    val permLauncher = if (hasReg) androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.RequestPermission()) { ok ->
        if (!ok) Ui.toast("لم يتم السماح بالتنبيهات", "Notifications were not allowed")
        Push.refreshToken(); Push.sync(); tick++
    } else null
    GCard {
        GText(t("إشعارات الدفع (حتى والتطبيق مقفول)", "Push notifications (even when the app is closed)"), p.text, 16f, FontWeight.Bold)
        GText(t("وظائف جديدة في دولتك، وتذكير بالمقابلات، وانتهاء المستندات، توصلك على الجهاز ده.",
            "New jobs in your country, interview reminders, and document expiry, delivered to this device."), p.text2, 12.5f, lineHeight = 19f, modifier = Modifier.padding(top = 6.dp))
        if (!usable) {
            GText(t("الجهاز ده مفيهوش خدمات جوجل، فإشعارات الدفع مش متاحة عليه. تنبيهات المستندات المحلية شغالة عادي من غير إنترنت وهنستخدمها بدالها.",
                "Google services are missing on this device, so push cannot work here. Local document reminders still work offline and are used instead."),
                p.warnFg, 12.5f, lineHeight = 19f, modifier = Modifier.padding(top = 6.dp))
        }
        if (usable || on) Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 10.dp)) {
            Btn(if (on) t("إيقاف", "Turn off") else t("تفعيل", "Turn on"), !on, {
                if (on) { Push.disable(); tick++ } else {
                    if (android.os.Build.VERSION.SDK_INT >= 33 && !DocNotif.granted(ctx)) permLauncher?.launch(android.Manifest.permission.POST_NOTIFICATIONS)
                    Push.setOn(true); Push.refreshToken(); Push.sync(); tick++
                }
            })
            if (on) Btn(t("إشعار تجريبي", "Send a test"), false, {
                Push.test { ok ->
                    Ui.toast(if (ok) t("اتبعت. المفروض توصل خلال ثواني.", "Test sent. It should arrive in a few seconds.")
                    else t("التجربة فشلت. أوقف الإشعارات وفعّلها تاني.", "Test failed. Turn push off and on again."))
                }
            })
        }
        if (on) {
            MCheck(pr.optBoolean("jobs"), { Push.setOpt("jobs", it); Push.sync(); tick++ },
                t("وظائف جديدة في " + (App.profile?.country ?: "دولتي"), "New jobs in " + (App.profile?.country ?: "my country")))
            MCheck(pr.optBoolean("interviews"), { Push.setOpt("interviews", it); Push.sync(); tick++ },
                t("تذكير بمقابلاتي (يلزم تسجيل الدخول)", "Interview reminders (needs sign-in)"))
            MCheck(pr.optBoolean("docs"), { Push.setOpt("docs", it); Push.sync(); tick++ }, t("انتهاء مستنداتي", "Document expiry"))
            val city = App.profile?.city
            if (!city.isNullOrEmpty()) MCheck(pr.optBoolean("city"), { Push.setOpt("city", it); Push.sync(); tick++ },
                t("وظائف وأماكن جديدة في مدينتي (" + city + ")", "New jobs and places in my city (" + city + ")"))
        }
    }
}
