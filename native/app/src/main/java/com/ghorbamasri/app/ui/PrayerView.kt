package com.ghorbamasri.app.ui

import android.Manifest
import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.location.LocationManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.*
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.ghorbamasri.app.*
import kotlinx.coroutines.delay
import org.json.JSONObject
import java.time.Instant
import java.time.ZoneId
import java.time.ZonedDateTime
import kotlin.math.cos
import kotlin.math.sin

@Composable
fun PrayerScreen(scroll: Int = 0) {
    val p = LocalPal.current
    var tick by remember { mutableStateOf(0L) }
    var cityKey by remember { mutableStateOf(App.sp.getString("prayer_city", "") ?: "") }
    var method by remember { mutableStateOf(App.sp.getString("prayer_method", "") ?: "") }
    var asr by remember { mutableStateOf(App.sp.getString("prayer_asr", "standard") ?: "standard") }
    var customJson by remember { mutableStateOf(App.sp.getString("prayer_custom", "") ?: "") }
    LaunchedEffect(Unit) { while (true) { tick = System.currentTimeMillis(); delay(1000) } }
    val city = Prayer.selectedCity(App.profile)
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 10.dp)) {
            GIcon("prayer", p.text, 26.dp); GText(t("أوقات الصلاة والقبلة", "Prayer times and Qibla"), p.text, 21f, FontWeight.ExtraBold)
        }
        GCard {
            Field(t("المدينة", "City")) {
                val opts = Prayer.cities.map { it.key } + listOf("custom")
                GSelect(if (cityKey.isEmpty() && city != null) city.key else cityKey, opts, { k ->
                    if (k == "custom") {
                        App.sp.edit().putString("prayer_city", "custom").apply(); cityKey = "custom"
                        if (Prayer.customCity() == null) Ui.show { CustomCityDialog { customJson = App.sp.getString("prayer_custom", "") ?: "" } }
                    } else {
                        App.sp.edit().putString("prayer_city", k).putString("prayer_custom", "").apply(); cityKey = k; customJson = ""
                    }
                }) { k ->
                    if (k.isEmpty()) t("— اختر المدينة —", "— Choose a city —")
                    else if (k == "custom") (Prayer.customCity()?.name ?: t("مدينة أخرى (إدخال يدوي)", "Another city (manual entry)"))
                    else { val c = Prayer.cities.firstOrNull { it.key == k }; (c?.country + " - " + c?.name).trim(' ','-') }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                GeoButton { customJson = App.sp.getString("prayer_custom", "") ?: ""; cityKey = "custom" }
                Btn(t("مدينة بإحداثيات", "City by coordinates"), false, { Ui.show { CustomCityDialog { customJson = App.sp.getString("prayer_custom", "") ?: ""; if (Prayer.customCity() != null) { App.sp.edit().putString("prayer_city", "custom").apply(); cityKey = "custom" } } } }, icon = "plus")
            }
        }
        if (city == null) {
            InfoBox(t("اختر مدينتك لعرض مواقيت الصلاة اليوم واتجاه القبلة. يُحفظ اختيارك على جهازك فقط.", "Choose your city to show today's prayer times and the Qibla direction. Your choice is saved on this device only."))
            return@Column
        }
        val now = tick
        val np = Prayer.next(city, now)
        val z = ZonedDateTime.ofInstant(Instant.ofEpochMilli(now), ZoneId.of(city.tz))
        val m = Prayer.methodFor(city)
        val day = Prayer.day(city, z.year, z.monthValue, z.dayOfMonth, m)
        GCard(pad = PaddingValues(18.dp)) {
            GText(t("الصلاة القادمة", "Next prayer") + (if (z.toLocalDate() != ZonedDateTime.ofInstant(Instant.ofEpochMilli(np.at), ZoneId.of(city.tz)).toLocalDate()) t(" (غدًا)", " (tomorrow)") else "") + t(" في ", " in ") + city.name, p.muted, 13f, align = TextAlign.Center, modifier = Modifier.fillMaxWidth())
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
                GText(Prayer.name(np.key) + " ", p.text, 30f, FontWeight.ExtraBold); GText(Prayer.fmt12(np.at, city.tz), p.text, 22f, FontWeight.Bold)
            }
            GText(Prayer.countdown(np.at - now), p.text, 26f, FontWeight.ExtraBold, align = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 6.dp))
            GText(t("المتبقي حتى الأذان", "Time until the call to prayer"), p.muted, 13f, align = TextAlign.Center, modifier = Modifier.fillMaxWidth())
        }
        GCard {
            GText(t("مواقيت اليوم", "Today's times"), p.text, 16f, FontWeight.Bold, Modifier.padding(bottom = 8.dp))
            val todayKey = if (np.at in (day["fajr"] ?: 0L)..(day["isha"] ?: 0L)) np.key else ""
            Prayer.order.forEach { k ->
                val hl = k == todayKey && np.at <= (day["isha"] ?: 0L) && np.at >= (day["fajr"] ?: 0L)
                Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).background(if (hl) p.soft else Color.Transparent).padding(horizontal = 10.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    GText((if (hl) "● " else "") + Prayer.name(k), p.text, 15f, FontWeight.Bold)
                    GText(Prayer.fmt12(day[k] ?: 0L, city.tz), p.text, 15f, FontWeight.Bold)
                }
            }
            Spacer(Modifier.height(10.dp))
            GText(t("إعدادات الحساب", "Calculation settings"), p.text, 14f, FontWeight.Bold, Modifier.padding(bottom = 6.dp))
            Field(t("طريقة الحساب", "Calculation method")) {
                val mopts = Prayer.methods.keys.toList()
                GSelect(method.ifEmpty { m }, mopts, { k -> method = k; App.sp.edit().putString("prayer_method", k).apply() }) { k -> Prayer.methods[k]?.name ?: k }
            }
            Field(t("حساب العصر", "Asr calculation")) {
                GSelect(asr, listOf("standard", "hanafi"), { v -> asr = v; App.sp.edit().putString("prayer_asr", v).apply() }) { v ->
                    if (v == "hanafi") t("حنفي", "Hanafi") else t("الجمهور (الشافعي والمالكي والحنبلي)", "Majority (Shafi'i, Maliki, Hanbali)")
                }
            }
            GText(t("المنطقة الزمنية: ", "Time zone: ") + city.tz, p.muted, 12f)
        }
        QiblaCard(city)
        GCard {
            GText(t("المواقيت محسوبة تقريبيًا على جهازك بمعادلات فلكية حسب الطريقة المختارة، وتعمل دون إنترنت. قد تختلف بدقائق قليلة عن جداول المساجد المحلية.", "Times are calculated on your device with astronomical equations using the chosen method and work offline. They can differ by a few minutes from local mosque timetables."), p.muted, 13f, align = TextAlign.Center, modifier = Modifier.fillMaxWidth())
        }
    }
}

