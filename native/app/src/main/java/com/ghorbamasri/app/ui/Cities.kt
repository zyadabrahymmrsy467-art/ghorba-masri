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

/** City communities: shared Q&A over Supabase for base cities, on-device mode for custom cities (like the web). */
object CityRepo {
    val BASE = listOf("الرياض", "جدة", "دبي", "أبو ظبي", "مدينة الكويت", "الدوحة", "برلين", "تورونتو")
    class Post(val o: JSONObject) {
        val id = o.optString("id"); val body = o.optString("body"); val createdAt = o.optString("created_at")
        val userId = o.optString("user_id"); val name = o.optJSONObject("profiles")?.optString("display_name")?.ifEmpty { "عضو" } ?: "عضو"
    }
    class CPost(val id: String, val city: String, val type: String, val qid: String, val body: String, val author: String, val createdAt: Long)

    var tab by mutableStateOf("")
    var posts by mutableStateOf<List<Post>?>(null)
    var answers by mutableStateOf<Map<String, List<Post>>>(emptyMap())
    var failed by mutableStateOf(false)
    var loading by mutableStateOf(false)
    var tick by mutableStateOf(0)
    val openQ = mutableStateMapOf<String, Boolean>()
    var failedAt = 0L

    fun customCities(): List<String> {
        val a = try { JSONArray(App.sp.getString("ghorba_custom_cities", "[]")) } catch (e: Exception) { JSONArray() }
        return (0 until a.length()).map { a.getString(it) }
    }
    fun allCities() = BASE + customCities()
    fun isBase(c: String) = BASE.contains(c)
    /** Every city is a real shared community now: the server query is city=eq.<name>, so any city name works. */
    fun isShared(c: String) = true
    var pickCountry by mutableStateOf("")
    fun current(): String {
        val cs = allCities()
        if (tab.isEmpty() || !cs.contains(tab)) tab = if (cs.contains(App.profile?.city)) App.profile!!.city else cs[0]
        return tab
    }
    fun addCity(name: String) {
        val ex = allCities().firstOrNull { normAr2(it) == normAr2(name) }
        if (ex != null) { Ui.toast("المدينة موجودة بالفعل"); tab = ex; return }
        val a = try { JSONArray(App.sp.getString("ghorba_custom_cities", "[]")) } catch (e: Exception) { JSONArray() }
        a.put(name); App.sp.edit().putString("ghorba_custom_cities", a.toString()).apply(); tab = name; tick++
    }
    fun delCity(name: String) {
        val a = try { JSONArray(App.sp.getString("ghorba_custom_cities", "[]")) } catch (e: Exception) { JSONArray() }
        val out = JSONArray(); for (i in 0 until a.length()) if (a.getString(i) != name) out.put(a.getString(i))
        App.sp.edit().putString("ghorba_custom_cities", out.toString()).apply()
        val pa = try { JSONArray(App.sp.getString("ghorba_cityposts", "[]")) } catch (e: Exception) { JSONArray() }
        val po = JSONArray(); for (i in 0 until pa.length()) if (pa.optJSONObject(i)?.optString("city") != name) po.put(pa.get(i))
        App.sp.edit().putString("ghorba_cityposts", po.toString()).apply()
        tab = ""; tick++
    }
    private fun normAr2(s: String) = s.lowercase().replace(Regex("[أإآ]"), "ا").replace("ة", "ه").replace("ى", "ي").trim()

