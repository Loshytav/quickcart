package store.quickcartzw.app

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.*
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun QuickCartApp(s: AppState) = QuickCartTheme {
    val scope = rememberCoroutineScope()
    val holder = rememberSaveableStateHolder()
    // Runs each time the app comes to the front.
    val owner = androidx.lifecycle.compose.LocalLifecycleOwner.current
    LaunchedEffect(owner) { owner.repeatOnLifecycle(Lifecycle.State.STARTED) { s.keepFresh() } }
    BackHandler(s.stack.isNotEmpty() || s.tab != Tab.Home) { s.back() }
    val page = s.stack.lastOrNull()
    LaunchedEffect(page, s.tab) {
        Repo.page(when (page) { is Page.StorePage -> "/store"; is Page.ProductPage -> "/product"; null -> "/" + s.tab.name.lowercase() })
    }
    Column(Modifier.fillMaxSize().background(Paper)) {
        Box(Modifier.weight(1f)) {
            PullToRefreshBox(s.loading && s.catalogue != null, { scope.launch { s.load() } }, Modifier.fillMaxSize()) {
                AnimatedContent(page to s.tab, transitionSpec = {
                    if (targetState.first != null) (slideInHorizontally { it / 5 } + fadeIn()) togetherWith fadeOut() else fadeIn() togetherWith fadeOut()
                }, label = "page") { (p, tab) ->
                    val c = s.catalogue
                    holder.SaveableStateProvider(p?.toString() ?: tab.name) {
                        when {
                            c == null -> if (s.loading && !s.failed) Waiting() else NoConnection { scope.launch { s.load() } }
                            p is Page.StorePage -> StoreScreen(s, c, p.slug)
                            p is Page.ProductPage -> ProductScreen(s, c, p.id)
                            tab == Tab.Home -> HomeScreen(s, c)
                            tab == Tab.Search -> SearchScreen(s, c)
                            tab == Tab.Stores -> StoresScreen(s, c)
                            tab == Tab.Saved -> SavedScreen(s, c)
                            else -> SellScreen()
                        }
                    }
                }
            }
            // Keeps the clock and battery readable over photos.
            Box(Modifier.fillMaxWidth().background(Brush.verticalGradient(listOf(Color(0xB30B1120), Color(0x000B1120)))).statusBarsPadding().height(6.dp))
        }
        s.update?.let { v ->
            val context = LocalContext.current
            Row(Modifier.fillMaxWidth().background(GreenPale).clickable { context.site("app") }.padding(horizontal = 16.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                Text("QuickCart $v is ready", Modifier.weight(1f), style = Strong, color = GreenInk); Text("Update", style = Strong, color = GreenDeep)
            }
        }
        if (s.catalogue?.stale == true && s.failed) Text("No connection. Showing what you saw last time.", Modifier.fillMaxWidth().background(Color(0xFFFFE9C7)).padding(10.dp), style = Small, color = Color(0xFF6B4300), textAlign = TextAlign.Center)
        TabBar(s)
    }
}

@Composable
private fun TabBar(s: AppState) {
    val icons = mapOf(Tab.Home to Icons.Home, Tab.Search to Icons.Search, Tab.Stores to Icons.Shop, Tab.Saved to Icons.Heart, Tab.Sell to Icons.Plus)
    Row(Modifier.fillMaxWidth().shadow(18.dp).background(Color.White).navigationBarsPadding().padding(horizontal = 8.dp, vertical = 8.dp)) {
        Tab.entries.forEach { t ->
            val on = s.tab == t && s.stack.isEmpty()
            Column(Modifier.weight(1f).clip(RoundedCornerShape(18.dp)).clickable(role = Role.Tab) { s.go(t) }.semantics { selected = on }.padding(vertical = 4.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Box(Modifier.clip(CircleShape).background(if (on) Brush.verticalGradient(listOf(Color(0xFF5AF4A9), Color(0xFF17C46E))) else SolidColor(Color.Transparent)).padding(horizontal = 17.dp, vertical = 5.dp)) {
                    Icon(icons.getValue(t), null, Modifier.size(23.dp), tint = if (on) GreenInk else Muted)
                }
                Text(t.label, style = Small.copy(fontSize = 12.sp, fontWeight = if (on) FontWeight.SemiBold else FontWeight.Normal), color = if (on) Ink else Muted)
            }
        }
    }
}

// ---------- Home ----------

@Composable
private fun HomeScreen(s: AppState, c: Catalogue) {
    LazyVerticalGrid(GridCells.Adaptive(150.dp), Modifier.fillMaxSize(), contentPadding = gridPadding(), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        wide { Hero(s) }
        wide {
            LazyRow(contentPadding = PaddingValues(horizontal = 16.dp, vertical = 6.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                items(c.categories, key = { it.id }) { cat ->
                    Card(Modifier.width(118.dp), { s.browse(cat.id) }) {
                        Column(Modifier.fillMaxWidth().height(116.dp).padding(12.dp), verticalArrangement = Arrangement.SpaceBetween) {
                            Text(cat.icon, fontSize = 30.sp)
                            Text(cat.name, style = Small.copy(fontWeight = FontWeight.SemiBold, lineHeight = 16.sp), color = Ink, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        }
                    }
                }
            }
        }
        wide { Heading("New on QuickCart", "See all") { s.browse(null) } }
        products(s, c.products.take(12))
        if (c.stores.isNotEmpty()) {
            wide { Heading("Local stores", "See all") { s.go(Tab.Stores) } }
            wide {
                LazyRow(contentPadding = PaddingValues(horizontal = 16.dp, vertical = 6.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    items(c.stores.take(10), key = { it.id }) { StoreCard(s, c, it, Modifier.width(290.dp)) }
                }
            }
        }
        wide { SellBanner() }
    }
}

@Composable
private fun Hero(s: AppState) {
    Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(bottomStart = 34.dp, bottomEnd = 34.dp)).background(NightSky)) {
        Orb(120.dp, Color(0xFF8DFBC4), Green, Color(0xFF08804A), Modifier.align(Alignment.TopEnd).offset(38.dp, 58.dp))
        Orb(30.dp, Color(0xFFFFE0AE), Amber, Color(0xFFC26A05), Modifier.align(Alignment.TopEnd).offset((-104).dp, 78.dp))
        Column(Modifier.statusBarsPadding().padding(horizontal = 20.dp).padding(top = 14.dp, bottom = 26.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Image(painterResource(R.drawable.mark), null, Modifier.size(38.dp)); Spacer(Modifier.width(8.dp))
                Text(buildAnnotatedString { append("Quick"); withStyle(SpanStyle(color = Green)) { append("Cart") } }, style = Title, color = Color.White)
            }
            Spacer(Modifier.height(24.dp))
            Text("Find it locally.\nAsk on WhatsApp.", Modifier.semantics { heading() }, style = Huge, color = Color.White)
            Spacer(Modifier.height(20.dp))
            Row(Modifier.fillMaxWidth().shadow(14.dp, CircleShape).clip(CircleShape).background(Color.White).clickable { s.browse(null) }.padding(horizontal = 20.dp, vertical = 16.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Search, null, Modifier.size(21.dp), tint = GreenDeep); Spacer(Modifier.width(12.dp))
                Text("What are you looking for?", style = Body, color = Muted)
            }
        }
    }
}

@Composable
private fun SellBanner() {
    val context = LocalContext.current
    Box(Modifier.padding(16.dp).fillMaxWidth().clip(RoundedCornerShape(28.dp)).background(NightSky)) {
        Orb(92.dp, Color(0xFFFFC7B8), Coral, Color(0xFFB4300F), Modifier.align(Alignment.BottomEnd).offset(24.dp, 26.dp))
        Column(Modifier.padding(24.dp)) {
            Text("Do you sell something?", style = Title, color = Color.White)
            Text("Open a free store. Customers message you on WhatsApp.", Modifier.padding(top = 6.dp, bottom = 18.dp, end = 40.dp), style = Body, color = Color(0xFFC3CCDD))
            GlossButton("Open your free store") { context.site("seller-register?utm_source=android_app") }
        }
    }
}

// ---------- Search ----------

@Composable
private fun SearchScreen(s: AppState, c: Catalogue) {
    val keyboard = LocalSoftwareKeyboardController.current
    val found = remember(s.query, s.category, c) {
        val words = s.query.trim().lowercase().split(Regex("\\s+")).filter { it.isNotEmpty() }
        c.products.filter { p ->
            (s.category == null || p.categoryId == s.category) &&
                words.all { w -> (p.name + " " + p.description + " " + p.storeName + " " + p.storePlace).lowercase().contains(w) }
        }
    }
    Column(Modifier.fillMaxSize()) {
        Column(Modifier.fillMaxWidth().background(NightSky).statusBarsPadding().padding(vertical = 14.dp)) {
            Row(Modifier.padding(horizontal = 16.dp).fillMaxWidth().clip(CircleShape).background(Color.White).padding(start = 20.dp, end = 6.dp).heightIn(min = 54.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Search, null, Modifier.size(21.dp), tint = GreenDeep); Spacer(Modifier.width(12.dp))
                Box(Modifier.weight(1f)) {
                    if (s.query.isEmpty()) Text("Search products and shops", style = Body, color = Muted)
                    BasicTextField(s.query, { s.query = it }, Modifier.fillMaxWidth().semantics { contentDescription = "Search products and shops" }, singleLine = true, textStyle = Body.copy(color = Ink), cursorBrush = SolidColor(GreenDeep),
                        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search), keyboardActions = KeyboardActions { keyboard?.hide() })
                }
                if (s.query.isNotEmpty()) IconButton({ s.query = "" }) { Icon(Icons.Close, "Clear search", Modifier.size(20.dp), tint = Muted) }
            }
            Row(Modifier.horizontalScroll(rememberScrollState()).padding(horizontal = 16.dp).padding(top = 12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Chip("Everything", s.category == null) { s.category = null }
                c.categories.forEach { cat -> Chip(cat.icon + "  " + cat.name, s.category == cat.id) { s.category = cat.id } }
            }
        }
        if (found.isEmpty()) Empty(Icons.Search, "Nothing here yet", if (s.query.isBlank()) "No shop has listed anything in this category. New shops join every week." else "Try a shorter word, or choose \"Everything\".")
        else LazyVerticalGrid(GridCells.Adaptive(150.dp), Modifier.fillMaxSize(), contentPadding = gridPadding(16.dp), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) { products(s, found) }
    }
}

@Composable
private fun Chip(text: String, on: Boolean, onClick: () -> Unit) {
    Text(text, Modifier.clip(CircleShape).background(if (on) Green else Color(0x24FFFFFF)).clickable(role = Role.Button, onClick = onClick).semantics { selected = on }.padding(horizontal = 15.dp, vertical = 11.dp),
        style = Small.copy(fontWeight = FontWeight.SemiBold), color = if (on) GreenInk else Color.White, maxLines = 1)
}

// ---------- Stores, saved, sell ----------

@Composable
private fun StoresScreen(s: AppState, c: Catalogue) {
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 28.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        item { TopTitle("Local stores", if (c.stores.size == 1) "1 store and growing" else "${c.stores.size} stores") }
        items(c.stores, key = { it.id }) { StoreCard(s, c, it, Modifier.fillMaxWidth().padding(horizontal = 16.dp)) }
    }
}

@Composable
private fun SavedScreen(s: AppState, c: Catalogue) {
    val list = c.products.filter { it.id in s.saved }
    Column(Modifier.fillMaxSize()) {
        TopTitle("Saved", "Kept on this phone")
        if (list.isEmpty()) Empty(Icons.Heart, "Nothing saved yet", "Tap the heart on anything you like and it will wait for you here.")
        else LazyVerticalGrid(GridCells.Adaptive(150.dp), Modifier.fillMaxSize(), contentPadding = gridPadding(16.dp), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) { products(s, list) }
    }
}

@Composable
private fun SellScreen() {
    val context = LocalContext.current
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(bottomStart = 34.dp, bottomEnd = 34.dp)).background(NightSky)) {
            Orb(110.dp, Color(0xFFFFC7B8), Coral, Color(0xFFB4300F), Modifier.align(Alignment.TopEnd).offset(34.dp, 64.dp))
            Column(Modifier.statusBarsPadding().padding(24.dp)) {
                Text("Open your\nfree store", Modifier.semantics { heading() }, style = Huge, color = Color.White)
                Text("No fees and no commission. Customers message you straight on WhatsApp.", Modifier.padding(top = 10.dp, bottom = 22.dp, end = 70.dp), style = Body, color = Color(0xFFC3CCDD))
                GlossButton("Open a free store", Modifier.fillMaxWidth()) { context.site("seller-register?utm_source=android_app") }
                Spacer(Modifier.height(12.dp))
                GlossButton("I already have a store", Modifier.fillMaxWidth(), dark = true) { context.site("seller-login") }
            }
        }
        Column(Modifier.padding(horizontal = 20.dp, vertical = 24.dp), verticalArrangement = Arrangement.spacedBy(18.dp)) {
            Text("How it works", style = Title, color = Ink)
            listOf("Sign up" to "Your name, WhatsApp number and town.", "Name your store" to "Add your address and map pin if you have a shop.", "Add products" to "A photo and a price is enough to start.").forEachIndexed { i, (a, b) ->
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.size(46.dp).shadow(8.dp, RoundedCornerShape(16.dp)).clip(RoundedCornerShape(16.dp)).background(InkSoft), Alignment.Center) { Text("${i + 1}", style = Title.copy(fontSize = 20.sp), color = Green) }
                    Spacer(Modifier.width(14.dp))
                    Column { Text(a, style = Name, color = Ink); Text(b, style = Small.copy(fontSize = 14.sp), color = Muted) }
                }
            }
            HorizontalDivider(color = Color(0xFFDCE3D8))
            listOf("Messages" to "messages", "Report a seller" to "report", "Privacy policy" to "privacy", "Terms of service" to "terms").forEach { (label, path) ->
                Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).clickable { context.site(path) }.padding(vertical = 13.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(label, Modifier.weight(1f), style = Strong, color = Ink); Icon(Icons.Next, null, Modifier.size(18.dp), tint = Muted)
                }
            }
            Text("QuickCart " + BuildConfig.VERSION_NAME, style = Small, color = Muted)
        }
    }
}

