package com.lifetracker.app.widgets

import com.lifetracker.app.Timed
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.time.temporal.ChronoUnit

/**
 * The snapshot the app writes for the home-screen widgets (built by src/rules/widgets.ts, saved
 * through WidgetBridgePlugin), and what to show from it at a given moment. Everything here is
 * plain Kotlin with org.json, no Android views, so it is unit-tested on the JVM (app/src/test).
 */
data class Palette(
    val bg: Long, val card: Long, val card2: Long, val text: Long, val muted: Long,
    val accent: Long, val ink: Long, val points: Long, val done: Long,
)

data class Habit(val id: String, val label: String, val text: String, val done: Boolean, val progress: Float)
data class Task(val id: String, val title: String, val line: String, val until: Long?)
data class Words(val title: String, val line: String)
data class DayTasks(val day: String, val tasks: List<Task>, val empty: Words)
/** A book or game: its status line and its cover's local file (null: the drawn cover `look`). */
data class Media(val title: String, val line: String, val progress: Float, val look: Int, val cover: String?, val coverUrl: String?)
/** What Ro does from a moment on; `live`: a date day or a film going on. */
data class SceneMoment(val from: Long, val art: String, val live: Words?, val route: String)
data class DateMoment(val from: Long, val art: String, val title: String, val line: String, val route: String, val ask: Boolean)

data class Snapshot(
    val day: String,
    val theme: String,
    val palette: Palette,
    val habits: List<Habit>,
    val steps: Int,
    val stepsTarget: Int,
    val days: List<DayTasks>,
    val book: Media?,
    val game: Media?,
    val scene: List<SceneMoment>,
    val date: List<DateMoment>,
    /** The first day of "days together". */
    val since: String?,
    val words: Map<String, String>,
) {
    fun word(key: String, fallback: String = ""): String = words[key] ?: fallback
}

/** The task part of the Today widget. taskId: what a tap on the box ticks (null: no box). */
data class NowView(val title: String, val line: String, val taskId: String?, val route: String)
/** The Date day widget. bubble: what Ar asks, when she leans in. */
data class DateView(val art: String, val title: String, val line: String, val route: String, val bubble: String?)

/** Pictures come in three shapes (src/scenes/widgetArt.ts). */
enum class Form(val id: String) { WIDE("wide"), BIG("big"), SMALL("small") }

object WidgetModel {
    const val VERSION = 2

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
    val DEFAULT_PALETTE = Palette(
        bg = 0xFF150F2B, card = 0xFF231B45, card2 = 0xFF352A62, text = 0xFFFFF4E6, muted = 0xFFC6BCE3,
        accent = 0xFFFF6AA2, ink = 0xFF22002B, points = 0xFFFFB14E, done = 0xFF5BE3B4,
    )

    private fun palette(o: JSONObject?): Palette {
        val d = DEFAULT_PALETTE
        fun c(key: String, fallback: Long) = colour(o?.text(key), fallback)
        return Palette(
            bg = c("bg", d.bg), card = c("card", d.card), card2 = c("card2", d.card2), text = c("text", d.text), muted = c("muted", d.muted),
            accent = c("accent", d.accent), ink = c("ink", d.ink), points = c("points", d.points), done = c("done", d.done),
        )
    }

    /** A text value; null when it is missing or JSON null. */
    private fun JSONObject.text(key: String): String? = if (isNull(key)) null else optString(key)
    private inline fun <T> list(a: JSONArray?, f: (JSONObject) -> T): List<T> =
        if (a == null) emptyList() else (0 until a.length()).mapNotNull { a.optJSONObject(it)?.let(f) }

    private fun media(o: JSONObject?) = o?.let {
        Media(
            it.optString("title"), it.optString("line"), it.optDouble("progress", 0.0).toFloat(), it.optInt("look").coerceIn(0, 5),
            cover = it.text("cover")?.takeIf { c -> safeCoverName(c) },
            coverUrl = it.text("coverUrl")?.takeIf { u -> u.startsWith("https://") },
        )
    }