    fun localPosts(city: String): List<CPost> {
        val a = try { JSONArray(App.sp.getString("ghorba_cityposts", "[]")) } catch (e: Exception) { JSONArray() }
        return (0 until a.length()).mapNotNull { a.optJSONObject(it) }.filter { it.optString("city") == city }
            .map { CPost(it.optString("id"), it.optString("city"), it.optString("type"), it.optString("qid"), it.optString("body"), it.optString("author"), it.optLong("createdAt")) }
    }
    fun addLocal(city: String, type: String, qid: String, body: String) {
        val a = try { JSONArray(App.sp.getString("ghorba_cityposts", "[]")) } catch (e: Exception) { JSONArray() }
        a.put(JSONObject().put("id", "cp_" + System.currentTimeMillis().toString(36)).put("city", city).put("type", type).put("qid", qid)
            .put("body", body).put("author", ((App.profile?.name ?: "").ifEmpty { "أنا" }) + " (أنت)").put("createdAt", System.currentTimeMillis()))
        App.sp.edit().putString("ghorba_cityposts", a.toString()).apply(); tick++
    }
    fun delLocal(id: String) {
        val a = try { JSONArray(App.sp.getString("ghorba_cityposts", "[]")) } catch (e: Exception) { JSONArray() }
        val kill = HashSet<String>(); kill.add(id)
        val q = (0 until a.length()).mapNotNull { a.optJSONObject(it) }.firstOrNull { it.optString("id") == id }
        if (q?.optString("type") == "q") (0 until a.length()).mapNotNull { a.optJSONObject(it) }.filter { it.optString("qid") == id }.forEach { kill.add(it.optString("id")) }
        val out = JSONArray(); for (i in 0 until a.length()) { val o = a.optJSONObject(i) ?: continue; if (!kill.contains(o.optString("id"))) out.put(o) }
        App.sp.edit().putString("ghorba_cityposts", out.toString()).apply(); tick++
    }

    fun load(scope: kotlinx.coroutines.CoroutineScope, force: Boolean = false) {
        val city = current()
        if (!isShared(city) || loading) return
        if (!force && failed && System.currentTimeMillis() - failedAt < 20000) return
        loading = true
        scope.launch {
            val pr = withContext(Dispatchers.IO) { Sb.fetch("/rest/v1/posts?city=eq." + java.net.URLEncoder.encode(city, "UTF-8") + "&select=id,body,created_at,user_id,profiles(display_name)&order=created_at.desc&limit=50") }
            var ok = pr.ok && pr.arr != null
            var ps: List<Post> = emptyList(); var am = emptyMap<String, List<Post>>()
            if (ok) {
                ps = (0 until pr.arr!!.length()).map { Post(pr.arr!!.getJSONObject(it)) }
                if (ps.isNotEmpty()) {
                    val ids = ps.joinToString(",") { it.id }
                    val ar = withContext(Dispatchers.IO) { Sb.fetch("/rest/v1/answers?post_id=in.($ids)&select=id,post_id,body,created_at,user_id,profiles(display_name)&order=created_at.asc&limit=500") }
                    if (ar.ok && ar.arr != null) {
                        am = (0 until ar.arr!!.length()).map { ar.arr!!.getJSONObject(it) }.groupBy { it.optString("post_id") }.mapValues { e -> e.value.map { Post(it) } }
                    } else ok = false
                }
            }
            if (ok) { posts = ps; answers = am; failed = false } else { failed = true; failedAt = System.currentTimeMillis() }
            loading = false
        }
    }
    fun ask(scope: kotlinx.coroutines.CoroutineScope, body: String) {
        val t = Sb.token() ?: run { Ui.toast("سجّل الدخول أولًا"); showAuth("login"); return }
        scope.launch {
            val r = withContext(Dispatchers.IO) { Sb.fetch("/rest/v1/posts", "POST", JSONObject().put("city", current()).put("body", body), t) }
            if (r.ok) { Ui.toast("تم النشر للجميع"); load(scope, true) }
            else if (!isBase(current())) { addLocal(current(), "q", "", body); Ui.toast("تم النشر على جهازك") }
            else Ui.toast(Sb.err(r))
        }
    }
    fun answer(scope: kotlinx.coroutines.CoroutineScope, qid: String, body: String) {
        val t = Sb.token() ?: run { Ui.toast("سجّل الدخول أولًا"); showAuth("login"); return }
        scope.launch {
            val r = withContext(Dispatchers.IO) { Sb.fetch("/rest/v1/answers", "POST", JSONObject().put("post_id", qid).put("body", body), t) }
            if (r.ok) { openQ[qid] = true; load(scope, true) } else Ui.toast(Sb.err(r))
        }
    }
    fun del(scope: kotlinx.coroutines.CoroutineScope, kind: String, id: String) {
        val t = Sb.token() ?: run { showAuth("login"); return }
        scope.launch {
            val r = withContext(Dispatchers.IO) { Sb.fetch("/rest/v1/" + (if (kind == "a") "answers" else "posts") + "?id=eq." + java.net.URLEncoder.encode(id, "UTF-8"), "DELETE", null, t) }
            if (r.ok) { Ui.toast("تم الحذف"); load(scope, true) } else Ui.toast(Sb.err(r))
        }
    }
    fun report(scope: kotlinx.coroutines.CoroutineScope, kind: String, id: String) {
        if (Sb.session == null) { Ui.toast("سجّل الدخول للإبلاغ"); showAuth("login"); return }
        val t = Sb.token() ?: return
        scope.launch {
            val r = withContext(Dispatchers.IO) { Sb.fetch("/rest/v1/reports", "POST", JSONObject().put("target_type", if (kind == "a") "answer" else "post").put("target_id", id), t) }
            Ui.toast(if (r.ok) "تم إرسال البلاغ، شكرًا لك" else Sb.err(r))
        }
    }
}

