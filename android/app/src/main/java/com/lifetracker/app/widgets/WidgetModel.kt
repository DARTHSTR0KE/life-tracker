package com.lifetracker.app.widgets

import com.lifetracker.app.Timed
import com.lifetracker.app.watch.Clock12
import com.lifetracker.app.watch.DayCount
import com.lifetracker.app.watch.WatchModel
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.time.temporal.ChronoUnit

/**
 * The snapshot the app writes for the home-screen widgets (built by src/rules/widgets.ts, saved
 * through WidgetBridgePlugin), and what to show from it at a given moment. Everything here is
 * plain Kotlin with org.json, no Android views, so it is unit-tested on the JVM (app/src/test).
 */
/** The light card of the page [74], the words on it, the accent, and what is still open of a dial. */
data class Palette(val card: Long, val ink: Long, val acc: Long, val rest: Long)

data class Habit(val id: String, val label: String, val text: String, val done: Boolean, val progress: Float)
/** line: before its time. From `from` on it is "Now", and until `until` "Now, 38 min left". */
data class Task(val id: String, val title: String, val line: String, val from: Long?, val until: Long?)
data class Words(val title: String, val line: String)
data class DayTasks(val day: String, val tasks: List<Task>, val empty: Words)
/** What is on instead of a task: a plan, a call, lunch, a day away. */
data class Live(val title: String, val line: String, val until: Long?, val route: String)
/** What Ro does from a moment on, "work-day". */
data class SceneMoment(val from: Long, val art: String, val live: Live?)
data class NextMoment(val from: Long, val art: String, val title: String, val line: String, val route: String)

data class Snapshot(
    val day: String,
    val theme: String,
    val palette: Palette,
    val habits: List<Habit>,
    val steps: Int,
    val stepsTarget: Int,
    val days: List<DayTasks>,
    val scene: List<SceneMoment>,
    val next: List<NextMoment>,
    /** The first day of "days together". */
    val since: String?,
    val words: Map<String, String>,
    /** Its days' numbers, "3 to do, 2 meetings". */
    val counts: List<DayCount> = emptyList(),
) {
    fun word(key: String, fallback: String = ""): String = words[key] ?: fallback
}

/** The card on the Now widget. taskId: what a tap on the tick does (null: no tick). */
data class NowView(val title: String, val line: String, val taskId: String?, val route: String)
data class PlanView(val art: String, val title: String, val line: String, val route: String)

object WidgetModel {
    const val VERSION = 3

    /** '#AARRGGBB' → ARGB long for Compose Color. */
    fun colour(hex: String?, fallback: Long): Long {
        if (hex == null) return fallback
        val h = hex.removePrefix("#")
        return when (h.length) {
            8 -> h.toLongOrNull(16) ?: fallback
            6 -> h.toLongOrNull(16)?.let { it or 0xFF000000L } ?: fallback
            else -> fallback
        }
    }

    /** Vice Nights colours, used until the app has written its first snapshot. */
    val DEFAULT_PALETTE = Palette(card = 0xFFFFF6EE, ink = 0xFF2C2140, acc = 0xFFB0264C, rest = 0x332C2140)

    private fun palette(o: JSONObject?): Palette {
        val d = DEFAULT_PALETTE
        fun c(key: String, fallback: Long) = colour(o?.text(key), fallback)
        return Palette(c("card", d.card), c("ink", d.ink), c("acc", d.acc), c("rest", d.rest))
    }

    /** A text value; null when it is missing or JSON null. */
    private fun JSONObject.text(key: String): String? = if (isNull(key)) null else optString(key)
    private inline fun <T> list(a: JSONArray?, f: (JSONObject) -> T): List<T> =
        if (a == null) emptyList() else (0 until a.length()).mapNotNull { a.optJSONObject(it)?.let(f) }

    private fun JSONObject.ms(key: String): Long? = if (isNull(key)) null else optLong(key)
    private fun words(o: JSONObject?) = Words(o?.optString("title") ?: "", o?.optString("line") ?: "")

