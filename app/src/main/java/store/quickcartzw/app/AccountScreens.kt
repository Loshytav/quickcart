package store.quickcartzw.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.webkit.*
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.focus.FocusDirection
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.LinkAnnotation
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextLinkStyles
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withLink
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream

// ---------- "Me" tab ----------

@Composable
fun MeScreen(s: AppState) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val me = Auth.account
    var leaving by remember { mutableStateOf(false) }
    LaunchedEffect(me?.id) { if (me != null && !Auth.webOpen) runCatching { Auth.loadAccount() } }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(bottomStart = 34.dp, bottomEnd = 34.dp)).background(NightSky)) {
            Orb(110.dp, Color(0xFFFFC7B8), Coral, Color(0xFFB4300F), Modifier.align(Alignment.TopEnd).offset(38.dp, 56.dp))
            Column(Modifier.fillMaxWidth().statusBarsPadding().padding(24.dp)) {
                if (me == null) {
                    Text("Your account", Modifier.semantics { heading() }, style = Huge, color = Color.White)
                    Text("Log in to message sellers, leave reviews and run your store.", Modifier.padding(top = 10.dp, bottom = 22.dp, end = 80.dp), style = Body, color = Color(0xFFC3CCDD))
                    GlossButton("Log in", Modifier.fillMaxWidth()) { s.open(Page.LoginPage(false)) }
                    Spacer(Modifier.height(12.dp))
                    GlossButton("Create an account", Modifier.fillMaxWidth(), dark = true) { s.open(Page.LoginPage(true)) }
                } else {
                    Box(Modifier.size(78.dp).shadow(16.dp, RoundedCornerShape(26.dp)).clip(RoundedCornerShape(26.dp)).background(Brush.verticalGradient(listOf(Color(0xFF6CF6B2), Green, Color(0xFF0FA85C)))), Alignment.Center) { Text(me.initials, style = Huge.copy(fontSize = 28.sp), color = GreenInk) }
                    Text(me.fullName, Modifier.padding(top = 14.dp, end = 60.dp).semantics { heading() }, style = Huge.copy(fontSize = 29.sp), color = Color.White)
                    Text(me.email.ifEmpty { me.phone }, Modifier.padding(top = 3.dp), style = Body, color = Color(0xFFB8C1D3))
                    if (me.seller) Pill("Seller", Color(0x331EDB7A), Color(0xFF8DFBC4), Modifier.padding(top = 10.dp))
                }
            }
        }
        Column(Modifier.padding(horizontal = 16.dp, vertical = 20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            if (me != null) Card(Modifier.fillMaxWidth()) {
                Line(Icons.Person, "My profile", "Name, phone, WhatsApp and town") { s.open(Page.ProfilePage) }
                Line(Icons.Chat, "Messages", "Chats with buyers and sellers") { s.open(Page.SitePage("messages", "Messages")) }
                if (me.seller) Line(Icons.Shop, "My store", "Products, logo, delivery and views") { s.sell() }
            }
            if (me?.seller != true) Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    Text("Do you sell something?", style = Title, color = Ink)
                    (if (me == null) listOf("Create your account") else emptyList<String>()).plus(listOf("Name your store", "Add a photo and a price")).forEachIndexed { i, a ->
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(Modifier.size(36.dp).clip(RoundedCornerShape(12.dp)).background(InkSoft), Alignment.Center) { Text("${i + 1}", style = Name, color = Green) }
                            Text(a, Modifier.padding(start = 12.dp), style = Strong, color = Ink)
                        }
                    }
                    GlossButton("Open a free store", Modifier.fillMaxWidth()) { s.sell() }
                }
            }
            Card(Modifier.fillMaxWidth()) {
                Line(Icons.Heart, "Saved items", "Kept on this phone") { s.go(Tab.Saved) }
                Line(Icons.Flag, "Report a seller", null) { s.report(null) }
                Line(Icons.Lock, "Privacy policy", null) { context.site("privacy") }
                Line(Icons.Page, "Terms of service", null) { context.site("terms") }
                if (me == null) Line(Icons.Person, "Delete an account", null) { context.site("delete-account") }
            }
            if (me != null) Box(Modifier.fillMaxWidth().clip(CircleShape).border(1.5.dp, Color(0xFFE0B4A9), CircleShape).clickable(role = Role.Button) { leaving = true }.heightIn(min = 52.dp), Alignment.Center) { Text("Log out", style = Name, color = Color(0xFFB4300F)) }
            Text("QuickCart " + BuildConfig.VERSION_NAME, Modifier.padding(horizontal = 6.dp), style = Small, color = Muted)
        }
    }
    if (leaving) AlertDialog({ leaving = false }, containerColor = Color.White,
        title = { Text("Log out of QuickCart?", style = Title, color = Ink) },
        text = { Text("Your saved items stay on this phone.", style = Body, color = Muted) },
        confirmButton = { TextButton({ leaving = false; scope.launch { Auth.logout() } }) { Text("Log out", style = Name, color = Color(0xFFB4300F)) } },
        dismissButton = { TextButton({ leaving = false }) { Text("Stay logged in", style = Name, color = GreenDeep) } })
}