// ---------- One store ----------

@Composable
private fun StoreScreen(s: AppState, c: Catalogue, slug: String) {
    val context = LocalContext.current
    val store = c.stores.find { it.slug == slug }
    if (store == null) { Column { TopTitle("Store not found", "It may have closed or changed its name.") }; return }
    LaunchedEffect(store.id) { Repo.event("store_view", store.id) }
    val list = c.products.filter { it.storeId == store.id }
    LazyVerticalGrid(GridCells.Adaptive(150.dp), Modifier.fillMaxSize(), contentPadding = gridPadding(), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        wide {
            Column(Modifier.clip(RoundedCornerShape(bottomStart = 34.dp, bottomEnd = 34.dp)).background(NightSky)) {
                Box(Modifier.fillMaxWidth().height(170.dp)) {
                    if (store.cover != null) Picture(store.cover, null, Modifier.fillMaxSize())
                    else {
                        Orb(130.dp, Color(0xFF8DFBC4), Green, Color(0xFF08804A), Modifier.align(Alignment.TopEnd).offset(16.dp, 4.dp))
                        Orb(38.dp, Color(0xFFFFE0AE), Amber, Color(0xFFC26A05), Modifier.align(Alignment.BottomEnd).offset((-140).dp, (-26).dp))
                    }
                    Row(Modifier.statusBarsPadding().padding(12.dp).fillMaxWidth(), Arrangement.SpaceBetween) {
                        RoundButton(Icons.Back, "Back") { s.back() }
                        RoundButton(Icons.Share, "Share this store") { context.share(store.name + " is on QuickCart: " + store.url) }
                    }
                }
                Column(Modifier.padding(horizontal = 20.dp).padding(bottom = 24.dp)) {
                    Box(Modifier.offset(y = (-34).dp).size(86.dp).shadow(16.dp, RoundedCornerShape(27.dp)).clip(RoundedCornerShape(27.dp)).background(Brush.verticalGradient(listOf(Color(0xFF6CF6B2), Green, Color(0xFF0FA85C)))), Alignment.Center) {
                        if (store.logo != null) Picture(store.logo, null, Modifier.fillMaxSize()) else Text(store.name.take(1).uppercase(), style = Huge, color = GreenInk)
                    }
                    Column(Modifier.offset(y = (-20).dp)) {
                        Text(store.name, Modifier.semantics { heading() }, style = Huge.copy(fontSize = 30.sp), color = Color.White)
                        Row(Modifier.padding(top = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Pin, null, Modifier.size(16.dp), tint = Color(0xFFB8C1D3)); Spacer(Modifier.width(5.dp))
                            Text(store.place, style = Small.copy(fontSize = 14.sp), color = Color(0xFFB8C1D3))
                            c.ratings[store.sellerId]?.takeIf { it.count > 0 }?.let { Spacer(Modifier.width(10.dp)); Pill("★ " + ratingText(it), Color(0x26FFFFFF), Color.White) }
                        }
                        if (store.description.isNotEmpty()) Text(store.description, Modifier.padding(top = 12.dp), style = Body, color = Color(0xFFD5DCE9))
                    }
                    if (store.whatsapp.isNotEmpty()) GlossButton("WhatsApp the shop", Modifier.fillMaxWidth(), Icons.Chat) {
                        Repo.event("whatsapp_click", store.id); context.whatsApp(store.whatsapp, "Hi! I found ${store.name} on QuickCart. What do you have available?")
                    }
                }
            }
        }
        if (store.delivery != null) wide {
            Card(Modifier.fillMaxWidth().padding(horizontal = 16.dp).padding(top = 6.dp)) { DeliveryRow(store, Modifier.padding(18.dp)) }
        }
        if (store.address != null) wide {
            Card(Modifier.fillMaxWidth().padding(horizontal = 16.dp).padding(top = 6.dp)) {
                Column(Modifier.padding(20.dp)) {
                    Text("Visit the shop", style = Title, color = Ink)
                    Text(store.address, Modifier.padding(top = 8.dp), style = Strong, color = Ink)
                    if (store.directions != null) Text(store.directions, Modifier.padding(top = 2.dp), style = Small.copy(fontSize = 14.sp), color = Muted)
                    GlossButton("Get directions", Modifier.padding(top = 16.dp).fillMaxWidth(), Icons.Pin, dark = true) { context.directionsTo(store) }
                    Text("Message the shop first to check that it's open.", Modifier.padding(top = 12.dp), style = Small, color = Muted)
                }
            }
        }
        wide { Heading("Catalogue", null, if (list.size == 1) "1 item" else "${list.size} items") {} }
        if (list.isEmpty()) wide { Text("This store hasn't added any products yet.", Modifier.padding(horizontal = 20.dp), style = Body, color = Muted) }
        products(s, list)
    }
}