    /** Reads a snapshot; null when there is none yet, it can't be read, or an older app wrote it. */
    fun parse(json: String?): Snapshot? {
        if (json.isNullOrBlank()) return null
        return try {
            val o = JSONObject(json)
            if (o.optInt("v") != VERSION) return null
            Snapshot(
                day = o.optString("day"),
                theme = o.optString("theme").takeIf { it in THEMES } ?: "vice",
                palette = palette(o.optJSONObject("palette")),
                habits = list(o.optJSONArray("habits")) { Habit(it.optString("id"), it.optString("label"), it.optString("text"), it.optBoolean("done"), it.optDouble("progress", 0.0).toFloat()) },
                steps = o.optInt("steps"),
                stepsTarget = o.optInt("stepsTarget", 10000),
                days = list(o.optJSONArray("days")) { d ->
                    DayTasks(
                        d.optString("day"),
                        list(d.optJSONArray("tasks")) { Task(it.optString("id"), it.optString("title"), it.optString("line"), it.ms("from"), it.ms("until")) },
                        words(d.optJSONObject("empty")),
                    )
                },
                scene = list(o.optJSONArray("scene")) { m -> SceneMoment(m.optLong("from"), m.optString("art"), m.optJSONObject("live")?.let { Live(it.optString("title"), it.optString("line"), it.ms("until"), it.optString("route")) }) },
                next = list(o.optJSONArray("next")) { NextMoment(it.optLong("from"), it.optString("art"), it.optString("title"), it.optString("line"), it.optString("route")) },
                since = o.text("since"),
                words = o.optJSONObject("words")?.let { w -> w.keys().asSequence().associateWith { w.optString(it) } } ?: emptyMap(),
                counts = WatchModel.parse(o.optJSONObject("watch")?.toString() ?: "")?.counts ?: emptyList(),
            )
        } catch (e: Exception) {
            null
        }
    }

    // ── What to show now ──────────────────────────────────────────────────────────────────────

    /** "38 min", "1 hr 10" (src/rules/deck.ts spell). */
    fun spell(min: Int): String = if (min < 60) "$min min" else if (min % 60 > 0) "${min / 60} hr ${min % 60}" else "${min / 60} hr"
    /** "Now, 38 min left", and only "Now" when nobody said until when. */
    private fun left(until: Long?, now: Long): String = if (until == null || until - now < 30_000) "Now" else "Now, ${spell(((until - now + 59_999) / 60_000).toInt())} left"

    /** No task any more, but meetings: "2 meetings". */
    private fun meetings(s: Snapshot, now: Long): String? = s.counts.lastOrNull { it.from <= now }?.takeIf { it.meetings > 0 }?.let { WatchModel.countWords(it.open, it.meetings, it.done) }

    /** What the Now widget says. Never yesterday's: the snapshot holds today and tomorrow, then says so. */
    fun nowView(s: Snapshot, today: String, nowMs: Long): NowView {
        s.scene.lastOrNull { it.from <= nowMs }?.live?.let { return NowView(it.title, if (it.until != null) left(it.until, nowMs) else it.line, null, it.route.ifEmpty { "today" }) }
        val day = s.days.firstOrNull { it.day == today } ?: return NowView(s.word("stale", "A new day"), s.word("staleLine"), null, "today")
        val t = day.tasks.firstOrNull() ?: return NowView(day.empty.title, meetings(s, nowMs) ?: day.empty.line, null, "today")
        return NowView(t.title, if (t.from != null && t.from <= nowMs) left(t.until, nowMs) else t.line, t.id, "tasks/${t.id}")
    }

    /** What Ro is doing: "work-day" (src/rules/scene.ts pictureNow). */
    fun sceneArt(s: Snapshot, nowMs: Long): String = s.scene.lastOrNull { it.from <= nowMs }?.art ?: "home-day"

    /** When a widget looks different by itself: the next moment, or every minute while something counts down. */
    fun nextChange(s: Snapshot, today: String, nowMs: Long): Long? {
        val times = (s.scene.map { it.from } + s.next.map { it.from } + s.days.flatMap { d -> d.tasks.take(1).mapNotNull { it.from } }).filter { it > nowMs }
        val until = s.scene.lastOrNull { it.from <= nowMs }?.live?.until
            ?: s.days.firstOrNull { it.day == today }?.tasks?.firstOrNull()?.takeIf { it.from != null && it.from <= nowMs }?.until
        // On the whole minute before the end, so "38 min left" is never wrong for longer than a moment.
        val minute = until?.takeIf { it > nowMs }?.let { nowMs + ((it - nowMs - 1) % 60_000) + 1 }
        return (times + listOfNotNull(minute)).minOrNull()
    }

