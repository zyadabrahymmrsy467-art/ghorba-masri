package com.ghorbamasri.app

import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.graphics.drawscope.scale
import com.ghorbamasri.app.ui.*

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        App.init(applicationContext)
        setContent { Root() }
        DocNotif.check(this)
        Push.refreshToken()
        Push.sync()
        handleAuthIntent(intent)
        handlePush(intent)
    }
    override fun onNewIntent(intent: android.content.Intent) {
        super.onNewIntent(intent)
        handleAuthIntent(intent)
        handlePush(intent)
    }

    /** Tapping a push opens the screen the message points at. */
    private fun handlePush(i: android.content.Intent?) {
        val u = i?.getStringExtra("push_url") ?: return
        if (u.isEmpty()) return
        val frag = u.substringAfter('#', "").substringBefore('?')
        val route = when {
            frag.startsWith("docs") -> "docs"
            frag.startsWith("jobs") -> "jobs"
            frag.startsWith("housing") -> "housing"
            frag.startsWith("news") -> "news"
            frag.startsWith("prayer") -> "prayer"
            frag.startsWith("apps") -> "apps"
            else -> "inbox"
        }
        Nav.pushRoute = route
    }
    /** Supabase Google sign-in returns on ghorbamasri://auth#access_token=... (same session shape as the web app). */
    private fun handleAuthIntent(i: android.content.Intent?) {
        val u = i?.data ?: return
        if (u.scheme != "ghorbamasri" || u.host != "auth") return
        val frag = u.encodedFragment ?: return
        val kv = HashMap<String, String>()
        frag.split('&').forEach { val ix = it.indexOf('='); if (ix > 0) kv[it.substring(0, ix)] = android.net.Uri.decode(it.substring(ix + 1)) }
        val at = kv["access_token"] ?: return
        val rt = kv["refresh_token"] ?: ""
        val exp = System.currentTimeMillis() / 1000 + (kv["expires_in"]?.toLongOrNull() ?: 3600)
        Thread {
            val tok = "Bearer " + at
            val c = java.net.URL(Config.SB_URL + "/auth/v1/user").openConnection() as java.net.HttpURLConnection
            c.setRequestProperty("apikey", Config.SB_ANON); c.setRequestProperty("Authorization", tok)
            val txt = try { c.inputStream.bufferedReader().readText() } catch (e: Exception) { "" }
            val uo = try { org.json.JSONObject(txt) } catch (e: Exception) { null }
            if (uo != null && uo.has("id")) {
                val uid = uo.getString("id")
                var name = uo.optJSONObject("user_metadata")?.optString("display_name") ?: ""
                runOnUiThread {
                    Sb.save(Session(at, rt, exp, uid, name.ifEmpty { "عضو" }))
                    Ui.toast("تم تسجيل الدخول")
                }
            } else runOnUiThread { Ui.toast("تعذّر إكمال تسجيل الدخول بحساب Google") }
        }.start()
    }
}

/** Global navigation hook, for dialogs opened from any screen (e.g. the applications form from a job card). */
object Nav {
    var go: ((String) -> Unit)? = null
    var pushRoute: String? by mutableStateOf<String?>(null)
}

private val tabs = listOf("home" to ("الرئيسية" to "home"), "jobs" to ("وظائف" to "jobs"), "housing" to ("سكن" to "housing"),
    "map" to ("الخريطة" to "map"), "cities" to ("المجتمع" to "community"), "more" to ("المزيد" to "more"))

