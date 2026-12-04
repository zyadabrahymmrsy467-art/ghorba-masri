@file:OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
package com.ghorbamasri.app.ui

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ghorbamasri.app.*
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject

/* ---- متابعة طلباتي: الوظائف التي قدّم عليها المستخدم (job_applications على الخادم) ---- */

private val AP_KEYS = listOf("applied", "interview", "offer", "rejected")

private fun apSt(k: String): String = when (k) {
    "interview" -> t("مقابلة", "Interview")
    "offer" -> t("عرض", "Offer")
    "rejected" -> t("رفض", "Rejected")
    else -> t("قدّمت", "Applied")
}

private fun apParse(s: String): Long {
    if (s.isEmpty()) return 0L
    try { return java.time.Instant.parse(s.replace(Regex("\\+00:00$"), "Z")).toEpochMilli() } catch (e: Exception) {}
    try { return java.time.LocalDateTime.parse(s.replace(" ", "T")).atZone(java.time.ZoneId.systemDefault()).toInstant().toEpochMilli() } catch (e: Exception) {}
    try { return java.time.LocalDate.parse(s.take(10)).atStartOfDay(java.time.ZoneId.systemDefault()).toInstant().toEpochMilli() } catch (e: Exception) {}
    return 0L
}

private fun apLocale() = java.util.Locale(if (App.lang == "en") "en" else "ar", if (App.lang == "en") "US" else "EG")

/** Day of an application, like the web app's fmtDate(a.applied_on). */
fun apDate(s: String): String {
    val ts = apParse(s)
    if (ts <= 0) return s
    return java.text.SimpleDateFormat("d MMM yyyy", apLocale()).format(java.util.Date(ts))
}

/** Interview date and time, like the web app's apFmtDT. */
fun apDT(ts: Long): String {
    if (ts <= 0) return ""
    return java.text.SimpleDateFormat("d MMM yyyy, h:mm a", apLocale()).format(java.util.Date(ts))
}

private fun apToday(): String = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(java.util.Date())

/** Values for the add/edit form, mirroring the web's apForm({...}) partial objects. */
class ApSeed(
    val title: String = "", val company: String = "", val country: String = "", val city: String = "",
    val status: String = "applied", val appliedOn: String = "", val interviewAt: String = "", val notes: String = "",
    val sourceJobId: String = "", val jobUrl: String = ""
)

object AppsRepo {
    private const val COLS = "id,title,company,country,city,job_url,source_job_id,status,applied_on,interview_at,notes,created_at"

    class Ap(val o: JSONObject) {
        val id = o.optString("id")
        val title = o.optString("title")
        val company = o.optString("company")
        val country = o.optString("country")
        val city = o.optString("city")
        val jobUrl = o.optString("job_url")
        val sourceJobId = o.optString("source_job_id")
        var status = o.optString("status").ifEmpty { "applied" }
        val appliedOn = o.optString("applied_on")
        val interviewAt = o.optString("interview_at")
        val notes = o.optString("notes")
        val appliedTs = apParse(appliedOn)
        val interviewTs = apParse(interviewAt)
    }

    var data by mutableStateOf<List<Ap>?>(null)
    var failed by mutableStateOf(false)
    var loading = false
    var at = 0L
    var uid by mutableStateOf<String?>(null)
    var filter by mutableStateOf("all")
    var remind by mutableStateOf(true)
    var tick by mutableStateOf(0)
    /** Preview seed: when set, the screen renders it instead of calling the server. */
    var seed: List<Ap>? = null

    fun seedOf(a: Ap) = ApSeed(a.title, a.company, a.country, a.city, a.status, a.appliedOn,
        if (a.interviewAt.isEmpty()) "" else java.text.SimpleDateFormat("yyyy-MM-dd HH:mm", java.util.Locale.US).format(java.util.Date(a.interviewTs)),
        a.notes, a.sourceJobId, a.jobUrl)

    fun reset() { data = null; failed = false; at = 0; uid = null; filter = "all" }

