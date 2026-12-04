package com.ghorbamasri.app.ui

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ghorbamasri.app.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject

const val SITE = "https://zyadabrahymmrsy467-art.github.io/ghorba-masri/"

object Auth {
    suspend fun done(r: Res, fallbackName: String?): Boolean {
        val j = r.obj
        if (!(r.ok && j != null && j.has("access_token"))) { Ui.toast(Sb.err(r)); return false }
        val user = j.optJSONObject("user"); val uid = user?.optString("id") ?: ""
        var name = fallbackName ?: user?.optJSONObject("user_metadata")?.optString("display_name") ?: ""
        withContext(Dispatchers.IO) {
            val pr = Sb.fetch("/rest/v1/profiles?id=eq." + java.net.URLEncoder.encode(uid, "UTF-8") + "&select=display_name", token = j.getString("access_token"))
            pr.arr?.let { if (it.length() > 0) name = it.getJSONObject(0).optString("display_name", name) }
        }
        Sb.save(Session(j.getString("access_token"), j.optString("refresh_token"), j.optLong("expires_at", System.currentTimeMillis() / 1000 + j.optLong("expires_in", 3600)), uid, name.ifEmpty { "عضو" }))
        Ui.close(); Ui.toast("تم تسجيل الدخول"); return true
    }
    fun logout() { Sb.save(null); Ui.toast("تم تسجيل الخروج") }
}

@Composable
fun AuthBar(go: (String) -> Unit) {
    val p = LocalPal.current
    val s = Sb.session
    GCard {
        @OptIn(ExperimentalLayoutApi::class)
        FlowRow(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            if (s != null) {
                GText(t("مسجّل الدخول باسم ") + s.name, p.text, 12f)
                Btn(t("حسابي"), false, { go("account") }); Btn(t("تسجيل الخروج"), false, { Auth.logout() })
            } else {
                GText(t("يمكنك القراءة بدون حساب. للنشر أو الإبلاغ سجّل الدخول."), p.text, 12f)
                Btn(t("دخول"), true, { showAuth("login") }); Btn(t("حساب جديد"), false, { showAuth("signup") })
            }
        }
    }
}

fun showAuth(mode: String) = Ui.show { AuthForm(mode) }

@Composable
fun AuthForm(mode0: String) {
    val p = LocalPal.current
    var mode by remember { mutableStateOf(mode0) }
    val su = mode == "signup"
    var name by remember { mutableStateOf("") }; var email by remember { mutableStateOf("") }; var pw by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    if (mode == "forgot") { ForgotForm { mode = "login" }; return }
    ModalTitle(t(if (su) "حساب جديد" else "تسجيل الدخول"))
    if (su) Field(t("الاسم الظاهر للجميع (2 إلى 30 حرفًا)")) { TextBox(name, { name = it.take(30) }) }
    Field(t("البريد الإلكتروني")) { TextBox(email, { email = it }, keyboard = KeyboardType.Email, ltr = true) }
    Field(t("كلمة المرور (8 أحرف على الأقل)")) { TextBox(pw, { pw = it }, keyboard = KeyboardType.Password, ltr = true, password = true) }
    GText(t(if (su) "سنرسل رسالة تأكيد إلى بريدك، والحساب لا يعمل قبل التأكيد. " else "") + t("الاسم الظاهر ومنشوراتك تظهر لكل المستخدمين."), p.muted, 12f)
    PrivacyLink()
    Spacer(Modifier.height(8.dp))
    Btn(t("المتابعة بحساب Google", "Continue with Google"), false, { googleSignIn() }, Modifier.fillMaxWidth(), small = false)
    FlowButtons {
        Btn(t(if (su) "إنشاء الحساب" else "دخول"), true, {
            if (busy) return@Btn
            if (su && (name.trim().length < 2 || name.trim().length > 30)) { Ui.toast("الاسم من 2 إلى 30 حرفًا"); return@Btn }
            busy = true
            scope.launch {
                if (su) {
                    val r = withContext(Dispatchers.IO) { Sb.fetch("/auth/v1/signup?redirect_to=" + java.net.URLEncoder.encode(SITE, "UTF-8"), "POST", JSONObject().put("email", email.trim()).put("password", pw).put("data", JSONObject().put("display_name", name.trim()))) }
                    if (r.ok && r.obj != null && !r.obj!!.has("access_token")) { Ui.show { CheckEmail(email.trim(), "signup") } } else Auth.done(r, name.trim())
                } else {
                    val r = withContext(Dispatchers.IO) { Sb.fetch("/auth/v1/token?grant_type=password", "POST", JSONObject().put("email", email.trim()).put("password", pw)) }
                    if (!r.ok && r.text.contains("email_not_confirmed")) Ui.show { CheckEmail(email.trim(), "unconfirmed") } else Auth.done(r, null)
                }
                busy = false
            }
        }, small = false)
        Btn(t("إلغاء"), false, { Ui.close() }, small = false)
    }
    Row(Modifier.padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        if (!su) { GText(t("نسيت كلمة المرور؟"), p.primary, 13f, FontWeight.SemiBold, Modifier.clickable { mode = "forgot" }); GText("·", p.muted, 13f) }
        GText(t(if (su) "لدي حساب بالفعل" else "إنشاء حساب جديد"), p.primary, 13f, FontWeight.SemiBold, Modifier.clickable { mode = if (su) "login" else "signup" })
    }
}

