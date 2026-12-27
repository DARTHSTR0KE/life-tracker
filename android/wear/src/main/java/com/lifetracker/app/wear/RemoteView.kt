package com.lifetracker.app.wear

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.graphics.drawable.Drawable
import android.os.Bundle
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.View
import android.view.accessibility.AccessibilityEvent
import androidx.core.view.ViewCompat
import androidx.core.view.accessibility.AccessibilityNodeInfoCompat
import androidx.customview.widget.ExploreByTouchHelper
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

/** The colours and letters of a world, as in design/round-3/watch-remote/style.css. */
class Skin(context: Context, val theme: String) {
    val ink: Int
    val a: Int
    val a2: Int
    val h: Int
    val s: Int
    /** How large the letters of the titles are drawn. */
    val z: Float
    /** Barlow is narrow, so it is a little larger. */
    val wide = if (theme == "vice") 1f else 1.05f
    val text: Typeface
    val head: Typeface
    val round: Float
    init {
        when (theme) {
            "skyline" -> { ink = 0xFF0F1F3F.toInt(); a = 0xFFFFCF4A.toInt(); a2 = 0xFF8FC1FF.toInt(); h = 0xFFFF5A4F.toInt(); s = 0xFFCFDCF2.toInt(); z = 0.8f; round = 12f }
            "firstlight" -> { ink = 0xFF132428.toInt(); a = 0xFFF0C878.toInt(); a2 = 0xFF8FC7BB.toInt(); h = 0xFFD8576A.toInt(); s = 0xFFF3DCB4.toInt(); z = 1.02f; round = 10f }
            else -> { ink = 0xFF2A1145.toInt(); a = 0xFFFFC23D.toInt(); a2 = 0xFFFFC08F.toInt(); h = 0xFFFF6F9C.toInt(); s = 0xFFFFD9C4.toInt(); z = 1f; round = 99f }
        }
        text = context.resources.getFont(when (theme) { "skyline" -> R.font.text_skyline; "firstlight" -> R.font.text_firstlight; else -> R.font.text_vice })
        head = context.resources.getFont(when (theme) { "skyline" -> R.font.head_skyline; "firstlight" -> R.font.head_firstlight; else -> R.font.head_vice })
    }
    companion object {
        const val T = 0xFFFFF8F0.toInt()
        const val PAPER = 0xFFFFF8EE.toInt()
    }
}

/** Draws one Sheet on a circle of 450. Also the picture of the tile, so both look the same. */
class SheetDrawing(private val context: Context, val skin: Skin) {
    data class Spot(val box: RectF, val x: Float, val y: Float, val r: Float, val btn: Btn)
    /** Where the buttons are, after the last drawing. */
    var spots: List<Spot> = emptyList()
        private set
    /** Where the icons of a ring are: their place in it. */
    var places: List<Triple<Float, Float, Int>> = emptyList()
        private set
    /** Turns the ring to its place, in steps: 0 when it stands. */
    var slip = 0f
    var time = 0L

    private val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val icons = HashMap<String, Drawable?>()
    private var picture: Pair<String, Bitmap?>? = null
    private val mentor: Drawable? = context.getDrawable(Asks.mentor(skin.theme))

    /** Pictures that are only there at night, and ones he sleeps in, stay as they are by day. */
    private fun bitmap(scene: String, night: Boolean): Pair<Bitmap?, Boolean> {
        for (n in if (night) listOf(true, false) else listOf(false, true)) {
            val name = "remote/${skin.theme}/${scene}_${if (n) "night" else "day"}.webp"
            picture?.takeIf { it.first == name }?.let { return it.second to n }
            val b = try { context.assets.open(name).use(BitmapFactory::decodeStream) } catch (e: Exception) { null } ?: continue
            picture = name to b
            return b to n
        }
        return null to true
    }

