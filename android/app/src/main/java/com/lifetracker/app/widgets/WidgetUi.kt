package com.lifetracker.app.widgets

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.action.Action
import androidx.glance.action.actionParametersOf
import androidx.glance.action.clickable
import androidx.glance.appwidget.LinearProgressIndicator
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.cornerRadius
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.ContentScale
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextAlign
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import com.lifetracker.app.R

/** Shared pieces for the widgets. Colours, words and the character all come from the snapshot. */

fun col(argb: Long): ColorProvider = ColorProvider(Color(argb))

/** Opens the app at a `lifetracker://` route (today, tasks, capture, books, games, …). */
fun openApp(context: Context, path: String): Action =
    actionStartActivity(
        Intent(Intent.ACTION_VIEW, Uri.parse("lifetracker://$path"))
            .setPackage(context.packageName)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
    )

fun doneAction(kind: String, id: String): Action =
    actionRunCallback<DoneCallback>(actionParametersOf(WidgetKeys.KIND to kind, WidgetKeys.ID to id))

/** Corner radius: round for Vice (soft), square for the sharp themes. */
fun radius(s: Snapshot, soft: Dp): Dp = if (s.sharp) 0.dp else soft

/**
 * The widget's frame: theme background, round or square corners, and for the sharp themes the
 * thin header line on top (First Light amber, Skyline red, Frontier white).
 */
@Composable
fun Frame(s: Snapshot, onClick: Action?, pad: Dp = 14.dp, content: @Composable () -> Unit) {
    var m = GlanceModifier.fillMaxSize().background(col(s.palette.bg)).cornerRadius(radius(s, 22.dp))
    if (onClick != null) m = m.clickable(onClick)
    Column(modifier = m) {
        if (s.sharp) Box(modifier = GlanceModifier.fillMaxWidth().height(3.dp).background(col(s.palette.header))) {}
        Box(modifier = GlanceModifier.fillMaxSize().padding(pad)) { content() }
    }
}

@Composable
fun Txt(
    text: String,
    colour: Long,
    size: Int = 13,
    bold: Boolean = false,
    lines: Int = 1,
    modifier: GlanceModifier = GlanceModifier,
    align: TextAlign = TextAlign.Start,
) {
    Text(
        text = text,
        modifier = modifier,
        maxLines = lines,
        style = TextStyle(color = col(colour), fontSize = size.sp, fontWeight = if (bold) FontWeight.Bold else FontWeight.Normal, textAlign = align),
    )
}

/** The main button (Done / Confirm …): the theme's primary colours, 44 dp tall. */
@Composable
fun PrimaryButton(s: Snapshot, label: String, action: Action, modifier: GlanceModifier = GlanceModifier) {
    val p = s.palette
    val r = radius(s, 22.dp)
    // Glance has no borders: a border is an outer box in the border colour around the fill.
    Box(modifier = modifier.height(44.dp).background(col(p.primaryBorder)).cornerRadius(r).padding(1.5.dp).clickable(action)) {
        Box(
            modifier = GlanceModifier.fillMaxSize().background(col(p.primary)).cornerRadius(r).padding(horizontal = 16.dp),
            contentAlignment = Alignment.Center,
        ) {
            Txt(label, p.primaryInk, size = 14, bold = true)
        }
    }
}

/** A quiet button (Later / Stop): outline in the faint colour. */
@Composable
fun GhostButton(s: Snapshot, label: String, action: Action, modifier: GlanceModifier = GlanceModifier) {
    val p = s.palette
    val r = radius(s, 22.dp)
    Box(modifier = modifier.height(44.dp).background(col(p.card2)).cornerRadius(r).padding(1.dp).clickable(action)) {
        Box(
            modifier = GlanceModifier.fillMaxSize().background(col(p.card)).cornerRadius(r).padding(horizontal = 16.dp),
            contentAlignment = Alignment.Center,
        ) {
            Txt(label, p.text, size = 14, bold = true)
        }
    }
}

@Composable
fun Bar(s: Snapshot, progress: Float, modifier: GlanceModifier = GlanceModifier.fillMaxWidth()) {
    LinearProgressIndicator(
        progress = progress.coerceIn(0f, 1f),
        modifier = modifier.height(4.dp),
        color = col(s.palette.accent),
        backgroundColor = col(s.palette.card2),
    )
}

