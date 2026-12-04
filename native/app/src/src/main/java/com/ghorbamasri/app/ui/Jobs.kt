@file:OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)

package com.ghorbamasri.app.ui

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.ghorbamasri.app.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject

/** Filter state, mirroring the web app's state.jobFilter. */
object JobFilter {
    var q by mutableStateOf("")
    var country by mutableStateOf("")
    var city by mutableStateOf("")
    var field by mutableStateOf("")
    var type by mutableStateOf("")
    var origin by mutableStateOf("")
    var lang by mutableStateOf("")
    var limit by mutableStateOf(40)
    fun reset() { q = ""; country = ""; city = ""; field = ""; type = ""; origin = ""; lang = ""; limit = 40 }
    val active get() = q.isNotEmpty() || country.isNotEmpty() || city.isNotEmpty() || field.isNotEmpty() || type.isNotEmpty() || origin.isNotEmpty() || lang.isNotEmpty()
}

fun openUrl(url: String) {
    try { App.appCtx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) {}
}

/** POST/DELETE with the session token; opens sign-in when there is none, like the web app's shWrite. */
fun shWrite(path: String, method: String, body: JSONObject?, done: (Res?) -> Unit) {
    kotlinx.coroutines.CoroutineScope(Dispatchers.Main).launch {
        val t = withContext(Dispatchers.IO) { Sb.token() }
        if (t == null) { Ui.toast("سجّل الدخول أولًا"); showAuth("login"); done(null); return@launch }
        val r = withContext(Dispatchers.IO) { Sb.fetch(path, method, body, token = t, headers = mapOf("Prefer" to "return=minimal")) }
        done(r)
    }
}

fun List<Job>.filtered(): List<Job> = filter { j ->
    if (JobFilter.q.isNotEmpty() && !JobsRepo.matchesQ(j, JobFilter.q)) return@filter false
    if (JobFilter.country.isNotEmpty() && j.country != JobFilter.country) return@filter false
    if (JobFilter.city.isNotEmpty() && !Search.cityMatch(j.city, JobFilter.city)) return@filter false
    if (JobFilter.field.isNotEmpty() && j.field != JobFilter.field) return@filter false
    if (JobFilter.type.isNotEmpty() && j.type != JobFilter.type) return@filter false
    if (JobFilter.lang.isNotEmpty()) {
        val jl = Search.jobTitleLang(j.title)
        when (JobFilter.lang) {
            "en" -> if (jl != "en") return@filter false
            "ar" -> if (jl != "ar") return@filter false
            "enar" -> if (jl != "en" && jl != "ar") return@filter false
            "local" -> if (jl != "local") return@filter false
        }
    }
    if (JobFilter.origin == "user" && j.imported) return@filter false
    if (JobFilter.origin == "imported" && !j.imported) return@filter false
    true
}

