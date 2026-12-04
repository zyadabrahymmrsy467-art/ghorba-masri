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
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ghorbamasri.app.*
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

/* ---------- اسأل غربة مصري: شات على دالة الخادم /functions/v1/assistant ---------- */

class Msg(val role: String, val text: String, val err: Boolean = false, val noKey: Boolean = false)

object Asst {
    var chat by mutableStateOf<List<Msg>>(emptyList())
    var busy by mutableStateOf(false)
    var tick by mutableStateOf(0)

    fun clear() { chat = emptyList(); tick++ }

    fun ask(scope: CoroutineScope, q: String) {
        val question = q.trim()
        if (question.isEmpty() || busy) return
        val history = JSONArray()
        chat.takeLast(6).filter { !it.err && !it.noKey }.forEach { m ->
            history.put(JSONObject().put("role", if (m.role == "user") "user" else "bot").put("text", m.text))
        }
        chat = chat + Msg("user", question)
        busy = true; tick++
        scope.launch {
            val body = JSONObject().put("q", question).put("lang", if (App.lang == "en") "en" else "ar")
                .put("country", App.profile?.country ?: "").put("city", App.profile?.city ?: "").put("history", history)
            val r = withContext(Dispatchers.IO) { Sb.fetch("/functions/v1/assistant", "POST", body) }
            val o = r.obj
            val answer = o?.optString("answer") ?: ""
            if (r.ok && answer.isNotEmpty()) {
                chat = chat + Msg("bot", answer)
            } else {
                val code = o?.optString("error") ?: ("HTTP " + r.status)
                val scope2 = o?.optString("scope") ?: ""
                if (code == "not_configured") chat = chat + Msg("bot", "", noKey = true)
                else chat = chat + Msg("bot", errText(code, scope2), err = true)
            }
            busy = false; tick++
        }
    }

    private fun errText(code: String, scope: String): String = when {
        code == "rate_limited" && scope == "ip" -> t("وصلت للحد اليومي من الأسئلة. جرّب تاني بكرة.", "You reached the daily question limit. Try again tomorrow.")
        code == "rate_limited" || code == "busy" -> t("المساعد مشغول دلوقتي. جرّب تاني بعد شوية.", "The assistant is busy right now. Try again in a little while.")
        code == "not_configured" -> t("المساعد الذكي مش متفعّل حاليًا.", "The AI assistant is not switched on right now.")
        code == "blocked" -> t("مش قادر أرد على السؤال ده. جرّب تصيغه بطريقة تانية.", "I cannot answer that one. Try wording it differently.")
        code == "offline" || code.startsWith("HTTP 0") -> t("مفيش اتصال بالإنترنت. جرّب تاني.", "No internet connection. Try again.")
        else -> t("تعذّر الوصول للمساعد دلوقتي. جرّب تاني.", "Could not reach the assistant right now. Try again.")
    }
}

@Composable
private fun AsstInput(value: String, onChange: (String) -> Unit, hint: String, mod: Modifier) {
    val p = LocalPal.current
    val shape = RoundedCornerShape(22.dp)
    BasicTextField(value, onChange,
        mod.heightIn(min = 44.dp, max = 110.dp).clip(shape).background(p.card).border(1.dp, p.border, shape).padding(horizontal = 14.dp, vertical = 12.dp),
        textStyle = TextStyle(color = p.text, fontSize = 14.sp, textDirection = TextDirection.ContentOrLtr), cursorBrush = SolidColor(p.primary),
        decorationBox = { inner ->
            Box(Modifier.fillMaxWidth()) {
                if (value.isEmpty()) GText(hint, p.muted, 14f)
                inner()
            }
        })
}