    /** Cover files live in the app's own folder; only plain names like cover-1a2b3c.png are used. */
    fun safeCoverName(name: String?): Boolean = name != null && Regex("^cover-[a-z0-9]{1,32}\\.png$").matches(name)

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
                        list(d.optJSONArray("tasks")) { Task(it.optString("id"), it.optString("title"), it.optString("line"), if (it.isNull("until")) null else it.optLong("until")) },
                        words(d.optJSONObject("empty")),
                    )
                },
                book = media(o.optJSONObject("book")),
                game = media(o.optJSONObject("game")),
                scene = list(o.optJSONArray("scene")) { m -> SceneMoment(m.optLong("from"), m.optString("art"), m.optJSONObject("live")?.let { words(it) }, m.optJSONObject("live")?.optString("route") ?: "") },
                date = list(o.optJSONArray("date")) { DateMoment(it.optLong("from"), it.optString("art"), it.optString("title"), it.optString("line"), it.optString("route"), it.optBoolean("ask")) },
                since = o.text("since"),
                words = o.optJSONObject("words")?.let { w -> w.keys().asSequence().associateWith { w.optString(it) } } ?: emptyMap(),
            )
        } catch (e: Exception) {
            null
        }
    }

    // ── What to show now ──────────────────────────────────────────────────────────────────────

    /** The task to show. Never yesterday's: the snapshot holds today and tomorrow, then says so. */
    fun nowView(s: Snapshot, today: String, nowMs: Long): NowView {
        val live = s.scene.lastOrNull { it.from <= nowMs }
        live?.live?.let { return NowView(it.title, it.line, null, live.route.ifEmpty { "today" }) }
        val day = s.days.firstOrNull { it.day == today } ?: return NowView(s.word("stale", "A new day"), s.word("staleLine"), null, "today")
        val t = day.tasks.firstOrNull() ?: return NowView(day.empty.title, day.empty.line, null, "today")
        val line = if (t.until != null && nowMs >= t.until) s.word("now", "Now") else t.line
        return NowView(t.title, line, t.id, "tasks?task=${t.id}")
    }

    /** What Ro is doing (street, work, read, game, sleep, booked, date, movie, apart). */
    fun sceneArt(s: Snapshot, nowMs: Long): String = s.scene.lastOrNull { it.from <= nowMs }?.art ?: "street"

    /** A widget is drawn again about every 15 minutes; this counts those. */
    fun slot(nowMs: Long): Long = nowMs / (15 * 60_000L)

    /** Ar asks about one refresh in six, in the daytime. */
    fun asks(nowMs: Long, hour: Int): Boolean = hour in 9..18 && slot(nowMs) % 6 == 2L

    fun dateView(s: Snapshot, today: String, nowMs: Long, hour: Int): DateView {
        val m = s.date.lastOrNull { it.from <= nowMs } ?: DateMoment(0, "street", DAYS, "together", "us", true)
        val n = togetherDays(s.since, today)
        val fill = m.title.contains(DAYS)
        val title = if (!fill) m.title else if (n == null) s.word("noSince", "The two of you") else daysText(n)
        val line = if (fill && n == null) s.word("noSinceLine") else m.line
        if (m.ask && asks(nowMs, hour)) return DateView("visit", title, line, "us/days?add=date", s.word("ask", "Free on Sunday?"))
        return DateView(m.art, title, line, m.route.ifEmpty { "us" }, null)
    }
    private const val DAYS = "{days}"

    /** The picture of what is next for the two of you, without Ar's question. */
    fun dateArt(s: Snapshot, nowMs: Long): String = s.date.lastOrNull { it.from <= nowMs }?.art ?: "street"

    /** Days since the first one; null when it isn't known. */
    fun togetherDays(since: String?, today: String): Long? = try {
        if (since == null) null else ChronoUnit.DAYS.between(LocalDate.parse(since), LocalDate.parse(today)).takeIf { it >= 0 }
    } catch (e: Exception) {
        null
    }
    fun daysText(n: Long): String = "${grouped(n)} ${if (n == 1L) "day" else "days"}"

    val THEMES = setOf("vice", "skyline", "firstlight")
    private val COUPLE = setOf("booked", "visit", "date", "movie", "apart")
    private val ROOMS = setOf("work", "read", "game", "sleep")

    /** A plan's scene: "plan_ferry", "plan_flight_pair" (src/rules/widgetMoments.ts planArt). */
    fun isPlan(art: String): Boolean = art.startsWith("plan_")

    /** The picture's name without its frame number (src/scenes/widgetArt.ts). */
    fun artName(theme: String, art: String, form: Form, nowMs: Long, hour: Int): String {
        val t = if (theme in THEMES) theme else "vice"
        if (art in COUPLE) return "wscene_${t}_${art}_${if (form == Form.SMALL) "small" else "wide"}"
        if (isPlan(art)) return "wscene_${t}_${art}_${if (form == Form.SMALL) "small" else "wide"}"
        if (art in ROOMS) return "wscene_${t}_${art}_wide"
        // Skyline looks the same day and night.
        val part = if (t != "skyline" && (hour >= 19 || hour < 6)) "night" else "day"
        val stretch = if (form == Form.SMALL) 0 else slot(nowMs) % 3
        return "wscene_${t}_$part${stretch}_${form.id}"
    }

    /** Ro walks (four pictures a second or so); everything else breathes slowly. */
    fun walks(art: String): Boolean = !isPlan(art) && art !in ROOMS && (art !in COUPLE || art == "visit")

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
            when (h.optString("id")) {
                "walk" -> h.put("text", "0")
                "read" -> h.put("text", "0p")
            }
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
        if (kind == "habit") {
            for (h in list(o.optJSONArray("habits")) { it }) if (h.optString("id") == id) h.put("done", true).put("progress", 1.0)
        }
        return o.toString()
    }

    /**
     * The snapshot without calendar events that were moved or deleted while the app was closed.
     * `keys`: what is in the calendar now ("event@begin", PhoneCalendars.keys). What was shown
     * before the event goes on instead.
     */
    fun withoutGone(json: String, keys: Set<String>): String {
        val o = try { JSONObject(json) } catch (e: Exception) { return json }
        var before = JSONObject().put("art", "street")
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

    /** "6.2k" (src/rules/widgets.ts shortSteps). */
    fun shortSteps(n: Int): String = if (n >= 1000) "${n / 1000}.${n % 1000 / 100}k" else "$n"

    /** 12,345 the Indian way for numbers this size (1,23,456 above a lakh). */
    fun grouped(n: Long): String = java.text.NumberFormat.getIntegerInstance(java.util.Locale("en", "IN")).format(n)

    data class StepSource(val app: String, val records: Int, val lastEnd: Long)

    /** Step records (app, end time) → one line per app: how many, and when the newest ended. Most records first. */
    fun summariseSources(records: List<Pair<String, Long>>): List<StepSource> =
        records.groupBy({ it.first }, { it.second })
            .map { (app, ends) -> StepSource(app, ends.size, ends.max()) }
            .sortedWith(compareByDescending<StepSource> { it.records }.thenBy { it.app })
}
