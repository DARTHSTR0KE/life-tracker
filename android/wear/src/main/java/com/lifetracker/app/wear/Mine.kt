package com.lifetracker.app.wear

import com.lifetracker.app.watch.PhoneClock
import com.lifetracker.app.watch.RemoteModel
import com.lifetracker.app.watch.RemotePart
import org.json.JSONArray
import org.json.JSONObject

/**
 * What the watch knows by itself, until it is in the phone's data too: the clock he started here, what is
 * held, and every answer that is still on its way. Kept through a restart (Remote.kt).
 */

/**
 * A clock. before: what ran before a pause, in ms. by: the answer that started it, null when the phone did.
 */
data class Clock(
    val k: String, val run: String, val id: String, val t: String, val from: Long, val min: Int?, val limit: Long? = null,
    val pausedAt: Long? = null, val before: Long = 0, val by: String? = null,
) {
    val paused: Boolean get() = pausedAt != null
    fun ran(now: Long): Long = (before + (pausedAt ?: now) - from).coerceAtLeast(0)
    /** The end of a round, or of a film. */
    val end: Long? get() = min?.let { from + it * 60_000L }
}
/** "Something came up": what comes back, when, and how much of the round was left. */
data class Held(val id: String, val t: String, val line: String?, val at: Long, val min: Int)
/** An answer on its way; put: Google's Data Layer has it, and keeps it until the phone is near. For the remote the target is "r:" and an answer as in src/rules/remoteAnswer.ts. */
data class Out(val id: String, val target: String, val ts: Long, val put: Boolean = false)

