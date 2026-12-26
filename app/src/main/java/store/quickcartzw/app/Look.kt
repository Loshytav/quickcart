package store.quickcartzw.app

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage

val Ink = Color(0xFF0B1120)
val InkSoft = Color(0xFF1B2540)
val Green = Color(0xFF1EDB7A)
val GreenDeep = Color(0xFF0B8F4D)
val GreenInk = Color(0xFF06281A)
val GreenPale = Color(0xFFDFF9EA)
val Amber = Color(0xFFFFB347)
val Coral = Color(0xFFFF6A4D)
val Paper = Color(0xFFF1F4ED)
val Muted = Color(0xFF55617A)

val Grotesk = FontFamily(Font(R.font.grotesk_bold, FontWeight.Bold))
val Inter = FontFamily(Font(R.font.inter_regular, FontWeight.Normal), Font(R.font.inter_semibold, FontWeight.SemiBold))

val Huge = TextStyle(fontFamily = Grotesk, fontWeight = FontWeight.Bold, fontSize = 34.sp, lineHeight = 36.sp, letterSpacing = (-0.035).em)
val Title = TextStyle(fontFamily = Grotesk, fontWeight = FontWeight.Bold, fontSize = 23.sp, lineHeight = 27.sp, letterSpacing = (-0.025).em)
val Name = TextStyle(fontFamily = Grotesk, fontWeight = FontWeight.Bold, fontSize = 16.sp, lineHeight = 19.sp, letterSpacing = (-0.01).em)
val Body = TextStyle(fontFamily = Inter, fontSize = 15.5.sp, lineHeight = 23.sp)
val Small = TextStyle(fontFamily = Inter, fontSize = 13.sp, lineHeight = 18.sp)
val Strong = TextStyle(fontFamily = Inter, fontWeight = FontWeight.SemiBold, fontSize = 15.sp, lineHeight = 20.sp)

private val GreenGloss = Brush.verticalGradient(0f to Color(0xFF5AF4A9), .42f to Color(0xFF22DE80), 1f to Color(0xFF10AE5F))
private val DarkGloss = Brush.verticalGradient(listOf(Color(0xFF2A3658), Color(0xFF111A2F), Color(0xFF0B1120)))
val NightSky = Brush.linearGradient(listOf(Color(0xFF14503A), Color(0xFF0D1B2A), Ink), start = Offset(900f, 0f), end = Offset(100f, 900f))

@Composable
fun QuickCartTheme(content: @Composable () -> Unit) = MaterialTheme(
    colorScheme = lightColorScheme(primary = GreenDeep, onPrimary = Color.White, background = Paper, onBackground = Ink, surface = Color.White, onSurface = Ink, surfaceVariant = Paper, onSurfaceVariant = Muted, secondaryContainer = GreenPale, onSecondaryContainer = GreenInk),
    typography = Typography(bodyLarge = Body, bodyMedium = Body, labelLarge = Strong), content = content)

/** The glossy raised button used across QuickCart. */
@Composable
fun GlossButton(text: String, modifier: Modifier = Modifier, icon: ImageVector? = null, dark: Boolean = false, onClick: () -> Unit) {
    val touch = remember { MutableInteractionSource() }
    val pressed by touch.collectIsPressedAsState()
    val size by animateFloatAsState(if (pressed) .96f else 1f, label = "press")
    val ink = if (dark) Color.White else GreenInk
    Row(modifier.scale(size).shadow(if (pressed) 3.dp else 10.dp, CircleShape, ambientColor = GreenDeep, spotColor = if (dark) Ink else GreenDeep)
        .clip(CircleShape).background(if (dark) DarkGloss else GreenGloss)
        .border(1.dp, Brush.verticalGradient(listOf(Color.White.copy(alpha = if (dark) .28f else .65f), Color.Transparent)), CircleShape)
        .clickable(touch, null, role = Role.Button, onClick = onClick).heightIn(min = 54.dp).padding(horizontal = 24.dp),
        horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
        if (icon != null) { Icon(icon, null, Modifier.size(21.dp), tint = ink); Spacer(Modifier.width(9.dp)) }
        Text(text, style = Name, color = ink, maxLines = 1)
    }
}

@Composable
fun RoundButton(icon: ImageVector, label: String, modifier: Modifier = Modifier, tint: Color = Ink, onClick: () -> Unit) {
    Box(modifier.size(48.dp).shadow(8.dp, CircleShape).clip(CircleShape).background(Color.White).clickable(role = Role.Button, onClickLabel = label, onClick = onClick), Alignment.Center) {
        Icon(icon, label, Modifier.size(22.dp), tint = tint)
    }
}

