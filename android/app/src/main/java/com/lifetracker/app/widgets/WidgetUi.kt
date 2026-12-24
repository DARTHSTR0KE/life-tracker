package com.lifetracker.app.widgets

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.text.TextUtils
import android.util.TypedValue
import android.widget.RemoteViews
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.res.ResourcesCompat
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.LocalContext
import androidx.glance.action.Action
import androidx.glance.action.actionParametersOf
import androidx.glance.action.clickable
import androidx.glance.appwidget.AndroidRemoteViews
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.appWidgetBackground
import androidx.glance.appwidget.cornerRadius
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.ContentScale
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.height
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextAlign
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider
import com.lifetracker.app.R
import com.lifetracker.app.StepsStore
import java.io.File
import java.time.ZonedDateTime
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

/** Shared pieces for the widgets. Colours and words come from the snapshot, pictures from res/drawable-nodpi. */

/** What the widgets need to know about now. */
data class WidgetClock(val ms: Long, val hour: Int, val day: String) {
    companion object {
        fun now(context: Context): WidgetClock {
            val z = ZonedDateTime.now(StepsStore.INDIA)
            return WidgetClock(z.toInstant().toEpochMilli(), z.hour, StepsStore.dayKey(z, StepsStore.rolloverMin(context)))
        }
    }
}

fun col(argb: Long): ColorProvider = ColorProvider(Color(argb))
const val WHITE = 0xFFFFFFFF

/** Opens the app at a `lifetracker://` route (today, tasks?task=…, us, live/…). */
fun openApp(context: Context, path: String): Action =
    actionStartActivity(
        Intent(Intent.ACTION_VIEW, Uri.parse("lifetracker://$path"))
            .setPackage(context.packageName)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
    )

fun doneAction(kind: String, id: String): Action =
    actionRunCallback<DoneCallback>(actionParametersOf(WidgetKeys.KIND to kind, WidgetKeys.ID to id))

/** The whole widget: the theme's background and the phone's own widget corners. */
fun frame(p: Palette, onClick: Action): GlanceModifier {
    val m = GlanceModifier.fillMaxSize().appWidgetBackground().background(col(p.bg)).clickable(onClick)
    return if (Build.VERSION.SDK_INT >= 31) m.cornerRadius(android.R.dimen.system_app_widget_background_radius) else m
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
        style = TextStyle(color = col(colour), fontSize = size.sp, fontWeight = if (bold) FontWeight.Medium else FontWeight.Normal, textAlign = align),
    )
}

// ── Moving pictures ───────────────────────────────────────────────────────────────────────────

@SuppressLint("DiscouragedApi") // The names are put together from the theme and the moment.
fun drawable(context: Context, name: String): Int = context.resources.getIdentifier(name, "drawable", context.packageName)

/** Nothing moves in battery saver, or with "Remove animations" on. */
fun moves(context: Context): Boolean {
    val saver = context.getSystemService(PowerManager::class.java)?.isPowerSaveMode == true
    val scale = Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f)
    return !saver && scale > 0f
}

private const val PLAN_FRAMES = 3
private val FRAME_IDS = intArrayOf(R.id.scene_1, R.id.scene_2, R.id.scene_3, R.id.scene_4, R.id.scene_5, R.id.scene_6, R.id.scene_7)

/**
 * One scene, filling its box. A widget can't animate, so res/layout/widget_scene*.xml lays a
 * ViewFlipper with frames 1 to 7 (only what changed, on a clear background) over the whole
 * picture, frame 0 (scripts/widget-art.mjs).
 */
@Composable
fun Scene(name: String, walks: Boolean, modifier: GlanceModifier = GlanceModifier.fillMaxSize()) {
    val context = LocalContext.current
    val base = drawable(context, "${name}_0").takeIf { it != 0 } ?: return
    if (!moves(context)) {
        Image(provider = ImageProvider(base), contentDescription = null, contentScale = ContentScale.Crop, modifier = modifier)
        return
    }
    // The plan scenes have three pictures, the others eight.
    val short = drawable(context, "${name}_$PLAN_FRAMES") == 0
    val views = RemoteViews(context.packageName, if (walks) R.layout.widget_scene_walk else if (short) R.layout.widget_scene_plan else R.layout.widget_scene)
    views.setImageViewResource(R.id.scene_base, base)
    FRAME_IDS.take(if (short) PLAN_FRAMES - 1 else FRAME_IDS.size).forEachIndexed { i, id -> views.setImageViewResource(id, drawable(context, "${name}_${i + 1}")) }
    AndroidRemoteViews(remoteViews = views, modifier = modifier)
}

