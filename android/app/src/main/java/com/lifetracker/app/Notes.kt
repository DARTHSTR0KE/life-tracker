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
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Shader
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.lifetracker.app.live.Live
import com.lifetracker.app.watch.Clock12
import com.lifetracker.app.watch.RemoteModel
import com.lifetracker.app.watch.WatchLink
import com.lifetracker.app.watch.WatchModel
import com.lifetracker.app.watch.WatchSaid
import com.lifetracker.app.widgets.WidgetBridgePlugin
import com.lifetracker.app.widgets.WidgetClock
import com.lifetracker.app.widgets.WidgetModel
import com.lifetracker.app.widgets.WidgetStore
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.joinAll
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.ConcurrentHashMap
import kotlin.math.ceil
import kotlin.math.roundToInt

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
    /** A task made for a time that has just passed rings at once. */
    private const val JUST_PASSED = 5 * MIN
    /** src/rules/notes.ts NOTES.habits. */
    private const val HABITS = 45
    /** So many letters fit on the one line of a closed notification. */
    private const val ROOM = 38
    private const val PREFS = "lt-notes"
    const val ID = 2131
    const val CHANNEL = "life-tracker"

    data class Button(val act: String, val label: String, val route: String?)
    data class HabitLeft(val id: String, val label: String, val min: Int)
    data class Note(
        val key: String, val kind: String, val at: Long, val until: Long, val title: String, val body: String, val route: String,
        val buttons: List<Button>, val target: String?, val counts: Boolean, val goal: Int, val clock: Long, val habits: List<HabitLeft>,
        /** Notes with the same one are one notification. */
        val tag: String = key,
        /** The small round picture: "call-day". */
        val pic: String? = null,
        /** When the day closes, for the habits. */
        val closes: Long = 0,
        /** task, meeting: what it is called. */
        val name: String = "",
        /** Said only when the watch can't. */
        val only: Boolean = false,
        /** ask, held: which of the mentor's lines it is. */
        val nr: Int = -1,
    )
    /** start: the habits its button starts. */
    data class Words(val title: String, val body: String, val start: List<String> = emptyList())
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
            o.text("tag") ?: o.optString("key"), o.text("pic"), o.optLong("closes"), o.optString("name"), o.text("only") != null, o.optInt("nr", -1),
        )
    }

    private val ONES = listOf("No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten")
    private val TEENS = listOf("Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen")
    private val TENS = listOf("Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety")
    /** "Four", "Twelve", "Forty-two" (`spelled` in src/rules/words.ts). */
    fun spelled(n: Int): String = when {
        n in 0..10 -> ONES[n]
        n in 11..19 -> TEENS[n - 11]
        n in 20..99 -> TENS[n / 10 - 2] + if (n % 10 > 0) "-${ONES[n % 10].lowercase()}" else ""
        else -> "$n"
    }
    private fun minutes(n: Int) = "$n minute${if (n == 1) "" else "s"}"

    /** What still fits in `room` minutes: the shortest first, never more than two (habitsThatFit in src/rules/notes.ts). */
    fun habitsThatFit(open: List<HabitLeft>, room: Int): List<HabitLeft> {
        val out = mutableListOf<HabitLeft>()
        var left = minOf(room, HABITS)
        for (h in open.sortedBy { it.min }) {
            if (out.size == 2 || h.min > left) break
            out += h
            left -= h.min
        }
        return out
    }
    /** The same as habitWords in src/rules/notes.ts (both are tested with notes.json). */
    fun habitWords(open: List<HabitLeft>, room: Int): Words? {
        val now = habitsThatFit(open, room)
        if (now.isEmpty()) return null
        val all = now.size == open.size
        val one = now.size == 1
        val min = now.sumOf { it.min }
        val names = now.mapIndexed { i, h -> if (i > 0) h.label.lowercase() else h.label }.joinToString(" and ")
        return Words(
            "${if (one) "One habit" else "Two habits"} ${if (all) "left" else "still fit${if (one) "s" else ""}"}",
            "$names. ${spelled(min)} minute${if (min == 1) "" else "s"}${if (one) "" else " for both"}.${if (all) "" else " The rest can wait until tomorrow."}",
            now.map { it.id },
        )
    }
    /** habitPicture in src/rules/notePicture.ts. */
    fun habitPicture(id: String?): String = when (id) { "read" -> "read"; "pushups" -> "pushups"; "walk" -> "steps"; else -> "home" }
    /** Its round picture now: for the habits the one that is offered first. */
    fun picture(n: Note, w: Words): String? = if (n.kind == "habits") habitPicture(w.start.firstOrNull()) + if (n.pic?.endsWith("-day") == true) "-day" else "-night" else n.pic
    /** The start of the words that a closed notification has room for: whole sentences, at least one. */
    fun first(body: String): String {
        val line = body.substringBefore('\n').replace(Regex("(walk does it), with time.*"), "$1.")
        val parts = line.split(Regex("(?<=[.!?]) "))
        var out = parts.first()
        for (p in parts.drop(1)) { if (out.length + 1 + p.length > ROOM) break; out += " $p" }
        return out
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
            return habitWords(n.habits.filter { it.id !in done }, ((n.closes - now) / MIN.toDouble()).roundToInt())
        }
        if ("{left}" in n.title) {
            val left = ((n.clock - now + MIN / 2) / MIN).toInt()
            return if (left < 1) null else Words(n.title.replace("{left}", minutes(left)), n.body)
        }
        return Words(n.title, n.body)
    }
    /** Two habits to start or one, and only the ones it names. */
    fun buttonOf(b: Button, w: Words): Button = if (w.start.isEmpty() || b.route == null) b else b.copy(label = if (w.start.size == 2) "Start both" else "Start", route = "/?habits=${w.start.joinToString(",")}")

    /** Tasks ticked on a widget or answered "Done" while the app was closed. */
    fun ticked(queue: JSONArray): Set<String> = objects(queue).mapNotNull {
        when (it.optString("type")) {
            "task_done" -> it.optString("target")
            // On his way, or in the meeting already: nothing more about it either.
            "note" -> it.optString("target").let { t -> GONE.firstOrNull(t::startsWith)?.let(t::removePrefix) ?: WatchSaid.done(t) }
            else -> null
        }
    }.toSet()

    private val GONE = listOf("done:", "left:", "there:")

    /** Which ones to say now: each once, at its time, known before, and no more of his own than he wants. still: a film runs, or he sleeps; only what he has to leave for is said then. */
    fun due(list: List<Note>, now: Long, s: State, max: Int, asked: Int, gone: Set<String>, still: Boolean = false): List<Note> {
        var count = s.count + maxOf(asked, s.asked)
        return list.filter { n ->
            if (still && n.kind != "leave") return@filter false
            val time = n.at <= now && now < minOf(n.until, n.at + LATE)
            val justMade = n.kind == "task" && n.clock in 1..n.at && now - n.at <= JUST_PASSED
            if (!time || n.key in s.said || (n.key !in s.known && !justMade) || (n.target != null && n.target in gone)) return@filter false
            if (n.counts) { if (count >= max) return@filter false else count++ }
            true
        }
    }
    /** Tasks with the same minute are one notification: its key is the first one's, and it names them all. */
    fun together(due: List<Note>): List<List<Note>> = due.groupBy { if (it.kind == "task") "task:${it.at / MIN}" else it.key }.values.toList()
    fun joined(all: List<Note>, now: Long): Pair<Note, Words> {
        val a = all.first()
        val names = WatchModel.names(all.map { it.name })
        val left = ((a.clock - now + MIN / 2) / MIN).toInt()
        val since = if (a.at > a.clock) "from ${Clock12.at(a.clock)}" else "now"
        val note = a.copy(tag = "tasks:${a.at / MIN}", title = names, route = "/", target = null, pic = a.pic, buttons = listOf(Button("open", "Open the day", "/day"), Button("ok", "Got it", null)))
        return note to Words(if (left > 0) "$names in ${minutes(left)}" else "$names, $since", "${spelled(all.size)} things at ${Clock12.at(a.clock)}.".takeIf { all.all { x -> x.clock == a.clock } } ?: "${spelled(all.size)} things.")
    }
    /** The notifications to take away: what is over or gone, unless another note took the place of it. */
    fun over(list: List<Note>, now: Long, said: Set<String>, gone: Set<String>, tags: Map<String, String>): Set<String> {
        val live = list.filter { it.key in said && it.until > now && (it.target == null || it.target !in gone) }.map { tags[it.key] ?: it.tag }.toSet()
        return said.map { tags[it] ?: it }.toSet() - live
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
    fun check(c: Context, now: Long = System.currentTimeMillis()): Job {
        ClockCard.check(c, now)
        val json = WidgetStore.snapshotJson(c) ?: return DONE
        val part = part(json) ?: return DONE
        val day = WidgetClock.now(c).day
        val list = list(json)
        val keys = list.map { it.key }.toSet()
        var s = read(c, day)
        // Something he did, or that is over: its note goes.
        val manager = NotificationManagerCompat.from(c)
        val gone = ticked(WidgetStore.pending(c))
        val tags = list.associate { it.key to it.tag } + tagsOf(c)
        over(list, now, s.said, gone, tags).forEach { manager.cancel(it, ID) }
        s = s.copy(said = s.said.filter { it in keys }.toSet())
        val onWatch = asksOf(json).associate { it.optString("key") to it.optString("kind") }
        val still = stillOf(c)?.until?.takeIf { it > now }
        // One that was still waiting for the watch when Android stopped the app.
        val jobs = waits(c).filter { it.until + SPARE < now && !it.here }.map { w -> scope.launch { settle(c, w.keys, WatchModel.NO_WORD) } }.toMutableList()
        val shown = mutableMapOf<String, String>()
        for (all in together(due(list, now, s, part.optInt("max", 6), part.optInt("asked"), gone, still != null))) {
            s = s.copy(said = s.said + all.map { it.key })
            val (n, words) = say(all, json, day, now) ?: continue
            val key = all.first().key
            val watch = key in onWatch && (WatchLink.reports(c) || onWatch[key] == "task" && WatchLink.tasks(c))
            if (n.only && !(watch && WatchLink.reports(c))) continue
            all.forEach { shown[it.key] = n.tag }
            // One buzz, not two: the watch first, and the phone when it says that it couldn't, or says nothing.
            if (watch) jobs += expect(c, all.map { it.key }, now)
            else { show(c, n, words, theme(json)); s = asked(c, n, s, part.optInt("asked"), day) }
        }
        s = s.copy(known = (s.known.filter { it in keys } + list.filter { it.at > now }.map { it.key }).toSet())
        write(c, s)
        keepTags(c, (tags + shown).filterKeys { it in s.said })
        arm(c, listOfNotNull(next(list, now, s), still, waits(c).minOfOrNull { it.until + SPARE + 1_000 }).minOrNull())
        return if (jobs.isEmpty()) DONE else scope.launch { jobs.joinAll() }
    }
    /** What to show for one, or for the tasks of one minute; null: nothing to say any more. */
    private fun say(all: List<Note>, json: String, day: String, now: Long): Pair<Note, Words>? = if (all.size > 1) joined(all, now) else words(all.first(), json, day, now)?.let { all.first() to it }
    /** It is on the phone's screen: a question counts, on all devices. */
    private fun asked(c: Context, n: Note, s: State, had: Int, day: String): State {
        if (n.kind != "ask" && n.kind != "held") return if (n.counts) s.copy(count = s.count + 1) else s
        WidgetStore.recordNote(c, "asked:${n.key.substringBefore(':')}:${n.target ?: ""}${if (n.nr >= 0) ":${n.nr}" else ""}", day)
        WidgetBridgePlugin.tell()
        Live.soon(c)
        return if (n.counts) s.copy(asked = maxOf(s.asked, had) + 1) else s
    }
    private fun theme(json: String) = WidgetModel.parse(json)?.theme ?: "vice"
    private fun asksOf(json: String): List<JSONObject> = objects(JSONObject(json).optJSONObject("watch")?.optJSONArray("asks"))
    private fun stillOf(c: Context): WatchSaid.Still? = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).let { p -> p.getString("still", null)?.let { WatchSaid.Still(it, p.getLong("stillUntil", 0)) } }
    private fun keepStill(c: Context, s: WatchSaid.Still?) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("still", s?.run).putLong("stillUntil", s?.until ?: 0).apply()
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val DONE: Job = Job().apply { complete() }

    /** key → tag of what was said, for when the app has forgotten the note itself. */
    private fun tagsOf(c: Context): Map<String, String> = (c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("tags", "") ?: "").split('\n').filter { '\t' in it }.associate { it.substringBefore('\t') to it.substringAfter('\t') }
    private fun keepTags(c: Context, tags: Map<String, String>) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("tags", tags.entries.joinToString("\n") { "${it.key}\t${it.value}" }).apply()

    // ── One buzz, not two ─────────────────────────────────────────────────────────────────────

    /** Android stopped the app while it waited: so much later than the watch had time for, the phone says it itself. */
    private const val SPARE = 10_000L
    /** From the watch: "" when it buzzed, else why not. */
    private val heard = ConcurrentHashMap<String, CompletableDeferred<String>>()
    private fun word(key: String) = heard.getOrPut(key) { CompletableDeferred() }
    private val here: MutableSet<String> = ConcurrentHashMap.newKeySet()
    /** Notes that wait for the watch, kept through a restart. here: this very process waits. */
    private data class Wait(val keys: List<String>, val until: Long, val here: Boolean)
    private const val SEP = "\u001f"
    private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    private fun lines(c: Context, key: String) = (prefs(c).getString(key, "") ?: "").split('\n').filter { it.isNotEmpty() }
    private fun waits(c: Context): List<Wait> = lines(c, "waits").mapNotNull { l -> l.substringBefore('\t').toLongOrNull()?.let { at -> l.substringAfter('\t').split(SEP).let { Wait(it, at, it.first() in here) } } }
    private fun keepWaits(c: Context, all: List<Wait>) = prefs(c).edit().putString("waits", all.joinToString("\n") { "${it.until}\t${it.keys.joinToString(SEP)}" }).commit()

    /** Waits until the watch has said how it went, 20 seconds at most; without a watch near nobody waits. */
    private fun expect(c: Context, keys: List<String>, now: Long): Job {
        here += keys.first()
        keepWaits(c, waits(c).filter { it.keys.first() != keys.first() } + Wait(keys, now + WatchModel.WAIT, true))
        return scope.launch {
            val word = word(keys.first())
            val why = if (!word.isCompleted && !WatchLink.near(c)) WatchModel.FAR else withTimeoutOrNull(WatchModel.WAIT) { word.await() } ?: WatchModel.NO_WORD
            settle(c, keys, why.ifEmpty { null })
        }
    }
    /** It is known now. why: null when the watch buzzed; then the phone shows it without a sound, or not at all. */
    @Synchronized
    private fun settle(c: Context, keys: List<String>, why: String?) {
        val now = System.currentTimeMillis()
        val wait = waits(c)
        here -= keys.first()
        if (wait.none { it.keys.first() == keys.first() }) return
        keepWaits(c, wait.filter { it.keys.first() != keys.first() })
        val json = WidgetStore.snapshotJson(c) ?: return
        val gone = ticked(WidgetStore.pending(c))
        val all = list(json).filter { it.key in keys && it.until > now && (it.target == null || it.target !in gone) }
        if (all.isEmpty()) return
        val day = WidgetClock.now(c).day
        val (n, words) = say(all, json, day, now) ?: return
        note(c, all.first().key, all.first().at, nameOf(all), why, phone = why != null || !n.only)
        if (why == null && n.only) return
        show(c, n, words, theme(json), quiet = why == null, why = why)
        if (why == null) return
        write(c, asked(c, n, read(c, day), part(json)?.optInt("asked") ?: 0, day).let { s ->
            // The same question for "only if the other two are away" has been asked now.
            s.copy(said = s.said + list(json).filter { it.tag == n.tag && it.kind == n.kind && n.only && !it.only && n.kind != "leave" }.map { it.key })
        })
        prefs(c).edit().putString("rung", (lines(c, "rung") + keys).takeLast(20).joinToString("\n")).apply()
        WatchLink.soon(c)
    }
    /** What the phone rang for because the watch couldn't: when the watch is back it doesn't buzz for it again. */
    fun rungHere(c: Context): List<String> = lines(c, "rung")
    private fun report(c: Context, r: WatchModel.Report, ts: Long) {
        if (r.key.startsWith("${WatchModel.TEST}:")) return WatchLink.tested(r)
        word(r.key).complete(r.why ?: "")
        val wait = waits(c).firstOrNull { r.key == it.keys.first() }
        if (wait != null) { if (!wait.here) settle(c, wait.keys, r.why); return }
        val json = WidgetStore.snapshotJson(c) ?: return
        val named = list(json).firstOrNull { it.key == r.key }?.let { nameOf(listOf(it)) } ?: asksOf(json).firstOrNull { it.optString("key") == r.key }?.optString("line") ?: return
        note(c, r.key, ts, named, r.why, phone = false)
    }
    /** "Buzz my watch now": why not, or null. When the watch can't, the phone rings, as for a real one. */
    suspend fun test(c: Context, both: Boolean = false): String? {
        val now = System.currentTimeMillis()
        val r = if (WatchLink.near(c)) WatchLink.test(c) else WatchModel.Report("", WatchModel.FAR)
        val why = if (r == null) WatchModel.NO_WORD else r.why
        note(c, "test", now, "A test", why, phone = why != null)
        if (why != null || both) show(c, Note("test", "test", now, now + 5 * MIN, "", "", "/me/settings/watch", listOf(Button("ok", "Got it", null)), null, false, 0, 0, emptyList()), Words("Only a test", "Your phone can ring."), theme(WidgetStore.snapshotJson(c) ?: "{}"), why = why)
        return why
    }

    // ── The last five, for Settings, Watch ────────────────────────────────────────────────────

    private const val LAST = 5
    private fun nameOf(all: List<Note>): String = if (all.size > 1) WatchModel.names(all.map { it.name }) else all.first().let { it.name.ifEmpty { it.title.replace(" in {left}", "") } }
    fun log(c: Context): JSONArray = try { JSONArray(prefs(c).getString("log", "[]")) } catch (e: Exception) { JSONArray() }
    /** Kept on this phone only. phone: it rang here, or stands here. */
    @Synchronized
    private fun note(c: Context, key: String, at: Long, name: String, why: String?, phone: Boolean) {
        val one = JSONObject().put("key", key).put("at", at).put("name", name).put("why", why ?: JSONObject.NULL).put("phone", why != null && phone)
        prefs(c).edit().putString("log", JSONArray((listOf(one) + objects(log(c)).filter { it.optString("key") != key || key == "test" }).sortedByDescending { it.optLong("at") }.take(LAST)).toString()).apply()
    }

    /** Why the phone rings and not the watch: its second line. The same words are in src/content/watchWords.ts. */
    fun because(why: String): String = when (why) {
        WatchModel.OFF -> "Your watch may not show notifications."
        WatchModel.CHARGING -> "Your watch is charging."
        WatchModel.BEDTIME -> "Your watch is in Bedtime mode."
        WatchModel.THEATRE -> "Your watch is in Theatre mode."
        WatchModel.DND -> "Your watch is on Do not disturb."
        WatchModel.FAR -> "Your watch is out of reach."
        else -> "Your watch didn’t answer."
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

    /** The small round picture of what it is about, from the app's own files; null: none. */
    fun round(c: Context, theme: String, pic: String?): Bitmap? = if (pic == null) null else try {
        c.assets.open("public/art/round/${if (theme in WidgetModel.THEMES) theme else "vice"}-$pic.webp").use { BitmapFactory.decodeStream(it) }?.let(::cut)
    } catch (e: Exception) {
        null
    }
    /** Cut round, with clear corners. */
    private fun cut(b: Bitmap): Bitmap = Bitmap.createBitmap(b.width, b.height, Bitmap.Config.ARGB_8888).also {
        val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { shader = BitmapShader(b, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP) }
        Canvas(it).drawCircle(b.width / 2f, b.height / 2f, minOf(b.width, b.height) / 2f, paint)
    }

    fun link(route: String): Uri = Uri.parse("lifetracker://${route.trimStart('/').ifEmpty { "today" }.let { if (it.startsWith("?")) "today$it" else it }}")
    private fun open(c: Context, n: Note, route: String, code: Int): PendingIntent =
        PendingIntent.getActivity(c, code, Intent(Intent.ACTION_VIEW, link(route)).setClass(c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra(KEY, n.tag), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    private fun show(c: Context, n: Note, w: Words, theme: String, quiet: Boolean = false, why: String? = null) {
        if (!mayShow(c)) return
        val code = n.tag.hashCode()
        val b = NotificationCompat.Builder(c, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_notify)
            .setLargeIcon(round(c, theme, picture(n, w)))
            .setContentTitle(w.title)
            .setContentText(if (why == null) first(w.body) else because(why))
            .setStyle(NotificationCompat.BigTextStyle().bigText(if (why == null) w.body else "${w.body}\n${because(why)}"))
            .setContentIntent(open(c, n, n.route, code))
            .setTimeoutAfter((n.until - System.currentTimeMillis()).coerceAtLeast(MIN))
            .setAutoCancel(true)
            // The watch says these by itself, with its own two buttons.
            .setLocalOnly(when (n.kind) { "task" -> WatchLink.tasks(c); "meeting", "test" -> WatchLink.reports(c); else -> n.kind in WATCH && WatchLink.asks(c) })
            .setSilent(quiet)
        n.buttons.map { buttonOf(it, w) }.forEachIndexed { i, x ->
            val go = if (x.route != null) open(c, n, x.route, code + 1 + i)
            else PendingIntent.getBroadcast(c, code + 1 + i, Intent(c, NoteReceiver::class.java).setAction("${n.tag}#${x.act}").putExtra(KEY, n.tag).putExtra(ACT, x.act).putExtra(TARGET, n.target ?: ""), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            b.addAction(NotificationCompat.Action.Builder(0, x.label, go).build())
        }
        channel(c).notify(n.tag, ID, b.build())
    }

    val WATCH = setOf("ask", "held", "leave", "task", "meeting")
    /** The tag of the notification. */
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
        // An hour later is a new alarm.
        check(c)
        Live.soon(c)
    }

    /** From the watch: it asked, or he answered there. The phone doesn't say the same thing again. */
    @Synchronized
    fun heard(c: Context, target: String, ts: Long) {
        WatchModel.parseReport(target)?.let { return report(c, it, ts) }
        // "Got it" is only seen: nothing for the app to do.
        if (!target.startsWith("ok:")) WidgetStore.recordNote(c, target, WidgetClock.now(c).day, ts)
        val wake = { WatchModel.parse(WidgetStore.snapshotJson(c)?.let { JSONObject(it).optJSONObject("watch")?.toString() })?.remote?.let { RemoteModel.night(it, ts)?.to } }
        keepStill(c, WatchSaid.still(stillOf(c), target, ts, if ("\"night\"" in target) wake() else null))
        if (!target.startsWith("asked:")) {
            val about = WatchSaid.about(target)
            val day = WidgetClock.now(c).day
            val s = read(c, day)
            val same = if (about.isEmpty() && target.startsWith("r:")) emptyList() else list(WidgetStore.snapshotJson(c) ?: "").filter { it.kind in WATCH && (it.target ?: "") == about }
            same.forEach { gone(c, it.tag) }
            // Moved by an hour it rings again, at the new time.
            if (!target.startsWith("hour:")) write(c, s.copy(said = s.said + same.map { it.key }))
            check(c)
        }
        WidgetBridgePlugin.tell()
        Live.soon(c)
    }
}

/** The alarm. */
class NotesReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val pending = goAsync()
        Notes.check(context.applicationContext).invokeOnCompletion { pending.finish() }
    }
}

/** A button that needs no screen. */
class NoteReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        intent.getStringExtra(Notes.KEY)?.let { Notes.gone(context, it) }
        Notes.answer(context, intent.getStringExtra(Notes.ACT) ?: return, intent.getStringExtra(Notes.TARGET) ?: "")
    }
}
