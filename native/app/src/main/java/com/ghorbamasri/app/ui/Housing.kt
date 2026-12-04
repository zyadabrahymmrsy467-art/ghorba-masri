@file:OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)

package com.ghorbamasri.app.ui

import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.ghorbamasri.app.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject

val CURRENCIES = listOf("ريال", "درهم", "جنيه", "يورو", "ليرة", "دينار", "دولار")
fun priceCurrency(str: String): String { for (c in CURRENCIES) if (str.contains(c)) return c; return "" }
fun defaultCurrency(): String {
    val cc = App.data.optJSONObject("COUNTRY_CURRENCY")
    val c = App.profile?.country ?: ""
    return cc?.optString(c)?.ifEmpty { null } ?: "ريال"
}

/** Filter state, mirroring the web app's state.housingFilter. */
object HousingFilter {
    var q by mutableStateOf("")
    var country by mutableStateOf("")
    var city by mutableStateOf("")
    var kind by mutableStateOf("")
    var maxPrice by mutableStateOf("")
    var currency by mutableStateOf("")
    fun reset() { q = ""; country = ""; city = ""; kind = ""; maxPrice = ""; currency = "" }
    val active get() = q.isNotEmpty() || country.isNotEmpty() || city.isNotEmpty() || kind.isNotEmpty() || maxPrice.isNotEmpty()
}

fun houseFacts(h: Housing): List<String> {
    val a = ArrayList<String>()
    if (h.rooms != null) a.add(if (h.rooms == 0) t("استوديو", "Studio") else "" + h.rooms + " " + t("غرف", "rooms"))
    if (h.sizeM2 != null && h.sizeM2 > 0) a.add("" + h.sizeM2 + " " + t("م²", "m²"))
    if (h.furnished == "yes") a.add(t("مفروش", "Furnished")) else if (h.furnished == "no") a.add(t("غير مفروش", "Unfurnished"))
    return a
}

fun gmPhoneNorm(v: String): String {
    var s = v.replace(Regex("[\\s\\-().‎‏]"), "").replace(Regex("[٠-٩]")) { ('0' + (it.value[0] - '٠')).toString() }
    if (s.startsWith("00")) s = "+" + s.substring(2)
    return s
}

fun List<Housing>.filteredH(): List<Housing> = filter { h ->
    if (HousingFilter.q.isNotEmpty()) {
        val q = HousingFilter.q.lowercase()
        val hay = (h.title + " " + h.country + " " + h.city + " " + h.kind + " " + h.description).lowercase()
        if (!hay.contains(q)) return@filter false
    }
    if (HousingFilter.country.isNotEmpty() && h.country != HousingFilter.country) return@filter false
    if (HousingFilter.city.isNotEmpty() && !h.city.contains(HousingFilter.city)) return@filter false
    if (HousingFilter.kind.isNotEmpty() && h.kind != HousingFilter.kind) return@filter false
    if (HousingFilter.maxPrice.isNotEmpty()) {
        val cur = HousingFilter.currency.ifEmpty { defaultCurrency() }
        val num = h.price.replace(Regex("[^0-9.]"), "").toFloatOrNull()
        if (num == null) return@filter false
        val hc = priceCurrency(h.price)
        if (hc.isNotEmpty() && hc != cur) return@filter false
        if (num > (HousingFilter.maxPrice.toFloatOrNull() ?: Float.MAX_VALUE)) return@filter false
    }
    true
}

