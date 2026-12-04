package com.ghorbamasri.app.ui

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.ghorbamasri.app.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

/** حسابي: display name, avatar, my content, privacy, logout, delete account (mirrors the web's account view). */
object AccountRepo {
    class Row(val o: JSONObject) {
        val id = o.optString("id")
        val line1 = o.optString("title").ifEmpty { o.optString("body") }
        val city = o.optString("city"); val country = o.optString("country")
        val createdAt = o.optString("created_at")
    }
    var data by mutableStateOf<Map<String, List<Row>>?>(null)
    var failed by mutableStateOf(false)
    var loading = false
    var at = 0L
    var uid by mutableStateOf<String?>(null)
    var avatar by mutableStateOf("")
    var avTried = false
    var tick by mutableStateOf(0)

    fun load(scope: kotlinx.coroutines.CoroutineScope, force: Boolean = false) {
        val s = Sb.session ?: return
        if (loading) return
        if (uid != s.userId) { data = null; failed = false; at = 0; avatar = ""; avTried = false; uid = s.userId }
        if (!force && data != null && System.currentTimeMillis() - at < 60000) return
        if (!force && failed && System.currentTimeMillis() - at < 20000) return
        loading = true
        scope.launch {
            val t = withContext(Dispatchers.IO) { Sb.token() }
            if (t == null) { failed = true; at = System.currentTimeMillis(); loading = false; return@launch }
            val u = java.net.URLEncoder.encode(s.userId, "UTF-8")
            val tables = listOf("posts" to "id,city,body,created_at", "answers" to "id,body,created_at", "jobs" to "id,title,city,country,created_at", "housing" to "id,title,city,country,created_at")
            val out = HashMap<String, List<Row>>(); var ok = true
            for ((tbl, cols) in tables) {
                val r = withContext(Dispatchers.IO) { Sb.fetch("/rest/v1/$tbl?user_id=eq.$u&select=$cols&order=created_at.desc&limit=100", "GET", null, t) }
                if (r.ok && r.arr != null) out[tbl] = (0 until r.arr!!.length()).map { Row(r.arr!!.getJSONObject(it)) } else { ok = false; break }
            }
            if (ok) { data = out; failed = false } else failed = true
            at = System.currentTimeMillis(); loading = false; tick++
        }
        if (!avTried) {
            avTried = true
            scope.launch {
                val t = withContext(Dispatchers.IO) { Sb.token() } ?: return@launch
                val r = withContext(Dispatchers.IO) { Sb.fetch("/auth/v1/user", "GET", null, t) }
                if (r.ok && r.obj != null) {
                    val av = r.obj!!.optJSONObject("user_metadata")?.optString("avatar_url") ?: ""
                    if (av != avatar) { avatar = av; tick++ }
                }
            }
        }
    }
    fun invalidate() { data = null; at = 0; JobsRepo.loadedAt = 0; HousingRepo.loadedAt = 0 }
    fun setName(scope: kotlinx.coroutines.CoroutineScope, name: String) {
        val t = Sb.token() ?: run { showAuth("login"); return }
        scope.launch {
            val r = withContext(Dispatchers.IO) { Sb.fetch("/rest/v1/rpc/update_my_name", "POST", JSONObject().put("new_name", name), t) }
            if (r.ok) {
                Sb.session?.let { Sb.save(Session(it.accessToken, it.refreshToken, it.expiresAt, it.userId, name)) }
                invalidate(); Ui.toast("تم تغيير الاسم", "Name changed"); tick++
            } else Ui.toast(Sb.err(r))
        }
    }
    fun logout(scope: kotlinx.coroutines.CoroutineScope, all: Boolean) {
        val t = Sb.session?.accessToken
        Sb.save(null); data = null; uid = null
        if (t != null) scope.launch { withContext(Dispatchers.IO) { Sb.fetch("/auth/v1/logout" + (if (all) "?scope=global" else ""), "POST", null, t) } }
        Ui.toast(if (all) "تم الخروج من كل الأجهزة" else "تم تسجيل الخروج", if (all) "Signed out of all devices" else "Signed out")
    }
    fun pwReset(scope: kotlinx.coroutines.CoroutineScope) {
        val t = Sb.token() ?: run { showAuth("login"); return }
        scope.launch {
            val u = withContext(Dispatchers.IO) { Sb.fetch("/auth/v1/user", "GET", null, t) }
            val email = u.obj?.optString("email") ?: ""
            if (email.isEmpty()) { Ui.toast("تعذّر معرفة بريدك. حاول لاحقًا."); return@launch }
            val r = withContext(Dispatchers.IO) { Sb.fetch("/auth/v1/recover?redirect_to=" + java.net.URLEncoder.encode(SITE, "UTF-8"), "POST", JSONObject().put("email", email)) }
            Ui.toast(if (r.ok) "أرسلنا لينك تغيير كلمة المرور إلى بريدك" else Sb.err(r), if (r.ok) "Password reset link sent to your email" else null)
        }
    }
    fun deleteItem(scope: kotlinx.coroutines.CoroutineScope, tbl: String, id: String) {
        val t = Sb.token() ?: run { showAuth("login"); return }
        scope.launch {
            val r = withContext(Dispatchers.IO) { Sb.fetch("/rest/v1/$tbl?id=eq." + java.net.URLEncoder.encode(id, "UTF-8"), "DELETE", null, t) }
            if (r.ok) { invalidate(); load(scope, true); Ui.toast("تم الحذف", "Deleted") } else Ui.toast(Sb.err(r))
        }
    }
    fun deleteAccount(scope: kotlinx.coroutines.CoroutineScope, onDone: () -> Unit) {
        val t = Sb.token() ?: run { Ui.close(); showAuth("login"); return }
        scope.launch {
            try {
                if (avatar.isNotEmpty() && Sb.session != null) withContext(Dispatchers.IO) { storageDelete("avatars", Sb.session!!.userId + "/avatar.jpg", t) }
            } catch (e: Exception) {}
            val r = withContext(Dispatchers.IO) { Sb.fetch("/rest/v1/rpc/delete_my_account", "POST", JSONObject(), t) }
            if (r.ok) {
                Sb.save(null); data = null; uid = null; Ui.close(); onDone()
                Ui.toast("تم حذف حسابك وكل محتواك", "Your account and content were deleted")
            } else Ui.toast(Sb.err(r))
        }
    }
    fun storageDelete(bucket: String, path: String, token: String) = try {
        val c = java.net.URL(Config.SB_URL + "/storage/v1/object/$bucket/$path").openConnection() as java.net.HttpURLConnection
        c.requestMethod = "DELETE"; c.setRequestProperty("apikey", Config.SB_ANON); c.setRequestProperty("Authorization", "Bearer $token")
        c.responseCode in 200..299
    } catch (e: Exception) { false }
    fun avatarSet(scope: kotlinx.coroutines.CoroutineScope, bytes: ByteArray) {
        val s = Sb.session ?: return
        Ui.toast("جارٍ رفع الصورة...", "Uploading the photo...")
        scope.launch {
            val t = withContext(Dispatchers.IO) { Sb.token() } ?: return@launch
            val path = s.userId + "/avatar.jpg"
            val ok = withContext(Dispatchers.IO) {
                try {
                    val c = java.net.URL(Config.SB_URL + "/storage/v1/object/avatars/$path").openConnection() as java.net.HttpURLConnection
                    c.requestMethod = "POST"; c.setRequestProperty("apikey", Config.SB_ANON); c.setRequestProperty("Authorization", "Bearer $t")
                    c.setRequestProperty("Content-Type", "image/jpeg"); c.setRequestProperty("x-upsert", "true")
                    c.doOutput = true; c.outputStream.write(bytes)
                    c.responseCode in 200..299
                } catch (e: Exception) { false }
            }
            if (!ok) { Ui.toast("تعذّر رفع الصورة. تأكد من الاتصال وحاول مرة أخرى"); return@launch }
            val pub = Config.SB_URL + "/storage/v1/object/public/avatars/$path?v=" + System.currentTimeMillis()
            val r = withContext(Dispatchers.IO) { Sb.fetch("/auth/v1/user", "PUT", JSONObject().put("data", JSONObject().put("avatar_url", pub)), t) }
            if (r.ok) { avatar = pub; tick++; Ui.toast("تم تغيير الصورة", "Photo changed") } else Ui.toast("تعذّر رفع الصورة. تأكد من الاتصال وحاول مرة أخرى")
        }
    }
    fun avatarDel(scope: kotlinx.coroutines.CoroutineScope) {
        val s = Sb.session ?: return
        scope.launch {
            val t = withContext(Dispatchers.IO) { Sb.token() } ?: return@launch
            withContext(Dispatchers.IO) { storageDelete("avatars", s.userId + "/avatar.jpg", t) }
            val r = withContext(Dispatchers.IO) { Sb.fetch("/auth/v1/user", "PUT", JSONObject().put("data", JSONObject().put("avatar_url", "")), t) }
            if (r.ok) { avatar = ""; tick++; Ui.toast("تمت إزالة الصورة", "Photo removed") } else Ui.toast("تعذّرت الإزالة. حاول مرة أخرى")
        }
    }
}

