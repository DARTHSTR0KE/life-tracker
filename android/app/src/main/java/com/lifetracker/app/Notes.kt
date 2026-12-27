package com.lifetracker.app

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.lifetracker.app.watch.WatchLink
import com.lifetracker.app.widgets.WidgetBridgePlugin
import com.lifetracker.app.widgets.WidgetClock
import com.lifetracker.app.widgets.WidgetModel
import com.lifetracker.app.widgets.WidgetStore
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.ceil

/**
 * The notes (docs/FEATURE-NEW-LOOK.md § 6). src/rules/notes.ts says which ones are ahead, with their
 * words and buttons; the phone rings at their time by itself, also with the app closed. What was ticked
 * or walked since then counts: a finished task says nothing, and the steps are the ones of now.
 */
object Notes {
    /** src/rules/notes.ts NOTES.steps. */
    private const val STEPS_MIN = 500
    private const val STEPS_MAX = 4000
    private const val A_MINUTE = 100
    private const val MIN = 60_000L
    /** Later than this it is no news any more. */
    private const val LATE = 45 * MIN
    private const val PREFS = "lt-notes"
    private const val ID = 2131
    const val CHANNEL = "life-tracker"

    data class Button(val act: String, val label: String, val route: String?)
    data class HabitLeft(val id: String, val label: String, val min: Int)
    data class Note(
        val key: String, val kind: String, val at: Long, val until: Long, val title: String, val body: String, val route: String,
        val buttons: List<Button>, val target: String?, val counts: Boolean, val goal: Int, val clock: Long, val habits: List<HabitLeft>,
    )
    data class Words(val title: String, val body: String)
    /** What was said, and what the alarm knew ahead. */
    data class State(val day: String, val count: Int, val asked: Int, val said: Set<String>, val known: Set<String>)

    private fun objects(a: JSONArray?): List<JSONObject> = if (a == null) emptyList() else (0 until a.length()).mapNotNull { a.optJSONObject(it) }
    private fun JSONObject.text(key: String): String? = if (isNull(key)) null else optString(key)
    private fun part(json: String): JSONObject? = try { JSONObject(json).optJSONObject("notes") } catch (e: Exception) { null }

    fun list(json: String): List<Note> = objects(part(json)?.optJSONArray("list")).map { o ->
        Note(
            o.optString("key"), o.optString("kind"), o.optLong("at"), o.optLong("until"), o.optString("title"), o.optString("body"), o.optString("route", "/"),
            objects(o.optJSONArray("buttons")).map { Button(it.optString("act"), it.optString("label"), it.text("route")) },
            o.text("target"), o.optBoolean("counts"), o.optInt("goal"), o.optLong("clock"),
            objects(o.optJSONArray("habits")).map { HabitLeft(it.optString("id"), it.optString("label"), it.optInt("min")) },
        )
    }

    private val ONES = listOf("No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten")
    private val TEENS = listOf("Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen")
    private val TENS = listOf("Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety")
    /** "Four", "Twelve", "Forty-two" (`spelled` in src/rules/words.ts). */
    private fun spelled(n: Int): String = when {
        n in 0..10 -> ONES[n]
        n in 11..19 -> TEENS[n - 11]
        n in 20..99 -> TENS[n / 10 - 2] + if (n % 10 > 0) "-${ONES[n % 10].lowercase()}" else ""
        else -> "$n"
    }
    private fun minutes(n: Int) = "$n minute${if (n == 1) "" else "s"}"

    /** The same as habitWords in src/rules/notes.ts (both are tested with notes.json). */
    fun habitWords(open: List<HabitLeft>): Words? {
        if (open.isEmpty() || open.size > 2) return null
        val min = open.sumOf { it.min }
        val names = open.mapIndexed { i, h -> if (i > 0) h.label.lowercase() else h.label }.joinToString(" and ")
        val long = "${spelled(min)} minute${if (min == 1) "" else "s"}"
        return Words(if (open.size == 1) "One habit left" else "Two habits left", "$names. $long${if (open.size == 2) " for both" else ""}.")
    }
    fun walkMinutes(left: Int): Int = ceil(left / A_MINUTE.toDouble() / 5).toInt() * 5

