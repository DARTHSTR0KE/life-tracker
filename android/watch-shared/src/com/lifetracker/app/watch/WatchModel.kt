package com.lifetracker.app.watch

import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

/**
 * What the phone tells the watch (built by src/rules/watch.ts), and what to show from it at a given
 * moment. The same file is in the phone app and the watch app. Plain Kotlin with org.json, so it is
 * tested on the JVM (wear/src/test).
 */
data class WatchPlan(val id: String, val title: String, val at: Long, val doneAt: Long?, val until: Long?, val route: String, /** Said once it is on: "Together". */ val on: String? = null)
data class WatchDay(val from: Long, val to: Long, val plans: List<WatchPlan>)
data class FaceFrom(val from: Long, val kind: String)
/** What the phone shows from then on: a picture (its number in art/watch/now/now.json) by day or at night. */
data class NowFrom(val from: Long, val n: Int, val night: Boolean) {
    /** What the face reads: 2 × the number, one more at night. 0 and 1: no picture is known, only the light. */
    val value: Int get() = 2 * n + if (night) 1 else 0
}
/** Hours: where the road starts and ends (26 is 02:00), and when he sleeps. */
data class Road(val from: Int, val to: Int, val angle: Double, val sweep: Double, val sleep: Int, val wake: Int)
/** A date's tasks, from its midnight on. open: how many are left. done: something was done. */
data class DayCount(val from: Long, val open: Int, val done: Boolean, val meetings: Int = 0)
/** {n} is how many are open. */
data class Say(val todo: String, val left: String, val done: String, val free: String)
/**
 * What the watch asks or says by itself (src/rules/notes.ts watchAsks). kind: ask, held, leave, clock, task, meeting.
 * target: the task, the meeting, or the plan he leaves for. leave: `to` ("the ferry") starts at `start`; a task and a meeting too.
 * say: the mentor's line for a question, nr: which one it is.
 */
data class WatchAsk(val key: String, val kind: String, val at: Long, val until: Long, val line: String, val target: String, val to: String, val start: Long, val say: String = "", val nr: Int = -1)
/** A clock that runs. */
data class WatchClock(val id: String, val line: String, val from: Long, val min: Int) {
    val end: Long get() = from + min * 60_000L
}
data class WatchPart(
    val theme: String, val days: List<WatchDay>, val faces: List<FaceFrom>, val road: Road, val counts: List<DayCount>, val say: Say, val night: String,
    val asks: List<WatchAsk> = emptyList(), val clock: WatchClock? = null, val round: Int = 20,
    val now: List<NowFrom> = emptyList(), val nowTo: Long = 0, val remote: RemotePart? = null,
    /** What the phone has rung for by itself: no second buzz. */
    val said: Set<String> = emptySet(),
)

/** How a plan looks on the road. Never red: what was not done is only small and quiet. */
enum class DotLook { DONE, NEXT, LATER, PASSED }
data class Dot(val angle: Double, val look: DotLook)
/** The line under the time. route: where a tap goes on the phone. left: "4 left", small under it. */
data class NextLine(val title: String, val at: Long?, val route: String, val left: String? = null)
/** One of the faces in the phone app (assets/watch/faces.json, written by scripts/watch-faces.mjs). */
data class FaceFile(val name: String, val file: String, val version: Int, val hash: String, val token: String)

