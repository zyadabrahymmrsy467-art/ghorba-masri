@file:OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)

package com.ghorbamasri.app.ui

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.ghorbamasri.app.*
import org.json.JSONArray
import org.json.JSONObject

/** Country chips row, like the web app's .chips. */
@Composable
fun Chips(names: List<String>, sel: String, onPick: (String) -> Unit) {
    val p = LocalPal.current
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 12.dp)) {
        names.forEach { n ->
            val on = n == sel
            val shape = RoundedCornerShape(99.dp)
            Box(Modifier.clip(shape).background(if (on) p.primary else p.soft).border(1.dp, if (on) p.primary else p.border, shape)
                .clickable { onPick(n) }.padding(horizontal = 14.dp, vertical = 8.dp)) {
                GText(n, if (on) androidx.compose.ui.graphics.Color.White else p.text, 13f, if (on) FontWeight.Bold else FontWeight.Normal)
            }
        }
    }
}

/** Guide section card with a titled bullet list, like the web app's .guide-sec. */
@Composable
fun GuideSec(title: String, icon: String, items: List<String>) {
    if (items.isEmpty()) return
    val p = LocalPal.current
    GCard {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 8.dp)) {
            GIcon(icon, p.primary, 19.dp); GText(title, p.text, 16f, FontWeight.Bold)
        }
        items.forEach { GText("• " + it, p.text, 14f, lineHeight = 22f, modifier = Modifier.padding(bottom = 4.dp)) }
    }
}

@Composable
fun LinkLine(name: String, url: String, badge: String?) {
    val p = LocalPal.current
    Row(Modifier.padding(bottom = 6.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        if (badge != null) Badge(badge)
        GText(name, p.primary, 13f, FontWeight.SemiBold, modifier = Modifier.clickable { openUrl(url) })
    }
}

/* ---------- خدمات الغربة (services menu) ---------- */
@Composable
fun ServicesScreen(go: (String) -> Unit) {
    val p = LocalPal.current
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
        GText(t("خدمات الغربة", "Ghorba services"), p.text, 23f, FontWeight.ExtraBold, Modifier.padding(bottom = 4.dp))
        GText(t("كل أدوات التطبيق في مكان واحد.", "All the app tools in one place."), p.muted, 14f, modifier = Modifier.padding(bottom = 8.dp))
        SectionHeader(t("معلومات وإرشاد", "Information and guidance"), null)
        ShortcutGrid(listOf(
            Triple("guides", t("نصائح للمغتربين", "Tips for expats"), "tips"),
            Triple("guides", t("أدلة الخدمات خطوة بخطوة", "Service guides step by step"), "svc"),
            Triple("docs", t("تعلّم اللغة الإيطالي والألماني", "Learn Italian and German"), "lang"),
            Triple("assistant", t("المساعد", "Assistant"), "assistant"),
            Triple("country", t("دليل الدولة", "Country guide"), "country"),
            Triple("checklist", t("أول 30 يوم", "First 30 days"), "first30"),
            Triple("scams", t("احذر النصب", "Beware of scams"), "scams"),
            Triple("checklist", t("قوائم الإجراءات", "Procedure checklists"), "checklists"),
            Triple("world", t("من كل العالم", "From around the world"), "world")
        ), go)
        SectionHeader(t("أدواتي", "My tools"), null)
        ShortcutGrid(listOf(
            Triple("prayer", t("الصلاة والقبلة", "Prayer and Qibla"), "prayer"),
            Triple("docs", t("مستنداتي", "My documents"), "docs"),
            Triple("apps", t("متابعة طلباتي", "Track my applications"), "apps"),
            Triple("saved", t("المحفوظات", "Saved"), "saved"),
            Triple("tools", t("الأدوات والمهام", "Tools and tasks"), "tools"),
            Triple("advsearch", t("بحث متقدم", "Advanced search"), "search")
        ), go)
    }
}