/** A thin rule between rows. */
@Composable
fun Rule(s: Snapshot) {
    Box(modifier = GlanceModifier.fillMaxWidth().height(1.dp).background(col(s.palette.rule))) {}
}

private fun argb(v: Long): Int = v.toInt()

/** A progress ring (or a filled ring with a tick when done), drawn into a small bitmap. */
fun ringBitmap(px: Int, progress: Float, track: Long, accent: Long, ink: Long, done: Boolean, thick: Float = 0.11f): Bitmap {
    val b = Bitmap.createBitmap(px, px, Bitmap.Config.ARGB_8888)
    val c = Canvas(b)
    val stroke = px * thick
    val r = RectF(stroke / 2, stroke / 2, px - stroke / 2, px - stroke / 2)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = stroke; strokeCap = Paint.Cap.ROUND }
    if (done) {
        c.drawOval(RectF(0f, 0f, px.toFloat(), px.toFloat()), Paint(Paint.ANTI_ALIAS_FLAG).apply { color = argb(accent) })
        val tick = Path().apply {
            moveTo(px * 0.3f, px * 0.52f)
            lineTo(px * 0.44f, px * 0.66f)
            lineTo(px * 0.71f, px * 0.37f)
        }
        c.drawPath(tick, paint.apply { color = argb(ink); strokeWidth = px * 0.08f })
        return b
    }
    paint.color = argb(track)
    c.drawArc(r, 0f, 360f, false, paint)
    val sweep = 360f * progress.coerceIn(0f, 1f)
    if (sweep > 0f) {
        paint.color = argb(accent)
        c.drawArc(r, -90f, sweep, false, paint)
    }
    return b
}

@Composable
fun Ring(s: Snapshot, size: Dp, progress: Float, done: Boolean = false, content: @Composable () -> Unit = {}) {
    val px = (size.value * 2.5f).toInt().coerceIn(48, 260)
    Box(modifier = GlanceModifier.size(size), contentAlignment = Alignment.Center) {
        Image(
            provider = ImageProvider(ringBitmap(px, progress, s.palette.card2, s.palette.accent, s.palette.primaryInk, done)),
            contentDescription = null,
            modifier = GlanceModifier.size(size),
        )
        content()
    }
}

/** The theme's character in a pose (pre-rendered PNGs from scripts/widget-art.mjs). */
fun characterRes(context: Context, s: Snapshot?, pose: String? = null): Int {
    val id = s?.character ?: "rio"
    val name = "char_${id}_${pose ?: s?.pose ?: "idle"}"
    val res = context.resources.getIdentifier(name, "drawable", context.packageName)
    return if (res != 0) res else R.drawable.char_rio_idle
}

fun avatarRes(context: Context, s: Snapshot?): Int {
    val res = context.resources.getIdentifier("avatar_${s?.character ?: "rio"}", "drawable", context.packageName)
    return if (res != 0) res else R.drawable.avatar_rio
}

@Composable
fun CharacterImage(context: Context, s: Snapshot?, height: Dp, pose: String? = null, modifier: GlanceModifier = GlanceModifier) {
    Image(
        provider = ImageProvider(characterRes(context, s, pose)),
        contentDescription = null,
        contentScale = ContentScale.Fit,
        modifier = modifier.size(height * 0.625f, height),
    )
}

@Composable
fun Avatar(context: Context, s: Snapshot?, size: Dp) {
    Image(provider = ImageProvider(avatarRes(context, s)), contentDescription = null, modifier = GlanceModifier.size(size))
}

/** Before the app has written a snapshot: a gentle nudge to open it once. */
@Composable
fun SetupPrompt(context: Context) {
    val p = WidgetModel.DEFAULT_PALETTE
    Box(
        modifier = GlanceModifier.fillMaxSize().background(col(p.bg)).cornerRadius(22.dp).padding(14.dp).clickable(openApp(context, "today")),
        contentAlignment = Alignment.Center,
    ) {
        Txt("Open Life Tracker once to set this up", p.text, size = 13, lines = 3, align = TextAlign.Center)
    }
}
