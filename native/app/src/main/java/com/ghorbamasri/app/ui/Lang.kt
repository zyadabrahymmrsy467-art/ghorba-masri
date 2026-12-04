@file:OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)

package com.ghorbamasri.app.ui

import android.media.MediaPlayer
import android.speech.tts.TextToSpeech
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
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

/** Language learning (language-content.json + bundled audio), mirrors the web's lang view. */
object LngRepo {
    var data by mutableStateOf<JSONObject?>(null)
    var failed by mutableStateOf(false)
    var loading = false
    var course by mutableStateOf("")
    var unit by mutableStateOf("")
    var screen by mutableStateOf("list")
    var quiz by mutableStateOf<Quiz?>(null)
    val flip = mutableStateMapOf<String, Boolean>()
    var progressTick by mutableStateOf(0)

    class Quiz(val total: Int, i: Int = 0, picked: Int? = null, score: Int = 0, done: Boolean = false) {
        var i by mutableStateOf(i); var picked by mutableStateOf(picked); var score by mutableStateOf(score); var done by mutableStateOf(done)
    }
    class Unit_(val level: JSONObject, val unit: JSONObject)
    class Vocab(val target: String, val ar: String, val roman: String)
    class Sent(val target: String, val ar: String)
    class Ex(val q: String, val options: List<String>, val answer: Int, val explain: String)

