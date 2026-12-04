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

/* ---------- الأدوات: دليل الدولة / نصائح / المصروفات / المهام / المحفوظات ---------- */

object ToolsStore {
    var expenses by mutableStateOf<List<JSONObject>>(emptyList())
    var tasks by mutableStateOf<List<JSONObject>>(emptyList())
    var loaded = false

    fun load() {
        loaded = true
        expenses = arr("expenses")
        tasks = arr("tasks")
    }
    private fun arr(key: String): List<JSONObject> = try {
        val a = JSONArray(App.sp.getString(key, "[]") ?: "[]")
        (0 until a.length()).mapNotNull { a.optJSONObject(it) }
    } catch (e: Exception) { emptyList() }
    private fun save(key: String, list: List<JSONObject>) {
        val a = JSONArray(); list.forEach { a.put(it) }
        App.sp.edit().putString(key, a.toString()).apply()
    }
    fun addExpense(desc: String, amount: Double) {
        val list = expenses + JSONObject().put("id", java.util.UUID.randomUUID().toString()).put("desc", desc).put("amount", amount)
        expenses = list; save("expenses", list)
    }
    fun delExpense(id: String) { val l = expenses.filter { it.optString("id") != id }; expenses = l; save("expenses", l) }
    fun addTask(title: String) {
        val list = tasks + JSONObject().put("id", java.util.UUID.randomUUID().toString()).put("title", title).put("done", false)
        tasks = list; save("tasks", list)
    }
    fun toggleTask(id: String) {
        val l = tasks.map { t -> if (t.optString("id") == id) JSONObject(t.toString()).put("done", !t.optBoolean("done")) else t }
        tasks = l; save("tasks", l)
    }
    fun delTask(id: String) { val l = tasks.filter { it.optString("id") != id }; tasks = l; save("tasks", l) }
}

