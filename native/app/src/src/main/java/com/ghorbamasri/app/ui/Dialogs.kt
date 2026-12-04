package com.ghorbamasri.app.ui

import android.widget.Toast
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.ghorbamasri.app.*

/** One modal at a time, like the web app's #modal. */
object Ui {
    var dialog by mutableStateOf<(@Composable () -> Unit)?>(null)
    fun show(c: @Composable () -> Unit) { dialog = c }
    fun close() { dialog = null }
    fun toast(ar: String, en: String? = null) { Toast.makeText(App.appCtx, t(ar, en), Toast.LENGTH_SHORT).show() }
}

@Composable
fun ModalHost() {
    val c = Ui.dialog ?: return
    val p = LocalPal.current
    Dialog({ Ui.close() }, DialogProperties(usePlatformDefaultWidth = false)) {
        val shape = RoundedCornerShape(18.dp)
        Column(Modifier.fillMaxWidth(0.94f).heightIn(max = 640.dp).clip(shape).background(p.card).border(1.dp, p.border, shape).verticalScroll(rememberScrollState()).padding(18.dp)) { c() }
    }
}

@Composable
fun ModalTitle(text: String) = GText(text, LocalPal.current.text, 20f, FontWeight.Bold, Modifier.padding(bottom = 8.dp))

@Composable
fun Banner(text: String, tone: String = "warn") {
    val p = LocalPal.current
    val (bg, fg, bd) = if (tone == "ok") Triple(p.okBg, p.okFg, p.okFg) else Triple(p.warnBg, p.warnFg, p.warnBd)
    val s = RoundedCornerShape(12.dp)
    Box(Modifier.fillMaxWidth().padding(bottom = 12.dp).clip(s).background(bg).border(1.dp, bd, s).padding(12.dp)) { GText(text, fg, 13f, lineHeight = 20f) }
}

@Composable
fun FlowButtons(content: @Composable () -> Unit) {
    @OptIn(ExperimentalLayoutApi::class)
    FlowRow(Modifier.fillMaxWidth().padding(top = 12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) { content() }
}
