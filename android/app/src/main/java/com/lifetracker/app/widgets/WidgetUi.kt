package com.lifetracker.app.widgets

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapRegionDecoder
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PathMeasure
import android.graphics.RectF
import android.graphics.Rect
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
import androidx.annotation.DrawableRes
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.core.content.res.ResourcesCompat
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.LocalContext
import androidx.glance.LocalSize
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
import androidx.glance.layout.Column
import androidx.glance.layout.ContentScale
import androidx.glance.layout.Row
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.unit.ColorProvider
import com.lifetracker.app.R
import com.lifetracker.app.StepsStore
import java.time.ZonedDateTime
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

/** Shared pieces for the widgets. Colours and words come from the snapshot, the pictures are the app's own. */

/** What the widgets need to know about now. */
data class WidgetClock(val ms: Long, val day: String) {
    companion object {
        fun now(context: Context): WidgetClock {
            val z = ZonedDateTime.now(StepsStore.INDIA)
            return WidgetClock(z.toInstant().toEpochMilli(), StepsStore.dayKey(z, StepsStore.rolloverMin(context)))
        }
    }
}

fun col(argb: Long): ColorProvider = ColorProvider(Color(argb))
/** The same colour, let through: 0 to 1. */
private fun seen(argb: Long, part: Float): Long = (argb and 0x00FFFFFF) or ((((argb shr 24) and 0xFF) * part).toLong() shl 24)
/** The small line on a card. */
fun soft(ink: Long): Long = seen(ink, 0.8f)

/** Opens the app at a `lifetracker://` route (today, tasks/…, us, us/plan/…). */
fun openApp(context: Context, path: String): Action =
    actionStartActivity(
        Intent(Intent.ACTION_VIEW, Uri.parse("lifetracker://$path"))
            .setPackage(context.packageName)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
    )

fun doneAction(kind: String, id: String): Action =
    actionRunCallback<DoneCallback>(actionParametersOf(WidgetKeys.KIND to kind, WidgetKeys.ID to id))

/** The whole widget: the card's colour and the phone's own widget corners. */
fun frame(p: Palette, onClick: Action): GlanceModifier {
    val m = GlanceModifier.fillMaxSize().appWidgetBackground().background(col(p.card)).clickable(onClick)
    return if (Build.VERSION.SDK_INT >= 31) m.cornerRadius(android.R.dimen.system_app_widget_background_radius) else m
}

// ── The picture ───────────────────────────────────────────────────────────────────────────────

/** How wide the pictures are, and how tall the moving ones, in their own pixels. */
private const val ART_W = 780
private const val FRAME_H = 494
private const val FRAME_TOP = 290

/** Nothing moves in battery saver, or with "Remove animations" on. */
fun moves(context: Context): Boolean {
    val saver = context.getSystemService(PowerManager::class.java)?.isPowerSaveMode == true
    val scale = Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f)
    return !saver && scale > 0f
}

/** The part of the app's own picture that fills a widget this big; null when it isn't there. */
fun still(context: Context, theme: String, art: String, w: Float, h: Float): Bitmap? = try {
    context.assets.open(WidgetModel.still(theme, art)).use { file ->
        @Suppress("DEPRECATION")
        val whole = if (Build.VERSION.SDK_INT >= 31) BitmapRegionDecoder.newInstance(file) else BitmapRegionDecoder.newInstance(file, false)
        whole?.let {
            val tall = (it.width * h / w).roundToInt().coerceIn(1, it.height)
            val top = WidgetModel.cut(art).coerceAtMost(it.height - tall)
            it.decodeRegion(Rect(0, top, it.width, top + tall), BitmapFactory.Options())
        }
    }
} catch (e: Exception) {
    android.util.Log.w("widgets", "no picture $theme $art", e)
    null
}