@Composable
private fun Line(icon: ImageVector, title: String, note: String?, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth().clickable(onClick = onClick).heightIn(min = 60.dp).padding(horizontal = 18.dp, vertical = 11.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(40.dp).clip(RoundedCornerShape(13.dp)).background(GreenPale), Alignment.Center) { Icon(icon, null, Modifier.size(21.dp), tint = GreenDeep) }
        Column(Modifier.weight(1f).padding(horizontal = 14.dp)) { Text(title, style = Strong, color = Ink); if (note != null) Text(note, style = Small, color = Muted) }
        Icon(Icons.Next, null, Modifier.size(18.dp), tint = Muted)
    }
}

// ---------- Forms ----------

@Composable
private fun PageBar(title: String, onBack: () -> Unit) {
    Row(Modifier.fillMaxWidth().background(Ink).statusBarsPadding().padding(horizontal = 8.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        IconButton(onBack) { Icon(Icons.Back, "Back", Modifier.size(24.dp), tint = Color.White) }
        Text(title, Modifier.padding(start = 4.dp).semantics { heading() }, style = Title.copy(fontSize = 20.sp), color = Color.White, maxLines = 1)
    }
}

@Composable
private fun Field(label: String, value: String, onChange: (String) -> Unit, type: KeyboardType = KeyboardType.Text, hint: String = "", fill: ContentType? = null, secret: Boolean = false, last: Boolean = false, enabled: Boolean = true, onDone: () -> Unit = {}) {
    val focus = LocalFocusManager.current
    var on by remember { mutableStateOf(false) }
    var visible by remember { mutableStateOf(false) }
    Column(Modifier.fillMaxWidth()) {
        Text(label, Modifier.padding(start = 4.dp, bottom = 6.dp).clearAndSetSemantics { }, style = Small.copy(fontSize = 14.sp), color = Ink)
        Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(18.dp)).background(if (enabled) Color.White else Color(0xFFE6EBE2)).border(if (on) 2.dp else 1.dp, if (on) GreenDeep else Color(0xFFD3DBCF), RoundedCornerShape(18.dp)).heightIn(min = 54.dp).padding(start = 18.dp, end = 6.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(Modifier.weight(1f).padding(vertical = 14.dp)) {
                if (value.isEmpty() && hint.isNotEmpty()) Text(hint, style = Body, color = Color(0xFF7A8499))
                BasicTextField(value, onChange, Modifier.fillMaxWidth().onFocusChanged { on = it.isFocused }.semantics { contentDescription = label; if (fill != null) contentType = fill }, enabled = enabled, singleLine = true, textStyle = Body.copy(color = if (enabled) Ink else Muted), cursorBrush = SolidColor(GreenDeep),
                    visualTransformation = if (secret && !visible) PasswordVisualTransformation() else VisualTransformation.None,
                    keyboardOptions = KeyboardOptions(keyboardType = type, capitalization = if (type == KeyboardType.Text) KeyboardCapitalization.Words else KeyboardCapitalization.None, autoCorrectEnabled = type == KeyboardType.Text, imeAction = if (last) ImeAction.Done else ImeAction.Next),
                    keyboardActions = KeyboardActions(onNext = { focus.moveFocus(FocusDirection.Down) }, onDone = { focus.clearFocus(); onDone() }))
            }
            if (secret) TextButton({ visible = !visible }) { Text(if (visible) "Hide" else "Show", style = Small.copy(fontSize = 14.sp), color = GreenDeep) }
        }
    }
}