@Composable
fun JobsScreen(go: (String) -> Unit, initScroll: Int = 0) {
    val p = LocalPal.current
    val scope = rememberCoroutineScope()
    LaunchedEffect(Unit) { JobsRepo.ensure(scope) }
    val jaCountry = JobFilter.country.ifEmpty { App.profile?.country ?: "" }
    val notifOn = App.sp.getBoolean("gm_notif_jobs", false)
    val newJobs = if (notifOn) JobsRepo.newInCountry(jaCountry) else emptyList()
    if (notifOn && jaCountry.isNotEmpty() && JobsRepo.loadedAt > 0) {
        LaunchedEffect(jaCountry, JobsRepo.loadedAt) { delay(8000); JobsRepo.markSeen(jaCountry) }
    }

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(initScroll)).padding(16.dp)) {
        GText(t("الوظائف"), p.text, 23f, FontWeight.ExtraBold, Modifier.padding(bottom = 8.dp))
        Banner(
            if (JobsRepo.failed && JobsRepo.jobs.isEmpty()) t("تعذّر الاتصال بالخادم المشترك. لا توجد إعلانات لعرضها الآن، وأي إعلان تضيفه سيبقى على جهازك فقط حتى يعود الاتصال.")
            else if (JobsRepo.failed) t("لا يوجد اتصال الآن. تعرض آخر نسخة محفوظة على جهازك، والنشر غير متاح حتى يعود الاتصال.")
            else t("إعلانات مشتركة: ما تنشره بعد تسجيل الدخول يراه كل مستخدمي التطبيق مع اسمك الظاهر. لا تتم مراجعة الإعلانات قبل ظهورها، والإعلان الذي يبلّغ عنه 3 أشخاص يختفي. ")
        )
        if (!JobsRepo.failed) GText(t("ملاحظة الخصوصية"), p.primary, 12f, FontWeight.SemiBold, Modifier.padding(bottom = 12.dp).clickable { Ui.show { PrivacyNote() } })
        AuthBar(go)
        JobFilterCard(scope)
        JobAlertsCard()
        if (newJobs.isNotEmpty()) Banner(t("🔔 عندك " + newJobs.size + " وظيفة جديدة في " + jaCountry + " منذ آخر زيارة. الجديد عليه علامة خضراء.",
            "You have " + newJobs.size + " new jobs in " + jaCountry + " since your last visit. New ones carry a green badge."), "ok")
        val list = JobsRepo.jobs.filtered()
        SectionHeader(t("النتائج (") + list.size + ")", null)
        if (JobsRepo.jobs.isNotEmpty()) JobsSourcesNote()
        when {
            JobsRepo.jobs.isEmpty() && JobsRepo.loading -> Empty(t("جارٍ تحميل الإعلانات المشتركة..."))
            list.isEmpty() -> Empty(if (JobFilter.active) t("لا توجد وظائف مطابقة للفلاتر.") else t("لا توجد إعلانات وظائف بعد. كن أول من ينشر."))
            else -> {
                list.take(JobFilter.limit).forEach { j -> JobCard(j, newJobs.any { it.id == j.id }) }
                if (list.size > JobFilter.limit) Btn(t("عرض المزيد (") + (list.size - JobFilter.limit) + ")", false, { JobFilter.limit += 40 }, Modifier.fillMaxWidth(), small = false)
            }
        }
        Spacer(Modifier.height(16.dp))
    }
}

@Composable
fun PrivacyNote() {
    val p = LocalPal.current
    ModalTitle(t("ملاحظة الخصوصية"))
    GText(t("نحفظ بريدك الإلكتروني وكلمة مرور مشفّرة والاسم الذي تختاره، لأجل تسجيل الدخول فقط. لا نبيع بياناتك ولا نرسل لك إعلانات. نرسل فقط رسائل تأكيد البريد وإعادة تعيين كلمة المرور."), p.text, 14f, lineHeight = 24f)
    Spacer(Modifier.height(8.dp))
    GText(t("الأسئلة والإجابات وإعلانات الوظائف والسكن التي تنشرها والاسم الظاهر معها يراها كل من يفتح التطبيق. لا تكتب رقم هاتفك أو عنوانك أو بيانات مستنداتك إلا إذا قبلت ظهورها للجميع."), p.text, 14f, lineHeight = 24f)
    Spacer(Modifier.height(8.dp))
    GText(t("لا تتم مراجعة المنشورات أو الإعلانات قبل ظهورها. يمكنك حذف منشوراتك وإجاباتك وإعلاناتك في أي وقت، والإبلاغ عن أي محتوى مسيء، والمحتوى الذي يبلّغ عنه 3 مستخدمين يختفي تلقائيًا."), p.text, 14f, lineHeight = 24f)
    Spacer(Modifier.height(8.dp))
    GText(t("التطبيق تجريبي. تستطيع حذف حسابك وكل ما نشرته في أي وقت من صفحة «حسابي»."), p.text, 14f, lineHeight = 24f)
    Spacer(Modifier.height(8.dp))
    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        GText(t("سياسة الخصوصية الكاملة"), p.primary, 13f, FontWeight.SemiBold, Modifier.clickable { openUrl("https://zyadabrahymmrsy467-art.github.io/ghorba-masri/privacy.html") })
        GText(t("شروط الاستخدام"), p.primary, 13f, FontWeight.SemiBold, Modifier.clickable { openUrl("https://zyadabrahymmrsy467-art.github.io/ghorba-masri/terms.html") })
    }
    FlowButtons { Btn(t("حسنًا"), true, { Ui.close() }, small = false) }
}

