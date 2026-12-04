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
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

/* ---------- لوحة الإدارة: نفس دوال الخادم admin_* ---------- */

object AdminRepo {
    var uid by mutableStateOf<String?>(null)
    var isAdmin by mutableStateOf(false)
    var checking = false
    var tab by mutableStateOf("reports")
    var stats by mutableStateOf<JSONObject?>(null)
    var list by mutableStateOf<JSONArray?>(null)
    var loading = false
    var err by mutableStateOf("")
    var tick by mutableStateOf(0)
    var seeded = false

    fun clearTab() { stats = null; list = null; err = "" }

    private fun rpcRaw(name: String, body: JSONObject?): Res? {
        val t = Sb.token() ?: return null
        return Sb.fetch("/rest/v1/rpc/" + name, "POST", body ?: JSONObject(), t)
    }

    fun check(scope: CoroutineScope, force: Boolean = false) {
        val s = Sb.session ?: run { uid = null; isAdmin = false; return }
        if (!force && (uid == s.userId || checking)) return
        checking = true
        scope.launch {
            val r = withContext(Dispatchers.IO) { rpcRaw("is_admin", null) }
            isAdmin = r != null && r.ok && r.text.trim() == "true"
            uid = s.userId; checking = false; tick++
        }
    }

    fun load(scope: CoroutineScope, tabKey: String = tab) {
        if (loading) return
        loading = true; err = ""; tick++
        scope.launch {
            val r = withContext(Dispatchers.IO) {
                when (tabKey) {
                    "stats" -> rpcRaw("admin_stats", null)
                    "reports" -> rpcRaw("admin_reports", null)
                    "feedback" -> rpcRaw("admin_feedback", null)
                    "users" -> rpcRaw("admin_users", null)
                    "places" -> rpcRaw("admin_places", JSONObject().put("p_status", "pending"))
                    else -> rpcRaw("admin_audit_log", null)
                }
            }
            if (r == null) { err = "auth" }
            else if (!r.ok) err = if (r.status == 403 || r.text.contains("42501")) "forbidden" else "fail"
            else if (tabKey == "stats") { stats = r.obj; list = null }
            else { list = r.arr ?: JSONArray(); stats = null }
            loading = false; tick++
        }
    }

    fun act(scope: CoroutineScope, name: String, body: JSONObject, okMsg: String, en: String, reload: String = tab) {
        scope.launch {
            val r = withContext(Dispatchers.IO) { rpcRaw(name, body) }
            if (r == null || !r.ok) {
                Ui.toast(if (r != null && (r.status == 403 || r.text.contains("42501"))) "لا تملك صلاحية لهذا الإجراء" else "فشل التنفيذ. حاول مجددًا.",
                    if (r != null && (r.status == 403 || r.text.contains("42501"))) "You do not have permission for this action" else "The action failed. Try again.")
                return@launch
            }
            Ui.toast(okMsg, en)
            clearTab(); load(scope, reload)
        }
    }
}

private val ADM_T = mapOf("post" to ("منشور" to "Post"), "answer" to ("رد" to "Reply"), "job" to ("وظيفة" to "Job"), "housing" to ("سكن" to "Housing"))
private val ADM_LOG = mapOf(
    "place_approved" to ("موافقة على مكان" to "Place approved"), "place_rejected" to ("رفض مكان" to "Place rejected"),
    "ban" to ("حظر عضو" to "Member banned"), "unban" to ("إلغاء حظر" to "Member unbanned"),
    "delete_feedback" to ("حذف ملاحظة" to "Feedback deleted"), "delete_post" to ("حذف منشور" to "Post deleted"),
    "delete_answer" to ("حذف رد" to "Reply deleted"), "delete_job" to ("حذف وظيفة" to "Job deleted"),
    "delete_housing" to ("حذف إعلان سكن" to "Housing listing deleted"),
    "dismiss_post" to ("تجاهل بلاغات منشور" to "Post reports dismissed"), "dismiss_answer" to ("تجاهل بلاغات رد" to "Reply reports dismissed"),
    "dismiss_job" to ("تجاهل بلاغات وظيفة" to "Job reports dismissed"), "dismiss_housing" to ("تجاهل بلاغات سكن" to "Housing reports dismissed")
)

private fun admDT(iso: String): String {
    if (iso.isEmpty()) return ""
    val ms = try { java.time.Instant.parse(iso.replace(Regex("\\+00:00$"), "Z")).toEpochMilli() } catch (e: Exception) { 0L }
    return apDT(ms)
}