    fun draw(canvas: Canvas, sheet: Sheet, night: Boolean) {
        val (bitmap, dark) = sheet.pic?.let { bitmap(it, night) } ?: (null to true)
        val lit = bitmap != null && !dark
        val words = if (sheet.off) OFF else if (lit) skin.ink else Skin.T
        val soft = if (lit) skin.ink else skin.s
        canvas.drawColor(if (sheet.off) 0xFF000000.toInt() else if (lit) Skin.PAPER else skin.ink)
        if (bitmap != null) {
            canvas.drawBitmap(bitmap, null, Rect(0, 0, 450, 450), paint)
            // The veil: words above and buttons below, the picture in between.
            val veil = if (lit) 0xE6FFF8EE.toInt() else (skin.ink and 0xFFFFFF) or (0xED shl 24)
            val none = veil and 0xFFFFFF
            paint.shader = LinearGradient(0f, 0f, 0f, 477f, intArrayOf(veil, veil, none, none, veil), floatArrayOf(0f, 0.27f * 450 / 477, 0.58f * 450 / 477, 0.66f * 450 / 477, 1f), Shader.TileMode.CLAMP)
            canvas.drawRect(0f, 0f, 450f, 450f, paint)
            paint.shader = null
        }
        if (sheet.band) stroke(canvas, 62f, if (lit) Skin.PAPER else skin.ink) { canvas.drawCircle(225f, 225f, 194f, it) }
        places = emptyList()
        sheet.ring?.let { ring(canvas, it, lit) }
        sheet.arc?.let { f -> if (f > 0.002f) stroke(canvas, 13f, if (lit) skin.h else if (sheet.set) skin.a else skin.a2, round = true) { canvas.drawArc(RectF(13f, 13f, 437f, 437f), -90f, 359.9f * f.coerceAtMost(1f), false, it) } }
        sheet.ticks?.let { (n, on) -> ticks(canvas, n, on) }
        if (sheet.head) mentor?.run { setBounds(155, 26, 295, 166); draw(canvas) }
        var y = sheet.top
        for (l in sheet.lines) y = line(canvas, l, y, sheet, words, soft)
        spots = emptyList()
        buttons(canvas, sheet.buttons)
    }

    private inline fun stroke(canvas: Canvas, w: Float, colour: Int, round: Boolean = false, f: (Paint) -> Unit) {
        paint.style = Paint.Style.STROKE
        paint.strokeWidth = w
        paint.strokeCap = if (round) Paint.Cap.ROUND else Paint.Cap.BUTT
        paint.color = colour
        f(paint)
        paint.style = Paint.Style.FILL
    }

    private fun ring(canvas: Canvas, r: Ring, lit: Boolean) {
        val n = r.icons.size
        for (i in 0 until n) {
            val far = if (r.wrap) min(Math.floorMod(i - r.on, n), Math.floorMod(r.on - i, n)) else abs(i - r.on)
            // What would lie under the button is not there.
            if (far * r.step > 115f) continue
            val turn = if (r.wrap) { val d = Math.floorMod(i - r.on, n); if (d > n / 2) d - n else d } else i - r.on
            val angle = Math.toRadians(((turn + slip) * r.step - 90).toDouble())
            val x = 225f + 194f * cos(angle).toFloat()
            val y = 225f + 194f * sin(angle).toFloat()
            val on = far == 0
            paint.color = if (on) skin.a else if (lit) 0x1A000000 else 0x24FFFFFF
            canvas.drawCircle(x, y, if (on) 29.6f else 26f, paint)
            icon(canvas, r.icons[i], x, y, if (on) 30.8f else 27f, if (on || lit) skin.ink else Skin.T)
            places = places + Triple(x, y, i)
        }
    }

    private fun ticks(canvas: Canvas, n: Int, on: Int) {
        for (i in 0 until n) {
            canvas.save()
            canvas.rotate(i * 360f / n, 225f, 225f)
            stroke(canvas, if (i % 5 > 0) 4f else 6f, if (i < on) skin.a else 0x50FFFFFF, round = true) { canvas.drawLine(225f, if (i % 5 > 0) 20f else 16f, 225f, if (i % 5 > 0) 32f else 38f, it) }
            canvas.restore()
        }
    }