    /** What it says now, with what the widgets know; null: nothing to say any more. */
    fun words(n: Note, json: String, day: String, now: Long): Words? {
        if (n.goal > 0) {
            val left = n.goal - JSONObject(WidgetModel.rollTo(json, day)).optInt("steps")
            if (left < STEPS_MIN || left > STEPS_MAX) return null
            return Words(n.title.replace("{n}", WidgetModel.grouped(left.toLong())), n.body.replace("{m}", "${walkMinutes(left)}"))
        }
        if (n.kind == "habits") {
            val done = objects(JSONObject(json).optJSONArray("habits")).filter { it.optBoolean("done") }.map { it.optString("id") }.toSet()
            return habitWords(n.habits.filter { it.id !in done })
        }
        if (n.clock > 0) {
            val left = ((n.clock - now + MIN / 2) / MIN).toInt()
            return if (left < 1) null else Words(n.title.replace("{left}", minutes(left)), n.body)
        }
        return Words(n.title, n.body)
    }
    /** Two things to start, or one. */
    fun labelOf(b: Button, words: Words): String = if (b.label == "Start both" && words.title.startsWith("One")) "Start" else b.label

    /** Tasks ticked on a widget or answered "Done" while the app was closed. */
    fun ticked(queue: JSONArray): Set<String> = objects(queue).mapNotNull {
        when (it.optString("type")) {
            "task_done" -> it.optString("target")
            "note" -> it.optString("target").takeIf { t -> t.startsWith("done:") }?.removePrefix("done:")
            else -> null
        }
    }.toSet()

    /** Which ones to say now: each once, at its time, known before, and no more of his own than he wants. */
    fun due(list: List<Note>, now: Long, s: State, max: Int, asked: Int, gone: Set<String>): List<Note> {
        var count = s.count + maxOf(asked, s.asked)
        return list.filter { n ->
            val time = n.at <= now && now < minOf(n.until, n.at + LATE)
            if (!time || n.key in s.said || n.key !in s.known || (n.target != null && n.target in gone)) return@filter false
            if (n.counts) { if (count >= max) return@filter false else count++ }
            true
        }
    }
    fun next(list: List<Note>, now: Long, s: State): Long? = list.filter { it.at > now && it.key !in s.said }.minOfOrNull { it.at }

    private fun read(c: Context, day: String): State {
        val p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val same = p.getString("day", null) == day
        fun set(key: String) = (p.getString(key, "") ?: "").split('\n').filter { it.isNotEmpty() }.toSet()
        return State(day, if (same) p.getInt("count", 0) else 0, if (same) p.getInt("asked", 0) else 0, set("said"), set("known"))
    }
    private fun write(c: Context, s: State) {
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString("day", s.day).putInt("count", s.count).putInt("asked", s.asked).putString("said", s.said.joinToString("\n")).putString("known", s.known.joinToString("\n")).commit()
    }

    /** Says what is due, takes away what is over, and sets the alarm for the next one. After every new snapshot, from the alarm, and every 15 minutes. */
    @Synchronized
    fun check(c: Context, now: Long = System.currentTimeMillis()) {
        val json = WidgetStore.snapshotJson(c) ?: return
        val part = part(json) ?: return
        val day = WidgetClock.now(c).day
        val list = list(json)
        val keys = list.map { it.key }.toSet()
        var s = read(c, day)
        // Something he did, or that is over: its note goes.
        val manager = NotificationManagerCompat.from(c)
        for (key in s.said) if (key !in keys || list.any { it.key == key && it.until <= now }) manager.cancel(key, ID)
        val gone = ticked(WidgetStore.pending(c))
        for (n in list) if (n.key in s.said && n.target != null && n.target in gone) manager.cancel(n.key, ID)
        s = s.copy(said = s.said.filter { it in keys }.toSet())
        for (n in due(list, now, s, part.optInt("max", 6), part.optInt("asked"), gone)) {
            val words = words(n, json, day, now)
            s = s.copy(said = s.said + n.key)
            if (words == null) continue
            show(c, n, words, WidgetModel.parse(json)?.theme ?: "vice")
            val asks = n.kind == "ask" || n.kind == "held"
            if (asks) {
                s = s.copy(asked = maxOf(s.asked, part.optInt("asked")) + 1)
                val why = n.key.substringBefore(':')
                WidgetStore.recordNote(c, "asked:$why:${n.target ?: ""}", day)
                WidgetBridgePlugin.tell()
            } else if (n.counts) s = s.copy(count = s.count + 1)
        }
        s = s.copy(known = (s.known.filter { it in keys } + list.filter { it.at > now }.map { it.key }).toSet())
        write(c, s)
        arm(c, next(list, now, s))
    }