@Composable
fun LoginScreen(s: AppState, page: Page.LoginPage) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var signUp by rememberSaveable { mutableStateOf(page.signUp) }
    var name by rememberSaveable { mutableStateOf("") }
    var surname by rememberSaveable { mutableStateOf("") }
    var email by rememberSaveable { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    val selling = page.next != null
    fun send() {
        if (busy) return
        s.notice = when {
            signUp && name.isBlank() -> "Please type your first name."
            !email.contains("@") || !email.substringAfter("@").contains(".") -> "Please type your email address."
            password.length < 6 -> if (signUp) "Please choose a password with at least 6 characters." else "Please type your password."
            else -> null
        }
        if (s.notice != null) return
        busy = true
        scope.launch {
            try { if (signUp) Auth.signUp(name, surname, email, password) else Auth.login(email, password); s.loggedIn(page.next) }
            catch (e: kotlinx.coroutines.CancellationException) { throw e }
            catch (e: Exception) { s.notice = Auth.words(e) }
            busy = false
        }
    }
    Column(Modifier.fillMaxSize()) {
        PageBar(if (signUp) "Create an account" else "Log in") { s.back() }
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Text(if (selling && signUp) "First, your account.\nThen your store." else if (signUp) "Join QuickCart" else "Welcome back", style = Huge.copy(fontSize = 29.sp, lineHeight = 32.sp), color = Ink)
            Row(Modifier.fillMaxWidth().shadow(8.dp, CircleShape).clip(CircleShape).background(Color.White).clickable(role = Role.Button) { s.notice = null; s.afterGoogle = page.next; context.tab(Auth.googleUrl()) }.heightIn(min = 54.dp), Arrangement.Center, Alignment.CenterVertically) {
                Text("G", style = Title, color = Color(0xFF3367D6)); Text("Continue with Google", Modifier.padding(start = 12.dp), style = Name, color = Ink)
            }
            val link = TextLinkStyles(SpanStyle(color = GreenDeep, fontWeight = FontWeight.Bold))
            Text(buildAnnotatedString {
                append(if (signUp) "By creating an account or continuing with Google, you agree to our " else "By logging in or continuing with Google, you agree to our ")
                withLink(LinkAnnotation.Clickable("terms", link) { context.site("terms") }) { append("Terms") }
                append(" and ")
                withLink(LinkAnnotation.Clickable("privacy", link) { context.site("privacy") }) { append("Privacy Policy") }
                append(".")
            }, style = Small.copy(fontSize = 14.sp, lineHeight = 20.sp), color = Muted)
            Row(verticalAlignment = Alignment.CenterVertically) { HorizontalDivider(Modifier.weight(1f), color = Color(0xFFCFD8CB)); Text("or use your email", Modifier.padding(horizontal = 12.dp), style = Small, color = Muted); HorizontalDivider(Modifier.weight(1f), color = Color(0xFFCFD8CB)) }
            if (signUp) {
                Field("First name", name, { name = it }, fill = ContentType.PersonFirstName)
                Field("Surname", surname, { surname = it }, fill = ContentType.PersonLastName)
            }
            Field("Email", email, { email = it }, KeyboardType.Email, "you@example.com", if (signUp) ContentType.NewUsername else ContentType.Username)
            Field("Password", password, { password = it }, KeyboardType.Password, if (signUp) "At least 6 characters" else "", if (signUp) ContentType.NewPassword else ContentType.Password, secret = true, last = true) { send() }
            s.notice?.let { Notice(it) }
            GlossButton(if (busy) "One moment…" else if (signUp) "Create account" else "Log in", Modifier.fillMaxWidth()) { send() }
            if (!signUp) Text("Forgot password?", Modifier.align(Alignment.CenterHorizontally).clip(CircleShape).clickable(role = Role.Button) { context.site("reset-password") }.padding(12.dp), style = Strong, color = GreenDeep)
            Row(Modifier.align(Alignment.CenterHorizontally), verticalAlignment = Alignment.CenterVertically) {
                Text(if (signUp) "Already have an account?" else "New to QuickCart?", style = Body, color = Muted)
                Text(if (signUp) "Log in" else "Create an account", Modifier.clip(CircleShape).clickable(role = Role.Button) { signUp = !signUp; s.notice = null }.padding(horizontal = 8.dp, vertical = 12.dp), style = Strong, color = GreenDeep)
            }
        }
    }
}

@Composable
private fun Notice(text: String, good: Boolean = false) = Text(text, Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(if (good) GreenPale else Color(0xFFFFE4DC)).padding(14.dp), style = Strong.copy(fontSize = 14.sp), color = if (good) GreenInk else Color(0xFF7A1E08))