    // ── Words ─────────────────────────────────────────────────────────────────────────────────

    /** How wide a line can be at this height, inside the circle and what stands around it. */
    private fun room(sheet: Sheet, top: Float, bottom: Float): Float {
        val r = if (sheet.ticks != null) 180f else if (sheet.ring != null) 200f else if (sheet.arc != null) 200f else 214f
        val d = max(abs(top - 225f), abs(bottom - 225f)).coerceAtMost(r - 1)
        return min(450f - 2 * sheet.side, 2 * sqrt(r * r - d * d))
    }

    private fun line(canvas: Canvas, l: Line, y: Float, sheet: Sheet, words: Int, soft: Int): Float = when (l) {
        is Big -> block(canvas, l.text, y + l.gap, l.size * skin.z, 1.02f, words, skin.head, sheet, l.min, tight = l.tight) + l.after
        is Sub -> block(canvas, l.text, y + l.gap, 26f * skin.wide, 1.2f, if (sheet.off) OFF else soft, skin.text, sheet, 1, balance = true, most = if (l.one) 1 else 2)
        is Say -> block(canvas, l.text, y + 20f, 31f, 1.2f, words, skin.text, sheet, 1, balance = true)
        is Chip -> {
            paint.typeface = skin.text
            paint.textSize = 25f * skin.wide
            val w = paint.measureText(l.text) + 40f
            paint.color = skin.a
            canvas.drawRoundRect(225f - w / 2, y + 16f, 225f + w / 2, y + 64f, min(24f, skin.round), min(24f, skin.round), paint)
            put(canvas, l.text, 225f, y + 40f, skin.ink)
            y + 64f
        }
        is Hearts -> {
            for (i in 0 until 5) icon(canvas, "keep", 225f + (i - 2) * 55f, y + 20f + 23f, 46f, if (i < l.n) skin.h else 0x3DFFFFFF)
            y + 66f
        }
        Mic -> {
            paint.color = skin.h
            canvas.drawCircle(225f, y + 44f, 44f, paint)
            icon(canvas, "say", 225f, y + 44f, 42f, 0xFFFFFFFF.toInt())
            y + 88f
        }
        Bars -> {
            paint.color = skin.a2
            for (i in 0 until 9) {
                val f = if (time == 0L) BARS[i] else (0.6f + 0.4f * sin(time / 80.0 + i * 1.9)).toFloat()
                canvas.drawRoundRect(225f + (i - 4) * 18f - 5f, y + 62f - 37f * f, 225f + (i - 4) * 18f + 5f, y + 62f + 37f * f, 5f, 5f, paint)
            }
            y + 102f
        }
    }