    fun load(scope: CoroutineScope, force: Boolean = false) {
        val s = Sb.session ?: return
        if (loading) return
        if (uid != s.userId) { data = null; failed = false; at = 0; uid = s.userId; filter = "all" }
        if (!force && data != null && System.currentTimeMillis() - at < 60000) return
        if (!force && failed && System.currentTimeMillis() - at < 20000) return
        loading = true
        scope.launch {
            val t = withContext(Dispatchers.IO) { Sb.token() }
            if (t == null) { failed = true; at = System.currentTimeMillis(); loading = false; tick++; return@launch }
            val r = withContext(Dispatchers.IO) {
                Sb.fetch("/rest/v1/job_applications?select=$COLS&order=applied_on.desc,created_at.desc&limit=500", "GET", null, t)
            }
            if (r.ok && r.arr != null) {
                data = (0 until r.arr!!.length()).map { Ap(r.arr!!.getJSONObject(it)) }
                failed = false
                val pr = withContext(Dispatchers.IO) { Sb.fetch("/rest/v1/interview_reminder_prefs?select=enabled", "GET", null, t) }
                val a = pr.arr
                remind = if (pr.ok && a != null && a.length() > 0) a.getJSONObject(0).optBoolean("enabled", true) else true
            } else failed = true
            at = System.currentTimeMillis(); loading = false; tick++
        }
    }

    fun save(scope: CoroutineScope, id: String, body: JSONObject, onSaved: () -> Unit) {
        val t = Sb.token() ?: run { Ui.close(); showAuth("login"); return }
        scope.launch {
            val r = withContext(Dispatchers.IO) {
                if (id.isNotEmpty()) Sb.fetch("/rest/v1/job_applications?id=eq." + java.net.URLEncoder.encode(id, "UTF-8"),
                    "PATCH", body, t, mapOf("Prefer" to "return=minimal"))
                else Sb.fetch("/rest/v1/job_applications", "POST", body, t, mapOf("Prefer" to "return=minimal"))
            }
            if (!r.ok) { Ui.toast(Sb.err(r)); return@launch }
            Ui.close()
            Ui.toast(if (id.isNotEmpty()) "تم تحديث الطلب" else "تم تسجيل الطلب",
                if (id.isNotEmpty()) "Application updated" else "Application recorded")
            data = null; failed = false; at = 0
            onSaved()
            load(scope, true)
        }
    }

    fun del(scope: CoroutineScope, id: String) {
        val t = Sb.token() ?: run { showAuth("login"); return }
        scope.launch {
            val r = withContext(Dispatchers.IO) { Sb.fetch("/rest/v1/job_applications?id=eq." + java.net.URLEncoder.encode(id, "UTF-8"), "DELETE", null, t) }
            if (!r.ok) { Ui.toast(Sb.err(r)); return@launch }
            data = (data ?: emptyList()).filter { it.id != id }; tick++
            Ui.toast("تم حذف الطلب", "Application deleted")
        }
    }

    fun setStatus(scope: CoroutineScope, id: String, st: String) {
        val t = Sb.token() ?: run { showAuth("login"); return }
        scope.launch {
            val r = withContext(Dispatchers.IO) {
                Sb.fetch("/rest/v1/job_applications?id=eq." + java.net.URLEncoder.encode(id, "UTF-8"), "PATCH",
                    JSONObject().put("status", st), t, mapOf("Prefer" to "return=minimal"))
            }
            if (!r.ok) { Ui.toast(Sb.err(r)); tick++; return@launch }
            data?.firstOrNull { it.id == id }?.status = st
            tick++
            Ui.toast("تم تحديث الحالة", "Status updated")
        }
    }

    fun setRemind(scope: CoroutineScope, on: Boolean) {
        val s = Sb.session ?: run { showAuth("login"); return }
        val t = Sb.token() ?: run { showAuth("login"); return }
        scope.launch {
            val body = JSONObject().put("user_id", s.userId).put("enabled", on)
                .put("updated_at", java.time.Instant.now().toString())
            val r = withContext(Dispatchers.IO) {
                Sb.fetch("/rest/v1/interview_reminder_prefs?on_conflict=user_id", "POST", body, t,
                    mapOf("Prefer" to "resolution=merge-duplicates,return=minimal"))
            }
            if (!r.ok) { Ui.toast(Sb.err(r)); remind = !on; tick++; return@launch }
            remind = on; tick++
            Ui.toast(if (on) "تذكيرات المقابلات شغالة" else "اتوقفت تذكيرات المقابلات",
                if (on) "Interview reminders are on" else "Interview reminders are off")
        }
    }
}