object WatchModel {
    /** Data Layer addresses, the same on both sides. */
    const val PLANS = "/plans"
    const val STATE = "/watch-state"
    const val FACE = "/face"
    const val WATCH_APP = "life_tracker_watch"
    /** What the watch app understands. One more when it has to be put on again for something new. 2: how many are left. 3: it asks and buzzes. 4: tasks with a time ring, the face shows the picture of the phone, and it is a remote. 5: it vibrates by itself, says what came of it, and meetings ring. */
    const val KNOWS = 5
    /** From here on it asks and buzzes by itself. */
    const val ASKS = 3
    const val TASKS = 4
    /** From here on it says for every kind whether it buzzed. */
    const val REPORTS = 5
    /** "rang:<key>": it buzzed for this one, so the phone needn't. "silent:<key>:<why>": it could not. */
    const val RANG = "rang:"
    const val SILENT = "silent:"
    /** Why it stays quiet (src/content/watchWords.ts and Notes.kt have the words). */
    const val OFF = "off"
    const val CHARGING = "charging"
    const val THEATRE = "theatre"
    const val BEDTIME = "bedtime"
    const val DND = "dnd"
    /** Only the phone knows these two: no watch near, or no word from it. */
    const val FAR = "far"
    const val NO_WORD = "none"
    /** How long the phone waits for one of them. */
    const val WAIT = 20_000L
    /** "Buzz my watch now": an ask like the others, on the same way. */
    const val TEST = "test"
    const val TEST_MS = 60_000L
    /** "How are you?": the watch tells its state again. */
    const val LOOK = "/look"
    /** An answer given on the watch: "/answer/<id>". */
    const val ANSWER = "/answer"

    val THEMES = listOf("vice", "skyline", "firstlight")
    /** A world has two faces with the same pictures: every day's, and the one that moves a day out or a film for two. */
    val KINDS = listOf("", "special")
    val ROAD = Road(9, 26, 210.0, 300.0, 2, 9)

    private inline fun <T> list(a: JSONArray?, f: (JSONObject) -> T): List<T> =
        if (a == null) emptyList() else (0 until a.length()).mapNotNull { a.optJSONObject(it)?.let(f) }
    private fun JSONObject.longOrNull(key: String): Long? = if (isNull(key)) null else optLong(key)

    /** Reads the watch part; null when there is none or it can't be read. */
    fun parse(json: String?): WatchPart? {
        if (json.isNullOrBlank()) return null
        return try {
            val o = JSONObject(json)
            val r = o.optJSONObject("road")
            val w = o.optJSONObject("words")
            val s = o.optJSONObject("say")
            WatchPart(
                theme = o.optString("theme").takeIf { it in THEMES } ?: return null,
                days = list(o.optJSONArray("days")) { d ->
                    WatchDay(d.optLong("from"), d.optLong("to"), list(d.optJSONArray("plans")) {
                        WatchPlan(it.optString("id"), it.optString("title"), it.optLong("at"), it.longOrNull("doneAt"), it.longOrNull("until"), it.optString("route"), it.optString("on").takeIf { w -> w.isNotBlank() })
                    }.sortedBy { it.at })
                },
                faces = list(o.optJSONArray("faces")) { FaceFrom(it.optLong("from"), it.optString("kind").takeIf { k -> k in KINDS } ?: "") }.sortedBy { it.from },
                road = if (r == null) ROAD else Road(r.optInt("from", 9), r.optInt("to", 26), r.optDouble("angle", 210.0), r.optDouble("sweep", 300.0), r.optInt("sleep", 2), r.optInt("wake", 9)),
                counts = list(o.optJSONArray("counts")) { DayCount(it.optLong("from"), it.optJSONArray("open")?.length() ?: 0, it.optBoolean("done"), it.optJSONArray("meets")?.length() ?: 0) }.sortedBy { it.from },
                say = Say(s?.optString("todo") ?: "", s?.optString("left") ?: "", (s ?: w)?.optString("done") ?: "", (s ?: w)?.optString("free") ?: ""),
                night = w?.optString("night") ?: "",
                asks = list(o.optJSONArray("asks")) { WatchAsk(it.optString("key"), it.optString("kind"), it.optLong("at"), it.optLong("until"), it.optString("line"), it.optString("target"), it.optString("to"), it.optLong("start"), it.optString("say"), it.optInt("nr", -1)) }.sortedBy { it.at },
                clock = o.optJSONObject("clock")?.let { WatchClock(it.optString("id"), it.optString("line"), it.optLong("from"), it.optInt("min")) }?.takeIf { it.min > 0 },
                round = o.optInt("round", 20).coerceIn(1, 180),
                now = list(o.optJSONArray("now")) { NowFrom(it.optLong("from"), it.optInt("n"), it.optBoolean("night")) }.filter { it.n > 0 }.sortedBy { it.from },
                nowTo = o.optLong("nowTo"),
                remote = RemoteModel.parse(o.optJSONObject("remote")),
                said = o.optJSONArray("said")?.let { a -> (0 until a.length()).map { a.optString(it) }.toSet() } ?: emptySet(),
            )
        } catch (e: Exception) {
            null
        }
    }

