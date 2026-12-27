package com.lifetracker.app.wear

import android.app.ActivityOptions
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
import androidx.wear.watchface.complications.data.RangedValueComplicationData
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

    /** By day or at night, as the phone says it. */
    protected fun night(part: WatchPart, now: Long) = WatchModel.nightAt(part, now, minuteOf(now), Instant.ofEpochMilli(now).atZone(ZoneId.systemDefault()).dayOfYear)

    /** Nothing to say. Wear OS wants it to be of the same type as the rest: with "no data" here it stops the app. */
    abstract fun blank(type: ComplicationType, part: WatchPart): ComplicationData

    override suspend fun onComplicationRequest(request: ComplicationRequest): ComplicationDataTimeline {
        val now = System.currentTimeMillis()
        // What he does on the watch shows at once, also while the phone is away.
        val part = Store.part(this)?.let { it.copy(now = Remote.pictures(it, Remote.mine(this), now)) } ?: return ComplicationDataTimeline(NoDataComplicationData(), emptyList())
        val times = WatchModel.changes(part, now, ::minuteOf)
        // After the last one nothing is known, so nothing is said.
        val entries = (listOf(now) + times).zipWithNext { from, to -> TimelineEntry(TimeInterval(Instant.ofEpochMilli(from), Instant.ofEpochMilli(to)), data(request.complicationType, part, from)) }
        return ComplicationDataTimeline(blank(request.complicationType, part), entries)
    }

    companion object {
        fun minuteOf(ms: Long): Int = Instant.ofEpochMilli(ms).atZone(ZoneId.systemDefault()).let { it.hour * 60 + it.minute }
    }
}

/** "Lunch, 13:00", as long as there is room for it. */
private fun Context.words(part: WatchPart, next: NextLine, up: Boolean): String {
    val (font, scale) = LETTERS.getValue(part.theme)
    // As the face draws it (scripts/watch-faces.mjs): "4 left" goes after the plan.
    val paint = Paint().apply { typeface = resources.getFont(font); textSize = (if (up) 20.5f else 24f) * scale }
    val room = 290f - if (up && next.left != null) paint.measureText(", ${next.left}") else 0f
    return WatchModel.fit(next.title, next.at?.let { clock(this, it) }) { paint.measureText(it) <= room }
}
/** The letters of each world, and how much larger they are drawn. */
private val LETTERS = mapOf("vice" to (R.font.text_vice to 1f), "skyline" to (R.font.text_skyline to 1.05f), "firstlight" to (R.font.text_firstlight to 1.05f))
private fun clock(c: Context, ms: Long): String =
    DateTimeFormatter.ofPattern(if (DateFormat.is24HourFormat(c)) "HH:mm" else "h:mm a").format(Instant.ofEpochMilli(ms).atZone(ZoneId.systemDefault()))
private fun plain(s: String) = PlainComplicationText.Builder(s).build()

/** What Ro does and in which light, as on the phone: the number of the picture (WatchModel.NowFrom). Its words are the next plan, because only here does the face know the colour for them. */
class PictureSource : PlansSource() {
    override fun getPreviewData(type: ComplicationType) = build(30f, "Lunch, 13:00", "4 left")

    override fun blank(type: ComplicationType, part: WatchPart) = build(0f, " ", null)

    override fun data(type: ComplicationType, part: WatchPart, now: Long): ComplicationData {
        val next = WatchModel.next(part, now, minuteOf(now))
        val value = WatchModel.pictureAt(part, now)?.value ?: if (night(part, now)) 1 else 0
        return build(value.toFloat(), next?.let { words(part, it, true) } ?: " ", next?.left)
    }

    private fun build(value: Float, words: String, left: String?): ComplicationData =
        RangedValueComplicationData.Builder(value, 0f, 100f, plain(listOfNotNull(words, left).joinToString(", "))).setText(plain(words)).setTitle(left?.let(::plain)).setTapAction(remote()).build()

    /** A tap on Ro opens the remote (docs/FEATURE-WATCH-INPUT.md § 1). */
    private fun remote(): PendingIntent = PendingIntent.getActivity(this, 2, Intent(this, RemoteActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT, ActivityOptions.makeBasic().setPendingIntentCreatorBackgroundActivityStartMode(ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED).toBundle())
}

/** The next plan: with the wrist up a place to tap (long text), with the wrist down only to read (short text). */
class NextPlanSource : PlansSource() {
    override fun getPreviewData(type: ComplicationType) = build(type, "Lunch, 13:00", null, "4 left")

    override fun blank(type: ComplicationType, part: WatchPart) = build(type, " ", null)

    override fun data(type: ComplicationType, part: WatchPart, now: Long): ComplicationData {
        val next = WatchModel.next(part, now, minuteOf(now)) ?: return NoDataComplicationData()
        return build(type, words(part, next, type == ComplicationType.LONG_TEXT), tap(next), next.left)
    }

    private fun build(type: ComplicationType, words: String, tap: PendingIntent?, left: String? = null): ComplicationData {
        val text = plain(words)
        return if (type == ComplicationType.LONG_TEXT) LongTextComplicationData.Builder(text, plain(listOfNotNull(words, left).joinToString(", "))).setTitle(left?.let(::plain)).setTapAction(tap).build()
        else ShortTextComplicationData.Builder(text, text).build()
    }

    private fun tap(next: NextLine): PendingIntent {
        val intent = Intent(this, OpenOnPhone::class.java).putExtra(OpenOnPhone.ROUTE, next.route).addFlags(Intent.FLAG_RECEIVER_FOREGROUND)
        return PendingIntent.getBroadcast(this, next.route.hashCode(), intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
}

/** Today's plans on the road: one see-through picture as large as the face. */
class DotsSource : PlansSource() {
    override fun getPreviewData(type: ComplicationType) = picture("vice", false, listOf(Dot(260.0, DotLook.DONE), Dot(330.0, DotLook.NEXT), Dot(400.0, DotLook.LATER)))

    override fun blank(type: ComplicationType, part: WatchPart) = picture(part.theme, false, emptyList())

    override fun data(type: ComplicationType, part: WatchPart, now: Long) = picture(part.theme, night(part, now), WatchModel.dots(part, now, ::minuteOf))

    private fun picture(theme: String, night: Boolean, dots: List<Dot>): ComplicationData {
        fun icon(down: Boolean): Icon {
            // Two days of pictures go over at once, so they have to be small.
            val bytes = ByteArrayOutputStream()
            DotsDrawing.draw(theme, dots, down, night).compress(Bitmap.CompressFormat.WEBP_LOSSLESS, 100, bytes)
            return Icon.createWithData(bytes.toByteArray(), 0, bytes.size())
        }
        val image = SmallImage.Builder(icon(false), SmallImageType.ICON).setAmbientImage(icon(true)).build()
        return SmallImageComplicationData.Builder(image, plain(getString(R.string.plans))).build()
    }
}
