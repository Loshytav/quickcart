package store.quickcartzw.app

import android.content.Context
import android.net.Uri
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.text.NumberFormat
import java.util.Locale
import java.util.UUID

const val SITE = "https://quickcartzw.store/"

data class Category(val id: Int, val name: String, val icon: String)

data class Store(
    val id: String, val slug: String, val name: String, val description: String, val place: String,
    val whatsapp: String, val logo: String?, val cover: String?, val categoryId: Int, val sellerId: String?,
    val address: String?, val directions: String?, val lat: Double?, val lng: Double?,
    val delivery: String?, val delivers: Boolean, val freeDelivery: Boolean, val deliveryNote: String?,
) {
    val url get() = SITE + "store?slug=" + Uri.encode(slug)
}

data class Product(
    val id: String, val name: String, val description: String, val size: String, val price: String,
    val images: List<String>, val inStock: Boolean, val categoryId: Int,
    val storeId: String, val storeSlug: String, val storeName: String, val storePlace: String, val whatsapp: String,
)

data class Rating(val stars: Double, val count: Int)

/** Everything the app shows. "stale" means it came from the phone's saved copy because there was no connection. */
data class Catalogue(
    val categories: List<Category>, val stores: List<Store>, val products: List<Product>,
    val ratings: Map<String, Rating>, val stale: Boolean,
)

private fun JSONObject.text(key: String): String = if (isNull(key)) "" else optString(key).trim()
private fun JSONObject.textOrNull(key: String): String? = text(key).ifEmpty { null }
private fun JSONObject.numberOrNull(key: String): Double? = if (isNull(key)) null else optDouble(key).takeIf { !it.isNaN() }
private fun <T> JSONArray.map(f: (JSONObject) -> T): List<T> = (0 until length()).map { f(getJSONObject(it)) }

fun fullUrl(path: String): String = if (path.startsWith("http")) path else SITE + path.removePrefix("/")

fun priceText(o: JSONObject): String = o.numberOrNull("price")?.let { money(it, o.text("currency")) } ?: "Ask price"

/** What the seller says about delivery, or null when they haven't said. */
private fun deliveryText(o: JSONObject): String? = when (o.text("delivery")) {
    "free" -> "Free delivery"
    "none" -> "Collection only"
    "paid" -> o.numberOrNull("delivery_fee")?.let { "Delivery " + money(it, o.text("delivery_currency")) } ?: "Delivers, ask for the price"
    "ask" -> "Delivers, ask for the price"
    else -> null
}

private fun money(n: Double, currency: String): String {
    val f = NumberFormat.getNumberInstance(Locale.US)
    if (n % 1.0 != 0.0) { f.minimumFractionDigits = 2; f.maximumFractionDigits = 2 }
    val symbol = when (val c = currency) {
        "USD" -> "$"; "ZAR" -> "R"; "BWP" -> "P"; "GBP" -> "£"; "EUR" -> "€"; "ZWG" -> "ZiG "; "" -> ""; else -> "$c "
    }
    return symbol + f.format(n)
}

object Repo {
    private const val API = "https://eaaiccgguqkylgsufdjf.supabase.co/rest/v1/"
    private const val KEY = "sb_publishable_0Nj5DiAJoUoRSnCGvnuOZQ_34tknJ4w" // public key: it can only read public rows
    private val background = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private lateinit var dir: File
    private lateinit var visitor: String
    private val visit = UUID.randomUUID().toString().replace("-", "").take(24)

    fun init(context: Context) {
        dir = File(context.filesDir, "catalogue").apply { mkdirs() }
        val prefs = context.getSharedPreferences("quickcart", Context.MODE_PRIVATE)
        visitor = prefs.getString("visitor", null) ?: UUID.randomUUID().toString().replace("-", "").take(24)
            .also { prefs.edit().putString("visitor", it).apply() }
    }

    private fun open(url: String): HttpURLConnection = (URL(url).openConnection() as HttpURLConnection).apply {
        connectTimeout = 12_000; readTimeout = 20_000
        setRequestProperty("User-Agent", "QuickCartApp/" + BuildConfig.VERSION_NAME + " (Android; Mobile)")
    }

    private fun download(query: String): String {
        val c = open(API + query)
        try {
            c.setRequestProperty("apikey", KEY)
            if (c.responseCode != 200) throw java.io.IOException("Server answered " + c.responseCode)
            return c.inputStream.bufferedReader().use { it.readText() }
        } finally { c.disconnect() }
    }