    // ── The road ──────────────────────────────────────────────────────────────────────────────

    /** The hour on the road: 00:30 is 24.5, while it is still last night. */
    fun roadHour(minuteOfDay: Int, road: Road = ROAD): Double = (if (minuteOfDay < (road.to - 24) * 60) minuteOfDay + 1440 else minuteOfDay) / 60.0
    /** Clock angle, 0 at the top. */
    fun angle(hour: Double, road: Road = ROAD): Double =
        road.angle + (min(road.to.toDouble(), max(road.from.toDouble(), hour)) - road.from) / (road.to - road.from) * road.sweep

    // ── The picture ───────────────────────────────────────────────────────────────────────────

    /** The phone's picture; null: it has said nothing about this moment. */
    fun pictureAt(p: WatchPart, now: Long): NowFrom? = if (now >= p.nowTo) null else p.now.lastOrNull { it.from <= now }
    /** By day or at night: as the phone says, else with the sun over Mumbai (src/rules/watchHours.ts sunsetOn), night until six. `dayOfYear` from 1. */
    fun nightAt(p: WatchPart, now: Long, minute: Int, dayOfYear: Int): Boolean = pictureAt(p, now)?.night ?: (minute < 360 || minute >= sunset(dayOfYear))
    private fun sunset(dayOfYear: Int): Double = (0.0172142 * dayOfYear).let { 1122.74 - 33.73 * cos(it) + 12.88 * sin(it) + 2.81 * cos(2 * it) + 9.4 * sin(2 * it) }

    // ── Now ───────────────────────────────────────────────────────────────────────────────────

    /** Only the day it is: once a new day has started nothing of the old one is left. */
    fun dayAt(p: WatchPart, now: Long): WatchDay? = p.days.firstOrNull { now >= it.from && now < it.to }

    private fun isDone(x: WatchPlan, now: Long) = x.doneAt != null && x.doneAt <= now

    /** The tasks of the date it is: a new one starts at midnight, also while the road is still last night's. */
    private fun countAt(p: WatchPart, now: Long): DayCount? = p.counts.lastOrNull { it.from <= now }
    private fun filled(words: String, n: Int): String? = if (n > 0 && words.isNotEmpty()) words.replace("{n}", "$n") else null

    /** The two numbers of a day, the same everywhere: src/rules/meetings.ts countWords, with the same examples. Null: there was nothing. */
    fun countWords(todo: Int, meetings: Int, had: Boolean): String? =
        listOfNotNull(if (todo > 0) "$todo to do" else null, if (meetings > 0) "$meetings ${if (meetings == 1) "meeting" else "meetings"}" else null).joinToString(", ").ifEmpty { if (had) "All done" else null }

