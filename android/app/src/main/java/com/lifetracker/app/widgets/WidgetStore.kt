package com.lifetracker.app.widgets

import android.content.Context
import com.lifetracker.app.PhoneCalendars
import com.lifetracker.app.live.LiveModel
import com.lifetracker.app.watch.WatchSaid
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

/**
 * The widgets' SharedPreferences (`lt-widgets`): the latest snapshot from the app, and the queue
 * of ticks waiting for the app.
 */
object WidgetStore {
    private const val PREFS = "lt-widgets"
    private const val SNAPSHOT = "snapshot"
    private const val ACTIONS = "actions"

    private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun snapshotJson(c: Context): String? = prefs(c).getString(SNAPSHOT, null)
    /** The snapshot as it should look today. */
    fun snapshot(c: Context, today: String): Snapshot? = WidgetModel.parse(snapshotJson(c)?.let { WidgetModel.rollTo(it, today) })

    @Synchronized
    fun saveSnapshot(c: Context, json: String) {
        prefs(c).edit().putString(SNAPSHOT, json).apply()
    }

    /** What the laptop made while the app here was closed (Live.kt). False: it can't be read. */
    @Synchronized
    fun takeLive(c: Context, theirs: String): Boolean {
        val next = LiveModel.over(theirs, snapshotJson(c), pending(c), System.currentTimeMillis()) ?: return false
        prefs(c).edit().putString(SNAPSHOT, next).apply()
        return true
    }

    /** Puts a background steps reading into the snapshot (never lower within a day). */
    @Synchronized
    fun applySteps(c: Context, steps: Long, day: String) {
        val snap = snapshotJson(c) ?: return
        val next = WidgetModel.withSteps(WidgetModel.rollTo(snap, day), steps, day)
        if (next != snap) prefs(c).edit().putString(SNAPSHOT, next).apply()
    }

    /** The calendar as it is now: events that are gone leave the widgets, and the watch gets the new ones. */
    @Synchronized
    fun checkCalendar(c: Context, now: Long) {
        val snap = snapshotJson(c) ?: return
        var next = snap
        if (snap.contains("\"event\"")) PhoneCalendars.keys(c, now)?.let { next = WidgetModel.withoutGone(next, it) }
        WidgetModel.watchSpan(next)?.let { (from, to) -> PhoneCalendars.timed(c, from, to) }?.let { next = WidgetModel.withEvents(next, it) }
        if (next != snap) prefs(c).edit().putString(SNAPSHOT, next).apply()
    }

    @Synchronized
    fun pending(c: Context): JSONArray = try {
        JSONArray(prefs(c).getString(ACTIONS, "[]"))
    } catch (e: Exception) {
        JSONArray()
    }

    /** For the app, which does them now. */
    @Synchronized
    fun handOut(c: Context): JSONArray = LiveModel.handOut(pending(c), System.currentTimeMillis()).also { keep(c, it) }
    /** For his account, while the app is closed. */
    @Synchronized
    fun toSend(c: Context): List<JSONObject> = pending(c).let { q -> LiveModel.toSend(q, System.currentTimeMillis()).also { if (it.isNotEmpty()) keep(c, q) } }
    @Synchronized
    fun posted(c: Context, ids: Set<String>) = keep(c, LiveModel.posted(pending(c), ids))
    private fun keep(c: Context, queue: JSONArray) {
        prefs(c).edit().putString(ACTIONS, queue.toString()).commit()
    }

    /** Records a tap and ticks the widget straight away. */
    @Synchronized
    fun recordDone(c: Context, type: String, kind: String, target: String, today: String, id: String = target, ts: Long = System.currentTimeMillis()) {
        val snap = snapshotJson(c)?.let { WidgetModel.rollTo(it, today) }
        val queue = pending(c).put(WidgetModel.action(UUID.randomUUID().toString(), type, target, today, ts))
        val edit = prefs(c).edit().putString(ACTIONS, queue.toString())
        if (snap != null) edit.putString(SNAPSHOT, WidgetModel.markDone(snap, kind, id))
        edit.apply()
    }

    /** An answer on a notification or the watch ("good:<task>"); "Done" ticks the widgets too. */
    @Synchronized
    fun recordNote(c: Context, target: String, today: String, ts: Long = System.currentTimeMillis()) {
        if (target.startsWith("done:")) return recordDone(c, "note", "task", target, today, target.removePrefix("done:"), ts)
        WatchSaid.done(target)?.let { return recordDone(c, "note", "task", target, today, it, ts) }
        // "Move 1 hour": its reminders, its place on the watch and its line move at once.
        val moved = if (target.startsWith("hour:")) snapshotJson(c)?.let { WidgetModel.moveHour(it, target.removePrefix("hour:")) } else null
        prefs(c).edit().apply { if (moved != null) putString(SNAPSHOT, moved) }.putString(ACTIONS, pending(c).put(WidgetModel.action(UUID.randomUUID().toString(), "note", target, today, ts)).toString()).commit()
    }

    @Synchronized
    fun clear(c: Context, ids: Set<String>) {
        prefs(c).edit().putString(ACTIONS, WidgetModel.withoutIds(pending(c), ids).toString()).apply()
    }
}