@Composable
fun ToolsScreen(scroll: Int = 0, t0: String = "guide") {
    val p = LocalPal.current
    var tab by remember { mutableStateOf(t0) }
    if (!ToolsStore.loaded) ToolsStore.load()
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        GText(t("الأدوات", "Tools"), p.text, 23f, FontWeight.ExtraBold, Modifier.padding(bottom = 8.dp))
        val tabs = listOf("guide" to ("دليل الدولة" to "Country guide"), "tips" to ("نصائح" to "Tips"),
            "expenses" to ("المصروفات" to "Expenses"), "tasks" to ("المهام" to "Tasks"), "saved" to ("المحفوظات" to "Saved"))
        FlowRow(Modifier.fillMaxWidth().padding(bottom = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            tabs.forEach { (k, names) ->
                val on = k == tab
                val shape = RoundedCornerShape(99.dp)
                Box(Modifier.clip(shape).background(if (on) p.primary else p.soft).border(1.dp, if (on) p.primary else p.border, shape)
                    .clickable { tab = k }.padding(horizontal = 12.dp, vertical = 6.dp)) {
                    GText(t(names.first, names.second), if (on) Color.White else p.text2, 12.5f, if (on) FontWeight.Bold else FontWeight.Medium)
                }
            }
        }
        when (tab) {
            "guide" -> {
                Banner(t("معلومات عامة فقط، ليست نصائح قانونية أو رسمية.", "General information only, not legal or official advice."))
                GCard {
                    GText(App.profile?.country ?: t("دولتك", "Your country"), p.text, 16f, FontWeight.Bold)
                    GText(t("معلومات عامة. تحقق من المصادر الرسمية. تفاصيل بلدك وأرقام الطوارئ في «المزيد» ← «دليل الدولة».",
                        "General information. Check official sources. Your country details and emergency numbers are under More → Country guide."), p.muted, 12f, lineHeight = 19f, modifier = Modifier.padding(top = 4.dp, bottom = 8.dp))
                    listOf(
                        t("تحقق من متطلبات الإقامة من السفارة.", "Check residence requirements with the embassy."),
                        t("احتفظ بنسخ وثائقك.", "Keep copies of your documents."),
                        t("اعرف أرقام الطوارئ.", "Know the emergency numbers."),
                        t("استخدم البنوك الرسمية للتحويلات.", "Use official banks for transfers.")
                    ).forEach { GText("• " + it, p.text2, 12.5f, lineHeight = 20f) }
                }
            }
            "tips" -> GCard {
                GText(t("نصائح", "Tips"), p.text, 16f, FontWeight.Bold, Modifier.padding(bottom = 8.dp))
                listOf(
                    t("احفظ نسخة إلكترونية من وثائقك.", "Keep a digital copy of your documents."),
                    t("لا تشارك عنوانك بدقة.", "Do not share your exact address."),
                    t("احتفظ برقم سفارتك.", "Keep your embassy's number."),
                    t("استخدم قنوات مالية رسمية.", "Use official financial channels.")
                ).forEach { GText("• " + it, p.text2, 12.5f, lineHeight = 20f) }
            }
            "expenses" -> {
                var desc by remember { mutableStateOf("") }
                var amount by remember { mutableStateOf("") }
                GCard {
                    GText(t("إضافة مصروف", "Add an expense"), p.text, 16f, FontWeight.Bold, Modifier.padding(bottom = 8.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Column(Modifier.weight(2f)) { TextBox(desc, { desc = it.take(80) }, hint = t("الوصف", "Description")) }
                        Column(Modifier.weight(1f)) { TextBox(amount, { amount = it.filter { c -> c.isDigit() || c == '.' }.take(10) }, hint = t("المبلغ", "Amount"), ltr = true) }
                    }
                    Spacer(Modifier.height(10.dp))
                    Btn(t("إضافة", "Add"), true, {
                        val v = amount.toDoubleOrNull()
                        if (desc.trim().isEmpty() || v == null) { Ui.toast("اكتب الوصف والمبلغ", "Write a description and an amount"); return@Btn }
                        ToolsStore.addExpense(desc.trim(), v); desc = ""; amount = ""
                    })
                }
                val total = ToolsStore.expenses.sumOf { it.optDouble("amount", 0.0) }
                GCard {
                    GText(t("إجمالي المصروفات: ", "Total expenses: ") + String.format(java.util.Locale.US, "%.2f", total), p.text, 16f, FontWeight.Bold, Modifier.padding(bottom = 8.dp))
                    if (ToolsStore.expenses.isEmpty()) GText(t("لا توجد مصروفات.", "No expenses yet."), p.muted, 12.5f)
                    ToolsStore.expenses.forEach { e ->
                        Row(Modifier.fillMaxWidth().padding(bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                            GText(e.optString("desc") + " — " + String.format(java.util.Locale.US, "%.2f", e.optDouble("amount", 0.0)), p.text, 13f, modifier = Modifier.weight(1f))
                            Btn(t("حذف", "Delete"), false, { ToolsStore.delExpense(e.optString("id")) })
                        }
                    }
                }
            }
            "tasks" -> {
                var title by remember { mutableStateOf("") }
                GCard {
                    GText(t("إضافة مهمة", "Add a task"), p.text, 16f, FontWeight.Bold, Modifier.padding(bottom = 8.dp))
                    TextBox(title, { title = it.take(120) }, hint = t("المهمة", "Task"))
                    Spacer(Modifier.height(10.dp))
                    Btn(t("إضافة", "Add"), true, {
                        if (title.trim().isEmpty()) { Ui.toast("اكتب المهمة", "Write the task"); return@Btn }
                        ToolsStore.addTask(title.trim()); title = ""
                    })
                }
                GCard {
                    if (ToolsStore.tasks.isEmpty()) GText(t("لا توجد مهام.", "No tasks yet."), p.muted, 12.5f)
                    ToolsStore.tasks.forEach { tk ->
                        val done = tk.optBoolean("done")
                        Row(Modifier.fillMaxWidth().padding(bottom = 8.dp).clickable { ToolsStore.toggleTask(tk.optString("id")) },
                            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Box(Modifier.size(20.dp).clip(RoundedCornerShape(6.dp)).background(if (done) p.primary else p.soft)
                                .border(1.dp, if (done) p.primary else p.border, RoundedCornerShape(6.dp)), contentAlignment = Alignment.Center) {
                                if (done) GIcon("check", Color.White, 13.dp)
                            }
                            GText(tk.optString("title"), if (done) p.muted else p.text, 13f, modifier = Modifier.weight(1f), maxLines = 3)
                            Btn(t("حذف", "Delete"), false, { ToolsStore.delTask(tk.optString("id")) })
                        }
                    }
                }
            }
            else -> {
                val sj = Store.saved.filter { it.type == "job" }.mapNotNull { s -> JobsRepo.jobs.firstOrNull { it.id == s.itemId } ?: Feed.jobs?.firstOrNull { it.id == s.itemId } }
                val sh = Store.saved.filter { it.type == "housing" }.mapNotNull { s -> HousingRepo.items.firstOrNull { it.id == s.itemId } ?: Feed.housing?.firstOrNull { it.id == s.itemId } }
                SectionHeader(t("وظائف محفوظة", "Saved jobs") + " (" + sj.size + ")", null)
                if (sj.isEmpty()) Empty(t("لا توجد وظائف محفوظة.", "No saved jobs."))
                sj.forEach { j ->
                    GCard {
                        GText(j.title, p.text, 14.5f, FontWeight.Bold)
                        GText(j.country + " — " + j.city, p.muted, 12f)
                        FlowRow(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Btn(t("عرض", "Open"), true, { Ui.show { JobDetail(j) } })
                            Btn(t("إزالة", "Remove"), false, { Store.saved.filter { it.type == "job" && it.itemId == j.id }.forEach { Store.unsave(it.id) } })
                        }
                    }
                }
                SectionHeader(t("سكن محفوظ", "Saved housing") + " (" + sh.size + ")", null)
                if (sh.isEmpty()) Empty(t("لا يوجد سكن محفوظ.", "No saved housing."))
                sh.forEach { h ->
                    GCard {
                        GText(h.title, p.text, 14.5f, FontWeight.Bold)
                        GText(h.country + " — " + h.city, p.muted, 12f)
                        FlowRow(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Btn(t("عرض", "Open"), true, { Ui.show { HousingDetail(h) } })
                            Btn(t("إزالة", "Remove"), false, { Store.saved.filter { it.type == "housing" && it.itemId == h.id }.forEach { Store.unsave(it.id) } })
                        }
                    }
                }
            }
        }
    }
}