    /** What to say. `minute`: minutes after midnight, for "Good night". Null: nothing is known about this day. */
    fun next(p: WatchPart, now: Long, minute: Int): NextLine? {
        val day = dayAt(p, now) ?: return null
        val count = countAt(p, now)
        val open = count?.open ?: 0
        fun line(x: WatchPlan) = if (x.on != null && x.at <= now) NextLine(x.on, null, x.route) else NextLine(x.title, x.at, x.route, filled(p.say.left, open))
        val asleep = minute >= p.road.sleep * 60 && minute < p.road.wake * 60
        // A date or film that is on, then what comes next, then what is still going on.
        day.plans.lastOrNull { it.at <= now && it.until != null && now < it.until }?.let { return line(it) }
        // While he sleeps only something early in the morning is worth saying.
        val upcoming = day.plans.firstOrNull { it.at > now && !isDone(it, now) }
        if (asleep) return upcoming?.takeIf { it.at - now < (p.road.wake * 60 - minute) * 60_000L }?.let { line(it).copy(left = null) } ?: NextLine(p.night, null, "today")
        upcoming?.let { return line(it) }
        day.plans.lastOrNull { it.at <= now && it.doneAt != null && now < it.doneAt }?.let { return line(it) }
        // Never "Free day" while something is open.
        return NextLine(countWords(open, count?.meetings ?: 0, false) ?: if (day.plans.isNotEmpty() || count?.done == true) p.say.done else p.say.free, null, "today")
    }

    /** `minuteOf`: minutes after midnight on the watch, for a moment. */
    fun dots(p: WatchPart, now: Long, minuteOf: (Long) -> Int): List<Dot> {
        val day = dayAt(p, now) ?: return emptyList()
        val next = day.plans.firstOrNull { it.at > now && !isDone(it, now) }
        return day.plans.map {
            val look = when {
                isDone(it, now) -> DotLook.DONE
                it === next -> DotLook.NEXT
                it.at > now -> DotLook.LATER
                else -> DotLook.PASSED
            }
            Dot(angle(roadHour(minuteOf(it.at), p.road), p.road), look)
        }
    }

    /** When the words, the dots or the picture change by themselves, after `now`, in order. The last one is the end of what is known. */
    fun changes(p: WatchPart, now: Long, minuteOf: (Long) -> Int): List<Long> {
        val end = p.days.maxOfOrNull { it.to } ?: return emptyList()
        val clock = p.days.flatMap { d ->
            val midnight = d.from - minuteOf(d.from) * 60_000L
            // Once the phone's list has ended, the light goes with the sun: looked at every half hour from five on.
            listOf(p.road.sleep, p.road.wake, 24 + p.road.sleep).map { midnight + it * 3_600_000L } + (listOf(360) + (1050..1170 step 30)).map { midnight + it * 60_000L }.filter { it >= p.nowTo }
        }
        return (p.days.flatMap { d -> listOf(d.from, d.to) + d.plans.flatMap { listOfNotNull(it.at, it.doneAt, it.until) } } + p.counts.map { it.from } + p.now.map { it.from } + p.nowTo + clock)
            .filter { it in (now + 1)..end }.distinct().sorted()
    }

    /**
     * The same, for a watch app from before it knew `counts`: "4 to do" goes where it reads
     * "Free day" and "All done". The app of now doesn't look there.
     */
    fun withWords(json: String, now: Long): String {
        val p = parse(json) ?: return json
        val count = countAt(p, now) ?: return json
        val rest = filled(p.say.todo, count.open) ?: if (count.done) p.say.done else return json
        val o = JSONObject(json)
        val w = o.optJSONObject("words") ?: return json
        w.put("free", rest)
        if (count.open > 0) w.put("done", rest)
        return o.toString()
    }

    /** A watch app from before it knew about tasks, films and meetings would ask "How's it going?" instead. */
    fun asksFor(json: String, knows: Int): String {
        if (knows >= REPORTS) return json
        val o = JSONObject(json)
        val asks = o.optJSONArray("asks") ?: return json
        val no = if (knows >= TASKS) setOf("meeting") else setOf("meeting", "task", "film", TEST)
        o.put("asks", JSONArray(list(asks) { it }.filter { it.optString("kind") !in no }))
        return o.toString()
    }
    /** What the phone rang for by itself goes along. */
    fun withSaid(json: String, keys: Collection<String>): String = if (keys.isEmpty()) json else JSONObject(json).put("said", JSONArray(keys.toList())).toString()

    // ── Did it buzz? ──────────────────────────────────────────────────────────────────────────

