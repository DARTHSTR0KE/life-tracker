package com.lifetracker.app.wear

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import com.lifetracker.app.watch.Dot
import com.lifetracker.app.watch.DotLook
import kotlin.math.cos
import kotlin.math.sin

/** The plans as dots on the road (docs/FEATURE-WATCH-FACE.md § 3). */
object DotsDrawing {
    private const val SIZE = 450
    private const val DONE = 0xFF5CE0A4.toInt()
    private const val WHITE = 0xFFFFFFFF.toInt()
    private const val QUIET = 0xFF8F88A6.toInt()
    /** The road, and the next plan. */
    private val LOOK = mapOf(
        "vice" to (0xFF2A1A4E.toInt() to 0xFFFFC23D.toInt()),
        "skyline" to (0xFF0B2C3B.toInt() to 0xFFFF8C93.toInt()),
        "firstlight" to (0xFF221A14.toInt() to 0xFFFFF1DC.toInt()),
    )

    /** down: the wrist is down; only what is still to come. */
    fun draw(theme: String, dots: List<Dot>, down: Boolean): Bitmap {
        val bitmap = Bitmap.createBitmap(SIZE, SIZE, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        val paint = Paint(Paint.ANTI_ALIAS_FLAG)
        val (road, accent) = LOOK.getValue(theme)
        // The next one on top.
        for (d in dots.sortedBy { it.look == DotLook.NEXT }) {
            val a = Math.toRadians(d.angle)
            val x = (SIZE / 2 + 200 * sin(a)).toFloat()
            val y = (SIZE / 2 - 200 * cos(a)).toFloat()
            fun circle(r: Float, colour: Int) = canvas.drawCircle(x, y, r, paint.apply { color = colour })
            if (down) {
                if (d.look == DotLook.NEXT || d.look == DotLook.LATER) circle(6f, QUIET)
                continue
            }
            when (d.look) {
                DotLook.DONE -> { circle(11f, road); circle(8f, DONE) }
                DotLook.NEXT -> { circle(15f, road); circle(12f, accent); circle(5f, road) }
                DotLook.LATER -> { circle(11f, road); circle(8f, WHITE) }
                DotLook.PASSED -> { circle(8f, road); circle(5f, QUIET) }
            }
        }
        return bitmap
    }
}