    fun load(scope: kotlinx.coroutines.CoroutineScope) {
        if (loading || data != null) return
        loading = true
        scope.launch {
            val live = withContext(Dispatchers.IO) {
                try {
                    val c = java.net.URL("https://zyadabrahymmrsy467-art.github.io/ghorba-masri/language-content.json").openConnection() as java.net.HttpURLConnection
                    c.connectTimeout = 12000; c.readTimeout = 20000; c.useCaches = false
                    if (c.responseCode in 200..299) c.inputStream.bufferedReader().readText() else null
                } catch (e: Exception) { null }
            }
            var j: JSONObject? = null
            if (live != null) try { j = JSONObject(live) } catch (e: Exception) {}
            if (j == null) try { j = JSONObject(App.appCtx.assets.open("language-content.json").bufferedReader().readText()) } catch (e: Exception) {}
            if (j != null && (j.has("languages") || j.has("courses"))) { data = j; failed = false } else failed = true
            loading = false
        }
    }
    private fun arr(o: JSONObject?, k: String): JSONArray = o?.optJSONArray(k) ?: JSONArray()
    private fun list(a: JSONArray) = (0 until a.length()).mapNotNull { a.optJSONObject(it) }
    fun courses(): List<JSONObject> {
        val d = data ?: return emptyList()
        val src = if (arr(d, "languages").length() > 0) arr(d, "languages") else arr(d, "courses")
        return list(src).filter { it.optString("code").trim().isNotEmpty() || it.optString("name_ar").trim().isNotEmpty() }
    }
    fun code(c: JSONObject?) = (c?.optString("code").orEmpty().trim().ifEmpty { c?.optString("name_ar").orEmpty().trim() }).uppercase()
    fun name(c: JSONObject): String {
        val cd = code(c)
        val en = c.optString("name_en").ifEmpty { c.optString("english") }.ifEmpty { mapOf("IT" to "Italian", "DE" to "German", "FR" to "French", "ES" to "Spanish", "EN" to "English")[cd] ?: "" }
        if (App.lang == "en" && en.isNotEmpty()) return en
        return c.optString("name_ar").trim().ifEmpty { c.optString("code") }
    }
    fun speech(c: JSONObject) = c.optString("speech").trim().ifEmpty { if (code(c) == "DE") "de-DE" else "it-IT" }
    fun current(): JSONObject? {
        val cs = courses(); if (cs.isEmpty()) return null
        var c = cs.firstOrNull { code(it) == course.uppercase() && course.isNotEmpty() }
        if (c == null) {
            val home = App.profile?.country?.trim() ?: ""
            val want = mapOf("إيطاليا" to "IT", "ايطاليا" to "IT", "ITALY" to "IT", "ألمانيا" to "DE", "المانيا" to "DE", "GERMANY" to "DE")[home.uppercase()] ?: mapOf("إيطاليا" to "IT", "ايطاليا" to "IT", "ألمانيا" to "DE", "المانيا" to "DE")[home] ?: ""
            c = cs.firstOrNull { want.isNotEmpty() && code(it) == want } ?: cs.firstOrNull { home.isNotEmpty() && it.optString("country_ar").trim() == home } ?: cs[0]
        }
        course = c.optString("code").trim().ifEmpty { c.optString("name_ar").trim() }
        return c
    }
    fun levels(c: JSONObject) = list(arr(c, "levels")).filter { arr(it, "units").length() > 0 }
    fun allUnits(c: JSONObject) = levels(c).flatMap { l -> list(arr(l, "units")).map { Unit_(l, it) } }
    fun uid(u: JSONObject) = u.optString("id").trim().ifEmpty { u.optString("code").trim() }.ifEmpty { u.optString("title_ar").trim() }
    fun find(c: JSONObject, id: String) = allUnits(c).firstOrNull { uid(it.unit) == id }
    fun vocab(u: JSONObject) = list(arr(u, "vocab")).map { v ->
        Vocab(listOf("t", "target", "word", "it", "de").map { v.optString(it).trim() }.firstOrNull { it.isNotEmpty() } ?: "",
            listOf("ar", "meaning_ar", "translation_ar").map { v.optString(it).trim() }.firstOrNull { it.isNotEmpty() } ?: "",
            listOf("p", "roman", "pron_ar").map { v.optString(it).trim() }.firstOrNull { it.isNotEmpty() } ?: "")
    }.filter { it.target.isNotEmpty() }
    fun sentences(u: JSONObject) = list(arr(u, "sentences")).map { s ->
        Sent(listOf("t", "target", "text", "sentence").map { s.optString(it).trim() }.firstOrNull { it.isNotEmpty() } ?: "",
            listOf("ar", "translation_ar").map { s.optString(it).trim() }.firstOrNull { it.isNotEmpty() } ?: "")
    }.filter { it.target.isNotEmpty() }
    fun exercises(u: JSONObject) = list(arr(u, "exercises")).map { ex ->
        val oa = if (ex.has("options")) arr(ex, "options") else arr(ex, "choices")
        val opts = (0 until oa.length()).map { oa.optString(it).trim() }.filter { it.isNotEmpty() }
        var ans = 0
        val a = ex.opt("answer")
        if (a is String) { val k = opts.indexOf(a.trim()); ans = if (k >= 0) k else 0 } else if (a is Number) ans = a.toInt()
        if (ans < 0 || ans >= opts.size) ans = 0
        Ex(listOf("q", "prompt", "question_ar", "q_ar").map { ex.optString(it).trim() }.firstOrNull { it.isNotEmpty() } ?: "", opts, ans,
            ex.optString("explain_ar").trim().ifEmpty { ex.optString("explanation_ar").trim() })
    }.filter { it.q.isNotEmpty() && it.options.size >= 2 }

    // progress (same record shape as the web: {done, score, total, at})
    fun progress(): JSONObject = try { JSONObject(App.sp.getString("gm_lang_progress_v1", "{}")) } catch (e: Exception) { JSONObject() }
    fun setProgress(id: String, done: Boolean, score: Int, total: Int) {
        val p = progress()
        p.put(id, JSONObject().put("done", done).put("score", score).put("total", total).put("at", System.currentTimeMillis()))
        App.sp.edit().putString("gm_lang_progress_v1", p.toString()).apply()
        progressTick++
    }
    fun pct(): Triple<Int, Int, Int> {
        val c = current() ?: return Triple(0, 0, 0)
        val p = progress()
        val all = allUnits(c)
        val done = all.count { p.optJSONObject(uid(it.unit))?.optBoolean("done") == true }
        return Triple(done, all.size, if (all.isEmpty()) 0 else Math.round(done * 100f / all.size))
    }