@Composable
fun Orb(size: Dp, light: Color, base: Color, dark: Color, modifier: Modifier = Modifier) {
    val px = with(androidx.compose.ui.platform.LocalDensity.current) { size.toPx() }
    Box(modifier.size(size).shadow(size / 6, CircleShape, spotColor = base).clip(CircleShape).background(Brush.radialGradient(
        0f to Color.White, .14f to light, .55f to base, 1f to dark, center = Offset(px * .33f, px * .28f), radius = px * .82f)))
}

@Composable
fun Pill(text: String, back: Color = GreenPale, ink: Color = GreenInk, modifier: Modifier = Modifier) {
    Text(text, modifier.clip(CircleShape).background(back).padding(horizontal = 11.dp, vertical = 5.dp), style = Small.copy(fontWeight = FontWeight.SemiBold, fontSize = 12.sp), color = ink, maxLines = 1)
}

@Composable
fun Picture(url: String?, label: String?, modifier: Modifier = Modifier, scale: ContentScale = ContentScale.Crop) {
    Box(modifier.background(Brush.linearGradient(listOf(Color(0xFFE6EDE2), Color(0xFFD6E2D6)))), Alignment.Center) {
        if (url == null) Image(painterResource(R.drawable.mark), null, Modifier.fillMaxSize(.42f), alpha = .55f)
        else AsyncImage(url, label, Modifier.fillMaxSize(), contentScale = scale)
    }
}

@Composable
fun Card(modifier: Modifier = Modifier, onClick: (() -> Unit)? = null, content: @Composable ColumnScope.() -> Unit) {
    val shape = RoundedCornerShape(24.dp)
    Column(modifier.shadow(9.dp, shape, ambientColor = Color(0x330B1120), spotColor = Color(0x550B1120)).clip(shape).background(Color.White)
        .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier), content = content)
}

object Icons {
    private fun line(vararg paths: String, fill: Boolean = false) = ImageVector.Builder("i", 24.dp, 24.dp, 24f, 24f).apply {
        paths.forEach { p ->
            addPath(PathParser().parsePathString(p).toNodes(), fill = if (fill) SolidColor(Color.Black) else null, stroke = SolidColor(Color.Black),
                strokeLineWidth = 2f, strokeLineCap = StrokeCap.Round, strokeLineJoin = StrokeJoin.Round)
        }
    }.build()
    val Home = line("M4 11l8-7 8 7v8.500a1.500 1.500 0 0 1-1.500 1.500H5.500A1.500 1.500 0 0 1 4 19.500z", "M10 21v-6h4v6")
    val Search = line("M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14z", "M20 20l-4-4")
    val Shop = line("M4 9.500V20h16V9.500", "M3 9l2-5h14l2 5a3 3 0 0 1-6 0a3 3 0 0 1-6 0a3 3 0 0 1-6 0z", "M10 20v-5h4v5")
    private const val HEART = "M12 20.500S3.500 15.500 3.500 9.300A4.600 4.600 0 0 1 12 6.900a4.600 4.600 0 0 1 8.500 2.400C20.500 15.500 12 20.500 12 20.500z"
    val Heart = line(HEART)
    val HeartFull = line(HEART, fill = true)
    val Plus = line("M12 5v14", "M5 12h14")
    val Back = line("M15 5l-7 7 7 7")
    val Share = line("M12 15V4", "M8 7.500L12 3.500l4 4", "M5 12v7a1.500 1.500 0 0 0 1.500 1.500h11A1.500 1.500 0 0 0 19 19v-7")
    val Pin = line("M12 21s7-6.300 7-11.500a7 7 0 0 0-14 0C5 14.700 12 21 12 21z", "M12 7.200a2.300 2.300 0 1 0 0 4.600a2.300 2.300 0 1 0 0-4.600z")
    val Chat = line("M20.500 11.600a8.400 8.400 0 0 1-12.200 7.500L3.500 20.500l1.400-4.600A8.400 8.400 0 1 1 20.500 11.600z")
    val Van = line("M2.500 6h11v10h-11z", "M13.500 9.500h4l3.500 3.500v3h-7.500z", "M7 15.500a2 2 0 1 0 0 4a2 2 0 1 0 0-4z", "M17 15.500a2 2 0 1 0 0 4a2 2 0 1 0 0-4z")
    val Person = line("M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8z", "M4.500 20.500c.7-3.700 3.700-5.500 7.500-5.500s6.800 1.800 7.500 5.500")
    val Flag = line("M6 21V4", "M6 4.500c4-2 7 2 12 0v9c-5 2-8-2-12 0")
    val Lock = line("M5.500 11h13v9.500h-13z", "M8.500 11V8a3.500 3.500 0 0 1 7 0v3")
    val Page = line("M6 3.500h8l4 4v13H6z", "M9 12h6", "M9 16h6")
    val Close = line("M6 6l12 12", "M18 6L6 18")
    val Next = line("M9 5l7 7-7 7")
}
