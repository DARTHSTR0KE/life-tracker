package com.lifetracker.app

import android.content.Context
import java.time.ZoneId
import java.time.ZonedDateTime

/**
 * The background steps reading, kept in SharedPreferences so the app (and the Phase 5 widgets)
 * can pick it up. The app day starts at the day start chosen in Settings (default 00:00) India
 * time, same as src/rules/day.ts. Steps are always counted from midnight of the app day's date
 * (src/rules/health.ts stepsRange), so they match Samsung Health.
 */
object StepsStore {
    private const val PREFS = "lt-steps"
    val INDIA: ZoneId = ZoneId.of("Asia/Kolkata")

    fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    /** Minutes after midnight the current app day starts at. */
    fun rolloverMin(context: Context, now: Long = System.currentTimeMillis()): Int {
        val p = prefs(context)
        val min = p.getInt("rolloverMin", 0)
        return startAt(now, min, p.getInt("nextMin", min), p.getLong("nextAt", 0L))
    }

    /** A changed day start takes over at `nextAt` (0: nothing waits). */
    fun startAt(now: Long, min: Int, nextMin: Int, nextAt: Long): Int = if (nextAt in 1..now) nextMin else min

    fun setDayStart(context: Context, minutes: Int, nextMin: Int, nextAt: Long) {
        prefs(context).edit().putInt("rolloverMin", minutes).putInt("nextMin", nextMin).putLong("nextAt", nextAt).apply()
    }

    /** When the current app day started. */
    fun dayStart(now: ZonedDateTime, rolloverMin: Int): ZonedDateTime {
        val local = now.withZoneSameInstant(INDIA)
        val start = local.toLocalDate().atStartOfDay(INDIA).plusMinutes(rolloverMin.toLong())
        return if (start.isAfter(local)) start.minusDays(1) else start
    }

    /** Midnight (India time) of the current app day's date: where its steps start. */
    fun stepsStart(now: ZonedDateTime, rolloverMin: Int): ZonedDateTime =
        dayStart(now, rolloverMin).toLocalDate().atStartOfDay(INDIA)

    /** The end of the steps range: now, but never past the next midnight. */
    fun stepsEnd(now: ZonedDateTime, start: ZonedDateTime): ZonedDateTime {
        val next = start.plusDays(1)
        return if (now.isAfter(next)) next else now
    }

    fun saveError(context: Context, message: String?, at: Long) {
        prefs(context).edit().putString("error", message).putLong("errorAt", at).apply()
    }

    fun lastError(context: Context): Pair<String, Long>? {
        val p = prefs(context)
        val m = p.getString("error", null) ?: return null
        return m to p.getLong("errorAt", 0)
    }

    /** The app day's key (yyyy-MM-dd), as src/rules/day.ts dayKey makes it. */
    fun dayKey(now: ZonedDateTime, rolloverMin: Int): String = dayStart(now, rolloverMin).toLocalDate().toString()

    /** steps null: Health Connect had no step records at all for the range (not 0 steps). */
    fun save(context: Context, steps: Long?, startMs: Long, readAt: Long) {
        prefs(context).edit()
            .putLong("steps", steps ?: 0L)
            .putBoolean("noRecords", steps == null)
            .putLong("startMs", startMs)
            .putLong("readAt", readAt)
            .remove("error")
            .apply()
    }

    /** steps null: no step records were found. */
    data class Reading(val steps: Long?, val startMs: Long, val readAt: Long)

    fun last(context: Context): Reading? {
        val p = prefs(context)
        if (!p.contains("readAt")) return null
        val steps = if (p.getBoolean("noRecords", false)) null else p.getLong("steps", 0)
        return Reading(steps, p.getLong("startMs", 0), p.getLong("readAt", 0))
    }
}