@Composable
fun CitiesScreen(scroll: Int = 0) {
    val p = LocalPal.current
    val scope = rememberCoroutineScope()
    val tk = CityRepo.tick
    LaunchedEffect(CityRepo.tab) { CityRepo.load(scope) }
    val city = CityRepo.current()
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 8.dp)) {
            GIcon("community", p.text, 24.dp); GText(t("مجتمعات المدن", "City communities"), p.text, 22f, FontWeight.ExtraBold)
        }
        val ctx = androidx.compose.ui.platform.LocalContext.current
        val countries = remember { App.strings("COUNTRIES") }
        val pickC = CityRepo.pickCountry.ifEmpty { App.profile?.country ?: "" }
        LaunchedEffect(Unit) { withContext(Dispatchers.IO) { WorldCities.load(ctx) } }
        GCard {
            GText(t("كل الدول والمدن متاحة: اختر دولتك ثم مدينتك", "Every country and city is available: pick your country, then your city"), p.muted, 13f)
            Spacer(Modifier.height(10.dp))
            GSelect(pickC, countries, { v -> CityRepo.pickCountry = v; CityRepo.tick++ }, display = { if (it.isEmpty()) t("— الدولة —", "— Country —") else it })
            Spacer(Modifier.height(8.dp))
            Row(Modifier.fillMaxWidth(), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Box(Modifier.weight(1f)) {
                    Btn(if (city.isNotEmpty()) city else t("اختر المدينة", "Pick a city"), false, {
                        if (pickC.isEmpty()) Ui.toast("اختر الدولة الأول", "Pick the country first")
                        else Ui.show { CityPickForm(pickC) }
                    })
                }
                GText("+", p.primary, 22f, FontWeight.Bold, modifier = Modifier.clickable { Ui.show { NewCityForm() } }.padding(horizontal = 6.dp))
            }
            if (pickC.isNotEmpty()) {
                Spacer(Modifier.height(6.dp))
                GText(t("عدد المدن المتاحة: ", "Cities available: ") + WorldCities.count(pickC), p.muted, 11.5f)
            }
        }
        Spacer(Modifier.height(8.dp))
        val cities = CityRepo.allCities()
        Row {
            Box(Modifier.weight(1f)) { Chips(cities, city) { CityRepo.tab = it; CityRepo.posts = null; CityRepo.failed = false } }
            GText("+", p.primary, 22f, FontWeight.Bold, modifier = Modifier.clickable { Ui.show { NewCityForm() } }.padding(start = 8.dp))
        }
        Row(Modifier.fillMaxWidth().padding(bottom = 8.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
            GText(t("أسئلة ", "Questions in ") + city, p.text, 17f, FontWeight.Bold)
            if (!CityRepo.isBase(city)) GText(t("حذف المدينة", "Delete city"), p.danger, 12f, modifier = Modifier.clickable { CityRepo.delCity(city) })
        }
        if (CityRepo.isShared(city)) {
            if (Sb.session != null && !CityRepo.failed) AskCard { body -> CityRepo.ask(scope, body) }
            val ps = CityRepo.posts
            when {
                ps == null && CityRepo.failed -> { CityRepo.tick; LocalCityBody(city) }
                ps == null -> Empty(t("جارٍ تحميل أسئلة ", "Loading questions for ") + city + "…")
                ps.isEmpty() -> Empty(t("لا توجد أسئلة في هذه المدينة بعد. كن أول من يسأل.", "No questions in this city yet. Be the first to ask."))
                else -> ps.forEach { q -> SharedPost(q, CityRepo.answers[q.id] ?: emptyList(), scope) }
            }
        } else LocalCityBody(city)
        ExpatQA()
    }
}