/** Darkens the side the words are on. */
@Composable
fun Fade(top: Boolean) {
    Image(
        provider = ImageProvider(if (top) R.drawable.widget_fade_top else R.drawable.widget_fade_left),
        contentDescription = null,
        contentScale = ContentScale.FillBounds,
        modifier = GlanceModifier.fillMaxSize(),
    )
}

// ── Drawn pieces (Glance has no custom fonts, rings or outlines) ──────────────────────────────

private fun Context.px(dp: Float): Float = dp * resources.displayMetrics.density
private fun paint(colour: Long, style: Paint.Style = Paint.Style.FILL, width: Float = 0f) = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    color = colour.toInt()
    this.style = style
    strokeWidth = width
    strokeCap = Paint.Cap.ROUND
    strokeJoin = Paint.Join.ROUND
}

private fun headingFont(context: Context, theme: String): Typeface = try {
    ResourcesCompat.getFont(context, when (theme) { "skyline" -> R.font.saira_bold; "firstlight" -> R.font.rajdhani_bold; else -> R.font.anton })
} catch (e: Exception) {
    null
} ?: Typeface.DEFAULT_BOLD

/** The three fonts at the same number look different in size; the same factors as the app (src/theme/tokens.css). */
private fun headingScale(theme: String) = when (theme) { "skyline" -> 0.88f; "firstlight" -> 1.12f; else -> 1f }
private const val LINE_HEIGHT = 1.08f

/** Words in the theme's heading font, over a picture. Follows the phone's text size. */
@Composable
fun Heading(text: String, theme: String, width: Dp, sizeSp: Float = 24f, lines: Int = 2, colour: Long = WHITE, shadow: Boolean = true) {
    val context = LocalContext.current
    val max = context.px(width.value).roundToInt().coerceIn(1, 1600)
    val room = context.px(4f)
    val p = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
        typeface = headingFont(context, theme)
        textSize = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, sizeSp * headingScale(theme), context.resources.displayMetrics)
        color = colour.toInt()
        if (shadow) setShadowLayer(context.px(3f), 0f, context.px(1f), 0x99000000.toInt())
    }
    val layout = StaticLayout.Builder.obtain(text, 0, text.length, p, max)
        .setAlignment(Layout.Alignment.ALIGN_NORMAL)
        .setIncludePad(false)
        .setLineSpacing(0f, p.textSize * LINE_HEIGHT / (p.fontMetrics.descent - p.fontMetrics.ascent))
        .setMaxLines(lines)
        .setEllipsize(TextUtils.TruncateAt.END)
        .build()
    val w = ((0 until layout.lineCount).maxOf { layout.getLineWidth(it) } + room * 2).roundToInt().coerceAtLeast(1)
    val h = (layout.height + room * 2).roundToInt().coerceAtLeast(1)
    val b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    Canvas(b).apply { translate(room, room); layout.draw(this) }
    val d = context.resources.displayMetrics.density
    Image(provider = ImageProvider(b), contentDescription = text.replace('\n', ' '), modifier = GlanceModifier.width((w / d).dp).height((h / d).dp))
}

private fun hexagon(c: Float, r: Float) = Path().apply {
    for (i in 0..6) {
        val a = i * Math.PI / 3
        val (x, y) = c + (r * sin(a)).toFloat() to c - (r * cos(a)).toFloat()
        if (i == 0) moveTo(x, y) else lineTo(x, y)
    }
}
private fun tick(px: Float) = Path().apply {
    moveTo(px * 0.32f, px * 0.5f)
    lineTo(px * 0.45f, px * 0.63f)
    lineTo(px * 0.69f, px * 0.37f)
}