@Composable
fun JobFilterCard(scope: kotlinx.coroutines.CoroutineScope) {
    val p = LocalPal.current
    var q by remember { mutableStateOf(JobFilter.q) }
    var country by remember { mutableStateOf(JobFilter.country) }
    var city by remember { mutableStateOf(JobFilter.city) }
    var field by remember { mutableStateOf(JobFilter.field) }
    var type by remember { mutableStateOf(JobFilter.type) }
    var origin by remember { mutableStateOf(JobFilter.origin) }
    var lang by remember { mutableStateOf(JobFilter.lang) }
    GCard {
        Field(t("بحث")) { TextBox(q, { q = it }, hint = t("اسم الوظيفة أو الوصف")) }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Box(Modifier.weight(1f)) { Field(t("الدولة")) { TextBox(country, { country = it }, hint = t("أي دولة")) } }
            Box(Modifier.weight(1f)) { Field(t("المدينة")) { TextBox(city, { city = it }, hint = t("أي مدينة")) } }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Box(Modifier.weight(1f)) { Field(t("المجال")) { GSelect(field, listOf("") + App.strings("JOB_FIELDS"), { field = it }, { if (it.isEmpty()) t("الكل") else t(it) }) } }
            Box(Modifier.weight(1f)) { Field(t("نوع العمل")) { GSelect(type, listOf("") + App.strings("JOB_TYPES"), { type = it }, { if (it.isEmpty()) t("الكل") else t(it) }) } }
        }
        Field(t("مصدر الإعلان")) {
            GSelect(origin, listOf("", "user", "imported"), { origin = it }, {
                when (it) { "user" -> t("نشرها مستخدمو التطبيق"); "imported" -> t("مستوردة من مواقع وظائف"); else -> t("الكل") }
            })
        }
        Field(t("لغة الإعلان", "Listing language")) {
            GSelect(lang, listOf("", "enar", "en", "ar", "local"), { lang = it }, {
                when (it) {
                    "enar" -> t("إنجليزي أو عربي", "English or Arabic"); "en" -> t("إعلان بالإنجليزي", "Written in English")
                    "ar" -> t("إعلان بالعربي", "Written in Arabic"); "local" -> t("بلغة البلد", "Written in the local language"); else -> t("الكل", "All")
                }
            })
        }
        GText(t("الإنجليزي أو العربي غالبًا معناه مش محتاج لغة البلد، لكن ده تقدير من عنوان الإعلان بس. اقرأ الوصف الكامل وتأكد قبل التقديم.", "English or Arabic usually means no local language is needed, but this is estimated from the listing title only. Read the full description and confirm before applying."), p.muted, 12f, modifier = Modifier.padding(bottom = 10.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Btn(t("تطبيق"), true, {
                JobFilter.q = q; JobFilter.country = country; JobFilter.city = city; JobFilter.field = field
                JobFilter.type = type; JobFilter.origin = origin; JobFilter.lang = lang; JobFilter.limit = 40
                JobsRepo.descSearch(scope, q)
            })
            Btn(t("إعادة تعيين"), false, { q = ""; country = ""; city = ""; field = ""; type = ""; origin = ""; lang = ""; JobFilter.reset(); JobsRepo.descSearch(scope, "") })
            Btn(t("إضافة إعلان"), false, { Ui.show { AddJobForm() } })
        }
    }
}

@Composable
fun JobsSourcesNote() {
    val p = LocalPal.current
    val ok = JobsRepo.status.filter { it.ok && it.lastOk > 0 }
    val bad = JobsRepo.status.filter { !it.ok }
    Column {
        if (ok.isNotEmpty()) {
            val grp = LinkedHashMap<String, ArrayList<String>>()
            ok.forEach { x -> grp.getOrPut(x.sourceName) { ArrayList() }.let { if (!it.contains(x.country)) it.add(x.country) } }
            val names = grp.map { (n, cs) -> n + " (" + (if (cs.size > 3) "" + cs.size + " دولة" else cs.joinToString("، ")) + ")" }
            val last = ok.maxOf { it.lastOk }
            GText(t("وظائف مستوردة من مصادر خارجية: ") + names.joinToString("، ") + t(". كل إعلان مستورد عليه اسم مصدره ورابط الإعلان الأصلي، والتقديم يتم على موقع المصدر. آخر تحديث ") + t(timeAgo(last)) + t("."),
                p.muted, 12f, modifier = Modifier.padding(bottom = 6.dp))
        }
        if (bad.isNotEmpty()) GText(t("تعذّر آخر تحديث من: ") + bad.take(6).joinToString("، ") { it.sourceName + " (" + it.country + ")" } + t(". تظهر آخر نسخة محفوظة."), p.muted, 12f, modifier = Modifier.padding(bottom = 6.dp))
        if (JobsRepo.impFailed) GText(t("تعذّر تحميل الوظائف المستوردة الآن."), p.muted, 12f, modifier = Modifier.padding(bottom = 6.dp))
        if (JobFilter.country.isNotEmpty() && JobFilter.country != "عن بعد" && ok.none { it.country == JobFilter.country })
            GText(t("لا يوجد مصدر وظائف مستورد لـ ") + JobFilter.country + t(" حتى الآن. الإعلانات هنا ينشرها المستخدمون فقط."), p.muted, 12f, modifier = Modifier.padding(bottom = 6.dp))
        Spacer(Modifier.height(6.dp))
    }
}