@Composable
fun Root() {
    val pal = rememberPal(App.theme)
    val dir = if (App.lang == "en") LayoutDirection.Ltr else LayoutDirection.Rtl
    CompositionLocalProvider(LocalPal provides pal, LocalLayoutDirection provides dir) {
        val ctx = LocalContext.current
        var splash by remember { mutableStateOf(true) }
        var view by remember { mutableStateOf("home") }
        Nav.go = { v -> view = v }
        LaunchedEffect(Nav.pushRoute) { Nav.pushRoute?.let { view = it; Nav.pushRoute = null } }
        val profile = App.profile
        val soon = { Toast.makeText(ctx, t("هذه الخاصية تُضاف في النسخة التجريبية القادمة", "This feature arrives in the next test build"), Toast.LENGTH_SHORT).show() }
        Box(Modifier.fillMaxSize().background(pal.bg)) {
            if (profile == null) {
                Column(Modifier.fillMaxSize().statusBarsPadding()) { OnboardingScreen(null, false, { App.saveProfile(it); if (it.assistantLang == "en") App.changeLang("en") }, {}) }
            } else if (view == "profile") {
                BackHandler { view = "home" }
                Column(Modifier.fillMaxSize().statusBarsPadding()) { OnboardingScreen(profile, true, { App.saveProfile(it); view = "home" }, { view = "home" }) }
            } else {
                BackHandler(enabled = view != "home") { view = "home" }
                Column(Modifier.fillMaxSize()) {
                    OfflineBar()
                    TopBar(pal, view, go = { view = it })
                    Box(Modifier.weight(1f)) {
                        when (view) {
                            "home" -> HomeScreen(profile, { view = it }, soon)
                            "account" -> AccountScreen({ view = it })
                            "apps" -> AppsScreen({ view = it })
                            "jobs" -> JobsScreen({ view = it })
                            "housing" -> HousingScreen({ view = it })
                            "services" -> ServicesScreen { view = it }
                            "svc" -> SvcScreen()
                            "lang" -> LangScreen()
                            "prayer" -> PrayerScreen()
                            "map" -> MapScreen({ view = it })
                            "news" -> NewsScreen()
                            "cities" -> CitiesScreen()
                            "community" -> CitiesScreen()
                            "world" -> WorldScreen()
                            "first30" -> First30Screen()
                            "country" -> CountryGuideScreen { view = it }
                            "scams" -> ScamsScreen()
                            "tips" -> TipsScreen()
                            "checklists" -> ChecklistsScreen()
                            "settings" -> SettingsScreen()
                            "more" -> MoreScreen({ view = it })
                            "saved" -> SavedScreen({ view = it })
                            "search" -> AdvSearchScreen({ view = it })
                            "support" -> SupportScreen()
                            "docs" -> DocsScreen()
                            "inbox" -> InboxScreen({ view = it })
                            "tools" -> ToolsScreen()
                            "assistant" -> AssistantScreen({ view = it })
                            "admin" -> AdminScreen()
                            else -> Placeholder(view)
                        }
                    }
                    BottomNav(pal, view) { view = it }
                }
            }
            if (profile != null && !App.welcomed && !splash) Welcome { App.setWelcomed() }
            if (splash) Splash { splash = false }
            ModalHost()
        }
    }
}

@Composable
fun TopBar(p: Pal, view: String, go: (String) -> Unit) {
    val ctx = LocalContext.current
    Row(Modifier.fillMaxWidth().shadow(4.dp, ambientColor = p.primary, spotColor = p.primary).background(Brush.linearGradient(p.topbar)).statusBarsPadding().padding(horizontal = 16.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Box(Modifier.size(30.dp)) {
                androidx.compose.foundation.Canvas(Modifier.fillMaxSize()) {
                    val s = size.width / 32f
                    scale(s, pivot = androidx.compose.ui.geometry.Offset.Zero) {
                        drawRoundRect(Color.White.copy(alpha = .17f), androidx.compose.ui.geometry.Offset(1.2f, 1.2f), androidx.compose.ui.geometry.Size(29.6f, 29.6f), androidx.compose.ui.geometry.CornerRadius(9f, 9f))
                        drawRoundRect(Color.White.copy(alpha = .34f), androidx.compose.ui.geometry.Offset(1.2f, 1.2f), androidx.compose.ui.geometry.Size(29.6f, 29.6f), androidx.compose.ui.geometry.CornerRadius(9f, 9f), style = androidx.compose.ui.graphics.drawscope.Stroke(1.2f))
                        val path = androidx.compose.ui.graphics.vector.PathParser().parsePathString("M10.5 24.2v-7.1a5.5 5.5 0 0 1 11 0v7.1").toPath()
                        drawPath(path, Color.White, style = androidx.compose.ui.graphics.drawscope.Stroke(2.1f, cap = androidx.compose.ui.graphics.StrokeCap.Round))
                        drawCircle(Color.White, 1.55f, androidx.compose.ui.geometry.Offset(16f, 8.4f))
                    }
                }
            }
            GText(t("غربة مصري", "Ghorba Masri"), Color.White, 21f, FontWeight.ExtraBold)
        }
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            IconBtn("bell") { go("inbox") }
            IconBtn("advsearch") { Toast.makeText(ctx, t("هذه الخاصية تُضاف في النسخة التجريبية القادمة", "This feature arrives in the next test build"), Toast.LENGTH_SHORT).show() }
            IconBtn(if (p.dark) "sun" else "moon") { App.changeTheme(if (p.dark) "light" else "dark") }
            IconBtn("settings") { go("settings") }
        }
    }
}

