@file:OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
package com.ghorbamasri.app.ui

import android.content.Intent
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.preference.PreferenceManager
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.ghorbamasri.app.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import org.osmdroid.config.Configuration
import org.osmdroid.events.MapEventsReceiver
import org.osmdroid.tileprovider.tilesource.TileSourceFactory
import org.osmdroid.util.GeoPoint
import org.osmdroid.views.MapView
import org.osmdroid.views.overlay.MapEventsOverlay
import org.osmdroid.views.overlay.Marker

/** Map screen, port of map.js: OSM tiles, app places, Overpass POI categories, jobs/housing pins, my location, add place. */
object MapRepo {
    class Cat(val id: String, val ar: String, val en: String, val color: Long, val q: String)
    val CATS = listOf(
        Cat("restaurant", "مطاعم وكافيهات", "Restaurants & cafes", 0xFFEA580C, "nwr[\"amenity\"~\"^(restaurant|cafe|fast_food)$\"]"),
        Cat("egyptian", "مطاعم مصرية", "Egyptian restaurants", 0xFFB91C1C, "nwr[\"amenity\"~\"^(restaurant|cafe|fast_food)$\"][\"cuisine\"~\"egypt\"]"),
        Cat("halal", "مطاعم حلال", "Halal food", 0xFF16A34A, "nwr[\"amenity\"~\"^(restaurant|cafe|fast_food)$\"][\"diet:halal\"=\"yes\"]"),
        Cat("doctor", "أطباء ومستشفيات", "Doctors & hospitals", 0xFFDC2626, "nwr[\"amenity\"~\"^(doctors|clinic|hospital|dentist)$\"]"),
        Cat("pharmacy", "صيدليات", "Pharmacies", 0xFF0D9488, "nwr[\"amenity\"=\"pharmacy\"]"),
        Cat("mosque", "مساجد", "Mosques", 0xFF15803D, "nwr[\"amenity\"=\"place_of_worship\"][\"religion\"=\"muslim\"]"),
        Cat("embassy", "سفارات وقنصليات", "Embassies & consulates", 0xFF1D4ED8, "nwr[\"office\"=\"diplomatic\"]"),
        Cat("service", "خدمات (بنوك، بريد، شرطة)", "Services (bank, post, police)", 0xFF7C3AED, "nwr[\"amenity\"~\"^(bank|post_office|police|townhall)$\"]")
    )
    val APP_CATS = mapOf("gathering" to ("أماكن تجمع المصريين" to "Egyptian gathering places"), "restaurant" to ("مطعم" to "Restaurant"),
        "service" to ("خدمة" to "Service"), "job" to ("عمل" to "Work"), "housing" to ("سكن" to "Housing"), "other" to ("أخرى" to "Other"))

    class Place(val o: JSONObject) {
        val id = o.optString("id"); val name = o.optString("name"); val category = o.optString("category")
        val country = o.optString("country"); val city = o.optString("city"); val area = o.optString("area")
        val lat = o.optDouble("lat"); val lon = o.optDouble("lon"); val description = o.optString("description")
        val contact = o.optString("contact"); val website = o.optString("website"); val status = o.optString("status"); val userId = o.optString("user_id")
    }
    class Osm(val id: String, val lat: Double, val lon: Double, val name: String, val cat: Cat, val tags: JSONObject)
    class SearchRes(val name: String, val lat: Double, val lon: Double)

    val sel = mutableStateMapOf<String, Boolean>()
    var appOn by mutableStateOf(true)
    var jobsOn by mutableStateOf(false)
    var housingOn by mutableStateOf(false)
    var pos by mutableStateOf<GeoPoint?>(null)
    var ref by mutableStateOf<Triple<String, Double, Double>?>(null) // picked city reference (name, lat, lon)
    var results by mutableStateOf<List<SearchRes>>(emptyList())
    var resultsMsg by mutableStateOf("")
    var osm by mutableStateOf<List<Osm>>(emptyList())
    var osmMsg by mutableStateOf("")
    var osmBusy by mutableStateOf(false)
    var app by mutableStateOf<List<Place>?>(null)
    var appFailed by mutableStateOf(false)
    var appBusy = false
    var card by mutableStateOf<Any?>(null) // Place | Osm | Job | Housing
    var pick by mutableStateOf<GeoPoint?>(null)
    var pickMode by mutableStateOf(false)
    var center by mutableStateOf(GeoPoint(30.0, 20.0))
    var zoom by mutableStateOf(2.0)
    var map by mutableStateOf<MapView?>(null)
    var searchBusy by mutableStateOf(false)
    var version by mutableStateOf(0) // bump to redraw markers
    var lastSearchAt = 0L

    fun en() = App.lang == "en"
    fun catName(c: Cat) = if (en()) c.en else c.ar
    fun redraw() { version++ }

