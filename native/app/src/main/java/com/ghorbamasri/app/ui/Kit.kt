package com.ghorbamasri.app.ui

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.*
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun GText(
    text: String, color: Color = LocalPal.current.text, size: Float = 15f, weight: FontWeight = FontWeight.Normal,
    modifier: Modifier = Modifier, align: TextAlign = TextAlign.Start, lineHeight: Float = size * 1.5f, maxLines: Int = Int.MAX_VALUE
) = BasicText(text, modifier, TextStyle(color = color, fontSize = size.sp, fontWeight = weight, textAlign = align, lineHeight = lineHeight.sp), maxLines = maxLines)

@Composable
fun GCard(modifier: Modifier = Modifier, onClick: (() -> Unit)? = null, pad: PaddingValues = PaddingValues(14.dp), content: @Composable ColumnScope.() -> Unit) {
    val p = LocalPal.current
    val shape = RoundedCornerShape(16.dp)
    var m = modifier.fillMaxWidth().padding(bottom = 12.dp).shadow(2.dp, shape, clip = false).clip(shape).background(p.card).border(1.dp, p.cardBorder, shape)
    if (onClick != null) m = m.clickable(onClick = onClick)
    Column(m.padding(pad), content = content)
}

@Composable
fun Btn(label: String, primary: Boolean, onClick: () -> Unit, modifier: Modifier = Modifier, small: Boolean = true, icon: String? = null) {
    val p = LocalPal.current
    val shape = RoundedCornerShape(12.dp)
    val bg = if (primary) p.primary else p.soft
    val fg = if (primary) Color.White else p.text
    var m = modifier.heightIn(min = if (small) 36.dp else 42.dp)
    if (primary) m = m.shadow(2.dp, shape, clip = false, ambientColor = p.primary, spotColor = p.primary)
    Row(m.clip(shape).background(bg).clickable(onClick = onClick).padding(horizontal = if (small) 12.dp else 18.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterHorizontally)) {
        if (icon != null) GIcon(icon, fg, 15.dp)
        GText(label, fg, if (small) 13f else 14f, FontWeight.SemiBold)
    }
}

@Composable
fun Badge(label: String, kind: String = "plain") {
    val p = LocalPal.current
    val (bg, fg) = when (kind) { "remote" -> p.remBg to p.remFg; "verified" -> p.okBg to p.okFg; else -> p.soft to p.text2 }
    Box(Modifier.clip(RoundedCornerShape(99.dp)).background(bg).padding(horizontal = 9.dp, vertical = 3.dp)) { GText(label, fg, 11f, FontWeight.SemiBold) }
}

@Composable
fun SectionHeader(title: String, action: String?, onAction: (() -> Unit)? = null) {
    val p = LocalPal.current
    Row(Modifier.fillMaxWidth().padding(top = 18.dp, bottom = 10.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
        GText(title, p.text, 18f, FontWeight.Bold)
        if (action != null) GText(action, p.primary, 13f, FontWeight.SemiBold, Modifier.clickable { onAction?.invoke() })
    }
}

@Composable
fun Empty(text: String) {
    val p = LocalPal.current
    val shape = RoundedCornerShape(16.dp)
    Box(Modifier.fillMaxWidth().padding(bottom = 12.dp).clip(shape).background(p.card).border(1.dp, p.border, shape).padding(vertical = 30.dp, horizontal = 16.dp), contentAlignment = Alignment.Center) {
        GText(text, p.muted, 15f, align = TextAlign.Center)
    }
}

@Composable
fun Meta(icon: String, text: String) {
    val p = LocalPal.current
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(3.dp)) {
        GIcon(icon, p.primary, 14.dp); GText(text, p.muted, 13f)
    }
}

/** Styled single-line text input, like the web app's .input. */
@Composable
fun TextBox(value: String, onChange: (String) -> Unit, keyboard: KeyboardType = KeyboardType.Text, ltr: Boolean = false, password: Boolean = false, hint: String = "") {
    val p = LocalPal.current
    val shape = RoundedCornerShape(12.dp)
    val base = LocalLayoutDirection.current
    val style = TextStyle(color = p.text, fontSize = 14.sp, textDirection = if (ltr) TextDirection.Ltr else TextDirection.ContentOrLtr)
    BasicTextField(value, onChange,
        Modifier.fillMaxWidth().heightIn(min = 44.dp).clip(shape).background(p.soft).border(1.dp, p.border, shape).padding(horizontal = 12.dp, vertical = 12.dp),
        textStyle = style, singleLine = true, cursorBrush = SolidColor(p.primary),
        keyboardOptions = KeyboardOptions(keyboardType = keyboard),
        visualTransformation = if (password) PasswordVisualTransformation() else VisualTransformation.None,
        decorationBox = { inner ->
            Box(Modifier.fillMaxWidth()) {
                if (value.isEmpty() && hint.isNotEmpty()) {
                    if (ltr) androidx.compose.runtime.CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) { GText(hint, p.muted, 14f) }
                    else GText(hint, p.muted, 14f)
                }
                inner()
            }
        })
}

/** Simple dropdown, used where the web app has a <select>. */
@Composable
fun GSelect(value: String, options: List<String>, onPick: (String) -> Unit, display: (String) -> String = { it }) {
    val p = LocalPal.current
    var open by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(12.dp)
    Box {
        Row(Modifier.fillMaxWidth().heightIn(min = 44.dp).clip(shape).background(p.soft).border(1.dp, p.border, shape)
            .clickable { open = true }.padding(horizontal = 12.dp, vertical = 12.dp),
            horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            GText(if (value.isEmpty()) display("") else display(value), if (value.isEmpty()) p.muted else p.text, 14f)
            GIcon("chev-down", p.muted, 14.dp)
        }
        DropdownMenu(open, { open = false }, Modifier.background(p.card)) {
            options.forEach { o ->
                DropdownMenuItem(text = { GText(display(o), if (o == value) p.primary else p.text, 14f, if (o == value) FontWeight.Bold else FontWeight.Normal) }, onClick = { onPick(o); open = false })
            }
        }
    }
}