/** «سجّلت تقديمي» من كارت وظيفة: يسجّل الطلب في job_applications أو يفتح الطلب المسجّل للتعديل. */
fun apFromJob(j: Job) {
    if (Sb.session == null) { Ui.close(); showAuth("login"); Ui.toast("سجّل دخولك الأول عشان تسجّل طلباتك", "Sign in first so your applications are saved to your account"); return }
    val scope = CoroutineScope(Dispatchers.Main)
    scope.launch {
        val t = withContext(Dispatchers.IO) { Sb.token() }
        if (t == null) { showAuth("login"); return@launch }
        val sid = j.id.take(80)
        val r = withContext(Dispatchers.IO) {
            Sb.fetch("/rest/v1/job_applications?source_job_id=eq." + java.net.URLEncoder.encode(sid, "UTF-8") +
                "&select=id,title,company,country,city,job_url,source_job_id,status,applied_on,interview_at,notes,created_at&limit=1", "GET", null, t)
        }
        val arr = r.arr
        val ex = if (arr != null && arr.length() > 0) AppsRepo.Ap(arr.getJSONObject(0)) else null
        if (ex != null) {
            Ui.close()
            Ui.toast("سجّلت هذه الوظيفة قبل كده، فتحتها للتعديل", "You already logged this job, opening it for editing")
            Ui.show { ApForm(ex.id, AppsRepo.seedOf(ex)) { Nav.go?.invoke("apps") } }
        } else {
            val url = if (j.imported && j.url.startsWith("http")) j.url else ""
            Ui.show { ApForm("", ApSeed(title = j.title, company = j.company, country = j.country, city = j.city, sourceJobId = sid, jobUrl = url)) { Nav.go?.invoke("apps") } }
        }
    }
}

@Composable
private fun ApPill(st: String) {
    val p = LocalPal.current
    val (bg, fg) = when (st) {
        "interview" -> p.okBg to p.okFg
        "offer" -> p.remBg to p.remFg
        "rejected" -> p.warnBg to p.warnFg
        else -> p.soft to p.text2
    }
    Box(Modifier.clip(RoundedCornerShape(99.dp)).background(bg).padding(horizontal = 9.dp, vertical = 3.dp)) {
        GText(apSt(st), fg, 11f, FontWeight.Bold)
    }
}

@Composable
private fun ApCheck(on: Boolean, toggle: () -> Unit, label: String) {
    val p = LocalPal.current
    Row(Modifier.fillMaxWidth().clickable { toggle() }.padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Box(Modifier.size(20.dp).clip(RoundedCornerShape(6.dp)).background(if (on) p.primary else p.soft)
            .border(1.dp, if (on) p.primary else p.border, RoundedCornerShape(6.dp)), contentAlignment = Alignment.Center) {
            if (on) GIcon("check", Color.White, 13.dp)
        }
        GText(label, p.text2, 12.5f)
    }
}

