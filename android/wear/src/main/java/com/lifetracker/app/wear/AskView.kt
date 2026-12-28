package com.lifetracker.app.wear

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.drawable.Drawable
import android.view.MotionEvent
import android.view.View
import com.lifetracker.app.watch.Clock12
import kotlin.math.ceil
import kotlin.math.hypot
import kotlin.math.min

/** The watch's own screens, pages 91 to 93, drawn on a circle of 450. */
class AskView(context: Context, private val theme: String, private val tap: (String) -> Unit) : View(context) {
    private data class Look(val bg: Int, val ink: Int, val soft: Int, val ring: Int, val text: Int, val head: Int, val scale: Float)
    private val look = when (theme) {
        "skyline" -> Look(0xFF0F1F3F.toInt(), INK, 0xFFCFDCF2.toInt(), 0xFFFFCF4A.toInt(), R.font.text_skyline, R.font.head_skyline, 0.8f)
        "firstlight" -> Look(0xFF132428.toInt(), INK, 0xFFF3DCB4.toInt(), 0xFFF0C878.toInt(), R.font.text_firstlight, R.font.head_firstlight, 1.02f)
        else -> Look(0xFF2A1145.toInt(), INK, 0xFFFFD9C4.toInt(), 0xFFFFA078.toInt(), R.font.text_vice, R.font.head_vice, 1f)
    }
    /** Barlow is narrow, so it is a little larger, as in the drawings. */
    private val wide = if (theme == "vice") 1f else 1.05f
    private val text: Typeface = resources.getFont(look.text)
    private val head: Typeface = resources.getFont(look.head)
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val mentor: Drawable? = context.getDrawable(Asks.mentor(theme))
    private val icons = HashMap<Int, Drawable?>()
    private var spots: List<Triple<Float, Float, String>> = emptyList()
    var screen: Asks.Screen? = null
        set(v) { field = v; contentDescription = say(v); invalidate() }

    private fun say(s: Asks.Screen?): String = when (s) {
        is Asks.Screen.Ask -> "${Asks.title(context, s.ask, s.all)} ${Asks.line(context, s.ask, System.currentTimeMillis())}"
        is Asks.Screen.Way -> context.getString(R.string.on_way)
        null -> ""
    }


    override fun onDraw(canvas: Canvas) {
        val f = min(width, height) / 450f
        canvas.drawColor(look.bg)
        canvas.save()
        canvas.translate((width - 450 * f) / 2, (height - 450 * f) / 2)
        canvas.scale(f, f)
        spots = emptyList()
        when (val s = screen) {
            is Asks.Screen.Way -> {
                write(canvas, Clock12.at(System.currentTimeMillis()), 178f, 60f * look.scale, look.ink, head, 320f)
                write(canvas, context.getString(R.string.on_way), 236f, 26f * wide, look.soft, text, 360f)
                val min = ceil((s.ask.start - System.currentTimeMillis()) / 60_000.0).toInt().coerceAtLeast(1)
                write(canvas, context.getString(R.string.min_to, min, s.ask.to), 272f, 26f * wide, look.soft, text, 370f)
            }
            is Asks.Screen.Ask -> when { s.ask.kind == "leave" -> leave(canvas, s); s.ask.kind == "task" || s.ask.kind == "meeting" -> task(canvas, s); Asks.ended(s.ask) -> ended(canvas, s); else -> ask(canvas, s) }
            null -> {}
        }
        canvas.restore()
    }

    private fun leave(canvas: Canvas, s: Asks.Screen.Ask) {
        val size = 58f * look.scale
        val small = 24f * wide
        val words = Asks.title(context, s.ask).split(' ')
        var y = (450f - words.size * size - 16f - small * 1.3f - 24f - 84f) / 2
        for (w in words) { write(canvas, w, y + size / 2, size, look.ink, head, 330f); y += size }
        write(canvas, s.ask.line, y + 16f + small * 0.65f, small, look.soft, text, 380f)
        buttons(canvas, Asks.buttons(s.ask), y + 40f + small * 1.3f + 42f, 42f, 50f, second = 0x26FFFFFF)
    }
    private fun ask(canvas: Canvas, s: Asks.Screen.Ask) {
        // A long line of his gets smaller letters and more lines, and his face makes room for it.
        val said = Asks.title(context, s.ask)
        val (size, lines) = listOf(37.5f to 1, 34f to 2, 29f to 3, 26f to 4).firstNotNullOfOrNull { (z, n) -> fill(said, z, 350f).takeIf { it.size <= n }?.let { z to it } } ?: (24f to fill(said, 24f, 366f).take(4))
        val step = size * 1.12f
        val by = 336f + ((lines.size - 1) * 21f).coerceAtMost(26f)
        val top = by - 46.5f - 14f - step * lines.size
        val face = (top - 34f).coerceAtMost(186f).toInt()
        mentor?.run { setBounds(225 - face / 2, (top - face).toInt() - 1, 225 + face / 2, top.toInt() - 1); draw(canvas) }
        lines.forEachIndexed { i, l -> write(canvas, l, top + step * (i + 0.5f), size, look.ink, text, 366f) }
        val rows = Asks.buttons(s.ask)
        buttons(canvas, rows, by, 46.5f, 58f)
    }

