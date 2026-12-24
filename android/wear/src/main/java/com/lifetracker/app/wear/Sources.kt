package com.lifetracker.app.wear

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Paint
import android.graphics.drawable.Icon
import android.text.format.DateFormat
import androidx.wear.watchface.complications.data.ComplicationData
import androidx.wear.watchface.complications.data.ComplicationType
import androidx.wear.watchface.complications.data.LongTextComplicationData
import androidx.wear.watchface.complications.data.NoDataComplicationData
import androidx.wear.watchface.complications.data.PlainComplicationText
import androidx.wear.watchface.complications.data.ShortTextComplicationData
import androidx.wear.watchface.complications.data.SmallImage
import androidx.wear.watchface.complications.data.SmallImageComplicationData
import androidx.wear.watchface.complications.data.SmallImageType
import androidx.wear.watchface.complications.datasource.ComplicationDataTimeline
import androidx.wear.watchface.complications.datasource.ComplicationRequest
import androidx.wear.watchface.complications.datasource.SuspendingTimelineComplicationDataSourceService
import androidx.wear.watchface.complications.datasource.TimeInterval
import androidx.wear.watchface.complications.datasource.TimelineEntry
import com.lifetracker.app.watch.Dot
import com.lifetracker.app.watch.DotLook
import com.lifetracker.app.watch.NextLine
import com.lifetracker.app.watch.WatchModel
import com.lifetracker.app.watch.WatchPart
import java.io.ByteArrayOutputStream
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter

/**
 * What the face gets from this app. Each answer has everything that changes by itself until the end
 * of tomorrow, so the face moves on without waking the app.
 */
abstract class PlansSource : SuspendingTimelineComplicationDataSourceService() {
    abstract fun data(type: ComplicationType, part: WatchPart, now: Long): ComplicationData

    /** Nothing to say. Wear OS wants it to be of the same type as the rest: with "no data" here it stops the app. */
    abstract fun blank(type: ComplicationType, part: WatchPart): ComplicationData

    override suspend fun onComplicationRequest(request: ComplicationRequest): ComplicationDataTimeline {
        val now = System.currentTimeMillis()
        val part = Store.part(this) ?: return ComplicationDataTimeline(NoDataComplicationData(), emptyList())
        val times = WatchModel.changes(part, now, ::minuteOf)
        // After the last one nothing is known, so nothing is said.
        val entries = (listOf(now) + times).zipWithNext { from, to -> TimelineEntry(TimeInterval(Instant.ofEpochMilli(from), Instant.ofEpochMilli(to)), data(request.complicationType, part, from)) }
        return ComplicationDataTimeline(blank(request.complicationType, part), entries)
    }

    companion object {
        fun minuteOf(ms: Long): Int = Instant.ofEpochMilli(ms).atZone(ZoneId.systemDefault()).let { it.hour * 60 + it.minute }
    }
}

/** "Lunch, 13:00". With the wrist up it can be tapped (long text); with the wrist down it is only read (short text). */
class NextPlanSource : PlansSource() {
    override fun getPreviewData(type: ComplicationType) = build(type, "Lunch, 13:00", null, "4 left")

    override fun blank(type: ComplicationType, part: WatchPart) = build(type, " ", null)

    override fun data(type: ComplicationType, part: WatchPart, now: Long): ComplicationData {
        val next = WatchModel.next(part, now, minuteOf(now)) ?: return NoDataComplicationData()
        val up = type == ComplicationType.LONG_TEXT
        val (font, scale) = LETTERS.getValue(part.theme)
        // As the face draws it (scripts/watch-faces.mjs): "4 left" goes after the plan on the everyday face.
        val paint = Paint().apply { typeface = resources.getFont(font); textSize = (if (up) 20.5f else 24f) * scale }
        val room = 290f - if (up && next.left != null) paint.measureText(", ${next.left}") else 0f
        return build(type, WatchModel.fit(next.title, next.at?.let { clock(this, it) }) { paint.measureText(it) <= room }, tap(next), next.left)
    }

    private fun build(type: ComplicationType, words: String, tap: PendingIntent?, left: String? = null): ComplicationData {
        fun plain(s: String) = PlainComplicationText.Builder(s).build()
        val text = plain(words)
        // "4 left" is the title: the face puts it after the plan. Not on the faces of a date day or film.
        return if (type == ComplicationType.LONG_TEXT) LongTextComplicationData.Builder(text, plain(listOfNotNull(words, left).joinToString(", "))).setTitle(left?.let(::plain)).setTapAction(tap).build()
        else ShortTextComplicationData.Builder(text, text).build()
    }

    private fun tap(next: NextLine): PendingIntent {
        val intent = Intent(this, OpenOnPhone::class.java).putExtra(OpenOnPhone.ROUTE, next.route).addFlags(Intent.FLAG_RECEIVER_FOREGROUND)
        return PendingIntent.getBroadcast(this, next.route.hashCode(), intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }

    private companion object {
        /** The letters of each world, and how much larger they are drawn. */
        val LETTERS = mapOf("vice" to (R.font.text_vice to 1f), "skyline" to (R.font.text_skyline to 1.05f), "firstlight" to (R.font.text_firstlight to 1.05f))
    }

    private fun clock(c: Context, ms: Long): String =
        DateTimeFormatter.ofPattern(if (DateFormat.is24HourFormat(c)) "HH:mm" else "h:mm a").format(Instant.ofEpochMilli(ms).atZone(ZoneId.systemDefault()))
}

/** Today's plans on the road: one see-through picture as large as the face. */
class DotsSource : PlansSource() {
    override fun getPreviewData(type: ComplicationType) = picture("vice", listOf(Dot(260.0, DotLook.DONE), Dot(330.0, DotLook.NEXT), Dot(400.0, DotLook.LATER)))

    override fun blank(type: ComplicationType, part: WatchPart) = picture(part.theme, emptyList())

    override fun data(type: ComplicationType, part: WatchPart, now: Long) = picture(part.theme, WatchModel.dots(part, now, ::minuteOf))

    private fun picture(theme: String, dots: List<Dot>): ComplicationData {
        fun icon(down: Boolean): Icon {
            // Two days of pictures go over at once, so they have to be small.
            val bytes = ByteArrayOutputStream()
            DotsDrawing.draw(theme, dots, down).compress(Bitmap.CompressFormat.WEBP_LOSSLESS, 100, bytes)
            return Icon.createWithData(bytes.toByteArray(), 0, bytes.size())
        }
        val image = SmallImage.Builder(icon(false), SmallImageType.ICON).setAmbientImage(icon(true)).build()
        return SmallImageComplicationData.Builder(image, PlainComplicationText.Builder(getString(R.string.plans)).build()).build()
    }
}