    fun geoCache(): JSONObject = try { JSONObject(App.sp.getString("gm_geo", "{}")) } catch (e: Exception) { JSONObject() }
    fun geoSave(key: String, lat: Double, lon: Double) {
        val c = geoCache(); c.put(key, JSONArray().put(lat).put(lon)); App.sp.edit().putString("gm_geo", c.toString()).apply()
    }

    fun loadApp(scope: kotlinx.coroutines.CoroutineScope, force: Boolean = false) {
        if (appBusy || (app != null && !force)) return
        appBusy = true; appFailed = false
        scope.launch {
            val r = withContext(Dispatchers.IO) {
                Sb.fetch("/rest/v1/places?select=id,user_id,name,category,country,city,area,lat,lon,description,contact,website,status,created_at&order=created_at.desc&limit=500")
            }
            if (r.ok && r.arr != null) {
                val uid = Sb.session?.userId
                app = (0 until r.arr!!.length()).map { Place(r.arr!!.getJSONObject(it)) }.filter { it.status == "approved" || (uid != null && it.userId == uid) }
                appFailed = false
            } else { app = null; appFailed = true }
            appBusy = false; redraw()
        }
    }

    fun search(scope: kotlinx.coroutines.CoroutineScope, q0: String) {
        val q = q0.trim(); if (q.length < 2 || searchBusy) return
        if (System.currentTimeMillis() - lastSearchAt < 1100) return
        lastSearchAt = System.currentTimeMillis(); searchBusy = true
        results = emptyList(); resultsMsg = t("جاري البحث...", "Searching...")
        scope.launch {
            val r = withContext(Dispatchers.IO) { httpGet("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=" + (if (en()) "en" else "ar") + "&q=" + java.net.URLEncoder.encode(q, "UTF-8")) }
            searchBusy = false
            if (r != null) try {
                val a = JSONArray(r)
                results = (0 until a.length()).map { val o = a.getJSONObject(it); SearchRes(o.optString("display_name"), o.optDouble("lat"), o.optDouble("lon")) }
                resultsMsg = if (results.isEmpty()) t("ما لقيناش نتائج. جرّب كتابة اسم تاني أو بالإنجليزية.", "No results. Try another spelling or English.") else ""
            } catch (e: Exception) { resultsMsg = t("تعذّر البحث الآن (الاتصال أو الخدمة). جرّب بعد قليل.", "Search failed (connection or service). Try again shortly.") }
            else resultsMsg = t("تعذّر البحث الآن (الاتصال أو الخدمة). جرّب بعد قليل.", "Search failed (connection or service). Try again shortly.")
        }
    }
    fun pickResult(r: SearchRes) {
        ref = Triple(r.name.split(",")[0], r.lat, r.lon)
        center = GeoPoint(r.lat, r.lon); zoom = 12.0
        results = emptyList(); resultsMsg = ""
        redraw()
    }
    fun profileCityGeo(): Triple<String, Double, Double>? {
        val p = App.profile ?: return null
        if (p.city.isEmpty()) return null
        val key = p.country + "|" + p.city
        val c = geoCache().optJSONArray(key)
        if (c != null && c.length() == 2) return Triple(p.city, c.optDouble(0), c.optDouble(1))
        return null
    }