@Composable
fun HousingScreen(go: (String) -> Unit, initScroll: Int = 0, preview: Boolean = false) {
    val p = LocalPal.current
    val scope = rememberCoroutineScope()
    if (!preview) LaunchedEffect(Unit) { HousingRepo.ensure(scope) }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(initScroll)).padding(16.dp)) {
        GText(t("السكن"), p.text, 23f, FontWeight.ExtraBold, Modifier.padding(bottom = 8.dp))
        Banner(
            if (HousingRepo.failed && HousingRepo.items.isEmpty()) t("تعذّر الاتصال بالخادم المشترك. لا توجد إعلانات لعرضها الآن، وأي إعلان تضيفه سيبقى على جهازك فقط حتى يعود الاتصال.")
            else if (HousingRepo.failed) t("لا يوجد اتصال الآن. تعرض آخر نسخة محفوظة على جهازك، والنشر غير متاح حتى يعود الاتصال.")
            else t("إعلانات مشتركة: ما تنشره بعد تسجيل الدخول يراه كل مستخدمي التطبيق مع اسمك الظاهر. لا تتم مراجعة الإعلانات قبل ظهورها، والإعلان الذي يبلّغ عنه 3 أشخاص يختفي. ")
        )
        if (!HousingRepo.failed) GText(t("ملاحظة الخصوصية"), p.primary, 12f, FontWeight.SemiBold, modifier = Modifier.padding(bottom = 12.dp).clickable { Ui.show { PrivacyNote() } })
        AuthBar(go)
        HousingFilterCard()
        val list = HousingRepo.items.filteredH()
        SectionHeader(t("النتائج (") + list.size + ")", null)
        when {
            HousingRepo.items.isEmpty() && HousingRepo.loading -> Empty(t("جارٍ تحميل الإعلانات المشتركة..."))
            list.isEmpty() -> Empty(if (HousingFilter.active) t("لا يوجد سكن مطابق.") else t("لا توجد إعلانات سكن مشتركة بعد. كن أول من ينشر."))
            else -> list.forEach { h -> HousingCard(h) }
        }
        HousingSources(preview)
        Spacer(Modifier.height(16.dp))
    }
}

@Composable
fun HousingFilterCard() {
    val p = LocalPal.current
    var q by remember { mutableStateOf(HousingFilter.q) }
    var country by remember { mutableStateOf(HousingFilter.country) }
    var city by remember { mutableStateOf(HousingFilter.city) }
    var kind by remember { mutableStateOf(HousingFilter.kind) }
    var maxPrice by remember { mutableStateOf(HousingFilter.maxPrice) }
    var currency by remember { mutableStateOf(HousingFilter.currency.ifEmpty { defaultCurrency() }) }
    var open by remember { mutableStateOf(HousingFilter.active) }
    GCard {
        Row(Modifier.fillMaxWidth().clickable { open = !open }.padding(bottom = if (open) 10.dp else 0.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            GText(t("تصفية وبحث (الدولة، المدينة، النوع، السعر)", "Filter and search (country, city, type, price)"), p.text, 15f, FontWeight.Bold)
            GText(if (open) "▴" else "▾", p.muted, 14f)
        }
        if (open) {
        Field(t("بحث")) { TextBox(q, { q = it }, hint = t("كلمة بحث")) }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Box(Modifier.weight(1f)) { Field(t("الدولة")) { TextBox(country, { country = it }, hint = t("أي دولة")) } }
            Box(Modifier.weight(1f)) { Field(t("المدينة")) { TextBox(city, { city = it }, hint = t("أي مدينة")) } }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Box(Modifier.weight(1f)) { Field(t("نوع السكن")) { GSelect(kind, listOf("") + App.strings("HOUSING_KINDS"), { kind = it }, { if (it.isEmpty()) t("الكل") else t(it) }) } }
            Box(Modifier.weight(1f)) { Field(t("الحد الأقصى للسعر")) { TextBox(maxPrice, { maxPrice = it.filter { c -> c.isDigit() || c == '.' } }, keyboard = androidx.compose.ui.text.input.KeyboardType.Number, ltr = true, hint = t("مثال: 2000")) } }
            Box(Modifier.weight(0.7f)) { Field(t("العملة")) { GSelect(currency, CURRENCIES, { currency = it }, { t(it) }) } }
        }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Btn(t("تطبيق"), true, {
                HousingFilter.q = q; HousingFilter.country = country; HousingFilter.city = city
                HousingFilter.kind = kind; HousingFilter.maxPrice = maxPrice; HousingFilter.currency = currency
            })
            Btn(t("إعادة تعيين"), false, { q = ""; country = ""; city = ""; kind = ""; maxPrice = ""; currency = defaultCurrency(); HousingFilter.reset() })
            Btn(t("إضافة إعلان"), false, { Ui.show { AddHousingForm() } })
        }
    }
    }
}

