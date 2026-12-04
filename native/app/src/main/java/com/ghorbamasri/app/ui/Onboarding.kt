package com.ghorbamasri.app.ui

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ghorbamasri.app.*
import com.ghorbamasri.app.R

@Composable
fun Field(label: String, content: @Composable () -> Unit) {
    val p = LocalPal.current
    Column(Modifier.fillMaxWidth().padding(bottom = 12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        GText(label, p.text2, 13.5f, FontWeight.SemiBold); content()
    }
}

@Composable
fun TextBox(value: String, onChange: (String) -> Unit, hint: String = "", modifier: Modifier = Modifier) {
    val p = LocalPal.current
    val s = RoundedCornerShape(12.dp)
    Box(modifier.fillMaxWidth().heightIn(min = 44.dp).clip(s).background(p.card).border(1.dp, p.border, s).padding(horizontal = 12.dp), contentAlignment = Alignment.CenterStart) {
        if (value.isEmpty() && hint.isNotEmpty()) GText(hint, p.muted, 15f)
        BasicTextField(value, onChange, Modifier.fillMaxWidth(), singleLine = true, textStyle = TextStyle(color = p.text, fontSize = 15.sp), cursorBrush = SolidColor(p.primary))
    }
}

@Composable
fun Select(value: String, options: List<Pair<String, String>>, onChange: (String) -> Unit) {
    val p = LocalPal.current
    var open by remember { mutableStateOf(false) }
    val s = RoundedCornerShape(12.dp)
    Box {
        Row(Modifier.fillMaxWidth().heightIn(min = 44.dp).clip(s).background(p.card).border(1.dp, p.border, s).clickable { open = true }.padding(horizontal = 12.dp),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
            GText(options.firstOrNull { it.first == value }?.second ?: "", p.text, 15f, modifier = Modifier.weight(1f))
            GText("▾", p.muted, 14f)
        }
        DropdownMenu(open, { open = false }) {
            options.forEach { (v, l) -> DropdownMenuItem(text = { Text(l) }, onClick = { onChange(v); open = false }) }
        }
    }
}

@Composable
fun OnboardingScreen(initial: Profile?, editing: Boolean, onDone: (Profile) -> Unit, onCancel: () -> Unit) {
    androidx.compose.runtime.CompositionLocalProvider(LocalPal provides DarkPal) { OnboardingBody(initial, editing, onDone, onCancel) }
}

@Composable
private fun OnboardingBody(initial: Profile?, editing: Boolean, onDone: (Profile) -> Unit, onCancel: () -> Unit) {
    val p = LocalPal.current
    var name by remember { mutableStateOf(initial?.name ?: "") }
    var country by remember { mutableStateOf(initial?.country ?: "") }
    var city by remember { mutableStateOf(initial?.city ?: "") }
    var cityManual by remember { mutableStateOf(false) }
    var gov by remember { mutableStateOf(initial?.homeGovernorate ?: "") }
    var hcity by remember { mutableStateOf(initial?.homeCity ?: "") }
    var hcityManual by remember { mutableStateOf(false) }
    var vill by remember { mutableStateOf(initial?.homeVillage ?: "") }
    var field by remember { mutableStateOf(initial?.jobField ?: "غير محدد") }
    var lj by remember { mutableStateOf(initial?.lookingForJob ?: false) }
    var lh by remember { mutableStateOf(initial?.lookingForHousing ?: false) }
    var al by remember { mutableStateOf(initial?.assistantLang ?: "ar") }
    var err by remember { mutableStateOf(false) }
    val countries = remember { App.strings("COUNTRIES") }
    Column(Modifier.fillMaxSize().background(p.bg).verticalScroll(rememberScrollState()).padding(16.dp)) {
        val hs = RoundedCornerShape(16.dp)
        Column(Modifier.fillMaxWidth().padding(bottom = 14.dp).shadow(8.dp, hs, ambientColor = p.primary, spotColor = p.primary).clip(hs).background(Brush.linearGradient(p.hero)).padding(18.dp),
            horizontalAlignment = Alignment.CenterHorizontally) {
            androidx.compose.foundation.Image(painterResource(R.drawable.splash_icon), null, Modifier.size(96.dp).clip(RoundedCornerShape(22.dp)))
            Spacer(Modifier.height(10.dp))
            GText(t("مرحبًا بك في غربة مصري"), Color.White, 23f, FontWeight.ExtraBold, align = TextAlign.Center)
            Spacer(Modifier.height(4.dp))
            GText(t("قريب من بلدك، أينما كنت — منصة للمصريين في كل أنحاء العالم."), Color.White.copy(alpha = .85f), 14f, align = TextAlign.Center)
        }
        if (!editing) {
            GCard {
                GText(t("سجّل دخولك بحساب جوجل أو بالبريد، وبياناتك تتحفظ وتوصلك التنبيهات"), p.text, 13.5f)
                Row(Modifier.fillMaxWidth().padding(top = 10.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Btn(t("المتابعة بحساب جوجل", "Continue with Google"), true, { googleSignIn() })
                    Btn(t("بالبريد", "Email"), false, { showAuth("signup") })
                }
            }
            Spacer(Modifier.height(12.dp))
        }
        GCard {
            GText(t("أدخل بياناتك. يمكنك تغييرها لاحقًا. بياناتك تُحفظ على جهازك."), p.muted, 13f)
            Spacer(Modifier.height(12.dp))
            Field(t("الاسم أو الاسم المستعار *")) { TextBox(name, { name = it.take(60) }) }
            Field(t("الدولة الحالية *")) {
                Select(country, listOf("" to t("— اختر الدولة —")) + countries.map { it to it }) { v -> country = v; if (!App.citiesFor(v).contains(city)) city = "" }
            }
            Field(t("المدينة الحالية *")) {
                val list = App.citiesFor(country)
                if (country.isEmpty()) {
                    Select("", listOf("" to t("— اختر الدولة الأول —"))) { }
                } else if (list.isEmpty() || cityManual) {
                    TextBox(city, { city = it.take(60) }, t("اكتب اسم المدينة"))
                    if (list.isNotEmpty()) GText(t("رجوع للقائمة"), p.primary, 12f, FontWeight.SemiBold, Modifier.clickable { cityManual = false; city = "" })
                } else {
                    Select(city, listOf("" to t("— اختر المدينة —")) + list.map { it to it } + listOf("__other" to t("مدينة أخرى (اكتبها)"))) { v ->
                        if (v == "__other") { cityManual = true; city = "" } else city = v
                    }
                }
            }
            Field(t("المحافظة المصرية (اختياري)")) { Select(gov, listOf("" to t("— بدون —")) + App.strings("EGYPT_GOVERNORATES").map { it to t(it) }) { gov = it } }
            Field(t("المدينة/المركز المصري (اختياري)")) {
                val eg = remember { App.citiesFor("مصر") }
                if (hcityManual || eg.isEmpty()) {
                    TextBox(hcity, { hcity = it.take(60) }, t("اكتب المدينة"))
                    if (eg.isNotEmpty()) GText(t("رجوع للقائمة"), p.primary, 12f, FontWeight.SemiBold, Modifier.clickable { hcityManual = false; hcity = "" })
                } else {
                    Select(hcity, listOf("" to t("— بدون —")) + eg.map { it to it } + listOf("__other" to t("مدينة أخرى (اكتبها)"))) { v ->
                        if (v == "__other") { hcityManual = true; hcity = "" } else hcity = v
                    }
                }
            }
            Field(t("القرية/المنطقة (اختياري)")) { TextBox(vill, { vill = it.take(60) }) }
            Field(t("مجال العمل أو المهنة")) { Select(field, App.strings("JOB_FIELDS").map { it to t(it) }) { field = it } }
            Field(t("هل تبحث عن عمل؟")) { Select(if (lj) "yes" else "no", listOf("no" to t("لا"), "yes" to t("نعم"))) { lj = it == "yes" } }
            Field(t("هل تبحث عن سكن؟")) { Select(if (lh) "yes" else "no", listOf("no" to t("لا"), "yes" to t("نعم"))) { lh = it == "yes" } }
            Field(t("اللغة المفضلة للمساعد")) { Select(al, listOf("ar" to "العربية", "en" to "English")) { al = it } }
            if (err) GText(t("أكمل الحقول المطلوبة"), p.danger, 13f, FontWeight.SemiBold, Modifier.padding(bottom = 8.dp))
            Btn(t(if (editing) "حفظ" else "ابدأ الاستخدام"), true, {
                if (name.isBlank() || country.isBlank() || city.isBlank()) err = true
                else onDone(Profile(name.trim(), country.trim(), city.trim(), gov, hcity.trim(), vill.trim(), field, lj, lh, al))
            }, Modifier.fillMaxWidth(), small = false)
            if (editing) { Spacer(Modifier.height(8.dp)); Btn(t("إلغاء"), false, onCancel, Modifier.fillMaxWidth(), small = false) }
        }
    }
}
