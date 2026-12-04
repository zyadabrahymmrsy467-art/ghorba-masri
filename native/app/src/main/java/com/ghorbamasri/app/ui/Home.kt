@file:OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
package com.ghorbamasri.app.ui

import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ghorbamasri.app.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext

object Feed {
    var jobs by mutableStateOf<List<Job>?>(null)
    var housing by mutableStateOf<List<Housing>?>(null)
    var jobsFailed by mutableStateOf(false)
    var housingFailed by mutableStateOf(false)
    var jobsFor = ""
    suspend fun load(country: String) {
        if (jobs == null || jobsFor != country) {
            val j = withContext(Dispatchers.IO) {
                val sh = Api.sharedJobs()
                if (sh == null) null else (sh + (Api.importedJobs(country, false, 0, 100) ?: emptyList())).sortedByDescending { it.createdAt }
            }
            if (j != null) { jobs = j; jobsFor = country; jobsFailed = false } else jobsFailed = true
        }
        if (housing == null) {
            val h = withContext(Dispatchers.IO) { Api.housing() }
            if (h != null) { housing = h; housingFailed = false } else housingFailed = true
        }
    }
}

fun timeAgo(ts: Long): String {
    if (ts <= 0) return ""
    val m = (System.currentTimeMillis() - ts) / 60000
    if (m < 1) return "الآن"
    if (m < 60) return "منذ $m دقيقة"
    val h = m / 60; if (h < 24) return "منذ $h ساعة"
    val d = h / 24; if (d < 30) return "منذ $d يوم"
    val f = java.text.SimpleDateFormat("d MMM yyyy", java.util.Locale(if (App.lang == "en") "en" else "ar", "EG"))
    return f.format(java.util.Date(ts))
}

fun suggestedJobs(p: Profile, pool: List<Job>): List<Job> {
    var list = pool.filter { it.country == p.country || (p.city.isNotEmpty() && it.city == p.city) }
    if (list.size < 2) list = pool.take(4)
    if (p.jobField.isNotEmpty() && p.jobField != "غير محدد") list = list.sortedByDescending { if (it.field == p.jobField) 1 else 0 }
    return list.take(4)
}
fun suggestedHousing(p: Profile, pool: List<Housing>): List<Housing> {
    var list = pool.filter { it.country == p.country || (p.city.isNotEmpty() && it.city == p.city) }
    if (list.size < 2) list = pool.take(4)
    return list.take(4)
}


@Composable
fun JobCardBrief(j: Job, onSoon: () -> Unit) {
    val ctx = LocalContext.current
    GCard {
        GText(j.title, LocalPal.current.text, 16f, FontWeight.Bold, lineHeight = 22f)
        Spacer(Modifier.height(6.dp))
        
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Meta("pin", t(j.country) + (if (j.city.isNotEmpty()) " - " + t(j.city) else ""))
            Meta("coins", t(j.salary.ifEmpty { "غير محدد" }))
        }
        if (!j.imported) {
            
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) { Meta("clock", t(j.hours.ifEmpty { "غير محدد" })); Meta("tag", t(j.field.ifEmpty { "غير محدد" })) }
        }
        Spacer(Modifier.height(2.dp))
        if (j.imported) {
            
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) { Meta("briefcase", j.company.ifEmpty { t("شركة غير مذكورة") }); GText(t(timeAgo(j.createdAt)), LocalPal.current.muted, 13f) }
            Spacer(Modifier.height(4.dp))
            
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) { Badge(t("مستورد من ") + j.source, "remote"); if (j.remote) Badge(t("عن بعد")) }
        } else if (j.shared) {
            
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) { Meta("user", j.author); GText(t(timeAgo(j.createdAt)), LocalPal.current.muted, 13f) }
            Spacer(Modifier.height(4.dp)); Badge(t("نشره مستخدم"), "verified")
        }
        Spacer(Modifier.height(8.dp))
        
        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Btn(t("التفاصيل"), true, onSoon, icon = "eye")
            if (j.imported) Btn(t("الإعلان الأصلي"), false, { try { ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(j.url))) } catch (e: Exception) {} })
            else Btn(t("أنا مهتم"), false, onSoon, icon = "thumb")
            Btn(t("حفظ"), false, onSoon, icon = "bookmark")
            Btn(t("سجّلت تقديمي"), false, onSoon)
        }
    }
}