@SuppressLint("DiscouragedApi") // The names are put together from the world and the moment.
private fun frames(context: Context, theme: String, art: String): List<Int> =
    (1..WidgetModel.FRAMES).map { context.resources.getIdentifier(WidgetModel.frame(theme, art, it), "drawable", context.packageName) }.takeIf { 0 !in it } ?: emptyList()

private val FRAME_IDS = intArrayOf(R.id.scene_1, R.id.scene_2, R.id.scene_3, R.id.scene_4, R.id.scene_5, R.id.scene_6, R.id.scene_7, R.id.scene_8)

/**
 * What Ro is doing, as wide as the widget and cut from the top. A widget can't animate, so for
 * work, reading, gaming and sleeping res/layout/widget_scene.xml turns eight pictures by itself.
 */
@Composable
fun Picture(theme: String, art: String, w: Float, h: Float) {
    val context = LocalContext.current
    val turning = if (h / w <= FRAME_H.toFloat() / ART_W + 0.005f && moves(context)) frames(context, theme, art) else emptyList()
    if (turning.isNotEmpty()) {
        val views = RemoteViews(context.packageName, R.layout.widget_scene)
        FRAME_IDS.forEachIndexed { i, id -> views.setImageViewResource(id, turning[i]) }
        AndroidRemoteViews(remoteViews = views, modifier = GlanceModifier.fillMaxSize())
        return
    }
    val b = still(context, theme, art, w, h) ?: return
    Image(provider = ImageProvider(b), contentDescription = null, contentScale = ContentScale.Crop, modifier = GlanceModifier.fillMaxSize())
}

// ── Words ─────────────────────────────────────────────────────────────────────────────────────

private fun Context.px(dp: Float): Float = dp * resources.displayMetrics.density

private fun font(context: Context, theme: String, strong: Boolean): Typeface = try {
    ResourcesCompat.getFont(
        context,
        when (theme) {
            "skyline" -> if (strong) R.font.text_skyline else R.font.words_skyline
            "firstlight" -> if (strong) R.font.text_firstlight else R.font.words_firstlight
            else -> if (strong) R.font.text_vice else R.font.words_vice
        },
    )
} catch (e: Exception) {
    null
} ?: Typeface.DEFAULT_BOLD

/** Words in the world's own letters: Glance knows only the phone's, so they are drawn. Follows the phone's text size. */
@Composable
fun Words(text: String, theme: String, width: Float, size: Float, colour: Long, strong: Boolean = true, lines: Int = 1) {
    val context = LocalContext.current
    val max = context.px(width).roundToInt().coerceIn(1, 1600)
    val p = TextPaint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply {
        typeface = font(context, theme, strong)
        textSize = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, size, context.resources.displayMetrics)
        color = colour.toInt()
    }
    val layout = StaticLayout.Builder.obtain(text, 0, text.length, p, max)
        .setAlignment(Layout.Alignment.ALIGN_NORMAL)
        .setIncludePad(false)
        .setLineSpacing(0f, p.textSize * (if (strong) 1.16f else 1.3f) / (p.fontMetrics.descent - p.fontMetrics.ascent))
        .setMaxLines(lines)
        .setEllipsize(TextUtils.TruncateAt.END)
        .build()
    val w = ((0 until layout.lineCount).maxOfOrNull { layout.getLineWidth(it) } ?: 0f).roundToInt().coerceIn(1, max) + 1
    val b = Bitmap.createBitmap(w, layout.height.coerceAtLeast(1), Bitmap.Config.ARGB_8888)
    layout.draw(Canvas(b))
    val d = context.resources.displayMetrics.density
    Image(provider = ImageProvider(b), contentDescription = text, modifier = GlanceModifier.width((b.width / d).dp).height((b.height / d).dp))
}