    // audio: bundled Piper mp3 named by FNV-1a hash like the web, TTS fallback
    fun hash(s: String): String {
        var x = 2166136261L
        for (b in s.toByteArray(Charsets.UTF_8)) { x = x xor (b.toLong() and 0xff); x = (x * 16777619L) and 0xffffffffL }
        return String.format("%08x", x)
    }
    private var mp: MediaPlayer? = null
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    fun say(text: String, lang: String) {
        val t = text.trim(); if (t.isEmpty()) return
        val code = lang.take(2).lowercase()
        try { mp?.release() } catch (e: Exception) {}
        mp = null
        try { tts?.stop() } catch (e: Exception) {}
        if (code == "it" || code == "de") {
            try {
                val fd = App.appCtx.assets.openFd("audio/$code/${hash(t)}.mp3")
                val m = MediaPlayer()
                m.setDataSource(fd.fileDescriptor, fd.startOffset, fd.length); fd.close()
                m.setOnCompletionListener { it.release(); if (mp === it) mp = null }
                m.prepare(); m.start(); mp = m
                return
            } catch (e: Exception) {}
        }
        sayTts(t, lang)
    }
    private fun sayTts(t: String, lang: String) {
        val loc = java.util.Locale.forLanguageTag(lang)
        fun go() {
            val e = tts ?: return
            val r = e.setLanguage(loc)
            if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) { noVoice(); return }
            e.setSpeechRate(0.9f); e.speak(t, TextToSpeech.QUEUE_FLUSH, null, "lng")
        }
        if (tts != null && ttsReady) { go(); return }
        tts = TextToSpeech(App.appCtx) { st -> if (st == TextToSpeech.SUCCESS) { ttsReady = true; go() } else noVoice() }
    }
    private fun noVoice() = Ui.toast("مفيش صوت متاح للنطق على جهازك. جرّب تثبّت محرك النطق (Text-to-speech) من إعدادات الموبايل، أو اتأكد إن الصوت مش مكتوم.",
        "No voice available on this device. Install a text-to-speech engine in your phone settings, and check the volume is not muted.")
}

private val LNG_ICONS = mapOf("👋" to "wave", "⏰" to "clock", "💶" to "euro", "🛒" to "cart", "🚌" to "bus", "🏥" to "hospital", "🏠" to "home", "💼" to "jobs",
    "🍽️" to "fork", "🏛️" to "columns", "👨‍👩‍👧" to "family", "📅" to "calendar", "🏦" to "banknote", "👕" to "shirt", "🚆" to "train", "🩺" to "stethoscope",
    "🔑" to "key", "🤝" to "handshake", "🍝" to "bowl", "📄" to "docs")

private fun qCount(n: Int): String {
    if (n == 0) return ""
    val ar = when { n == 1 -> "سؤال واحد"; n == 2 -> "سؤالان"; n in 3..10 -> "$n أسئلة"; else -> "$n سؤالًا" }
    return t(ar, if (n == 1) "1 question" else "$n questions")
}
private fun wordCount(n: Int): String {
    if (n == 0) return ""
    val ar = when { n == 1 -> "كلمة واحدة"; n == 2 -> "كلمتان"; n in 3..10 -> "$n كلمات"; else -> "$n كلمة" }
    return t(ar, if (n == 1) "1 word" else "$n words")
}

@Composable
fun SpkBtn(text: String, lang: String) {
    val p = LocalPal.current
    Box(Modifier.size(40.dp).clip(RoundedCornerShape(99.dp)).background(p.soft).clickable { LngRepo.say(text, lang) }, contentAlignment = Alignment.Center) {
        GIcon("speaker", p.primary, 20.dp)
    }
}

