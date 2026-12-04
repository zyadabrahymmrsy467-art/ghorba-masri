package com.ghorbamasri.app

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.background
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.ghorbamasri.app.ui.*
import org.junit.Rule
import org.junit.Test

class PreviewTest {
    @get:Rule val paparazzi = Paparazzi(deviceConfig = DeviceConfig.PIXEL_5.copy(screenHeight = 2000, softButtons = false))

    private fun shot(name: String, lang: String, dark: Boolean, body: @androidx.compose.runtime.Composable (Profile) -> Unit) {
        App.init(paparazzi.context)
        App.lang = lang
        val prof = Profile("QA Test", "ألمانيا", "برلين", "", "", "", "غير محدد", true, true, lang)
        Feed.jobs = listOf(
            Job("1", "Fachkraft Lager", "ألمانيا", "برلين", "", "Vollzeit", "2800 EUR", "", System.currentTimeMillis() - 3600000, "", true, true, "Beispiel GmbH", "https://example.com", false, "Arbeitsagentur"),
            Job("2", "عامل مطعم", "ألمانيا", "برلين", "المطاعم والكافيهات", "دوام كامل", "1800 يورو", "40 ساعة", System.currentTimeMillis() - 86400000 * 2, "Ahmed", true, false, "", "", false, ""))
        Feed.housing = listOf(Housing("h1", "غرفة في برلين", "ألمانيا", "برلين", "غرفة", "450 يورو", emptyList(), 1, 18, "2026-12-15", "yes", "Mona", false, System.currentTimeMillis() - 7200000))
        val pal = if (dark) DarkPal else LightPal
        paparazzi.snapshot(name = name) {
            CompositionLocalProvider(LocalPal provides pal, LocalLayoutDirection provides (if (lang == "en") LayoutDirection.Ltr else LayoutDirection.Rtl)) {
                Column(Modifier.fillMaxSize().background(pal.bg)) {
                    TopBarPreview(pal)
                    Box(Modifier.weight(1f)) { body(prof) }
                    BottomNavPreview(pal)
                }
            }
        }
    }
    private fun jobsBody(scroll: Int): @androidx.compose.runtime.Composable (Profile) -> Unit = {
        JobsRepo.jobs.clear(); Feed.jobs?.let { JobsRepo.jobs.addAll(it) }; JobsRepo.loadedAt = System.currentTimeMillis()
        JobsRepo.status.clear()
        JobsRepo.status.add(SrcStatus("aa", "Arbeitsagentur", "ألمانيا", System.currentTimeMillis() - 7200000, true))
        JobsRepo.status.add(SrcStatus("adz", "Adzuna", "النمسا", System.currentTimeMillis() - 86400000, true))
        JobsScreen({}, scroll)
    }
    @Test fun jobsArLight() = shot("jobs_ar_light", "ar", false, jobsBody(0))
    @Test fun jobsArLight2() = shot("jobs_ar_light_scrolled", "ar", false, jobsBody(900))
    @Test fun jobsEnDark() = shot("jobs_en_dark", "en", true, jobsBody(0))
    @Test fun jobsArResults() = shot("jobs_ar_results", "ar", false, jobsBody(1650))
    @Test fun jobsEnResults() = shot("jobs_en_results", "en", false, jobsBody(1700))
    private fun housingBody(scroll: Int): @androidx.compose.runtime.Composable (Profile) -> Unit = {
        HousingRepo.items.clear(); HousingRepo.items.addAll(Feed.housing ?: emptyList()); HousingRepo.loadedAt = System.currentTimeMillis()
        HousingScreen({}, scroll, preview = true)
    }
    @Test fun housingArLight() = shot("housing_ar_light", "ar", false, housingBody(0))
    @Test fun housingArResults() = shot("housing_ar_results", "ar", false, housingBody(1250))
    @Test fun housingEnDark() = shot("housing_en_dark", "en", true, housingBody(1250))
    @Test fun housingSourcesAr() = shot("housing_sources_ar", "ar", false) { Column { HousingSources(true) } }
    @Test fun expatQaAr() = shot("expat_qa_ar", "ar", false) { Column { ExpatQA(true) } }
    @Test fun groupsAr() = shot("groups_ar", "ar", false) { Column { GroupsBlock() } }
    @Test fun servicesAr() = shot("services_ar", "ar", false) { ServicesScreen {} }
    @Test fun first30Ar() = shot("first30_ar", "ar", false) { First30Screen() }
    @Test fun countryEn() = shot("country_en_dark", "en", true) { CountryGuideScreen {} }
    @Test fun scamsAr() = shot("scams_ar", "ar", false) { ScamsScreen() }
    @Test fun checklistsAr() = shot("checklists_ar", "ar", false) { ChecklistsScreen() }
    @Test fun checklistsEnDark() = shot("checklists_en_dark", "en", true) { ChecklistsScreen() }
    @Test fun homeArLight() = shot("home_ar_light", "ar", false) { HomeScreen(it, {}, {}) }
    @Test fun homeArLight2() = shot("home_ar_light_scrolled", "ar", false) { HomeScreen(it, {}, {}, 1300) }
    @Test fun homeEnDark2() = shot("home_en_dark_scrolled", "en", true) { HomeScreen(it, {}, {}, 1300) }
    @Test fun homeEnDark() = shot("home_en_dark", "en", true) { HomeScreen(it, {}, {}) }
    @Test fun onboardAr() = shot("onboard_ar_light", "ar", false) { OnboardingScreen(null, false, {}, {}) }
    private fun svcBody(scroll: Int, detail: Boolean): @androidx.compose.runtime.Composable (Profile) -> Unit = {
        if (SvcRepo.data == null) SvcRepo.data = org.json.JSONObject(paparazzi.context.assets.open("guides.json").bufferedReader().readText())
        SvcRepo.country = ""
        val first = SvcRepo.current()?.optJSONArray("services")?.optJSONObject(0)
        SvcRepo.openId = if (detail) first?.optString("id")?.trim() else null
        SvcScreen(scroll)
    }
    @Test fun svcArList() = shot("svc_ar_light", "ar", false, svcBody(0, false))
    @Test fun svcEnList() = shot("svc_en_dark", "en", true, svcBody(0, false))
    @Test fun svcArDetail() = shot("svc_ar_detail", "ar", false, svcBody(0, true))
    @Test fun svcEnDetail() = shot("svc_en_detail_dark", "en", true, svcBody(0, true))
    private fun langBody(mode: String, scroll: Int = 0): @androidx.compose.runtime.Composable (Profile) -> Unit = {
        if (LngRepo.data == null) LngRepo.data = org.json.JSONObject(paparazzi.context.assets.open("language-content.json").bufferedReader().readText())
        LngRepo.course = "it"; LngRepo.screen = if (mode == "phrase") "phrase" else "list"; LngRepo.quiz = null
        val c = LngRepo.current()!!
        LngRepo.unit = if (mode == "unit" || mode == "quiz") LngRepo.uid(LngRepo.allUnits(c)[0].unit) else ""
        if (mode == "quiz") { val ex = LngRepo.exercises(LngRepo.allUnits(c)[0].unit); LngRepo.quiz = LngRepo.Quiz(ex.size, 0, 1, 0) }
        LangScreen(scroll)
    }
    @Test fun langArList() = shot("lang_ar_list", "ar", false, langBody("list"))
    @Test fun langEnList() = shot("lang_en_dark", "en", true, langBody("list"))
    @Test fun langArUnit() = shot("lang_ar_unit", "ar", false, langBody("unit"))
    @Test fun langEnQuiz() = shot("lang_en_quiz_dark", "en", true, langBody("quiz", 1500))
    @Test fun langArPhrase() = shot("lang_ar_phrase", "ar", false, langBody("phrase"))
    @Test fun prayerArLight() = shot("prayer_ar_light", "ar", false) { App.profile = it; PrayerScreen() }
    @Test fun prayerEnDark() = shot("prayer_en_dark", "en", true) { App.profile = it; PrayerScreen(1200) }
    @Test fun mapArPanel() = shot("map_ar_panel", "ar", false) {
        MapRepo.sel["mosque"] = true; MapRepo.sel["restaurant"] = true
        MapRepo.results = listOf(MapRepo.SearchRes("برلين، ألمانيا", 52.52, 13.405))
        MapRepo.card = MapRepo.Place(org.json.JSONObject("""{"id":"1","name":"مكان تجمع المصريين في برلين","category":"gathering","country":"ألمانيا","city":"برلين","area":"نيوكولن","lat":52.48,"lon":13.43,"description":"كافيه وتجمع أسبوعي للمصريين","contact":"0100 1234567","website":"https://example.com","status":"approved","user_id":"u"}"""))
        Column { MapPanel(rememberCoroutineScope()); MapCard {} }
    }
    @Test fun mapEnCard() = shot("map_en_card_dark", "en", true) {
        MapRepo.card = MapRepo.Osm("n/1", 52.5, 13.4, "Al Salam", MapRepo.CATS[5], org.json.JSONObject("""{"amenity":"place_of_worship","religion":"muslim","addr:street":"Sonnenallee","addr:housenumber":"12","opening_hours":"Mo-Su 09:00-22:00","phone":"+49 30 123456"}"""))
        MapCard {}
    }
    private fun seedNews() {
        NewsRepo.tab = "all"; NewsRepo.country = ""; NewsRepo.loading = false; NewsRepo.error = ""
        NewsRepo.cache.clear()
        val f = NewsRepo.feeds()[0]
        NewsRepo.cache[f.key] = System.currentTimeMillis() - 300000 to listOf(
            NewsRepo.Item(f.key + "-0", "news", "egypt", "", "", "", "", "مصر تعلن عن مشروعات جديدة في قطاع الإسكان", "أعلنت الحكومة المصرية عن حزمة مشروعات...", "اليوم السابع", System.currentTimeMillis() - 3600000, "", true, false),
            NewsRepo.Item(f.key + "-1", "news", "egypt", "", "", "", "", "أسعار الذهب اليوم في مصر", "", "اليوم السابع", System.currentTimeMillis() - 7200000, "https://example.com", true, false))
        val f2 = NewsRepo.feeds().last()
        NewsRepo.cache[f2.key] = System.currentTimeMillis() - 600000 to listOf(
            NewsRepo.Item(f2.key + "-0", "news", "abroad", "ألمانيا", "", "", "", "تسهيلات جديدة للمصريين في ألمانيا", "", "Google News", System.currentTimeMillis() - 5400000, "https://example.com", true, false))
    }
    @Test fun newsAr() = shot("news_ar_light", "ar", false) { seedNews(); NewsScreen() }
    @Test fun newsEnDark() = shot("news_en_dark", "en", true) { seedNews(); NewsScreen(1100) }
    @Test fun citiesAr() = shot("cities_ar_light", "ar", false) {
        CityRepo.tab = "برلين"; CityRepo.failed = false; CityRepo.loading = false
        CityRepo.posts = listOf(
            CityRepo.Post(org.json.JSONObject("""{"id":"q1","body":"حد يعرف أسرع طريقة لحجز موعد في البلدية؟","created_at":"2026-12-04T15:00:00Z","user_id":"u2","profiles":{"display_name":"أحمد"}}""")),
            CityRepo.Post(org.json.JSONObject("""{"id":"q2","body":"أفضل مكان لشراء مستلزمات المطبخ بسعر كويس؟","created_at":"2026-12-03T10:00:00Z","user_id":"u3","profiles":{"display_name":"منى"}}""")))
        CityRepo.answers = mapOf("q1" to listOf(CityRepo.Post(org.json.JSONObject("""{"id":"a1","post_id":"q1","body":"سجّل من الموقع الرسمي بدري","created_at":"2026-12-04T16:00:00Z","user_id":"u4","profiles":{"display_name":"كريم"}}"""))))
        CityRepo.openQ["q1"] = true
        CitiesScreen()
    }
    @Test fun citiesEnDark() = shot("cities_en_dark", "en", true) { CityRepo.tab = "برلين"; CitiesScreen(900) }
    @Test fun worldAr() = shot("world_ar_light", "ar", false) {
        WorldRepo.country = ""
        WorldRepo.seed = listOf(
            WorldRepo.Post(org.json.JSONObject().put("id","w1").put("kind","post").put("author","QA Test (أنت)").put("country","ألمانيا").put("city","برلين").put("body","وصلت ألمانيا من شهر، نصيحتي لأي حد جديد: ابدأوا الأوراق بدري.").put("likes",3).put("likedByMe",true).put("createdAt",System.currentTimeMillis()-3600000)),
            WorldRepo.Post(org.json.JSONObject().put("id","w2").put("kind","news").put("author","أحمد").put("country","السعودية").put("city","").put("body","تحديثات جديدة في نظام الإقامات.").put("likes",1).put("likedByMe",false).put("createdAt",System.currentTimeMillis()-7200000)))
        WorldScreen()
    }
    @Test fun worldEnDark() = shot("world_en_dark", "en", true) { WorldScreen(600) }
    private fun seedSession() {
        Sb.session = Session("qa-token", "qa-refresh", System.currentTimeMillis() / 1000 + 3600, "u-qa", "QA Test")
    }
    private fun apJson(id: String, title: String, company: String, country: String, city: String, st: String, applied: String, iv: Long?, notes: String) = org.json.JSONObject()
        .put("id", id).put("title", title).put("company", company).put("country", country).put("city", city)
        .put("status", st).put("applied_on", applied)
        .put("interview_at", if (iv == null) org.json.JSONObject.NULL else java.time.Instant.ofEpochMilli(iv).toString())
        .put("notes", notes)
    private fun seedApps(empty: Boolean) {
        seedSession()
        AppsRepo.uid = "u-qa"; AppsRepo.failed = false; AppsRepo.at = System.currentTimeMillis(); AppsRepo.remind = true; AppsRepo.filter = "all"
        AppsRepo.data = if (empty) emptyList() else listOf(
            AppsRepo.Ap(apJson("1", "Fachkraft Lager", "Beispiel GmbH", "ألمانيا", "برلين", "interview", "2026-11-28", System.currentTimeMillis() + 86400000L * 2, "المقابلة في الفرع الرئيسي، اطلب Herr Klein")),
            AppsRepo.Ap(apJson("2", "عامل مطعم", "مطعم الشام", "ألمانيا", "هامبورغ", "applied", "2026-12-01", null, "")),
            AppsRepo.Ap(apJson("3", "مساعد مستودع", "Logistik AG", "ألمانيا", "ميونخ", "rejected", "2026-11-20", null, "رفضوا بعد أسبوع من المقابلة")),
            AppsRepo.Ap(apJson("4", "مترجم", "Studio X", "ألمانيا", "كولونيا", "offer", "2026-11-10", null, "")))
    }
    @Test fun appsArLight() = shot("apps_ar_light", "ar", false) { seedApps(false); AppsScreen({}, 0) }
    @Test fun appsArScrolled() = shot("apps_ar_scrolled", "ar", false) { seedApps(false); AppsScreen({}, 620) }
    @Test fun appsEnDark() = shot("apps_en_dark", "en", true) { seedApps(false); AppsScreen({}, 0) }
    @Test fun appsEnFiltered() = shot("apps_en_filtered", "en", false) { seedApps(false); AppsRepo.filter = "interview"; AppsScreen({}, 0) }
    @Test fun appsEmptyAr() = shot("apps_ar_empty", "ar", false) { seedApps(true); AppsScreen({}, 0) }
    @Test fun apFormAr() = shot("apform_ar_light", "ar", false) {
        seedSession(); Column(Modifier.padding(16.dp)) { ApForm("", ApSeed(title = "عامل مطعم", company = "مطعم الشام", country = "ألمانيا", city = "هامبورغ"), {}) }
    }
    @Test fun accountAr() = shot("account_ar_light", "ar", false) {
        seedSession()
        AccountRepo.uid = "u-qa"; AccountRepo.failed = false; AccountRepo.at = System.currentTimeMillis(); AccountRepo.avatar = ""
        AccountRepo.data = mapOf(
            "posts" to listOf(AccountRepo.Row(org.json.JSONObject().put("id", "p1").put("body", "حد يعرف أسرع طريقة لحجز موعد في البلدية؟").put("city", "برلين").put("created_at", "2026-12-04T15:00:00Z"))),
            "answers" to listOf(AccountRepo.Row(org.json.JSONObject().put("id", "a1").put("body", "سجّل من الموقع الرسمي بدري").put("created_at", "2026-12-03T10:00:00Z"))),
            "jobs" to listOf(AccountRepo.Row(org.json.JSONObject().put("id", "j1").put("title", "عامل مطعم").put("city", "برلين").put("country", "ألمانيا").put("created_at", "2026-12-02T09:00:00Z"))),
            "housing" to emptyList())
        AccountScreen({}, 0)
    }
    @Test fun accountEnDark() = shot("account_en_dark", "en", true) { seedSession(); AccountRepo.data = emptyMap(); AccountScreen({}, 0) }
    @Test fun cityPickAr() = shot("citypick_ar_light", "ar", false) { Column(Modifier.padding(16.dp)) { WorldCities.load(paparazzi.context); CityPickForm("ألمانيا") } }
    @Test fun moreAr() = shot("more_ar_light", "ar", false) { MoreScreen({}, 0) }
    @Test fun moreEnDark() = shot("more_en_dark", "en", true) { MoreScreen({}, 500) }
    @Test fun settingsAr() = shot("settings_ar_light", "ar", false) { SettingsScreen(0) }
    @Test fun savedAr() = shot("saved_ar_light", "ar", false) {
        Store.saved.clear()
        Store.saved.add(SavedItem("s1", "job", "1", System.currentTimeMillis()))
        Store.saved.add(SavedItem("s2", "housing", "h1", System.currentTimeMillis() - 60000))
        Store.saved.add(SavedItem("s3", "news", "n-missing", System.currentTimeMillis() - 120000))
        JobsRepo.jobs.clear(); Feed.jobs?.let { JobsRepo.jobs.addAll(it) }
        HousingRepo.items.clear(); Feed.housing?.let { HousingRepo.items.addAll(it) }
        SavedScreen({}, 0)
    }
    @Test fun savedEnDark() = shot("saved_en_dark", "en", true) { SavedScreen({}, 260) }
    @Test fun searchAr() = shot("search_ar_light", "ar", false) {
        JobsRepo.jobs.clear(); Feed.jobs?.let { JobsRepo.jobs.addAll(it) }
        HousingRepo.items.clear(); Feed.housing?.let { HousingRepo.items.addAll(it) }
        AdvSearchScreen({}, 0, "برلين")
    }
    @Test fun searchEnDark() = shot("search_en_dark", "en", true) { AdvSearchScreen({}, 620, "برلين") }
    @Test fun supportAr() = shot("support_ar_light", "ar", false) { SupportScreen(0) }
    @Test fun supportEnDark() = shot("support_en_dark", "en", true) { SupportScreen(520) }
    private fun seedDocs() {
        DocsRepo.loadedOnce = true
        DocsRepo.docs = listOf(
            DocsRepo.Doc(org.json.JSONObject().put("id", "d1").put("type", "إقامة").put("name", "إقامة ألمانيا").put("expiry", "2026-12-20").put("notes", "التجديد في مكتب الأجانب").put("createdAt", 1L)),
            DocsRepo.Doc(org.json.JSONObject().put("id", "d2").put("type", "جواز سفر").put("name", "").put("expiry", "2028-05-10").put("notes", "").put("createdAt", 2L)),
            DocsRepo.Doc(org.json.JSONObject().put("id", "d3").put("type", "تأمين").put("name", "تأمين صحي").put("expiry", "2026-11-01").put("notes", "").put("createdAt", 3L)))
    }
    @Test fun docsAr() = shot("docs_ar_light", "ar", false) { seedDocs(); DocsScreen(0) }
    @Test fun docsEnDark() = shot("docs_en_dark", "en", true) { seedDocs(); DocsScreen(300) }
    @Test fun docFormAr() = shot("docform_ar_light", "ar", false) { Column(Modifier.padding(16.dp)) { DocForm(null) } }
    @Test fun inboxAr() = shot("inbox_ar_light", "ar", false) {
        seedSession(); seedDocs()
        AppsRepo.data = listOf(AppsRepo.Ap(apJson("1", "Fachkraft Lager", "Beispiel GmbH", "ألمانيا", "برلين", "interview", "2026-11-28", System.currentTimeMillis() + 86400000L * 2, "")))
        InboxScreen({}, 0)
    }
    @Test fun inboxEnDark() = shot("inbox_en_dark", "en", true) { seedDocs(); InboxScreen({}, 260) }
    @Test fun toolsGuideAr() = shot("tools_guide_ar", "ar", false) { ToolsStore.loaded = true; ToolsStore.expenses = emptyList(); ToolsStore.tasks = emptyList(); ToolsScreen(0, "guide") }
    @Test fun toolsExpensesAr() = shot("tools_expenses_ar", "ar", false) {
        ToolsStore.loaded = true
        ToolsStore.expenses = listOf(
            org.json.JSONObject().put("id", "e1").put("desc", "إيجار الشهر").put("amount", 450.0),
            org.json.JSONObject().put("id", "e2").put("desc", "مواصلات").put("amount", 49.5))
        ToolsStore.tasks = emptyList()
        ToolsScreen(0, "expenses")
    }
    @Test fun toolsTasksEnDark() = shot("tools_tasks_en_dark", "en", true) {
        ToolsStore.loaded = true
        ToolsStore.tasks = listOf(
            org.json.JSONObject().put("id", "t1").put("title", "حجز موعد البلدية").put("done", true),
            org.json.JSONObject().put("id", "t2").put("title", "فتح حساب بنكي").put("done", false))
        ToolsScreen(0, "tasks")
    }
    @Test fun toolsSavedAr() = shot("tools_saved_ar", "ar", false) {
        Store.saved.clear()
        Store.saved.add(SavedItem("s1", "job", "1", System.currentTimeMillis()))
        Store.saved.add(SavedItem("s2", "housing", "h1", System.currentTimeMillis()))
        JobsRepo.jobs.clear(); Feed.jobs?.let { JobsRepo.jobs.addAll(it) }
        HousingRepo.items.clear(); Feed.housing?.let { HousingRepo.items.addAll(it) }
        ToolsScreen(0, "saved")
    }
    @Test fun assistantAr() = shot("assistant_ar_light", "ar", false) {
        Asst.busy = false
        Asst.chat = listOf(
            Msg("user", "خطوات تصريح الإقامة"),
            Msg("bot", "خطوات تصريح الإقامة تختلف حسب الدولة، لكن الأساسيات واحدة: 1) سجّل عنوانك في البلدية. 2) احجز موعد في مكتب الأجانب. 3) خد معاك الجواز وعقد العمل وإثبات السكن والتأمين الصحي. راجع دليل الدولة في التطبيق."))
        AssistantScreen({}, 0)
    }
    @Test fun assistantEnDark() = shot("assistant_en_dark", "en", true) {
        Asst.busy = false
        Asst.chat = listOf(Msg("user", "Residence permit steps"), Msg("bot", "", noKey = true))
        AssistantScreen({}, 0)
    }
    @Test fun adminStatsAr() = shot("admin_stats_ar", "ar", false) {
        seedSession(); AdminRepo.uid = "u-qa"; AdminRepo.isAdmin = true; AdminRepo.tab = "stats"; AdminRepo.err = ""; AdminRepo.loading = false
        AdminRepo.stats = org.json.JSONObject().put("users", 128).put("users_7d", 14).put("posts", 96).put("answers", 41).put("jobs", 23)
            .put("housing", 18).put("reports", 6).put("hidden", 2).put("feedback", 9).put("applications", 37).put("alert_subs", 52).put("imported_jobs", 1240).put("banned", 3)
        AdminRepo.list = null
        AdminScreen(0)
    }
    @Test fun adminReportsEnDark() = shot("admin_reports_en_dark", "en", true) {
        seedSession(); AdminRepo.uid = "u-qa"; AdminRepo.isAdmin = true; AdminRepo.tab = "reports"; AdminRepo.err = ""; AdminRepo.stats = null
        AdminRepo.list = org.json.JSONArray().put(org.json.JSONObject().put("target_type", "post").put("target_id", "p1").put("author_name", "أحمد")
            .put("author_id", "u2").put("report_count", 3).put("hidden", true).put("snippet", "منشور فيه إعلان مشبوه عن تحويل أموال").put("created_at", "2026-12-04T12:00:00Z"))
        AdminScreen(0)
    }
    @Test fun welcomeEnLight() = shot("welcome_en_light", "en", false) { Welcome {} }
    @Test fun tipsAr() = shot("tips_ar_light", "ar", false) { TipsScreen(0) }
    @Test fun tipsEnDark() = shot("tips_en_dark", "en", true) { TipsScreen(0) }
    @Test fun servicesEnDark() = shot("services_en_dark", "en", true) { ServicesScreen {} }
    @Test fun onboardingAr() = shot("onboarding_ar", "ar", false) { OnboardingScreen(null, false, {}, {}) }
    @Test fun onboardingEnDark() = shot("onboarding_en_dark", "en", true) { OnboardingScreen(null, false, {}, {}) }
    @Test fun settingsEnDark() = shot("settings_en_dark", "en", true) { SettingsScreen(0) }
    @Test fun privacyAr() = shot("privacy_ar", "ar", false) { PrivacyNote() }
    @Test fun authBannerAr() = shot("auth_banner_ar", "ar", false) {
        Sb.session = null
        Column(Modifier.fillMaxWidth().padding(12.dp)) { AuthBanner(); Spacer(Modifier.height(10.dp)) }
    }
    @Test fun adminTeamHousingAr() = shot("admin_team_ar", "ar", false) {
        seedSession(); AdminRepo.uid = "u-qa"; AdminRepo.isAdmin = true; AdminRepo.tab = "stats"; AdminRepo.err = ""; AdminRepo.loading = false
        AdminRepo.stats = org.json.JSONObject().put("users", 128).put("posts", 96).put("housing", 18).put("reports", 6)
        AdminRepo.list = null
        AdminScreen(0)
    }
}