@Composable
fun JobCard(j: Job, isNew: Boolean) {
    val p = LocalPal.current
    GCard {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
            GText(j.title, p.text, 16f, FontWeight.Bold, Modifier.weight(1f))
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Badge(t("من الخادم"), "remote")
                if (isNew) Badge(t("جديد"), "verified")
            }
        }
        Spacer(Modifier.height(6.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            Meta("pin", j.country + (if (j.city.isNotEmpty()) " - " + j.city else ""))
            Meta("coins", j.salary.ifEmpty { t("غير محدد") })
        }
        if (!j.imported) {
            Spacer(Modifier.height(4.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                Meta("clock", j.hours.ifEmpty { t("غير محدد") })
                Meta("tag", j.field.ifEmpty { t("غير محدد") })
            }
        }
        Spacer(Modifier.height(4.dp))
        if (j.imported) {
            Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                Meta("briefcase", j.company.ifEmpty { t("شركة غير مذكورة") })
                GText(t(timeAgo(j.createdAt)), p.muted, 13f)
            }
            Spacer(Modifier.height(4.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Badge(t("مستورد من ", "Imported from ") + j.source, "remote")
                if (j.remote) Badge(t("عن بعد"))
            }
        } else {
            Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                Meta("user", j.author)
                GText(t(timeAgo(j.createdAt)), p.muted, 13f)
            }
            Spacer(Modifier.height(4.dp))
            Badge(t("نشره مستخدم"), "verified")
        }
        Spacer(Modifier.height(8.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Btn(t("التفاصيل"), true, { Ui.show { JobDetail(j) } })
            if (j.imported) Btn(t("الإعلان الأصلي"), false, { if (j.url.isNotEmpty()) openUrl(j.url) })
            else Btn(t("أنا مهتم"), false, { Ui.show { InterestForm("job", j.id) } })
            Btn(if (Store.isSaved("job", j.id)) t("إلغاء الحفظ") else t("حفظ"), false, {
                val now = Store.toggle("job", j.id); Ui.toast(if (now) "تم الحفظ" else "تم إلغاء الحفظ")
            })
            Btn(t("سجّلت تقديمي"), false, { applyLog(j) })
        }
    }
}

/** Imported descriptions load only when the job is opened. */
val impDescCache = mutableStateMapOf<String, String>()