    private val ovCache = HashMap<String, Pair<Long, JSONArray>>()
    private val OVP = listOf("https://overpass.openstreetmap.fr/api/interpreter", "https://overpass-api.de/api/interpreter")
    fun toggleCat(scope: kotlinx.coroutines.CoroutineScope, id: String) {
        sel[id] = !(sel[id] ?: false)
        searchHere(scope)
    }
    fun searchHere(scope: kotlinx.coroutines.CoroutineScope) {
        val m = map ?: return
        val ids = CATS.filter { sel[it.id] == true }
        if (ids.isEmpty()) { osm = emptyList(); osmMsg = ""; redraw(); return }
        if (m.zoomLevelDouble < 12) { osmMsg = t("قرّب الخريطة أكثر (مستوى مدينة أو حي) عشان نبحث عن الأماكن القريبة.", "Zoom in to city or neighborhood level to search nearby places."); redraw(); return }
        val b = m.boundingBox
        val st = 0.005
        val s = Math.floor(b.latSouth / st) * st; val w = Math.floor(b.lonWest / st) * st
        val n = Math.ceil(b.latNorth / st) * st; val e = Math.ceil(b.lonEast / st) * st
        if ((n - s) > 0.35 || (e - w) > 0.35) { osmMsg = t("الجزء الظاهر كبير. قرّب أكثر.", "The visible area is too large. Zoom in."); redraw(); return }
        val bb = "(" + "%.3f".format(s) + "," + "%.3f".format(w) + "," + "%.3f".format(n) + "," + "%.3f".format(e) + ")"
        val q = "[out:json][timeout:25];(" + ids.joinToString("") { it.q + bb + ";" } + ");out center 80;"
        val hit = ovCache[q]
        if (hit != null && System.currentTimeMillis() - hit.first < 300000) { useOsm(hit.second, ids); return }
        osmBusy = true; osmMsg = t("جاري البحث في OpenStreetMap...", "Searching OpenStreetMap..."); redraw()
        scope.launch {
            var els: JSONArray? = null
            for (u in OVP) {
                val r = withContext(Dispatchers.IO) { httpPost(u, "data=" + java.net.URLEncoder.encode(q, "UTF-8")) }
                if (r != null) try { els = JSONObject(r).optJSONArray("elements"); if (els != null) break } catch (e: Exception) {}
            }
            osmBusy = false
            if (els == null) { osmMsg = t("خدمة الأماكن (OpenStreetMap) مشغولة أو لا تستجيب الآن. جرّب بعد قليل.", "The places service (OpenStreetMap) is busy. Try again shortly."); redraw() }
            else { ovCache[q] = System.currentTimeMillis() to els!!; useOsm(els!!, ids) }
        }
    }
    private fun matchCat(id: String, t: JSONObject): Boolean {
        val a = t.optString("amenity")
        return when (id) {
            "egyptian" -> t.optString("cuisine").contains("egypt") && Regex("^(restaurant|cafe|fast_food)$").matches(a)
            "halal" -> t.optString("diet:halal") == "yes" && Regex("^(restaurant|cafe|fast_food)$").matches(a)
            "restaurant" -> Regex("^(restaurant|cafe|fast_food)$").matches(a)
            "doctor" -> Regex("^(doctors|clinic|hospital|dentist)$").matches(a)
            "pharmacy" -> a == "pharmacy"
            "mosque" -> a == "place_of_worship" && t.optString("religion") == "muslim"
            "embassy" -> t.optString("office") == "diplomatic"
            "service" -> Regex("^(bank|post_office|police|townhall)$").matches(a)
            else -> false
        }
    }
    private fun useOsm(els: JSONArray, ids: List<Cat>) {
        val out = ArrayList<Osm>()
        for (i in 0 until els.length()) {
            val x = els.optJSONObject(i) ?: continue
            var lat = if (x.has("lat")) x.optDouble("lat") else Double.NaN
            var lon = if (x.has("lon")) x.optDouble("lon") else Double.NaN
            if (lat.isNaN()) { val c = x.optJSONObject("center"); if (c != null) { lat = c.optDouble("lat"); lon = c.optDouble("lon") } }
            if (lat.isNaN()) continue
            val tg = x.optJSONObject("tags") ?: JSONObject()
            val cat = ids.firstOrNull { matchCat(it.id, tg) } ?: ids[0]
            val name = tg.optString(if (en()) "name:en" else "name:ar").ifEmpty { tg.optString("name") }
            out.add(Osm(x.optString("type") + "/" + x.optString("id"), lat, lon, name, cat, tg))
        }
        osm = out
        osmMsg = if (out.isEmpty()) t("ما لقيناش أماكن من النوع ده في الجزء الظاهر (حسب بيانات OpenStreetMap). جرّب منطقة تانية.", "No places of this type in the visible area (per OpenStreetMap). Try another area.") else ""
        redraw()
    }

    fun distKm(lat1: Double, lon1: Double, lat2: Double, lon2: Double): Double {
        val R = 6371.0; val dLat = Math.toRadians(lat2 - lat1); val dLon = Math.toRadians(lon2 - lon1)
        val h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
        return 2 * R * Math.asin(Math.sqrt(h))
    }
    fun fmtDist(km: Double): String = if (km < 1) "~" + (Math.round(km * 10) * 100) + t(" م", " m") else "~" + (if (km < 10) "%.1f".format(km) else Math.round(km).toString()) + t(" كم", " km")
    fun distText(lat: Double, lon: Double): String {
        val p = pos; val r = ref
        return when {
            p != null -> fmtDist(distKm(p.latitude, p.longitude, lat, lon)) + t(" منك", " from you")
            r != null -> fmtDist(distKm(r.second, r.third, lat, lon)) + t(" من مركز ", " from the center of ") + r.first
            else -> ""
        }
    }
}