@Composable
private fun ApChips(items: List<Pair<String, String>>, sel: String, onPick: (String) -> Unit) {
    val p = LocalPal.current
    FlowRow(Modifier.fillMaxWidth().padding(bottom = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        items.forEach { (v, lab) ->
            val on = v == sel
            val shape = RoundedCornerShape(99.dp)
            Box(Modifier.clip(shape).background(if (on) p.primary else p.soft).border(1.dp, if (on) p.primary else p.border, shape)
                .clickable { onPick(v) }.padding(horizontal = 12.dp, vertical = 6.dp)) {
                GText(lab, if (on) Color.White else p.text2, 12.5f, if (on) FontWeight.Bold else FontWeight.Medium)
            }
        }
    }
}

@Composable
private fun ApCard(a: AppsRepo.Ap, scope: CoroutineScope) {
    val p = LocalPal.current
    val now = System.currentTimeMillis()
    val soon = a.status == "interview" && a.interviewTs > now && a.interviewTs - now < 7 * 86400000L
    GCard {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.Top) {
            Column(Modifier.weight(1f)) {
                GText(a.title, p.text, 15f, FontWeight.Bold)
                val place = listOf(a.country, a.city).filter { it.isNotEmpty() }.joinToString(" - ")
                val sub = listOf(a.company, place).filter { it.isNotEmpty() }.joinToString(" · ")
                if (sub.isNotEmpty()) GText(sub, p.muted, 12f)
            }
            Spacer(Modifier.width(8.dp))
            ApPill(a.status)
        }
        GText(t("تاريخ التقديم: ", "Applied on: ") + apDate(a.appliedOn), p.text2, 12f, modifier = Modifier.padding(top = 6.dp))
        if (a.interviewAt.isNotEmpty()) {
            Row(Modifier.padding(top = 2.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                GIcon("clock", p.primary, 13.dp)
                GText(t("موعد المقابلة: ", "Interview: "), p.text2, 12f)
                GText(apDT(a.interviewTs), p.text, 12f, FontWeight.Bold)
                if (soon) { Spacer(Modifier.width(4.dp)); Badge(t("قريبًا", "Soon"), "verified") }
            }
        }
        if (a.notes.isNotEmpty()) GText(a.notes, p.text2, 12.5f, lineHeight = 19f, modifier = Modifier.padding(top = 6.dp))
        FlowRow(Modifier.fillMaxWidth().padding(top = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Box(Modifier.width(140.dp)) {
                GSelect(a.status, AP_KEYS, { AppsRepo.setStatus(scope, a.id, it) }, display = { apSt(it) })
            }
            Btn(t("تعديل", "Edit"), false, { Ui.show { ApForm(a.id, AppsRepo.seedOf(a)) { Nav.go?.invoke("apps") } } }, icon = "edit")
            if (a.jobUrl.startsWith("http://") || a.jobUrl.startsWith("https://")) Btn(t("الإعلان", "Listing"), false, { openUrl(a.jobUrl) })
            Btn(t("حذف", "Delete"), false, { Ui.show { ApDeleteDialog(a) } }, icon = "trash")
        }
    }
}

@Composable
private fun ApDeleteDialog(a: AppsRepo.Ap) {
    val p = LocalPal.current
    val scope = rememberCoroutineScope()
    ModalTitle(t("حذف هذا الطلب نهائيًا؟", "Delete this application permanently?"))
    GText(a.title + (if (a.company.isNotEmpty()) " - " + a.company else ""), p.text2, 13f, modifier = Modifier.padding(bottom = 10.dp))
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Btn(t("حذف", "Delete"), true, { Ui.close(); AppsRepo.del(scope, a.id) })
        Btn(t("إلغاء", "Cancel"), false, { Ui.close() })
    }
}

@Composable
fun AppsScreen(go: (String) -> Unit, scroll: Int = 0) {
    val p = LocalPal.current
    val scope = rememberCoroutineScope()
    val tk = AppsRepo.tick
    LaunchedEffect(Sb.session?.userId) { AppsRepo.load(scope) }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 10.dp)) {
            GIcon("briefcase", p.text, 24.dp)
            GText(t("متابعة طلباتي", "Track my applications"), p.text, 22f, FontWeight.ExtraBold)
        }
        val s = Sb.session
        if (s == null && AppsRepo.seed == null) {
            GCard {
                GText(t("سجّل دخولك عشان تسجّل الوظائف اللي قدّمت عليها وتتابع حالتها. طلباتك محفوظة على حسابك ولا يراها غيرك.",
                    "Sign in to log the jobs you applied to and follow their status. Your applications stay on your account and no one else sees them."),
                    p.text, 13.5f, lineHeight = 21f, modifier = Modifier.padding(bottom = 10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Btn(t("تسجيل الدخول", "Sign in"), true, { showAuth("login") })
                    Btn(t("حساب جديد", "New account"), false, { showAuth("signup") })
                }
            }
            return@Column
        }
        val all = AppsRepo.data ?: AppsRepo.seed
        if (all == null) {
            if (AppsRepo.failed) {
                Empty(t("تعذّر تحميل طلباتك. تأكد من الإنترنت.", "Could not load your applications. Check your connection."))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Btn(t("إعادة المحاولة", "Try again"), true, { AppsRepo.failed = false; AppsRepo.load(scope, true) })
                }
            } else Empty(t("جارٍ تحميل طلباتك...", "Loading your applications..."))
            return@Column
        }
        GCard {
            GText(t("طلباتك محفوظة على حسابك ولا يراها غيرك. سجّل كل وظيفة قدّمت عليها وحدّث حالتها بنفسك.",
                "Your applications are saved to your account and no one else sees them. Log every job you applied to and update its status yourself."),
                p.text2, 12.5f, lineHeight = 20f)
        }
        val now = System.currentTimeMillis()
        val up = all.filter { it.status == "interview" && it.interviewTs > now }.minByOrNull { it.interviewTs }
        if (up != null) {
            val shape = RoundedCornerShape(16.dp)
            Column(Modifier.fillMaxWidth().padding(bottom = 12.dp).clip(shape).background(p.primarySoft).border(1.dp, p.primary, shape).padding(14.dp)) {
                GText(t("أقرب مقابلة: ", "Next interview: ") + up.title + (if (up.company.isNotEmpty()) " - " + up.company else ""), p.text, 14f, FontWeight.Bold)
                GText(apDT(up.interviewTs), p.text2, 12f)
            }
        }
        ApCheck(AppsRepo.remind, { AppsRepo.setRemind(scope, !AppsRepo.remind) }, t("ابعتلي إيميل تذكير قبل كل مقابلة بيوم", "Email me a reminder one day before every interview"))
        Spacer(Modifier.height(6.dp))
        Btn(t("تسجيل طلب جديد", "Log a new application"), true, { Ui.show { ApForm("", ApSeed()) { Nav.go?.invoke("apps") } } }, icon = "plus", small = false)
        Spacer(Modifier.height(12.dp))
        val f = AppsRepo.filter
        val chips = listOf("all" to (t("الكل", "All") + " (" + all.size + ")")) +
            AP_KEYS.map { k -> k to (apSt(k) + " (" + all.count { it.status == k } + ")") }
        ApChips(chips, f, { AppsRepo.filter = it; AppsRepo.tick++ })
        val list = if (f == "all") all else all.filter { it.status == f }
        if (list.isEmpty()) {
            Empty(if (all.isEmpty())
                t("لم تسجّل أي طلب بعد. اضغط \"تسجيل طلب جديد\"، أو افتح أي وظيفة في قسم الوظائف واضغط \"سجّلت تقديمي\".",
                    "You have not logged an application yet. Tap \"Log a new application\", or open any job in the jobs section and tap \"I applied\".")
            else t("لا توجد طلبات بهذه الحالة.", "No applications with this status."))
        } else list.forEach { ApCard(it, scope) }
    }
}