@Composable
fun JobDetail(j0: Job) {
    val p = LocalPal.current
    var j by remember { mutableStateOf(j0) }
    var descLoading by remember { mutableStateOf(false) }
    if (j.imported && j.description.isEmpty() && !descLoading && !impDescCache.containsKey(j.id)) {
        descLoading = true
        kotlinx.coroutines.CoroutineScope(Dispatchers.Main).launch {
            val d = withContext(Dispatchers.IO) { Api.importedDesc(j.id.removePrefix("imp-")) }
            impDescCache[j.id] = d ?: ""
            j = Job(j.id, j.title, j.country, j.city, j.field, j.type, j.salary, j.hours, j.createdAt, j.author, j.shared, j.imported,
                j.company, j.url, j.remote, j.source, d ?: "", j.contact, j.userId, j.area, j.lat, j.lon, j.fetchedAt)
            descLoading = false
        }
    } else if (j.imported && j.description.isEmpty() && impDescCache.containsKey(j.id) && impDescCache[j.id]!!.isNotEmpty()) {
        j = Job(j.id, j.title, j.country, j.city, j.field, j.type, j.salary, j.hours, j.createdAt, j.author, j.shared, j.imported,
            j.company, j.url, j.remote, j.source, impDescCache[j.id]!!, j.contact, j.userId, j.area, j.lat, j.lon, j.fetchedAt)
    }
    ModalTitle(j.title)
    DetailRow(t("المكان:"), j.country + " — " + j.city + (if (j.area.isNotEmpty()) " — " + j.area else ""))
    if (!(j.imported && j.salary.isEmpty())) DetailRow(t("الراتب:"), j.salary.ifEmpty { t("غير محدد") })
    if (!j.imported) DetailRow(t("الساعات:"), j.hours.ifEmpty { t("غير محدد") })
    if (!(j.imported && j.type.isEmpty())) DetailRow(t("النوع:"), j.type.ifEmpty { t("غير محدد") })
    if (!j.imported) DetailRow(t("المجال:"), j.field.ifEmpty { t("غير محدد") })
    DetailRow(t("الوصف:"), if (descLoading) t("جاري تحميل الوصف...") else j.description.ifEmpty { if (j.imported) t("الوصف الكامل على الموقع الأصلي.") else "" })
    if (j.imported) {
        DetailRow(t("الشركة:"), j.company.ifEmpty { t("غير مذكورة") })
        DetailRow(t("تاريخ النشر:"), fmtDate(j.createdAt))
    } else DetailRow(t("التواصل:"), j.contact)
    if (j.shared && !j.imported) DetailRow(t("الناشر:"), j.author + " — " + timeAgo(j.createdAt))
    DetailRow(t("المصدر:"), if (j.imported) t("مستورد من ", "Imported from ") + j.source else t("نشره مستخدم في التطبيق"))
    if (j.imported) GText(t("هذا إعلان من موقع خارجي. التقديم والتفاصيل الكاملة على موقع المصدر. لا تدفع أي مبالغ مقابل وعد بوظيفة."), p.muted, 12f, modifier = Modifier.padding(top = 6.dp))
    FlowButtons {
        if (j.imported) Btn(t("فتح الإعلان الأصلي"), true, { if (j.url.isNotEmpty()) openUrl(j.url) }, small = false)
        else Btn(t("أنا مهتم"), true, { Ui.show { InterestForm("job", j.id) } }, small = false)
        Btn(if (Store.isSaved("job", j.id)) t("إلغاء الحفظ") else t("حفظ"), false, {
            val now = Store.toggle("job", j.id); Ui.toast(if (now) "تم الحفظ" else "تم إلغاء الحفظ"); Ui.close()
        }, small = false)
        Btn(t("سجّلت تقديمي"), false, { applyLog(j) }, small = false)
        if (j.shared && j.mine) Btn(t("حذف إعلاني"), false, { Ui.show { ConfirmDeleteJob(j) } }, small = false)
        else if (!j.imported) Btn(t("إبلاغ"), false, { Ui.show { ReportForm("job", j.id, true) } }, small = false)
        Btn(t("إغلاق"), false, { Ui.close() }, small = false)
    }
}

@Composable
fun DetailRow(label: String, value: String) {
    val p = LocalPal.current
    if (value.isEmpty()) return
    Row(Modifier.padding(bottom = 8.dp)) {
        GText(label + " ", p.text, 14f, FontWeight.Bold)
        GText(value, p.text, 14f, lineHeight = 22f)
    }
}

@Composable
fun ConfirmDeleteJob(j: Job) {
    ModalTitle(t("حذف هذا الإعلان للجميع؟"))
    FlowButtons {
        Btn(t("حذف"), true, {
            shWrite("/rest/v1/jobs?id=eq." + java.net.URLEncoder.encode(j.id, "UTF-8"), "DELETE", null) { r ->
                if (r == null) return@shWrite
                if (!r.ok) { Ui.toast(Sb.err(r)); return@shWrite }
                Ui.close(); Ui.toast("تم حذف إعلانك")
                JobsRepo.refresh(kotlinx.coroutines.CoroutineScope(Dispatchers.Main))
            }
        }, small = false)
        Btn(t("إلغاء"), false, { Ui.close() }, small = false)
    }
}