    /** Words in the middle, over as many lines as they need: smaller first, cut off last. Returns where they end. */
    private fun block(canvas: Canvas, text: String, top: Float, size: Float, high: Float, colour: Int, face: Typeface, sheet: Sheet, least: Int, balance: Boolean = false, most: Int = 3, tight: Boolean = false): Float {
        paint.typeface = face
        paint.fontFeatureSettings = if (tight) "tnum" else null
        var px = size
        var lines: List<String>
        // Numbers that count stay on one line.
        val rows = if (tight) 1 else most
        while (true) {
            paint.textSize = px
            val h = px * high
            lines = text.split('\n').flatMap { part -> wrap(part, balance) { i -> room(sheet, top + i * h + h * 0.14f, top + (i + 1) * h - h * 0.14f) } }
            val fits = lines.size <= rows && lines.withIndex().all { (i, t) -> paint.measureText(t) <= room(sheet, top + i * h + h * 0.14f, top + (i + 1) * h - h * 0.14f) }
            // A title gets a little smaller before it breaks.
            val whole = least > 1 || balance || '\n' in text || lines.size == 1 || px < size * 0.86f || paint.measureText(text) > room(sheet, top + h * 0.14f, top + h * 0.86f) / 0.86f
            if (fits && whole || px < size * (if (tight) 0.5f else 0.72f)) break
            px *= 0.96f
        }
        val h = px * high
        lines = lines.take(most).mapIndexed { i, t -> cut(t, room(sheet, top + i * h + h * 0.14f, top + (i + 1) * h - h * 0.14f), more = i == most - 1 && lines.size > most) }
        val from = top + (max(least, lines.size) - lines.size) * h / 2
        lines.forEachIndexed { i, t -> put(canvas, t, 225f, from + i * h + h / 2, colour) }
        paint.fontFeatureSettings = null
        return top + max(least, lines.size) * h
    }
    private fun wrap(text: String, balance: Boolean, room: (Int) -> Float): List<String> {
        val words = text.split(' ')
        val out = mutableListOf<String>()
        var now = ""
        for (w in words) {
            val next = if (now.isEmpty()) w else "$now $w"
            if (now.isEmpty() || paint.measureText(next) <= room(out.size)) now = next else { out += now; now = w }
        }
        out += now
        // Two lines of about the same length, where that fits.
        if (balance && out.size == 2) {
            val cut = (1 until words.size).minByOrNull { abs(paint.measureText(words.take(it).joinToString(" ")) - paint.measureText(words.drop(it).joinToString(" "))) }!!
            val two = listOf(words.take(cut).joinToString(" "), words.drop(cut).joinToString(" "))
            if (two.withIndex().all { (i, t) -> paint.measureText(t) <= room(i) }) return two
        }
        return out
    }
    private fun cut(t: String, w: Float, more: Boolean): String {
        if (!more && paint.measureText(t) <= w) return t
        var s = t
        while (s.length > 2 && paint.measureText("$s…") > w) s = s.dropLast(1).trimEnd()
        return "$s…"
    }
    /** One line with its middle at `y`, as a browser puts it. */
    private fun put(canvas: Canvas, t: String, x: Float, y: Float, colour: Int) {
        paint.color = colour
        paint.textAlign = Paint.Align.CENTER
        canvas.drawText(t, x, y - (paint.fontMetrics.ascent + paint.fontMetrics.descent) / 2, paint)
    }
    private fun icon(canvas: Canvas, name: String, x: Float, y: Float, size: Float, colour: Int) {
        icons.getOrPut(name) { ICONS[name]?.let { context.getDrawable(it)?.mutate() } }?.run {
            setTint(colour)
            setBounds((x - size / 2).toInt(), (y - size / 2).toInt(), (x + size / 2).toInt(), (y + size / 2).toInt())
            draw(canvas)
        }
    }

    private fun buttons(canvas: Canvas, list: List<Btn>) {
        val y = 450f - 30f - 44f
        list.forEachIndexed { i, b ->
            if (b.icon == null && b.text == null) {
                paint.typeface = skin.text
                paint.textSize = 31f * skin.wide
                val w = (paint.measureText(b.label) + 80f).coerceAtMost(322f)
                if (paint.measureText(b.label) > w - 44f) paint.textSize *= (w - 44f) / paint.measureText(b.label)
                val box = RectF(225f - w / 2, 337f, 225f + w / 2, 404f)
                val r = min(34f, skin.round)
                paint.color = 0x55000000
                canvas.drawRoundRect(box.left, box.top + 5f, box.right, box.bottom + 5f, r, r, paint)
                paint.color = skin.a
                canvas.drawRoundRect(box, r, r, paint)
                put(canvas, b.label, 225f, box.centerY(), skin.ink)
                spots = spots + Spot(box, 225f, box.centerY(), 34f, b)
                return@forEachIndexed
            }
            val x = 225f + (i - (list.size - 1) / 2f) * 108f
            val (fill, on) = when (b.look) { Look.Y -> skin.a to skin.ink; Look.P -> skin.h to 0xFFFFFFFF.toInt(); Look.Q -> mix(skin.ink) to Skin.T; Look.T -> Skin.T to skin.ink }
            paint.color = 0x55000000
            canvas.drawCircle(x, y + 5f, 44f, paint)
            paint.color = fill
            canvas.drawCircle(x, y, 44f, paint)
            if (b.text != null) {
                paint.typeface = skin.text
                paint.textSize = 25f * skin.wide
                put(canvas, b.text, x, y, on)
            } else icon(canvas, b.icon!!, x, y, 42f, on)
            spots = spots + Spot(RectF(x - 44f, y - 44f, x + 44f, y + 44f), x, y, 44f, b)
        }
    }
    /** color-mix(ink 74%, white) */
    private fun mix(c: Int): Int = (0..2).fold(0xFF shl 24) { all, i -> all or (((c shr (8 * i) and 0xFF) * 0.74f + 255 * 0.26f).toInt() shl (8 * i)) }

