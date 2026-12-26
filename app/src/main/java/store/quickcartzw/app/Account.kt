package store.quickcartzw.app

import android.content.Context
import android.content.SharedPreferences
import android.net.Uri
import android.util.Base64
import android.webkit.WebStorage
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.security.SecureRandom

data class Account(
    val id: String, val name: String, val surname: String, val username: String, val email: String,
    val phone: String, val whatsapp: String, val city: String, val country: String, val seller: Boolean,
) {
    val fullName get() = "$name $surname".trim()
    val initials get() = (name.take(1) + surname.take(1)).uppercase().ifEmpty { "?" }
}

/** A problem worded for the person using the app. */
class Problem(message: String) : Exception(message)

object Auth {
    private const val HOST = "https://eaaiccgguqkylgsufdjf.supabase.co/"
    private const val KEY = "sb_publishable_0Nj5DiAJoUoRSnCGvnuOZQ_34tknJ4w" // public key
    const val STORAGE_KEY = "sb-eaaiccgguqkylgsufdjf-auth-token" // where the website keeps the same login
    private const val RETURN = SITE + "app-login"
    private lateinit var prefs: SharedPreferences
    private val refreshing = Mutex()

    var account by mutableStateOf<Account?>(null)
        private set
    private var session: JSONObject? = null
    /** The website page inside the app looks after the login while it is open. */
    @Volatile var webOpen = false
    /** True once a page reported that the login is over, so nothing old is read back. */
    @Volatile var ended = false
    suspend fun end() { ended = true; forget() }

    fun init(context: Context) {
        prefs = context.getSharedPreferences("account", Context.MODE_PRIVATE)
        session = prefs.getString("session", null)?.let { runCatching { JSONObject(it) }.getOrNull() }
        if (session != null) account = prefs.getString("account", null)?.let { runCatching { read(JSONObject(it)) }.getOrNull() }
    }
    fun sessionText(): String? = session?.toString()

    // ---- Logging in and out ----

    suspend fun login(email: String, password: String) = start(post("auth/v1/token?grant_type=password", JSONObject().put("email", email.trim()).put("password", password)))

    suspend fun signUp(name: String, surname: String, email: String, password: String) {
        val answer = post("auth/v1/signup", JSONObject().put("email", email.trim()).put("password", password))
        if (!answer.has("access_token")) throw Problem("Almost done. Open the link we emailed you, then log in.")
        start(answer, name.trim(), surname.trim())
    }

