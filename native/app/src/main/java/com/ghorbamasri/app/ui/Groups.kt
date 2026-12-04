package com.ghorbamasri.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.ghorbamasri.app.*
import org.json.JSONArray
import org.json.JSONObject

/** Local groups, the same idea as the web app's community groups (device only, no server copy). */
object GroupsRepo {
    private const val KEY = "gm_groups"
    var tick by mutableStateOf(0)
    class G(val o: JSONObject) {
        val id = o.optString("id")
        val name = o.optString("name")
        val desc = o.optString("desc")
        var members = o.optInt("members", 1)
        var joined = o.optBoolean("joined")
    }
    private fun raw(): JSONArray = try { JSONArray(App.sp.getString(KEY, "[]") ?: "[]") } catch (e: Exception) { JSONArray() }
    private fun save(a: JSONArray) { App.sp.edit().putString(KEY, a.toString()).apply(); tick++ }
    fun all(): List<G> { val a = raw(); val out = ArrayList<G>(); for (i in 0 until a.length()) a.optJSONObject(i)?.let { out.add(G(it)) }; return out }
    fun create(name: String, desc: String) {
        val a = raw()
        a.put(JSONObject().put("id", "g" + System.currentTimeMillis()).put("name", name).put("desc", desc).put("members", 1).put("joined", true))
        save(a)
    }
    fun toggle(id: String) {
        val a = raw()
        for (i in 0 until a.length()) {
            val o = a.optJSONObject(i) ?: continue
            if (o.optString("id") == id) {
                val j = !o.optBoolean("joined")
                o.put("joined", j)
                o.put("members", (o.optInt("members", 1) + if (j) 1 else -1).coerceAtLeast(0))
            }
        }
        save(a)
    }
}

@Composable
fun NewGroupForm() {
    val p = LocalPal.current
    var name by remember { mutableStateOf("") }
    var desc by remember { mutableStateOf("") }
    ModalTitle(t("مجموعة جديدة", "New group"))
    GText(t("المجموعات على جهازك فقط، مثل نسخة الويب.", "Groups stay on this device, like the web app."), p.muted, 12f, modifier = Modifier.padding(bottom = 8.dp))
    Field(t("اسم المجموعة", "Group name")) { TextBox(name, { name = it.take(40) }) }
    Field(t("وصف قصير (اختياري)", "Short description (optional)")) { TextBox(desc, { desc = it.take(120) }) }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
        Btn(t("إنشاء", "Create"), true, {
            if (name.trim().length < 2) { Ui.toast("الاسم قصير جدًا", "Name is too short"); return@Btn }
            GroupsRepo.create(name.trim(), desc.trim()); Ui.close()
        })
        Btn(t("إلغاء", "Cancel"), false, { Ui.close() })
    }
}

/** The groups + posts block the web community screen shows above the city questions. */
@Composable
fun GroupsBlock() {
    val p = LocalPal.current
    GroupsRepo.tick
    val gs = GroupsRepo.all()
    Row(Modifier.fillMaxWidth().padding(top = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Btn(t("منشور جديد", "New post"), true, { Ui.show { WorldPostForm() } })
        Btn(t("مجموعة جديدة", "New group"), false, { Ui.show { NewGroupForm() } })
    }
    Spacer(Modifier.height(12.dp))
    SectionHeader(t("المجموعات", "Groups"), null)
    if (gs.isEmpty()) Empty(t("لا توجد مجموعات بعد. أنشئ أول مجموعة.", "No groups yet. Create the first one."))
    gs.forEach { g ->
        GCard {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Column(Modifier.weight(1f)) {
                    GText(g.name, p.text, 15f, FontWeight.Bold)
                    if (g.desc.isNotEmpty()) GText(g.desc, p.muted, 12.5f)
                    GText(g.members.toString() + t(" عضو", " members"), p.muted, 11.5f)
                }
                Btn(if (g.joined) t("مغادرة", "Leave") else t("انضمام", "Join"), !g.joined, { GroupsRepo.toggle(g.id) })
            }
        }
        Spacer(Modifier.height(8.dp))
    }
    SectionHeader(t("المنشورات", "Posts"), null)
    val posts = WorldRepo.items()
    if (posts.isEmpty()) Empty(t("لا توجد منشورات بعد. اكتب أول منشور.", "No posts yet. Write the first one."))
    else posts.take(6).forEach { w ->
        GCard {
            GText(w.author, p.muted, 12f)
            GText(w.body, p.text, 13.5f, modifier = Modifier.padding(top = 4.dp))
            if (w.country.isNotEmpty()) GText(w.country + (if (w.city.isNotEmpty()) " - " + w.city else ""), p.muted, 11.5f, modifier = Modifier.padding(top = 4.dp))
        }
        Spacer(Modifier.height(8.dp))
    }
}