@Composable
fun LangScreen(scroll: Int = 0) {
    val p = LocalPal.current
    val scope = rememberCoroutineScope()
    LaunchedEffect(Unit) { LngRepo.load(scope) }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        BackHandlerLang()
        if (LngRepo.data == null && !LngRepo.failed) {
            GText(t("تعلّم اللغة", "Learn the language"), p.text, 23f, FontWeight.ExtraBold, Modifier.padding(bottom = 8.dp))
            Empty(t("جارٍ التحميل…", "Loading…"))
            return@Column
        }
        if (LngRepo.failed) {
            GText(t("تعلّم اللغة", "Learn the language"), p.text, 23f, FontWeight.ExtraBold, Modifier.padding(bottom = 8.dp))
            GCard {
                GText(t("تعذّر تحميل المحتوى. اتأكد من الاتصال وجرّب تاني.", "Could not load the content. Check your connection and try again."), p.muted, 14f, align = TextAlign.Center, modifier = Modifier.fillMaxWidth())
                Spacer(Modifier.height(10.dp))
                Btn(t("إعادة المحاولة", "Try again"), true, { LngRepo.data = null; LngRepo.failed = false; LngRepo.load(scope) }, Modifier.align(Alignment.CenterHorizontally))
            }
            return@Column
        }
        val c = LngRepo.current()
        if (c == null) { LangList(null); return@Column }
        if (LngRepo.screen == "phrase") { LangPhrases(c); return@Column }
        val found = if (LngRepo.unit.isNotEmpty()) LngRepo.find(c, LngRepo.unit) else null
        if (found != null) LangUnit(c, found) else LangList(c)
    }
}

@Composable
private fun BackHandlerLang() {
    androidx.activity.compose.BackHandler(enabled = LngRepo.unit.isNotEmpty() || LngRepo.screen == "phrase") { langBack() }
}
private fun langBack() { LngRepo.unit = ""; LngRepo.screen = "list"; LngRepo.quiz = null }

