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
import androidx.compose.ui.unit.dp
import com.ghorbamasri.app.*
import org.json.JSONArray
import org.json.JSONObject

/* ---------- مستنداتي: على الجهاز فقط (نفس حقول الويب) ---------- */

val DOC_TYPES = listOf("إقامة", "جواز سفر", "عقد عمل", "فيزا / تأشيرة", "رخصة قيادة", "تأمين", "بطاقة هوية", "أخرى")

fun docTypeName(s: String): String = t(s, when (s) {
    "إقامة" -> "Residence permit"; "جواز سفر" -> "Passport"; "عقد عمل" -> "Work contract"; "فيزا / تأشيرة" -> "Visa"
    "رخصة قيادة" -> "Driving licence"; "تأمين" -> "Insurance"; "بطاقة هوية" -> "ID card"; else -> "Other"
})

/** Days until an ISO date, like the web app's daysLeft. Null when the date is invalid. */
fun daysLeft(iso: String): Int? {
    val m = Regex("^(\\d{4})-(\\d{2})-(\\d{2})$").find(iso.trim()) ?: return null
    return try {
        val d = java.time.LocalDate.parse(iso.trim())
        val today = java.time.LocalDate.now()
        java.time.temporal.ChronoUnit.DAYS.between(today, d).toInt()
    } catch (e: Exception) { null }
}

class DocInfo(val n: Int?, val kind: String, val label: String, val text: String)

fun docInfo(expiry: String): DocInfo {
    val n = daysLeft(expiry) ?: return DocInfo(null, "plain", t("تاريخ غير صالح", "Invalid date"), "")
    return when {
        n < 0 -> DocInfo(n, "exp", t("منتهي", "Expired"), t("انتهى منذ " + (-n) + " يوم", "Expired " + (-n) + " days ago"))
        n == 0 -> DocInfo(n, "exp", t("ينتهي اليوم", "Expires today"), t("ينتهي اليوم", "Expires today"))
        n <= 30 -> DocInfo(n, "soon", t("ينتهي قريبًا", "Expiring soon"), t("متبقي " + n + " يوم", n.toString() + " days left"))
        else -> DocInfo(n, "ok", t("ساري", "Valid"), t("متبقي " + n + " يوم", n.toString() + " days left"))
    }
}

object DocsRepo {
    class Doc(val o: JSONObject) {
        val id = o.optString("id")
        val type = o.optString("type").ifEmpty { "أخرى" }
        val name = o.optString("name")
        val expiry = o.optString("expiry")
        val notes = o.optString("notes")
        val createdAt = o.optLong("createdAt")
    }

    var docs by mutableStateOf<List<Doc>>(emptyList())
    var loadedOnce = false

    fun load() {
        docs = try {
            val a = JSONArray(App.sp.getString("docs", "[]") ?: "[]")
            (0 until a.length()).mapNotNull { a.optJSONObject(it) }.map { Doc(it) }
        } catch (e: Exception) { emptyList() }
    }

    fun sorted(): List<Doc> = docs.sortedBy { docInfo(it.expiry).n ?: Int.MAX_VALUE }
    fun urgent(): List<Doc> = sorted().filter { (docInfo(it.expiry).n ?: Int.MAX_VALUE) <= 30 }

    private fun persist(list: List<JSONObject>) {
        val a = JSONArray(); list.forEach { a.put(it) }
        App.sp.edit().putString("docs", a.toString()).apply()
        load()
    }

    fun put(id: String, type: String, name: String, expiry: String, notes: String, createdAt: Long) {
        val a = try { JSONArray(App.sp.getString("docs", "[]") ?: "[]") } catch (e: Exception) { JSONArray() }
        val list = ArrayList<JSONObject>()
        var replaced = false
        for (i in 0 until a.length()) {
            val o = a.optJSONObject(i) ?: continue
            if (id.isNotEmpty() && o.optString("id") == id) {
                o.put("type", type).put("name", name).put("expiry", expiry).put("notes", notes)
                replaced = true
            }
            list.add(o)
        }
        if (!replaced) list.add(JSONObject().put("id", java.util.UUID.randomUUID().toString()).put("type", type).put("name", name)
            .put("expiry", expiry).put("notes", notes).put("createdAt", createdAt))
        persist(list)
    }

    fun del(id: String) {
        val a = try { JSONArray(App.sp.getString("docs", "[]") ?: "[]") } catch (e: Exception) { JSONArray() }
        val list = ArrayList<JSONObject>()
        for (i in 0 until a.length()) {
            val o = a.optJSONObject(i) ?: continue
            if (o.optString("id") != id) list.add(o)
        }
        persist(list)
    }
}

