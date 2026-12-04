package com.ghorbamasri.app.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.Canvas
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

class Pal(
    val dark: Boolean,
    val bg: Color, val card: Color, val primary: Color, val primaryD: Color, val primarySoft: Color,
    val text: Color, val muted: Color, val border: Color, val soft: Color, val text2: Color,
    val danger: Color, val warnBg: Color, val warnFg: Color, val warnBd: Color,
    val okBg: Color, val okFg: Color, val remBg: Color, val remFg: Color,
    val cardBorder: Color, val topbar: List<Color>, val hero: List<Color>
)

val LightPal = Pal(false,
    Color(0xFFF4F6F8), Color.White, Color(0xFF0F766E), Color(0xFF0B5D57), Color(0xFFCCFBF1),
    Color(0xFF111827), Color(0xFF6B7280), Color(0xFFE5E7EB), Color(0xFFF3F4F6), Color(0xFF374151),
    Color(0xFFDC2626), Color(0xFFFEF3C7), Color(0xFF92400E), Color(0xFFFDE68A),
    Color(0xFFDCFCE7), Color(0xFF166534), Color(0xFFDBEAFE), Color(0xFF1E40AF),
    Color(0x0D0F172A), listOf(Color(0xFF0F766E), Color(0xFF0E8F84)), listOf(Color(0xFF0F766E), Color(0xFF14B8A6)))

val DarkPal = Pal(true,
    Color(0xFF0F1417), Color(0xFF1A2227), Color(0xFF14B8A6), Color(0xFF0F9A8B), Color(0xFF12363A),
    Color(0xFFE8EDF0), Color(0xFF9AA7AE), Color(0xFF2C383E), Color(0xFF243037), Color(0xFFCBD5DA),
    Color(0xFFEF4444), Color(0xFF3B2F10), Color(0xFFFCD98A), Color(0xFF5A4716),
    Color(0xFF12362A), Color(0xFF86EFAC), Color(0xFF172A47), Color(0xFF93C5FD),
    Color(0x0FFFFFFF), listOf(Color(0xFF0D3D3A), Color(0xFF0F4F4A)), listOf(Color(0xFF0B4F4A), Color(0xFF0F766E)))

val LocalPal = compositionLocalOf { LightPal }

@Composable
fun rememberPal(theme: String): Pal {
    val sys = isSystemInDarkTheme()
    return if (theme == "dark" || (theme == "system" && sys)) DarkPal else LightPal
}

/** Draws one of the web app's stroke icons (same 24x24 paths, stroke 1.8, round caps). */
@Composable
fun GIcon(name: String, tint: Color, size: Dp = 22.dp, modifier: Modifier = Modifier) {
    val paths = remember(name) { GIcons.paths[name]?.map { PathParser().parsePathString(it).toPath() } ?: emptyList() }
    Canvas(modifier.size(size)) {
        val s = this.size.width / 24f
        scale(s, pivot = Offset.Zero) {
            paths.forEach { drawPath(it, tint, style = Stroke(1.8f, cap = StrokeCap.Round, join = StrokeJoin.Round)) }
        }
    }
}