/** First-photo thumbnail with async load (photos live in Supabase storage). */
@Composable
fun HousingPhoto(path: String, height: Int = 170) {
    val p = LocalPal.current
    var bmp by remember(path) { mutableStateOf<Bitmap?>(null) }
    LaunchedEffect(path) { bmp = withContext(Dispatchers.IO) { Api.bitmap(Api.photoUrl(path)) } }
    val shape = RoundedCornerShape(12.dp)
    Box(Modifier.fillMaxWidth().height(height.dp).padding(bottom = 10.dp).clip(shape).background(p.soft)) {
        bmp?.let { Image(it.asImageBitmap(), null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop) }
    }
}

@Composable
fun ContactButtons(h: Housing) {
    val p = LocalPal.current
    val s = Sb.session
    if (h.phone.isEmpty() || s == null) {
        if (s == null && !h.byTeam) GText(t("سجّل الدخول لتشوف رقم التواصل لو الناشر ضافه.", "Sign in to see the contact number if the poster added one."), p.muted, 12f, modifier = Modifier.padding(top = 4.dp))
        return
    }
    Row(Modifier.padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
        Btn(t("اتصال", "Call"), true, {
            try { App.appCtx.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + h.phone)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) {}
        })
        Btn("WhatsApp", false, { openUrl("https://wa.me/" + h.phone.removePrefix("+")) })
        GText(h.phone, p.muted, 12f)
    }
}