@Composable
fun InfoBox(text: String, modifier: Modifier = Modifier) {
    val p = LocalPal.current
    Box(modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(p.soft).border(1.dp, p.border, RoundedCornerShape(14.dp)).padding(14.dp)) { GText(text, p.text, 14f, lineHeight = 21f) }
}

@Composable
fun GeoButton(onDone: () -> Unit) {
    val ctx = androidx.compose.ui.platform.LocalContext.current
    val hasRegistry = ctx as? androidx.activity.result.ActivityResultRegistryOwner != null
    val launcher = if (hasRegistry) rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (!granted) { Ui.toast("لم يتم السماح بالموقع. اختر مدينتك من القائمة", "Location not allowed. Choose your city from the list"); return@rememberLauncherForActivityResult }
        geoFix(ctx, onDone)
    } else null
    Btn(t("استخدام موقعي (اختياري)", "Use my location (optional)"), false, {
        if (androidx.core.content.ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACCESS_COARSE_LOCATION) == android.content.pm.PackageManager.PERMISSION_GRANTED) geoFix(ctx, onDone)
        else { Ui.toast("جارٍ طلب الموقع بإذنك...", "Asking for your location..."); launcher?.launch(Manifest.permission.ACCESS_COARSE_LOCATION) }
    }, icon = "pin")
}

