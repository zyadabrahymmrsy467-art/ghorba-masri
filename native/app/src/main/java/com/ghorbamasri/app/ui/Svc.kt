@file:OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)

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

/** Service guides (guides.json on the site, bundled copy as offline fallback), mirroring the web app's SVC view. */
object SvcRepo {
    var data by mutableStateOf<JSONObject?>(null)
    var loading by mutableStateOf(false)
    var failed by mutableStateOf(false)
    var country by mutableStateOf("")
    var openId by mutableStateOf<String?>(null)

    private val MONTHS = mapOf("01" to "يناير", "02" to "فبراير", "03" to "مارس", "04" to "أبريل", "05" to "مايو", "06" to "يونيو",
        "07" to "يوليو", "08" to "أغسطس", "09" to "سبتمبر", "10" to "أكتوبر", "11" to "نوفمبر", "12" to "ديسمبر")
    private val MONTHS_EN = mapOf("01" to "January", "02" to "February", "03" to "March", "04" to "April", "05" to "May", "06" to "June",
        "07" to "July", "08" to "August", "09" to "September", "10" to "October", "11" to "November", "12" to "December")
    private val ICONS = mapOf("residence-permit" to "idcard", "family-reunification" to "family", "tax-id" to "receipt", "codice-fiscale" to "receipt",
        "health-insurance" to "health", "health-ssn" to "health", "driving-licence" to "car", "translation" to "translate",
        "anmeldung" to "homecheck", "residency" to "homecheck", "cv" to "cv")

    fun reviewedLabel(iso: String): String {
        val m = Regex("^(\\d{4})-(\\d{2})$").find(iso) ?: return ""
        val mm = (if (App.lang == "en") MONTHS_EN else MONTHS)[m.groupValues[2]] ?: return ""
        return mm + " " + m.groupValues[1]
    }
    fun iconFor(id: String): String = ICONS[id.replace(Regex("^(de|it)-"), "")] ?: "checklist"
    fun countryName(c: JSONObject): String {
        val ar = c.optString("name_ar")
        if (App.lang != "en") return ar
        return try {
            val n = java.util.Locale("", c.optString("code").uppercase()).getDisplayCountry(java.util.Locale.ENGLISH)
            if (n.isNullOrEmpty()) ar else n
        } catch (e: Exception) { ar }
    }

    fun load(scope: kotlinx.coroutines.CoroutineScope) {
        if (loading || data != null) return
        loading = true
        scope.launch {
            val live = withContext(Dispatchers.IO) {
                try {
                    val c = java.net.URL("https://zyadabrahymmrsy467-art.github.io/ghorba-masri/guides.json").openConnection() as java.net.HttpURLConnection
                    c.connectTimeout = 12000; c.readTimeout = 20000; c.useCaches = false
                    if (c.responseCode in 200..299) c.inputStream.bufferedReader().readText() else null
                } catch (e: Exception) { null }
            }
            var j: JSONObject? = null
            if (live != null) try { j = JSONObject(live) } catch (e: Exception) {}
            if (j == null) try { j = JSONObject(App.appCtx.assets.open("guides.json").bufferedReader().readText()) } catch (e: Exception) {}
            if (j != null && j.has("countries")) {
                data = j; failed = false
                App.sp.edit().putString("svc_guides", j.toString()).apply()
            } else {
                try { val c = JSONObject(App.sp.getString("svc_guides", "{}")); if (c.has("countries")) { data = c; failed = false } else failed = true } catch (e: Exception) { failed = true }
            }
            loading = false
        }
    }
    fun countries(): List<JSONObject> {
        val a = data?.optJSONArray("countries") ?: return emptyList()
        return (0 until a.length()).map { a.getJSONObject(it) }.filter { it.optString("name_ar").isNotEmpty() && it.optJSONArray("services")?.length() ?: 0 > 0 }
    }
    fun current(): JSONObject? {
        val cs = countries(); if (cs.isEmpty()) return null
        var c = cs.firstOrNull { it.optString("code") == country }
        if (c == null) {
            val home = App.profile?.country ?: ""
            c = cs.firstOrNull { it.optString("name_ar") == home } ?: cs[0]
        }
        country = c.optString("code").ifEmpty { c.optString("name_ar") }
        return c
    }
}