    fun planView(s: Snapshot, today: String, nowMs: Long): PlanView {
        val m = s.next.lastOrNull { it.from <= nowMs } ?: NextMoment(0, "walk-day", "Nothing planned yet", "Add a plan", "us/plans/new")
        if (!m.title.contains(DAYS)) return PlanView(m.art, m.title, m.line, m.route.ifEmpty { "us" })
        val n = togetherDays(s.since, today) ?: return PlanView(m.art, s.word("noSinceLine", "Add a plan"), s.word("noSince", "Nothing planned yet"), "us")
        return PlanView(m.art, daysText(n), m.line, m.route)
    }
    private const val DAYS = "{days}"

    /** Days since the first one; null when it isn't known. */
    fun togetherDays(since: String?, today: String): Long? = try {
        if (since == null) null else ChronoUnit.DAYS.between(LocalDate.parse(since), LocalDate.parse(today)).takeIf { it >= 0 }
    } catch (e: Exception) {
        null
    }
    fun daysText(n: Long): String = "${grouped(n)} ${if (n == 1L) "day" else "days"}"

    val THEMES = setOf("vice", "skyline", "firstlight")
    /** The world's folder of pictures. */
    fun world(theme: String): String = when (theme) { "skyline", "firstlight" -> if (theme == "firstlight") "first-light" else theme; else -> "vice" }
    /** "work-day" of Vice Nights: "public/art/phone/vice/day/work.webp", as the app itself carries it. */
    fun still(theme: String, art: String): String = "public/art/phone/${world(theme)}/${art.substringAfterLast('-')}/${art.substringBeforeLast('-')}.webp"
    /** Its moving pictures, for the few that have some (android/app/build.gradle copies them from art/widgets). */
    fun frame(theme: String, art: String, n: Int): String = "wf_${if (theme in THEMES) theme else "vice"}_${art.replace('-', '_')}_$n"
    const val FRAMES = 8

    /** Where a picture is cut, from its top, in its own pixels (780 × 1688): his head stays above the card. */
    private val CUT = mapOf(
        "gym" to 200, "comic" to 230, "comic_2" to 230, "call" to 240, "coffee" to 240, "ferry" to 240, "ferry_2" to 240, "plan" to 240, "steps" to 240, "walk" to 240, "date" to 240,
        "mentor" to 250, "home" to 260, "pack" to 260, "friends" to 320, "rest" to 330, "car" to 430, "car_2" to 430, "sleep" to 430, "pushups" to 450,
    )
    fun cut(art: String): Int = CUT[art.substringBeforeLast('-')] ?: 290

    // ── Changes made here, before the app has opened ──────────────────────────────────────────

    /**
     * The snapshot on a new day, before the app has opened: no steps, no habits ticked. The same
     * text when it is from today.
     */
    fun rollTo(json: String, today: String): String {
        val o = try { JSONObject(json) } catch (e: Exception) { return json }
        if (today.isEmpty() || o.optString("day") >= today) return json
        o.put("day", today).put("steps", 0)
        for (h in list(o.optJSONArray("habits")) { it }) {
            h.put("done", false).put("progress", 0.0)
            if (h.optString("id") == "walk") h.put("text", "0")
        }
        return o.toString()
    }