    /** Google sign-in happens in the browser. The code it sends back only works together with the secret kept here. */
    fun googleUrl(): String {
        val secret = Base64.encodeToString(ByteArray(48).also { SecureRandom().nextBytes(it) }, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
        prefs.edit().putString("secret", secret).apply()
        val proof = Base64.encodeToString(MessageDigest.getInstance("SHA-256").digest(secret.toByteArray()), Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
        return HOST + "auth/v1/authorize?provider=google&redirect_to=" + Uri.encode(RETURN) + "&code_challenge=" + proof + "&code_challenge_method=s256"
    }
    suspend fun finishGoogle(code: String) {
        val secret = prefs.getString("secret", null) ?: throw Problem("Please tap \"Continue with Google\" again.")
        prefs.edit().remove("secret").apply()
        start(post("auth/v1/token?grant_type=pkce", JSONObject().put("auth_code", code).put("code_verifier", secret)))
    }

    private suspend fun start(answer: JSONObject, name: String? = null, surname: String? = null) {
        keep(answer)
        try { loadAccount(name, surname) } catch (e: Exception) { forget(); throw e }
    }

    suspend fun logout() {
        val old = session
        forget()
        if (old != null) runCatching { call("POST", "auth/v1/logout?scope=local", null, old.optString("access_token")) }
    }

    /** Deletes the account and everything in it on the server, then logs out here. True if the shared EstateZim login stays. */
    suspend fun deleteAccount(): Boolean {
        val (code, text) = call("POST", "functions/v1/qc-delete-account", JSONObject().put("confirm", "DELETE"), token(), 60_000)
        if (code != 200) throw Problem(explain(code, text))
        val kept = JSONObject(text).optBoolean("loginKept")
        forget()
        return kept
    }

    private fun keep(s: JSONObject) {
        ended = false
        if (!s.has("expires_at")) s.put("expires_at", System.currentTimeMillis() / 1000 + s.optLong("expires_in", 3600))
        session = s; prefs.edit().putString("session", s.toString()).apply()
    }
    private suspend fun forget() = withContext(Dispatchers.Main) {
        session = null; account = null
        prefs.edit().remove("session").remove("account").apply()
        runCatching { WebStorage.getInstance().deleteAllData() }
        Unit
    }

    /** Takes over whatever login the website page left behind, which may be newer, or none if they logged out there. */
    suspend fun adopt(text: String?) {
        if (session == null) return
        val s = text?.let { runCatching { JSONObject(it) }.getOrNull() }
        if (s == null || !s.has("refresh_token")) forget() else if (s.optString("refresh_token") != session?.optString("refresh_token")) keep(s)
    }

    private suspend fun token(): String = refreshing.withLock {
        val s = session ?: throw Problem("Please log in again.")
        if (webOpen || s.optLong("expires_at") - System.currentTimeMillis() / 1000 > 90) return s.getString("access_token")
        val (code, text) = call("POST", "auth/v1/token?grant_type=refresh_token", JSONObject().put("refresh_token", s.optString("refresh_token")), null)
        if (code in 400..403) { forget(); throw Problem("You've been logged out. Please log in again.") }
        if (code != 200) throw IOException("refresh $code")
        keep(JSONObject(text)); session!!.getString("access_token")
    }

    // ---- Profile ----

    suspend fun loadAccount(name: String? = null, surname: String? = null) {
        val t = token()
        var row = mine(t)
        if (row == null) {
            // First time here: make the same buyer account the website makes.
            val user = session!!.optJSONObject("user") ?: JSONObject()
            val known = user.optJSONObject("user_metadata")?.optString("full_name").orEmpty()
            val (code, text) = call("POST", "rest/v1/qc_accounts", JSONObject().put("id", user.getString("id")).put("name", name ?: known.ifEmpty { "QuickCart user" })
                .put("surname", surname.orEmpty()).put("email", user.optString("email")).put("is_seller", false), t)
            if (code !in 200..299 && code != 409) throw Problem(explain(code, text))
            row = mine(t) ?: throw IOException("no account")
        }
        store(row)
    }
    private suspend fun mine(t: String): JSONObject? {
        val (code, text) = call("POST", "rest/v1/rpc/qc_my_account", JSONObject(), t)
        if (code != 200) throw Problem(explain(code, text))
        return JSONArray(text).optJSONObject(0)
    }
    private suspend fun store(row: JSONObject) = withContext(Dispatchers.Main) {
        account = read(row); prefs.edit().putString("account", row.toString()).apply()
    }

    suspend fun save(name: String, surname: String, phone: String, whatsapp: String, city: String) {
        val me = account ?: throw Problem("Please log in again.")
        if (name.isBlank()) throw Problem("Please type your first name.")
        val number = if (whatsapp.isBlank()) null else whatsAppNumber(whatsapp) ?: throw Problem("Please check the WhatsApp number. Example: 0771234567, or start with the country code.")
        fun orNull(v: String): Any = v.trim().ifEmpty { null } ?: JSONObject.NULL
        val body = JSONObject().put("name", name.trim()).put("surname", surname.trim()).put("phone", orNull(phone)).put("whatsapp_number", number ?: JSONObject.NULL).put("city", orNull(city))
        if (me.country.isEmpty() || me.country == "ZW") body.put("country", "ZW").put("location", if (city.isBlank()) JSONObject.NULL else city.trim() + ", Zimbabwe")
        val (code, text) = call("PATCH", "rest/v1/qc_accounts?id=eq." + me.id, body, token())
        if (code !in 200..299) throw Problem(explain(code, text))
        loadAccount()
    }

    /** 077..., +263 77... and 00263... all become the 263... form WhatsApp links need. */
    fun whatsAppNumber(raw: String): String? {
        var n = raw.filter(Char::isDigit).removePrefix("00")
        if (Regex("0?7\\d{8}").matches(n)) n = "263" + n.removePrefix("0")
        if (n.startsWith("2630")) n = "263" + n.drop(4)
        if (n.startsWith("263") && n.length != 12) return null
        return n.takeIf { Regex("[1-9]\\d{9,14}").matches(it) }
    }

    private fun read(o: JSONObject): Account {
        fun t(k: String) = if (o.isNull(k)) "" else o.optString(k)
        return Account(t("id"), t("name"), t("surname"), t("username"), t("email"), t("phone"), t("whatsapp_number"), t("city"), t("country"), o.optBoolean("is_seller"))
    }

    // ---- Talking to the server ----

    private suspend fun post(path: String, body: JSONObject): JSONObject {
        val (code, text) = call("POST", path, body, null)
        if (code !in 200..299) throw Problem(explain(code, text))
        return JSONObject(text)
    }

    private suspend fun call(method: String, path: String, body: JSONObject?, bearer: String?, patience: Int = 25_000): Pair<Int, String> = withContext(Dispatchers.IO) {
        val c = URL(HOST + path).openConnection() as HttpURLConnection
        try {
            c.requestMethod = method; c.connectTimeout = 15_000; c.readTimeout = patience
            c.setRequestProperty("apikey", KEY); c.setRequestProperty("Content-Type", "application/json")
            if (bearer != null) c.setRequestProperty("Authorization", "Bearer $bearer")
            if (path.startsWith("rest/v1/qc_")) c.setRequestProperty("Prefer", "return=minimal")
            if (body != null) { c.doOutput = true; c.outputStream.use { it.write(body.toString().toByteArray()) } }
            val code = c.responseCode
            code to ((if (code < 400) c.inputStream else c.errorStream)?.bufferedReader()?.use { it.readText() }.orEmpty())
        } finally { c.disconnect() }
    }

    private fun explain(code: Int, text: String): String {
        val o = runCatching { JSONObject(text) }.getOrNull()
        val kind = o?.optString("error_code").orEmpty()
        val said = listOf("msg", "message", "error_description").firstNotNullOfOrNull { k -> o?.optString(k)?.takeIf { it.isNotEmpty() } }.orEmpty()
        return when {
            kind == "invalid_credentials" || said.contains("Invalid login", true) -> "That email and password don't match. Check them, or tap \"Forgot password?\"."
            kind == "user_already_exists" || said.contains("already registered", true) -> "There's already an account with this email. Log in instead."
            kind == "weak_password" || said.contains("Password should", true) -> "Please choose a longer password, with at least 6 characters."
            kind == "email_address_invalid" || said.contains("validate email", true) -> "Please check the email address."
            kind == "email_not_confirmed" -> "Please open the link we emailed you first, then log in."
            code == 429 -> "Too many tries. Please wait a minute and try again."
            else -> said.ifEmpty { "Something went wrong on our side. Please try again." }
        }
    }
    fun words(e: Exception) = if (e is Problem) e.message!! else "No connection. Check your internet and try again."
}