/** A habit ring (six-sided in Skyline) with its number inside, or filled with a tick when done. */
fun ringBitmap(context: Context, s: Snapshot, h: Habit, size: Float): Bitmap {
    val px = context.px(size)
    val p = s.palette
    val b = Bitmap.createBitmap(px.roundToInt(), px.roundToInt(), Bitmap.Config.ARGB_8888)
    val c = Canvas(b)
    val thick = px * 0.12f
    val mid = px / 2
    val r = mid - thick / 2
    val hex = s.theme == "skyline"
    if (h.done) {
        if (hex) c.drawPath(hexagon(mid, r), paint(p.done, Paint.Style.FILL_AND_STROKE, thick)) else c.drawCircle(mid, mid, mid, paint(p.done))
        c.drawPath(tick(px), paint(p.ink, Paint.Style.STROKE, px * 0.09f))
        return b
    }
    val track = paint(p.card2, Paint.Style.STROKE, thick)
    val part = paint(p.accent, Paint.Style.STROKE, thick)
    val f = h.progress.coerceIn(0f, 1f)
    if (hex) {
        c.drawPath(hexagon(mid, r), track)
        if (f > 0f) {
            val done = Path()
            android.graphics.PathMeasure(hexagon(mid, r), false).run { getSegment(0f, length * f, done, true) }
            c.drawPath(done, part)
        }
    } else {
        c.drawCircle(mid, mid, r, track)
        if (f > 0f) c.drawArc(RectF(mid - r, mid - r, mid + r, mid + r), -90f, 360f * f, false, part)
    }
    val text = paint(p.text).apply {
        typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
        textSize = px * 0.3f
        textAlign = Paint.Align.CENTER
    }
    c.drawText(h.text, mid, mid + px * 0.105f, text)
    return b
}

/** The empty tick box: round, or square with small corners in Skyline. */
fun boxBitmap(context: Context, theme: String, colour: Long, size: Float): Bitmap {
    val px = context.px(size)
    val b = Bitmap.createBitmap(px.roundToInt(), px.roundToInt(), Bitmap.Config.ARGB_8888)
    val line = context.px(2.5f)
    val r = RectF(line / 2, line / 2, px - line / 2, px - line / 2)
    val round = if (theme == "skyline") context.px(4f) else px / 2
    Canvas(b).drawRoundRect(r, round, round, paint(colour, Paint.Style.STROKE, line))
    return b
}

/** The tick box in a 48 dp tap area. */
@Composable
fun TickBox(s: Snapshot, task: String, title: String, colour: Long, align: Alignment = Alignment.Center) {
    val context = LocalContext.current
    Box(modifier = GlanceModifier.size(48.dp).clickable(doneAction("task", task)), contentAlignment = align) {
        Image(provider = ImageProvider(boxBitmap(context, s.theme, colour, 34f)), contentDescription = "Tick $title", modifier = GlanceModifier.size(34.dp))
    }
}

/** A progress line: ten blocks in Skyline, a line in the others. */
fun barBitmap(context: Context, s: Snapshot, f: Float, width: Float): Bitmap {
    val height = context.px(if (s.theme == "vice") 5f else 4f)
    val w = context.px(width)
    val b = Bitmap.createBitmap(w.roundToInt().coerceAtLeast(1), height.roundToInt().coerceAtLeast(1), Bitmap.Config.ARGB_8888)
    val c = Canvas(b)
    val (on, off) = paint(s.palette.accent) to paint(s.palette.card2)
    if (s.theme == "skyline") {
        val gap = context.px(3f)
        val one = (w - gap * 9) / 10
        for (i in 0 until 10) c.drawRect(i * (one + gap), 0f, i * (one + gap) + one, height, if (i < (f * 10).roundToInt()) on else off)
        return b
    }
    val r = if (s.theme == "vice") height / 2 else 0f
    c.drawRoundRect(RectF(0f, 0f, w, height), r, r, off)
    if (f > 0f) c.drawRoundRect(RectF(0f, 0f, w * f.coerceIn(0f, 1f), height), r, r, on)
    return b
}

/** The cover the app saved on this phone, or the drawn one. */
fun coverImage(context: Context, m: Media): ImageProvider {
    val file = m.cover?.let { File(File(context.filesDir, CoverStore.DIR), it) }?.takeIf { it.exists() }
    val bitmap = file?.let { BitmapFactory.decodeFile(it.path) }
    return if (bitmap != null) ImageProvider(bitmap) else ImageProvider(drawable(context, "wcover_${m.look}").takeIf { it != 0 } ?: R.drawable.wcover_0)
}
