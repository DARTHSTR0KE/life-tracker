package com.lifetracker.app.widgets

import android.content.Context
import org.json.JSONArray
import java.util.UUID

/**
 * The widgets' SharedPreferences (`lt-widgets`): the latest snapshot from the app, the queue of
 * Done taps waiting for the app, and which item the "one at a time" widget is on.
 */
object WidgetStore {
    private const val PREFS = "lt-widgets"
    private const val SNAPSHOT = "snapshot"
    private const val ACTIONS = "actions"
    private const val LATER = "later"

    private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun snapshotJson(c: Context): String? = prefs(c).getString(SNAPSHOT, null)
    fun snapshot(c: Context): Snapshot? = WidgetModel.parse(snapshotJson(c))

    fun saveSnapshot(c: Context, json: String) {
        // A new snapshot from the app starts the "one at a time" widget from the top again.
        prefs(c).edit().putString(SNAPSHOT, json).putInt(LATER, 0).apply()
    }

    /** Puts a background steps reading into the snapshot (same day only, never lower). */
    @Synchronized
    fun applySteps(c: Context, steps: Long, day: String) {
        val snap = snapshotJson(c) ?: return
        val next = WidgetModel.withSteps(snap, steps, day)
        if (next != snap) prefs(c).edit().putString(SNAPSHOT, next).apply()
    }

    @Synchronized
    fun pending(c: Context): JSONArray = try {
        JSONArray(prefs(c).getString(ACTIONS, "[]"))
    } catch (e: Exception) {
        JSONArray()
    }

    /** Records a tap and ticks the widget straight away. */
    @Synchronized
    fun recordDone(c: Context, type: String, kind: String, target: String) {
        val snap = snapshotJson(c)
        val day = WidgetModel.parse(snap)?.day ?: ""
        val queue = pending(c).put(WidgetModel.action(UUID.randomUUID().toString(), type, target, day, System.currentTimeMillis()))
        val edit = prefs(c).edit().putString(ACTIONS, queue.toString())
        if (snap != null) edit.putString(SNAPSHOT, WidgetModel.markDone(snap, kind, target))
        edit.apply()
    }

    @Synchronized
    fun clear(c: Context, ids: Set<String>) {
        prefs(c).edit().putString(ACTIONS, WidgetModel.withoutIds(pending(c), ids).toString()).apply()
    }

    fun laterIndex(c: Context): Int = prefs(c).getInt(LATER, 0)
    fun later(c: Context) = prefs(c).edit().putInt(LATER, laterIndex(c) + 1).apply()
}