    /** The wrist is down: the time, what runs and for how long, in quiet colours. Nothing moves. */
    fun quiet(canvas: Canvas, time: String, what: String?, long: String?) {
        canvas.drawColor(0xFF000000.toInt())
        spots = emptyList()
        places = emptyList()
        paint.typeface = skin.head
        paint.textSize = 86f * skin.z
        put(canvas, time, 225f, if (what == null) 225f else 190f, OFF)
        paint.typeface = skin.text
        paint.textSize = 28f * skin.wide
        if (long != null) put(canvas, long, 225f, 262f, OFF)
        if (what != null) put(canvas, cut(what, 330f, false), 225f, if (long == null) 262f else 300f, OFF)
    }

    companion object {
        private const val OFF = 0xFF8D86A0.toInt()
        private val BARS = floatArrayOf(0.55f, 0.9f, 0.4f, 0.75f, 1f, 0.6f, 0.85f, 0.45f, 0.7f)
        val ICONS = mapOf(
            "game" to R.drawable.ic_game, "read" to R.drawable.ic_read, "film" to R.drawable.ic_film, "keep" to R.drawable.ic_keep, "heart" to R.drawable.ic_heart, "say" to R.drawable.ic_say, "day" to R.drawable.ic_day,
            "five" to R.drawable.ic_five, "walk" to R.drawable.ic_walk, "move" to R.drawable.ic_move, "night" to R.drawable.ic_night, "calendar" to R.drawable.ic_calendar, "tasks" to R.drawable.ic_tasks,
            "tick" to R.drawable.ic_tick, "close" to R.drawable.ic_close, "play" to R.drawable.ic_play, "pause" to R.drawable.ic_pause, "stop" to R.drawable.ic_stop, "back" to R.drawable.ic_back, "later" to R.drawable.ic_later, "came" to R.drawable.ic_came,
        )
    }
}

/**
 * The remote on the glass: draws what Flow says, and turns touches into its turns and taps. A swipe up or
 * down, or along the ring, does what the bezel does.
 */