@Composable
fun LangList(cur: JSONObject?) {
    val p = LocalPal.current
    GText(t("تعلّم اللغة", "Learn the language"), p.text, 23f, FontWeight.ExtraBold, Modifier.padding(bottom = 4.dp))
    if (cur == null) {
        GText(t("كلمات وجمل وتمارين قصيرة كل يوم، بالإيطالي والألماني.", "Short words, sentences and exercises every day, in Italian and German."), p.muted, 14f, modifier = Modifier.padding(bottom = 8.dp))
        Empty(t("المحتوى لسه بيتجهز، وهتلاقيه هنا قريب.", "The content is still being prepared and will be here soon."))
        return
    }
    GText(t("كلمات وجمل وتمارين قصيرة، وكل كلمة بتتسمع بصوت البلد.", "Short words, sentences and exercises, and every word can be heard out loud."), p.muted, 14f, modifier = Modifier.padding(bottom = 10.dp))
    val cs = LngRepo.courses()
    if (cs.size > 1) Chips(cs.map { LngRepo.name(it) }, LngRepo.name(cur)) { n ->
        cs.firstOrNull { LngRepo.name(it) == n }?.let { LngRepo.course = it.optString("code"); LngRepo.unit = ""; LngRepo.screen = "list"; LngRepo.quiz = null }
    }
    val tick = LngRepo.progressTick
    val (done, total, pct) = LngRepo.pct()
    GCard {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            GText(t("تقدمك", "Your progress"), p.text, 15f, FontWeight.Bold); GText("$pct%", p.primary, 15f, FontWeight.Bold)
        }
        Box(Modifier.padding(vertical = 8.dp).fillMaxWidth().height(8.dp).clip(RoundedCornerShape(99.dp)).background(p.soft)) {
            Box(Modifier.fillMaxWidth(pct / 100f).fillMaxHeight().background(p.primary))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) { GText("$done / $total", p.muted, 12f); GText(t("وحدة خلصتها", "units done"), p.muted, 12f) }
    }
    val prog = LngRepo.progress()
    LngRepo.levels(cur).forEach { l ->
        Row(Modifier.padding(top = 6.dp, bottom = 8.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Badge((l.optString("code").trim().ifEmpty { l.optString("id").trim() }).uppercase())
            val en = App.lang == "en" && l.optString("title_en").trim().isNotEmpty()
            GText(if (en) l.optString("title_en").trim() else l.optString("title_ar").trim().ifEmpty { l.optString("code") }, p.text, 15f, FontWeight.Bold)
        }
        val us = l.optJSONArray("units") ?: JSONArray()
        for (ui in 0 until us.length()) {
            val u = us.optJSONObject(ui) ?: continue
            val id = LngRepo.uid(u); val rec = prog.optJSONObject(id)
            val isDone = rec?.optBoolean("done") == true
            val exs = LngRepo.exercises(u).size
            val shape = RoundedCornerShape(14.dp)
            Row(Modifier.fillMaxWidth().padding(bottom = 8.dp).clip(shape).background(if (isDone) p.okBg else p.card).border(1.dp, if (isDone) p.okFg else p.cardBorder, shape)
                .clickable { LngRepo.unit = id; LngRepo.screen = "unit"; LngRepo.quiz = null }.padding(12.dp),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                val ico = u.optString("icon").trim()
                Column(Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        if (ico.isNotEmpty()) { val nm = LNG_ICONS[ico]; if (nm != null) GIcon(nm, p.primary, 18.dp) else GText(ico, p.text, 15f) }
                        GText("${ui + 1}. " + u.optString("title_ar").trim().ifEmpty { t("وحدة", "Unit") }, p.text, 14f, FontWeight.SemiBold, Modifier.weight(1f))
                    }
                    GText(wordCount(LngRepo.vocab(u).size), p.muted, 12f, modifier = Modifier.padding(top = 2.dp))
                }
                if (isDone) GText((rec?.optInt("score") ?: 0).toString() + "/" + (rec?.optInt("total") ?: exs), p.okFg, 13f, FontWeight.Bold) else Badge(qCount(exs))
            }
        }
    }
    Spacer(Modifier.height(6.dp))
    Btn(t("عبارات النجاة اليومية", "Everyday survival phrases") + " ›", false, { LngRepo.screen = "phrase" }, Modifier.fillMaxWidth(), small = false)
}