@Composable
private fun DeliveryRow(store: Store, modifier: Modifier = Modifier) {
    Row(modifier, verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(46.dp).clip(RoundedCornerShape(15.dp)).background(GreenPale), Alignment.Center) { Icon(Icons.Van, null, Modifier.size(25.dp), tint = GreenDeep) }
        Spacer(Modifier.width(13.dp))
        Column { Text(store.delivery.orEmpty(), style = Name, color = Ink); store.deliveryNote?.let { Text(it, style = Small, color = Muted) } }
    }
}

private fun ratingText(r: Rating) = (if (r.stars % 1.0 == 0.0) r.stars.toInt().toString() else String.format(java.util.Locale.US, "%.1f", r.stars)) + " · " + r.count + (if (r.count == 1) " rating" else " ratings")

// ---------- One product ----------

@Composable
private fun ProductScreen(s: AppState, c: Catalogue, id: String) {
    val context = LocalContext.current
    val p = c.products.find { it.id == id }
    if (p == null) { TopTitle("Not available", "This product was removed by the seller."); return }
    val pager = rememberPagerState { maxOf(1, p.images.size) }
    Column(Modifier.fillMaxSize()) {
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
            Box {
                HorizontalPager(pager) { i -> Picture(p.images.getOrNull(i), p.name, Modifier.fillMaxWidth().aspectRatio(1f).clip(RoundedCornerShape(bottomStart = 34.dp, bottomEnd = 34.dp))) }
                Row(Modifier.statusBarsPadding().padding(12.dp).fillMaxWidth()) {
                    RoundButton(Icons.Back, "Back") { s.back() }
                    Spacer(Modifier.weight(1f))
                    RoundButton(Icons.Share, "Share") { context.share("${p.name}, ${p.price} from ${p.storeName} on QuickCart: ${SITE}store?slug=${p.storeSlug}") }
                    Spacer(Modifier.width(10.dp))
                    SaveButton(s, p)
                }
                if (p.images.size > 1) Pill("${pager.currentPage + 1} of ${p.images.size}", Color(0xCC0B1120), Color.White, Modifier.align(Alignment.BottomCenter).padding(14.dp))
            }
            Column(Modifier.padding(20.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    c.categories.find { it.id == p.categoryId }?.let { Pill(it.icon + "  " + it.name) }
                    if (!p.inStock) Pill("On request", Color(0xFFFFE9C7), Color(0xFF6B4300))
                }
                Text(p.name, Modifier.padding(top = 12.dp).semantics { heading() }, style = Huge.copy(fontSize = 29.sp, lineHeight = 32.sp), color = Ink)
                Row(Modifier.padding(top = 6.dp), verticalAlignment = Alignment.Bottom) {
                    Text(p.price, style = Huge.copy(fontSize = 27.sp), color = GreenDeep)
                    if (p.size.isNotEmpty()) Text("  " + p.size, Modifier.padding(bottom = 4.dp), style = Body, color = Muted)
                }
                if (p.description.isNotEmpty()) Text(p.description, Modifier.padding(top = 14.dp), style = Body, color = Color(0xFF34405A))
                Card(Modifier.padding(top = 22.dp).fillMaxWidth(), { s.open(Page.StorePage(p.storeSlug)) }) {
                    Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.size(46.dp).clip(RoundedCornerShape(15.dp)).background(Brush.verticalGradient(listOf(Color(0xFF6CF6B2), Color(0xFF17C46E)))), Alignment.Center) { Text(p.storeName.take(1).uppercase(), style = Title, color = GreenInk) }
                        Spacer(Modifier.width(13.dp))
                        Column(Modifier.weight(1f)) { Text(p.storeName, style = Name, color = Ink); Text(p.storePlace, style = Small, color = Muted) }
                        Icon(Icons.Next, null, Modifier.size(20.dp), tint = Muted)
                    }
                }
                c.stores.find { it.id == p.storeId }?.takeIf { it.delivery != null }?.let { DeliveryRow(it, Modifier.padding(top = 18.dp)) }
                Text("Pay only when you're happy with the item. Meet in a public place where you can.", Modifier.padding(top = 18.dp), style = Small, color = Muted)
            }
        }
        if (p.whatsapp.isNotEmpty()) Box(Modifier.fillMaxWidth().background(Color.White).padding(horizontal = 16.dp, vertical = 12.dp)) {
            GlossButton("Ask on WhatsApp", Modifier.fillMaxWidth(), Icons.Chat) {
                Repo.event("whatsapp_click", p.storeId, p.id)
                context.whatsApp(p.whatsapp, "Hi! I'm interested in \"${p.name}\" from ${p.storeName} on QuickCart. Is it still available?")
            }
        }
    }
}