/** Three-column tile grid, the native version of the web app's .shortcuts grid. */
@Composable
fun ShortcutGrid(items: List<Triple<String, String, String>>, go: (String) -> Unit) {
    val p = LocalPal.current
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        items.chunked(3).forEach { row ->
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                row.forEach { (icon, label, route) ->
                    val shape = RoundedCornerShape(12.dp)
                    Column(
                        Modifier.weight(1f).clip(shape).background(p.card).border(1.dp, p.border, shape)
                            .clickable { go(route) }.padding(vertical = 14.dp, horizontal = 6.dp),
                        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        GIcon(icon, p.primary, 26.dp)
                        GText(label, p.text, 12f, FontWeight.SemiBold, align = TextAlign.Center)
                    }
                }
                repeat(3 - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}

@Composable
fun Shortcut(icon: String, label: String, onClick: () -> Unit) {
    val p = LocalPal.current
    Row(Modifier.fillMaxWidth().clickable(onClick = onClick).padding(vertical = 11.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        GIcon(icon, p.primary, 21.dp); GText(label, p.text, 15f)
    }
}

/* ---------- أول 30 يوم ---------- */
@Composable
fun First30Screen() {
    val p = LocalPal.current
    val data = App.data.getJSONObject("F30_DATA")
    val names = data.keys().asSequence().toList()
    var c by remember { mutableStateOf(if (data.has(App.profile?.country ?: "")) App.profile!!.country else names[0]) }
    val steps = App.data.getJSONArray("F30_STEPS")
    val date = App.data.getString("F30_DATE")
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
        GText(t("أول 30 يوم"), p.text, 23f, FontWeight.ExtraBold, Modifier.padding(bottom = 8.dp))
        Banner(t("خطوات أساسية لأول شهر في الدولة، كل خطوة بلينك الموقع الرسمي. الروابط اتفحصت وشغالة بتاريخ ") + date + t(". الشرح عام للاسترشاد وليس نصيحة قانونية، والشروط والرسوم تتغير، فاعتمد دائمًا على الموقع الرسمي."))
        Chips(names, c) { c = it }
        val g = data.getJSONObject(c)
        for (i in 0 until steps.length()) {
            val s = steps.getJSONArray(i)
            val key = s.getString(0)
            GCard {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 6.dp)) {
                    Badge("" + (i + 1)); GText(s.getString(1), p.text, 16f, FontWeight.Bold)
                }
                GText(s.getString(2), p.text, 14f, lineHeight = 22f, modifier = Modifier.padding(bottom = 6.dp))
                if (g.has(key)) {
                    val l = g.getJSONObject(key)
                    LinkLine(l.getString("n"), l.getString("u"), t(if (l.getString("t") == "gov") "مصدر حكومي رسمي" else "جهة تشغيل رسمية"))
                    GText(t("تم فحص الرابط بتاريخ ") + date + ".", p.muted, 12f)
                } else GText(t("لا يوجد رابط رسمي تم التحقق منه لهذه الخطوة بعد. ابحث في موقع الحكومة أو اسأل السفارة."), p.muted, 12f)
            }
        }
        GText(t("الدليل يغطي ") + names.size + t(" دولة حاليًا، والباقي بيتضاف تدريجيًا."), p.muted, 12f)
    }
}