@Composable
private fun DocPill(info: DocInfo) {
    val p = LocalPal.current
    val (bg, fg) = when (info.kind) {
        "exp" -> p.warnBg to p.warnFg
        "soon" -> p.remBg to p.remFg
        "ok" -> p.okBg to p.okFg
        else -> p.soft to p.text2
    }
    Box(Modifier.clip(RoundedCornerShape(99.dp)).background(bg).padding(horizontal = 9.dp, vertical = 3.dp)) {
        GText(info.label, fg, 11f, FontWeight.Bold)
    }
}

@Composable
fun DocsScreen(scroll: Int = 0) {
    val p = LocalPal.current
    remember { if (!DocsRepo.loadedOnce) { DocsRepo.loadedOnce = true; DocsRepo.load() } }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 8.dp)) {
            GIcon("docs", p.text, 24.dp)
            GText(t("مستنداتي المهمة", "My important documents"), p.text, 21f, FontWeight.ExtraBold)
        }
        GCard { GText(t("تُحفظ المستندات على جهازك فقط ولا تُرسل لأي خادم. يكفي كتابة الاسم وتاريخ الانتهاء، ولا تكتب أرقامًا حساسة.",
            "Documents stay on this device only and are never sent to a server. A name and an expiry date are enough, so do not write sensitive numbers."), p.text2, 12.5f, lineHeight = 20f) }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            Btn(t("إضافة مستند", "Add a document"), true, { Ui.show { DocForm(null) } }, icon = "plus", small = false)
            val ctx = androidx.compose.ui.platform.LocalContext.current
            val hasReg = ctx as? androidx.activity.result.ActivityResultRegistryOwner != null
            var notifOn by remember { mutableStateOf(DocNotif.enabled() && DocNotif.granted(ctx)) }
            val permLauncher = if (hasReg) androidx.activity.compose.rememberLauncherForActivityResult(androidx.activity.result.contract.ActivityResultContracts.RequestPermission()) { ok ->
                DocNotif.setEnabled(ok); notifOn = ok
                if (ok) DocNotif.check(ctx) else Ui.toast("لم يتم السماح بالتنبيهات", "Notifications were not allowed")
            } else null
            Btn(if (notifOn) t("إيقاف التنبيهات", "Turn reminders off") else t("تفعيل التنبيهات", "Turn reminders on"), false, {
                if (notifOn) { DocNotif.setEnabled(false); notifOn = false; Ui.toast("تم إيقاف التنبيهات", "Reminders are off") }
                else if (DocNotif.granted(ctx)) { DocNotif.setEnabled(true); notifOn = true; DocNotif.check(ctx); Ui.toast("تم تفعيل التنبيهات", "Reminders are on") }
                else permLauncher?.launch(android.Manifest.permission.POST_NOTIFICATIONS)
            }, icon = "bell")
        }
        Spacer(Modifier.height(12.dp))
        val list = DocsRepo.sorted()
        if (list.isEmpty()) Empty(t("لم تضف مستندات بعد. أضف الإقامة أو جواز السفر ليذكّرك التطبيق قبل الانتهاء.",
            "No documents yet. Add your residence permit or passport so the app warns you before they expire."))
        list.forEach { d ->
            val info = docInfo(d.expiry)
            GCard {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.Top) {
                    Column(Modifier.weight(1f)) {
                        GText(d.name.ifEmpty { docTypeName(d.type) }, p.text, 15f, FontWeight.Bold)
                        GText(docTypeName(d.type) + " · " + t("ينتهي ", "expires ") + apDate(d.expiry), p.muted, 12f, modifier = Modifier.padding(top = 2.dp))
                        if (d.notes.isNotEmpty()) GText(d.notes, p.text2, 12.5f, lineHeight = 19f, modifier = Modifier.padding(top = 4.dp))
                    }
                    Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.padding(start = 8.dp)) {
                        DocPill(info)
                        if (info.text.isNotEmpty()) GText(info.text, p.text, 11.5f, FontWeight.Bold, Modifier.padding(top = 4.dp))
                    }
                }
                FlowRow(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Btn(t("تعديل", "Edit"), false, { Ui.show { DocForm(d) } }, icon = "edit")
                    Btn(t("حذف", "Delete"), false, { Ui.show { DocDeleteDialog(d) } }, icon = "trash")
                }
            }
        }
        GText(t("الترتيب حسب الأقرب انتهاءً. مدد الصلاحية وإجراءات التجديد تختلف حسب كل دولة، راجع الجهة الرسمية.",
            "Sorted by the nearest expiry. Renewal rules differ per country, so check the official authority."), p.muted, 11.5f, lineHeight = 18f, modifier = Modifier.padding(top = 4.dp))
    }
}