// ---------- Shared pieces ----------

// The grid keeps a margin for product cards; full-width pieces stretch over it to the screen edges.
private val Edge = 16.dp
private fun Modifier.bleed() = layout { m, limits ->
    val extra = Edge.roundToPx() * 2
    val p = m.measure(limits.copy(minWidth = limits.maxWidth + extra, maxWidth = limits.maxWidth + extra))
    layout(limits.maxWidth, p.height) { p.place(-extra / 2, 0) }
}
private fun gridPadding(top: androidx.compose.ui.unit.Dp = 0.dp) = PaddingValues(start = Edge, end = Edge, top = top, bottom = 28.dp)
private fun LazyGridScope.wide(content: @Composable () -> Unit) = item(span = { GridItemSpan(maxLineSpan) }) { Box(Modifier.bleed()) { content() } }

private fun LazyGridScope.products(s: AppState, list: List<Product>) = items(list, key = { it.id }) { ProductCard(s, it) }

@Composable
private fun SaveButton(s: AppState, p: Product, modifier: Modifier = Modifier) {
    val on = p.id in s.saved
    RoundButton(if (on) Icons.HeartFull else Icons.Heart, if (on) "Remove from saved" else "Save", modifier, if (on) Coral else Ink) { s.toggleSaved(p.id) }
}