@Composable
fun InterestForm(type: String, itemId: String) {
    var name by remember { mutableStateOf(App.profile?.name ?: "") }
    var contact by remember { mutableStateOf("") }
    var message by remember { mutableStateOf("") }
    ModalTitle(t("إرسال الاهتمام"))
    Banner(t("سيُحفظ على جهازك."))
    Field(t("اسمك *")) { TextBox(name, { name = it.take(60) }) }
    Field(t("طريقة التواصل *")) { TextBox(contact, { contact = it.take(80) }) }
    Field(t("رسالة (اختياري)")) { TextBox(message, { message = it.take(400) }) }
    FlowButtons {
        Btn(t("إرسال"), true, {
            if (name.trim().isEmpty() || contact.trim().isEmpty()) { Ui.toast("أكمل الحقول المطلوبة"); return@Btn }
            Store.addLog("interests", JSONObject().put("type", type).put("itemId", itemId).put("name", name.trim()).put("contact", contact.trim()).put("message", message.trim()).put("at", System.currentTimeMillis()))
            Ui.close(); Ui.toast("تم حفظ طلب الاهتمام")
        }, small = false)
        Btn(t("إلغاء"), false, { Ui.close() }, small = false)
    }
}

@Composable
fun ReportForm(type: String, itemId: String, shared: Boolean) {
    val reasons = listOf("محتوى مضلل", "احتيال", "محتوى غير لائق", "مكرر", "أخرى")
    var reason by remember { mutableStateOf(reasons[0]) }
    var details by remember { mutableStateOf("") }
    ModalTitle(t("إبلاغ"))
    Banner(if (shared) t("يُرسَل البلاغ إلى الخادم المشترك باسم حسابك. المحتوى الذي يبلّغ عنه 3 مستخدمين يختفي للجميع.") else t("سيُحفظ محليًا فقط."))
    Field(t("السبب *")) { GSelect(reason, reasons, { reason = it }, { t(it) }) }
    Field(t("تفاصيل")) { TextBox(details, { details = it.take(300) }) }
    FlowButtons {
        Btn(t("إرسال"), true, {
            if (shared) {
                var r = reason
                if (details.trim().isNotEmpty()) r = (r + " — " + details.trim()).take(300)
                val body = JSONObject().put("target_type", type).put("target_id", itemId).put("reason", r)
                shWrite("/rest/v1/reports", "POST", body) { res ->
                    if (res == null) return@shWrite
                    if (!res.ok) { Ui.toast(Sb.err(res)); return@shWrite }
                    Ui.close(); Ui.toast("تم إرسال البلاغ، شكرًا لك")
                    JobsRepo.refresh(kotlinx.coroutines.CoroutineScope(Dispatchers.Main))
                }
            } else {
                Store.addLog("reports", JSONObject().put("type", type).put("itemId", itemId).put("reason", reason).put("details", details.trim()).put("at", System.currentTimeMillis()))
                Ui.close(); Ui.toast("تم تسجيل الإبلاغ")
            }
        }, small = false)
        Btn(t("إلغاء"), false, { Ui.close() }, small = false)
    }
}

/** Records the application locally; the applications tracker view reads this log. */
fun applyLog(j: Job) {
    if (Sb.session == null) { Ui.close(); showAuth("login"); Ui.toast("سجّل دخولك الأول عشان تسجّل طلباتك"); return }
    val dup = App.sp.getString("aplog", "[]") ?: "[]"
    if (dup.contains(j.id.take(80))) { Ui.toast("سجّلت هذه الوظيفة قبل كده"); return }
    Store.addLog("aplog", JSONObject().put("title", j.title).put("company", j.company).put("country", j.country).put("city", j.city)
        .put("source_job_id", j.id.take(80)).put("job_url", if (j.imported && j.url.startsWith("http")) j.url else "")
        .put("status", "تقدمت").put("at", System.currentTimeMillis()))
    Ui.toast("سجّلنا تقديمك، تابعه من «متابعة طلباتي»")
}

