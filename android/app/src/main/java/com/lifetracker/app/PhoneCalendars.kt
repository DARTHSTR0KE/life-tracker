package com.lifetracker.app

import android.Manifest
import android.content.ContentUris
import android.content.ContentValues
import android.content.Context
import android.content.pm.PackageManager
import android.database.Cursor
import android.provider.CalendarContract
import android.provider.CalendarContract.Calendars
import android.provider.CalendarContract.Events
import android.provider.CalendarContract.Instances
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject

/** One time of an event. */
data class Timed(val event: String, val title: String, val begin: Long, val end: Long, val repeats: Boolean)

/**
 * The calendars on this phone, through Android's calendar provider (CalendarContract). Reads the
 * ones that were picked; writes only events this app made: each carries the app's package and its
 * plan's id (CUSTOM_APP_PACKAGE, CUSTOM_APP_URI), and both are checked again before every change.
 * Guests, notes and links are never read.
 */
object PhoneCalendars {
    private const val DAY = 86_400_000L
    private const val PREFS = "lt_calendar"
    private const val PLAN = "lifetracker://us/plans?open="

    fun can(ctx: Context, permission: String) = ContextCompat.checkSelfPermission(ctx, permission) == PackageManager.PERMISSION_GRANTED
    fun canRead(ctx: Context) = can(ctx, Manifest.permission.READ_CALENDAR)
    fun canWrite(ctx: Context) = can(ctx, Manifest.permission.WRITE_CALENDAR)

    private fun <T> rows(c: Cursor?, f: (Cursor) -> T): List<T> = c?.use { val out = mutableListOf<T>(); while (it.moveToNext()) out.add(f(it)); out } ?: emptyList()
    private fun Cursor.text(i: Int): String = getString(i) ?: ""

    fun list(ctx: Context): JSONArray {
        val out = JSONArray()
        rows(
            ctx.contentResolver.query(
                Calendars.CONTENT_URI,
                arrayOf(Calendars._ID, Calendars.CALENDAR_DISPLAY_NAME, Calendars.OWNER_ACCOUNT, Calendars.ACCOUNT_NAME, Calendars.ACCOUNT_TYPE, Calendars.CALENDAR_COLOR, Calendars.IS_PRIMARY, Calendars.CALENDAR_ACCESS_LEVEL, Calendars.VISIBLE),
                "${Calendars.SYNC_EVENTS} = 1 OR ${Calendars.ACCOUNT_TYPE} = ?", arrayOf(CalendarContract.ACCOUNT_TYPE_LOCAL), Calendars._ID,
            ),
        ) {
            JSONObject()
                .put("id", it.text(0)).put("name", it.text(1)).put("owner", it.text(2)).put("account", it.text(3)).put("type", it.text(4))
                .put("colour", String.format("#%06x", it.getInt(5) and 0xFFFFFF))
                .put("primary", it.getInt(6) == 1)
                .put("canWrite", it.getInt(7) >= Calendars.CAL_ACCESS_CONTRIBUTOR)
                .put("visible", it.getInt(8) == 1)
        }.forEach(out::put)
        return out
    }

    private fun instances(ctx: Context, ids: List<Long>, from: Long, to: Long, columns: Array<String>): Cursor? {
        if (ids.isEmpty()) return null
        val uri = Instances.CONTENT_URI.buildUpon().also { ContentUris.appendId(it, from); ContentUris.appendId(it, to) }.build()
        return ctx.contentResolver.query(
            uri, columns,
            // Not cancelled, and not declined by him.
            "${Instances.CALENDAR_ID} IN (${ids.joinToString(",")}) AND (${Instances.STATUS} IS NULL OR ${Instances.STATUS} != ${Instances.STATUS_CANCELED})" +
                " AND (${Instances.SELF_ATTENDEE_STATUS} IS NULL OR ${Instances.SELF_ATTENDEE_STATUS} != ${CalendarContract.Attendees.ATTENDEE_STATUS_DECLINED})",
            null, "${Instances.BEGIN} ASC",
        )
    }

    /** Every time of every event between two moments, repeating ones spelled out. */
    fun events(ctx: Context, ids: List<Long>, from: Long, to: Long): JSONArray {
        val out = JSONArray()
        rows(instances(ctx, ids, from, to, arrayOf(Instances.EVENT_ID, Instances.CALENDAR_ID, Instances.TITLE, Instances.BEGIN, Instances.END, Instances.ALL_DAY, Instances.EVENT_LOCATION, Instances.RRULE, Instances.RDATE, Instances.ORIGINAL_ID, Instances.ORIGINAL_INSTANCE_TIME))) {
            JSONObject().put("id", it.text(0)).put("calendar", it.text(1)).put("title", it.text(2)).put("begin", it.getLong(3)).put("end", it.getLong(4)).put("allDay", it.getInt(5) == 1).put("place", it.text(6))
                // One of a series, or one that was moved out of it: the app knows it again after a move.
                .put("repeats", it.text(7).isNotEmpty() || it.text(8).isNotEmpty()).put("original", it.text(9)).put("originalAt", it.getLong(10))
        }.forEach(out::put)
        // The 15-minute worker looks at the same calendars.
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("ids", ids.joinToString(",")).apply()
        return out
    }