@Composable
fun HousingCardBrief(h: Housing, onSoon: () -> Unit) {
    val p = LocalPal.current
    GCard {
        if (h.photos.isNotEmpty()) { RemoteImage(Api.photoUrl(h.photos[0]), Modifier.fillMaxWidth().height(150.dp).clip(RoundedCornerShape(12.dp))); Spacer(Modifier.height(8.dp)) }
        GText(h.title, p.text, 16f, FontWeight.Bold, lineHeight = 22f)
        Spacer(Modifier.height(6.dp))
        
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Meta("pin", t(h.country) + " - " + t(h.city)); Meta("coins", t(h.price.ifEmpty { "غير محدد" }))
        }
        val facts = ArrayList<String>()
        if (h.rooms != null) facts.add(if (h.rooms == 0) t("استوديو", "Studio") else h.rooms.toString() + " " + t("غرف", "rooms"))
        if (h.sizeM2 != null && h.sizeM2 > 0) facts.add(h.sizeM2.toString() + " " + t("م²", "m²"))
        if (h.furnished == "yes") facts.add(t("مفروش", "Furnished")) else if (h.furnished == "no") facts.add(t("غير مفروش", "Unfurnished"))
        
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Meta("home", t(h.kind)); facts.forEach { GText(it, p.muted, 13f) }
            if (h.availableFrom.isNotEmpty()) GText(t("متاح من ", "Available ") + h.availableFrom, p.muted, 13f)
        }
        Spacer(Modifier.height(2.dp))
        
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Meta("user", if (h.byTeam) t("فريق التطبيق", "App team") else h.author); GText(t(timeAgo(h.createdAt)), p.muted, 13f)
        }
        Spacer(Modifier.height(8.dp))
        
        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Btn(t("التفاصيل"), true, onSoon, icon = "eye"); Btn(t("أنا مهتم"), false, onSoon, icon = "thumb"); Btn(t("حفظ"), false, onSoon, icon = "bookmark")
        }
    }
}

@Composable
fun RemoteImage(url: String, modifier: Modifier) {
    var bmp by remember(url) { mutableStateOf<android.graphics.Bitmap?>(null) }
    LaunchedEffect(url) { bmp = withContext(Dispatchers.IO) { Api.bitmap(url) } }
    val p = LocalPal.current
    val b = bmp
    if (b != null) Image(b.asImageBitmap(), null, modifier, contentScale = ContentScale.Crop) else Box(modifier.background(p.soft))
}

@Composable
fun HomeScreen(profile: Profile, go: (String) -> Unit, onSoon: () -> Unit, scroll: Int = 0) {
    val p = LocalPal.current
    LaunchedEffect(profile.country) { Feed.load(profile.country) }
    val ar = App.lang == "ar"
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp).padding(bottom = 6.dp)) {
        // hero
        val heroShape = RoundedCornerShape(16.dp)
        Column(Modifier.fillMaxWidth().padding(bottom = 14.dp).shadow(8.dp, heroShape, ambientColor = p.primary, spotColor = p.primary).clip(heroShape)
            .background(Brush.linearGradient(p.hero)).padding(18.dp)) {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    GText(t("أهلاً ") + profile.name, Color.White, 23f, FontWeight.ExtraBold, lineHeight = 30f)
                    Spacer(Modifier.height(4.dp))
                    GText(t(profile.country) + " — " + t(profile.city) + (if (profile.homeGovernorate.isNotEmpty()) " | " + t("الأصل: ") + t(profile.homeGovernorate) else ""),
                        Color.White.copy(alpha = .85f), 14f)
                }
                Box(Modifier.size(48.dp).clip(RoundedCornerShape(15.dp)).background(Color.White.copy(alpha = .2f)).border(1.dp, Color.White.copy(alpha = .25f), RoundedCornerShape(15.dp)), contentAlignment = Alignment.Center) {
                    GText((profile.name.trim().firstOrNull()?.toString() ?: "غ").uppercase(), Color.White, 22f, FontWeight.ExtraBold)
                }
            }
            Spacer(Modifier.height(12.dp))
            Box(Modifier.clip(RoundedCornerShape(12.dp)).background(Color.White.copy(alpha = .2f)).clickable { go("profile") }.heightIn(min = 36.dp).padding(horizontal = 12.dp), contentAlignment = Alignment.Center) {
                GText(t("تغيير الموقع أو البيانات"), Color.White, 13f, FontWeight.Bold)
            }
        }
        AuthBanner()
        PrayerMini(profile, go)
        // search
        var q by remember { mutableStateOf("") }
        val sShape = RoundedCornerShape(12.dp)
        Row(Modifier.fillMaxWidth().padding(bottom = 14.dp).shadow(2.dp, sShape).clip(sShape).background(p.card).padding(4.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.weight(1f).padding(horizontal = 12.dp, vertical = 12.dp)) {
                if (q.isEmpty()) GText(t("ابحث في الوظائف والسكن والأخبار والمجتمع…"), p.muted, 15f, maxLines = 1)
                BasicTextField(q, { q = it }, Modifier.fillMaxWidth(), singleLine = true, textStyle = TextStyle(color = p.text, fontSize = 15.sp),
                    cursorBrush = SolidColor(p.primary), keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search), keyboardActions = KeyboardActions(onSearch = { onSoon() }))
            }
            Row(Modifier.height(44.dp).clip(RoundedCornerShape(10.dp)).background(p.primary).clickable { onSoon() }.padding(horizontal = 16.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                GIcon("advsearch", Color.White, 16.dp); GText(t("بحث"), Color.White, 15f, FontWeight.SemiBold)
            }
        }
        // shortcuts
        val sc = listOf(Triple("map", "الخريطة", "map"), Triple("jobs", "الوظائف", "jobs"), Triple("housing", "السكن", "housing"),
            Triple("news", "أخبار بلدي", "news"), Triple("services", "الخدمات", "guides"), Triple("cities", "المجتمع", "community"))
        Column(Modifier.padding(bottom = 6.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            sc.chunked(3).forEach { row ->
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    row.forEach { (v, label, icon) ->
                        val s = RoundedCornerShape(14.dp)
                        Column(Modifier.weight(1f).shadow(2.dp, s).clip(s).background(p.card).border(1.dp, p.border, s).clickable { go(v) }.padding(vertical = 14.dp, horizontal = 6.dp),
                            horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            GIcon(icon, p.primary, 26.dp); GText(t(label), p.text, 13f, FontWeight.SemiBold, align = TextAlign.Center)
                        }
                    }
                }
            }
        }
        val jobs = Feed.jobs?.let { suggestedJobs(profile, it) }
        val hs = Feed.housing?.let { suggestedHousing(profile, it) }
        val jobsBlock: @Composable () -> Unit = {
            SectionHeader(t(if (profile.lookingForJob) "وظائف مقترحة لك" else "وظائف"), t("عرض الكل")) { go("jobs") }
            if (jobs == null) Empty(t(if (Feed.jobsFailed) "تعذّر تحميل الوظائف. تأكد من الإنترنت." else "جارٍ تحميل الإعلانات المشتركة..."))
            else if (jobs.isEmpty()) Empty(t("لا توجد وظائف مقترحة حاليًا. استعرض قسم الوظائف.")) else jobs.forEach { JobCardBrief(it, onSoon) }
        }
        val housingBlock: @Composable () -> Unit = {
            SectionHeader(t(if (profile.lookingForHousing) "سكن مقترح لك" else "سكن"), t("عرض الكل")) { go("housing") }
            if (hs == null) Empty(t(if (Feed.housingFailed) "تعذّر تحميل السكن. تأكد من الإنترنت." else "جارٍ تحميل الإعلانات المشتركة..."))
            else if (hs.isEmpty()) Empty(t("لا يوجد سكن مقترح حاليًا. استعرض قسم السكن.")) else hs.forEach { HousingCardBrief(it, onSoon) }
        }
        if (profile.lookingForHousing && !profile.lookingForJob) { housingBlock(); jobsBlock() } else { jobsBlock(); housingBlock() }
        SectionHeader(t("أخبار بلدي"), t("عرض الكل")) { go("news") }
        Empty(t("لا توجد أخبار لمنطقتك حاليًا."))
    }
}