@Composable
fun AccountScreen(go: (String) -> Unit, scroll: Int = 0) {
    val p = LocalPal.current
    val scope = rememberCoroutineScope()
    val tk = AccountRepo.tick
    LaunchedEffect(Sb.session?.userId) { AccountRepo.load(scope) }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState(scroll)).padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 8.dp)) {
            GIcon("user", p.text, 24.dp); GText(t("حسابي", "My account"), p.text, 22f, FontWeight.ExtraBold)
        }
        val s = Sb.session
        if (s == null) {
            GCard {
                GText(t("سجّل الدخول لترى اسمك ومحتواك وتتحكم فيه.", "Sign in to see your name and content and manage them."), p.text, 14f, modifier = Modifier.padding(bottom = 10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Btn(t("تسجيل الدخول", "Sign in"), true, { showAuth("login") })
                    Btn(t("حساب جديد", "New account"), false, { showAuth("signup") })
                }
            }
            return@Column
        }
        GCard {
            GText(t("الاسم الظاهر للجميع", "Your public display name"), p.text, 16f, FontWeight.Bold, Modifier.padding(bottom = 8.dp))
            var nm by remember(s.name) { mutableStateOf(s.name) }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.weight(1f)) { TextBox(nm, { nm = it.take(30) }) }
                Btn(t("حفظ", "Save"), true, {
                    if (nm.trim().length < 2) { Ui.toast("الاسم من 2 إلى 30 حرفًا"); return@Btn }
                    AccountRepo.setName(scope, nm.trim())
                })
            }
        }
        GCard {
            GText(t("الصورة الشخصية", "Profile photo"), p.text, 16f, FontWeight.Bold, Modifier.padding(bottom = 8.dp))
            val actx = androidx.compose.ui.platform.LocalContext.current
            val hasReg = actx as? androidx.activity.result.ActivityResultRegistryOwner != null
            val picker = if (hasReg) rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
                if (uri != null) scope.launch {
                    val bytes = withContext(Dispatchers.IO) {
                        try {
                            val ins = App.appCtx.contentResolver.openInputStream(uri) ?: return@withContext null
                            val b = BitmapFactory.decodeStream(ins) ?: return@withContext null
                            val n = 256; val m = minOf(b.width, b.height)
                            val crop = Bitmap.createBitmap(b, (b.width - m) / 2, (b.height - m) / 2, m, m)
                            val sc = Bitmap.createScaledBitmap(crop, n, n, true)
                            val out = java.io.ByteArrayOutputStream(); sc.compress(Bitmap.CompressFormat.JPEG, 85, out)
                            out.toByteArray()
                        } catch (e: Exception) { null }
                    }
                    if (bytes != null) AccountRepo.avatarSet(scope, bytes) else Ui.toast("تعذّر قراءة الصورة")
                }
            } else null
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                if (AccountRepo.avatar.isNotEmpty()) AvatarImg(AccountRepo.avatar, Modifier.size(56.dp).clip(RoundedCornerShape(99.dp)).border(1.dp, p.border, RoundedCornerShape(99.dp)))
                Btn(t("تغيير الصورة", "Change photo"), false, { picker?.launch("image/*") })
                if (AccountRepo.avatar.isNotEmpty()) Btn(t("إزالة", "Remove"), false, { AccountRepo.avatarDel(scope) })
            }
        }
        GCard {
            GText(t("الخصوصية", "Privacy"), p.text, 16f, FontWeight.Bold, Modifier.padding(bottom = 6.dp))
            GText(t("المستندات والمهام والمحفوظات وسجل البحث على جهازك فقط. ما تنشره في المجتمع والوظائف والسكن يظهر للجميع باسمك الظاهر.", "Documents, tasks, saved items and search history stay on this device. What you post in the community, jobs and housing is visible to everyone under your display name."), p.text, 13f, lineHeight = 20f)
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 10.dp)) {
            Btn(t("تسجيل الخروج", "Sign out"), false, { AccountRepo.logout(scope, false) })
            Btn(t("الخروج من كل الأجهزة", "Sign out everywhere"), false, { AccountRepo.logout(scope, true) })
            Btn(t("تغيير كلمة المرور", "Change password"), false, { AccountRepo.pwReset(scope) })
        }
        val d = AccountRepo.data
        if (d == null) {
            if (AccountRepo.failed) GCard { GText(t("تعذّر تحميل محتواك الآن. تأكد من الاتصال ثم افتح الصفحة مرة أخرى.", "Could not load your content now. Check your connection and reopen the page."), p.muted, 13f) }
            else Empty(t("جارٍ تحميل محتواك...", "Loading your content..."))
        } else {
            AcSec(t("منشوراتي في المدن", "My city posts"), d["posts"] ?: emptyList(), "posts", scope) { it.city + ": " + it.line1 }
            AcSec(t("إجاباتي", "My answers"), d["answers"] ?: emptyList(), "answers", scope) { it.line1 }
            AcSec(t("إعلانات الوظائف", "My job listings"), d["jobs"] ?: emptyList(), "jobs", scope) { it.line1 + (if (it.city.isNotEmpty()) " - " + it.city else "") }
            AcSec(t("إعلانات السكن", "My housing listings"), d["housing"] ?: emptyList(), "housing", scope) { it.line1 + (if (it.city.isNotEmpty()) " - " + it.city else "") }
        }
        GCard {
            GText(t("حذف الحساب", "Delete account"), p.danger, 16f, FontWeight.Bold, Modifier.padding(bottom = 6.dp))
            GText(t("يحذف حسابك وبريدك واسمك وكل ما نشرته من منشورات وإجابات وإعلانات نهائيًا. لا يمكن التراجع.", "Permanently deletes your account, email, name and everything you posted. This cannot be undone."), p.text, 13f, lineHeight = 20f, modifier = Modifier.padding(bottom = 8.dp))
            Btn(t("حذف حسابي نهائيًا", "Delete my account permanently"), false, { Ui.show { DeleteAccountDialog { go("home") } } })
        }
    }
}