    /** why: null when it buzzed. */
    data class Report(val key: String, val why: String?)
    fun rangText(key: String): String = "$RANG$key"
    fun silentText(key: String, why: String): String = "$SILENT$key:$why"
    fun parseReport(target: String): Report? = when {
        target.startsWith(RANG) -> Report(target.removePrefix(RANG), null)
        target.startsWith(SILENT) -> target.removePrefix(SILENT).let { Report(it.substringBeforeLast(':'), it.substringAfterLast(':')) }
        else -> null
    }
    /** A buzz goes through Do not disturb, so the watch asks first. Null: it may. */
    fun whyNot(off: Boolean, charging: Boolean, theatre: Boolean, bedtime: Boolean, quiet: Boolean): String? = when {
        off -> OFF
        bedtime -> BEDTIME
        theatre -> THEATRE
        charging -> CHARGING
        quiet -> DND
        else -> null
    }
    fun testKey(now: Long): String = "$TEST:$now"
    /** The plans with a test among the questions; it goes the same way as a real one. */
    fun withTest(json: String, key: String, now: Long): String {
        val o = JSONObject(json)
        o.put("asks", (o.optJSONArray("asks") ?: JSONArray()).put(JSONObject().put("key", key).put("kind", TEST).put("at", now).put("until", now + TEST_MS).put("line", "").put("target", "").put("to", "").put("start", now)))
        return o.toString()
    }
    /** "Lunch, 1:00 pm". The title gives way, never the time. `fits`: is this short enough? */
    fun fit(title: String, time: String?, fits: (String) -> Boolean): String {
        fun all(t: String) = if (time == null) t else "$t, $time"
        val whole = title.trim().replace(Regex("\\s+"), " ")
        if (fits(all(whole))) return all(whole)
        for (n in whole.length - 1 downTo 1) {
            // Not in the middle of an emoji.
            if (whole[n - 1].isHighSurrogate()) continue
            val t = all(whole.take(n).trimEnd(' ', ',') + "…")
            if (fits(t)) return t
        }
        return time ?: "…"
    }

    // ── What it asks by itself ([91] to [93]) ─────────────────────────────────────────────────

    /** Later than this a question is no use any more; leaving is said until it starts. */
    private const val LATE = 20 * 60_000L

    /** When it comes: its own time, or later when he said "again" (a task: "in 1 hour"). */
    private fun comes(a: WatchAsk, again: Map<String, Long>): Long = again[a.key] ?: a.at
    /** What he moved goes on until later too. */
    fun moved(a: WatchAsk, again: Map<String, Long>): WatchAsk = if (a.kind != "task") a else (comes(a, again) - a.at).let { a.copy(at = a.at + it, until = a.until + it, start = a.start + it) }
    /** The one to show now: not answered yet, the newest. */
    fun askAt(p: WatchPart, now: Long, done: Set<String>, again: Map<String, Long>): WatchAsk? =
        p.asks.map { moved(it, again) }.filter { it.key !in done && comes(it, again) <= now && now < it.until && (it.kind == "leave" || now - comes(it, again) < LATE) }.maxByOrNull { comes(it, again) }
    /** With it, what comes in the same minute: three tasks at 3 pm are one buzz with three names. */
    fun together(p: WatchPart, now: Long, done: Set<String>, again: Map<String, Long>): List<WatchAsk> {
        val a = askAt(p, now, done, again) ?: return emptyList()
        if (a.kind != "task") return listOf(a)
        return (listOf(a) + p.asks.filter { it.kind == "task" && it.key !in done && it.target != a.target }.map { moved(it, again) }.filter { it.at / 60_000 == a.at / 60_000 && now < it.until }).distinctBy { it.target }.sortedBy { it.start }
    }
    /** "Call the bank, Gym and Send the deck". */
    fun names(all: List<String>): String = if (all.size < 2) all.firstOrNull() ?: "" else "${all.dropLast(1).joinToString(", ")} and ${all.last()}"
    /** When it buzzes next. */
    fun nextAsk(p: WatchPart, now: Long, done: Set<String>, again: Map<String, Long>): Long? =
        p.asks.filter { it.key !in done }.map { comes(it, again) }.filter { it > now }.minOrNull()
    /** Something it holds for him, for the rest of the day: "Holding the report". */
    fun holding(p: WatchPart, now: Long, done: Set<String>): WatchAsk? = p.asks.firstOrNull { it.kind == "held" && it.at > now && it.key !in done && it.at - now < 12 * 3_600_000L }