private fun admT(k: String): String = ADM_T[k]?.let { t(it.first, it.second) } ?: k
private fun admLog(k: String): String = ADM_LOG[k]?.let { t(it.first, it.second) } ?: k

@Composable
private fun AdmConfirm(title: String, body: String, okLabel: String, onOk: () -> Unit) {
    val p = LocalPal.current
    ModalTitle(title)
    GText(body, p.text2, 13f, lineHeight = 20f)
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 12.dp)) {
        Btn(okLabel, true, { Ui.close(); onOk() })
        Btn(t("إلغاء", "Cancel"), false, { Ui.close() })
    }
}

@Composable
fun AdminScreen(scroll: Int = 0) {
    val p = LocalPal.current
    val scope = rememberCoroutineScope()
    val tk = AdminRepo.tick
    LaunchedEffect(Sb.session?.userId) { AdminRepo.check(scope) }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 8.dp)) {
            GIcon("settings", p.text, 24.dp)
            GText(t("لوحة الإدارة", "Admin dashboard"), p.text, 21f, FontWeight.ExtraBold)
        }
        if (Sb.session == null) { GCard { GText(t("سجّل الدخول بحساب الإدارة.", "Sign in with an admin account."), p.text2, 13f) }; return@Column }
        if (AdminRepo.uid != Sb.session!!.userId) { Empty(t("جاري التحقق من الصلاحية...", "Checking your permission...")); return@Column }
        if (!AdminRepo.isAdmin) { GCard { GText(t("هذه الصفحة للإدارة فقط. حسابك ليس له صلاحية إدارة.", "This page is for admins only. Your account has no admin permission."), p.text2, 13f) }; return@Column }
        val tabs = listOf("stats" to ("الإحصائيات" to "Stats"), "reports" to ("البلاغات" to "Reports"),
            "feedback" to ("الملاحظات" to "Feedback"), "users" to ("الأعضاء" to "Members"),
            "places" to ("الأماكن" to "Places"), "log" to ("سجل العمليات" to "Audit log"))
        FlowRow(Modifier.fillMaxWidth().padding(bottom = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            tabs.forEach { (k, names) ->
                val on = k == AdminRepo.tab
                val shape = RoundedCornerShape(99.dp)
                Box(Modifier.clip(shape).background(if (on) p.primary else p.soft).border(1.dp, if (on) p.primary else p.border, shape)
                    .clickable { AdminRepo.tab = k; AdminRepo.clearTab(); AdminRepo.load(scope, k); AdminRepo.tick++ }.padding(horizontal = 12.dp, vertical = 6.dp)) {
                    GText(t(names.first, names.second), if (on) Color.White else p.text2, 12f, if (on) FontWeight.Bold else FontWeight.Medium)
                }
            }
        }
        GCard {
            GText(t("نشر إعلان سكن من فريق التطبيق", "Publish an app team housing listing"), p.text, 14f, FontWeight.Bold)
            GText(t("يُنشر باسم فريق التطبيق بدل اسم عضو. استخدمه للإعلانات الحقيقية اللي وصلك من صاحبها.", "Published under the app team instead of a member name. Use it for real listings a person sent you."), p.text2, 12f, modifier = Modifier.padding(top = 4.dp))
            Spacer(Modifier.height(8.dp))
            Btn(t("إضافة إعلان سكن (فريق التطبيق)", "Add housing (app team)"), true, { Ui.show { AddHousingForm(byTeam = true) } })
        }
        when {
            AdminRepo.err == "forbidden" -> Empty(t("لا تملك صلاحية.", "You do not have permission."))
            AdminRepo.err.isNotEmpty() -> {
                Empty(t("تعذّر التحميل.", "Could not load."))
                Btn(t("إعادة المحاولة", "Try again"), true, { AdminRepo.clearTab(); AdminRepo.load(scope) })
            }
            AdminRepo.tab == "stats" -> {
                val s = AdminRepo.stats
                if (s == null) { if (!AdminRepo.loading) AdminRepo.load(scope); Empty(t("جاري التحميل...", "Loading...")) }
                else {
                    val L = listOf("users" to ("الأعضاء" to "Members"), "users_7d" to ("أعضاء جدد (7 أيام)" to "New members (7 days)"),
                        "posts" to ("منشورات" to "Posts"), "answers" to ("ردود" to "Replies"), "jobs" to ("وظائف الأعضاء" to "Member jobs"),
                        "housing" to ("إعلانات سكن" to "Housing listings"), "reports" to ("بلاغات" to "Reports"),
                        "hidden" to ("محتوى مخفي (3 بلاغات فأكثر)" to "Hidden content (3+ reports)"), "feedback" to ("ملاحظات" to "Feedback"),
                        "applications" to ("طلبات توظيف مسجّلة" to "Logged applications"), "alert_subs" to ("اشتراكات تنبيه الوظائف" to "Job alert subscriptions"),
                        "imported_jobs" to ("وظائف مستوردة" to "Imported jobs"), "banned" to ("أعضاء محظورون" to "Banned members"))
                    L.chunked(2).forEach { pair ->
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                            pair.forEach { (k, names) ->
                                GCard(modifier = Modifier.weight(1f)) {
                                    GText(t(names.first, names.second), p.muted, 11.5f)
                                    GText(s.opt(k)?.toString() ?: "0", p.text, 21f, FontWeight.ExtraBold)
                                }
                            }
                            if (pair.size == 1) Spacer(Modifier.weight(1f))
                        }
                    }
                }
            }
            else -> {
                val arr = AdminRepo.list
                if (arr == null) { if (!AdminRepo.loading) AdminRepo.load(scope); Empty(t("جاري التحميل...", "Loading...")) }
                else if (arr.length() == 0) Empty(admEmpty(AdminRepo.tab))
                else for (i in 0 until arr.length()) AdmRow(arr.getJSONObject(i), scope)
            }
        }
    }
}

