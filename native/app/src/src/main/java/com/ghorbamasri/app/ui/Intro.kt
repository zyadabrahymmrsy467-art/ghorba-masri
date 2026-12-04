@file:OptIn(androidx.compose.foundation.ExperimentalFoundationApi::class)
package com.ghorbamasri.app.ui

import androidx.compose.animation.core.*
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.ghorbamasri.app.*
import com.ghorbamasri.app.R
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun Splash(onDone: () -> Unit) {
    var out by remember { mutableStateOf(false) }
    val a by animateFloatAsState(if (out) 0f else 1f, tween(450), label = "s")
    LaunchedEffect(Unit) { delay(1300); out = true; delay(460); onDone() }
    val dark = LocalPal.current.dark
    val cols = if (dark) listOf(Color(0xFF0A2F2C), Color(0xFF0D3D3A), Color(0xFF0F4F4A)) else listOf(Color(0xFF0B5D57), Color(0xFF0F766E), Color(0xFF14958A))
    Column(Modifier.fillMaxSize().alpha(a).background(Brush.linearGradient(cols)).padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
        Image(painterResource(R.drawable.splash_icon), null, Modifier.size(112.dp).clip(RoundedCornerShape(26.dp)))
        Spacer(Modifier.height(14.dp))
        GText(t("غربة مصري", "Ghorba Masri"), Color.White, 30f, FontWeight.ExtraBold, align = TextAlign.Center)
        Spacer(Modifier.height(14.dp))
        GText(t("وظائف وسكن وخريطة ومواقيت صلاة ومعلومات رسمية للمصريين في الخارج", "Jobs, housing, map, prayer times and official info for Egyptians abroad"),
            Color.White.copy(alpha = .88f), 15f, modifier = Modifier.widthIn(max = 300.dp), align = TextAlign.Center)
    }
}

private class Card(val icon: String, val ar: String, val arP: String, val en: String, val enP: String)

@Composable
fun Welcome(onDone: () -> Unit) {
    val p = LocalPal.current
    val cards = listOf(
        Card("jobs", "وظائف حقيقية", "إعلانات من مصادر منشورة، مع رابط الإعلان الأصلي.", "Real jobs", "Listings from published sources, each linked to the original ad."),
        Card("housing", "سكن وإعلانات الأعضاء", "روابط لمواقع عقارية معروفة، وإعلانات من مجتمع التطبيق.", "Housing", "Links to known property sites, plus listings from members."),
        Card("map", "خريطة وصلاة وإجراءات", "أماكن مهمة حولك، مواقيت الصلاة، وقوائم خطوات للإقامة والسفر.", "Map, prayer, checklists", "Useful places near you, prayer times, and step-by-step checklists."))
    val pager = rememberPagerState { cards.size }
    val scope = rememberCoroutineScope()
    Column(Modifier.fillMaxSize().background(p.bg)) {
        Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.CenterEnd) {
            GText(t("تخطي", "Skip"), p.primary, 15f, FontWeight.Bold, Modifier.clickable { onDone() }.padding(horizontal = 30.dp, vertical = 24.dp))
        }
        HorizontalPager(pager, Modifier.weight(1f)) { i ->
            val c = cards[i]
            Column(Modifier.fillMaxSize().padding(horizontal = 28.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(16.dp, Alignment.CenterVertically)) {
                Box(Modifier.size(104.dp).clip(RoundedCornerShape(28.dp)).background(p.primarySoft), contentAlignment = Alignment.Center) { GIcon(c.icon, p.primary, 56.dp) }
                GText(t(c.ar, c.en), p.text, 24f, FontWeight.ExtraBold, align = TextAlign.Center)
                GText(t(c.arP, c.enP), p.muted, 16f, modifier = Modifier.widthIn(max = 320.dp), align = TextAlign.Center, lineHeight = 27f)
            }
        }
        Row(Modifier.fillMaxWidth().padding(start = 22.dp, end = 22.dp, top = 12.dp, bottom = 26.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                cards.indices.forEach { i -> Box(Modifier.height(8.dp).width(if (pager.currentPage == i) 22.dp else 8.dp).clip(RoundedCornerShape(6.dp)).background(if (pager.currentPage == i) p.primary else p.border)) }
            }
            val last = pager.currentPage == cards.size - 1
            Box(Modifier.widthIn(min = 110.dp).clip(RoundedCornerShape(14.dp)).background(p.primary).clickable { if (last) onDone() else scope.launch { pager.animateScrollToPage(pager.currentPage + 1) } }.padding(horizontal = 26.dp, vertical = 12.dp), contentAlignment = Alignment.Center) {
                GText(t(if (last) "ابدأ" else "التالي", if (last) "Start" else "Next"), Color.White, 16f, FontWeight.Bold)
            }
        }
    }
}