fun geoFix(ctx: Context, onDone: () -> Unit) {
    try {
        val lm = ctx.getSystemService(Context.LOCATION_SERVICE) as LocationManager
        var loc: android.location.Location? = null
        for (prov in listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER, LocationManager.PASSIVE_PROVIDER)) {
            try { val l = lm.getLastKnownLocation(prov); if (l != null && (loc == null || l.time > loc!!.time)) loc = l } catch (e: SecurityException) {}
        }
        if (loc == null) { Ui.toast("تعذّر تحديد الموقع. اختر مدينتك من القائمة", "Could not get your location. Choose your city from the list"); return }
        val lat = loc!!.latitude; val lon = loc!!.longitude
        var best = Double.MAX_VALUE; var nearest: PCity? = null
        Prayer.cities.forEach { c -> val d = Math.hypot(c.lat - lat, (c.lon - lon) * cos(lat * Math.PI / 180)); if (d < best) { best = d; nearest = c } }
        val tz = java.util.TimeZone.getDefault().id
        App.sp.edit().putString("prayer_city", "custom")
            .putString("prayer_custom", JSONObject().put("name", "موقعي الحالي").put("lat", Math.round(lat * 1000) / 1000.0).put("lon", Math.round(lon * 1000) / 1000.0).put("tz", tz).put("method", if (best < 1.5 && nearest != null) nearest!!.method else "mwl").toString())
            .apply()
        Ui.toast("تم تحديد موقعك. الموقع يُحفظ على جهازك فقط", "Location set. It is saved on this device only")
        onDone()
    } catch (e: Exception) { Ui.toast("تعذّر تحديد الموقع", "Could not get your location") }
}

@Composable
fun CustomCityDialog(onSaved: () -> Unit) {
    var name by remember { mutableStateOf("") }
    var lat by remember { mutableStateOf("") }
    var lon by remember { mutableStateOf("") }
    var tz by remember { mutableStateOf(java.util.TimeZone.getDefault().id) }
    ModalTitle(t("مدينة بإحداثيات", "City by coordinates"))
        GText(t("أدخل اسم المدينة وخط العرض والطول والمنطقة الزمنية.", "Enter the city name, latitude, longitude and time zone."), LocalPal.current.muted, 13f, modifier = Modifier.padding(bottom = 8.dp))
        Field(t("اسم المدينة", "City name")) { TextBox(name, { name = it }, "") }
        Field(t("خط العرض (مثال 30.04)", "Latitude (e.g. 30.04)")) { TextBox(lat, { lat = it }, "30.0444") }
        Field(t("خط الطول (مثال 31.23)", "Longitude (e.g. 31.23)")) { TextBox(lon, { lon = it }, "31.2357") }
        Field(t("المنطقة الزمنية (IANA)", "Time zone (IANA)")) { TextBox(tz, { tz = it }, "Africa/Cairo") }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
            Btn(t("حفظ", "Save"), true, {
                val la = lat.toDoubleOrNull(); val lo = lon.toDoubleOrNull()
                if (name.trim().isEmpty() || la == null || lo == null || Math.abs(la) > 90 || Math.abs(lo) > 180) { Ui.toast("تأكد من الإحداثيات", "Check the coordinates"); return@Btn }
                try { ZoneId.of(tz.trim()) } catch (e: Exception) { Ui.toast("المنطقة الزمنية غير صحيحة", "Invalid time zone"); return@Btn }
                App.sp.edit().putString("prayer_city", "custom").putString("prayer_custom", JSONObject().put("name", name.trim()).put("lat", la).put("lon", lo).put("tz", tz.trim()).toString()).apply()
                Ui.close(); onSaved()
            })
            Btn(t("إلغاء", "Cancel"), false, { Ui.close() })
        }
}