    /** design/round-4/pages/06: his clock is over. Two buttons with words, and later. */
    private fun ended(canvas: Canvas, s: Asks.Screen.Ask) {
        val title = Asks.title(context, s.ask)
        val size = if (fill(title, 38f, 376f).size > 2) 32f else 38f
        val lines = wrap(title, size, 376f)
        val up = (lines.size - 1) * 21f
        lines.forEachIndexed { i, l -> write(canvas, l, 142f - up + i * 42f, size, look.ink, text, 376f) }
        write(canvas, s.ask.line.trim('“', '”'), 186f + up, 24f * wide, look.soft, text, 370f)
        val (more, done, later) = Asks.buttons(s.ask)
        for ((b, x) in listOf(more to 155f, done to 295f)) {
            val first = b === more
            paint.color = if (first) look.ring else 0x2EFFFFFF
            val r = if (theme == "vice") 33f else 14f
            canvas.drawRoundRect(x - 65f, 217f + up, x + 65f, 283f + up, r, r, paint)
            write(canvas, context.getString(b.label), 250f + up, 25f * wide, if (first) look.bg else look.ink, text, 116f, x = x)
            spots = spots + Triple(x, 250f + up, b.act)
        }
        write(canvas, context.getString(later.label), 328f + up, 25f * wide, look.ring, text, 260f)
        spots = spots + Triple(225f, 328f + up, later.act)
    }
    /** design/round-3/pages/09: the mentor, the task, when, and the two buttons with their words. */
    private fun task(canvas: Canvas, s: Asks.Screen.Ask) {
        mentor?.run { setBounds(155, 34, 295, 174); draw(canvas) }
        // Three names take two lines.
        val names = Asks.title(context, s.ask, s.all).let { if (s.all.size > 1) wrap(it, 30f * wide, 340f) else listOf(it) }
        if (names.size == 1) write(canvas, names[0], 205f, 38f * wide, look.ink, text, 372f)
        else names.forEachIndexed { i, n -> write(canvas, n, 194f + i * 33f, 30f * wide, look.ink, text, 385f) }
        write(canvas, Asks.line(context, s.ask, System.currentTimeMillis()), if (names.size == 1) 249f else 262f, 26f * wide, look.soft, text, 340f)
        val rows = Asks.buttons(s.ask, s.all.size > 1)
        buttons(canvas, rows, 346f, 46f, 58f, second = 0x26FFFFFF)
        rows.forEachIndexed { i, b -> write(canvas, context.getString(b.label), 407f, 18f, look.soft, text, 110f, x = if (rows.size == 1) 225f else if (i == 0) 167f else 283f) }
    }

    private fun wrap(t: String, size: Float, w: Float): List<String> {
        paint.typeface = text
        paint.textSize = size
        if (paint.measureText(t) <= w) return listOf(t)
        val cut = t.indices.filter { t[it] == ' ' }.minByOrNull { kotlin.math.abs(paint.measureText(t, 0, it) - paint.measureText(t, it, t.length)) } ?: return listOf(t)
        return listOf(t.take(cut), t.drop(cut + 1))
    }
    /** As many words in each line as fit in it. */
    private fun fill(t: String, size: Float, w: Float): List<String> {
        paint.typeface = text
        paint.textSize = size
        val out = mutableListOf("")
        for (x in t.split(' ')) if (out.last().isEmpty()) out[out.size - 1] = x else if (paint.measureText("${out.last()} $x") <= w) out[out.size - 1] = "${out.last()} $x" else out += x
        return out
    }
    /** One line with its middle at `y`; it gets smaller, then shorter, before it leaves the circle. */
    private fun write(canvas: Canvas, t: String, y: Float, size: Float, colour: Int, face: Typeface, w: Float, x: Float = 225f) {
        paint.typeface = face
        paint.color = colour
        paint.textAlign = Paint.Align.CENTER
        paint.textSize = size
        val wide = paint.measureText(t)
        if (wide > w) paint.textSize = size * (w / wide).coerceAtLeast(0.72f)
        var s = t
        while (paint.measureText(s) > w && s.length > 2) s = s.dropLast(if (s.endsWith("…")) 2 else 1).trimEnd() + "…"
        canvas.drawText(s, x, y - (paint.fontMetrics.ascent + paint.fontMetrics.descent) / 2, paint)
    }
    private fun buttons(canvas: Canvas, list: List<Asks.Button>, y: Float, r: Float, dx: Float, second: Int = look.ink) {
        list.forEachIndexed { i, b ->
            val x = if (list.size == 1) 225f else 225f + (if (i == 0) -dx else dx)
            val fill = if (i == 0) look.ink else second
            paint.color = fill
            canvas.drawCircle(x, y, r, paint)
            icons.getOrPut(b.icon) { context.getDrawable(b.icon)?.mutate() }?.run {
                setTint(if (fill == look.ink) look.bg else look.ink)
                val h = (r * 0.5f).toInt()
                setBounds((x - h).toInt(), (y - h).toInt(), (x + h).toInt(), (y + h).toInt())
                draw(canvas)
            }
            spots = spots + Triple(x, y, b.act)
        }
    }

    @android.annotation.SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(e: MotionEvent): Boolean {
        if (e.action == MotionEvent.ACTION_DOWN) return spots.isNotEmpty()
        if (e.action != MotionEvent.ACTION_UP) return true
        val f = min(width, height) / 450f
        val x = (e.x - (width - 450 * f) / 2) / f
        val y = (e.y - (height - 450 * f) / 2) / f
        // Generous: on a wrist nobody hits the middle.
        spots.minByOrNull { hypot(x - it.first, y - it.second) }?.takeIf { hypot(x - it.first, y - it.second) < 66 }?.let {
            performHapticFeedback(android.view.HapticFeedbackConstants.CONFIRM)
            performClick()
            tap(it.third)
        }
        return true
    }

    private companion object {
        const val INK = 0xFFFFF8F0.toInt()
    }
}