    /** What is in the picked calendars now, as "event@begin". Null: unknown, leave things as they are. For the widgets. */
    fun keys(ctx: Context, now: Long): Set<String>? {
        // Not allowed any more: nothing of it stays on the home screen.
        if (!canRead(ctx)) return emptySet()
        val ids = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("ids", null) ?: return null
        return try {
            rows(instances(ctx, ids.split(",").mapNotNull { it.toLongOrNull() }, now - DAY, now + 60 * DAY, arrayOf(Instances.EVENT_ID, Instances.BEGIN))) { "${it.text(0)}@${it.getLong(1)}" }.toSet()
        } catch (e: Exception) {
            null
        }
    }

    /** What starts between two moments in the picked calendars, without the app's own. Null as in `keys`. For the watch. */
    fun timed(ctx: Context, from: Long, to: Long): List<Timed>? {
        if (!canRead(ctx)) return emptyList()
        val ids = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("ids", null) ?: return null
        return try {
            rows(instances(ctx, ids.split(",").mapNotNull { it.toLongOrNull() }, from, to, arrayOf(Instances.EVENT_ID, Instances.TITLE, Instances.BEGIN, Instances.END, Instances.ALL_DAY, Instances.RRULE, Instances.RDATE, Instances.ORIGINAL_ID, Instances.CUSTOM_APP_PACKAGE))) {
                if (it.getInt(4) == 1 || it.text(8) == ctx.packageName) null
                else Timed(it.text(0), it.text(1).trim(), it.getLong(2), it.getLong(3), it.text(5).isNotEmpty() || it.text(6).isNotEmpty() || it.text(7).isNotEmpty())
            }.filterNotNull()
        } catch (e: Exception) {
            null
        }
    }

    // ── The app's own events ──────────────────────────────────────────────────────────────────

    fun own(ctx: Context): JSONArray {
        val out = JSONArray()
        rows(
            ctx.contentResolver.query(
                Events.CONTENT_URI,
                arrayOf(Events._ID, Events.CALENDAR_ID, Events.TITLE, Events.EVENT_LOCATION, Events.DTSTART, Events.DTEND, Events.DURATION, Events.ALL_DAY, Events.CUSTOM_APP_URI),
                "${Events.CUSTOM_APP_PACKAGE} = ? AND ${Events.DELETED} = 0 AND ${Events.ORIGINAL_ID} IS NULL", arrayOf(ctx.packageName), Events._ID,
            ),
        ) {
            val begin = it.getLong(4)
            val end = if (it.isNull(5)) begin + durationMs(it.text(6)) else it.getLong(5)
            JSONObject().put("id", it.text(0)).put("calendar", it.text(1)).put("title", it.text(2)).put("place", it.text(3)).put("begin", begin).put("end", end).put("allDay", it.getInt(7) == 1).put("plan", it.text(8).removePrefix(PLAN))
        }.forEach(out::put)
        return out
    }

    /** "P5400S", "PT1H30M", "P1D" (RFC 2445). */
    fun durationMs(d: String): Long {
        val unit = mapOf('W' to 7 * DAY, 'D' to DAY, 'H' to 3_600_000L, 'M' to 60_000L, 'S' to 1000L)
        return Regex("(\\d+)([WDHMS])").findAll(d).sumOf { it.groupValues[1].toLong() * unit.getValue(it.groupValues[2][0]) }
    }

    private fun values(title: String, place: String, begin: Long, end: Long, allDay: Boolean, weekly: Boolean) = ContentValues().apply {
        put(Events.TITLE, title)
        put(Events.EVENT_LOCATION, place)
        put(Events.DTSTART, begin)
        put(Events.ALL_DAY, if (allDay) 1 else 0)
        put(Events.EVENT_TIMEZONE, if (allDay) "UTC" else "Asia/Kolkata")
        // A repeating event has a length instead of an end.
        if (weekly) {
            put(Events.RRULE, "FREQ=WEEKLY")
            put(Events.DURATION, if (allDay) "P${(end - begin) / DAY}D" else "P${(end - begin) / 1000}S")
            putNull(Events.DTEND)
        } else {
            put(Events.DTEND, end)
            putNull(Events.RRULE)
            putNull(Events.DURATION)
        }
    }

    fun insert(ctx: Context, calendar: Long, plan: String, title: String, place: String, begin: Long, end: Long, allDay: Boolean, weekly: Boolean): String? {
        val v = values(title, place, begin, end, allDay, weekly).apply {
            put(Events.CALENDAR_ID, calendar)
            put(Events.CUSTOM_APP_PACKAGE, ctx.packageName)
            put(Events.CUSTOM_APP_URI, PLAN + plan)
        }
        return ctx.contentResolver.insert(Events.CONTENT_URI, v)?.lastPathSegment
    }

    /** Did this app make that event, for that plan? */
    private fun isOwn(ctx: Context, event: Long, plan: String): Boolean =
        rows(ctx.contentResolver.query(ContentUris.withAppendedId(Events.CONTENT_URI, event), arrayOf(Events.CUSTOM_APP_PACKAGE, Events.CUSTOM_APP_URI, Events.DELETED), null, null, null)) {
            it.text(0) == ctx.packageName && it.text(1) == PLAN + plan && it.getInt(2) == 0
        }.firstOrNull() == true

    fun update(ctx: Context, event: Long, plan: String, title: String, place: String, begin: Long, end: Long, allDay: Boolean, weekly: Boolean): Boolean =
        isOwn(ctx, event, plan) && ctx.contentResolver.update(ContentUris.withAppendedId(Events.CONTENT_URI, event), values(title, place, begin, end, allDay, weekly), null, null) > 0

    fun remove(ctx: Context, event: Long, plan: String): Boolean =
        isOwn(ctx, event, plan) && ctx.contentResolver.delete(ContentUris.withAppendedId(Events.CONTENT_URI, event), null, null) > 0
}