@Composable
fun QiblaCard(city: PCity) {
    val p = LocalPal.current
    val bearing = Prayer.qiblaBearing(city.lat, city.lon)
    val km = Math.round(Prayer.distKm(city.lat, city.lon))
    var compassOn by remember { mutableStateOf(false) }
    var heading by remember { mutableStateOf<Float?>(null) }
    val ctx = androidx.compose.ui.platform.LocalContext.current
    DisposableEffect(compassOn) {
        if (!compassOn) return@DisposableEffect onDispose {}
        val sm = ctx.getSystemService(Context.SENSOR_SERVICE) as SensorManager
        val rot = FloatArray(9); val ori = FloatArray(3)
        val acc = FloatArray(3); val mag = FloatArray(3); var hasA = false; var hasM = false
        val l = object : SensorEventListener {
            override fun onSensorChanged(e: SensorEvent) {
                if (e.sensor.type == Sensor.TYPE_ACCELEROMETER) { System.arraycopy(e.values, 0, acc, 0, 3); hasA = true }
                else if (e.sensor.type == Sensor.TYPE_MAGNETIC_FIELD) { System.arraycopy(e.values, 0, mag, 0, 3); hasM = true }
                if (hasA && hasM && SensorManager.getRotationMatrix(rot, null, acc, mag)) {
                    SensorManager.getOrientation(rot, ori)
                    heading = ((Math.toDegrees(ori[0].toDouble()) + 360) % 360).toFloat()
                }
            }
            override fun onAccuracyChanged(s: Sensor?, a: Int) {}
        }
        val okA = sm.registerListener(l, sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER), SensorManager.SENSOR_DELAY_UI)
        val okM = sm.registerListener(l, sm.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD), SensorManager.SENSOR_DELAY_UI)
        if (!okA || !okM) { Ui.toast("جهازك لا يدعم حساس الاتجاه", "Your device has no orientation sensor"); compassOn = false }
        onDispose { sm.unregisterListener(l) }
    }
    GCard {
        GText(t("اتجاه القبلة", "Qibla direction"), p.text, 16f, FontWeight.Bold, align = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(bottom = 8.dp))
        QiblaDial(bearing, if (compassOn) heading else null, Modifier.align(Alignment.CenterHorizontally))
        GText("${Math.round(bearing)}° " + t("من الشمال", "from North") + " (" + Prayer.compassWord(bearing) + ")", p.text, 15f, FontWeight.Bold, align = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 6.dp))
        GText(t("المسافة التقريبية إلى الكعبة: ", "Approximate distance to the Kaaba: ") + "%,d".format(km) + t(" كم. المربع الذهبي أعلى السهم يشير إلى الكعبة.", " km. The gold square above the arrow points to the Kaaba."), p.muted, 12f, align = TextAlign.Center, modifier = Modifier.fillMaxWidth())
        Btn(if (compassOn) t("إيقاف البوصلة الحية", "Stop the live compass") else t("تفعيل البوصلة الحية (حساس الجهاز)", "Enable the live compass (device sensor)"), false, { compassOn = !compassOn }, Modifier.align(Alignment.CenterHorizontally).padding(top = 8.dp), icon = "compass")
        GText(t("البوصلة الحية اختيارية وتحتاج حساس الاتجاه في جهازك، ودقتها تختلف حسب الجهاز. دون تفعيلها يظهر الاتجاه بالنسبة للشمال.", "The live compass is optional and needs your device's orientation sensor; accuracy varies by device. Without it, the direction shows relative to North."), p.muted, 11f, align = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(top = 8.dp))
    }
}

@Composable
fun QiblaDial(bearing: Double, heading: Float?, modifier: Modifier = Modifier) {
    val p = LocalPal.current
    val rot = -(heading ?: 0f)
    Canvas(modifier.size(200.dp)) {
        val cx = size.width / 2; val cy = size.height / 2; val r = size.width / 2 - 6.dp.toPx()
        rotate(rot, Offset(cx, cy)) {
            for (i in 0 until 72) {
                val a = i * 5.0; val long = i * 5 % 90 == 0; val mid = i * 5 % 30 == 0
                val r2 = if (long) 0.80f else if (mid) 0.84f else 0.87f
                val rad = Math.toRadians(a)
                drawLine(p.text.copy(alpha = if (long) 0.9f else 0.45f), Offset((cx + r * sin(rad)).toFloat(), (cy - r * cos(rad)).toFloat()),
                    Offset((cx + r * r2 * sin(rad)).toFloat(), (cy - r * r2 * cos(rad)).toFloat()), strokeWidth = if (long) 2.2f else 1f)
            }
            val arrow = Math.toRadians(bearing)
            val tip = Offset((cx + r * 0.62 * sin(arrow)).toFloat(), (cy - r * 0.62 * cos(arrow)).toFloat())
            drawLine(p.primary, Offset(cx, cy), tip, strokeWidth = 4f)
            val ks = 5.dp.toPx()
            val kx = (cx + r * 0.80 * sin(arrow)).toFloat(); val ky = (cy - r * 0.80 * cos(arrow)).toFloat()
            drawRect(Color(0xFFD4A017), Offset(kx - ks, ky - ks), androidx.compose.ui.geometry.Size(ks * 2, ks * 2))
            drawCircle(p.primary, 5.dp.toPx(), Offset(cx, cy))
            drawCircle(p.text.copy(alpha = 0.5f), r, Offset(cx, cy), style = Stroke(2f))
        }
    }
}