@Composable
private fun DocDeleteDialog(d: DocsRepo.Doc) {
    val p = LocalPal.current
    ModalTitle(t("حذف هذا المستند؟", "Delete this document?"))
    GText(d.name.ifEmpty { docTypeName(d.type) }, p.text2, 13f, modifier = Modifier.padding(bottom = 10.dp))
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Btn(t("حذف", "Delete"), true, { DocsRepo.del(d.id); Ui.close(); Ui.toast("تم الحذف", "Deleted") })
        Btn(t("إلغاء", "Cancel"), false, { Ui.close() })
    }
}

@Composable
fun DocForm(d: DocsRepo.Doc?) {
    val p = LocalPal.current
    var type by remember { mutableStateOf(d?.type ?: DOC_TYPES[0]) }
    var name by remember { mutableStateOf(d?.name ?: "") }
    var expiry by remember { mutableStateOf(d?.expiry ?: "") }
    var notes by remember { mutableStateOf(d?.notes ?: "") }
    ModalTitle(if (d != null) t("تعديل مستند", "Edit document") else t("إضافة مستند", "Add a document"))
    GText(t("نوع المستند", "Document type"), p.text2, 12.5f, FontWeight.SemiBold)
    Spacer(Modifier.height(4.dp))
    GSelect(type, DOC_TYPES, { type = it }, display = { docTypeName(it) })
    Spacer(Modifier.height(8.dp))
    GText(t("اسم أو وصف (اختياري)", "Name or description (optional)"), p.text2, 12.5f, FontWeight.SemiBold)
    Spacer(Modifier.height(4.dp))
    TextBox(name, { name = it.take(60) }, hint = t("مثال: إقامة السعودية", "e.g. Saudi residence permit"))
    Spacer(Modifier.height(8.dp))
    GText(t("تاريخ الانتهاء", "Expiry date"), p.text2, 12.5f, FontWeight.SemiBold)
    Spacer(Modifier.height(4.dp))
    TextBox(expiry, { expiry = it.take(10) }, hint = "2027-03-31", ltr = true)
    Spacer(Modifier.height(8.dp))
    GText(t("ملاحظات (اختياري)", "Notes (optional)"), p.text2, 12.5f, FontWeight.SemiBold)
    Spacer(Modifier.height(4.dp))
    TextBox(notes, { notes = it.take(200) })
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 14.dp)) {
        Btn(t("حفظ", "Save"), true, {
            if (daysLeft(expiry) == null) { Ui.toast("اختر تاريخ انتهاء صحيح", "Choose a valid expiry date"); return@Btn }
            DocsRepo.put(d?.id ?: "", type, name.trim(), expiry.trim(), notes.trim(), d?.createdAt ?: System.currentTimeMillis())
            Ui.close(); Ui.toast("تم حفظ المستند", "Document saved")
        }, small = false)
        Btn(t("إلغاء", "Cancel"), false, { Ui.close() }, small = false)
    }
}

/* ---------- الإشعارات: صندوق واحد للمستندات والوظائف والمقابلات ---------- */

class IbxItem(val id: String, val kind: String, val icon: String, val title: String, val text: String, val view: String, val sort: Int)

private val IBX_KINDS = listOf("doc" to ("تنبيهات المستندات اللي قربت تنتهي" to "Alerts for documents close to expiry"),
    "jobs" to ("وظائف جديدة في دولتك" to "New jobs in your country"),
    "iv" to ("مواعيد المقابلات" to "Interview dates"))

private fun ibxJson(key: String): JSONObject = try { JSONObject(App.sp.getString(key, "{}") ?: "{}") } catch (e: Exception) { JSONObject() }

private fun ibxOff(): JSONObject = ibxJson("gm_inbox_off")
private fun ibxRead(): JSONObject = ibxJson("gm_inbox_read")