    // ── Which face ────────────────────────────────────────────────────────────────────────────

    /** "vice", "vicespecial", … */
    fun faceAt(p: WatchPart, now: Long): String = p.theme + (p.faces.lastOrNull { it.from <= now }?.kind ?: "")
    /** When the face changes by itself next, or null. */
    fun nextChange(p: WatchPart, now: Long): Long? = p.faces.firstOrNull { it.from > now }?.from

    /**
     * The faces to have ready on the watch: the one for now and the one after it. At most two.
     * When nothing special is coming that is one.
     */
    fun ready(p: WatchPart, now: Long): List<String> =
        (listOf(faceAt(p, now)) + p.faces.filter { it.from > now }.map { p.theme + it.kind }).distinct().take(2)

    // ── Faces and the two apps ────────────────────────────────────────────────────────────────

    fun parseFaces(json: String?): List<FaceFile> = try {
        list(JSONObject(json ?: "{}").optJSONArray("faces")) { FaceFile(it.optString("name"), it.optString("file"), it.optInt("version"), it.optString("hash"), it.optString("token")) }
            .filter { safeName(it.name) && it.file == "${it.name}.apk" && it.token.isNotBlank() }
    } catch (e: Exception) {
        emptyList()
    }

    /** Only these six names are ever used as a file name. */
    fun safeName(name: String?): Boolean = name != null && THEMES.any { t -> name.startsWith(t) && name.removePrefix(t) in KINDS }

    /** What the watch says about itself. on: the face it shows; have: faces waiting on it, name to hash. */
    data class State(val on: String?, val onHash: String?, val active: Boolean, val have: Map<String, String>, val app: Int, val problem: String?, val knows: Int = KNOWS, /** Why it would not buzz now; null: it would. */ val quiet: String? = null, /** When it said so. */ val at: Long = 0)

    fun stateJson(s: State): String = JSONObject()
        .put("on", s.on ?: JSONObject.NULL).put("onHash", s.onHash ?: JSONObject.NULL).put("active", s.active)
        .put("have", JSONObject(s.have as Map<*, *>)).put("app", s.app).put("knows", s.knows).put("problem", s.problem ?: JSONObject.NULL)
        .put("quiet", s.quiet ?: JSONObject.NULL).put("at", s.at).toString()

    fun parseState(json: String?): State? = try {
        json?.let { JSONObject(it) }?.let { o ->
            fun text(k: String) = if (o.isNull(k)) null else o.optString(k)
            val have = o.optJSONObject("have")
            State(text("on"), text("onHash"), o.optBoolean("active"), have?.keys()?.asSequence()?.associateWith { have.optString(it) } ?: emptyMap(), o.optInt("app"), text("problem"), o.optInt("knows", 1), text("quiet"), o.optLong("at"))
        }
    } catch (e: Exception) {
        null
    }

    /** An answer from the watch: what it is, and when. */
    fun parseAnswer(json: String?): Pair<String, Long>? = try {
        JSONObject(json ?: "").let { o -> o.optString("target").takeIf { it.isNotEmpty() }?.let { it to o.optLong("ts") } }
    } catch (e: Exception) {
        null
    }

    /** The faces the watch needs and doesn't have yet, or has in an older drawing. */
    fun missing(p: WatchPart, now: Long, files: List<FaceFile>, s: State?): List<FaceFile> =
        ready(p, now).mapNotNull { name -> files.firstOrNull { it.name == name } }
            .filter { f -> s?.have?.get(f.name) != f.hash && !(s?.on == f.name && s.onHash == f.hash) }
}