class RemoteView(context: Context, skin: Skin, private val turn: (Int) -> Unit, private val tap: (String) -> Unit) : View(context) {
    private val draw = SheetDrawing(context, skin)
    var sheet: Sheet? = null
        private set
    private var night = true
    private var quiet: Triple<String, String?, String?>? = null
    private val calm = context.contentResolver?.let { android.provider.Settings.Global.getFloat(it, android.provider.Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f } ?: false

    fun show(sheet: Sheet, night: Boolean) {
        val was = this.sheet
        val from = was?.ring
        val to = sheet.ring
        if (!calm && from != null && to != null && from.icons.size == to.icons.size && from.on != to.on) {
            var d = to.on - from.on
            if (to.wrap && abs(d) > to.icons.size / 2) d -= to.icons.size * Integer.signum(d)
            draw.slip += d
            glide()
        }
        this.sheet = sheet
        this.night = night
        quiet = null
        invalidate()
        if (was?.said != sheet.said || was.buttons != sheet.buttons) {
            touch.invalidateRoot()
            if (was != null && was.said != sheet.said && sheet.turns) announce(sheet)
        }
    }
    fun quiet(time: String, what: String?, long: String?) { quiet = Triple(time, what, long); invalidate() }

    @Suppress("DEPRECATION")
    private fun announce(s: Sheet) { if (isAttachedToWindow) announceForAccessibility(s.said) }

    /** The ring slides to its place in a fifth of a second. */
    private var glides = false
    private var last = 0L
    private fun glide() {
        if (glides) return
        glides = true
        last = System.nanoTime()
        postOnAnimation(object : Runnable {
            override fun run() {
                val now = System.nanoTime()
                draw.slip *= Math.exp(-(now - last) / 55_000_000.0).toFloat()
                last = now
                if (abs(draw.slip) < 0.01f) { draw.slip = 0f; glides = false } else postOnAnimation(this)
                invalidate()
            }
        })
    }

    override fun onDraw(canvas: Canvas) {
        val f = min(width, height) / 450f
        canvas.save()
        canvas.translate((width - 450 * f) / 2, (height - 450 * f) / 2)
        canvas.scale(f, f)
        val q = quiet
        val s = sheet
        if (q != null) draw.quiet(canvas, q.first, q.second, q.third)
        else if (s != null) {
            val moves = !calm && Bars in s.lines
            draw.time = if (moves) System.currentTimeMillis() else 0
            draw.draw(canvas, s, night)
            if (moves) postInvalidateDelayed(50)
        }
        canvas.restore()
    }

    // ── Fingers ───────────────────────────────────────────────────────────────────────────────

    private fun at(e: MotionEvent): Pair<Float, Float> {
        val f = min(width, height) / 450f
        return (e.x - (width - 450 * f) / 2) / f to (e.y - (height - 450 * f) / 2) / f
    }
    private fun angle(x: Float, y: Float) = Math.toDegrees(atan2(y - 225.0, x - 225.0)).toFloat()
    private var down: Pair<Float, Float>? = null
    private var lastY = 0f
    private var lastA = 0f
    private var left = 0f
    /** Along the ring, up and down, or not moved (yet). */
    private var way = ' '

    @android.annotation.SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(e: MotionEvent): Boolean {
        if (quiet != null) return true
        val (x, y) = at(e)
        val s = sheet ?: return true
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN -> { down = x to y; lastY = y; lastA = angle(x, y); left = 0f; way = ' '
                // A finger on the ring turns it; only one from the left edge may push the screen away.
                if (s.ring != null && x > 90 && hypot(x - 225, y - 225) > 150) parent?.requestDisallowInterceptTouchEvent(true) }
            MotionEvent.ACTION_MOVE -> {
                val (x0, y0) = down ?: return true
                if (way == ' ' && s.turns) {
                    if (s.ring != null && hypot(x0 - 225, y0 - 225) > 150 && hypot(x - x0, y - y0) > 18) way = 'o'
                    else if (abs(y - y0) > 24 && abs(y - y0) > abs(x - x0)) way = 'v'
                    if (way != ' ') { parent?.requestDisallowInterceptTouchEvent(true); lastY = y; lastA = angle(x, y) }
                }
                if (way == 'o') {
                    var d = angle(x, y) - lastA
                    if (d > 180) d -= 360 else if (d < -180) d += 360
                    lastA += d
                    // The ring goes with the finger: to the left the next one comes to the top.
                    left -= d
                    step(s.ring!!.step)
                } else if (way == 'v') {
                    left += lastY - y
                    lastY = y
                    step(34f)
                }
            }
            MotionEvent.ACTION_UP -> {
                val (x0, y0) = down ?: return true
                down = null
                if (way == ' ' && hypot(x - x0, y - y0) < 24) hit(s, x, y)
            }
            MotionEvent.ACTION_CANCEL -> down = null
        }
        return true
    }
    private fun step(size: Float) { while (abs(left) >= size) { val d = if (left > 0) 1 else -1; left -= d * size; turn(d) } }

