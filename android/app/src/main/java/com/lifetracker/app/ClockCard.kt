package com.lifetracker.app

import android.app.AlarmManager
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
import com.lifetracker.app.widgets.WidgetModel
import com.lifetracker.app.widgets.WidgetStore

/**
 * A quiet card on the phone for the clock that runs, wherever it was started (docs/FEATURE-ROUND-3.md § 12):
 * the task, the time left as a bar, Done, Something came up. No sound, and gone when it ends. Off in
 * Settings, Reminders. Drawn again each minute, never waking the phone for it.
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
        if (clock == null || !Notes.mayShow(c)) manager.cancel(TAG, ID) else WidgetModel.parse(json).let { s -> show(c, manager, clock, s?.theme ?: "vice", s?.let { WidgetModel.sceneArt(it, now) } ?: "", now) }
        tick(c, clock?.let { minOf(it.end, now + MIN) })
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

    private fun show(c: Context, manager: NotificationManagerCompat, x: LiveModel.Clock, theme: String, art: String, now: Long) {
        manager.createNotificationChannel(NotificationChannel(CHANNEL, "Running clock", NotificationManager.IMPORTANCE_LOW).apply { description = "The time left, without a sound"; setShowBadge(false) })
        val page = if (x.task.isEmpty()) "/" else "/focus/${x.task}"
        fun open(route: String, code: Int) = PendingIntent.getActivity(c, code, Intent(Intent.ACTION_VIEW, Notes.link(route)).setClass(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val b = NotificationCompat.Builder(c, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setLargeIcon(Notes.round(c, theme, picture(x, art)))
            .setContentTitle(x.title.trim('“', '”'))
            .setContentIntent(open(page, ID))
            // The minutes and seconds count down by themselves.
            .setWhen(x.end).setShowWhen(true).setUsesChronometer(true).setChronometerCountDown(true)
            .setProgress(x.min * 60, ((now - x.from) / 1000).toInt().coerceIn(0, x.min * 60), false)
            .setTimeoutAfter((x.end - now).coerceAtLeast(1000))
            .setOngoing(true).setOnlyAlertOnce(true).setSilent(true)
            .setCategory(NotificationCompat.CATEGORY_PROGRESS)
            // The watch has its own clock.
            .setLocalOnly(true)
        if (x.task.isNotEmpty()) {
            val done = Intent(c, NoteReceiver::class.java).setAction("clock#done").putExtra(Notes.ACT, "done").putExtra(Notes.TARGET, x.task)
            b.addAction(NotificationCompat.Action.Builder(0, "Done", PendingIntent.getBroadcast(c, ID + 1, done, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)).build())
            b.addAction(NotificationCompat.Action.Builder(0, "Something came up", open("$page?v=came", ID + 2)).build())
        }
        manager.notify(TAG, ID, b.build())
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