/* ---------- expat questions from Expatriates Stack Exchange (CC BY-SA 4.0), same source as the web ---------- */

@Composable
fun ExpatQA(preview: Boolean = false) {
    val p = LocalPal.current
    val ctx = androidx.compose.ui.platform.LocalContext.current
    val countries = remember { HS.TAG.keys.toList() }
    var sel by remember {
        mutableStateOf((App.profile?.country ?: "").let { c -> if (countries.contains(c)) c else (countries.firstOrNull() ?: "ألمانيا") })
    }
    fun open(u: String) { try { ctx.startActivity(android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(u))) } catch (e: Exception) {} }
    Spacer(Modifier.height(14.dp))
    SectionHeader(t("أسئلة وأجوبة المغتربين"), null)
    Banner(t("أسئلة حقيقية من مجتمع Expatriates Stack Exchange (بالإنجليزية). المحتوى بترخيص CC BY-SA 4.0 ومملوك لأصحابه، وكل سؤال يفتح في موقع المصدر."))
    Field(t("الدولة")) { Select(sel, countries.map { it to it }) { sel = it } }
    if (preview) { Empty(t("جارٍ جلب الأسئلة...")); return }
    val st = androidx.compose.runtime.produceState<Pair<org.json.JSONArray?, Boolean>?>(null, sel) {
        value = try { kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { fetchSE(sel) } } catch (e: Exception) { Pair(null, false) }
    }
    val d = st.value
    if (d == null) { Empty(t("جارٍ جلب الأسئلة...")); return }
    val items = d.first
    if (items == null) { Empty(t("تعذّر الاتصال بالمصدر الآن.")); return }
    if (items.length() == 0) {
        Empty(t("لا توجد أسئلة عن ") + sel + t(" في هذا المصدر حاليًا."))
        GText(t("تصفح كل الأسئلة ↗"), p.primary, 13f, FontWeight.SemiBold, modifier = Modifier.clickable { open("https://expatriates.stackexchange.com/questions") })
        return
    }
    for (i in 0 until items.length()) {
        val q = items.optJSONObject(i) ?: continue
        val link = q.optString("link")
        GCard {
            GText(decHtml(q.optString("title")), p.text, 14f, FontWeight.SemiBold, modifier = if (link.startsWith("https://")) Modifier.clickable { open(link) } else Modifier)
            GText(q.optInt("score", 0).toString() + t(" تقييم | ") + q.optInt("answer_count", 0) + t(" إجابات | بقلم ") + decHtml(q.optJSONObject("owner")?.optString("display_name") ?: ""), p.muted, 11.5f, modifier = Modifier.padding(top = 4.dp))
        }
        Spacer(Modifier.height(8.dp))
    }
    GText(t("المصدر: Expatriates Stack Exchange | الترخيص: CC BY-SA 4.0"), p.muted, 11.5f, modifier = Modifier.padding(top = 4.dp).clickable { open("https://expatriates.stackexchange.com") })
}