/* ---------- دليل الدولة ---------- */
@Composable
fun CountryGuideScreen(go: (String) -> Unit) {
    val p = LocalPal.current
    val guides = App.data.getJSONObject("COUNTRY_GUIDES")
    val names = guides.keys().asSequence().toList()
    var c by remember { mutableStateOf(if (guides.has(App.profile?.country ?: "")) App.profile!!.country else names[0]) }
    val g = guides.getJSONObject(c)
    fun arr(k: String): List<String> {
        val a = g.optJSONArray(k) ?: return emptyList()
        return (0 until a.length()).map { a.getString(it) }
    }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
        GText(t("دليل الدولة"), p.text, 23f, FontWeight.ExtraBold, Modifier.padding(bottom = 8.dp))
        Banner(t("أرقام الطوارئ من مواقع حكومية رسمية (المصدر تحت كل رقم). باقي المعلومات عامة للاسترشاد فقط وليست نصيحة قانونية أو رسمية: تحقق من السفارة والمصادر الحكومية."))
        Chips(names, c) { c = it }
        GuideSec(t("سوق العمل"), "briefcase", arr("jobs").map { t(it) })
        GuideSec(t("السكن"), "building", arr("housing").map { t(it) })
        GuideSec(t("الإقامة (أساسيات)"), "lock", arr("residency").map { t(it) })
        if (g.has("immi")) {
            Row(Modifier.padding(bottom = 12.dp)) {
                GText(t("البوابة الرسمية: "), p.muted, 12f)
                GText(g.getString("immiName"), p.primary, 12f, FontWeight.SemiBold, modifier = Modifier.clickable { openUrl(g.getString("immi")) })
            }
        }
        GCard {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 8.dp)) {
                GIcon("alert", p.primary, 19.dp); GText(t("أرقام الطوارئ"), p.text, 16f, FontWeight.Bold)
            }
            GText(g.getString("emergency"), p.text, 14f, lineHeight = 22f, modifier = Modifier.padding(bottom = 6.dp))
            if (g.has("src")) {
                Row {
                    GText(t("المصدر الرسمي: "), p.muted, 12f)
                    GText(g.getString("srcName"), p.primary, 12f, FontWeight.SemiBold, modifier = Modifier.clickable { openUrl(g.getString("src")) })
                }
            }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Btn(t("وظائف في ") + c, true, { JobFilter.reset(); JobFilter.country = c; go("jobs") })
            Btn(t("سكن في ") + c, false, { HousingFilter.reset(); HousingFilter.country = c; go("housing") })
        }
    }
}

/* ---------- احذر النصب ---------- */
@Composable
fun ScamsScreen() {
    val p = LocalPal.current
    val data = App.data.getJSONObject("SCAM_DATA")
    val names = data.keys().asSequence().toList()
    var c by remember { mutableStateOf(if (data.has(App.profile?.country ?: "")) App.profile!!.country else names[0]) }
    val signs = App.data.getJSONArray("SCAM_SIGNS")
    val date = App.data.getString("SCAM_DATE")
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 8.dp)) {
            GIcon("alert", p.primary, 24.dp); GText(t("احذر النصب"), p.text, 23f, FontWeight.ExtraBold)
        }
        Banner(t("علامات التحذير عامة للاسترشاد، وروابط التحذير والإبلاغ من مواقع حكومية أو جهات معترف بها رسميًا، اتفحصت وشغالة بتاريخ ") + date + t(". لو وقعت في نصب بلّغ الجهة الرسمية في دولتك فورًا، ولو دفعت فلوس كلم بنكك في الحال."))
        GCard {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 8.dp)) {
                GIcon("alert", p.primary, 19.dp); GText(t("علامات النصب الشائعة"), p.text, 16f, FontWeight.Bold)
            }
            for (i in 0 until signs.length()) GText("• " + t(signs.getString(i)), p.text, 14f, lineHeight = 22f, modifier = Modifier.padding(bottom = 4.dp))
            GText(t("العلامات مجمّعة من صفحات التوعية الرسمية المذكورة تحت كل دولة."), p.muted, 12f, modifier = Modifier.padding(top = 6.dp))
        }
        Chips(names, c) { c = it }
        GCard {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 8.dp)) {
                GIcon("flag", p.primary, 19.dp); GText(c, p.text, 16f, FontWeight.Bold)
            }
            val links = data.getJSONArray(c)
            for (i in 0 until links.length()) {
                val l = links.getJSONArray(i)
                LinkLine(l.getString(1), l.getString(2), t(l.getString(0)))
            }
        }
        GText(t("الدليل يغطي ") + names.size + t(" دولة حاليًا والباقي بيتضاف تدريجيًا. لو دولتك مش موجودة، بلّغ عند الجهة الرسمية فيها (الشرطة أو حماية المستهلك)."), p.muted, 12f)
    }
}