fun svcArr(o: JSONObject, k: String): List<String> {
    val a = o.optJSONArray(k) ?: return emptyList()
    return (0 until a.length()).map { a.optString(it).trim() }.filter { it.isNotEmpty() }
}
fun svcStripNum(t: String) = t.replace(Regex("^\\s*\\d+\\s*[.)\\-]\\s*"), "")
fun svcStepCount(s: JSONObject): Int { var n = svcArr(s, "steps_ar").size; if (n == 0) n = svcArr(s, "stages_ar").size; return n }
fun svcStepLabel(n: Int): String {
    if (n == 0) return ""
    val ar = when { n == 1 -> "خطوة واحدة"; n == 2 -> "خطوتان"; n in 3..10 -> "$n خطوات"; else -> "$n خطوة" }
    return t(ar, if (n == 1) "1 step" else "$n steps")
}
fun svcHost(u: String): String = try { java.net.URL(u).host.removePrefix("www.") } catch (e: Exception) { "" }

@Composable
fun SvcScreen(scroll: Int = 0) {
    val p = LocalPal.current
    val scope = rememberCoroutineScope()
    LaunchedEffect(Unit) { SvcRepo.load(scope) }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        GText(t("أدلة الخدمات", "Service guides"), p.text, 23f, FontWeight.ExtraBold, Modifier.padding(bottom = 8.dp))
        when {
            SvcRepo.data == null && !SvcRepo.failed -> Empty(t("جارٍ تحميل الأدلة…", "Loading the guides…"))
            SvcRepo.failed -> GCard {
                GText(t("تعذّر تحميل الأدلة. اتأكد من الاتصال وجرّب تاني.", "Could not load the guides. Check your connection and try again."), p.muted, 14f, align = androidx.compose.ui.text.style.TextAlign.Center, modifier = Modifier.fillMaxWidth())
                Spacer(Modifier.height(10.dp))
                Btn(t("إعادة المحاولة", "Try again"), true, { SvcRepo.failed = false; SvcRepo.load(scope) }, Modifier.align(androidx.compose.ui.Alignment.CenterHorizontally))
            }
            else -> SvcBody()
        }
    }
}

@Composable
fun SvcBody() {
    val p = LocalPal.current
    val cs = SvcRepo.countries()
    val cur = SvcRepo.current()
    if (cur == null) {
        GText(t("الأوراق والإجراءات الرسمية في الدولة اللي انت فيها، خطوة بخطوة.", "Official paperwork and procedures for the country you are in, step by step."), p.muted, 14f)
        Empty(t("مفيش أدلة منشورة لسه. كل دليل بيتضاف بعد مراجعة المصادر الرسمية للدولة.", "No guides published yet. Each one is added after its official sources are reviewed."))
        return
    }
    val services = (cur.optJSONArray("services") ?: JSONArray()).let { a -> (0 until a.length()).map { a.getJSONObject(it) }.filter { it.optString("title_ar").trim().isNotEmpty() } }
    val open = services.firstOrNull { it.optString("id").trim() == SvcRepo.openId }
    if (open != null) { SvcDetail(cur, open); return }
    GText(t("الأوراق والإجراءات الرسمية في الدولة اللي انت فيها، خطوة بخطوة، وكل دليل بلينك الجهة الرسمية.", "Official paperwork and procedures for your country, step by step, with the official link for each guide."), p.muted, 14f, modifier = Modifier.padding(bottom = 10.dp))
    if (cs.size > 1) Chips(cs.map { SvcRepo.countryName(it) }, SvcRepo.countryName(cur)) { name ->
        val pick = cs.firstOrNull { SvcRepo.countryName(it) == name }
        if (pick != null) { SvcRepo.country = pick.optString("code"); SvcRepo.openId = null }
    }
    val rev = SvcRepo.reviewedLabel(SvcRepo.data?.optString("reviewed") ?: "")
    if (rev.isNotEmpty()) GText(t("آخر مراجعة: ", "Last reviewed: ") + rev, p.muted, 12f, modifier = Modifier.padding(bottom = 10.dp))
    if (services.isEmpty()) Empty(t("مفيش خدمات منشورة للدولة دي لسه.", "No services published for this country yet."))
    services.forEach { s ->
        GCard(onClick = { SvcRepo.openId = s.optString("id").trim() }) {
            Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                GIcon(SvcRepo.iconFor(s.optString("id").trim()), p.primary, 22.dp)
                Column(Modifier.weight(1f)) {
                    Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        GText(s.optString("title_ar").trim(), p.text, 15f, FontWeight.Bold, Modifier.weight(1f))
                        val n = svcStepCount(s); if (n > 0) Badge(svcStepLabel(n))
                    }
                    val who = s.optString("who_ar").trim()
                    if (who.isNotEmpty()) GText(who.take(130), p.muted, 12f, modifier = Modifier.padding(top = 4.dp))
                    if (rev.isNotEmpty()) GText(t("آخر مراجعة: ", "Last reviewed: ") + rev, p.muted, 11f, modifier = Modifier.padding(top = 4.dp))
                }
            }
        }
    }
}