private fun decHtml(s: String): String = s.replace("&quot;", "\"").replace("&#39;", "'").replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">")

private fun fetchSE(country: String): Pair<org.json.JSONArray?, Boolean> {
    val tag = HS.TAG[country] ?: "germany"
    val url = "https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=votes&site=expatriates&pagesize=10&tagged=" + java.net.URLEncoder.encode(tag, "UTF-8")
    val c = java.net.URL(url).openConnection() as java.net.HttpURLConnection
    c.connectTimeout = 12000; c.readTimeout = 20000
    c.setRequestProperty("Accept", "application/json")
    val txt = c.inputStream.bufferedReader().readText()
    val o = org.json.JSONObject(txt)
    return Pair(o.optJSONArray("items") ?: org.json.JSONArray(), true)
}

@Composable
fun AskCard(onSend: (String) -> Unit) {
    var body by remember { mutableStateOf("") }
    GCard {
        Field(t("اسأل سؤالًا في مجتمعك (يراه الجميع)", "Ask your community (visible to everyone)")) { TextBox(body, { body = it.take(400) }, hint = t("اكتب سؤالك...", "Write your question...")) }
        Btn(t("نشر السؤال", "Post question"), true, {
            if (body.trim().length < 2) { Ui.toast("السؤال قصير جدًا"); return@Btn }
            onSend(body.trim()); body = ""
        })
    }
}

@Composable
fun SharedPost(q: CityRepo.Post, ans: List<CityRepo.Post>, scope: kotlinx.coroutines.CoroutineScope) {
    val p = LocalPal.current
    val mine = Sb.session != null && q.userId == Sb.session!!.userId
    GCard {
        GText(q.name, p.text, 14f, FontWeight.Bold)
        GText(timeAgo(q.createdAt), p.muted, 11f)
        GText(q.body, p.text, 14f, lineHeight = 21f, modifier = Modifier.padding(top = 4.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.padding(top = 6.dp)) {
            GText(t("الإجابات", "Answers") + " (${ans.size})", p.primary, 13f, FontWeight.SemiBold, modifier = Modifier.clickable { CityRepo.openQ[q.id] = !(CityRepo.openQ[q.id] ?: false) })
            if (mine) GText(t("حذف", "Delete"), p.danger, 13f, modifier = Modifier.clickable { CityRepo.del(scope, "p", q.id) })
            else GText(t("إبلاغ", "Report"), p.muted, 13f, modifier = Modifier.clickable { CityRepo.report(scope, "p", q.id) })
        }
        if (CityRepo.openQ[q.id] == true) {
            Spacer(Modifier.height(8.dp))
            ans.forEach { a ->
                val aMine = Sb.session != null && a.userId == Sb.session!!.userId
                Column(Modifier.fillMaxWidth().padding(bottom = 8.dp)) {
                    Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        GText(a.name, p.primary, 13f, FontWeight.Bold, Modifier.weight(1f))
                        if (aMine) GText(t("حذف", "Delete"), p.danger, 11f, modifier = Modifier.clickable { CityRepo.del(scope, "a", a.id) })
                        else GText(t("إبلاغ", "Report"), p.muted, 11f, modifier = Modifier.clickable { CityRepo.report(scope, "a", a.id) })
                    }
                    GText(a.body, p.text, 13f, lineHeight = 19f)
                }
            }
            if (Sb.session != null) {
                var ab by remember { mutableStateOf("") }
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                    Box(Modifier.weight(1f)) { TextBox(ab, { ab = it.take(400) }, hint = t("اكتب إجابتك...", "Write your answer...")) }
                    Btn(t("إرسال", "Send"), true, { if (ab.trim().isNotEmpty()) { CityRepo.answer(scope, q.id, ab.trim()); ab = "" } })
                }
            } else GText(t("سجّل الدخول لتكتب إجابة.", "Sign in to write an answer."), p.muted, 12f, modifier = Modifier.padding(top = 8.dp))
        }
    }
}