    /**
     * The widget ticks itself straight away after a tap (the points follow when the app opens).
     * Returns the snapshot JSON with the habit done and its ring full, or the task gone, so the
     * next one takes its place.
     */
    fun markDone(json: String, kind: String, id: String, now: Long = System.currentTimeMillis()): String {
        val o = JSONObject(json)
        if (kind == "task") {
            for (day in list(o.optJSONArray("days")) { it }) day.put("tasks", withoutIds(day.optJSONArray("tasks") ?: JSONArray(), setOf(id)))
            // Its dot on the watch turns green too.
            for (day in list(o.optJSONObject("watch")?.optJSONArray("days")) { it }) for (p in list(day.optJSONArray("plans")) { it }) if (p.optString("id") == id && p.isNull("doneAt")) p.put("doneAt", now)
            // Nor is it in the evening reminder.
            for (e in list(o.optJSONArray("evening")) { it }) {
                e.put("open", withoutIds(e.optJSONArray("open") ?: JSONArray(), setOf(id)))
                val before = e.optJSONArray("before") ?: JSONArray()
                e.put("before", JSONArray((0 until before.length()).map { before.optString(it) }.filter { it != id }))
            }
            // And it is one less there.
            for (count in list(o.optJSONObject("watch")?.optJSONArray("counts")) { it }) {
                val open = count.optJSONArray("open") ?: continue
                val left = JSONArray()
                for (i in 0 until open.length()) if (open.optString(i) != id) left.put(open.optString(i))
                if (left.length() < open.length()) count.put("open", left).put("done", true)
            }
        }
        if (kind == "meeting") for (count in list(o.optJSONObject("watch")?.optJSONArray("counts")) { it }) {
            val meets = count.optJSONArray("meets") ?: continue
            count.put("meets", JSONArray((0 until meets.length()).map { meets.optString(it) }.filter { it != id }))
        }
        if (kind == "habit") {
            for (h in list(o.optJSONArray("habits")) { it }) if (h.optString("id") == id) h.put("done", true).put("progress", 1.0)
        }
        return o.toString()
    }

    /** A task an hour later, everywhere it stands with its time, until the app has moved it itself. */
    fun moveHour(json: String, id: String): String {
        val o = try { JSONObject(json) } catch (e: Exception) { return json }
        fun later(x: JSONObject, vararg keys: String) = keys.forEach { k -> if (x.optLong(k) > 0) x.put(k, x.optLong(k) + HOUR) }
        val watch = o.optJSONObject("watch")
        for (n in list(o.optJSONObject("notes")?.optJSONArray("list")) { it } + list(watch?.optJSONArray("asks")) { it }) {
            if (n.optString("kind") != "task" || n.optString("target") != id) continue
            later(n, "at", "until", "clock", "start")
            // Another time is another reminder, with the key the app gives it.
            n.put("key", keyLater(n.optString("key")))
        }
        for (d in list(watch?.optJSONArray("days")) { it }) for (p in list(d.optJSONArray("plans")) { it }) if (p.optString("id") == id) later(p, "at")
        for (d in list(o.optJSONArray("days")) { it }) for (t in list(d.optJSONArray("tasks")) { it }) if (t.optString("id") == id) {
            later(t, "from", "until")
            t.put("line", Regex("\\d+:\\d\\d [ap]m$").replace(t.optString("line")) { Clock12.at(t.optLong("from"), INDIA) })
        }
        return o.toString()
    }
    private const val HOUR = 3_600_000L
    private val INDIA = java.time.ZoneId.of("Asia/Kolkata")
    /** "task:<id>:2026-12-17:15:00:now", an hour later (taskNotes in src/rules/notes.ts). */
    private fun keyLater(key: String): String {
        val (head, day, time, end) = Regex("(.+):(\\d{4}-\\d\\d-\\d\\d):(\\d\\d:\\d\\d)(:now)?").matchEntire(key)?.destructured ?: return key
        val at = java.time.LocalDateTime.parse("${day}T$time").plusHours(1)
        return "$head:${at.toLocalDate()}:${at.toLocalTime()}$end"
    }

    /**
     * The snapshot without calendar events that were moved or deleted while the app was closed.
     * `keys`: what is in the calendar now ("event@begin", PhoneCalendars.keys). What was shown
     * before the event goes on instead.
     */
    fun withoutGone(json: String, keys: Set<String>): String {
        val o = try { JSONObject(json) } catch (e: Exception) { return json }
        var before = JSONObject().put("art", "home-day")
        var changed = false
        for (m in list(o.optJSONArray("scene")) { it }) {
            val event = m.text("event")
            if (event == null) before = m
            else if (event !in keys) {
                m.remove("event")
                m.remove("live")
                m.put("art", before.optString("art"))
                before.optJSONObject("live")?.let { m.put("live", it) }
                changed = true
            }
        }
        return if (changed) o.toString() else json
    }

    /** From when to when the watch part knows the plans. */
    fun watchSpan(json: String): Pair<Long, Long>? = try {
        val days = list(JSONObject(json).optJSONObject("watch")?.optJSONArray("days")) { it }
        if (days.isEmpty()) null else days.minOf { it.optLong("from") } to days.maxOf { it.optLong("to") }
    } catch (e: Exception) {
        null
    }