@Composable
fun HousingCard(h: Housing) {
    val p = LocalPal.current
    GCard {
        if (h.photos.isNotEmpty()) HousingPhoto(h.photos[0])
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            GText(h.title, p.text, 16f, FontWeight.Bold, Modifier.weight(1f))
            Badge(t("من الخادم"), "remote")
        }
        Spacer(Modifier.height(6.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            Meta("pin", h.country + " - " + h.city)
            Meta("coins", h.price.ifEmpty { t("غير محدد") })
        }
        Spacer(Modifier.height(4.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Meta("home", h.kind)
            houseFacts(h).forEach { GText(it, p.muted, 13f) }
            if (h.availableFrom.isNotEmpty()) GText(t("متاح من ", "Available ") + h.availableFrom, p.muted, 13f)
            if (h.lat != null && h.lon != null) GText(t("موقع دقيق على الخريطة", "Exact map pin"), p.muted, 13f)
        }
        Spacer(Modifier.height(4.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            Meta("user", if (h.byTeam) t("فريق التطبيق", "App team") else h.author)
            GText(t(timeAgo(h.createdAt)), p.muted, 13f)
        }
        ContactButtons(h)
        Spacer(Modifier.height(8.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Btn(t("التفاصيل"), true, { Ui.show { HousingDetail(h) } })
            Btn(t("أنا مهتم"), false, { Ui.show { InterestForm("housing", h.id) } })
            Btn(if (Store.isSaved("housing", h.id)) t("إلغاء الحفظ") else t("حفظ"), false, {
                val now = Store.toggle("housing", h.id); Ui.toast(if (now) "تم الحفظ" else "تم إلغاء الحفظ")
            })
        }
    }
}

@Composable
fun HousingDetail(h: Housing) {
    val p = LocalPal.current
    ModalTitle(h.title)
    h.photos.forEach { HousingPhoto(it, 200) }
    DetailRow(t("المكان:"), h.country + " — " + h.city + (if (h.area.isNotEmpty()) " — " + h.area else ""))
    DetailRow(t("النوع:"), h.kind)
    DetailRow(t("السعر:"), h.price.ifEmpty { t("غير محدد") })
    val facts = houseFacts(h)
    if (facts.isNotEmpty()) DetailRow(t("التفاصيل", "Details") + ":", facts.joinToString(" | "))
    if (h.availableFrom.isNotEmpty()) DetailRow(t("متاح من", "Available from") + ":", h.availableFrom)
    if (h.lat != null && h.lon != null) {
        GText(t("عرض الموقع على الخريطة ↗", "View location on the map ↗"), p.primary, 13f, FontWeight.SemiBold,
            modifier = Modifier.padding(bottom = 8.dp).clickable { openUrl("https://www.openstreetmap.org/?mlat=" + h.lat + "&mlon=" + h.lon + "#map=17/" + h.lat + "/" + h.lon) })
    }
    DetailRow(t("الوصف:"), h.description)
    DetailRow(t("التواصل:"), h.contact)
    ContactButtons(h)
    DetailRow(t("الناشر:"), (if (h.byTeam) t("فريق التطبيق", "App team") else h.author) + " — " + t(timeAgo(h.createdAt)))
    DetailRow(t("المصدر:"), if (h.byTeam) t("فريق التطبيق (إعلان مضاف من الإدارة)", "App team (listing added by the admin)") else t("مستخدم"))
    FlowButtons {
        Btn(t("أنا مهتم"), true, { Ui.show { InterestForm("housing", h.id) } }, small = false)
        Btn(if (Store.isSaved("housing", h.id)) t("إلغاء الحفظ") else t("حفظ"), false, {
            val now = Store.toggle("housing", h.id); Ui.toast(if (now) "تم الحفظ" else "تم إلغاء الحفظ"); Ui.close()
        }, small = false)
        if (h.mine) Btn(t("حذف إعلاني"), false, { Ui.show { ConfirmDeleteHousing(h) } }, small = false)
        else Btn(t("إبلاغ"), false, { Ui.show { ReportForm("housing", h.id, true) } }, small = false)
        Btn(t("إغلاق"), false, { Ui.close() }, small = false)
    }
}

@Composable
fun ConfirmDeleteHousing(h: Housing) {
    ModalTitle(t("حذف هذا الإعلان للجميع؟"))
    FlowButtons {
        Btn(t("حذف"), true, {
            shWrite("/rest/v1/housing?id=eq." + java.net.URLEncoder.encode(h.id, "UTF-8"), "DELETE", null) { r ->
                if (r == null) return@shWrite
                if (!r.ok) { Ui.toast(Sb.err(r)); return@shWrite }
                if (h.photos.isNotEmpty()) {
                    kotlinx.coroutines.CoroutineScope(Dispatchers.Main).launch {
                        val t2 = withContext(Dispatchers.IO) { Sb.token() }
                        if (t2 != null) withContext(Dispatchers.IO) { Api.removePhotos(h.photos, t2) }
                    }
                }
                Ui.close(); Ui.toast("تم حذف إعلانك")
                HousingRepo.refresh(kotlinx.coroutines.CoroutineScope(Dispatchers.Main))
            }
        }, small = false)
        Btn(t("إلغاء"), false, { Ui.close() }, small = false)
    }
}

/** Picked photo, kept as resized bytes like the web app's GM_PH blobs. */
class PhotoPick(val bytes: ByteArray, val mime: String, val thumb: Bitmap)

@Composable
fun AddHousingForm(byTeam: Boolean = false) {
    val p = LocalPal.current
    val s = Sb.session
    var title by remember { mutableStateOf("") }
    var country by remember { mutableStateOf(App.profile?.country ?: "") }
    var city by remember { mutableStateOf(App.profile?.city ?: "") }
    var kind by remember { mutableStateOf(App.strings("HOUSING_KINDS")[0]) }
    var price by remember { mutableStateOf("") }
    var rooms by remember { mutableStateOf("") }
    var sizeM2 by remember { mutableStateOf("") }
    var availableFrom by remember { mutableStateOf("") }
    var furnished by remember { mutableStateOf("") }
    var desc by remember { mutableStateOf("") }
    var contact by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    val picks = remember { mutableStateListOf<PhotoPick>() }
    val scope = rememberCoroutineScope()
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.GetMultipleContents()) { uris: List<Uri> ->
        scope.launch {
            for (u in uris.take(3 - picks.size)) {
                val pk = withContext(Dispatchers.IO) { resizePicked(u) }
                if (pk != null) picks.add(pk)
            }
        }
    }
    ModalTitle(if (byTeam) t("إضافة إعلان سكن (فريق التطبيق)", "Add housing (app team)") else t("إضافة إعلان سكن"))
    if (byTeam) Banner(t("سيُنشر الإعلان باسم فريق التطبيق. استخدمه فقط لإعلان حقيقي وصلك من صاحبه.", "This listing is published under the app team. Use it only for a real listing a person sent you."))
    Banner(
        if (HousingRepo.items.isNotEmpty() || HousingRepo.loadedAt > 0) {
            if (s != null) t("سيظهر إعلانك لكل مستخدمي التطبيق مع اسمك الظاهر (") + s.name + t("). لا تكتب بيانات حساسة، ويمكنك حذف إعلانك في أي وقت.")
            else t("تحتاج تسجيل الدخول لنشر إعلانك لكل المستخدمين.")
        } else t("لا يوجد اتصال بالخادم المشترك. سيُحفظ إعلانك على جهازك فقط ولن يراه أحد غيرك.")
    )
    Field(t("العنوان *")) { TextBox(title, { title = it.take(80) }) }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Box(Modifier.weight(1f)) { Field(t("الدولة *")) { TextBox(country, { country = it }) } }
        Box(Modifier.weight(1f)) { Field(t("المدينة *")) { TextBox(city, { city = it.take(60) }) } }
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Box(Modifier.weight(1f)) { Field(t("النوع")) { GSelect(kind, App.strings("HOUSING_KINDS"), { kind = it }, { t(it) }) } }
        Box(Modifier.weight(1f)) { Field(t("السعر")) { TextBox(price, { price = it.take(80) }) } }
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Box(Modifier.weight(1f)) { Field(t("عدد الغرف (0 = استوديو)", "Rooms (0 = studio)")) { TextBox(rooms, { rooms = it.filter { c -> c.isDigit() } }, keyboard = androidx.compose.ui.text.input.KeyboardType.Number, ltr = true) } }
        Box(Modifier.weight(1f)) { Field(t("المساحة (م²)", "Size (m²)")) { TextBox(sizeM2, { sizeM2 = it.filter { c -> c.isDigit() } }, keyboard = androidx.compose.ui.text.input.KeyboardType.Number, ltr = true) } }
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Box(Modifier.weight(1f)) { Field(t("متاح من", "Available from")) { TextBox(availableFrom, { availableFrom = it.take(20) }, ltr = true, hint = "YYYY-MM-DD") } }
        Box(Modifier.weight(1f)) {
            Field(t("الفرش", "Furnishing")) {
                GSelect(furnished, listOf("", "yes", "no"), { furnished = it }, {
                    when (it) { "yes" -> t("مفروش", "Furnished"); "no" -> t("غير مفروش", "Unfurnished"); else -> t("غير محدد", "Not specified") }
                })
            }
        }
    }
    Field(t("الوصف")) { TextBox(desc, { desc = it.take(600) }) }
    Field(t("التواصل *")) { TextBox(contact, { contact = it.take(120) }) }
    Field(t("رقم موبايل / واتساب (اختياري)", "Mobile / WhatsApp number (optional)")) { TextBox(phone, { phone = it.take(20) }, keyboard = androidx.compose.ui.text.input.KeyboardType.Phone, ltr = true, hint = "+39 333 1234567") }
    GText(t("لو كتبت رقم، هيظهر لأي عضو مسجّل دخول في التطبيق مع أزرار اتصال وواتساب، وتقدر تمسح الإعلان في أي وقت. اكتبه بالصيغة الدولية (+ ثم كود الدولة). متكتبش رقم حد غيرك من غير إذنه.",
        "If you add a number, it is shown to every signed-in member with Call and WhatsApp buttons, and you can delete the ad any time. Use the international format (+ and country code). Never add someone else's number without their permission."),
        p.muted, 12f, modifier = Modifier.padding(bottom = 10.dp))
    GText(t("صور (اختياري، حتى 3)", "Photos (optional, up to 3)"), p.text, 13f, FontWeight.Bold)
    GText(t("الصور بتظهر لكل مستخدمي التطبيق. ماتصوّرش وشوش ولا لوحات سيارات ولا رقم الشقة أو عنوانك بالتفصيل. الصورة بتتصغّر وبتتحفظ بدون بيانات الموقع.",
        "Photos are visible to all app users. Do not show faces, car plates, door numbers or your exact address. Photos are shrunk and saved without location data."),
        p.muted, 12f, modifier = Modifier.padding(top = 4.dp, bottom = 8.dp))
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        picks.forEachIndexed { i, pk ->
            Box(Modifier.size(64.dp).clip(RoundedCornerShape(10.dp)).clickable { picks.removeAt(i) }) {
                Image(pk.thumb.asImageBitmap(), null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
            }
        }
        if (picks.size < 3) {
            Box(Modifier.size(64.dp).clip(RoundedCornerShape(10.dp)).background(p.soft).border(1.dp, p.border, RoundedCornerShape(10.dp)).clickable { picker.launch("image/*") }, contentAlignment = Alignment.Center) {
                GIcon("plus", p.muted, 22.dp)
            }
        }
    }
    Spacer(Modifier.height(8.dp))
    FlowButtons {
        Btn(if (busy) t("جارٍ النشر...") else t("نشر"), true, {
            if (busy) return@Btn
            if (title.trim().length < 2 || country.trim().isEmpty() || city.trim().isEmpty()) { Ui.toast("أكمل الحقول المطلوبة"); return@Btn }
            if (contact.trim().length < 2) { Ui.toast("العنوان أو بيانات التواصل قصيرة جدًا"); return@Btn }
            var phoneV: String? = null
            if (phone.trim().isNotEmpty()) {
                val n = gmPhoneNorm(phone.trim())
                if (!Regex("^\\+[0-9]{7,15}$").matches(n)) { Ui.toast("اكتب الرقم بالصيغة الدولية، مثال +393331234567", "Write the number in international format, for example +393331234567"); return@Btn }
                phoneV = n
            }
            busy = true
            scope.launch {
                val t2 = withContext(Dispatchers.IO) { Sb.token() }
                val uid = Sb.session?.userId
                if (t2 == null || uid == null) { busy = false; showAuth("login"); Ui.toast("سجّل الدخول أولًا"); return@launch }
                val paths = ArrayList<String>()
                for (pk in picks) {
                    val up = withContext(Dispatchers.IO) { Api.uploadPhoto(pk.bytes, pk.mime, t2, uid) }
                    if (up == null) {
                        withContext(Dispatchers.IO) { Api.removePhotos(paths, t2) }
                        busy = false; Ui.toast("تعذّر رفع الصور. جرّب تاني أو انشر بدون صور.", "Could not upload the photos. Try again or post without photos."); return@launch
                    }
                    paths.add(up)
                }
                val body = JSONObject().put("title", title.trim()).put("country", country.trim()).put("city", city.trim()).put("area", "")
                    .put("kind", kind).put("price", price.trim()).put("description", desc.trim()).put("contact", contact.trim())
                    .put("phone", phoneV ?: JSONObject.NULL).put("by_team", byTeam)
                    .put("photos", if (paths.isEmpty()) JSONObject.NULL else org.json.JSONArray(paths))
                    .put("rooms", rooms.toIntOrNull()?.coerceIn(0, 20) ?: JSONObject.NULL)
                    .put("size_m2", sizeM2.toIntOrNull()?.takeIf { it in 5..3000 } ?: JSONObject.NULL)
                    .put("available_from", if (availableFrom.trim().isEmpty()) JSONObject.NULL else availableFrom.trim())
                    .put("furnished", if (furnished.isEmpty()) JSONObject.NULL else furnished)
                val r = withContext(Dispatchers.IO) { Sb.fetch("/rest/v1/housing", "POST", body, token = t2, headers = mapOf("Prefer" to "return=minimal")) }
                busy = false
                if (!r.ok) { if (paths.isNotEmpty()) withContext(Dispatchers.IO) { Api.removePhotos(paths, t2) }; Ui.toast(Sb.err(r)); return@launch }
                Ui.close(); Ui.toast("تم نشر إعلانك للجميع")
                HousingRepo.refresh(kotlinx.coroutines.CoroutineScope(Dispatchers.Main))
            }
        }, small = false)
        Btn(t("إلغاء"), false, { Ui.close() }, small = false)
    }
}

/** Decode + shrink to max side 1024 and compress under 240KB, like the web app's gmResize. */
fun resizePicked(uri: Uri): PhotoPick? {
    return try {
    val cr = App.appCtx.contentResolver
    val bytes = cr.openInputStream(uri)?.use { it.readBytes() } ?: return null
    val o = BitmapFactory.Options(); o.inJustDecodeBounds = true; BitmapFactory.decodeByteArray(bytes, 0, bytes.size, o)
    if (o.outWidth <= 0) return null
    var sample = 1; while (o.outWidth / sample > 1024 || o.outHeight / sample > 1024) sample *= 2
    val o2 = BitmapFactory.Options(); o2.inSampleSize = sample
    var bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, o2) ?: return null
    val k = Math.min(1f, 1024f / Math.max(bmp.width, bmp.height))
    if (k < 1f) bmp = Bitmap.createScaledBitmap(bmp, Math.max(1, Math.round(bmp.width * k)), Math.max(1, Math.round(bmp.height * k)), true)
    var out: ByteArray? = null; var mime = "image/webp"
    for (q in intArrayOf(72, 60, 50, 40)) {
        val baos = java.io.ByteArrayOutputStream()
        bmp.compress(Bitmap.CompressFormat.WEBP, q, baos)
        if (baos.size() <= 240 * 1024) { out = baos.toByteArray(); break }
        val baos2 = java.io.ByteArrayOutputStream()
        bmp.compress(Bitmap.CompressFormat.JPEG, q, baos2)
        if (baos2.size() <= 240 * 1024) { out = baos2.toByteArray(); mime = "image/jpeg"; break }
    }
    if (out == null) null else PhotoPick(out, mime, Bitmap.createScaledBitmap(bmp, 128, 128 * bmp.height / bmp.width, true))
    } catch (e: Exception) { null }
}