data class Mine(
    val clock: Clock? = null,
    /** The clocks that ended here. */
    val ended: List<String> = emptyList(),
    val held: Held? = null,
    val out: List<Out> = emptyList(),
    /** Calendar entries that became a task here. */
    val made: List<String> = emptyList(),
    /** The day is closed until then. */
    val asleep: Long = 0,
    /** He said "still playing": ask again then. Only for this clock. */
    val still: Pair<String, Long>? = null,
    /** The last time he moved the wrist or used the watch. */
    val moved: Long = 0,
    /** What was asked and answered (a film), and what it has buzzed for. */
    val asked: List<String> = emptyList(), val buzzed: List<String> = emptyList(),
) {
    /** The answers the phone's data doesn't show yet. */
    private fun new(p: RemotePart): List<JSONObject> = out.filter { it.target.startsWith(REMOTE) && it.id !in p.got }.mapNotNull { o -> try { JSONObject(o.target.removePrefix(REMOTE)).put("ts", o.ts) } catch (e: Exception) { null } }
    private fun knows(p: RemotePart, c: Clock) = c.by == null || c.by in p.got

    /** The one clock that runs: his own until the phone has it, then what the phone says. The later start wins. */
    fun running(p: RemotePart?): Clock? {
        val phone = p?.clock?.takeIf { it.run !in ended && it.k in KINDS }
        val own = clock
        if (own == null) return phone?.let(::clockOf)
        if (p == null) return own
        if (phone == null) return if (knows(p, own) && !own.paused) null else own
        if (phone.run == own.run) return if (knows(p, own) && !own.paused && new(p).none { it.optString("run") == own.run }) clockOf(phone).copy(before = own.before, by = own.by) else own
        return if (knows(p, own) && !own.paused || phone.from > (own.pausedAt ?: own.from)) clockOf(phone) else own
    }

    /** Is this one started here and not known on the phone yet? Then its picture and its end are the watch's to look after. */
    fun alone(p: RemotePart?): Clock? = clock?.takeIf { c -> running(p)?.run == c.run && (p == null || !knows(p, c)) }

    /** Has he said something about this one that the phone doesn't know yet? */
    fun about(p: RemotePart, id: String): Boolean = new(p).any { it.optString("id") == id }
    fun ups(p: RemotePart, from: Long): Int = p.haveUps + new(p).filter { it.optString("a") == "count" && it.optLong("ts") >= from }.sumOf { it.optInt("n") }
    fun page(p: RemotePart): Int = p.book?.let { b -> new(p).lastOrNull { it.optString("a") == "pages" && it.optString("id") == b.id }?.optInt("page") ?: b.page } ?: 0
    fun done(p: RemotePart): Set<String> = new(p).filter { it.optString("a") == "done" }.map { it.optString("id") }.toSet()
    fun planked(p: RemotePart, from: Long): Boolean = new(p).any { it.optString("a") == "plank" && it.optLong("ts") >= from }

    /** Without what the phone has by now, or what is long over. */
    fun tidy(p: RemotePart?, now: Long): Mine = copy(
        clock = clock?.takeIf { c -> running(p)?.let { it.run == c.run } == true },
        out = out.filter { o ->
            val remote = o.target.startsWith(REMOTE)
            !(remote && p != null && o.id in p.got) && (!o.put || remote && now - o.ts < KEEP)
        },
        ended = ended.takeLast(20), made = made.takeLast(20), asked = asked.takeLast(20), buzzed = buzzed.takeLast(20),
        held = held?.takeIf { now - it.at < 2 * HOUR },
        still = still?.takeIf { s -> running(p)?.run == s.first },
    )

    fun json(): String = JSONObject().apply {
        clock?.let { c -> put("clock", JSONObject().put("k", c.k).put("run", c.run).put("id", c.id).put("t", c.t).put("from", c.from).put("min", c.min).put("limit", c.limit).put("pausedAt", c.pausedAt).put("before", c.before).put("by", c.by)) }
        held?.let { h -> put("held", JSONObject().put("id", h.id).put("t", h.t).put("line", h.line).put("at", h.at).put("min", h.min)) }
        still?.let { s -> put("still", JSONObject().put("run", s.first).put("at", s.second)) }
        put("ended", JSONArray(ended)).put("made", JSONArray(made)).put("asleep", asleep).put("moved", moved).put("asked", JSONArray(asked)).put("buzzed", JSONArray(buzzed))
        put("out", JSONArray(out.map { JSONObject().put("id", it.id).put("target", it.target).put("ts", it.ts).put("put", it.put) }))
    }.toString()

    companion object {
        /** src/data/remoteActions.ts REMOTE_TARGET. */
        const val REMOTE = "r:"
        private const val HOUR = 3_600_000L
        private const val KEEP = 3 * 24 * HOUR
        private val KINDS = setOf("work", "five", "game", "read", "film", "walk")

        fun clockOf(c: PhoneClock) = Clock(c.k, c.run, c.id, c.t, c.from, c.min, c.limit, if (c.paused) c.from else null)

        fun parse(json: String?): Mine = try {
            val o = JSONObject(json ?: "{}")
            fun JSONObject.long(k: String): Long? = if (isNull(k)) null else optLong(k)
            fun JSONObject.text(k: String): String? = if (isNull(k)) null else optString(k)
            fun JSONObject.words(k: String): List<String> = optJSONArray(k)?.let { a -> (0 until a.length()).map { a.optString(it) } } ?: emptyList()
            Mine(
                clock = o.optJSONObject("clock")?.let { Clock(it.optString("k"), it.optString("run"), it.optString("id"), it.optString("t"), it.optLong("from"), it.long("min")?.toInt(), it.long("limit"), it.long("pausedAt"), it.optLong("before"), it.text("by")) },
                held = o.optJSONObject("held")?.let { Held(it.optString("id"), it.optString("t"), it.text("line"), it.optLong("at"), it.optInt("min", 20)) },
                still = o.optJSONObject("still")?.let { it.optString("run") to it.optLong("at") },
                ended = o.words("ended"), made = o.words("made"), asleep = o.optLong("asleep"), moved = o.optLong("moved"), asked = o.words("asked"), buzzed = o.words("buzzed"),
                out = o.optJSONArray("out")?.let { a -> (0 until a.length()).mapNotNull { a.optJSONObject(it) }.map { Out(it.optString("id"), it.optString("target"), it.optLong("ts"), it.optBoolean("put")) } } ?: emptyList(),
            )
        } catch (e: Exception) {
            Mine()
        }

        /** The day's own words, for a game or a book that isn't there. */
        fun has(k: String, p: RemotePart?): Boolean = when (k) {
            "game" -> p?.games?.isNotEmpty() == true
            "read" -> p?.book != null
            "five" -> p?.first != null || p?.tasks?.isNotEmpty() == true
            "day" -> p != null && (p.tasks.isNotEmpty() || p.events.isNotEmpty())
            else -> k in RemoteModel.RING
        }
    }
}