@Composable
fun AssistantScreen(go: (String) -> Unit, scroll: Int = 0) {
    val p = LocalPal.current
    val scope = rememberCoroutineScope()
    var q by remember { mutableStateOf("") }
    var disc by remember { mutableStateOf(false) }
    val tk = Asst.tick
    val chat = Asst.chat
    Column(Modifier.fillMaxSize().padding(12.dp)) {
        Row(Modifier.fillMaxWidth().padding(bottom = 8.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Box(Modifier.size(38.dp).clip(RoundedCornerShape(12.dp)).background(p.primarySoft), contentAlignment = Alignment.Center) { GIcon("assistant", p.primary, 20.dp) }
            Column(Modifier.weight(1f)) {
                GText(t("اسأل غربة مصري", "Ask Ghorba Masri"), p.text, 15f, FontWeight.Bold)
                GText(t("عارف أدلة الخدمات والوظايف والسكن", "Knows the app guides, jobs and housing"), p.muted, 11.5f)
            }
            GText(t("مسح", "Clear"), p.primary, 12.5f, FontWeight.SemiBold, Modifier.clickable { Asst.clear() })
        }
        Column(Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState(scroll))) {
            if (chat.isEmpty()) {
                GCard {
                    GText(t("أهلاً. اسألني عن أي خدمة في أدلة الخدمات (الإقامة، الرقم الضريبي، التأمين الصحي، رخصة القيادة، الترجمة، السيرة الذاتية)، أو عن السكن والوظايف، أو عن أي قسم في التطبيق.",
                        "Hi. Ask me about a service in the guides (residence permit, tax ID, health insurance, driving licence, translation, CV), about housing or jobs, or about any section of the app."),
                        p.text2, 13f, lineHeight = 21f)
                }
            }
            chat.forEach { m ->
                if (m.noKey) {
                    GCard {
                        GText(t("المساعد الذكي لسه مش متفعّل", "The assistant is not switched on yet"), p.text, 14f, FontWeight.Bold)
                        GText(t("مفتاح الذكاء الاصطناعي لسه ما اتحطش، فمش قادر أرد على الأسئلة هنا دلوقتي. أدلة الخدمات شغالة عادي من غير المفتاح.",
                            "The AI key is not set up, so I cannot answer questions here right now. The app guides work without it."), p.text2, 12.5f, lineHeight = 20f, modifier = Modifier.padding(top = 4.dp, bottom = 8.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Btn(t("افتح أدلة الخدمات", "Open the service guides"), true, { go("svc") })
                            Btn(t("دليل الدولة", "Country guide"), false, { go("country") })
                        }
                    }
                } else {
                    val mine = m.role == "user"
                    Row(Modifier.fillMaxWidth().padding(bottom = 8.dp), horizontalArrangement = if (mine) Arrangement.End else Arrangement.Start) {
                        val shape = RoundedCornerShape(16.dp)
                        Column(Modifier.fillMaxWidth(0.88f).clip(shape).background(if (mine) p.primary else p.card)
                            .border(1.dp, if (mine) p.primary else p.cardBorder, shape).padding(12.dp)) {
                            GText(m.text, if (mine) Color.White else p.text, 13f, lineHeight = 21f)
                            if (m.err) {
                                Spacer(Modifier.height(6.dp))
                                Btn(t("حاول تاني", "Try again"), false, {
                                    val lastQ = chat.lastOrNull { it.role == "user" }?.text ?: ""
                                    if (lastQ.isNotEmpty()) { Asst.chat = Asst.chat.dropLast(1); Asst.ask(scope, lastQ) }
                                })
                            }
                        }
                    }
                }
            }
            if (Asst.busy) GText("...", p.muted, 13f, modifier = Modifier.padding(start = 8.dp, bottom = 8.dp))
        }
        FlowRow(Modifier.fillMaxWidth().padding(vertical = 6.dp), horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            val chips = if (App.lang == "en") listOf("Residence permit steps", "Tax ID (codice fiscale)", "How do I find housing?", "Emergency numbers")
            else listOf("خطوات تصريح الإقامة", "الرقم الضريبي (codice fiscale)", "ألاقي سكن إزاي؟", "أرقام الطوارئ")
            chips.forEach { c ->
                Box(Modifier.clip(RoundedCornerShape(99.dp)).background(p.soft).border(1.dp, p.border, RoundedCornerShape(99.dp))
                    .clickable { Asst.ask(scope, c) }.padding(horizontal = 10.dp, vertical = 5.dp)) {
                    GText(c, p.text2, 11.5f, maxLines = 1)
                }
            }
        }
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            AsstInput(q, { q = it.take(600) }, t("اكتب سؤالك...", "Type your question..."), Modifier.weight(1f))
            Box(Modifier.size(44.dp).clip(RoundedCornerShape(99.dp)).background(p.primary).clickable {
                val text = q.trim(); if (text.isNotEmpty()) { q = ""; Asst.ask(scope, text) }
            }, contentAlignment = Alignment.Center) {
                GIcon("send", Color.White, 19.dp)
            }
        }
        Spacer(Modifier.height(4.dp))
        GText(t("عن المساعد", "About this assistant"), p.primary, 12f, FontWeight.SemiBold, Modifier.clickable { disc = !disc })
        if (disc) GText(t("مساعد ذكاء اصطناعي. ممكن يغلط، ومش نصيحة قانونية أو رسمية، فتحقق دائمًا من الجهات الرسمية. متكتبش رقمك القومي أو رقم الجواز أو بياناتك البنكية. سؤالك بيتبعت لخدمة Google Gemini عشان يترد عليه، ولو المفتاح على الخطة المجانية ممكن جوجل تستخدمه لتحسين خدماتها.",
            "AI assistant. It can be wrong and it is not legal or official advice, so check the official sources. Do not type your national ID, passport number or bank details. Your question is sent to Google Gemini to be answered, and on the free plan Google may use it to improve its products."),
            p.muted, 11f, lineHeight = 17f, modifier = Modifier.padding(top = 4.dp))
    }
}