@Composable
fun AddJobForm() {
    val p = LocalPal.current
    val s = Sb.session
    var title by remember { mutableStateOf("") }
    var country by remember { mutableStateOf(App.profile?.country ?: "") }
    var city by remember { mutableStateOf(App.profile?.city ?: "") }
    var field by remember { mutableStateOf(App.strings("JOB_FIELDS")[0]) }
    var type by remember { mutableStateOf(App.strings("JOB_TYPES")[0]) }
    var salary by remember { mutableStateOf("") }
    var hours by remember { mutableStateOf("") }
    var desc by remember { mutableStateOf("") }
    var contact by remember { mutableStateOf("") }
    ModalTitle(t("إضافة إعلان وظيفة"))
    Banner(
        if (JobsRepo.jobs.isNotEmpty() || JobsRepo.loadedAt > 0) {
            if (s != null) t("سيظهر إعلانك لكل مستخدمي التطبيق مع اسمك الظاهر (") + s.name + t("). لا تكتب بيانات حساسة، ويمكنك حذف إعلانك في أي وقت.")
            else t("تحتاج تسجيل الدخول لنشر إعلانك لكل المستخدمين.")
        } else t("لا يوجد اتصال بالخادم المشترك. سيُحفظ إعلانك على جهازك فقط ولن يراه أحد غيرك.")
    )
    Field(t("العنوان *")) { TextBox(title, { title = it.take(80) }) }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Box(Modifier.weight(1f)) { Field(t("الدولة *")) { TextBox(country, { country = it }) } }
        Box(Modifier.weight(1f)) { Field(t("المدينة *")) { TextBox(city, { city = it.take(60) }) } }
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Box(Modifier.weight(1f)) { Field(t("المجال")) { GSelect(field, App.strings("JOB_FIELDS"), { field = it }, { t(it) }) } }
        Box(Modifier.weight(1f)) { Field(t("النوع")) { GSelect(type, App.strings("JOB_TYPES"), { type = it }, { t(it) }) } }
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Box(Modifier.weight(1f)) { Field(t("الراتب")) { TextBox(salary, { salary = it.take(80) }) } }
        Box(Modifier.weight(1f)) { Field(t("الساعات")) { TextBox(hours, { hours = it.take(80) }) } }
    }
    Field(t("الوصف")) { TextBox(desc, { desc = it.take(600) }) }
    Field(t("التواصل *")) { TextBox(contact, { contact = it.take(120) }) }
    FlowButtons {
        Btn(t("نشر"), true, {
            if (title.trim().length < 2 || country.trim().isEmpty() || city.trim().isEmpty()) { Ui.toast("أكمل الحقول المطلوبة"); return@Btn }
            if (contact.trim().length < 2) { Ui.toast("العنوان أو بيانات التواصل قصيرة جدًا"); return@Btn }
            val body = JSONObject().put("title", title.trim()).put("country", country.trim()).put("city", city.trim()).put("area", "")
                .put("field", field).put("job_type", type).put("salary", salary.trim()).put("hours", hours.trim())
                .put("description", desc.trim()).put("contact", contact.trim())
            shWrite("/rest/v1/jobs", "POST", body) { r ->
                if (r == null) return@shWrite
                if (!r.ok) { Ui.toast(Sb.err(r)); return@shWrite }
                Ui.close(); Ui.toast("تم نشر إعلانك للجميع")
                JobsRepo.refresh(kotlinx.coroutines.CoroutineScope(Dispatchers.Main))
            }
        }, small = false)
        Btn(t("إلغاء"), false, { Ui.close() }, small = false)
    }
}