    private fun arm(c: Context, at: Long?) {
        val alarms = c.getSystemService(AlarmManager::class.java) ?: return
        val ring = PendingIntent.getBroadcast(c, ID, Intent(c, NotesReceiver::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        when {
            at == null -> alarms.cancel(ring)
            Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms() -> alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, ring)
            else -> alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, ring)
        }
    }

    /** One channel for all of them; its old name goes with the next one shown. */
    fun channel(c: Context): NotificationManagerCompat = NotificationManagerCompat.from(c).also {
        val ch = NotificationChannel(CHANNEL, "Reminders", NotificationManager.IMPORTANCE_HIGH)
        ch.description = "What is next, when to leave, and your habits"
        it.createNotificationChannel(ch)
    }
    fun mayShow(c: Context): Boolean = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || ContextCompat.checkSelfPermission(c, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    /** Ro of his world, next to the words. */
    fun head(c: Context, theme: String) = BitmapFactory.decodeResource(c.resources, when (theme) { "skyline" -> R.drawable.head_skyline; "firstlight" -> R.drawable.head_firstlight; else -> R.drawable.head_vice })

    fun link(route: String): Uri = Uri.parse("lifetracker://${route.trimStart('/').ifEmpty { "today" }.let { if (it.startsWith("?")) "today$it" else it }}")
    private fun open(c: Context, n: Note, route: String, code: Int): PendingIntent =
        PendingIntent.getActivity(c, code, Intent(Intent.ACTION_VIEW, link(route)).setClass(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra(KEY, n.key), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    private fun show(c: Context, n: Note, w: Words, theme: String) {
        if (!mayShow(c)) return
        val code = n.key.hashCode()
        val b = NotificationCompat.Builder(c, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setLargeIcon(head(c, theme))
            .setContentTitle(w.title)
            .setContentText(w.body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(w.body))
            .setContentIntent(open(c, n, n.route, code))
            .setTimeoutAfter((n.until - System.currentTimeMillis()).coerceAtLeast(MIN))
            .setAutoCancel(true)
            // The watch says these by itself, with its own two buttons.
            .setLocalOnly(n.kind in WATCH && WatchLink.asks(c))
        n.buttons.forEachIndexed { i, x ->
            val go = if (x.route != null) open(c, n, x.route, code + 1 + i)
            else PendingIntent.getBroadcast(c, code + 1 + i, Intent(c, NoteReceiver::class.java).setAction("${n.key}#${x.act}").putExtra(KEY, n.key).putExtra(ACT, x.act).putExtra(TARGET, n.target ?: ""), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            b.addAction(NotificationCompat.Action.Builder(0, labelOf(x, w), go).build())
        }
        channel(c).notify(n.key, ID, b.build())
    }

    val WATCH = setOf("ask", "held", "leave")
    const val KEY = "note"
    const val ACT = "act"
    const val TARGET = "target"

    /** Opened from a button: the note is answered. */
    fun gone(c: Context, key: String) = NotificationManagerCompat.from(c).cancel(key, ID)

    /** An answer, from a note or the watch: the app does the rest when it hears of it, at once if it runs. */
    fun answer(c: Context, act: String, target: String) {
        if (act == "ok") return
        WidgetStore.recordNote(c, if (target.isEmpty()) act else "$act:$target", WidgetClock.now(c).day)
        WidgetBridgePlugin.tell()
        WatchLink.soon(c)
    }

    /** From the watch: it asked, or he answered there. The phone doesn't say the same thing again. */
    @Synchronized
    fun heard(c: Context, target: String, ts: Long) {
        WidgetStore.recordNote(c, target, WidgetClock.now(c).day, ts)
        if (!target.startsWith("asked:")) {
            val about = target.substringAfter(':', "")
            val day = WidgetClock.now(c).day
            val s = read(c, day)
            val same = list(WidgetStore.snapshotJson(c) ?: "").filter { it.kind in WATCH && (it.target ?: "") == about }.map { it.key }
            same.forEach { gone(c, it) }
            write(c, s.copy(said = s.said + same))
        }
        WidgetBridgePlugin.tell()
    }
}

/** The alarm. */
class NotesReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = Notes.check(context)
}

/** A button that needs no screen. */
class NoteReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        intent.getStringExtra(Notes.KEY)?.let { Notes.gone(context, it) }
        Notes.answer(context, intent.getStringExtra(Notes.ACT) ?: return, intent.getStringExtra(Notes.TARGET) ?: "")
    }
}