@Composable
fun IconBtn(icon: String, onClick: () -> Unit) {
    Box(Modifier.size(38.dp).clip(androidx.compose.foundation.shape.CircleShape).background(Color.White.copy(alpha = .15f)).clickable(onClick = onClick), contentAlignment = Alignment.Center) {
        GIcon(icon, Color.White, 19.dp)
    }
}

@Composable
fun BottomNav(p: Pal, view: String, go: (String) -> Unit) {
    val shape = RoundedCornerShape(topStart = 18.dp, topEnd = 18.dp)
    Row(Modifier.fillMaxWidth().shadow(10.dp, shape).background(p.card, shape).navigationBarsPadding().padding(vertical = 6.dp)) {
        tabs.forEach { (v, lab) ->
            val on = view == v
            val col = if (on) p.primary else p.muted
            Column(Modifier.weight(1f).clickable { go(v) }.padding(vertical = 6.dp, horizontal = 2.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(2.dp)) {
                GIcon(lab.second, col, 22.dp)
                GText(t(lab.first), col, 10.5f, if (on) FontWeight.ExtraBold else FontWeight.SemiBold, align = TextAlign.Center, maxLines = 1)
            }
        }
    }
}

@Composable
fun Placeholder(view: String) {
    val p = LocalPal.current
    Column(Modifier.fillMaxSize().padding(16.dp)) {
        GCard {
            GText(t("قيد البناء"), p.text, 18f, FontWeight.Bold)
            Spacer(Modifier.height(6.dp))
            GText(t("هذا القسم يُضاف في النسخة التجريبية القادمة. الصفحة الرئيسية والإعدادات جاهزة للتجربة."), p.muted, 14f)
        }
    }
}

@Composable fun TopBarPreview(p: Pal) = TopBar(p, "home") {}
@Composable fun BottomNavPreview(p: Pal) = BottomNav(p, "home") {}

/** Thin banner while the phone has no connection, like the web app's gmNet bar. */
fun isOnline(ctx: android.content.Context): Boolean {
    try {
        val cm = ctx.getSystemService(android.content.Context.CONNECTIVITY_SERVICE) as android.net.ConnectivityManager
        val n = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(n) ?: return false
        return caps.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_INTERNET)
    } catch (e: Exception) { return true }
}

@Composable
fun OfflineBar() {
    val ctx = LocalContext.current
    var online by remember { mutableStateOf(isOnline(ctx)) }
    DisposableEffect(Unit) {
        val cm = ctx.getSystemService(android.content.Context.CONNECTIVITY_SERVICE) as android.net.ConnectivityManager
        val cb = object : android.net.ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: android.net.Network) { online = true }
            override fun onLost(network: android.net.Network) { online = isOnline(ctx) }
            override fun onCapabilitiesChanged(network: android.net.Network, caps: android.net.NetworkCapabilities) {
                online = caps.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_INTERNET)
            }
        }
        try { cm.registerDefaultNetworkCallback(cb) } catch (e: Exception) {}
        onDispose { try { cm.unregisterNetworkCallback(cb) } catch (e: Exception) {} }
    }
    if (online) return
    val p = LocalPal.current
    Row(Modifier.fillMaxWidth().background(p.warnBg).padding(horizontal = 12.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        GText(t("الاتصال ضعيف أو مقطوع. بتشوف آخر نسخة محفوظة على جهازك."), p.warnFg, 12f, modifier = Modifier.weight(1f))
        Btn(t("جرّب تاني"), false, { online = isOnline(ctx) })
    }
}