@Composable
private fun ProductCard(s: AppState, p: Product) {
    Card(Modifier.fillMaxWidth(), { s.open(Page.ProductPage(p.id)) }) {
        Box {
            Picture(p.images.firstOrNull(), p.name, Modifier.fillMaxWidth().aspectRatio(.92f))
            SaveButton(s, p, Modifier.align(Alignment.TopEnd).padding(8.dp))
            Text(p.price, Modifier.align(Alignment.BottomStart).padding(8.dp).clip(CircleShape).background(Color.White).padding(horizontal = 12.dp, vertical = 6.dp), style = Name, color = Ink)
        }
        Column(Modifier.padding(horizontal = 13.dp, vertical = 11.dp)) {
            Text(p.name, style = Name, color = Ink, minLines = 2, maxLines = 2, overflow = TextOverflow.Ellipsis)
            Text(p.storeName, Modifier.padding(top = 3.dp), style = Small, color = Muted, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun StoreCard(s: AppState, c: Catalogue, store: Store, modifier: Modifier) {
    val first = store.cover ?: c.products.firstOrNull { it.storeId == store.id && it.images.isNotEmpty() }?.images?.first()
    Card(modifier, { s.open(Page.StorePage(store.slug)) }) {
        Picture(first, null, Modifier.fillMaxWidth().height(136.dp))
        Column(Modifier.padding(16.dp)) {
            Text(store.name, style = Title.copy(fontSize = 20.sp), color = Ink, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(store.place, Modifier.padding(top = 2.dp, bottom = 11.dp), style = Small.copy(fontSize = 14.sp), color = Muted, maxLines = 1)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(7.dp), verticalArrangement = Arrangement.spacedBy(7.dp)) {
                c.categories.find { it.id == store.categoryId }?.let { Pill(it.name) }
                if (store.delivers) Pill(store.delivery.orEmpty().substringBefore(","), if (store.freeDelivery) GreenPale else Color(0xFFFFE9C7), if (store.freeDelivery) GreenInk else Color(0xFF6B4300))
                if (store.address != null) Pill("Physical shop", Color(0xFFE5EAF4), Ink)
                c.ratings[store.sellerId]?.takeIf { it.count > 0 }?.let { Pill("★ " + ratingText(it).substringBefore(" ·"), Color(0xFFFFE9C7), Color(0xFF6B4300)) }
            }
        }
    }
}

@Composable
private fun Heading(text: String, action: String?, note: String? = null, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth().padding(start = 20.dp, end = 12.dp, top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(text, Modifier.weight(1f).semantics { heading() }, style = Title, color = Ink)
        if (action != null) Text(action, Modifier.clip(CircleShape).clickable(role = Role.Button, onClick = onClick).padding(horizontal = 10.dp, vertical = 12.dp), style = Strong, color = GreenDeep)
        if (note != null) Text(note, Modifier.padding(end = 8.dp), style = Small, color = Muted)
    }
}

@Composable
private fun TopTitle(text: String, note: String) {
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(bottomStart = 30.dp, bottomEnd = 30.dp)).background(NightSky).statusBarsPadding().padding(horizontal = 20.dp).padding(top = 18.dp, bottom = 22.dp)) {
        Text(text, Modifier.semantics { heading() }, style = Huge.copy(fontSize = 31.sp), color = Color.White)
        Text(note, Modifier.padding(top = 4.dp), style = Body, color = Color(0xFFB8C1D3))
    }
}

@Composable
private fun Empty(icon: ImageVector, title: String, text: String, action: @Composable () -> Unit = {}) {
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(36.dp), Arrangement.Center, Alignment.CenterHorizontally) {
        Box(Modifier.size(84.dp).clip(RoundedCornerShape(28.dp)).background(GreenPale), Alignment.Center) { Icon(icon, null, Modifier.size(36.dp), tint = GreenDeep) }
        Text(title, Modifier.padding(top = 18.dp), style = Title, color = Ink, textAlign = TextAlign.Center)
        Text(text, Modifier.padding(top = 6.dp, bottom = 20.dp), style = Body, color = Muted, textAlign = TextAlign.Center)
        action()
    }
}

@Composable
private fun Waiting() = Column(Modifier.fillMaxSize().background(NightSky), Arrangement.Center, Alignment.CenterHorizontally) {
    Image(painterResource(R.drawable.mark), null, Modifier.size(96.dp), contentScale = ContentScale.Fit)
    Spacer(Modifier.height(22.dp)); CircularProgressIndicator(color = Green, strokeWidth = 3.dp)
}

@Composable
private fun NoConnection(retry: () -> Unit) = Empty(Icons.Search, "Waiting for a connection", "The shops will appear as soon as you're online. After that, QuickCart remembers what you've seen.") { GlossButton("Try again", onClick = retry) }