/* ---------- real housing sources (same list as the web app) ---------- */

@Composable
fun HousingSources(preview: Boolean = false) {
    val p = LocalPal.current
    val ctx = androidx.compose.ui.platform.LocalContext.current
    val country = HousingFilter.country
    val city = HousingFilter.city
    fun open(u: String) { try { ctx.startActivity(android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(u))) } catch (e: Exception) {} }
    Spacer(Modifier.height(12.dp))
    SectionHeader(if (country.isEmpty()) t("مصادر سكن حقيقية لكل الدول (") + HS.SITES.size + ")" else t("مصادر سكن حقيقية في ") + country, null)
    Banner(if (country.isEmpty()) t("هذه روابط لمواقع عقارية معروفة، والإعلانات تظهر عندهم مباشرة. التطبيق لا ينسخ إعلاناتهم ولا يعدّلها. اختر دولة من «تصفية وبحث» لتضييق القائمة.")
        else t("هذه روابط لمواقع عقارية معروفة، والإعلانات تظهر عندهم مباشرة. التطبيق لا ينسخ إعلاناتهم ولا يعدّلها، وتفاصيل الأسعار والتوفر تأكدها من الموقع نفسه."))
    if (!preview && (country.isEmpty() || HS.DE.contains(country))) DeLiveList(city, ::open)
    val names = if (country.isNotEmpty()) listOf(country) else HS.SITES.keys.toList()
    names.forEach { c ->
        val links = HS.SITES[c] ?: emptyList()
        GCard {
            GText(c, p.text, 15f, FontWeight.Bold)
            if (links.isEmpty()) GText(t("لا يوجد موقع مؤكد عندي لهذه الدولة، فأضع بحثًا عامًا بدل اختراع مصدر."), p.muted, 12f)
            links.forEach { pair -> GText(pair.first + " ↗", p.primary, 13.5f, FontWeight.SemiBold, Modifier.padding(top = 6.dp).clickable { open(pair.second) }) }
            GText(t("بحث عام عن سكن في ") + c + " ↗", p.primary, 13f, modifier = Modifier.padding(top = 8.dp).clickable {
                open("https://www.google.com/search?q=" + java.net.URLEncoder.encode("شقق للإيجار " + (if (city.isNotEmpty()) city + " " else "") + c, "UTF-8"))
            })
        }
        Spacer(Modifier.height(8.dp))
    }
}

