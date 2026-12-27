package com.lifetracker.app.wear

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.drawable.Drawable
import android.text.format.DateFormat
import android.view.MotionEvent
import android.view.View
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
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
        is Asks.Screen.Ask -> "${Asks.title(context, s.ask)} ${Asks.line(context, s.ask, System.currentTimeMillis())}"
        is Asks.Screen.Ring -> "${left(s.clock.end)}, ${s.clock.line}"
        is Asks.Screen.Holding -> context.getString(R.string.holding, s.ask.line)
        is Asks.Screen.Way -> context.getString(R.string.on_way)
        null -> ""
    }

    private fun left(end: Long): String {
        val s = ceil((end - System.currentTimeMillis()).coerceAtLeast(0) / 1000.0).toInt()
        return "${s / 60}:${(s % 60).toString().padStart(2, '0')}"
    }
    private fun clock(ms: Long): String = Instant.ofEpochMilli(ms).atZone(ZoneId.systemDefault()).format(DateTimeFormatter.ofPattern(if (DateFormat.is24HourFormat(context)) "H:mm" else "h:mm"))

    override fun onDraw(canvas: Canvas) {
        val f = min(width, height) / 450f
        canvas.drawColor(look.bg)
        canvas.save()
        canvas.translate((width - 450 * f) / 2, (height - 450 * f) / 2)
        canvas.scale(f, f)
        spots = emptyList()
        when (val s = screen) {
            is Asks.Screen.Ring -> {
                val total = s.clock.min * 60_000f
                val part = ((s.clock.end - System.currentTimeMillis()) / total).coerceIn(0f, 1f)
                val box = RectF(34f, 34f, 416f, 416f)
                paint.style = Paint.Style.STROKE
                paint.strokeWidth = 17f
                paint.strokeCap = Paint.Cap.ROUND
                paint.color = look.ring and 0x29FFFFFF
                canvas.drawOval(box, paint)
                paint.color = look.ring
                canvas.drawArc(box, -90f, 360f * part, false, paint)
                paint.style = Paint.Style.FILL
                write(canvas, left(s.clock.end), 210f, 100f, look.ink, text, 300f)
                write(canvas, s.clock.line, 290f, 32f * wide, look.soft, text, 290f)
            }
            is Asks.Screen.Holding -> {
                write(canvas, clock(System.currentTimeMillis()), 205f, 100f, look.ink, text, 320f)
                write(canvas, context.getString(R.string.holding, s.ask.line), 285f, 32f * wide, look.soft, text, 360f)
            }
            is Asks.Screen.Way -> {
                write(canvas, clock(System.currentTimeMillis()), 178f, 60f * look.scale, look.ink, head, 320f)
                write(canvas, context.getString(R.string.on_way), 236f, 26f * wide, look.soft, text, 360f)
                val min = ceil((s.ask.start - System.currentTimeMillis()) / 60_000.0).toInt().coerceAtLeast(1)
                write(canvas, context.getString(R.string.min_to, min, s.ask.to), 272f, 26f * wide, look.soft, text, 370f)
            }
            is Asks.Screen.Ask -> when (s.ask.kind) { "leave" -> leave(canvas, s); "task" -> task(canvas, s); else -> ask(canvas, s) }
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
        val lines = wrap(Asks.title(context, s.ask), 37.5f, 330f)
        val up = (lines.size - 1) * 21f
        mentor?.run { setBounds(132, (46 - up / 2).toInt(), 318, (232 - up / 2).toInt()); draw(canvas) }
        lines.forEachIndexed { i, l -> write(canvas, l, 253f - up / 2 + i * 42f, 37.5f, look.ink, text, 350f) }
        val rows = Asks.buttons(s.ask)
        buttons(canvas, rows, 336f + up, 46.5f, 58f)
    }

    /** design/round-3/pages/09: the mentor, the task, when, and the two buttons with their words. */
    private fun task(canvas: Canvas, s: Asks.Screen.Ask) {
        mentor?.run { setBounds(155, 34, 295, 174); draw(canvas) }
        write(canvas, s.ask.line, 205f, 38f * wide, look.ink, text, 372f)
        write(canvas, Asks.line(context, s.ask, System.currentTimeMillis()), 249f, 26f * wide, look.soft, text, 340f)
        val rows = Asks.buttons(s.ask)
        buttons(canvas, rows, 346f, 46f, 58f, second = 0x26FFFFFF)
        rows.forEachIndexed { i, b -> write(canvas, context.getString(b.label), 407f, 18f, look.soft, text, 110f, x = if (i == 0) 167f else 283f) }
    }

    private fun wrap(t: String, size: Float, w: Float): List<String> {
        paint.typeface = text
        paint.textSize = size
        if (paint.measureText(t) <= w) return listOf(t)
        val cut = t.indices.filter { t[it] == ' ' }.minByOrNull { kotlin.math.abs(paint.measureText(t, 0, it) - paint.measureText(t, it, t.length)) } ?: return listOf(t)
        return listOf(t.take(cut), t.drop(cut + 1))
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
