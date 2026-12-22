package com.lifetracker.app.widgets

import org.json.JSONArray
import org.json.JSONObject

/**
 * The snapshot the app writes for the home-screen widgets (built by src/rules/widgets.ts, saved
 * through WidgetBridgePlugin). Everything here is plain Kotlin with org.json, no Android views,
 * so it is unit-tested on the JVM (app/src/test).
 */
data class Palette(
    val bg: Long, val card: Long, val card2: Long, val text: Long, val muted: Long, val faint: Long,
    val accent: Long, val header: Long, val points: Long, val primary: Long, val primaryInk: Long,
    val primaryBorder: Long, val rule: Long,
)

data class Item(val kind: String, val id: String, val title: String, val sub: String, val eyebrow: String)
data class Habit(val id: String, val label: String, val done: Boolean, val progress: Float)
/** A book or game card: label (Reading / Playing), status line, and its cover's local file (null: plain cover). */
data class Media(val label: String, val title: String, val line: String, val progress: Float, val cover: String? = null, val coverUrl: String? = null)
data class WeekDay(val label: String, val mark: String, val today: Boolean)
data class Timer(val endsAt: Long, val title: String, val label: String, val sessionId: String)
/** A special-day widget card (src/rules/coupleWidgets.ts). startsAt: movie night's start for the countdown. */
data class CoupleCard(val title: String, val line: String, val scene: String, val route: String, val startsAt: Long?)
data class Couple(val theme: String, val partner: String, val date: CoupleCard, val movie: CoupleCard, val together: Int?, val togetherLine: String)

data class Snapshot(
    val day: String,
    val theme: String,
    val sharp: Boolean,
    val palette: Palette,
    val character: String,
    val pose: String,
    val lines: List<String>,
    val date: String,
    val streak: Int,
    val streakLabel: String,
    val money: String,
    val level: Int,
    val levelLabel: String,
    val xpProgress: Float,
    val xpLine: String,
    val habits: List<Habit>,
    val habitsDone: Int,
    val steps: Int,
    val stepsTarget: Int,
    val stepsLine: String,
    val upNext: List<Item>,
    val doFirstLabel: String,
    val doFirstLine: String,
    val book: Media?,
    val game: Media?,
    val week: List<WeekDay>,
    val timer: Timer?,
    val couple: Couple?,
    val words: Map<String, String>,
) {
    val now: Item? get() = upNext.firstOrNull()
    fun word(key: String, fallback: String = ""): String = words[key] ?: fallback
}

