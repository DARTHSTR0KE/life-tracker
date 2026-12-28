package com.lifetracker.app.wear

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import com.lifetracker.app.watch.Dot
import com.lifetracker.app.watch.DotLook
import kotlin.math.cos
import kotlin.math.sin

/** The plans as dots on the road (design/new-look/watch/README.md; by day docs/FEATURE-ROUND-3.md § 11). */
object DotsDrawing {
    private const val SIZE = 450
    private const val ROAD = 205
    private const val DONE = 0xFF5CE0A4.toInt()
    private const val DONE_BY_DAY = 0xFF1F9A72.toInt()
    private const val NEXT = 0xFFFFC23D.toInt()
    private const val WHITE = 0xFFFFFFFF.toInt()
    private const val QUIET = 0xFF8F88A6.toInt()
    private const val DOWN = 0xFF6D6684.toInt()
    /** The ring, for the rim round each dot. */
    private val RIM = mapOf("vice" to 0xFF2A1145.toInt(), "skyline" to 0xFF0E1C38.toInt(), "firstlight" to 0xFF17262A.toInt())

    /** down: the wrist is down; only what is still to come. */
    fun draw(theme: String, dots: List<Dot>, down: Boolean, night: Boolean): Bitmap {
        val bitmap = Bitmap.createBitmap(SIZE, SIZE, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        val fill = Paint(Paint.ANTI_ALIAS_FLAG)
        val line = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 2.4f; color = DOWN }
        val rim = RIM.getValue(theme)
        // The next one on top.
        for (d in dots.sortedBy { it.look == DotLook.NEXT }) {
            val a = Math.toRadians(d.angle)
            val x = (SIZE / 2 + ROAD * sin(a)).toFloat()
            val y = (SIZE / 2 - ROAD * cos(a)).toFloat()
            fun circle(r: Float, colour: Int) = canvas.drawCircle(x, y, r, fill.apply { color = colour })
            if (down) {
                if (d.look == DotLook.NEXT || d.look == DotLook.LATER) canvas.drawCircle(x, y, 4.5f, line)
                continue
            }
            when (d.look) {
                DotLook.DONE -> { circle(9.5f, rim); circle(6.5f, if (night) DONE else DONE_BY_DAY) }
                DotLook.NEXT -> { if (night) circle(14f, rim); circle(12.5f, NEXT); circle(6.5f, rim) }
                DotLook.LATER -> { circle(8f, rim); circle(5f, WHITE) }
                DotLook.PASSED -> { circle(7f, rim); circle(4f, QUIET) }
            }
        }
        return bitmap
    }
}