fun ibxItemsAll(): List<IbxItem> {
    val out = ArrayList<IbxItem>()
    DocsRepo.urgent().forEach { d ->
        val i = docInfo(d.expiry)
        out.add(IbxItem("doc-" + d.id + "-" + d.expiry, "doc", "⚠️", d.name.ifEmpty { docTypeName(d.type) } + " - " + i.label,
            i.text + (if (d.type.isNotEmpty()) " (" + docTypeName(d.type) + ")" else ""), "docs", i.n ?: 0))
    }
    val c = App.profile?.country ?: ""
    if (c.isNotEmpty() && JobsRepo.loadedAt > 0) {
        val l = JobsRepo.newInCountry(c)
        if (l.isNotEmpty()) out.add(IbxItem("jobs-" + c + "-" + l.size + "-" + l[0].id, "jobs", "💼",
            t(l.size.toString() + " وظيفة جديدة في " + c, l.size.toString() + " new jobs in " + c),
            t("وظائف اتضافت من آخر زيارة لك لقسم الوظائف.", "Jobs added since your last visit to the jobs section."), "jobs", 50))
    }
    if (Sb.session != null) AppsRepo.data?.filter { it.status == "interview" && it.interviewTs > 0 }?.forEach { a ->
        val ms = a.interviewTs - System.currentTimeMillis()
        if (ms > 0 && ms < 7 * 86400000L) out.add(IbxItem("iv-" + a.id + "-" + a.interviewAt, "iv", "📅",
            t("مقابلة: ", "Interview: ") + a.title + (if (a.company.isNotEmpty()) " - " + a.company else ""), apDT(a.interviewTs), "apps", (ms / 86400000L).toInt()))
    }
    return out.sortedBy { it.sort }
}

fun ibxItems(): List<IbxItem> { val off = ibxOff(); return ibxItemsAll().filter { !off.has(it.kind) } }

fun ibxUnread(): Int { val r = ibxRead(); return ibxItems().count { !r.has(it.id) } }

@Composable
fun InboxScreen(go: (String) -> Unit, scroll: Int = 0) {
    val p = LocalPal.current
    remember { if (!DocsRepo.loadedOnce) { DocsRepo.loadedOnce = true; DocsRepo.load() } }
    var tick by remember { mutableStateOf(0) }
    val items = remember(tick, AppsRepo.tick) { ibxItems() }
    val read = remember(tick) { ibxRead() }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 8.dp)) {
            GIcon("bell", p.text, 24.dp)
            GText(t("الإشعارات", "Notifications"), p.text, 22f, FontWeight.ExtraBold)
        }
        if (items.isEmpty()) Empty(t("مفيش إشعارات دلوقتي. هنا هتلاقي تنبيهات المستندات اللي قربت تنتهي، والوظائف الجديدة في دولتك، ومواعيد مقابلاتك.",
            "No notifications right now. Document expiry alerts, new jobs in your country and your interview dates show up here."))
        else {
            Btn(t("تعليم الكل كمقروء", "Mark all as read"), false, {
                val m = ibxRead(); items.forEach { m.put(it.id, System.currentTimeMillis()) }
                App.sp.edit().putString("gm_inbox_read", m.toString()).apply(); tick++
            })
            Spacer(Modifier.height(10.dp))
            items.forEach { x ->
                val unread = !read.has(x.id)
                val shape = RoundedCornerShape(16.dp)
                var m = Modifier.fillMaxWidth().padding(bottom = 12.dp)
                Column(m.clip(shape).background(p.card).border(1.dp, if (unread) p.primary else p.cardBorder, shape)
                    .clickable {
                        val mm = ibxRead(); mm.put(x.id, System.currentTimeMillis())
                        App.sp.edit().putString("gm_inbox_read", mm.toString()).apply(); tick++
                        go(x.view)
                    }.padding(14.dp)) {
                    GText(x.icon + " " + x.title, p.text, 14f, FontWeight.Bold)
                    if (x.text.isNotEmpty()) GText(x.text, p.muted, 12f, modifier = Modifier.padding(top = 4.dp))
                }
            }
        }
        if (Sb.session == null) GCard { GText(t("سجّل دخولك عشان تظهر هنا مواعيد مقابلاتك.", "Sign in so your interview dates appear here."), p.text2, 12.5f) }
        GCard {
            GText(t("أنواع الإشعارات اللي عايز تشوفها", "Notification types you want to see"), p.text, 15f, FontWeight.Bold)
            GText(t("ألغِ النوع اللي مش عايزه وهيختفي من هنا ومن العدّاد.", "Uncheck a type to hide it here and in the counter."), p.text2, 12f, modifier = Modifier.padding(top = 2.dp))
            val off = ibxOff()
            IBX_KINDS.forEach { (k, names) ->
                Row(Modifier.fillMaxWidth().padding(top = 10.dp).clickable {
                    val o = ibxOff()
                    if (o.has(k)) o.remove(k) else o.put(k, 1)
                    App.sp.edit().putString("gm_inbox_off", o.toString()).apply(); tick++
                }, verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    val on = !off.has(k)
                    Box(Modifier.size(20.dp).clip(RoundedCornerShape(6.dp)).background(if (on) p.primary else p.soft)
                        .border(1.dp, if (on) p.primary else p.border, RoundedCornerShape(6.dp)), contentAlignment = Alignment.Center) {
                        if (on) GIcon("check", Color.White, 13.dp)
                    }
                    GText(t(names.first, names.second), p.text2, 12.5f)
                }
            }
        }
    }
}