@Composable
fun ProfileScreen(s: AppState) {
    val scope = rememberCoroutineScope()
    val me = Auth.account
    if (me == null) { LaunchedEffect(Unit) { s.back() }; return }
    var name by rememberSaveable { mutableStateOf(me.name) }
    var surname by rememberSaveable { mutableStateOf(me.surname) }
    var phone by rememberSaveable { mutableStateOf(me.phone) }
    var whatsapp by rememberSaveable { mutableStateOf(me.whatsapp) }
    var city by rememberSaveable { mutableStateOf(me.city) }
    var busy by remember { mutableStateOf(false) }
    var said by remember { mutableStateOf<String?>(null) }
    var good by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    var sure by remember { mutableStateOf("") }
    var problem by remember { mutableStateOf<String?>(null) }
    val context = LocalContext.current
    val ready = !busy && sure.trim().equals("DELETE", true)
    if (deleting) AlertDialog({ if (!busy) deleting = false }, containerColor = Color.White,
        title = { Text("Delete your account?", style = Title, color = Ink) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                Text("This removes your profile, messages and reviews" + (if (me.seller) ", and your store with all its products" else "") + ". It can't be undone.", style = Body, color = Muted)
                Field("Type DELETE to confirm", sure, { sure = it }, last = true)
                problem?.let { Notice(it) }
            }
        },
        confirmButton = { TextButton({
            busy = true; problem = null
            scope.launch {
                try {
                    val kept = Auth.deleteAccount()
                    android.widget.Toast.makeText(context, if (kept) "Your QuickCart account is deleted. Your EstateZim login stays." else "Your account is deleted.", android.widget.Toast.LENGTH_LONG).show()
                    deleting = false; s.go(Tab.Me)
                } catch (e: kotlinx.coroutines.CancellationException) { throw e }
                catch (e: Exception) { problem = Auth.words(e) }
                busy = false
            }
        }, enabled = ready) { Text(if (busy) "Deleting…" else "Delete for good", style = Name, color = if (ready) Color(0xFFB4300F) else Muted) } },
        dismissButton = { TextButton({ deleting = false }, enabled = !busy) { Text("Keep my account", style = Name, color = GreenDeep) } })
    Column(Modifier.fillMaxSize()) {
        PageBar("My profile") { s.back() }
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Field("First name", name, { name = it; said = null }, fill = ContentType.PersonFirstName)
            Field("Surname", surname, { surname = it; said = null }, fill = ContentType.PersonLastName)
            Field("Email", me.email, {}, KeyboardType.Email, enabled = false)
            Field("Phone number", phone, { phone = it; said = null }, KeyboardType.Phone, "0771234567", ContentType.PhoneNumber)
            Field("WhatsApp number, if you sell", whatsapp, { whatsapp = it; said = null }, KeyboardType.Phone, "0771234567")
            Field("Town or city", city, { city = it; said = null }, hint = "e.g. Bulawayo", last = true)
            said?.let { Notice(it, good) }
            GlossButton(if (busy) "Saving…" else "Save changes", Modifier.fillMaxWidth()) {
                if (!busy) { busy = true; scope.launch {
                    try { Auth.save(name, surname, phone, whatsapp, city); good = true; said = "Saved." }
                    catch (e: kotlinx.coroutines.CancellationException) { throw e }
                    catch (e: Exception) { good = false; said = Auth.words(e) }
                    busy = false
                } }
            }
            Text("Your email and numbers here are private. Buyers only see the WhatsApp number you put on your store.", style = Small, color = Muted)
            HorizontalDivider(color = Color(0xFFCFD8CB))
            Text("Delete my account", Modifier.align(Alignment.CenterHorizontally).clip(CircleShape).clickable(role = Role.Button) { sure = ""; problem = null; deleting = true }.padding(horizontal = 18.dp, vertical = 14.dp), style = Strong, color = Color(0xFFB4300F))
        }
    }
}