private fun admEmpty(tab: String): String = when (tab) {
    "reports" -> t("لا توجد بلاغات.", "No reports.")
    "feedback" -> t("لا توجد ملاحظات.", "No feedback.")
    "places" -> t("لا توجد أماكن بانتظار المراجعة.", "No places waiting for review.")
    "log" -> t("لا توجد عمليات إدارية مسجلة بعد.", "No admin actions recorded yet.")
    else -> t("لا يوجد أعضاء.", "No members.")
}

@Composable
private fun AdmRow(o: JSONObject, scope: CoroutineScope) {
    val p = LocalPal.current
    when (AdminRepo.tab) {
        "reports" -> {
            val tt = o.optString("target_type"); val tid = o.optString("target_id"); val author = o.optString("author_id")
            GCard {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    GText(admT(tt) + " · " + o.optString("author_name"), p.text, 14f, FontWeight.Bold, Modifier.weight(1f))
                    Badge(o.optInt("report_count").toString() + " " + t("بلاغ", "reports") + (if (o.optBoolean("hidden")) " · " + t("مخفي", "hidden") else ""), "plain")
                }
                GText(o.optString("snippet"), p.text2, 12.5f, lineHeight = 19f, modifier = Modifier.padding(top = 6.dp), maxLines = 5)
                GText(admDT((o.optString("created_at"))), p.muted, 11f, modifier = Modifier.padding(top = 4.dp))
                FlowRow(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Btn(t("تجاهل البلاغات", "Dismiss reports"), false, {
                        Ui.show { AdmConfirm(t("تجاهل كل البلاغات على هذا المحتوى وإظهاره؟", "Dismiss all reports on this content and show it again?"), o.optString("snippet").take(120), t("تجاهل", "Dismiss")) {
                            AdminRepo.act(scope, "admin_dismiss_reports", JSONObject().put("t", tt).put("cid", tid), "اتم تجاهل البلاغات", "Reports dismissed")
                        } }
                    })
                    Btn(t("حذف المحتوى", "Delete content"), false, {
                        Ui.show { AdmConfirm(t("حذف هذا المحتوى نهائيًا؟", "Delete this content permanently?"), o.optString("snippet").take(120), t("حذف", "Delete")) {
                            AdminRepo.act(scope, "admin_delete_content", JSONObject().put("t", tt).put("cid", tid), "اتحذف المحتوى", "Content deleted")
                        } }
                    })
                    Btn(t("حظر الكاتب", "Ban the author"), false, {
                        Ui.show { AdmConfirm(t("حظر هذا العضو من النشر والإبلاغ؟", "Ban this member from posting and reporting?"), o.optString("author_name"), t("حظر", "Ban")) {
                            AdminRepo.act(scope, "admin_ban_user", JSONObject().put("uid", author).put("why", ""), "اتحظر العضو", "Member banned")
                        } }
                    })
                }
            }
        }
        "feedback" -> GCard {
            GText(o.optString("kind"), p.text, 14f, FontWeight.Bold)
            GText(o.optString("body"), p.text2, 12.5f, lineHeight = 19f, modifier = Modifier.padding(top = 6.dp), maxLines = 6)
            val meta = (if (o.optString("contact").isNotEmpty()) o.optString("contact") + " · " else "") + admDT((o.optString("created_at")))
            GText(meta, p.muted, 11f, modifier = Modifier.padding(top = 4.dp))
            Spacer(Modifier.height(6.dp))
            Btn(t("حذف", "Delete"), false, {
                Ui.show { AdmConfirm(t("حذف هذه الملاحظة؟", "Delete this feedback?"), o.optString("body").take(120), t("حذف", "Delete")) {
                    AdminRepo.act(scope, "admin_delete_feedback", JSONObject().put("fid", o.optString("id")), "اتحذفت الملاحظة", "Feedback deleted")
                } }
            })
        }
        "places" -> GCard {
            GText(o.optString("name"), p.text, 14f, FontWeight.Bold)
            val place = listOf(o.optString("area"), o.optString("city"), o.optString("country")).filter { it.isNotEmpty() }.joinToString(" - ")
            GText(o.optString("category") + " · " + place + " · " + o.optString("author"), p.muted, 12f, modifier = Modifier.padding(top = 2.dp))
            if (o.optString("description").isNotEmpty()) GText(o.optString("description"), p.text2, 12.5f, lineHeight = 19f, modifier = Modifier.padding(top = 6.dp), maxLines = 4)
            if (o.optString("contact").isNotEmpty()) GText(o.optString("contact"), p.text2, 12f, modifier = Modifier.padding(top = 2.dp))
            if (o.optString("website").isNotEmpty()) GText(o.optString("website"), p.primary, 12f, modifier = Modifier.padding(top = 2.dp))
            FlowRow(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Btn(t("موافقة", "Approve"), true, {
                    AdminRepo.act(scope, "admin_place_set", JSONObject().put("p_id", o.optString("id")).put("p_status", "approved"), "اتوافق على المكان", "Place approved")
                })
                Btn(t("رفض", "Reject"), false, {
                    AdminRepo.act(scope, "admin_place_set", JSONObject().put("p_id", o.optString("id")).put("p_status", "rejected"), "اترفض المكان", "Place rejected")
                })
            }
        }
        "log" -> GCard {
            GText(admLog(o.optString("action")), p.text, 14f, FontWeight.Bold)
            GText(o.optString("admin_name") + " · " + admDT((o.optString("at"))), p.muted, 11.5f, modifier = Modifier.padding(top = 2.dp))
            if (o.optString("target").isNotEmpty()) GText(o.optString("target"), p.text2, 11.5f, modifier = Modifier.padding(top = 2.dp), maxLines = 3)
        }
        else -> GCard {
            val uid = o.optString("id")
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                GText(o.optString("display_name"), p.text, 14f, FontWeight.Bold, Modifier.weight(1f))
                if (o.optBoolean("is_admin")) Badge(t("إدارة", "Admin"), "verified")
                else if (o.optBoolean("banned")) Badge(t("محظور", "Banned"), "plain")
            }
            if (o.optString("email").isNotEmpty()) GText(o.optString("email"), p.text2, 11.5f, modifier = Modifier.padding(top = 2.dp), maxLines = 1)
            GText(admDT((o.optString("created_at"))), p.muted, 11f, modifier = Modifier.padding(top = 2.dp))
            if (!o.optBoolean("is_admin")) {
                Spacer(Modifier.height(6.dp))
                if (o.optBoolean("banned")) Btn(t("إلغاء الحظر", "Unban"), false, {
                    AdminRepo.act(scope, "admin_unban_user", JSONObject().put("uid", uid), "اتلغى الحظر", "Member unbanned")
                })
                else Btn(t("حظر", "Ban"), false, {
                    Ui.show { AdmConfirm(t("حظر هذا العضو من النشر والإبلاغ؟", "Ban this member from posting and reporting?"), o.optString("display_name"), t("حظر", "Ban")) {
                        AdminRepo.act(scope, "admin_ban_user", JSONObject().put("uid", uid).put("why", ""), "اتحظر العضو", "Member banned")
                    } }
                })
            }
        }
    }
}