@Composable
fun ForgotForm(back: () -> Unit) {
    var email by remember { mutableStateOf("") }
    val scope = rememberCoroutineScope()
    ModalTitle(t("استعادة كلمة المرور"))
    Field(t("البريد الإلكتروني")) { TextBox(email, { email = it }, keyboard = KeyboardType.Email, ltr = true) }
    FlowButtons {
        Btn(t("إرسال"), true, {
            scope.launch {
                val r = withContext(Dispatchers.IO) { Sb.fetch("/auth/v1/recover?redirect_to=" + java.net.URLEncoder.encode(SITE, "UTF-8"), "POST", JSONObject().put("email", email.trim())) }
                if (r.ok) { Ui.close(); Ui.toast("لو البريد مسجّل هيوصلك لينك إعادة تعيين كلمة المرور.") } else Ui.toast(Sb.err(r))
            }
        }, small = false)
        Btn(t("رجوع"), false, back, small = false)
    }
}

@Composable
fun CheckEmail(email: String, kind: String) {
    val p = LocalPal.current
    val scope = rememberCoroutineScope()
    ModalTitle(t("راجع بريدك الإلكتروني"))
    GText((if (kind == "unconfirmed") t("حسابك موجود لكن بريدك لم يُؤكد بعد. ") else "") + t("أرسلنا رسالة تأكيد إلى ") + email + t(". افتحها واضغط لينك التأكيد، وبعدها سجّل الدخول."), p.text, 14f, lineHeight = 24f)
    GText(t("لو لم تجد الرسالة، راجع مجلد الرسائل غير المرغوبة (Spam)."), p.muted, 12f, modifier = Modifier.padding(top = 6.dp))
    FlowButtons {
        Btn(t("إعادة إرسال رسالة التأكيد", "Resend the confirmation email"), false, {
            scope.launch {
                val r = withContext(Dispatchers.IO) { Sb.fetch("/auth/v1/resend", "POST", JSONObject().put("type", "signup").put("email", email.trim())) }
                Ui.toast(if (r.ok) "أُرسلت رسالة تأكيد جديدة" else Sb.err(r))
            }
        }, small = false)
        Btn(t("حسناً"), true, { Ui.close() }, small = false)
    }
}

@Composable
fun PrivacyLink() {
    val p = LocalPal.current
    GText(t("ملاحظة الخصوصية", "Privacy note"), p.primary, 12.5f, FontWeight.SemiBold, Modifier.padding(top = 6.dp).clickable { Ui.show { PrivacyNote() } })
}

fun googleSignIn() {
    val back = java.net.URLEncoder.encode("ghorbamasri://auth", "UTF-8")
    val url = Config.SB_URL + "/auth/v1/authorize?provider=google&redirect_to=" + back
    val ctx = App.appCtx
    // Chrome Custom Tab first (same as the 1.4 app): it keeps the browser cookies and hands
    // the result back through the ghorbamasri://auth deep link. Plain browser is the fallback.
    try {
        val ct = androidx.browser.customtabs.CustomTabsIntent.Builder().setShowTitle(true).setUrlBarHidingEnabled(true).build()
        ct.intent.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
        ct.launchUrl(ctx, android.net.Uri.parse(url))
    } catch (e: Throwable) {
        try { ctx.startActivity(android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(url)).addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e2: Exception) {}
    }
}