object WidgetModel {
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
        bg = 0xFF111222, card = 0xFF18182D, card2 = 0xFF252644, text = 0xFFFFF1DC, muted = 0xFFF1B7BB,
        faint = 0xFFB586C3, accent = 0xFFE9639B, header = 0xFFE9639B, points = 0xFFFFA948, primary = 0xFFE9639B,
        primaryInk = 0xFF1D002E, primaryBorder = 0xFFE9639B, rule = 0xFF252644,
    )

    private fun palette(o: JSONObject?): Palette {
        val d = DEFAULT_PALETTE
        if (o == null) return d
        return Palette(
            bg = colour(o.optString("bg", null), d.bg),
            card = colour(o.optString("card", null), d.card),
            card2 = colour(o.optString("card2", null), d.card2),
            text = colour(o.optString("text", null), d.text),
            muted = colour(o.optString("muted", null), d.muted),
            faint = colour(o.optString("faint", null), d.faint),
            accent = colour(o.optString("accent", null), d.accent),
            header = colour(o.optString("header", null), d.header),
            points = colour(o.optString("points", null), d.points),
            primary = colour(o.optString("primary", null), d.primary),
            primaryInk = colour(o.optString("primaryInk", null), d.primaryInk),
            primaryBorder = colour(o.optString("primaryBorder", null), d.primaryBorder),
            rule = colour(o.optString("rule", null), d.rule),
        )
    }

    private fun item(o: JSONObject) = Item(o.optString("kind"), o.optString("id"), o.optString("title"), o.optString("sub"), o.optString("eyebrow"))
    private fun media(o: JSONObject?) = o?.let {
        Media(
            it.optString("label"), it.optString("title"), it.optString("line"), it.optDouble("progress", 0.0).toFloat(),
            cover = if (it.isNull("cover")) null else it.optString("cover").takeIf { c -> safeCoverName(c) },
            coverUrl = if (it.isNull("coverUrl")) null else it.optString("coverUrl").takeIf { u -> u.startsWith("https://") },
        )
    }

    /** Cover files live in the app's own folder; only plain names like cover-1a2b3c.png are used. */
    fun safeCoverName(name: String?): Boolean = name != null && Regex("^cover-[a-z0-9]{1,32}\\.png$").matches(name)
    private inline fun <T> list(a: JSONArray?, f: (JSONObject) -> T): List<T> =
        if (a == null) emptyList() else (0 until a.length()).mapNotNull { a.optJSONObject(it)?.let(f) }

    private fun card(o: JSONObject?): CoupleCard =
        CoupleCard(
            o?.optString("title") ?: "", o?.optString("line") ?: "", o?.optString("scene", "together") ?: "together",
            o?.optString("route") ?: "", o?.let { if (it.isNull("startsAt")) null else it.optLong("startsAt") },
        )

    private fun couple(o: JSONObject?, theme: String): Couple? = o?.let {
        val t = it.optJSONObject("together")
        Couple(
            theme = it.optString("theme", theme),
            partner = it.optString("partner", "Coony"),
            date = card(it.optJSONObject("date")),
            movie = card(it.optJSONObject("movie")),
            together = t?.let { x -> if (x.isNull("n")) null else x.optInt("n") },
            togetherLine = t?.optString("line") ?: "",
        )
    }

    /** The pre-rendered couple picture's name (couple_<theme>_<scene>.png). */
    fun coupleArt(theme: String, scene: String): String {
        val t = if (theme in setOf("vice", "firstlight", "skyline", "frontier")) theme else "vice"
        val sc = if (scene in setOf("sway", "highfive", "together")) scene else "together"
        return "couple_${t}_$sc"
    }

    /** Reads a snapshot; null when there is none yet or it can't be read. */
    fun parse(json: String?): Snapshot? {
        if (json.isNullOrBlank()) return null
        return try {
            val o = JSONObject(json)
            val character = o.optJSONObject("character")
            val doFirst = o.optJSONObject("doFirst")
            val timer = o.optJSONObject("timer")
            val words = o.optJSONObject("words")
            Snapshot(
                day = o.optString("day"),
                theme = o.optString("theme", "vice"),
                sharp = o.optString("look") == "sharp",
                palette = palette(o.optJSONObject("palette")),
                character = character?.optString("id", "rio") ?: "rio",
                pose = character?.optString("pose", "idle") ?: "idle",
                lines = o.optJSONArray("lines")?.let { a -> (0 until a.length()).map { a.optString(it) } } ?: emptyList(),
                date = o.optString("date"),
                streak = o.optInt("streak"),
                streakLabel = o.optString("streakLabel"),
                money = o.optString("money"),
                level = o.optInt("level", 1),
                levelLabel = o.optString("levelLabel"),
                xpProgress = o.optDouble("xpProgress", 0.0).toFloat(),
                xpLine = o.optString("xpLine"),
                habits = list(o.optJSONArray("habits")) { Habit(it.optString("id"), it.optString("label"), it.optBoolean("done"), it.optDouble("progress", 0.0).toFloat()) },
                habitsDone = o.optInt("habitsDone"),
                steps = o.optInt("steps"),
                stepsTarget = o.optInt("stepsTarget", 10000),
                stepsLine = o.optString("stepsLine"),
                upNext = list(o.optJSONArray("upNext")) { item(it) },
                doFirstLabel = doFirst?.optString("label") ?: "",
                doFirstLine = doFirst?.optString("line") ?: "",
                book = media(o.optJSONObject("book")),
                game = media(o.optJSONObject("game")),
                week = list(o.optJSONArray("week")) { WeekDay(it.optString("label"), it.optString("mark"), it.optBoolean("today")) },
                timer = timer?.let { Timer(it.optLong("endsAt"), it.optString("title"), it.optString("label"), it.optString("sessionId")) },
                couple = couple(o.optJSONObject("couple"), o.optString("theme", "vice")),
                words = words?.let { w -> w.keys().asSequence().associateWith { w.optString(it) } } ?: emptyMap(),
            )
        } catch (e: Exception) {
            null
        }
    }

    /** One line per 15 minutes, so the widgets rotate through the app's lines. */
    fun lineAt(lines: List<String>, nowMs: Long): String =
        if (lines.isEmpty()) "" else lines[((nowMs / (15 * 60_000L)) % lines.size).toInt()]

    /**
     * The widget ticks itself straight away after a Done tap (the points follow when the app
     * opens). Returns the snapshot JSON with the item done: a habit marked done and its ring
     * full, the item gone from the queue, the timer cleared for a stop.
     */
    fun markDone(json: String, kind: String, id: String): String {
        val o = JSONObject(json)
        if (kind == "timer") {
            o.put("timer", JSONObject.NULL)
            return o.toString()
        }
        val queue = o.optJSONArray("upNext") ?: JSONArray()
        val kept = JSONArray()
        for (i in 0 until queue.length()) {
            val x = queue.optJSONObject(i) ?: continue
            if (!(x.optString("kind") == kind && x.optString("id") == id)) kept.put(x)
        }
        o.put("upNext", kept)
        if (kind == "habit") {
            val habits = o.optJSONArray("habits") ?: JSONArray()
            var newly = false
            for (i in 0 until habits.length()) {
                val h = habits.optJSONObject(i) ?: continue
                if (h.optString("id") == id && !h.optBoolean("done")) {
                    h.put("done", true)
                    h.put("progress", 1.0)
                    newly = true
                }
            }
            if (newly) o.put("habitsDone", (o.optInt("habitsDone") + 1).coerceAtMost(4))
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
        if (o.optString("day") != readingDay) return json
        val current = o.optInt("steps")
        if (steps <= current) return json
        val n = steps.coerceAtMost(Int.MAX_VALUE.toLong()).toInt()
        val target = o.optInt("stepsTarget", 10000).coerceAtLeast(1)
        o.put("steps", n)
        val words = o.optJSONObject("words")
        val left = target - n
        if (left > 0) {
            words?.optString("stepsToGo")?.takeIf { it.isNotEmpty() }?.let { o.put("stepsLine", it.replace("{n}", grouped(left))) }
        } else {
            words?.optString("stepsDone")?.takeIf { it.isNotEmpty() }?.let { o.put("stepsLine", it) }
        }
        val habits = o.optJSONArray("habits")
        if (habits != null) {
            for (i in 0 until habits.length()) {
                val h = habits.optJSONObject(i) ?: continue
                if (h.optString("id") != "walk" || h.optBoolean("done")) continue
                h.put("progress", (n.toDouble() / target).coerceAtMost(1.0))
                if (n >= target) {
                    h.put("done", true)
                    o.put("habitsDone", (o.optInt("habitsDone") + 1).coerceAtMost(4))
                }
            }
        }
        return o.toString()
    }

    /** Steps to show for today: a snapshot from an earlier day shows 0, never yesterday's count. */
    fun stepsToday(s: Snapshot, today: String): Int = if (s.day == today) s.steps else 0

    /** 12,345 the Indian way for numbers this size (1,23,456 above a lakh). */
    fun grouped(n: Int): String = java.text.NumberFormat.getIntegerInstance(java.util.Locale("en", "IN")).format(n)

    data class StepSource(val app: String, val records: Int, val lastEnd: Long)

    /** Step records (app, end time) → one line per app: how many, and when the newest ended. Most records first. */
    fun summariseSources(records: List<Pair<String, Long>>): List<StepSource> =
        records.groupBy({ it.first }, { it.second })
            .map { (app, ends) -> StepSource(app, ends.size, ends.max()) }
            .sortedWith(compareByDescending<StepSource> { it.records }.thenBy { it.app })

    /**
     * A button's own width (dp) from its label, so a row's title keeps the rest of the width.
     * (A button that filled its box took the whole row and left the name no room.)
     */
    fun buttonWidthDp(label: String): Int = (32 + label.length * 8).coerceIn(64, 120)

    /**
     * The snapshot as it should look today. One from an earlier day (the app hasn't opened yet
     * today) starts today empty: no steps, no habits ticked.
     */
    fun forToday(s: Snapshot, today: String): Snapshot {
        if (s.day == today || today.isEmpty()) return s
        return s.copy(
            steps = 0,
            habitsDone = 0,
            habits = s.habits.map { it.copy(done = false, progress = 0f) },
        )
    }

    /** Which item the "Up next, one at a time" widget shows after some Later taps. */
    fun laterIndex(index: Int, size: Int): Int = if (size <= 0) 0 else ((index % size) + size) % size
}