@Composable
fun AcSec(title: String, rows: List<AccountRepo.Row>, tbl: String, scope: kotlinx.coroutines.CoroutineScope, line: (AccountRepo.Row) -> String) {
    val p = LocalPal.current
    GCard {
        GText(title + " (${rows.size})", p.text, 16f, FontWeight.Bold, Modifier.padding(bottom = 8.dp))
        if (rows.isEmpty()) GText(t("لا يوجد شيء هنا بعد.", "Nothing here yet."), p.muted, 13f)
        rows.forEach { r ->
            Row(Modifier.fillMaxWidth().padding(bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    GText(line(r), p.text, 13f, maxLines = 2)
                    GText(timeAgo(r.createdAt), p.muted, 11f)
                }
                GText(t("حذف", "Delete"), p.danger, 12f, modifier = Modifier.clickable { AccountRepo.deleteItem(scope, tbl, r.id) }.padding(start = 8.dp))
            }
        }
    }
}

@Composable
fun DeleteAccountDialog(onDone: () -> Unit) {
    val p = LocalPal.current
    val scope = rememberCoroutineScope()
    var w by remember { mutableStateOf("") }
    ModalTitle(t("حذف حسابك نهائيًا؟", "Delete your account permanently?"))
    GText(t("سيتم حذف حسابك وكل منشوراتك وإجاباتك وإعلاناتك من التطبيق نهائيًا. اكتب كلمة «حذف» للتأكيد.", "Your account and all your posts, answers and listings will be permanently deleted. Type «حذف» to confirm."), p.text, 14f, lineHeight = 21f, modifier = Modifier.padding(bottom = 8.dp))
    TextBox(w, { w = it }, hint = "حذف")
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 8.dp)) {
        Btn(t("حذف نهائي", "Delete permanently"), true, {
            if (w.trim() != "حذف") { Ui.toast("اكتب كلمة حذف للتأكيد"); return@Btn }
            AccountRepo.deleteAccount(scope, onDone)
        })
        Btn(t("إلغاء", "Cancel"), false, { Ui.close() })
    }
}


@Composable
private fun AvatarImg(url: String, mod: Modifier) {
    val bmp by produceState<androidx.compose.ui.graphics.ImageBitmap?>(null, url) {
        value = withContext(Dispatchers.IO) {
            try { java.net.URL(url).openStream().use { BitmapFactory.decodeStream(it)?.let { b -> b.asImageBitmap() } } } catch (e: Exception) { null }
        }
    }
    bmp?.let { androidx.compose.foundation.Image(it, null, mod, contentScale = androidx.compose.ui.layout.ContentScale.Crop) } ?: Box(mod)
}