@Composable
fun LocalCityBody(city: String) {
    val p = LocalPal.current
    val tk = CityRepo.tick
    AskCard { body -> CityRepo.addLocal(city, "q", "", body); Ui.toast("تم النشر على جهازك") }
    val all = CityRepo.localPosts(city)
    val qs = all.filter { it.type == "q" }.sortedByDescending { it.createdAt }
    if (qs.isEmpty()) Empty(t("لا توجد أسئلة في هذه المدينة بعد. كن أول من يسأل.", "No questions in this city yet. Be the first to ask."))
    qs.forEach { q ->
        val ans = all.filter { it.type == "a" && it.qid == q.id }.sortedBy { it.createdAt }
        GCard {
            GText(q.author, p.text, 14f, FontWeight.Bold)
            GText(timeAgo(q.createdAt), p.muted, 11f)
            GText(q.body, p.text, 14f, lineHeight = 21f, modifier = Modifier.padding(top = 4.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.padding(top = 6.dp)) {
                GText(t("الإجابات", "Answers") + " (${ans.size})", p.primary, 13f, FontWeight.SemiBold, modifier = Modifier.clickable { CityRepo.openQ[q.id] = !(CityRepo.openQ[q.id] ?: false) })
                GText(t("حذف", "Delete"), p.danger, 13f, modifier = Modifier.clickable { CityRepo.delLocal(q.id) })
            }
            if (CityRepo.openQ[q.id] == true) {
                Spacer(Modifier.height(8.dp))
                ans.forEach { a -> Column(Modifier.padding(bottom = 8.dp)) { GText(a.author, p.primary, 13f, FontWeight.Bold); GText(a.body, p.text, 13f, lineHeight = 19f) } }
                var ab by remember { mutableStateOf("") }
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                    Box(Modifier.weight(1f)) { TextBox(ab, { ab = it.take(400) }, hint = t("اكتب إجابتك...", "Write your answer...")) }
                    Btn(t("إرسال", "Send"), true, { if (ab.trim().isNotEmpty()) { CityRepo.addLocal(city, "a", q.id, ab.trim()); ab = "" } })
                }
            }
        }
    }
}

@Composable
fun CityPickForm(country: String) {
    val p = LocalPal.current
    var q by remember { mutableStateOf("") }
    ModalTitle(t("مدن ", "Cities of ") + country)
    TextBox(q, { q = it }, hint = t("اكتب اسم المدينة", "Type a city name"))
    val rows = remember(country, q) { WorldCities.search(country, q, 60) }
    Spacer(Modifier.height(8.dp))
    if (rows.isEmpty()) GText(t("مفيش مدينة بالاسم ده. اضغط + لإضافتها بنفسك.", "No city with that name. Tap + to add it yourself."), p.muted, 12.5f)
    rows.forEach { (label, value) ->
        GText(label, p.text, 14f, modifier = Modifier.fillMaxWidth().clickable {
            CityRepo.addCity(value); CityRepo.posts = null; CityRepo.failed = false; Ui.close()
        }.padding(vertical = 8.dp))
    }
    Spacer(Modifier.height(6.dp))
    Btn(t("إغلاق", "Close"), false, { Ui.close() })
}

@Composable
fun NewCityForm() {
    var name by remember { mutableStateOf("") }
    ModalTitle(t("إضافة مدينة", "Add a city"))
    Field(t("اسم المدينة", "City name")) { TextBox(name, { name = it.take(40) }) }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
        Btn(t("إضافة", "Add"), true, { if (name.trim().isNotEmpty()) { CityRepo.addCity(name.trim()); Ui.close() } })
        Btn(t("إلغاء", "Cancel"), false, { Ui.close() })
    }
}
