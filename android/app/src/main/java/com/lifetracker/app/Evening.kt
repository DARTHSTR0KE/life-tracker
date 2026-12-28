package com.lifetracker.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import com.lifetracker.app.widgets.WidgetModel
import com.lifetracker.app.widgets.WidgetStore
import org.json.JSONArray
import org.json.JSONObject

/**
 * The evening reminder (docs/FEATURE-ROUND-2.md § 7). src/rules/evening.ts says on which evenings it
 * comes; the words are put together here, when it is time, from what the widgets know by then. So
 * what was ticked on the home screen with the app closed is not in it.
 */
object Evening {
    /** src/rules/evening.ts EVENING_LATE_MIN and NAMES. */
    private const val LATE_MS = 45 * 60_000L
    private const val NAMES = 3
    private const val PREFS = "lt-evening"
    private const val ID = 2130
    private const val TAG = "evening"

    data class Due(val day: String, val at: Long)
    /** first: all a closed notification shows. */
    data class Words(val title: String, val first: String, val body: String)

    private fun list(a: JSONArray?): List<JSONObject> = if (a == null) emptyList() else (0 until a.length()).mapNotNull { a.optJSONObject(it) }
    private fun evenings(json: String): List<JSONObject> = try { list(JSONObject(json).optJSONArray("evening")) } catch (e: Exception) { emptyList() }

    fun days(json: String): List<Due> = evenings(json).map { Due(it.optString("day"), it.optLong("at")) }.sortedBy { it.at }

    /** What it says that evening, or null when nothing of the day is open. */
    fun words(json: String, day: String): Words? {
        val e = evenings(json).firstOrNull { it.optString("day") == day } ?: return null
        // On a new day no habit is done yet.
        val habits = list(JSONObject(WidgetModel.rollTo(json, day)).optJSONArray("habits")).filter { !it.optBoolean("done") }.map { it.optString("label") }
        return say(list(e.optJSONArray("open")).map { it.optString("title") }, habits, e.optJSONArray("before")?.length() ?: 0, e.optString("line"))
    }

    private fun pic(json: String, day: String): String = evenings(json).firstOrNull { it.optString("day") == day }?.optString("pic")?.ifEmpty { null } ?: "plan-night"

    private fun and(l: List<String>): String = if (l.size < 2) l.firstOrNull() ?: "" else "${l.dropLast(1).joinToString(", ")} and ${l.last()}"
    private fun open(n: Int, one: String) = "${if (n > 10) "$n" else Notes.spelled(n)} $one${if (n == 1) "" else "s"} still open"

    /** The same as eveningText in src/rules/evening.ts (both are tested with evening.json). */
    fun say(open: List<String>, habits: List<String>, before: Int, line: String): Words? {
        if (open.isEmpty() && habits.isEmpty()) return null
        val names = open.take(NAMES).map { it.trim() }
        val more = open.size - names.size
        val first = if (names.isEmpty()) and(habits) else and(if (more > 0) names + "$more more" else names)
        val what = listOf(
            first,
            if (names.isEmpty() || habits.isEmpty()) "" else "Also ${and(habits)}",
            if (before == 0) "" else if (before == 1) "An older one can move to tomorrow" else "$before older ones can move to tomorrow",
        ).filter { it.isNotEmpty() }.joinToString(" ") { if (it.last() in ".!?…") it else "$it." }
        return Words(if (names.isEmpty()) open(habits.size, "habit") else open(open.size, "task"), first, listOf(what, line).filter { it.isNotEmpty() }.joinToString("\n"))
    }

    /** Which one to say now: the one the alarm was set for, once, and not much later. */
    fun due(days: List<Due>, now: Long, armed: Long, said: String?): Due? = days.firstOrNull { it.at == armed && now >= it.at && now - it.at < LATE_MS && it.day != said }

    /** Says it when it is time, and sets the alarm for the next one. After every new snapshot, from the alarm, and every 15 minutes. */
    @Synchronized
    fun check(c: Context, now: Long = System.currentTimeMillis()) {
        val json = WidgetStore.snapshotJson(c) ?: return
        val prefs = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val days = days(json)
        due(days, now, prefs.getLong("armed", 0), prefs.getString("said", null))?.let {
            prefs.edit().putString("said", it.day).commit()
            words(json, it.day)?.let { w -> show(c, w, pic(json, it.day)) }
        }
        val said = prefs.getString("said", null)
        val next = days.firstOrNull { it.at > now && it.day != said }
        prefs.edit().putLong("armed", next?.at ?: 0).apply()
        val alarms = c.getSystemService(AlarmManager::class.java) ?: return
        val ring = PendingIntent.getBroadcast(c, ID, Intent(c, EveningReceiver::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        when {
            next == null -> alarms.cancel(ring)
            Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms() -> alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.at, ring)
            else -> alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.at, ring)
        }
    }

    private fun show(c: Context, w: Words, pic: String) {
        if (!Notes.mayShow(c)) return
        val open = Intent(Intent.ACTION_VIEW, Uri.parse("lifetracker://evening")).setClass(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra(Notes.KEY, TAG)
        val go = PendingIntent.getActivity(c, ID, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val no = Intent(c, NoteReceiver::class.java).setAction("$TAG#ok").putExtra(Notes.KEY, TAG).putExtra(Notes.ACT, "ok")
        val note = NotificationCompat.Builder(c, Notes.CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setLargeIcon(Notes.round(c, WidgetModel.parse(WidgetStore.snapshotJson(c))?.theme ?: "vice", pic))
            .setContentTitle(w.title)
            .setContentText(w.first)
            .setStyle(NotificationCompat.BigTextStyle().bigText(w.body))
            .setContentIntent(go)
            .setAutoCancel(true)
            .addAction(NotificationCompat.Action.Builder(0, "Go through them", go).build())
            .addAction(NotificationCompat.Action.Builder(0, "Not tonight", PendingIntent.getBroadcast(c, ID, no, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)).build())
            .build()
        Notes.channel(c).notify(TAG, Notes.ID, note)
    }
}

class EveningReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = Evening.check(context)
}
