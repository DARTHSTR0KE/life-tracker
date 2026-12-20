package com.lifetracker.app

import android.content.Context
import java.time.ZoneId
import java.time.ZonedDateTime

/**
 * The background steps reading, kept in SharedPreferences so the app (and the Phase 5 widgets)
 * can pick it up. The app day starts at the rollover (default 04:00) India time, same as
 * src/rules/day.ts.
 */
object StepsStore {
    private const val PREFS = "lt-steps"
    val INDIA: ZoneId = ZoneId.of("Asia/Kolkata")

    fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun rolloverMin(context: Context): Int = prefs(context).getInt("rolloverMin", 240)

    fun setRolloverMin(context: Context, minutes: Int) {
        prefs(context).edit().putInt("rolloverMin", minutes).apply()
    }

    /** When the current app day started. */
    fun dayStart(now: ZonedDateTime, rolloverMin: Int): ZonedDateTime {
        val local = now.withZoneSameInstant(INDIA)
        val start = local.toLocalDate().atStartOfDay(INDIA).plusMinutes(rolloverMin.toLong())
        return if (start.isAfter(local)) start.minusDays(1) else start
    }

    fun save(context: Context, steps: Long, startMs: Long, readAt: Long) {
        prefs(context).edit()
            .putLong("steps", steps)
            .putLong("startMs", startMs)
            .putLong("readAt", readAt)
            .apply()
    }

    data class Reading(val steps: Long, val startMs: Long, val readAt: Long)

    fun last(context: Context): Reading? {
        val p = prefs(context)
        if (!p.contains("readAt")) return null
        return Reading(p.getLong("steps", 0), p.getLong("startMs", 0), p.getLong("readAt", 0))
    }
}