@Composable
fun SvcCard(title: String, content: @Composable () -> Unit) {
    val p = LocalPal.current
    GCard {
        GText(title, p.text, 16f, FontWeight.Bold, Modifier.padding(bottom = 6.dp))
        content()
    }
}

@Composable
fun SvcDetail(c: JSONObject, s: JSONObject) {
    val p = LocalPal.current
    GText("‹ " + t("كل الخدمات", "All services"), p.primary, 13f, FontWeight.SemiBold, modifier = Modifier.clickable { SvcRepo.openId = null })
    GText(s.optString("title_ar").trim(), p.text, 22f, FontWeight.ExtraBold, Modifier.padding(top = 12.dp, bottom = 6.dp))
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically, modifier = Modifier.padding(bottom = 12.dp)) {
        Badge(SvcRepo.countryName(c))
        val rev = SvcRepo.reviewedLabel(SvcRepo.data?.optString("reviewed") ?: "")
        if (rev.isNotEmpty()) GText(t("آخر مراجعة: ", "Last reviewed: ") + rev, p.muted, 12f)
    }
    fun txt(k: String) = s.optString(k).trim()
    if (txt("what_ar").isNotEmpty()) SvcCard(t("ما هي الخدمة", "What it is")) { GText(txt("what_ar"), p.text, 14f, lineHeight = 22f) }
    if (txt("who_ar").isNotEmpty()) SvcCard(t("مين يحتاجها", "Who needs it")) { GText(txt("who_ar"), p.text, 14f, lineHeight = 22f) }
    if (txt("authority_ar").isNotEmpty()) SvcCard(t("الجهة المسؤولة", "Responsible authority")) { GText(txt("authority_ar"), p.text, 14f, lineHeight = 22f) }
    val stages = svcArr(s, "stages_ar"); if (stages.isNotEmpty()) SvcCard(t("المراحل", "Stages")) { stages.forEach { GText("• " + svcStripNum(it), p.text, 14f, lineHeight = 22f, modifier = Modifier.padding(bottom = 4.dp)) } }
    val steps = svcArr(s, "steps_ar"); if (steps.isNotEmpty()) SvcCard(t("الخطوات", "Steps")) { steps.forEachIndexed { i, x -> GText("" + (i + 1) + ". " + svcStripNum(x), p.text, 14f, lineHeight = 22f, modifier = Modifier.padding(bottom = 4.dp)) } }
    val docs = svcArr(s, "documents_ar"); if (docs.isNotEmpty()) SvcCard(t("المستندات المطلوبة", "Documents needed")) { docs.forEach { GText("• " + it, p.text, 14f, lineHeight = 22f, modifier = Modifier.padding(bottom = 4.dp)) } }
    if (txt("fees_ar").isNotEmpty() || txt("timing_ar").isNotEmpty()) SvcCard(t("الرسوم والمدة", "Fees and timing")) {
        if (txt("fees_ar").isNotEmpty()) { GText(t("الرسوم", "Fees"), p.text, 14f, FontWeight.Bold); GText(txt("fees_ar"), p.text, 14f, lineHeight = 22f, modifier = Modifier.padding(bottom = 10.dp)) }
        if (txt("timing_ar").isNotEmpty()) { GText(t("المدة", "Timing"), p.text, 14f, FontWeight.Bold); GText(txt("timing_ar"), p.text, 14f, lineHeight = 22f) }
    }
    if (txt("varies_ar").isNotEmpty()) SvcCard(t("يختلف حسب المدينة", "Varies by city")) { GText(txt("varies_ar"), p.text, 14f, lineHeight = 22f) }
    val unver = svcArr(s, "unverified_ar")
    if (unver.isNotEmpty()) SvcCard(t("لازم تتأكد", "Check this yourself")) { unver.forEach { GText("• " + it, p.text, 14f, lineHeight = 22f, modifier = Modifier.padding(bottom = 4.dp)) } }
    val url = txt("official_url")
    if (url.startsWith("https://")) Btn(t("افتح الصفحة الرسمية ↗", "Open the official page ↗"), true, { openUrl(url) }, Modifier.fillMaxWidth().padding(bottom = 10.dp), small = false)
    val extras = svcArr(s, "extra_urls").filter { it.startsWith("https://") }
    if (extras.isNotEmpty()) {
        GText(t("مصادر إضافية:", "More sources:"), p.text, 14f, FontWeight.Bold, Modifier.padding(bottom = 6.dp))
        extras.forEach { u -> GText((svcHost(u).ifEmpty { u }) + " ↗", p.primary, 13f, FontWeight.SemiBold, modifier = Modifier.padding(bottom = 6.dp).clickable { openUrl(u) }) }
    }
    Spacer(Modifier.height(10.dp))
}