fun httpGet(url: String): String? = try {
    val c = java.net.URL(url).openConnection() as java.net.HttpURLConnection
    c.connectTimeout = 15000; c.readTimeout = 15000; c.setRequestProperty("Accept", "application/json"); c.setRequestProperty("User-Agent", "ghorba-masri-android")
    if (c.responseCode in 200..299) c.inputStream.bufferedReader().readText() else null
} catch (e: Exception) { null }
fun httpPost(url: String, body: String): String? = try {
    val c = java.net.URL(url).openConnection() as java.net.HttpURLConnection
    c.connectTimeout = 15000; c.readTimeout = 15000; c.requestMethod = "POST"
    c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded;charset=UTF-8"); c.setRequestProperty("Accept", "application/json"); c.setRequestProperty("User-Agent", "ghorba-masri-android")
    c.doOutput = true; c.outputStream.write(body.toByteArray())
    if (c.responseCode in 200..299) c.inputStream.bufferedReader().readText() else null
} catch (e: Exception) { null }

private fun dot(color: Long, big: Boolean = false, txt: String = ""): GradientDrawable {
    val d = GradientDrawable()
    d.shape = GradientDrawable.OVAL; d.setColor(color.toInt()); d.setStroke(3, 0xFFFFFFFF.toInt())
    val s = if (big) 30 else 20
    d.setSize(s, s)
    return d
}

@Composable
fun MapScreen(go: (String) -> Unit, scroll: Int = 0) {
    val p = LocalPal.current
    val scope = rememberCoroutineScope()
    val ctx = androidx.compose.ui.platform.LocalContext.current
    LaunchedEffect(Unit) {
        Configuration.getInstance().load(ctx, PreferenceManager.getDefaultSharedPreferences(ctx))
        Configuration.getInstance().userAgentValue = "ghorba-masri-android"
        MapRepo.loadApp(scope)
        if (MapRepo.ref == null) MapRepo.profileCityGeo()?.let { MapRepo.ref = it; MapRepo.center = GeoPoint(it.second, it.third); MapRepo.zoom = 11.0 }
    }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 8.dp)) {
            GIcon("pin", p.text, 24.dp); GText(t("الخريطة", "Map"), p.text, 22f, FontWeight.ExtraBold)
        }
        MapPanel(scope)
        Box(Modifier.fillMaxWidth().height(420.dp).clip(RoundedCornerShape(16.dp)).border(1.dp, p.border, RoundedCornerShape(16.dp))) {
            MapCanvas(scope, go)
        }
        if (MapRepo.osmMsg.isNotEmpty()) GText(MapRepo.osmMsg, p.muted, 12f, modifier = Modifier.padding(top = 6.dp))
        MapCard(go)
        Btn("+ " + t("أضف مكان", "Add a place"), true, { Ui.show { AddPlaceForm(scope) } }, Modifier.padding(top = 10.dp))
        InfoBox(t("الخريطة والأماكن القريبة من OpenStreetMap (بيانات مفتوحة، ممكن تكون ناقصة أو قديمة). لمساعدة أو بلاغ عن مكان، تواصل معنا.",
            "The map and nearby places come from OpenStreetMap (open data that may be incomplete or outdated)."), Modifier.padding(top = 10.dp))
    }
}

@Composable
fun MapPanel(scope: kotlinx.coroutines.CoroutineScope) {
    val p = LocalPal.current
    var q by remember { mutableStateOf("") }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.weight(1f)) { TextBox(q, { q = it }, hint = t("ابحث عن دولة أو مدينة أو منطقة", "Search a country, city or area")) }
        Btn(t("بحث", "Search"), false, { MapRepo.search(scope, q) })
    }
    if (MapRepo.resultsMsg.isNotEmpty()) GText(MapRepo.resultsMsg, p.muted, 12f, modifier = Modifier.padding(top = 4.dp))
    MapRepo.results.forEach { r ->
        GText(r.name, p.text, 13f, modifier = Modifier.fillMaxWidth().clickable { MapRepo.pickResult(r) }.padding(vertical = 6.dp))
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 4.dp)) {
        MapLocButton()
        val pc = MapRepo.profileCityGeo()
        if (pc != null) Btn(t("مدينتي: ", "My city: ") + pc.first, false, { MapRepo.ref = pc; MapRepo.center = GeoPoint(pc.second, pc.third); MapRepo.zoom = 12.0; MapRepo.redraw() })
        if (MapRepo.pos != null) Btn(t("إيقاف الموقع ومسحه", "Stop and clear my location"), false, { MapRepo.pos = null; MapRepo.redraw() })
    }
    LocNotice()
    // layer chips
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 10.dp)) {
        MapChip(MapRepo.appOn, t("أماكن التطبيق", "App places"), 0xFF0F766E) { MapRepo.appOn = !MapRepo.appOn; MapRepo.redraw() }
        MapChip(MapRepo.jobsOn, t("وظائف", "Jobs"), 0xFF2563EB) { MapRepo.jobsOn = !MapRepo.jobsOn; MapRepo.redraw() }
        MapChip(MapRepo.housingOn, t("سكن", "Housing"), 0xFFD97706) { MapRepo.housingOn = !MapRepo.housingOn; MapRepo.redraw() }
    }
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(vertical = 10.dp)) {
        MapRepo.CATS.forEach { c -> MapChip(MapRepo.sel[c.id] == true, MapRepo.catName(c), c.color) { MapRepo.toggleCat(scope, c.id) } }
    }
    if (MapRepo.appFailed) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            GText(t("تعذّر تحميل أماكن التطبيق.", "Could not load app places."), p.muted, 12f)
            GText(t("إعادة", "Retry"), p.primary, 12f, FontWeight.Bold, modifier = Modifier.clickable { MapRepo.loadApp(scope, true) })
        }
    } else if (MapRepo.app?.isEmpty() == true && MapRepo.appOn) {
        GText(t("لسه ما فيش أماكن مسجلة من الأعضاء. ضيف أول مكان.", "No places added by members yet. Add the first one."), p.muted, 12f)
    }
}