    /**
     * The calendar's events on the watch as they are now, the way src/rules/watch.ts puts them there:
     * the ones that are a plan or task in the app stay out, and hidden titles stay hidden.
     */
    fun withEvents(json: String, events: List<Timed>): String {
        val o = try { JSONObject(json) } catch (e: Exception) { return json }
        // A snapshot from an older app doesn't say which to leave out.
        val calendar = o.optJSONObject("calendar") ?: return json
        val skip = calendar.optJSONArray("skip")?.let { a -> (0 until a.length()).map { a.optString(it) } }?.toSet() ?: emptySet()
        val skipped = skip.map { it.substringBefore('@') }.toSet()
        val busy = calendar.text("busy")
        val shown = events.filter { "${it.event}@${it.begin}" !in skip && (it.repeats || it.event !in skipped) }.distinctBy { Triple(it.title, it.begin, it.end) }
        for (day in list(o.optJSONObject("watch")?.optJSONArray("days")) { it }) {
            val plans = list(day.optJSONArray("plans")) { it }.filter { !it.optString("id").startsWith("cal:") } +
                shown.filter { it.begin >= day.optLong("from") && it.begin < day.optLong("to") }.map {
                    JSONObject().put("id", "cal:${it.event}@${it.begin}").put("title", busy ?: it.title.ifEmpty { "Busy" }.take(200)).put("at", it.begin).put("doneAt", maxOf(it.begin, it.end)).put("until", JSONObject.NULL).put("route", "today")
                }
            day.put("plans", JSONArray(plans.sortedBy { it.optLong("at") }))
        }
        return o.toString()
    }

    /** A tap waiting for the app (src/data/widgetActions.ts reads these). */
    fun action(id: String, type: String, target: String, day: String, ts: Long): JSONObject =
        JSONObject().put("id", id).put("type", type).put("target", target).put("day", day).put("ts", ts)

    /** The queue without the given ids. */
    fun withoutIds(queue: JSONArray, ids: Set<String>): JSONArray {
        val out = JSONArray()
        for (i in 0 until queue.length()) {
            val x = queue.optJSONObject(i) ?: continue
            if (x.optString("id") !in ids) out.put(x)
        }
        return out
    }

    /**
     * A steps reading the background job took while the app was closed, put into the widget
     * snapshot: only for the snapshot's own day, and never lower than what it already shows.
     * The points follow when the app next opens and reads steps itself.
     */
    fun withSteps(json: String, steps: Long, readingDay: String): String {
        val o = try { JSONObject(json) } catch (e: Exception) { return json }
        if (o.optString("day") != readingDay || steps <= o.optInt("steps")) return json
        val n = steps.coerceAtMost(Int.MAX_VALUE.toLong()).toInt()
        val target = o.optInt("stepsTarget", 10000).coerceAtLeast(1)
        o.put("steps", n)
        for (h in list(o.optJSONArray("habits")) { it }) {
            if (h.optString("id") != "walk") continue
            h.put("text", shortSteps(n))
            if (h.optBoolean("done")) continue
            h.put("progress", (n.toDouble() / target).coerceAtMost(1.0)).put("done", n >= target)
        }
        return o.toString()
    }

    /** "2k", "6.2k" (src/rules/widgets.ts shortSteps). */
    fun shortSteps(n: Int): String = if (n >= 1000) "${n / 1000}${if (n % 1000 / 100 > 0) ".${n % 1000 / 100}" else ""}k" else "$n"

    /** 12,345 the Indian way for numbers this size (1,23,456 above a lakh). */
    fun grouped(n: Long): String = java.text.NumberFormat.getIntegerInstance(java.util.Locale("en", "IN")).format(n)

    data class StepSource(val app: String, val records: Int, val lastEnd: Long)

    /** Step records (app, end time) → one line per app: how many, and when the newest ended. Most records first. */
    fun summariseSources(records: List<Pair<String, Long>>): List<StepSource> =
        records.groupBy({ it.first }, { it.second })
            .map { (app, ends) -> StepSource(app, ends.size, ends.max()) }
            .sortedWith(compareByDescending<StepSource> { it.records }.thenBy { it.app })
}
