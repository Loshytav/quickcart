package store.quickcartzw.app

import android.app.Application
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.browser.customtabs.CustomTabColorSchemeParams
import androidx.browser.customtabs.CustomTabsIntent
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.lifecycle.lifecycleScope
import coil.ImageLoader
import coil.ImageLoaderFactory
import coil.disk.DiskCache
import kotlinx.coroutines.launch

class App : Application(), ImageLoaderFactory {
    override fun onCreate() { super.onCreate(); Repo.init(this); Auth.init(this) }
    // Pictures are kept on the phone, so looking at a shop twice doesn't use data twice.
    override fun newImageLoader() = ImageLoader.Builder(this)
        .diskCache { DiskCache.Builder().directory(cacheDir.resolve("pictures")).maxSizeBytes(80L * 1024 * 1024).build() }
        .respectCacheHeaders(false).crossfade(180).build()
}

class MainActivity : ComponentActivity() {
    private val state by lazy { AppState(getSharedPreferences("quickcart", Context.MODE_PRIVATE)) }

    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge(SystemBarStyle.dark(0), SystemBarStyle.light(0, 0x55000000))
        if (savedInstanceState == null) follow(intent)
        setContent { QuickCartApp(state) }
    }
    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); follow(intent) }
    private fun follow(intent: Intent?) {
        val link = intent?.data ?: return
        if (link.path == "/app-login") {
            val code = link.getQueryParameter("code")
            lifecycleScope.launch {
                try {
                    if (code == null) throw Problem("Google sign-in was cancelled. You can try again.")
                    Auth.finishGoogle(code); state.loggedIn(state.afterGoogle)
                } catch (e: Exception) {
                    if (state.stack.lastOrNull() !is Page.LoginPage) state.open(Page.LoginPage(false))
                    state.notice = Auth.words(e)
                }
            }
        } else link.getQueryParameter("slug")?.let { state.open(Page.StorePage(it)) }
    }
}

enum class Tab(val label: String) { Home("Home"), Search("Search"), Stores("Stores"), Saved("Saved"), Me("Me") }

sealed interface Page {
    data class StorePage(val slug: String) : Page
    data class ProductPage(val id: String) : Page
    data class LoginPage(val signUp: Boolean, val next: String? = null) : Page
    data object ProfilePage : Page
    data class SitePage(val path: String, val title: String) : Page
}

class AppState(private val prefs: android.content.SharedPreferences) {
    var tab by mutableStateOf(Tab.Home)
    val stack = mutableStateListOf<Page>()
    var catalogue by mutableStateOf<Catalogue?>(null)
    var loading by mutableStateOf(true)
    var failed by mutableStateOf(false)
    var update by mutableStateOf<String?>(null)
    var query by mutableStateOf("")
    var category by mutableStateOf<Int?>(null)
    var saved by mutableStateOf(prefs.getStringSet("saved", emptySet())!!.toSet())
        private set

    fun open(page: Page) { if (page is Page.LoginPage) notice = null; if (stack.lastOrNull() != page) stack.add(page) }
    fun back() { if (stack.isNotEmpty()) stack.removeAt(stack.lastIndex) else tab = Tab.Home }
    fun go(t: Tab) { stack.clear(); tab = t }
    /** Message shown on the login page. */
    var notice by mutableStateOf<String?>(null)
    var afterGoogle: String? = null
    /** Sellers go to their store; everyone else makes an account first. */
    fun sell() { notice = null; open(if (Auth.account != null) Page.SitePage("seller-dashboard", "My store") else Page.LoginPage(true, "seller-dashboard")) }
    /** Reports need an account, which keeps fake ones out. */
    fun report(store: Store?) {
        val path = "report" + (store?.let { "?store=" + it.id + "&name=" + Uri.encode(it.name) } ?: "")
        if (Auth.account != null) open(Page.SitePage(path, "Report a seller")) else { open(Page.LoginPage(false, path)); notice = "Log in to send a report. It keeps fake reports out." }
    }
    fun loginEnded(page: Page.SitePage) {
        kotlinx.coroutines.MainScope().launch {
            Auth.end()
            stack.remove(page); open(Page.LoginPage(false, page.path)); notice = "Please log in again to open this page."
        }
    }
    fun loggedIn(next: String?) {
        notice = null; afterGoogle = null
        stack.removeAll { it is Page.LoginPage }
        if (next != null) open(Page.SitePage(next, mapOf("messages" to "Messages", "report" to "Report a seller")[next.substringBefore("?")] ?: "My store")) else if (stack.isEmpty()) tab = Tab.Me
    }
    fun browse(categoryId: Int?) { category = categoryId; query = ""; go(Tab.Search) }
    fun toggleSaved(id: String) {
        saved = if (id in saved) saved - id else saved + id
        prefs.edit().putStringSet("saved", saved).apply()
    }
    /** Mobile data comes and goes, so keep trying quietly until the shops have loaded. */
    suspend fun keepFresh() {
        load()
        var wait = 3_000L
        while (failed) { kotlinx.coroutines.delay(wait); wait = minOf(wait * 2, 30_000L); load() }
    }
    suspend fun load() {
        loading = true
        if (catalogue == null) catalogue = Repo.saved()
        try { catalogue = Repo.fresh(); failed = false }
        catch (e: kotlinx.coroutines.CancellationException) { throw e }
        catch (e: Exception) { android.util.Log.w("QuickCart", "Could not refresh", e); failed = true; catalogue = catalogue?.copy(stale = true) }
        loading = false
        if (BuildConfig.SELF_UPDATE) update = Repo.newerVersion()
    }
}

// ---- Leaving the app ----

private fun Context.launch(intent: Intent, problem: String) {
    try { startActivity(intent) } catch (e: ActivityNotFoundException) { Toast.makeText(this, problem, Toast.LENGTH_LONG).show() }
}

fun Context.whatsApp(number: String, text: String) =
    launch(Intent(Intent.ACTION_VIEW, Uri.parse("https://wa.me/" + number.filter(Char::isDigit) + "?text=" + Uri.encode(text))), "WhatsApp isn't installed on this phone.")

fun Context.directionsTo(s: Store) {
    val target = if (s.lat != null && s.lng != null) "${s.lat},${s.lng}" else s.address + ", " + s.place
    launch(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/maps/dir/?api=1&destination=" + Uri.encode(target))), "No maps app found on this phone.")
}

fun Context.share(text: String) =
    launch(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), "Share"), "Nothing to share with.")

/** Opens a page in a secure browser tab. */
fun Context.site(path: String) = tab(SITE + path)
fun Context.tab(address: String) {
    val url = Uri.parse(address)
    val colours = CustomTabColorSchemeParams.Builder().setToolbarColor(0xFF0B1120.toInt()).setNavigationBarColor(0xFF0B1120.toInt()).build()
    try { CustomTabsIntent.Builder().setDefaultColorSchemeParams(colours).setShowTitle(true).build().launchUrl(this, url) }
    catch (e: ActivityNotFoundException) { launch(Intent(Intent.ACTION_VIEW, url), "No browser found on this phone.") }
}