@Composable
fun MapChip(on: Boolean, label: String, color: Long, onClick: () -> Unit) {
    val p = LocalPal.current
    val shape = RoundedCornerShape(99.dp)
    Row(Modifier.clip(shape).background(if (on) p.primary else p.soft).border(1.dp, if (on) p.primary else p.border, shape).clickable(onClick = onClick).padding(horizontal = 12.dp, vertical = 7.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        Box(Modifier.size(8.dp).clip(RoundedCornerShape(99.dp)).background(Color(color)))
        GText(label, if (on) Color.White else p.text, 12f)
    }
}

@Composable
fun MapLocButton() {
    val ctx = androidx.compose.ui.platform.LocalContext.current
    val hasRegistry = ctx as? androidx.activity.result.ActivityResultRegistryOwner != null
    val launcher = if (hasRegistry) androidx.activity.compose.rememberLauncherForActivityResult(
        androidx.activity.result.contract.ActivityResultContracts.RequestMultiplePermissions()
    ) { res ->
        if (res.values.any { it }) Loc.locate(ctx, { s -> LocUi.state = s }, { applyFix(it) })
        else LocUi.state = Loc.BLOCKED
    } else null
    Btn(if (LocUi.state == Loc.WORKING) t("جارٍ تحديد موقعك…", "Finding your location…") else t("موقعي الحالي", "My location"), false, {
        if (LocUi.state == Loc.WORKING) return@Btn
        when {
            !Loc.hasPermission(ctx) -> { if (launcher != null) launcher.launch(arrayOf(Loc.FINE, Loc.COARSE)) else LocUi.state = Loc.BLOCKED }
            !Loc.systemEnabled(ctx) -> LocUi.state = Loc.DISABLED
            else -> Loc.locate(ctx, { s -> LocUi.state = s }, { applyFix(it) })
        }
    })
}

/** Says exactly what to fix, with the button that fixes it - instead of one generic "could not find your location". */
@Composable
fun LocNotice() {
    val ctx = androidx.compose.ui.platform.LocalContext.current
    val p = LocalPal.current
    val st = LocUi.state
    if (st == Loc.IDLE || st == Loc.OK) return
    val (msg, action, run) = when (st) {
        Loc.WORKING -> Triple(t("بندور على موقعك… لو إحنا جوّه مبنى ممكن ياخد ثواني.", "Finding your position… indoors it can take a few seconds."), t("إلغاء", "Cancel"), { LocUi.state = Loc.IDLE })
        Loc.DISABLED -> Triple(t("الموقع مقفول من إعدادات الموبايل. فعّل الموقع، وبعدين اضغط \"موقعي الحالي\" تاني.", "Location is switched off in the phone settings. Turn it on, then tap My location again."), t("فتح إعدادات الموقع", "Open location settings"), { Loc.openLocationSettings(ctx) })
        Loc.BLOCKED -> Triple(t("إذن الموقع مرفوض. من إعدادات التطبيق فعّل \"الموقع\" ثم ارجع.", "Location permission is denied. In the app settings allow Location, then come back."), t("فتح إعدادات التطبيق", "Open app settings"), { Loc.openAppSettings(ctx) })
        Loc.NO_PERM -> Triple(t("محتاجين إذن الموقع عشان نعرف مكانك.", "We need location permission to find you."), t("إعادة المحاولة", "Try again"), { LocUi.state = Loc.IDLE })
        else -> Triple(t("مفيش إشارة موقع دلوقتي (غالبًا إحنا جوّه مبنى). جرّب عند شباك أو بره، أو اكتب مدينتك في البحث.", "No position signal right now (usually indoors). Try near a window or outside, or search for your city."), t("إعادة المحاولة", "Try again"), { LocUi.state = Loc.IDLE })
    }
    Row(Modifier.fillMaxWidth().padding(top = 8.dp).clip(RoundedCornerShape(12.dp)).background(p.soft).border(1.dp, p.border, RoundedCornerShape(12.dp)).padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        GText(msg, p.muted, 12.5f, modifier = Modifier.weight(1f))
        GText(action, p.primary, 12.5f, FontWeight.Bold, modifier = Modifier.clickable { run() })
    }
}

fun geoFixMap(ctx: android.content.Context) = Loc.locate(ctx, { s -> LocUi.state = s }, { applyFix(it) })

private fun applyFix(loc: android.location.Location) {
    MapRepo.pos = GeoPoint(loc.latitude, loc.longitude)
    MapRepo.center = MapRepo.pos!!; MapRepo.zoom = 14.0
    Ui.toast("تم تحديد موقعك. الموقع في الذاكرة فقط ولا يتحفظ ولا يتبعت لأي حد.", "Your location was found. It stays in memory only and is never saved or shared.")
    MapRepo.redraw()
}

@Composable
fun MapCanvas(scope: kotlinx.coroutines.CoroutineScope, go: (String) -> Unit) {
    val ver = MapRepo.version
    val dark = LocalPal.current.dark
    AndroidView(factory = { ctx ->
        val m = MapView(ctx)
        m.setTileSource(cartoTiles(dark))
        m.setMultiTouchControls(true)
        m.minZoomLevel = 2.0
        m.controller.setZoom(MapRepo.zoom); m.controller.setCenter(MapRepo.center)
        m.overlays.add(MapEventsOverlay(object : MapEventsReceiver {
            override fun singleTapConfirmedHelper(gp: GeoPoint): Boolean {
                if (MapRepo.pickMode) { MapRepo.pick = gp; MapRepo.pickMode = false; Ui.toast("تم تحديد النقطة على الخريطة.", "Pin set on the map."); MapRepo.redraw() }
                return true
            }
            override fun longPressHelper(gp: GeoPoint): Boolean = false
        }))
        MapRepo.map = m
        m
    }, update = { m ->
        m.controller.setCenter(MapRepo.center); m.controller.setZoom(MapRepo.zoom)
        m.overlays.removeAll { it is Marker }
        val ctx = m.context
        fun addMk(gp: GeoPoint, color: Long, big: Boolean, title: String, onTap: () -> Unit) {
            val mk = Marker(m); mk.position = gp; mk.title = title
            mk.icon = dot(color, big)
            mk.setAnchor(Marker.ANCHOR_CENTER, Marker.ANCHOR_CENTER)
            mk.setOnMarkerClickListener { _, _ -> onTap(); true }
            m.overlays.add(mk)
        }
        if (MapRepo.appOn) MapRepo.app?.forEach { pl ->
            addMk(GeoPoint(pl.lat, pl.lon), if (pl.status == "approved") 0xFF0F766E else 0xFF9CA3AF, true, pl.name) { MapRepo.card = pl }
        }
        MapRepo.osm.forEach { o -> addMk(GeoPoint(o.lat, o.lon), o.cat.color, false, o.name) { MapRepo.card = o } }
        if (MapRepo.jobsOn) JobsRepo.jobs.filter { it.lat != null && it.lon != null }.take(300).forEach { j -> addMk(GeoPoint(j.lat!!, j.lon!!), 0xFF2563EB, false, j.title) { MapRepo.card = j } }
        if (MapRepo.housingOn) HousingRepo.items.filter { it.lat != null && it.lon != null }.take(300).forEach { h -> addMk(GeoPoint(h.lat!!, h.lon!!), 0xFFD97706, false, h.title) { MapRepo.card = h } }
        MapRepo.pos?.let { addMk(it, 0xFF2563EB, false, t("موقعي", "My location")) {} }
        MapRepo.pick?.let { addMk(it, 0xFFF59E0B, true, "+") {} }
        m.invalidate()
    }, modifier = Modifier.fillMaxSize())
    DisposableEffect(Unit) { onDispose { MapRepo.map?.onDetach(); MapRepo.map = null } }
}

@Composable
fun MapCard(go: (String) -> Unit) {
    val p = LocalPal.current
    val c = MapRepo.card ?: return
    GCard {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            val title = when (c) { is MapRepo.Place -> c.name; is MapRepo.Osm -> c.name.ifEmpty { t("(بدون اسم في OpenStreetMap)", "(unnamed in OpenStreetMap)") }; is Job -> c.title; is Housing -> c.title; else -> "" }
            GText(title, p.text, 16f, FontWeight.Bold, Modifier.weight(1f))
            GText("✕", p.muted, 18f, modifier = Modifier.clickable { MapRepo.card = null }.padding(start = 8.dp))
        }
        when (c) {
            is MapRepo.Place -> {
                val ct = MapRepo.APP_CATS[c.category] ?: MapRepo.APP_CATS["other"]!!
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(vertical = 6.dp)) {
                    Badge(t(ct.first, ct.second))
                    if (c.status != "approved") Badge(t("قيد المراجعة", "Under review"))
                }
                GText(listOf(c.area, c.city, c.country).filter { it.isNotEmpty() }.joinToString(" - "), p.text, 13f)
                val d = MapRepo.distText(c.lat, c.lon); if (d.isNotEmpty()) GText(d, p.muted, 12f)
                if (c.description.isNotEmpty()) GText(c.description, p.text, 13f, lineHeight = 19f, modifier = Modifier.padding(top = 6.dp))
                if (c.contact.isNotEmpty()) GText(t("التواصل: ", "Contact: ") + c.contact, p.text, 13f, modifier = Modifier.padding(top = 4.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
                    if (c.website.startsWith("https://") || c.website.startsWith("http://")) Btn(t("الموقع", "Website"), false, { openUrl(c.website) })
                    Btn(t("افتح في خرائط جوجل", "Open in Google Maps"), false, { openUrl("https://www.google.com/maps/search/?api=1&query=" + c.lat + "," + c.lon) })
                }
            }
            is MapRepo.Osm -> {
                Row(modifier = Modifier.padding(vertical = 6.dp)) { Badge(MapRepo.catName(c.cat)) }
                val tg = c.tags
                val addr = listOfNotNull(tg.optString("addr:street").let { if (it.isEmpty()) null else it + (if (tg.optString("addr:housenumber").isNotEmpty()) " " + tg.optString("addr:housenumber") else "") }, tg.optString("addr:city").ifEmpty { null }).joinToString(", ")
                if (addr.isNotEmpty()) GText(addr, p.text, 13f)
                val d = MapRepo.distText(c.lat, c.lon); if (d.isNotEmpty()) GText(d, p.muted, 12f)
                if (tg.optString("opening_hours").isNotEmpty()) GText(t("المواعيد: ", "Hours: ") + tg.optString("opening_hours"), p.text, 13f)
                val ph = tg.optString("phone").ifEmpty { tg.optString("contact:phone") }
                if (ph.isNotEmpty()) GText(ph, p.text, 13f, modifier = Modifier.clickable { openUrl("tel:" + ph.replace(" ", "")) })
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
                    val web = tg.optString("website").ifEmpty { tg.optString("contact:website") }
                    if (web.startsWith("http")) Btn(t("الموقع", "Website"), false, { openUrl(web) })
                    Btn(t("افتح في خرائط جوجل", "Open in Google Maps"), false, { openUrl("https://www.google.com/maps/search/?api=1&query=" + c.lat + "," + c.lon) })
                }
            }
            is Job -> {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(vertical = 6.dp)) { Badge(t("وظيفة", "Job")) }
                GText(listOf(c.city, c.country).filter { it.isNotEmpty() }.joinToString(" - "), p.text, 13f)
                val extra = listOf(c.type, c.salary, c.hours).filter { it.isNotEmpty() }.joinToString(" | ")
                if (extra.isNotEmpty()) GText(extra, p.text, 13f, modifier = Modifier.padding(top = 4.dp))
                Btn(t("افتح التفاصيل", "Open details"), true, { Ui.show { JobDetail(c) } }, Modifier.padding(top = 8.dp))
            }
            is Housing -> {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(vertical = 6.dp)) { Badge(t("سكن", "Housing")) }
                GText(listOf(c.city, c.country).filter { it.isNotEmpty() }.joinToString(" - "), p.text, 13f)
                if (c.price.isNotEmpty()) GText(c.price, p.text, 13f, modifier = Modifier.padding(top = 4.dp))
                Btn(t("افتح التفاصيل", "Open details"), true, { Ui.show { HousingDetail(c) } }, Modifier.padding(top = 8.dp))
            }
        }
    }
}