/* ---------- قوائم الإجراءات ---------- */
class CkItem(val id: String, val text: String, var done: Boolean)
class CkList(val id: String, val title: String, val order: Int, val tpl: String?, val items: MutableList<CkItem>)

/** Checklists stored on the device (the web app keeps them in IndexedDB); templates come from data.json. */
object Ck {
    val lists = mutableStateListOf<CkList>()
    var openId by mutableStateOf<String?>(null)
    private var loaded = false
    val note get() = App.data.getString("CK_NOTE")

    fun load() {
        if (loaded) return; loaded = true
        val tpl = App.data.getJSONObject("CK_TEMPLATES")
        try {
            val a = JSONArray(App.sp.getString("checklists", "[]"))
            for (i in 0 until a.length()) {
                val o = a.getJSONObject(i)
                val items = ArrayList<CkItem>()
                o.getJSONArray("items").let { ia -> for (j in 0 until ia.length()) { val io = ia.getJSONObject(j); items.add(CkItem(io.getString("id"), io.getString("text"), io.optBoolean("done"))) } }
                lists.add(CkList(o.getString("id"), o.getString("title"), o.optInt("order", 100), if (o.isNull("tpl")) null else o.optString("tpl"), items))
            }
        } catch (e: Exception) {}
        // add any template the device does not have yet (same as the web app's seeding)
        val it = tpl.keys()
        val seeds = ArrayList<CkList>()
        while (it.hasNext()) {
            val k = it.next()
            if (lists.none { l -> l.tpl == k || l.id == "ck_" + k }) {
                val tp = tpl.getJSONObject(k)
                val items = ArrayList<CkItem>()
                tp.getJSONArray("items").let { ia -> for (j in 0 until ia.length()) items.add(CkItem("i" + j, ia.getString(j), false)) }
                seeds.add(CkList("ck_" + k, tp.getString("title"), tp.optInt("order", 50), k, items))
            }
        }
        lists.addAll(seeds)
        lists.sortBy { l -> l.order }
        if (seeds.isNotEmpty()) persist()
    }
    fun persist() {
        val a = JSONArray()
        lists.forEach { l ->
            val ia = JSONArray(); l.items.forEach { ia.put(JSONObject().put("id", it.id).put("text", it.text).put("done", it.done)) }
            a.put(JSONObject().put("id", l.id).put("title", l.title).put("order", l.order).put("tpl", l.tpl ?: JSONObject.NULL).put("items", ia))
        }
        try { App.sp.edit().putString("checklists", a.toString())?.apply() } catch (e: Exception) {}
    }
    fun progress(l: CkList): Triple<Int, Int, Int> {
        val d = l.items.count { it.done }; val t = l.items.size
        return Triple(d, t, if (t == 0) 0 else d * 100 / t)
    }
}