    /** Generous: on a wrist nobody hits the middle. */
    private fun hit(s: Sheet, x: Float, y: Float) {
        val b = draw.spots.filter { it.box.width() > 100 && it.box.contains(x, y) }.ifEmpty { draw.spots }.minByOrNull { hypot(x - it.x, y - it.y) }
        if (b != null && (b.box.contains(x, y) || hypot(x - b.x, y - b.y) < 62)) return press(b.btn)
        val i = draw.places.minByOrNull { hypot(x - it.first, y - it.second) }?.takeIf { hypot(x - it.first, y - it.second) < 44 }?.third ?: return
        val ring = s.ring ?: return
        var d = i - ring.on
        if (ring.wrap && abs(d) > ring.icons.size / 2) d -= ring.icons.size * Integer.signum(d)
        repeat(abs(d)) { turn(Integer.signum(d)) }
    }
    private fun press(b: Btn) {
        performHapticFeedback(HapticFeedbackConstants.CONFIRM)
        performClick()
        tap(b.act)
    }

    // ── TalkBack ──────────────────────────────────────────────────────────────────────────────

    /** 0: the words, which a swipe up or down turns like the bezel. 1 and on: the buttons. */
    private val touch = object : ExploreByTouchHelper(this) {
        override fun getVirtualViewAt(x: Float, y: Float): Int {
            val f = min(width, height) / 450f
            val i = draw.spots.indexOfFirst { it.box.contains((x - (width - 450 * f) / 2) / f, (y - (height - 450 * f) / 2) / f) }
            return i + 1
        }
        override fun getVisibleVirtualViews(ids: MutableList<Int>) { for (i in 0..draw.spots.size) ids += i }
        override fun onPopulateNodeForVirtualView(id: Int, node: AccessibilityNodeInfoCompat) {
            val f = min(width, height) / 450f
            fun box(r: RectF) = Rect(((width - 450 * f) / 2 + r.left * f).toInt(), ((height - 450 * f) / 2 + r.top * f).toInt(), ((width - 450 * f) / 2 + r.right * f).toInt(), ((height - 450 * f) / 2 + r.bottom * f).toInt())
            @Suppress("DEPRECATION")
            if (id == 0) {
                node.contentDescription = sheet?.said?.ifEmpty { " " } ?: " "
                node.setBoundsInParent(box(RectF(60f, 60f, 390f, 330f)))
                if (sheet?.turns == true) {
                    node.className = "android.widget.SeekBar"
                    node.addAction(AccessibilityNodeInfoCompat.AccessibilityActionCompat.ACTION_SCROLL_FORWARD)
                    node.addAction(AccessibilityNodeInfoCompat.AccessibilityActionCompat.ACTION_SCROLL_BACKWARD)
                }
                return
            }
            val spot = draw.spots.getOrNull(id - 1)
            node.contentDescription = spot?.btn?.label ?: " "
            node.className = "android.widget.Button"
            @Suppress("DEPRECATION")
            node.setBoundsInParent(box(spot?.box ?: RectF(0f, 0f, 1f, 1f)))
            node.addAction(AccessibilityNodeInfoCompat.AccessibilityActionCompat.ACTION_CLICK)
        }
        override fun onPerformActionForVirtualView(id: Int, action: Int, arguments: Bundle?): Boolean {
            when (action) {
                AccessibilityNodeInfoCompat.ACTION_CLICK -> draw.spots.getOrNull(id - 1)?.let { press(it.btn) } ?: return false
                AccessibilityNodeInfoCompat.ACTION_SCROLL_FORWARD -> turn(1)
                AccessibilityNodeInfoCompat.ACTION_SCROLL_BACKWARD -> turn(-1)
                else -> return false
            }
            invalidateVirtualView(id)
            sendEventForVirtualView(id, AccessibilityEvent.TYPE_VIEW_CLICKED)
            return true
        }
    }
    init { ViewCompat.setAccessibilityDelegate(this, touch) }
    override fun dispatchHoverEvent(e: MotionEvent): Boolean = touch.dispatchHoverEvent(e) || super.dispatchHoverEvent(e)
}