    private val queries = mapOf(
        "categories" to "qc_categories?select=id,name,icon&order=sort_order",
        "stores" to "qc_stores?select=*&status=eq.active&order=created_at.desc&limit=500",
        "products" to "qc_products?select=*,qc_stores!inner(slug,name,city,location,whatsapp_number,status)&qc_stores.status=eq.active&order=in_stock.desc,created_at.desc&limit=1000",
        "ratings" to "qc_rating_summary?select=account_id,avg_stars,rating_count",
    )

    suspend fun saved(): Catalogue? = withContext(Dispatchers.IO) {
        runCatching { parse(queries.keys.associateWith { File(dir, it).readText() }, stale = true) }.getOrNull()
    }

    suspend fun fresh(): Catalogue = withContext(Dispatchers.IO) {
        val raw = queries.mapValues { download(it.value) }
        val result = parse(raw, stale = false)
        raw.forEach { (name, text) -> runCatching { File(dir, name).writeText(text) } }
        result
    }

    private fun parse(raw: Map<String, String>, stale: Boolean) = Catalogue(
        categories = JSONArray(raw.getValue("categories")).map { Category(it.getInt("id"), it.text("name"), it.text("icon")) },
        stores = JSONArray(raw.getValue("stores")).map { o ->
            val shop = o.optBoolean("has_shop")
            Store(o.getString("id"), o.text("slug"), o.text("name"), o.text("description"),
                o.text("location").ifEmpty { o.text("city") }.ifEmpty { "Zimbabwe" }, o.text("whatsapp_number"),
                o.textOrNull("logo_url")?.let(::fullUrl), o.textOrNull("cover_url")?.let(::fullUrl), o.optInt("category_id"), o.textOrNull("seller_id"),
                if (shop) o.textOrNull("shop_address") else null, if (shop) o.textOrNull("shop_directions") else null,
                if (shop) o.numberOrNull("shop_lat") else null, if (shop) o.numberOrNull("shop_lng") else null,
                deliveryText(o), o.text("delivery") in setOf("free", "paid", "ask"), o.text("delivery") == "free", o.textOrNull("delivery_note"))
        },
        products = JSONArray(raw.getValue("products")).map { o ->
            val s = o.optJSONObject("qc_stores") ?: JSONObject()
            val pics = o.optJSONArray("images") ?: JSONArray()
            Product(o.getString("id"), o.text("name"), o.text("description"), o.text("size"), priceText(o),
                (0 until pics.length()).map { pics.optString(it) }.filter { it.isNotBlank() }.map(::fullUrl),
                o.optBoolean("in_stock", true), o.optInt("category_id"), o.text("store_id"), s.text("slug"), s.text("name"),
                s.text("location").ifEmpty { s.text("city") }.ifEmpty { "Zimbabwe" }, s.text("whatsapp_number"))
        },
        ratings = JSONArray(raw.getValue("ratings")).map { it.text("account_id") to Rating(it.optDouble("avg_stars", 0.0), it.optInt("rating_count")) }.toMap(),
        stale = stale,
    )

    /** The name of a newer version on the website, if there is one. */
    suspend fun newerVersion(): String? = withContext(Dispatchers.IO) {
        runCatching {
            val c = open(SITE + "app.json")
            try { JSONObject(c.inputStream.bufferedReader().use { it.readText() }).takeIf { it.getInt("code") > BuildConfig.VERSION_CODE }?.getString("name") } finally { c.disconnect() }
        }.getOrNull()
    }

    /** Same anonymous counts as the website, so sellers see app visits in their dashboard. */
    fun event(kind: String, storeId: String, productId: String? = null) = post(API + "qc_events",
        JSONObject().put("kind", kind).put("store_id", storeId).put("product_id", productId ?: JSONObject.NULL), true)

    fun page(path: String) = post(SITE + "api/visit",
        JSONObject().put("v", visitor).put("s", visit).put("k", "page").put("p", "/app$path").put("src", "android app"), false)

    private fun post(url: String, body: JSONObject, key: Boolean) {
        if (BuildConfig.DEBUG) return
        background.launch {
            runCatching {
                val c = open(url)
                c.requestMethod = "POST"; c.doOutput = true
                c.setRequestProperty("Content-Type", "application/json")
                if (key) { c.setRequestProperty("apikey", KEY); c.setRequestProperty("Prefer", "return=minimal") }
                c.outputStream.use { it.write(body.toString().toByteArray()) }
                c.responseCode
                c.disconnect()
            }
        }
    }
}