@Composable
fun ChecklistsScreen() {
    val p = LocalPal.current
    Ck.load()
    val open = Ck.lists.firstOrNull { it.id == Ck.openId }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
        if (open != null) {
            GText(t("القوائم"), p.primary, 13f, FontWeight.SemiBold, modifier = Modifier.clickable { Ck.openId = null })
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 10.dp, bottom = 8.dp)) {
                GIcon("checklist", p.primary, 24.dp); GText(open.title, p.text, 22f, FontWeight.ExtraBold)
            }
            val (d, tot, pct) = Ck.progress(open)
            GCard {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    GText("التقدم", p.text, 14f, FontWeight.Bold); GText("$d / $tot ($pct%)", p.text, 14f, FontWeight.Bold)
                }
                Spacer(Modifier.height(8.dp))
                Box(Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(99.dp)).background(p.soft)) {
                    Box(Modifier.fillMaxWidth(pct / 100f).fillMaxHeight().clip(RoundedCornerShape(99.dp)).background(p.primary))
                }
            }
            GCard {
                if (open.items.isEmpty()) Empty(t("القائمة فارغة. أضف بندًا."))
                open.items.forEach { it ->
                    Row(Modifier.fillMaxWidth().padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Box(Modifier.size(22.dp).clip(RoundedCornerShape(6.dp)).border(2.dp, if (it.done) p.primary else p.border, RoundedCornerShape(6.dp))
                            .background(if (it.done) p.primary else androidx.compose.ui.graphics.Color.Transparent)
                            .clickable { it.done = !it.done; Ck.persist() }, contentAlignment = Alignment.Center) {
                            if (it.done) GIcon("check", androidx.compose.ui.graphics.Color.White, 14.dp)
                        }
                        GText(it.text, if (it.done) p.muted else p.text, 14f, modifier = Modifier.weight(1f))
                        GIcon("x", p.muted, 16.dp, Modifier.clickable { open.items.remove(it); Ck.persist() })
                    }
                }
                var newText by remember { mutableStateOf("") }
                Row(Modifier.padding(top = 10.dp), horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.weight(1f)) { TextBox(newText, { newText = it.take(120) }, hint = t("أضف بندًا...")) }
                    Btn(t("إضافة"), true, {
                        if (newText.trim().isEmpty()) return@Btn
                        open.items.add(CkItem("u" + System.currentTimeMillis(), newText.trim(), false)); newText = ""; Ck.persist()
                    })
                }
            }
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Btn(t("إعادة تعيين (إلغاء كل العلامات)"), false, { open.items.forEach { it.done = false }; Ck.persist(); Ui.toast("تمت إعادة التعيين") }, icon = "refresh")
                if (open.tpl != null) Btn(t("استعادة البنود الأصلية"), false, {
                    val tp = App.data.getJSONObject("CK_TEMPLATES").getJSONObject(open.tpl)
                    open.items.clear()
                    tp.getJSONArray("items").let { ia -> for (j in 0 until ia.length()) open.items.add(CkItem("i" + j, ia.getString(j), false)) }
                    Ck.persist(); Ui.toast("تمت الاستعادة")
                })
                else Btn(t("حذف القائمة"), false, { Ck.lists.remove(open); Ck.openId = null; Ck.persist() }, icon = "trash")
            }
            Spacer(Modifier.height(12.dp))
            Banner(Ck.note)
        } else {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 8.dp)) {
                GIcon("checklist", p.primary, 24.dp); GText(t("قوائم الإجراءات"), p.text, 23f, FontWeight.ExtraBold)
            }
            Banner(Ck.note)
            Btn(t("قائمة جديدة"), true, { Ui.show { NewListForm() } }, Modifier.padding(bottom = 12.dp), small = false, icon = "plus")
            Ck.lists.forEach { l ->
                val (d, tot, pct) = Ck.progress(l)
                GCard(onClick = { Ck.openId = l.id }) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        GText(l.title, p.text, 15f, FontWeight.Bold); GText("$d / $tot", p.muted, 12f)
                    }
                    Spacer(Modifier.height(8.dp))
                    Box(Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(99.dp)).background(p.soft)) {
                        Box(Modifier.fillMaxWidth(pct / 100f).fillMaxHeight().clip(RoundedCornerShape(99.dp)).background(p.primary))
                    }
                    GText("" + pct + "% مكتمل" + (if (l.tpl == null) " · " + t("قائمتك") else ""), p.muted, 12f, modifier = Modifier.padding(top = 6.dp))
                }
            }
        }
    }
}

@Composable
fun NewListForm() {
    var title by remember { mutableStateOf("") }
    ModalTitle(t("قائمة جديدة"))
    Field(t("عنوان القائمة")) { TextBox(title, { title = it.take(60) }) }
    FlowButtons {
        Btn(t("إنشاء"), true, {
            if (title.trim().isEmpty()) return@Btn
            val l = CkList("ck_u" + System.currentTimeMillis(), title.trim(), 100, null, ArrayList())
            Ck.lists.add(l); Ck.persist(); Ck.openId = l.id; Ui.close()
        }, small = false)
        Btn(t("إلغاء"), false, { Ui.close() }, small = false)
    }
}