@Composable
fun PrayerMini(profile: Profile, go: (String) -> Unit) {
    val p = LocalPal.current
    val city = remember(profile) { Prayer.cityFor(profile) } ?: return
    var now by remember { mutableStateOf(System.currentTimeMillis()) }
    LaunchedEffect(Unit) { while (true) { now = System.currentTimeMillis(); delay(1000) } }
    val np = remember(city, now / 30000) { Prayer.next(city, now) }
    val s = RoundedCornerShape(16.dp)
    Row(Modifier.fillMaxWidth().padding(bottom = 12.dp).shadow(2.dp, s).clip(s).background(p.card).border(1.dp, p.border, s).clickable { go("prayer") }.padding(horizontal = 16.dp, vertical = 14.dp),
        horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
        Column {
            GText(t("الصلاة القادمة في ") + t(city.name), p.muted, 12f)
            GText(Prayer.name(np.key) + " " + t(Prayer.fmt12(np.at, city.tz)), p.text, 15f, FontWeight.Bold)
        }
        GText(Prayer.countdown(np.at - now), p.text, 18f, FontWeight.ExtraBold, align = TextAlign.Start)
    }
}

/** Sign-in banner for signed-out visitors, same as the web app's home banner (hidden for 7 days after "later"). */
@Composable
fun AuthBanner() {
    val p = LocalPal.current
    var hidden by remember { mutableStateOf(false) }
    if (Sb.session != null || hidden) return
    if (App.sp.getLong("gm_authbanner", 0L) > System.currentTimeMillis()) return
    GCard {
        GText(t("سجّل دخولك عشان بياناتك ومقابلاتك تتحفظ وتوصلك تنبيهات", "Sign in to keep your data and get alerts"), p.text, 14f, FontWeight.Bold)
        FlowRow(Modifier.fillMaxWidth().padding(top = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Btn(t("المتابعة بحساب جوجل", "Continue with Google"), true, { googleSignIn() })
            Btn(t("بالبريد", "Email"), false, { showAuth("login") })
            Btn(t("لاحقًا", "Later"), false, {
                App.sp.edit().putLong("gm_authbanner", System.currentTimeMillis() + 7L * 86400000L).apply(); hidden = true
            })
        }
    }
}