@Composable
fun LangUnit(c: JSONObject, found: LngRepo.Unit_) {
    val p = LocalPal.current
    val u = found.unit
    val speech = LngRepo.speech(c)
    val vocab = LngRepo.vocab(u); val sents = LngRepo.sentences(u); val exs = LngRepo.exercises(u)
    val uid = LngRepo.uid(u)
    val rec = LngRepo.progress().optJSONObject(uid)
    GText("‹ " + t("كل الوحدات", "All units"), p.primary, 13f, FontWeight.SemiBold, modifier = Modifier.clickable { langBack() })
    GText(u.optString("title_ar").trim().ifEmpty { t("وحدة", "Unit") }, p.text, 22f, FontWeight.ExtraBold, Modifier.padding(top = 12.dp, bottom = 6.dp))
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 10.dp)) {
        Badge(LngRepo.name(c)); Badge((found.level.optString("code").trim().ifEmpty { found.level.optString("id").trim() }).uppercase())
    }
    if (u.optString("goal_ar").trim().isNotEmpty()) GText(u.optString("goal_ar").trim(), p.muted, 14f, modifier = Modifier.padding(bottom = 10.dp))
    SvcCard(t("الكلمات", "Words")) {
        if (vocab.isEmpty()) GText("—", p.muted, 14f)
        vocab.forEachIndexed { i, v ->
            val k = "$uid:$i"; val on = LngRepo.flip[k] == true
            val shape = RoundedCornerShape(12.dp)
            Row(Modifier.fillMaxWidth().padding(bottom = 8.dp).clip(shape).background(p.soft).border(1.dp, p.border, shape).padding(start = 12.dp, end = 6.dp, top = 6.dp, bottom = 6.dp),
                verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f).clickable { LngRepo.flip[k] = !on }.padding(vertical = 4.dp)) {
                    GText(if (on) (v.ar.ifEmpty { v.target }) else v.target, p.text, 16f, FontWeight.Bold)
                    if (on && v.roman.isNotEmpty()) GText(v.roman, p.muted, 12f)
                }
                SpkBtn(v.target, speech)
            }
        }
        GText(t("دوس على الكارت تشوف المعنى، ودوس على 🔊 تسمع النطق.", "Tap a card for the meaning, tap the speaker to hear it."), p.muted, 12f)
    }
    if (sents.isNotEmpty()) SvcCard(t("جمل من الحياة", "Sentences")) {
        sents.forEach { s ->
            Row(Modifier.fillMaxWidth().padding(bottom = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    GText(s.target, p.text, 15f, FontWeight.SemiBold)
                    if (s.ar.isNotEmpty()) GText(s.ar, p.muted, 13f)
                }
                SpkBtn(s.target, speech)
            }
        }
    }
    SvcCard(t("تمرين", "Exercise")) { LangQuiz(uid, exs, rec) }
}

@Composable
fun LangQuiz(uid: String, exs: List<LngRepo.Ex>, rec: JSONObject?) {
    val p = LocalPal.current
    val q = LngRepo.quiz
    if (exs.isEmpty()) { Empty(t("الوحدة دي مفيهاش تمارين لسه.", "This unit has no exercises yet.")); return }
    if (q == null) {
        Btn(t("ابدأ التمرين", "Start the exercise") + " (${exs.size})", true, { LngRepo.quiz = LngRepo.Quiz(exs.size) }, Modifier.fillMaxWidth(), small = false)
        if (rec?.optBoolean("done") == true) GText(t("خلصت الوحدة دي قبل كده بنتيجة ", "You finished this unit before with ") + (rec.optInt("score")) + "/" + (rec.optInt("total")), p.muted, 12f, align = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 8.dp))
        return
    }
    if (q.done) {
        val pct = if (q.total > 0) Math.round(q.score * 100f / q.total) else 0
        GText(t("نتيجتك", "Your score"), p.text, 15f, FontWeight.Bold)
        GText("${q.score} / ${q.total}", p.primary, 28f, FontWeight.ExtraBold, Modifier.padding(vertical = 4.dp))
        GText(if (pct >= 80) t("ممتاز! الوحدة دي اتحفظت.", "Excellent, this unit is done.") else if (pct >= 50) t("كويس، جرّب تسمع الكلمات تاني وتعيد التمرين.", "Good. Listen to the words again and retry.") else t("محتاج مراجعة، اسمع الكلمات وبعدين جرّب تاني.", "Needs a review. Listen to the words then try again."), p.muted, 14f)
        Row(Modifier.padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Btn(t("أعد التمرين", "Retry"), false, { LngRepo.quiz = LngRepo.Quiz(exs.size) })
            Btn(t("رجوع للوحدات", "Back to units"), true, { langBack() })
        }
        return
    }
    val ex = exs.getOrNull(q.i) ?: exs[0]
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        GText(t("سؤال", "Question") + " ${q.i + 1} / ${q.total}", p.muted, 13f); GText("${q.score} ✓", p.muted, 13f)
    }
    GText(ex.q, p.text, 16f, FontWeight.Bold, Modifier.padding(vertical = 10.dp))
    ex.options.forEachIndexed { i, o ->
        val picked = q.picked
        val right = picked != null && i == ex.answer
        val wrong = picked != null && i == picked && i != ex.answer
        val shape = RoundedCornerShape(12.dp)
        Box(Modifier.fillMaxWidth().padding(bottom = 8.dp).clip(shape).background(if (right) p.okBg else if (wrong) p.warnBg else p.soft)
            .border(1.dp, if (right) p.okFg else if (wrong) p.danger else p.border, shape)
            .clickable(enabled = picked == null) { q.picked = i; if (i == ex.answer) q.score++ }.padding(12.dp)) {
            GText(o, p.text, 15f)
        }
    }
    if (q.picked != null) {
        GText((if (q.picked == ex.answer) t("صح", "Correct") else t("الإجابة الصح: ", "Correct answer: ") + ex.options[ex.answer]) + (if (ex.explain.isNotEmpty()) " — " + ex.explain else ""), p.text, 14f, modifier = Modifier.padding(vertical = 6.dp))
        Btn(if (q.i + 1 < q.total) t("التالي", "Next") else t("شوف النتيجة", "See your score"), true, {
            if (q.i + 1 < q.total) { q.i++; q.picked = null } else { q.done = true; LngRepo.setProgress(uid, true, q.score, q.total) }
        }, Modifier.fillMaxWidth(), small = false)
    }
}