@Composable
private fun DeLiveList(city: String, open: (String) -> Unit) {
    val p = LocalPal.current
    val st = androidx.compose.runtime.produceState<Pair<org.json.JSONArray?, Int>?>(null, city) {
        value = try { kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { fetchDe(city) } } catch (e: Exception) { Pair(null, -1) }
    }
    val d = st.value
    GText(t("إعلانات إيجار حية في ألمانيا"), p.text, 16f, FontWeight.Bold, Modifier.padding(top = 4.dp))
    if (d == null) { GText(t("جارٍ جلب إعلانات الإيجار الحية من Immolibero..."), p.muted, 12.5f); return }
    val items = d.first
    if (items == null) { GText(t("تعذّر الاتصال بـ Immolibero الآن. جرّب المواقع بالأسفل."), p.muted, 12.5f); return }
    if (items.length() == 0) { GText(t("لا توجد إعلانات إيجار حاليًا في Immolibero") + (if (city.isNotEmpty()) t(" لمدينة ") + city else "") + t(". جرّب المواقع بالأسفل."), p.muted, 12.5f); return }
    GText(t("المصدر: Immolibero (واجهة مفتوحة). أحدث ") + items.length() + t(" إعلان سكني من ") + d.second + t(" إعلان إيجار عندهم. الصور وبقية التفاصيل في صفحة الإعلان عندهم."), p.muted, 11.5f, lineHeight = 17f)
    for (i in 0 until items.length()) {
        val o = items.optJSONObject(i) ?: continue
        val price = o.optJSONObject("price")
        val amt = price?.optInt("amount_cents", -1) ?: -1
        val onReq = price?.optBoolean("on_request", false) ?: false
        val priceTxt = if (!onReq && amt >= 0) ((amt / 100).toString() + " " + (price?.optString("currency") ?: "EUR") + (if (price?.optString("unit") == "month") t(" / شهر") else "")) else t("السعر عند الطلب")
        val addr = o.optJSONObject("address")
        val meta = listOf(addr?.optString("city") ?: "", addr?.optString("district") ?: "").filter { it.isNotEmpty() }.joinToString(" - ")
        val url = o.optString("expose_url")
        GCard {
            GText(o.optString("title"), p.text, 14f, FontWeight.SemiBold)
            if (meta.isNotEmpty()) GText(meta, p.muted, 12f)
            GText(priceTxt, p.text2, 13f, FontWeight.SemiBold, Modifier.padding(top = 4.dp))
            val r = o.optInt("rooms", 0); val ar = o.optDouble("living_area_sqm", 0.0)
            if (r > 0 || ar > 0) GText((if (r > 0) r.toString() + t(" غرف") else "") + (if (ar > 0) "  " + ar.toInt() + " م²" else ""), p.muted, 12f)
            if (url.startsWith("https://")) GText(t("فتح الإعلان") + " ↗", p.primary, 13f, FontWeight.SemiBold, Modifier.padding(top = 6.dp).clickable { open(url) })
        }
        Spacer(Modifier.height(8.dp))
    }
}

private fun fetchDe(city: String): Pair<org.json.JSONArray?, Int> {
    val url = "https://www.immolibero.com/api/v1/listings?marketing_type=rent&sort=newest&per_page=12" + (if (city.isNotEmpty()) "&q=" + java.net.URLEncoder.encode(city, "UTF-8") else "")
    val c = java.net.URL(url).openConnection() as java.net.HttpURLConnection
    c.connectTimeout = 12000; c.readTimeout = 20000
    c.setRequestProperty("Accept", "application/json")
    val txt = c.inputStream.bufferedReader().readText()
    val o = org.json.JSONObject(txt)
    val data = o.optJSONArray("data") ?: org.json.JSONArray()
    val total = o.optJSONObject("meta")?.optInt("total", data.length()) ?: data.length()
    val out = org.json.JSONArray()
    for (i in 0 until data.length()) {
        val it = data.optJSONObject(i) ?: continue
        if (it.optString("property_category") == "commercial") continue
        out.put(it)
    }
    return Pair(out, total)
}