/** The light card at the bottom of a picture: the small line, the title, and the tick when it is a task. */
@Composable
fun WordsCard(theme: String, p: Palette, line: String, title: String, big: Boolean, lines: Int = 1, tickFor: String? = null) {
    val context = LocalContext.current
    val w = LocalSize.current.width.value - 20f
    val room = w - 26f - if (tickFor != null) (if (big) 48f else 40f) else 0f
    Box(modifier = GlanceModifier.fillMaxWidth().padding(start = 10.dp, end = 10.dp, bottom = 10.dp)) {
        Row(modifier = GlanceModifier.fillMaxWidth().background(col(seen(p.card, 0.933f))).cornerRadius(18.dp).padding(start = 13.dp, end = if (tickFor != null) 6.dp else 13.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(modifier = GlanceModifier.defaultWeight().padding(top = 9.dp, bottom = 9.dp)) {
                Words(if (!big && tickFor != null) line.removePrefix("Now, ") else line, theme, room, 14.5f, soft(p.ink), strong = false)
                Words(title, theme, room, if (big) 20f else 16.5f, p.ink, lines = lines)
            }
            if (tickFor != null) Box(modifier = GlanceModifier.size(if (big) 52.dp else 46.dp, 52.dp).clickable(doneAction("task", tickFor)), contentAlignment = Alignment.Center) {
                Image(provider = ImageProvider(knobBitmap(context, p, R.drawable.wi_tick, 40f, 20f)), contentDescription = "Tick $title", modifier = GlanceModifier.size(40.dp))
            }
        }
    }
}

// ── Drawn pieces (Glance has no dials) ────────────────────────────────────────────────────────

private fun paint(colour: Long, style: Paint.Style = Paint.Style.FILL, width: Float = 0f, cap: Paint.Cap = Paint.Cap.ROUND) = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    color = colour.toInt()
    this.style = style
    strokeWidth = width
    strokeCap = cap
    strokeJoin = Paint.Join.ROUND
}

private fun icon(c: Canvas, context: Context, @DrawableRes id: Int, mid: Float, size: Float, colour: Long) {
    val d = ContextCompat.getDrawable(context, id)?.mutate() ?: return
    val r = (size / 2).roundToInt()
    d.setBounds(mid.roundToInt() - r, mid.roundToInt() - r, mid.roundToInt() + r, mid.roundToInt() + r)
    d.setTint(colour.toInt())
    d.draw(c)
}

/** A round button in the words' colour. */
fun knobBitmap(context: Context, p: Palette, @DrawableRes id: Int, size: Float, iconSize: Float): Bitmap {
    val px = context.px(size)
    val b = Bitmap.createBitmap(px.roundToInt(), px.roundToInt(), Bitmap.Config.ARGB_8888)
    val c = Canvas(b)
    c.drawCircle(px / 2, px / 2, px / 2, paint(p.ink))
    icon(c, context, id, px / 2, context.px(iconSize), 0xFFFFFFFF)
    return b
}

private fun polar(cx: Float, cy: Float, r: Float, deg: Float): Pair<Float, Float> {
    val a = Math.toRadians(deg.toDouble())
    return cx + r * cos(a).toFloat() to cy + r * sin(a).toFloat()
}
private fun shape(points: List<Pair<Float, Float>>) = Path().apply {
    points.forEachIndexed { i, (x, y) -> if (i == 0) moveTo(x, y) else lineTo(x, y) }
    close()
}

/** The picture of a dial is a little larger than the dial: the star of Vice Nights reaches over it. */
const val DIAL_BOX = 48f

