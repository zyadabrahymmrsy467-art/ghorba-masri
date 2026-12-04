package com.ghorbamasri.app.ui

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.ghorbamasri.app.*
import org.json.JSONObject

/** نصائح للمغتربين: tips bundled in assets/tips.json, each with its source link. */
@Composable
fun TipsScreen(scroll: Int = 0) {
    val p = LocalPal.current
    val data = remember { App.asset("tips.json") }
    var open by remember { mutableStateOf("") }
    val en = App.lang == "en"
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 6.dp)) {
            GIcon("guides", p.primary, 24.dp)
            GText(t("نصائح للمغتربين", "Tips for expats"), p.text, 23f, FontWeight.ExtraBold)
        }
        GText(if (en) data?.optString("intro_en") ?: "" else data?.optString("intro_ar") ?: "", p.muted, 13f, lineHeight = 20f, modifier = Modifier.padding(bottom = 12.dp))
        val secs = data?.optJSONArray("sections")
        if (secs == null) Empty(t("تعذّر تحميل النصائح.", "Could not load the tips."))
        else for (i in 0 until secs.length()) {
            val s = secs.getJSONObject(i)
            val id = s.optString("id")
            val isOpen = open == id
            GCard(onClick = { open = if (isOpen) "" else id }) {
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    GIcon(s.optString("icon"), p.primary, 20.dp)
                    GText(t(s.optString("title_ar"), s.optString("title_en")), p.text, 16f, FontWeight.Bold, modifier = Modifier.weight(1f))
                    GText(if (isOpen) "▴" else "▾", p.muted, 13f)
                }
                if (isOpen) {
                    val items = s.optJSONArray("items")
                    for (j in 0 until (items?.length() ?: 0)) {
                        val it = items!!.getJSONObject(j)
                        GText("• " + t(it.optString("ar"), it.optString("en")), p.text, 14f, lineHeight = 22f, modifier = Modifier.padding(top = 10.dp))
                        if (it.optBoolean("unverified")) GText(t("غير متأكد - راجع المصدر الرسمي قبل ما تعتمد عليها", "Unverified - check the official source before relying on it"), p.warnFg, 11.5f, modifier = Modifier.padding(top = 3.dp))
                        val src = it.optString("src")
                        if (src.isNotEmpty()) {
                            val lbl = if (en) it.optString("src_en") else it.optString("src_ar")
                            if (lbl.isNotEmpty()) GText(lbl + " ↗", p.primary, 11.5f, FontWeight.SemiBold, Modifier.padding(top = 3.dp).clickable { openUrl(src) })
                        }
                    }
                }
            }
        }
        val up = data?.optString("updated") ?: ""
        if (up.isNotEmpty()) GText(t("آخر مراجعة للمحتوى: ") + up, p.muted, 11.5f, modifier = Modifier.padding(top = 4.dp))
    }
}