/** Email alerts for new jobs in a country (job_alert_subs), like the web app's alerts card. */
object JobAlerts {
    var subs = mutableStateListOf<Pair<String, String>>() // id to country
    var loadedAt = 0L
    var loading = false
    var tok: String? = null
    fun ensure(scope: kotlinx.coroutines.CoroutineScope) {
        val s = Sb.session ?: return
        if (tok != s.accessToken) { tok = s.accessToken; subs.clear(); loadedAt = 0 }
        if (loading || (loadedAt > 0 && System.currentTimeMillis() - loadedAt < 60000)) return
        loading = true
        scope.launch {
            val t = withContext(Dispatchers.IO) { Sb.token() }
            if (t != null) {
                val r = withContext(Dispatchers.IO) { Sb.fetch("/rest/v1/job_alert_subs?select=id,country,created_at&order=created_at.desc", token = t) }
                r.arr?.let { a ->
                    subs.clear()
                    for (i in 0 until a.length()) { val o = a.getJSONObject(i); subs.add(o.getString("id") to o.getString("country")) }
                    loadedAt = System.currentTimeMillis()
                }
            }
            loading = false
        }
    }
    fun enable(country: String) {
        if (country.isEmpty()) { Ui.toast("اختار دولة الأول"); return }
        kotlinx.coroutines.CoroutineScope(Dispatchers.Main).launch {
            val t = withContext(Dispatchers.IO) { Sb.token() }
            if (t == null) { showAuth("login"); return@launch }
            if (subs.any { it.second == country }) { Ui.toast("التنبيهات مفعّلة بالفعل لـ " + country); return@launch }
            val u = withContext(Dispatchers.IO) { Sb.fetch("/auth/v1/user", token = t) }
            val email = u.obj?.optString("email") ?: ""
            if (email.isEmpty()) { Ui.toast("تعذّر معرفة بريدك. حاول لاحقًا."); return@launch }
            val r = withContext(Dispatchers.IO) { Sb.fetch("/rest/v1/job_alert_subs", "POST", JSONObject().put("email", email).put("country", country), token = t, headers = mapOf("Prefer" to "return=minimal")) }
            if (!r.ok) { Ui.toast(Sb.err(r)); return@launch }
            Ui.toast("اتفعلت التنبيهات لـ " + country)
            loadedAt = 0; ensure(this)
        }
    }
    fun disable(id: String) {
        kotlinx.coroutines.CoroutineScope(Dispatchers.Main).launch {
            val t = withContext(Dispatchers.IO) { Sb.token() }
            if (t == null) { showAuth("login"); return@launch }
            val r = withContext(Dispatchers.IO) { Sb.fetch("/rest/v1/job_alert_subs?id=eq." + java.net.URLEncoder.encode(id, "UTF-8"), "DELETE", null, token = t, headers = mapOf("Prefer" to "return=minimal")) }
            if (!r.ok) { Ui.toast(Sb.err(r)); return@launch }
            Ui.toast("اتوقفت التنبيهات")
            subs.removeAll { it.first == id }
        }
    }
}

@Composable
fun JobAlertsCard() {
    val p = LocalPal.current
    val s = Sb.session
    val scope = rememberCoroutineScope()
    GCard {
        GText(t("🔔 تنبيهات الوظايف الجديدة"), p.text, 16f, FontWeight.Bold, Modifier.padding(bottom = 6.dp))
        if (s == null) {
            GText(t("سجّل دخولك عشان يوصلك إيميل بالوظايف الجديدة اللي بتنزل في دولتك، مرة واحدة في اليوم كحد أقصى."), p.muted, 12f, modifier = Modifier.padding(bottom = 8.dp))
            Btn(t("تسجيل الدخول"), true, { showAuth("login") })
        } else {
            LaunchedEffect(s.userId) { JobAlerts.ensure(scope) }
            val c = JobFilter.country.ifEmpty { App.profile?.country ?: "" }
            if (JobAlerts.subs.isEmpty() && JobAlerts.loadedAt == 0L) {
                GText(t("جارٍ تحميل حالة التنبيهات..."), p.muted, 12f)
            } else {
                if (JobAlerts.subs.any { it.second == c }) GText(t("✅ التنبيهات شغالة لـ ") + c + t(" على بريدك المسجّل."), p.text, 12f, modifier = Modifier.padding(bottom = 6.dp))
                else if (c.isNotEmpty()) {
                    GText(t("فعّل التنبيهات لـ ") + c + t(" وهيوصلك إيميل أول ما تنزل وظايف جديدة فيها."), p.text, 12f, modifier = Modifier.padding(bottom = 6.dp))
                    Btn(t("تفعيل التنبيهات لـ ") + c, true, { JobAlerts.enable(c) })
                } else GText(t("اختار دولة من الفلتر بالأعلى أو أكمل ملفك الشخصي عشان تفعّل التنبيهات."), p.muted, 12f)
                if (JobAlerts.subs.isNotEmpty()) {
                    Spacer(Modifier.height(8.dp))
                    GText(t("تنبيهاتك الحالية:"), p.muted, 12f, modifier = Modifier.padding(bottom = 4.dp))
                    JobAlerts.subs.forEach { (id, country) ->
                        Row(Modifier.fillMaxWidth().padding(bottom = 4.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                            GText(country, p.text, 13f)
                            Btn(t("إيقاف"), false, { JobAlerts.disable(id) })
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(6.dp))
        GText(t("إيميل واحد في اليوم كحد أقصى لكل دولة، وبداخله لينك إيقاف فوري. الوظايف هي نفسها المعروضة هنا من المصادر الخارجية."), p.muted, 12f)
    }
}