/** A habit, the way src/components/HabitDial.tsx draws it: a dial, a web or a watch bezel, and what each turns into when done. */
fun dialBitmap(context: Context, s: Snapshot, h: Habit, size: Float): Bitmap {
    val unit = context.px(1f)
    val box = (DIAL_BOX * unit).roundToInt()
    val b = Bitmap.createBitmap(box, box, Bitmap.Config.ARGB_8888)
    val c = Canvas(b)
    val p = s.palette
    val m = box / 2f
    val half = size * unit / 2
    val f = h.progress.coerceIn(0f, 1f)
    val done = h.done || f >= 1f
    when (s.theme) {
        "skyline" -> {
            val corners = (0 until 6).map { polar(m, m, half - 2.5f * unit, 60f * it - 90f) }
            val web = shape(corners)
            if (done) c.drawPath(web, paint(0xFF1F7A4D, Paint.Style.FILL_AND_STROKE, 4 * unit))
            else {
                for ((x, y) in corners) c.drawLine(m, m, x, y, paint(p.rest, Paint.Style.STROKE, 1.3f * unit))
                c.drawPath(web, paint(p.rest, Paint.Style.STROKE, 4 * unit))
                if (f > 0f) {
                    val part = Path()
                    PathMeasure(web, false).run { getSegment(0f, length * f, part, true) }
                    c.drawPath(part, paint(p.acc, Paint.Style.STROKE, 4.4f * unit))
                }
            }
        }
        "firstlight" -> {
            for (i in 0 until 24) {
                val (x1, y1) = polar(m, m, half - unit, 15f * i - 90f)
                val (x2, y2) = polar(m, m, half - (if (i % 6 == 0) 8f else 5.5f) * unit, 15f * i - 90f)
                c.drawLine(x1, y1, x2, y2, paint(if (done || i / 24f < f) p.acc else p.rest, Paint.Style.STROKE, 2 * unit, Paint.Cap.BUTT))
            }
            if (done) c.drawCircle(m, m, half - 10 * unit, paint(0xFFC08F3E))
            c.drawCircle(m, m, half - 10 * unit, paint(if (done) 0xFFC08F3E else p.rest, Paint.Style.STROKE, 1.6f * unit))
        }
        else -> {
            val r = half - 3 * unit
            if (done) {
                val star = shape((0 until 10).map { polar(m, m + 1.5f * unit, size * unit * (if (it % 2 == 1) 0.33f else 0.56f), it * 36f - 90f) })
                c.drawPath(star, paint(0xFFFFB52E, Paint.Style.FILL_AND_STROKE, 5 * unit))
            } else {
                val oval = RectF(m - r, m - r, m + r, m + r)
                c.drawArc(oval, 135f, 270f, false, paint(p.rest, Paint.Style.STROKE, 5 * unit))
                if (f > 0f) {
                    c.drawArc(oval, 135f, 270f * f, false, paint(p.acc, Paint.Style.STROKE, 5 * unit))
                    val (x, y) = polar(m, m, r, 135f + 270f * f)
                    c.drawCircle(x, y, 6 * unit, paint(0xFFFFF8EE))
                    c.drawCircle(x, y, 4 * unit, paint(0xFFFF5F94))
                }
            }
        }
    }
    val ink = if (!done) p.ink else when (s.theme) { "skyline" -> 0xFFFFFFFF; "firstlight" -> 0xFF2B1A04; else -> 0xFF3A1138 }
    icon(c, context, if (done) R.drawable.wi_tick else habitIcon(s.theme, h.id), m, (if (s.theme == "firstlight") 17f else 20f) * unit, ink)
    return b
}

/** The icon in the world's own hand (scripts/widget-art.mjs). */
@DrawableRes
private fun habitIcon(theme: String, id: String): Int = when (theme) {
    "skyline" -> when (id) { "walk" -> R.drawable.wi_skyline_walk; "pushups" -> R.drawable.wi_skyline_pushups; "plank" -> R.drawable.wi_skyline_plank; else -> R.drawable.wi_skyline_read }
    "firstlight" -> when (id) { "walk" -> R.drawable.wi_firstlight_walk; "pushups" -> R.drawable.wi_firstlight_pushups; "plank" -> R.drawable.wi_firstlight_plank; else -> R.drawable.wi_firstlight_read }
    else -> when (id) { "walk" -> R.drawable.wi_vice_walk; "pushups" -> R.drawable.wi_vice_pushups; "plank" -> R.drawable.wi_vice_plank; else -> R.drawable.wi_vice_read }
}