@Composable
fun AddPlaceForm(scope: kotlinx.coroutines.CoroutineScope) {
    val p = LocalPal.current
    if (Sb.session == null) {
        ModalTitle(t("إضافة مكان", "Add a place"))
        GText(t("سجّل الدخول عشان تضيف مكان.", "Sign in to add a place."), p.muted, 14f, modifier = Modifier.padding(bottom = 10.dp))
        Btn(t("تسجيل الدخول", "Sign in"), true, { Ui.close(); showAuth("login") })
        return
    }
    val prof = App.profile
    var name by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("gathering") }
    var country by remember { mutableStateOf(prof?.country ?: "") }
    var city by remember { mutableStateOf(prof?.city ?: "") }
    var area by remember { mutableStateOf("") }
    var description by remember { mutableStateOf("") }
    var contact by remember { mutableStateOf("") }
    var website by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    ModalTitle(t("إضافة مكان", "Add a place"))
    InfoBox(t("بيظهر على الخريطة بعد موافقة الإدارة. ما تحطش عنوان بيتك أو بيانات حساسة.", "It shows on the map after admin approval. Do not add your home address or sensitive data."))
    Spacer(Modifier.height(8.dp))
    Field(t("الاسم", "Name") + " *") { TextBox(name, { name = it.take(120) }) }
    Field(t("النوع", "Type")) { GSelect(category, MapRepo.APP_CATS.keys.toList(), { category = it }) { k -> val v = MapRepo.APP_CATS[k]!!; t(v.first, v.second) } }
    Field(t("الدولة", "Country") + " *") { TextBox(country, { country = it.take(60) }) }
    Field(t("المدينة", "City") + " *") { TextBox(city, { city = it.take(80) }) }
    Field(t("المنطقة/الشارع", "Area/street")) { TextBox(area, { area = it.take(120) }) }
    Field(t("وصف", "Description")) { TextBox(description, { description = it.take(600) }) }
    Field(t("وسيلة تواصل (اختياري)", "Contact (optional)")) { TextBox(contact, { contact = it.take(200) }) }
    Field(t("الموقع الإلكتروني (اختياري، https)", "Website (optional, https)")) { TextBox(website, { website = it.take(300) }) }
    Field(t("مكانه على الخريطة", "Location on the map") + " *") {
        if (MapRepo.pick != null) GText(t("تم تحديد النقطة: ", "Pin set: ") + "%.4f, %.4f".format(MapRepo.pick!!.latitude, MapRepo.pick!!.longitude), p.okFg, 13f)
        else Btn(t("حدد على الخريطة", "Pick on the map"), false, { MapRepo.pickMode = true; Ui.close(); Ui.toast("اضغط على الخريطة في مكان المكان.", "Tap the map where the place is.") })
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
        Btn(t("إرسال للمراجعة", "Submit for review"), true, {
            if (busy) return@Btn
            if (name.trim().length < 2 || country.trim().isEmpty() || city.trim().isEmpty()) { Ui.toast("أكمل الاسم والدولة والمدينة.", "Complete the name, country and city."); return@Btn }
            if (MapRepo.pick == null) { Ui.toast("حدد النقطة على الخريطة الأول.", "Set the pin on the map first."); return@Btn }
            if (website.isNotEmpty() && !website.startsWith("https://")) { Ui.toast("الموقع لازم يبدأ بـ https://", "Website must start with https://"); return@Btn }
            busy = true
            scope.launch {
                val tok = withContext(Dispatchers.IO) { Sb.token() }
                if (tok == null) { busy = false; Ui.toast("سجّل الدخول من جديد.", "Sign in again."); return@launch }
                val body = JSONObject().put("user_id", Sb.session!!.userId).put("name", name.trim()).put("category", category)
                    .put("country", country.trim()).put("city", city.trim()).put("area", area.trim().ifEmpty { JSONObject.NULL })
                    .put("lat", MapRepo.pick!!.latitude).put("lon", MapRepo.pick!!.longitude)
                    .put("description", description.trim().ifEmpty { JSONObject.NULL }).put("contact", contact.trim().ifEmpty { JSONObject.NULL })
                    .put("website", website.trim().ifEmpty { JSONObject.NULL })
                val r = withContext(Dispatchers.IO) { Sb.fetch("/rest/v1/places", "POST", body, tok) }
                busy = false
                if (!r.ok) { Ui.toast(if (r.text.contains("rate_limit")) "وصلت للحد اليومي لإضافة الأماكن. جرّب بكرة." else "تعذّر الإرسال. جرّب تاني.", if (r.text.contains("rate_limit")) "Daily limit reached. Try tomorrow." else "Could not send. Try again."); return@launch }
                MapRepo.pick = null; MapRepo.app = null; MapRepo.loadApp(scope, true)
                Ui.close(); Ui.toast("تم الإرسال. هيظهر على الخريطة بعد موافقة الإدارة.", "Sent. It will show on the map after admin approval.")
            }
        })
        Btn(t("إلغاء", "Cancel"), false, { Ui.close() })
    }
}

/** Modern OSM-based basemap: CARTO Voyager by day, CARTO Dark Matter by night (same tiles the web is moving to). */
fun cartoTiles(dark: Boolean): org.osmdroid.tileprovider.tilesource.OnlineTileSourceBase {
    val dir = if (dark) "dark_all" else "rastertiles/voyager"
    val hosts = arrayOf("https://a.basemaps.cartocdn.com/$dir/", "https://b.basemaps.cartocdn.com/$dir/", "https://c.basemaps.cartocdn.com/$dir/")
    return org.osmdroid.tileprovider.tilesource.XYTileSource("carto-" + (if (dark) "dark" else "voyager"), 1, 19, 256, ".png", hosts, "© OpenStreetMap contributors © CARTO")
}
