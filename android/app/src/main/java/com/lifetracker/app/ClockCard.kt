package com.lifetracker.app

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.lifetracker.app.live.LiveModel
import com.lifetracker.app.widgets.Snapshot
import com.lifetracker.app.widgets.WidgetModel
import com.lifetracker.app.widgets.WidgetStore

/**
 * A quiet card on the phone for the clock that runs, wherever it was started (docs/FEATURE-ROUND-3.md § 12):
 * the task, the time left as a bar, Done, Something came up. No sound. After the end it counts up. Off in
 * Settings, Reminders. Drawn again each minute, never waking the phone for it.
 * From Android 16 on it is a live update, which Samsung shows in its Now Bar (docs/FEATURE-ROUND-4.md § 14).
 */
object ClockCard {
    private const val CHANNEL = "clock"
    private const val TAG = "clock"
    private const val ID = 2132
    private const val MIN = 60_000L

    fun check(c: Context, now: Long = System.currentTimeMillis()) {
        val json = WidgetStore.snapshotJson(c)
        val clock = LiveModel.clock(json, WidgetStore.pending(c), now)
        val manager = NotificationManagerCompat.from(c)
        if (clock == null || !Notes.mayShow(c)) manager.cancel(TAG, ID) else WidgetModel.parse(json).let { s -> show(c, manager, clock, s, now) }
        tick(c, clock?.let { if (now < it.end) minOf(it.end, now + MIN) else minOf(it.gone, now + MIN) })
    }

    /** What he does while it runs (`clockPicture` in src/rules/scene.ts), in the light of the picture the widgets show. */
    fun picture(x: LiveModel.Clock, art: String): String {
        val title = x.title.trim('“', '”', ' ')
        val what = when {
            x.task.isEmpty() -> "read"
            CALL.containsMatchIn(title) -> "call"
            PACK.containsMatchIn(title) -> "pack"
            else -> "work"
        }
        return what + if (art.endsWith("-night")) "-night" else "-day"
    }
    private val CALL = Regex("^calls?\\b", RegexOption.IGNORE_CASE)
    private val PACK = Regex("^(re)?pack(ing)?\\b", RegexOption.IGNORE_CASE)

    /** Android 16, and he has not switched it off there. */
    fun live(c: Context): Boolean = Build.VERSION.SDK_INT >= Build.VERSION_CODES.BAKLAVA && NotificationManagerCompat.from(c).canPostPromotedNotifications()
    /** What stands in the small space next to the clock: "12 min", and after the end "+3 min". */
    fun short(x: LiveModel.Clock, now: Long): String = if (now < x.end) "${(x.end - now + MIN - 1) / MIN} min" else "+${(now - x.end) / MIN} min"

    private fun show(c: Context, manager: NotificationManagerCompat, x: LiveModel.Clock, s: Snapshot?, now: Long) {
        manager.createNotificationChannel(NotificationChannel(CHANNEL, "Running clock", NotificationManager.IMPORTANCE_LOW).apply { description = "The time left, without a sound"; setShowBadge(false) })
        manager.notify(TAG, ID, build(c, x, s, now, live(c)))
    }
    fun build(c: Context, x: LiveModel.Clock, s: Snapshot?, now: Long, live: Boolean): Notification {
        val theme = s?.theme ?: "vice"
        val art = s?.let { WidgetModel.sceneArt(it, now) } ?: ""
        val page = if (x.task.isEmpty()) "/" else "/focus/${x.task}"
        fun open(route: String, code: Int) = PendingIntent.getActivity(c, code, Intent(Intent.ACTION_VIEW, Notes.link(route)).setClass(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val b = NotificationCompat.Builder(c, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setLargeIcon(Notes.round(c, theme, picture(x, art)))
            .setContentTitle(x.title.trim('“', '”'))
            .setContentIntent(open(page, ID))
            // The minutes and seconds count by themselves, down to the end and up after it.
            .setWhen(x.end).setShowWhen(true).setUsesChronometer(true).setChronometerCountDown(now < x.end)
            .setTimeoutAfter((x.gone - now).coerceAtLeast(1000))
            .setOngoing(true).setOnlyAlertOnce(true).setSilent(true)
            .setCategory(NotificationCompat.CATEGORY_PROGRESS)
            // The watch has its own clock.
            .setLocalOnly(true)
        if (now >= x.end) b.setContentText("${x.min} minutes done")
        val all = x.min * 60
        val ran = ((now - x.from) / 1000).toInt().coerceIn(0, all)
        if (live) {
            b.setRequestPromotedOngoing(true).setShortCriticalText(short(x, now))
                .setStyle(NotificationCompat.ProgressStyle().setProgressSegments(listOf(NotificationCompat.ProgressStyle.Segment(all).setColor((s?.palette?.acc ?: 0xFFE0563F).toInt()))).setProgress(ran))
        } else b.setProgress(all, ran, false)
        if (x.task.isNotEmpty()) {
            val done = Intent(c, NoteReceiver::class.java).setAction("clock#done").putExtra(Notes.ACT, "done").putExtra(Notes.TARGET, x.task)
            b.addAction(NotificationCompat.Action.Builder(0, "Done", PendingIntent.getBroadcast(c, ID + 1, done, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)).build())
            b.addAction(NotificationCompat.Action.Builder(0, "Something came up", open("$page?v=came", ID + 2)).build())
        }
        return b.build()
    }

    private fun tick(c: Context, at: Long?) {
        val alarms = c.getSystemService(AlarmManager::class.java) ?: return
        val ring = PendingIntent.getBroadcast(c, ID, Intent(c, ClockReceiver::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        when {
            at == null -> alarms.cancel(ring)
            Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms() -> alarms.setExact(AlarmManager.RTC, at, ring)
            else -> alarms.set(AlarmManager.RTC, at, ring)
        }
    }
}

class ClockReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = ClockCard.check(context.applicationContext)
}