/* ---------- نموذج تسجيل/تعديل الطلب ---------- */

@Composable
private fun ApLab(text: String) {
    GText(text, LocalPal.current.text2, 12.5f, FontWeight.SemiBold, Modifier.padding(top = 10.dp, bottom = 5.dp))
}

@Composable
private fun ApNotes(value: String, onChange: (String) -> Unit, hint: String) {
    val p = LocalPal.current
    val shape = RoundedCornerShape(12.dp)
    BasicTextField(value, onChange,
        Modifier.fillMaxWidth().heightIn(min = 84.dp).clip(shape).background(p.soft).border(1.dp, p.border, shape).padding(12.dp),
        textStyle = TextStyle(color = p.text, fontSize = 14.sp, lineHeight = 21.sp), cursorBrush = SolidColor(p.primary),
        decorationBox = { inner ->
            Box(Modifier.fillMaxWidth()) {
                if (value.isEmpty() && hint.isNotEmpty()) GText(hint, p.muted, 14f)
                inner()
            }
        })
}

@Composable
fun ApForm(id: String, seed: ApSeed, onSaved: () -> Unit) {
    val p = LocalPal.current
    val scope = rememberCoroutineScope()
    var title by remember { mutableStateOf(seed.title) }
    var company by remember { mutableStateOf(seed.company) }
    var country by remember { mutableStateOf(seed.country) }
    var city by remember { mutableStateOf(seed.city) }
    var status by remember { mutableStateOf(seed.status.ifEmpty { "applied" }) }
    var appliedOn by remember { mutableStateOf(seed.appliedOn.ifEmpty { apToday() }.take(10)) }
    var interview by remember { mutableStateOf(seed.interviewAt) }
    var notes by remember { mutableStateOf(seed.notes) }
    ModalTitle(if (id.isNotEmpty()) t("تعديل الطلب", "Edit application") else t("تسجيل طلب جديد", "Log a new application"))
    ApLab(t("المسمى الوظيفي", "Job title"))
    TextBox(title, { title = it.take(160) })
    ApLab(t("الشركة (اختياري)", "Company (optional)"))
    TextBox(company, { company = it.take(160) })
    ApLab(t("الدولة (اختياري)", "Country (optional)"))
    TextBox(country, { country = it.take(80) })
    ApLab(t("المدينة (اختياري)", "City (optional)"))
    TextBox(city, { city = it.take(80) })
    ApLab(t("الحالة", "Status"))
    GSelect(status, AP_KEYS, { status = it }, display = { apSt(it) })
    ApLab(t("تاريخ التقديم", "Applied on"))
    TextBox(appliedOn, { appliedOn = it.take(10) }, hint = "2026-12-04", ltr = true)
    ApLab(t("موعد المقابلة (اختياري)", "Interview time (optional)"))
    TextBox(interview, { interview = it.take(16) }, hint = "2026-12-10 14:30", ltr = true)
    ApLab(t("ملاحظات (اختياري)", "Notes (optional)"))
    ApNotes(notes, { notes = it.take(2000) }, t("مثل: رقم التواصل، ما طلبوه منك، نتيجة المكالمة", "e.g. contact number, what they asked for, call outcome"))
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 14.dp)) {
        Btn(t("حفظ", "Save"), true, {
            val ti = title.trim()
            if (ti.isEmpty()) { Ui.toast("اكتب المسمى الوظيفي", "Write the job title"); return@Btn }
            val day = appliedOn.trim()
            if (!Regex("^\\d{4}-\\d{2}-\\d{2}$").matches(day) || runCatching { java.time.LocalDate.parse(day) }.isFailure) {
                Ui.toast("تاريخ التقديم بصيغة 2026-12-04", "Use the date format 2026-12-04"); return@Btn
            }
            val iv = interview.trim()
            var ivIso: String? = null
            if (iv.isNotEmpty()) {
                val dt = runCatching { java.time.LocalDateTime.parse(iv.replace(" ", "T")) }.getOrNull()
                if (dt == null) { Ui.toast("موعد المقابلة بصيغة 2026-12-10 14:30", "Use the interview format 2026-12-10 14:30"); return@Btn }
                ivIso = dt.atZone(java.time.ZoneId.systemDefault()).toInstant().toString()
            }
            val body = JSONObject().put("title", ti)
                .put("company", if (company.trim().isEmpty()) JSONObject.NULL else company.trim())
                .put("country", if (country.trim().isEmpty()) JSONObject.NULL else country.trim())
                .put("city", if (city.trim().isEmpty()) JSONObject.NULL else city.trim())
                .put("status", status)
                .put("applied_on", day)
                .put("interview_at", ivIso ?: JSONObject.NULL)
                .put("interview_tz", if (ivIso == null) JSONObject.NULL else java.util.TimeZone.getDefault().id)
                .put("notes", if (notes.trim().isEmpty()) JSONObject.NULL else notes.trim())
            if (id.isEmpty()) {
                if (seed.sourceJobId.isNotEmpty()) body.put("source_job_id", seed.sourceJobId)
                if (seed.jobUrl.isNotEmpty()) body.put("job_url", seed.jobUrl)
            }
            AppsRepo.save(scope, id, body, onSaved)
        }, small = false)
        Btn(t("إلغاء", "Cancel"), false, { Ui.close() }, small = false)
    }
    Spacer(Modifier.height(4.dp))
}