// ---------- Website pages, already logged in ----------

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun SiteScreen(s: AppState, page: Page.SitePage) {
    val context = LocalContext.current
    var loading by remember { mutableStateOf(true) }
    var broken by remember { mutableStateOf(false) }
    var files by remember { mutableStateOf<ValueCallback<Array<Uri>>?>(null) }
    var place by remember { mutableStateOf<Pair<String, GeolocationPermissions.Callback>?>(null) }
    val pickFile = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        files?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(r.resultCode, r.data)); files = null
    }
    val askPlace = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { r ->
        place?.let { (origin, answer) -> answer.invoke(origin, r.values.any { it }, false) }; place = null
    }
    val web = remember(page) {
        Auth.webOpen = true
        WebView(context).apply {
            settings.javaScriptEnabled = true; settings.domStorageEnabled = true
            settings.allowFileAccess = false; settings.allowContentAccess = false
            settings.userAgentString += " QuickCartApp/" + BuildConfig.VERSION_NAME
            setBackgroundColor(0xFFF1F4ED.toInt())
            var started = false
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
                    val u = r.url
                    if (u.host != "quickcartzw.store" || u.scheme != "https") { context.leave(u); return true }
                    // The login ran out or was ended on the page: carry on with the app's own login instead.
                    if (u.path.orEmpty().removeSuffix(".html") in setOf("/seller-login", "/signup", "/seller-register")) { s.loginEnded(page); return true }
                    val slug = u.getQueryParameter("slug")
                    if (slug != null && u.path.orEmpty().removeSuffix(".html") == "/store") { s.open(Page.StorePage(slug)); return true }
                    if (u.path.orEmpty().removeSuffix(".html") in setOf("", "/", "/index")) { s.go(Tab.Home); return true }
                    return false
                }
                // The ads tag is for web browsers only, so it never loads inside the app.
                override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? =
                    if (r.url.host.orEmpty().let { it.endsWith("googlesyndication.com") || it.endsWith("doubleclick.net") }) WebResourceResponse("text/plain", "utf-8", ByteArrayInputStream(ByteArray(0))) else null
                override fun onPageFinished(v: WebView, url: String) {
                    if (!url.startsWith(SITE) || url == SITE) return
                    if (!started) { started = true; v.clearHistory() }
                    loading = false; readLogin(v)
                }
                override fun onReceivedError(v: WebView, r: WebResourceRequest, e: WebResourceError) { if (r.isForMainFrame) { broken = true; loading = false } }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(v: WebView, answer: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
                    files?.onReceiveValue(null); files = answer
                    return try { pickFile.launch(p.createIntent()); true } catch (e: Exception) { files = null; false }
                }
                override fun onGeolocationPermissionsShowPrompt(origin: String, answer: GeolocationPermissions.Callback) {
                    val wanted = arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION)
                    if (Uri.parse(origin).host != "quickcartzw.store") answer.invoke(origin, false, false)
                    else if (wanted.any { ContextCompat.checkSelfPermission(context, it) == PackageManager.PERMISSION_GRANTED }) answer.invoke(origin, true, false)
                    else { place = origin to answer; askPlace.launch(wanted) }
                }
            }
            open(page.path)
        }
    }
    fun close() { s.back() }
    BackHandler { if (web.canGoBack() && !broken) web.goBack() else close() }
    DisposableEffect(web) {
        onDispose {
            val v = web
            v.evaluateJavascript("localStorage.getItem('${Auth.STORAGE_KEY}')") { text ->
                MainScope().launch { if (!Auth.ended) takeLogin(v.url, text); Auth.webOpen = false; v.destroy(); runCatching { if (Auth.account != null) Auth.loadAccount() }; s.load() }
            }
        }
    }
    Column(Modifier.fillMaxSize()) {
        PageBar(page.title) { close() }
        if (loading) LinearProgressIndicator(Modifier.fillMaxWidth(), color = Green, trackColor = InkSoft)
        if (broken) Column(Modifier.fillMaxSize().padding(36.dp), Arrangement.Center, Alignment.CenterHorizontally) {
            Text("No connection", style = Title, color = Ink)
            Text("Check your internet and try again.", Modifier.padding(top = 6.dp, bottom = 20.dp), style = Body, color = Muted)
            GlossButton("Try again") { broken = false; loading = true; web.open(page.path) }
        } else AndroidView({ web }, Modifier.weight(1f).fillMaxWidth())
    }
}

/** Hands the app's login to the website page, on our own address only, then opens the page. */
private fun WebView.open(path: String) {
    val login = JSONObject.quote(Auth.sessionText().orEmpty()).replace("<", "\\u003c")
    val target = JSONObject.quote(SITE + path)
    loadDataWithBaseURL(SITE, "<script>try{localStorage.setItem('${Auth.STORAGE_KEY}',$login)}catch(e){}location.replace($target)</script>", "text/html", "utf-8", null)
}
private fun readLogin(v: WebView) = v.evaluateJavascript("localStorage.getItem('${Auth.STORAGE_KEY}')") { text -> val at = v.url; MainScope().launch { takeLogin(at, text) } }
private suspend fun takeLogin(url: String?, text: String?) {
    if (url == null || !url.startsWith(SITE) || url == SITE || text == null) return
    Auth.adopt(if (text == "null") null else runCatching { JSONArray("[$text]").getString(0) }.getOrNull() ?: return)
}
private fun android.content.Context.leave(u: Uri) {
    if (u.scheme !in setOf("https", "http", "tel", "mailto", "whatsapp")) return
    runCatching { startActivity(Intent(Intent.ACTION_VIEW, u).apply { if (this@leave !is Activity) addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }) }
}
