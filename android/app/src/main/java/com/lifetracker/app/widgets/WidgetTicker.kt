package com.lifetracker.app.widgets

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

/**
 * Draws the widgets again when they change by themselves: the next picture, and every minute
 * while "38 min left" counts down. It never wakes the phone: a change while the screen is off is
 * drawn when the phone next wakes up.
 */
class WidgetTicker : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val done = goAsync()
        CoroutineScope(Dispatchers.Default).launch {
            try {
                Widgets.updateAll(context.applicationContext)
            } finally {
                done.finish()
            }
        }
    }

    companion object {
        fun next(c: Context) {
            val alarms = c.getSystemService(AlarmManager::class.java) ?: return
            val ring = PendingIntent.getBroadcast(c, 0, Intent(c, WidgetTicker::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val now = WidgetClock.now(c)
            val at = if (Widgets.any(c)) WidgetStore.snapshot(c, now.day)?.let { WidgetModel.nextChange(it, now.day, now.ms) } else null
            when {
                at == null -> alarms.cancel(ring)
                Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms() -> alarms.setExact(AlarmManager.RTC, at, ring)
                else -> alarms.set(AlarmManager.RTC, at, ring)
            }
        }
    }
}