@Composable
fun LangPhrases(c: JSONObject) {
    val p = LocalPal.current
    GText("‹ " + t("رجوع", "Back"), p.primary, 13f, FontWeight.SemiBold, modifier = Modifier.clickable { langBack() })
    GText(t("عبارات النجاة", "Survival phrases"), p.text, 22f, FontWeight.ExtraBold, Modifier.padding(top = 12.dp, bottom = 6.dp))
    val ccode = LngRepo.code(c)
    var src = c.optJSONArray("phrasebook") ?: JSONArray()
    if (src.length() == 0) src = LngRepo.data?.optJSONArray("phrasebook") ?: JSONArray()
    class Ph(val target: String, val ar: String, val pron: String, val cat: String, val lang: String)
    val list = (0 until src.length()).mapNotNull { src.optJSONObject(it) }.map { o ->
        Ph(listOf("t", "target", "text").map { o.optString(it).trim() }.firstOrNull { it.isNotEmpty() } ?: "",
            listOf("ar", "meaning_ar").map { o.optString(it).trim() }.firstOrNull { it.isNotEmpty() } ?: "",
            listOf("p", "roman").map { o.optString(it).trim() }.firstOrNull { it.isNotEmpty() } ?: "",
            o.optString("category_ar").trim(),
            listOf("lang", "code", "course").map { o.optString(it).trim() }.firstOrNull { it.isNotEmpty() }?.uppercase() ?: "")
    }.filter { it.target.isNotEmpty() && (it.lang.isEmpty() || it.lang == ccode) }
    if (list.isEmpty()) { Empty(t("العبارات لسه بتتجهز.", "The phrases are still being prepared.")); return }
    GText(t("عبارات بتفكّك في أول أسبوع، ودوس 🔊 تسمعها.", "Phrases that get you through the first week. Tap the speaker to hear them."), p.muted, 14f, modifier = Modifier.padding(bottom = 10.dp))
    val general = t("عام", "General")
    val cats = list.map { it.cat.ifEmpty { general } }.distinct()
    val speech = LngRepo.speech(c)
    cats.forEach { k ->
        SvcCard(k) {
            list.filter { it.cat.ifEmpty { general } == k }.forEach { ph ->
                Row(Modifier.fillMaxWidth().padding(bottom = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        GText(ph.target, p.text, 15f, FontWeight.SemiBold)
                        if (ph.ar.isNotEmpty()) GText(ph.ar, p.text, 13f)
                        if (ph.pron.isNotEmpty()) GText(ph.pron, p.muted, 12f)
                    }
                    SpkBtn(ph.target, speech)
                }
            }
        }
    }
}
